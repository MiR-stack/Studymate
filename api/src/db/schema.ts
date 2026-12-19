import {
  pgTable,
  text,
  timestamp,
  integer,
  boolean,
  primaryKey,
  pgEnum,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

// Enums
export const studyModeEnum = pgEnum("study_mode", [
  "flashcards",
  "learn",
  "write",
  "test",
  "match",
  "spaced",
]);

export const oauthProviderEnum = pgEnum("oauth_provider", [
  "google",
  "facebook",
]);

export const visibilityEnum = pgEnum("visibility", [
  "private",
  "password",
  "class",
  "public",
]);

export const classRoleEnum = pgEnum("class_role", ["teacher", "student"]);

// ==================== Users ====================

export const users = pgTable("users", {
  id: text("id").primaryKey(),
  username: text("username").notNull().unique(),
  displayName: text("display_name").notNull(),
  email: text("email").notNull().unique(),
  avatarUrl: text("avatar_url"),
  locale: text("locale").notNull().default("en-US"),
  timeZone: text("time_zone").notNull().default("UTC"),

  // Settings (stored as JSON)
  dailyGoalCards: integer("daily_goal_cards").notNull().default(20),
  defaultStudyMode: studyModeEnum("default_study_mode")
    .notNull()
    .default("flashcards"),
  shuffleByDefault: boolean("shuffle_by_default").notNull().default(true),
  startWith: text("start_with", { enum: ["term", "definition"] })
    .notNull()
    .default("term"),

  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const userStudyProfiles = pgTable("user_study_profiles", {
  userId: text("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  avgAnswerMs: integer("avg_answer_ms"),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// OAuth Accounts - links users to their OAuth providers
export const oauthAccounts = pgTable(
  "oauth_accounts",
  {
    provider: oauthProviderEnum("provider").notNull(),
    providerUserId: text("provider_user_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    expiresAt: timestamp("expires_at"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => ({
    pk: primaryKey({ columns: [table.provider, table.providerUserId] }),
  }),
);

// ==================== Content ====================

export const studySets = pgTable("study_sets", {
  id: text("id").primaryKey(),
  ownerId: text("owner_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  description: text("description"),
  termLanguage: text("term_language"),
  definitionLanguage: text("definition_language"),
  visibility: visibilityEnum("visibility").notNull().default("private"),
  editableBy: text("editable_by", { enum: ["owner", "password"] })
    .notNull()
    .default("owner"),
  tags: text("tags").array().notNull().default([]),
  coverImageUrl: text("cover_image_url"),
  cardCount: integer("card_count").notNull().default(0),
  forkedFromSetId: text("forked_from_set_id"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
  deletedAt: timestamp("deleted_at"),
});

export const cards = pgTable("cards", {
  id: text("id").primaryKey(),
  setId: text("set_id")
    .notNull()
    .references(() => studySets.id, { onDelete: "cascade" }),
  position: integer("position").notNull(),

  // Term side
  termText: text("term_text").notNull(),
  termImageUrl: text("term_image_url"),
  termAudioUrl: text("term_audio_url"),

  // Definition side
  definitionText: text("definition_text").notNull(),
  definitionImageUrl: text("definition_image_url"),
  definitionAudioUrl: text("definition_audio_url"),

  hint: text("hint"),
  notes: text("notes"),

  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// ==================== Organization ====================

export const folders = pgTable("folders", {
  id: text("id").primaryKey(),
  ownerId: text("owner_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  description: text("description"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const folderSets = pgTable(
  "folder_sets",
  {
    folderId: text("folder_id")
      .notNull()
      .references(() => folders.id, { onDelete: "cascade" }),
    setId: text("set_id")
      .notNull()
      .references(() => studySets.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
    addedAt: timestamp("added_at").notNull().defaultNow(),
  },
  (table) => ({
    pk: primaryKey({ columns: [table.folderId, table.setId] }),
  }),
);

export const savedSets = pgTable(
  "saved_sets",
  {
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    setId: text("set_id")
      .notNull()
      .references(() => studySets.id, { onDelete: "cascade" }),
    savedAt: timestamp("saved_at").notNull().defaultNow(),
  },
  (table) => ({
    pk: primaryKey({ columns: [table.userId, table.setId] }),
  }),
);

// ==================== Classes ====================

export const classrooms = pgTable("classrooms", {
  id: text("id").primaryKey(),
  ownerId: text("owner_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  description: text("description"),
  school: text("school"),
  joinCode: text("join_code").notNull().unique(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const classMembers = pgTable(
  "class_members",
  {
    classId: text("class_id")
      .notNull()
      .references(() => classrooms.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    role: classRoleEnum("role").notNull(),
    joinedAt: timestamp("joined_at").notNull().defaultNow(),
  },
  (table) => ({
    pk: primaryKey({ columns: [table.classId, table.userId] }),
  }),
);

export const classSets = pgTable(
  "class_sets",
  {
    classId: text("class_id")
      .notNull()
      .references(() => classrooms.id, { onDelete: "cascade" }),
    setId: text("set_id")
      .notNull()
      .references(() => studySets.id, { onDelete: "cascade" }),
    addedById: text("added_by_id")
      .notNull()
      .references(() => users.id),
    addedAt: timestamp("added_at").notNull().defaultNow(),
  },
  (table) => ({
    pk: primaryKey({ columns: [table.classId, table.setId] }),
  }),
);

// ==================== Progress ====================

export const cardProgress = pgTable(
  "card_progress",
  {
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    cardId: text("card_id")
      .notNull()
      .references(() => cards.id, { onDelete: "cascade" }),
    setId: text("set_id")
      .notNull()
      .references(() => studySets.id, { onDelete: "cascade" }),

    // Spaced repetition state
    difficulty: integer("difficulty").notNull(),
    intervalDays: integer("interval_days").notNull(),
    lastReview: timestamp("last_review").notNull(),
    dueAt: timestamp("due_at").notNull(),

    reviewCount: integer("review_count").notNull().default(0),
    lapseCount: integer("lapse_count").notNull().default(0),
  },
  (table) => ({
    pk: primaryKey({ columns: [table.userId, table.cardId] }),
  }),
);

export const starredCards = pgTable(
  "starred_cards",
  {
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    cardId: text("card_id")
      .notNull()
      .references(() => cards.id, { onDelete: "cascade" }),
    starredAt: timestamp("starred_at").notNull().defaultNow(),
  },
  (table) => ({
    pk: primaryKey({ columns: [table.userId, table.cardId] }),
  }),
);

export const studySessions = pgTable("study_sessions", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  setId: text("set_id")
    .notNull()
    .references(() => studySets.id, { onDelete: "cascade" }),
  mode: studyModeEnum("mode").notNull(),
  startedAt: timestamp("started_at").notNull().defaultNow(),
  endedAt: timestamp("ended_at"),
  cardsSeen: integer("cards_seen").notNull().default(0),
  correctCount: integer("correct_count").notNull().default(0),
});

export const reviewLogs = pgTable("review_logs", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  cardId: text("card_id")
    .notNull()
    .references(() => cards.id, { onDelete: "cascade" }),
  setId: text("set_id")
    .notNull()
    .references(() => studySets.id, { onDelete: "cascade" }),
  sessionId: text("session_id").references(() => studySessions.id),
  reviewedAt: timestamp("reviewed_at").notNull().defaultNow(),
  correct: boolean("correct").notNull(),
  responseMs: integer("response_ms").notNull(),
  levelAfter: integer("level_after").notNull(),
  intervalAfterDays: integer("interval_after_days").notNull(),
});

// ==================== Relations ====================

export const usersRelations = relations(users, ({ one, many }) => ({
  studyProfile: one(userStudyProfiles),
  oauthAccounts: many(oauthAccounts),
  studySets: many(studySets),
  folders: many(folders),
  savedSets: many(savedSets),
}));

export const oauthAccountsRelations = relations(oauthAccounts, ({ one }) => ({
  user: one(users, {
    fields: [oauthAccounts.userId],
    references: [users.id],
  }),
}));

// Export types
export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;
export type OAuthAccount = typeof oauthAccounts.$inferSelect;
export type InsertOAuthAccount = typeof oauthAccounts.$inferInsert;
