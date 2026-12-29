import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { db } from "../db";
import { cardProgress, cards, reviewLogs, studySessions } from "../db/schema";
import { createReviewLogId, createSessionId } from "../utils/id";
import { NotFoundError } from "../utils/errors";
import { mapCard } from "../utils/mappers";
import {
  applyAnswer,
  isMastered,
  levelFromInterval,
  type SrsState,
} from "./srs";
import { setsService } from "./sets.service";
import type { z } from "zod";
import type {
  LearnAnswerSchema,
  MatchScoreSchema,
  SubmitAnswersSchema,
  SubmitTestSchema,
} from "../schemas/apiRequests";

type LearnAnswerInput = z.infer<typeof LearnAnswerSchema>;
type SubmitAnswersInput = z.infer<typeof SubmitAnswersSchema>;
type SubmitTestInput = z.infer<typeof SubmitTestSchema>;
type MatchScoreInput = z.infer<typeof MatchScoreSchema>;

function toSrsState(row: typeof cardProgress.$inferSelect): SrsState {
  return {
    difficulty: row.difficulty,
    intervalDays: row.intervalDays,
    lastReview: row.lastReview,
    dueAt: row.dueAt,
    reviewCount: row.reviewCount,
    lapseCount: row.lapseCount,
  };
}

export class StudyService {
  async getLearnState(setId: string, userId: string) {
    const set = await setsService.requireSet(setId);
    setsService.assertCanRead(set, userId);

    const setCards = await db
      .select()
      .from(cards)
      .where(eq(cards.setId, setId))
      .orderBy(cards.position);

    const progressRows = await db
      .select()
      .from(cardProgress)
      .where(
        and(eq(cardProgress.userId, userId), eq(cardProgress.setId, setId)),
      );
    const progressByCard = new Map(progressRows.map((p) => [p.cardId, p]));

    const mastered: ReturnType<typeof mapCard>[] = [];
    const stillLearning: ReturnType<typeof mapCard>[] = [];
    let dueCount = 0;
    let newCount = 0;
    const now = new Date();

    for (const card of setCards) {
      const progress = progressByCard.get(card.id);
      const mapped = mapCard(card);
      if (!progress) {
        stillLearning.push(mapped);
        newCount += 1;
        continue;
      }
      if (progress.dueAt <= now) dueCount += 1;
      if (isMastered(progress.intervalDays)) {
        mastered.push(mapped);
      } else {
        stillLearning.push(mapped);
      }
    }

    return {
      setId,
      mastered,
      stillLearning,
      dueCount,
      newCount,
      total: setCards.length,
    };
  }

  async recordLearnAnswer(
    setId: string,
    userId: string,
    input: LearnAnswerInput,
  ) {
    return this.recordAnswers(userId, {
      setId,
      sessionId: input.sessionId,
      answers: [
        {
          cardId: input.cardId,
          correct: input.correct,
          responseMs: input.responseMs,
        },
      ],
    });
  }

  async resetLearnProgress(setId: string, userId: string) {
    const set = await setsService.requireSet(setId);
    setsService.assertCanRead(set, userId);

    await db
      .delete(cardProgress)
      .where(
        and(eq(cardProgress.userId, userId), eq(cardProgress.setId, setId)),
      );

    return { setId, reset: true };
  }

  async getQueue(userId: string, setId: string, limit = 20) {
    const set = await setsService.requireSet(setId);
    setsService.assertCanRead(set, userId);
    const now = new Date();

    const setCards = await db
      .select()
      .from(cards)
      .where(eq(cards.setId, setId))
      .orderBy(cards.position);

    const progressRows = await db
      .select()
      .from(cardProgress)
      .where(
        and(eq(cardProgress.userId, userId), eq(cardProgress.setId, setId)),
      );
    const progressByCard = new Map(progressRows.map((p) => [p.cardId, p]));

    const due: typeof setCards = [];
    const fresh: typeof setCards = [];

    for (const card of setCards) {
      const progress = progressByCard.get(card.id);
      if (!progress) {
        fresh.push(card);
      } else if (progress.dueAt <= now) {
        due.push(card);
      }
    }

    due.sort((a, b) => {
      const pa = progressByCard.get(a.id)!;
      const pb = progressByCard.get(b.id)!;
      return pa.dueAt.getTime() - pb.dueAt.getTime();
    });

    const queue = [...due, ...fresh].slice(0, limit);

    return {
      setId,
      limit,
      dueCount: due.length,
      newCount: fresh.length,
      cards: queue.map((card) => {
        const progress = progressByCard.get(card.id);
        return {
          ...mapCard(card),
          due: progress ? progress.dueAt <= now : true,
          dueAt: progress?.dueAt.getTime() ?? null,
          level: progress ? levelFromInterval(progress.intervalDays) : 0,
          new: !progress,
        };
      }),
    };
  }

  async recordAnswers(userId: string, input: SubmitAnswersInput) {
    const set = await setsService.requireSet(input.setId);
    setsService.assertCanRead(set, userId);

    const cardIds = input.answers.map((a) => a.cardId);
    const setCards = await db
      .select()
      .from(cards)
      .where(and(eq(cards.setId, input.setId), inArray(cards.id, cardIds)));
    const cardsById = new Map(setCards.map((c) => [c.id, c]));

    for (const answer of input.answers) {
      if (!cardsById.has(answer.cardId)) {
        throw new NotFoundError(`Card ${answer.cardId} not found in this set`);
      }
    }

    const now = new Date();
    const sessionId = input.sessionId ?? createSessionId();
    if (!input.sessionId) {
      await db.insert(studySessions).values({
        id: sessionId,
        userId,
        setId: input.setId,
        mode: "learn",
        startedAt: now,
        cardsSeen: 0,
        correctCount: 0,
      });
    }

    const results = [];
    let correctCount = 0;

    for (const answer of input.answers) {
      const [existing] = await db
        .select()
        .from(cardProgress)
        .where(
          and(
            eq(cardProgress.userId, userId),
            eq(cardProgress.cardId, answer.cardId),
          ),
        )
        .limit(1);

      const next = applyAnswer(
        existing ? toSrsState(existing) : null,
        answer.correct,
        now,
      );

      if (existing) {
        await db
          .update(cardProgress)
          .set({
            difficulty: next.difficulty,
            intervalDays: next.intervalDays,
            lastReview: next.lastReview,
            dueAt: next.dueAt,
            reviewCount: next.reviewCount,
            lapseCount: next.lapseCount,
          })
          .where(
            and(
              eq(cardProgress.userId, userId),
              eq(cardProgress.cardId, answer.cardId),
            ),
          );
      } else {
        await db.insert(cardProgress).values({
          userId,
          cardId: answer.cardId,
          setId: input.setId,
          difficulty: next.difficulty,
          intervalDays: next.intervalDays,
          lastReview: next.lastReview,
          dueAt: next.dueAt,
          reviewCount: next.reviewCount,
          lapseCount: next.lapseCount,
        });
      }

      await db.insert(reviewLogs).values({
        id: createReviewLogId(),
        userId,
        cardId: answer.cardId,
        setId: input.setId,
        sessionId,
        reviewedAt: now,
        correct: answer.correct,
        responseMs: answer.responseMs ?? 0,
        levelAfter: next.levelAfter,
        intervalAfterDays: next.intervalAfterDays,
      });

      if (answer.correct) correctCount += 1;
      results.push({
        cardId: answer.cardId,
        correct: answer.correct,
        levelAfter: next.levelAfter,
        intervalAfterDays: next.intervalAfterDays,
        dueAt: next.dueAt.getTime(),
      });
    }

    await db
      .update(studySessions)
      .set({
        cardsSeen: sql`${studySessions.cardsSeen} + ${input.answers.length}`,
        correctCount: sql`${studySessions.correctCount} + ${correctCount}`,
        endedAt: now,
      })
      .where(eq(studySessions.id, sessionId));

    return { sessionId, setId: input.setId, results };
  }

  async submitTest(setId: string, userId: string, input: SubmitTestInput) {
    const set = await setsService.requireSet(setId);
    setsService.assertCanRead(set, userId);

    const cardIds = input.answers.map((a) => a.cardId);
    const setCards = await db
      .select()
      .from(cards)
      .where(and(eq(cards.setId, setId), inArray(cards.id, cardIds)));
    const cardsById = new Map(setCards.map((c) => [c.id, c]));

    const mistakes = [];
    const graded = [];
    let correctCount = 0;

    for (const answer of input.answers) {
      const card = cardsById.get(answer.cardId);
      if (!card) {
        throw new NotFoundError(`Card ${answer.cardId} not found in this set`);
      }
      const promptSide = answer.promptSide ?? "term";
      const expected =
        promptSide === "term" ? card.definitionText : card.termText;
      const correct =
        answer.given.trim().toLowerCase() === expected.trim().toLowerCase();
      if (correct) correctCount += 1;
      else {
        mistakes.push({
          cardId: card.id,
          promptSide,
          given: answer.given,
          expected,
          term: card.termText,
          definition: card.definitionText,
        });
      }
      graded.push({
        cardId: card.id,
        correct,
        given: answer.given,
        expected,
      });
    }

    const now = new Date();
    const sessionId = input.sessionId ?? createSessionId();
    await db.insert(studySessions).values({
      id: sessionId,
      userId,
      setId,
      mode: "test",
      startedAt: now,
      endedAt: now,
      cardsSeen: input.answers.length,
      correctCount,
    });

    const total = input.answers.length;
    const scorePercent =
      total === 0 ? 0 : Math.round((correctCount / total) * 100);

    return {
      sessionId,
      setId,
      total,
      correctCount,
      incorrectCount: total - correctCount,
      scorePercent,
      mistakes,
      answers: graded,
      submittedAt: now.getTime(),
    };
  }

  async getTestHistory(setId: string, userId: string) {
    const set = await setsService.requireSet(setId);
    setsService.assertCanRead(set, userId);

    const sessions = await db
      .select()
      .from(studySessions)
      .where(
        and(
          eq(studySessions.userId, userId),
          eq(studySessions.setId, setId),
          eq(studySessions.mode, "test"),
        ),
      )
      .orderBy(desc(studySessions.startedAt));

    return sessions.map((session) => ({
      id: session.id,
      setId: session.setId,
      startedAt: session.startedAt.getTime(),
      endedAt: session.endedAt?.getTime() ?? null,
      cardsSeen: session.cardsSeen,
      correctCount: session.correctCount,
      scorePercent:
        session.cardsSeen === 0
          ? 0
          : Math.round((session.correctCount / session.cardsSeen) * 100),
    }));
  }

  async submitMatchScore(
    setId: string,
    userId: string,
    input: MatchScoreInput,
  ) {
    const set = await setsService.requireSet(setId);
    setsService.assertCanRead(set, userId);

    const now = new Date();
    const startedAt = new Date(now.getTime() - input.timeSeconds * 1000);
    const sessionId = createSessionId();

    await db.insert(studySessions).values({
      id: sessionId,
      userId,
      setId,
      mode: "match",
      startedAt,
      endedAt: now,
      cardsSeen: input.cardsMatched ?? set.cardCount,
      correctCount: 1,
    });

    return {
      sessionId,
      setId,
      timeSeconds: input.timeSeconds,
      submittedAt: now.getTime(),
    };
  }

  async getMatchLeaderboard(setId: string, userId: string) {
    const set = await setsService.requireSet(setId);
    setsService.assertCanRead(set, userId);

    const sessions = await db
      .select()
      .from(studySessions)
      .where(
        and(eq(studySessions.setId, setId), eq(studySessions.mode, "match")),
      );

    const withDuration = sessions
      .filter((s) => s.endedAt)
      .map((s) => ({
        sessionId: s.id,
        userId: s.userId,
        timeSeconds: Math.max(
          0,
          (s.endedAt!.getTime() - s.startedAt.getTime()) / 1000,
        ),
        completedAt: s.endedAt!.getTime(),
      }))
      .sort((a, b) => a.timeSeconds - b.timeSeconds);

    const personal = withDuration.filter((s) => s.userId === userId);
    const personalBest = personal[0] ?? null;

    const bestByUser = new Map<string, (typeof withDuration)[number]>();
    for (const entry of withDuration) {
      if (!bestByUser.has(entry.userId)) {
        bestByUser.set(entry.userId, entry);
      }
    }

    return {
      setId,
      personalBest,
      topTimes: [...bestByUser.values()].slice(0, 10),
    };
  }

  async getSetProgress(setId: string, userId: string) {
    const set = await setsService.requireSet(setId);
    setsService.assertCanRead(set, userId);
    const now = new Date();

    const setCards = await db
      .select()
      .from(cards)
      .where(eq(cards.setId, setId))
      .orderBy(cards.position);

    const progressRows = await db
      .select()
      .from(cardProgress)
      .where(
        and(eq(cardProgress.userId, userId), eq(cardProgress.setId, setId)),
      );
    const progressByCard = new Map(progressRows.map((p) => [p.cardId, p]));

    const counts = { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0 };
    let dueCount = 0;

    const cardStates = setCards.map((card) => {
      const progress = progressByCard.get(card.id);
      const level = progress ? levelFromInterval(progress.intervalDays) : 0;
      counts[level as 0 | 1 | 2 | 3 | 4] += 1;
      const due = progress ? progress.dueAt <= now : true;
      if (due) dueCount += 1;
      return {
        cardId: card.id,
        level,
        due,
        dueAt: progress?.dueAt.getTime() ?? null,
        reviewCount: progress?.reviewCount ?? 0,
        lapseCount: progress?.lapseCount ?? 0,
        intervalDays: progress?.intervalDays ?? 0,
      };
    });

    return {
      setId,
      total: setCards.length,
      dueCount,
      newCount: counts[0],
      countsByLevel: counts,
      cards: cardStates,
    };
  }
}

export const studyService = new StudyService();
