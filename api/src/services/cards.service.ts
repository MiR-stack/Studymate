import { and, eq } from "drizzle-orm";
import { db } from "../db";
import { cards, starredCards } from "../db/schema";
import { createCardId } from "../utils/id";
import { NotFoundError } from "../utils/errors";
import { mapCard } from "../utils/mappers";
import { setsService } from "./sets.service";
import type { z } from "zod";
import type { CreateCardSchema, UpdateCardSchema } from "../schemas/apiRequests";

type CreateCardInput = z.infer<typeof CreateCardSchema>;
type UpdateCardInput = z.infer<typeof UpdateCardSchema>;

function normalizeSide(
  side: string | { text: string; imageUrl?: string; audioUrl?: string },
) {
  if (typeof side === "string") {
    return { text: side, imageUrl: null as string | null, audioUrl: null as string | null };
  }
  return {
    text: side.text,
    imageUrl: side.imageUrl ?? null,
    audioUrl: side.audioUrl ?? null,
  };
}

export class CardsService {
  async add(setId: string, userId: string, input: CreateCardInput) {
    await setsService.requireOwnedSet(setId, userId);

    const existing = await db
      .select({ position: cards.position })
      .from(cards)
      .where(eq(cards.setId, setId));
    const nextPosition =
      input.position ??
      (existing.length
        ? Math.max(...existing.map((c) => c.position)) + 1
        : 0);

    const term = normalizeSide(input.term);
    const definition = normalizeSide(input.definition);
    const now = new Date();

    const [card] = await db
      .insert(cards)
      .values({
        id: createCardId(),
        setId,
        position: nextPosition,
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
      })
      .returning();

    await setsService.syncCardCount(setId);
    const starred = await this.isStarred(userId, card.id);
    return mapCard(card, starred);
  }

  async update(
    setId: string,
    cardId: string,
    userId: string,
    input: UpdateCardInput,
  ) {
    await setsService.requireOwnedSet(setId, userId);
    const card = await this.requireCard(setId, cardId);
    const now = new Date();

    const patch: Partial<typeof cards.$inferInsert> = { updatedAt: now };
    if (input.term !== undefined) {
      const term = normalizeSide(input.term);
      patch.termText = term.text;
      patch.termImageUrl = term.imageUrl;
      patch.termAudioUrl = term.audioUrl;
    }
    if (input.definition !== undefined) {
      const definition = normalizeSide(input.definition);
      patch.definitionText = definition.text;
      patch.definitionImageUrl = definition.imageUrl;
      patch.definitionAudioUrl = definition.audioUrl;
    }
    if (input.hint !== undefined) patch.hint = input.hint;
    if (input.notes !== undefined) patch.notes = input.notes;
    if (input.position !== undefined) patch.position = input.position;

    const [updated] = await db
      .update(cards)
      .set(patch)
      .where(eq(cards.id, card.id))
      .returning();

    if (input.starred !== undefined) {
      await this.setStarred(userId, card.id, input.starred);
    }

    const starred = await this.isStarred(userId, card.id);
    return mapCard(updated, starred);
  }

  async remove(setId: string, cardId: string, userId: string) {
    await setsService.requireOwnedSet(setId, userId);
    const card = await this.requireCard(setId, cardId);
    await db.delete(cards).where(eq(cards.id, card.id));
    await setsService.syncCardCount(setId);
    return { id: card.id, deleted: true };
  }

  async requireCard(setId: string, cardId: string) {
    const [card] = await db
      .select()
      .from(cards)
      .where(and(eq(cards.id, cardId), eq(cards.setId, setId)))
      .limit(1);
    if (!card) {
      throw new NotFoundError("Card not found");
    }
    return card;
  }

  private async isStarred(userId: string, cardId: string) {
    const [row] = await db
      .select()
      .from(starredCards)
      .where(
        and(eq(starredCards.userId, userId), eq(starredCards.cardId, cardId)),
      )
      .limit(1);
    return Boolean(row);
  }

  private async setStarred(userId: string, cardId: string, starred: boolean) {
    if (starred) {
      await db
        .insert(starredCards)
        .values({ userId, cardId, starredAt: new Date() })
        .onConflictDoNothing();
    } else {
      await db
        .delete(starredCards)
        .where(
          and(eq(starredCards.userId, userId), eq(starredCards.cardId, cardId)),
        );
    }
  }
}

export const cardsService = new CardsService();
