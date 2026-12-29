import { Hono } from "hono";
import {
  authMiddleware,
  beaconAuthMiddleware,
} from "../middlewares/auth.middleware";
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

study.get("/queue", authMiddleware, async (c) => {
  const userId = c.get("userId") as string;
  const setId = c.req.query("setId");
  if (!setId) throw new ValidationError("setId is required");
  const limit = c.req.query("limit")
    ? Number.parseInt(c.req.query("limit")!, 10)
    : 20;
  if (Number.isNaN(limit) || limit < 1) {
    throw new ValidationError("limit must be a positive integer");
  }
  const queue = await studyService.getQueue(
    userId,
    setId,
    Math.min(limit, 100),
  );
  return c.json({ queue });
});

// Use beaconAuthMiddleware for this endpoint to support sendBeacon
study.post("/answers", beaconAuthMiddleware, async (c) => {
  const userId = c.get("userId") as string;

  // Get body from context if it was set by beaconAuthMiddleware, otherwise parse normally
  const rawBody = c.get("requestBody") || (await c.req.json());
  const body = parseBody(SubmitAnswersSchema, rawBody);

  const result = await studyService.recordAnswers(userId, body);
  return c.json(result);
});

study.get("/:setId/learn", authMiddleware, async (c) => {
  const userId = c.get("userId") as string;
  const learn = await studyService.getLearnState(c.req.param("setId"), userId);
  return c.json({ learn });
});

study.post("/:setId/learn/answer", authMiddleware, async (c) => {
  const userId = c.get("userId") as string;
  const body = parseBody(LearnAnswerSchema, await c.req.json());
  const result = await studyService.recordLearnAnswer(
    c.req.param("setId"),
    userId,
    body,
  );
  return c.json(result);
});

study.post("/:setId/learn/reset", authMiddleware, async (c) => {
  const userId = c.get("userId") as string;
  const result = await studyService.resetLearnProgress(
    c.req.param("setId"),
    userId,
  );
  return c.json(result);
});

study.post("/:setId/test/submit", authMiddleware, async (c) => {
  const userId = c.get("userId") as string;
  const body = parseBody(SubmitTestSchema, await c.req.json());
  const result = await studyService.submitTest(
    c.req.param("setId"),
    userId,
    body,
  );
  return c.json(result);
});

study.get("/:setId/test/history", authMiddleware, async (c) => {
  const userId = c.get("userId") as string;
  const history = await studyService.getTestHistory(
    c.req.param("setId"),
    userId,
  );
  return c.json({ history });
});

study.post("/:setId/match/score", authMiddleware, async (c) => {
  const userId = c.get("userId") as string;
  const body = parseBody(MatchScoreSchema, await c.req.json());
  const result = await studyService.submitMatchScore(
    c.req.param("setId"),
    userId,
    body,
  );
  return c.json(result);
});

study.get("/:setId/match/leaderboard", authMiddleware, async (c) => {
  const userId = c.get("userId") as string;
  const leaderboard = await studyService.getMatchLeaderboard(
    c.req.param("setId"),
    userId,
  );
  return c.json({ leaderboard });
});

export default study;
