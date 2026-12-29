import { and, eq, gte, inArray, lte, sql } from "drizzle-orm";
import { db } from "../db";
import { cardProgress, cards, reviewLogs, starredCards, studySets } from "../db/schema";
import { NotFoundError } from "../utils/errors";
import { levelFromInterval } from "./srs";

export class ProgressService {
  /**
   * Get progress for all cards in a set
   */
  async getSetProgress(userId: string, setId: string) {
    // Verify set exists and user has access
    const [set] = await db
      .select()
      .from(studySets)
      .where(eq(studySets.id, setId))
      .limit(1);

    if (!set) throw new NotFoundError("Set not found");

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

    const progressMap = new Map(
      progressRows.map((p) => [p.cardId, p]),
    );

    const now = new Date();

    return setCards.map((card) => {
      const progress = progressMap.get(card.id);
      if (!progress) {
        return {
          cardId: card.id,
          status: "new" as const,
          level: 0,
          reviewCount: 0,
          lapseCount: 0,
        };
      }

      const level = levelFromInterval(progress.intervalDays);
      const isDue = progress.dueAt <= now;

      return {
        cardId: card.id,
        status: isDue ? ("due" as const) : ("learning" as const),
        level,
        difficulty: progress.difficulty,
        intervalDays: progress.intervalDays,
        lastReview: progress.lastReview.getTime(),
        dueAt: progress.dueAt.getTime(),
        reviewCount: progress.reviewCount,
        lapseCount: progress.lapseCount,
      };
    });
  }

  /**
   * Get progress for a specific card
   */
  async getCardProgress(userId: string, cardId: string) {
    const [card] = await db
      .select()
      .from(cards)
      .where(eq(cards.id, cardId))
      .limit(1);

    if (!card) throw new NotFoundError("Card not found");

    const [progress] = await db
      .select()
      .from(cardProgress)
      .where(and(eq(cardProgress.userId, userId), eq(cardProgress.cardId, cardId)))
      .limit(1);

    if (!progress) {
      return {
        cardId,
        setId: card.setId,
        status: "new" as const,
        level: 0,
        reviewCount: 0,
        lapseCount: 0,
      };
    }

    const level = levelFromInterval(progress.intervalDays);
    const now = new Date();
    const isDue = progress.dueAt <= now;

    return {
      cardId,
      setId: progress.setId,
      status: isDue ? ("due" as const) : ("learning" as const),
      level,
      difficulty: progress.difficulty,
      intervalDays: progress.intervalDays,
      lastReview: progress.lastReview.getTime(),
      dueAt: progress.dueAt.getTime(),
      reviewCount: progress.reviewCount,
      lapseCount: progress.lapseCount,
    };
  }

  /**
   * Get all due cards for a user across all sets or for a specific set
   */
  async getDueCards(userId: string, setId?: string) {
    const now = new Date();
    
    let query = db
      .select({
        cardId: cardProgress.cardId,
        setId: cardProgress.setId,
        dueAt: cardProgress.dueAt,
        intervalDays: cardProgress.intervalDays,
        reviewCount: cardProgress.reviewCount,
      })
      .from(cardProgress)
      .where(
        and(
          eq(cardProgress.userId, userId),
          lte(cardProgress.dueAt, now),
          setId ? eq(cardProgress.setId, setId) : undefined,
        ),
      )
      .orderBy(cardProgress.dueAt);

    const dueCards = await query;

    return dueCards.map((card) => ({
      cardId: card.cardId,
      setId: card.setId,
      dueAt: card.dueAt.getTime(),
      level: levelFromInterval(card.intervalDays),
      reviewCount: card.reviewCount,
    }));
  }

  /**
   * Get progress summary for a user (overall stats)
   */
  async getProgressSummary(userId: string) {
    const now = new Date();

    // Count cards by status
    const [stats] = await db
      .select({
        totalCards: sql<number>`count(*)::int`,
        dueCards: sql<number>`count(*) filter (where ${cardProgress.dueAt} <= ${now})::int`,
        masteredCards: sql<number>`count(*) filter (where ${cardProgress.intervalDays} >= 21)::int`,
        learningCards: sql<number>`count(*) filter (where ${cardProgress.intervalDays} > 0 and ${cardProgress.intervalDays} < 21)::int`,
        avgReviewCount: sql<number>`avg(${cardProgress.reviewCount})::int`,
        totalReviews: sql<number>`sum(${cardProgress.reviewCount})::int`,
      })
      .from(cardProgress)
      .where(eq(cardProgress.userId, userId));

    // Get study sets with progress
    const setsWithProgress = await db
      .select({
        setId: cardProgress.setId,
        cardCount: sql<number>`count(*)::int`,
        dueCount: sql<number>`count(*) filter (where ${cardProgress.dueAt} <= ${now})::int`,
        masteredCount: sql<number>`count(*) filter (where ${cardProgress.intervalDays} >= 21)::int`,
      })
      .from(cardProgress)
      .where(eq(cardProgress.userId, userId))
      .groupBy(cardProgress.setId);

    return {
      totalCards: stats.totalCards || 0,
      dueCards: stats.dueCards || 0,
      masteredCards: stats.masteredCards || 0,
      learningCards: stats.learningCards || 0,
      newCards: 0, // New cards don't have progress records
      avgReviewCount: stats.avgReviewCount || 0,
      totalReviews: stats.totalReviews || 0,
      sets: setsWithProgress.map((s) => ({
        setId: s.setId,
        cardCount: s.cardCount,
        dueCount: s.dueCount,
        masteredCount: s.masteredCount,
      })),
    };
  }

  /**
   * Get review history for a card
   */
  async getCardReviewHistory(userId: string, cardId: string, limit = 50) {
    const reviews = await db
      .select({
        id: reviewLogs.id,
        reviewedAt: reviewLogs.reviewedAt,
        correct: reviewLogs.correct,
        responseMs: reviewLogs.responseMs,
        levelAfter: reviewLogs.levelAfter,
        intervalAfterDays: reviewLogs.intervalAfterDays,
        sessionId: reviewLogs.sessionId,
      })
      .from(reviewLogs)
      .where(and(eq(reviewLogs.userId, userId), eq(reviewLogs.cardId, cardId)))
      .orderBy(sql`${reviewLogs.reviewedAt} DESC`)
      .limit(limit);

    return reviews.map((r) => ({
      id: r.id,
      reviewedAt: r.reviewedAt.getTime(),
      correct: r.correct,
      responseMs: r.responseMs,
      levelAfter: r.levelAfter,
      intervalAfterDays: r.intervalAfterDays,
      sessionId: r.sessionId,
    }));
  }

  /**
   * Reset progress for a specific card
   */
  async resetCardProgress(userId: string, cardId: string) {
    const [card] = await db
      .select()
      .from(cards)
      .where(eq(cards.id, cardId))
      .limit(1);

    if (!card) throw new NotFoundError("Card not found");

    await db
      .delete(cardProgress)
      .where(and(eq(cardProgress.userId, userId), eq(cardProgress.cardId, cardId)));

    return { cardId, reset: true };
  }

  /**
   * Reset progress for all cards in a set
   */
  async resetSetProgress(userId: string, setId: string) {
    const [set] = await db
      .select()
      .from(studySets)
      .where(eq(studySets.id, setId))
      .limit(1);

    if (!set) throw new NotFoundError("Set not found");

    const result = await db
      .delete(cardProgress)
      .where(and(eq(cardProgress.userId, userId), eq(cardProgress.setId, setId)));

    return { setId, reset: true };
  }

  /**
   * Get starred cards for a user (optionally filtered by set)
   */
  async getStarredCards(userId: string, setId?: string) {
    let query = db
      .select({
        cardId: starredCards.cardId,
        starredAt: starredCards.starredAt,
        setId: cards.setId,
      })
      .from(starredCards)
      .innerJoin(cards, eq(starredCards.cardId, cards.id))
      .where(
        and(
          eq(starredCards.userId, userId),
          setId ? eq(cards.setId, setId) : undefined,
        ),
      )
      .orderBy(sql`${starredCards.starredAt} DESC`);

    const starred = await query;

    return starred.map((s) => ({
      cardId: s.cardId,
      setId: s.setId,
      starredAt: s.starredAt.getTime(),
    }));
  }

  /**
   * Toggle star status for a card
   */
  async toggleStarCard(userId: string, cardId: string) {
    const [card] = await db
      .select()
      .from(cards)
      .where(eq(cards.id, cardId))
      .limit(1);

    if (!card) throw new NotFoundError("Card not found");

    const [existing] = await db
      .select()
      .from(starredCards)
      .where(and(eq(starredCards.userId, userId), eq(starredCards.cardId, cardId)))
      .limit(1);

    if (existing) {
      await db
        .delete(starredCards)
        .where(and(eq(starredCards.userId, userId), eq(starredCards.cardId, cardId)));
      return { cardId, starred: false };
    } else {
      await db.insert(starredCards).values({
        userId,
        cardId,
        starredAt: new Date(),
      });
      return { cardId, starred: true };
    }
  }
}

export const progressService = new ProgressService();
