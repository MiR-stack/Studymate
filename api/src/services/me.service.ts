import { and, desc, eq, gte, inArray, isNull, sql } from "drizzle-orm";
import { db } from "../db";
import { reviewLogs, studySessions, studySets, users } from "../db/schema";
import { mapStudySet } from "../utils/mappers";
import { NotFoundError } from "../utils/errors";

type UpdateUserSettingsData = {
  dailyGoalCards?: number;
  defaultStudyMode?:
    | "flashcards"
    | "learn"
    | "write"
    | "test"
    | "match"
    | "spaced";
  shuffleByDefault?: boolean;
  startWith?: "term" | "definition";
};

function startOfDayInTimeZone(date: Date, timeZone: string): Date {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const year = Number(parts.find((p) => p.type === "year")?.value);
  const month = Number(parts.find((p) => p.type === "month")?.value);
  const day = Number(parts.find((p) => p.type === "day")?.value);
  return new Date(Date.UTC(year, month - 1, day));
}

function addUtcDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * 24 * 60 * 60 * 1000);
}

function ymd(date: Date, timeZone: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

export class MeService {
  async recents(userId: string, limit = 20) {
    const [sessions, reviews, owned] = await Promise.all([
      db
        .select({
          setId: studySessions.setId,
          startedAt: studySessions.startedAt,
          endedAt: studySessions.endedAt,
        })
        .from(studySessions)
        .where(eq(studySessions.userId, userId))
        .orderBy(desc(studySessions.startedAt))
        .limit(100),
      db
        .select({
          setId: reviewLogs.setId,
          reviewedAt: reviewLogs.reviewedAt,
        })
        .from(reviewLogs)
        .where(eq(reviewLogs.userId, userId))
        .orderBy(desc(reviewLogs.reviewedAt))
        .limit(100),
      db
        .select()
        .from(studySets)
        .where(and(eq(studySets.ownerId, userId), isNull(studySets.deletedAt)))
        .orderBy(desc(studySets.updatedAt))
        .limit(limit),
    ]);

    const latest = new Map<string, number>();
    for (const row of sessions) {
      const ts = (row.endedAt ?? row.startedAt).getTime();
      latest.set(row.setId, Math.max(latest.get(row.setId) ?? 0, ts));
    }
    for (const row of reviews) {
      const ts = row.reviewedAt.getTime();
      latest.set(row.setId, Math.max(latest.get(row.setId) ?? 0, ts));
    }
    for (const set of owned) {
      latest.set(
        set.id,
        Math.max(latest.get(set.id) ?? 0, set.updatedAt.getTime()),
      );
    }

    const orderedIds = [...latest.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit)
      .map(([id]) => id);

    if (!orderedIds.length) return [];

    const setRows = await db
      .select()
      .from(studySets)
      .where(
        and(inArray(studySets.id, orderedIds), isNull(studySets.deletedAt)),
      );
    const byId = new Map(setRows.map((s) => [s.id, s]));

    return orderedIds.flatMap((id) => {
      const set = byId.get(id);
      if (!set) return [];
      return [
        {
          ...mapStudySet(set),
          lastActivityAt: latest.get(id)!,
        },
      ];
    });
  }

  async stats(userId: string) {
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);
    if (!user) throw new NotFoundError("User not found");

    const timeZone = user.timeZone || "UTC";
    const todayStart = startOfDayInTimeZone(new Date(), timeZone);

    const [{ cardsStudiedToday }] = await db
      .select({
        cardsStudiedToday: sql<number>`count(*)::int`,
      })
      .from(reviewLogs)
      .where(
        and(
          eq(reviewLogs.userId, userId),
          gte(reviewLogs.reviewedAt, todayStart),
        ),
      );

    const [{ totalSets }] = await db
      .select({ totalSets: sql<number>`count(*)::int` })
      .from(studySets)
      .where(and(eq(studySets.ownerId, userId), isNull(studySets.deletedAt)));

    const [{ totalCardsStudied }] = await db
      .select({
        totalCardsStudied: sql<number>`count(*)::int`,
      })
      .from(reviewLogs)
      .where(eq(reviewLogs.userId, userId));

    const reviewDays = await db
      .select({
        reviewedAt: reviewLogs.reviewedAt,
      })
      .from(reviewLogs)
      .where(eq(reviewLogs.userId, userId));

    const daySet = new Set(reviewDays.map((r) => ymd(r.reviewedAt, timeZone)));
    let currentStreak = 0;
    let cursor = new Date();
    if (!daySet.has(ymd(cursor, timeZone))) {
      cursor = addUtcDays(todayStart, -1);
    }
    while (daySet.has(ymd(cursor, timeZone))) {
      currentStreak += 1;
      cursor = addUtcDays(startOfDayInTimeZone(cursor, timeZone), -1);
    }

    return {
      cardsStudiedToday,
      dailyGoalCards: user.dailyGoalCards,
      currentStreak,
      totalSets,
      totalCardsStudied,
    };
  }

  async getSettings(userId: string) {
    const [user] = await db
      .select({
        dailyGoalCards: users.dailyGoalCards,
        defaultStudyMode: users.defaultStudyMode,
        shuffleByDefault: users.shuffleByDefault,
        startWith: users.startWith,
      })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);

    if (!user) throw new NotFoundError("User not found");

    return user;
  }

  async updateSettings(userId: string, settings: UpdateUserSettingsData) {
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);

    if (!user) throw new NotFoundError("User not found");

    const updateData: Partial<typeof users.$inferInsert> = {
      updatedAt: new Date(),
    };

    if (settings.dailyGoalCards !== undefined) {
      updateData.dailyGoalCards = settings.dailyGoalCards;
    }
    if (settings.defaultStudyMode !== undefined) {
      updateData.defaultStudyMode = settings.defaultStudyMode;
    }
    if (settings.shuffleByDefault !== undefined) {
      updateData.shuffleByDefault = settings.shuffleByDefault;
    }
    if (settings.startWith !== undefined) {
      updateData.startWith = settings.startWith;
    }

    const [updatedUser] = await db
      .update(users)
      .set(updateData)
      .where(eq(users.id, userId))
      .returning();

    return {
      dailyGoalCards: updatedUser.dailyGoalCards,
      defaultStudyMode: updatedUser.defaultStudyMode,
      shuffleByDefault: updatedUser.shuffleByDefault,
      startWith: updatedUser.startWith,
    };
  }
}

export const meService = new MeService();
