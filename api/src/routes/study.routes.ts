import { Hono } from "hono";
import { authMiddleware } from "../middlewares/auth.middleware";
import { parseBody } from "../utils/validate";
import { ValidationError } from "../utils/errors";
import {
  LearnAnswerSchema,
  MatchScoreSchema,
  SubmitAnswersSchema,
  SubmitTestSchema,
} from "../schemas/apiRequests";
import { studyService } from "../services/study.service";

const study = new Hono();

study.use("*", authMiddleware);

study.get("/queue", async (c) => {
  const userId = c.get("userId") as string;
  const setId = c.req.query("setId");
  if (!setId) throw new ValidationError("setId is required");
  const limit = c.req.query("limit")
    ? Number.parseInt(c.req.query("limit")!, 10)
    : 20;
  if (Number.isNaN(limit) || limit < 1) {
    throw new ValidationError("limit must be a positive integer");
  }
  const queue = await studyService.getQueue(userId, setId, Math.min(limit, 100));
  return c.json({ queue });
});

study.post("/answers", async (c) => {
  const userId = c.get("userId") as string;
  const body = parseBody(SubmitAnswersSchema, await c.req.json());
  const result = await studyService.recordAnswers(userId, body);
  return c.json(result);
});

study.get("/:setId/learn", async (c) => {
  const userId = c.get("userId") as string;
  const learn = await studyService.getLearnState(c.req.param("setId"), userId);
  return c.json({ learn });
});

study.post("/:setId/learn/answer", async (c) => {
  const userId = c.get("userId") as string;
  const body = parseBody(LearnAnswerSchema, await c.req.json());
  const result = await studyService.recordLearnAnswer(
    c.req.param("setId"),
    userId,
    body,
  );
  return c.json(result);
});

study.post("/:setId/learn/reset", async (c) => {
  const userId = c.get("userId") as string;
  const result = await studyService.resetLearnProgress(
    c.req.param("setId"),
    userId,
  );
  return c.json(result);
});

study.post("/:setId/test/submit", async (c) => {
  const userId = c.get("userId") as string;
  const body = parseBody(SubmitTestSchema, await c.req.json());
  const result = await studyService.submitTest(c.req.param("setId"), userId, body);
  return c.json(result);
});

study.get("/:setId/test/history", async (c) => {
  const userId = c.get("userId") as string;
  const history = await studyService.getTestHistory(
    c.req.param("setId"),
    userId,
  );
  return c.json({ history });
});

study.post("/:setId/match/score", async (c) => {
  const userId = c.get("userId") as string;
  const body = parseBody(MatchScoreSchema, await c.req.json());
  const result = await studyService.submitMatchScore(
    c.req.param("setId"),
    userId,
    body,
  );
  return c.json(result);
});

study.get("/:setId/match/leaderboard", async (c) => {
  const userId = c.get("userId") as string;
  const leaderboard = await studyService.getMatchLeaderboard(
    c.req.param("setId"),
    userId,
  );
  return c.json({ leaderboard });
});

export default study;
