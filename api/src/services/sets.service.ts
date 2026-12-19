import { and, asc, desc, eq, ilike, isNull, or, sql, type SQL } from "drizzle-orm";
import { db } from "../db";
import { cards, starredCards, studySets } from "../db/schema";
import { createCardId, createSetId } from "../utils/id";
import { ForbiddenError, NotFoundError, ValidationError } from "../utils/errors";
import { mapCard, mapStudySet } from "../utils/mappers";
import type { z } from "zod";
import type {
  CardInputSchema,
  CardSideInputSchema,
  CreateSetSchema,
  ImportSetSchema,
  UpdateSetSchema,
} from "../schemas/apiRequests";

type CardInput = z.infer<typeof CardInputSchema>;
type CardSideInput = z.infer<typeof CardSideInputSchema>;
type CreateSetInput = z.infer<typeof CreateSetSchema>;
type UpdateSetInput = z.infer<typeof UpdateSetSchema>;
type ImportSetInput = z.infer<typeof ImportSetSchema>;

function normalizeSide(side: CardSideInput) {
  if (typeof side === "string") {
    return { text: side, imageUrl: null as string | null, audioUrl: null as string | null };
  }
  return {
    text: side.text,
    imageUrl: side.imageUrl ?? null,
    audioUrl: side.audioUrl ?? null,
  };
}

function normalizeTags(tags?: string[]) {
  if (!tags) return [];
  return [...new Set(tags.map((t) => t.trim().toLowerCase()).filter(Boolean))];
}

export class SetsService {
  async list(
    userId: string,
    query: { search?: string; sort?: string; tag?: string },
  ) {
    const filters: SQL[] = [
      eq(studySets.ownerId, userId),
      isNull(studySets.deletedAt),
    ];

    if (query.search) {
      const term = `%${query.search}%`;
      const searchFilter = or(
        ilike(studySets.title, term),
        ilike(studySets.description, term),
      );
      if (searchFilter) filters.push(searchFilter);
    }

    if (query.tag) {
      filters.push(
        sql`${query.tag.toLowerCase()} = ANY (${studySets.tags})`,
      );
    }

    const sort = query.sort ?? "updatedAt";
    const orderBy =
      sort === "title"
        ? asc(studySets.title)
        : sort === "createdAt"
          ? desc(studySets.createdAt)
          : sort === "cardCount"
            ? desc(studySets.cardCount)
            : desc(studySets.updatedAt);

    const rows = await db
      .select()
      .from(studySets)
      .where(and(...filters))
      .orderBy(orderBy);

    return rows.map(mapStudySet);
  }

  async getById(setId: string, userId?: string) {
    const set = await this.requireSet(setId, { includeDeleted: true });
    if (set.deletedAt) {
      throw new NotFoundError("Study set not found");
    }
    this.assertCanRead(set, userId);

    const setCards = await db
      .select()
      .from(cards)
      .where(eq(cards.setId, setId))
      .orderBy(cards.position);

    let starredIds = new Set<string>();
    if (userId) {
      const starred = await db
        .select({ cardId: starredCards.cardId })
        .from(starredCards)
        .where(eq(starredCards.userId, userId));
      starredIds = new Set(starred.map((s) => s.cardId));
    }

    return {
      ...mapStudySet(set),
      cards: setCards.map((card) =>
        mapCard(card, userId ? starredIds.has(card.id) : undefined),
      ),
    };
  }

  async create(userId: string, input: CreateSetInput) {
    const setId = createSetId();
    const now = new Date();
    const cardInputs = input.cards ?? [];

    const [set] = await db
      .insert(studySets)
      .values({
        id: setId,
        ownerId: userId,
        title: input.title,
        description: input.description ?? null,
        termLanguage: input.termLanguage ?? null,
        definitionLanguage: input.definitionLanguage ?? null,
        visibility: input.visibility ?? "private",
        editableBy: input.editableBy ?? "owner",
        tags: normalizeTags(input.tags),
        coverImageUrl: input.coverImageUrl ?? null,
        cardCount: cardInputs.length,
        createdAt: now,
        updatedAt: now,
      })
      .returning();

    if (cardInputs.length) {
      await db.insert(cards).values(
        cardInputs.map((card, index) => this.toCardRow(setId, card, index, now)),
      );
    }

    return this.getById(setId, userId);
  }

  async update(
    setId: string,
    userId: string,
    input: UpdateSetInput,
    replaceCards: boolean,
  ) {
    const set = await this.requireOwnedSet(setId, userId);
    const now = new Date();

    const patch: Partial<typeof studySets.$inferInsert> = { updatedAt: now };
    if (input.title !== undefined) patch.title = input.title;
    if (input.description !== undefined) patch.description = input.description;
    if (input.termLanguage !== undefined) patch.termLanguage = input.termLanguage;
    if (input.definitionLanguage !== undefined) {
      patch.definitionLanguage = input.definitionLanguage;
    }
    if (input.visibility !== undefined) patch.visibility = input.visibility;
    if (input.editableBy !== undefined) patch.editableBy = input.editableBy;
    if (input.tags !== undefined) patch.tags = normalizeTags(input.tags);
    if (input.coverImageUrl !== undefined) patch.coverImageUrl = input.coverImageUrl;

    await db.update(studySets).set(patch).where(eq(studySets.id, set.id));

    if (input.cards) {
      if (replaceCards) {
        await db.delete(cards).where(eq(cards.setId, set.id));
        if (input.cards.length) {
          await db.insert(cards).values(
            input.cards.map((card, index) =>
              this.toCardRow(set.id, card, card.position ?? index, now),
            ),
          );
        }
        await this.syncCardCount(set.id);
      } else {
        await this.upsertCards(set.id, input.cards, now);
      }
    }

    return this.getById(set.id, userId);
  }

  async remove(setId: string, userId: string) {
    const set = await this.requireOwnedSet(setId, userId);
    await db
      .update(studySets)
      .set({ deletedAt: new Date(), updatedAt: new Date() })
      .where(eq(studySets.id, set.id));
    return { id: set.id, deleted: true };
  }

  async importFromText(userId: string, input: ImportSetInput) {
    const parsed = this.parseImport(input.content, input.format ?? "text");
    if (!parsed.length) {
      throw new ValidationError("No cards found in import content");
    }

    return this.create(userId, {
      title: input.title ?? "Imported set",
      description: input.description,
      cards: parsed,
    });
  }

  async requireSet(setId: string, opts?: { includeDeleted?: boolean }) {
    const [set] = await db
      .select()
      .from(studySets)
      .where(eq(studySets.id, setId))
      .limit(1);
    if (!set || (!opts?.includeDeleted && set.deletedAt)) {
      throw new NotFoundError("Study set not found");
    }
    return set;
  }

  async requireOwnedSet(setId: string, userId: string) {
    const set = await this.requireSet(setId);
    if (set.ownerId !== userId) {
      throw new ForbiddenError("You do not own this study set");
    }
    return set;
  }

  assertCanRead(
    set: typeof studySets.$inferSelect,
    userId?: string,
  ) {
    if (set.ownerId === userId) return;
    if (set.visibility === "public") return;
    throw new ForbiddenError("You do not have access to this study set");
  }

  async syncCardCount(setId: string) {
    const [{ count }] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(cards)
      .where(eq(cards.setId, setId));

    await db
      .update(studySets)
      .set({ cardCount: count, updatedAt: new Date() })
      .where(eq(studySets.id, setId));

    return count;
  }

  private async upsertCards(setId: string, inputs: CardInput[], now: Date) {
    const existing = await db
      .select()
      .from(cards)
      .where(eq(cards.setId, setId));
    const byId = new Map(existing.map((c) => [c.id, c]));
    let nextPosition =
      existing.reduce((max, c) => Math.max(max, c.position), -1) + 1;

    for (const input of inputs) {
      if (input.id && byId.has(input.id)) {
        const term = normalizeSide(input.term);
        const definition = normalizeSide(input.definition);
        await db
          .update(cards)
          .set({
            termText: term.text,
            termImageUrl: term.imageUrl,
            termAudioUrl: term.audioUrl,
            definitionText: definition.text,
            definitionImageUrl: definition.imageUrl,
            definitionAudioUrl: definition.audioUrl,
            hint: input.hint ?? null,
            notes: input.notes ?? null,
            ...(input.position !== undefined ? { position: input.position } : {}),
            updatedAt: now,
          })
          .where(eq(cards.id, input.id));
      } else {
        await db.insert(cards).values(
          this.toCardRow(setId, input, input.position ?? nextPosition, now),
        );
        nextPosition += 1;
      }
    }

    await this.syncCardCount(setId);
  }

  private toCardRow(setId: string, input: CardInput, position: number, now: Date) {
    const term = normalizeSide(input.term);
    const definition = normalizeSide(input.definition);
    return {
      id: input.id && !input.id.startsWith("tmp") ? input.id : createCardId(),
      setId,
      position,
      termText: term.text,
      termImageUrl: term.imageUrl,
      termAudioUrl: term.audioUrl,
      definitionText: definition.text,
      definitionImageUrl: definition.imageUrl,
      definitionAudioUrl: definition.audioUrl,
      hint: input.hint ?? null,
      notes: input.notes ?? null,
      createdAt: now,
      updatedAt: now,
    };
  }

  parseImport(content: string, format: "csv" | "text"): CardInput[] {
    const lines = content
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line && !line.startsWith("#"));

    const cards: CardInput[] = [];
    for (const line of lines) {
      let term = "";
      let definition = "";

      if (format === "csv" || line.includes(",")) {
        const match = line.match(/^"([^"]*)"\s*,\s*"([^"]*)"$/);
        if (match) {
          term = match[1];
          definition = match[2];
        } else {
          const idx = line.indexOf(",");
          if (idx === -1) continue;
          term = line.slice(0, idx).trim();
          definition = line.slice(idx + 1).trim();
        }
      } else if (line.includes("\t")) {
        const [t, d] = line.split("\t");
        term = t?.trim() ?? "";
        definition = d?.trim() ?? "";
      } else if (line.includes(" - ")) {
        const idx = line.indexOf(" - ");
        term = line.slice(0, idx).trim();
        definition = line.slice(idx + 3).trim();
      } else if (line.includes("|")) {
        const idx = line.indexOf("|");
        term = line.slice(0, idx).trim();
        definition = line.slice(idx + 1).trim();
      }

      if (term && definition) {
        cards.push({ term, definition });
      }
    }
    return cards;
  }
}

export const setsService = new SetsService();
