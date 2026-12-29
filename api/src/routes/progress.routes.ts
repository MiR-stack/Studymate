import { Hono } from "hono";
import { authMiddleware } from "../middlewares/auth.middleware";
import { progressService } from "../services/progress.service";

const progress = new Hono();

progress.use("*", authMiddleware);

// Get overall progress summary for the user
progress.get("/summary", async (c) => {
  const userId = c.get("userId") as string;
  const summary = await progressService.getProgressSummary(userId);
  return c.json({ summary });
});

// Get all due cards for the user
progress.get("/due", async (c) => {
  const userId = c.get("userId") as string;
  const setId = c.req.query("setId");
  const dueCards = await progressService.getDueCards(userId, setId);
  return c.json({ dueCards });
});

// Get starred cards for the user
progress.get("/starred", async (c) => {
  const userId = c.get("userId") as string;
  const setId = c.req.query("setId");
  const starredCards = await progressService.getStarredCards(userId, setId);
  return c.json({ starredCards });
});

// Get progress for all cards in a specific set
progress.get("/sets/:setId", async (c) => {
  const userId = c.get("userId") as string;
  const setId = c.req.param("setId");
  const progress = await progressService.getSetProgress(userId, setId);
  return c.json({ progress });
});

// Reset progress for a specific set
progress.delete("/sets/:setId", async (c) => {
  const userId = c.get("userId") as string;
  const setId = c.req.param("setId");
  const result = await progressService.resetSetProgress(userId, setId);
  return c.json(result);
});

// Get progress for a specific card
progress.get("/cards/:cardId", async (c) => {
  const userId = c.get("userId") as string;
  const cardId = c.req.param("cardId");
  const progress = await progressService.getCardProgress(userId, cardId);
  return c.json({ progress });
});

// Get review history for a specific card
progress.get("/cards/:cardId/history", async (c) => {
  const userId = c.get("userId") as string;
  const cardId = c.req.param("cardId");
  const limitStr = c.req.query("limit");
  const limit = limitStr ? parseInt(limitStr, 10) : 50;
  const history = await progressService.getCardReviewHistory(
    userId,
    cardId,
    limit,
  );
  return c.json({ history });
});

// Reset progress for a specific card
progress.delete("/cards/:cardId", async (c) => {
  const userId = c.get("userId") as string;
  const cardId = c.req.param("cardId");
  const result = await progressService.resetCardProgress(userId, cardId);
  return c.json(result);
});

// Toggle star status for a specific card
progress.post("/cards/:cardId/star", async (c) => {
  const userId = c.get("userId") as string;
  const cardId = c.req.param("cardId");
  const result = await progressService.toggleStarCard(userId, cardId);
  return c.json(result);
});

export default progress;
