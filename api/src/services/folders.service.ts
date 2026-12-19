import { and, desc, eq, sql } from "drizzle-orm";
import { db } from "../db";
import { folderSets, folders, studySets } from "../db/schema";
import { createFolderId } from "../utils/id";
import { ConflictError, ForbiddenError, NotFoundError } from "../utils/errors";
import { mapFolder, mapStudySet } from "../utils/mappers";
import { setsService } from "./sets.service";
import type { z } from "zod";
import type {
  AddFolderSetSchema,
  CreateFolderSchema,
  UpdateFolderSchema,
} from "../schemas/apiRequests";

type CreateFolderInput = z.infer<typeof CreateFolderSchema>;
type UpdateFolderInput = z.infer<typeof UpdateFolderSchema>;
type AddFolderSetInput = z.infer<typeof AddFolderSetSchema>;

export class FoldersService {
  async list(userId: string) {
    const rows = await db
      .select({
        folder: folders,
        setCount: sql<number>`count(${folderSets.setId})::int`,
      })
      .from(folders)
      .leftJoin(folderSets, eq(folderSets.folderId, folders.id))
      .where(eq(folders.ownerId, userId))
      .groupBy(folders.id)
      .orderBy(desc(folders.updatedAt));

    return rows.map((row) => mapFolder(row.folder, { setCount: row.setCount }));
  }

  async getById(folderId: string, userId: string) {
    const folder = await this.requireOwnedFolder(folderId, userId);

    const setRows = await db
      .select({
        set: studySets,
        position: folderSets.position,
        addedAt: folderSets.addedAt,
      })
      .from(folderSets)
      .innerJoin(studySets, eq(studySets.id, folderSets.setId))
      .where(eq(folderSets.folderId, folder.id))
      .orderBy(folderSets.position);

    return {
      ...mapFolder(folder, { setCount: setRows.length }),
      sets: setRows.map((row) => ({
        ...mapStudySet(row.set),
        position: row.position,
        addedAt: row.addedAt.getTime(),
      })),
    };
  }

  async create(userId: string, input: CreateFolderInput) {
    const now = new Date();
    const [folder] = await db
      .insert(folders)
      .values({
        id: createFolderId(),
        ownerId: userId,
        name: input.name,
        description: input.description ?? null,
        createdAt: now,
        updatedAt: now,
      })
      .returning();

    return mapFolder(folder, { setCount: 0 });
  }

  async update(folderId: string, userId: string, input: UpdateFolderInput) {
    const folder = await this.requireOwnedFolder(folderId, userId);
    const [updated] = await db
      .update(folders)
      .set({
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.description !== undefined
          ? { description: input.description }
          : {}),
        updatedAt: new Date(),
      })
      .where(eq(folders.id, folder.id))
      .returning();

    return this.getById(updated.id, userId);
  }

  async remove(folderId: string, userId: string) {
    const folder = await this.requireOwnedFolder(folderId, userId);
    await db.delete(folders).where(eq(folders.id, folder.id));
    return { id: folder.id, deleted: true };
  }

  async addSet(folderId: string, userId: string, input: AddFolderSetInput) {
    const folder = await this.requireOwnedFolder(folderId, userId);
    const set = await setsService.requireSet(input.setId);
    setsService.assertCanRead(set, userId);

    const existing = await db
      .select()
      .from(folderSets)
      .where(
        and(
          eq(folderSets.folderId, folder.id),
          eq(folderSets.setId, set.id),
        ),
      )
      .limit(1);

    if (existing.length) {
      throw new ConflictError("Study set is already in this folder");
    }

    const positions = await db
      .select({ position: folderSets.position })
      .from(folderSets)
      .where(eq(folderSets.folderId, folder.id));
    const nextPosition = positions.length
      ? Math.max(...positions.map((p) => p.position)) + 1
      : 0;

    await db.insert(folderSets).values({
      folderId: folder.id,
      setId: set.id,
      position: nextPosition,
      addedAt: new Date(),
    });

    await db
      .update(folders)
      .set({ updatedAt: new Date() })
      .where(eq(folders.id, folder.id));

    return this.getById(folder.id, userId);
  }

  async removeSet(folderId: string, setId: string, userId: string) {
    const folder = await this.requireOwnedFolder(folderId, userId);
    const deleted = await db
      .delete(folderSets)
      .where(
        and(eq(folderSets.folderId, folder.id), eq(folderSets.setId, setId)),
      )
      .returning();

    if (!deleted.length) {
      throw new NotFoundError("Study set is not in this folder");
    }

    await db
      .update(folders)
      .set({ updatedAt: new Date() })
      .where(eq(folders.id, folder.id));

    return { folderId: folder.id, setId, deleted: true };
  }

  private async requireOwnedFolder(folderId: string, userId: string) {
    const [folder] = await db
      .select()
      .from(folders)
      .where(eq(folders.id, folderId))
      .limit(1);
    if (!folder) {
      throw new NotFoundError("Folder not found");
    }
    if (folder.ownerId !== userId) {
      throw new ForbiddenError("You do not own this folder");
    }
    return folder;
  }
}

export const foldersService = new FoldersService();
