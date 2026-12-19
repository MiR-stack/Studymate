import { Hono } from "hono";
import { authMiddleware, optionalAuthMiddleware } from "../middlewares/auth.middleware";
import { parseBody } from "../utils/validate";
import {
  CreateCardSchema,
  CreateSetSchema,
  ImportSetSchema,
  UpdateCardSchema,
  UpdateSetSchema,
} from "../schemas/apiRequests";
import { setsService } from "../services/sets.service";
import { cardsService } from "../services/cards.service";
import { studyService } from "../services/study.service";

const sets = new Hono();

sets.get("/", authMiddleware, async (c) => {
  const userId = c.get("userId") as string;
  const result = await setsService.list(userId, {
    search: c.req.query("search"),
    sort: c.req.query("sort"),
    tag: c.req.query("tag"),
  });
  return c.json({ sets: result });
});

sets.post("/", authMiddleware, async (c) => {
  const userId = c.get("userId") as string;
  const body = parseBody(CreateSetSchema, await c.req.json());
  const set = await setsService.create(userId, body);
  return c.json({ set }, 201);
});

sets.post("/import", authMiddleware, async (c) => {
  const userId = c.get("userId") as string;
  const body = parseBody(ImportSetSchema, await c.req.json());
  const set = await setsService.importFromText(userId, body);
  return c.json({ set }, 201);
});

sets.get("/:id/progress", authMiddleware, async (c) => {
  const userId = c.get("userId") as string;
  const progress = await studyService.getSetProgress(c.req.param("id"), userId);
  return c.json({ progress });
});

sets.get("/:id", optionalAuthMiddleware, async (c) => {
  const userId = c.get("userId") as string | undefined;
  const set = await setsService.getById(c.req.param("id"), userId);
  return c.json({ set });
});

async function updateSet(c: any, replaceCards: boolean) {
  const userId = c.get("userId") as string;
  const body = parseBody(UpdateSetSchema, await c.req.json());
  const set = await setsService.update(
    c.req.param("id"),
    userId,
    body,
    replaceCards || Boolean(body.replaceCards),
  );
  return c.json({ set });
}

sets.put("/:id", authMiddleware, (c) => updateSet(c, true));
sets.patch("/:id", authMiddleware, (c) => updateSet(c, false));

sets.delete("/:id", authMiddleware, async (c) => {
  const userId = c.get("userId") as string;
  const result = await setsService.remove(c.req.param("id"), userId);
  return c.json(result);
});

sets.post("/:setId/cards", authMiddleware, async (c) => {
  const userId = c.get("userId") as string;
  const body = parseBody(CreateCardSchema, await c.req.json());
  const card = await cardsService.add(c.req.param("setId"), userId, body);
  return c.json({ card }, 201);
});

sets.patch("/:setId/cards/:cardId", authMiddleware, async (c) => {
  const userId = c.get("userId") as string;
  const body = parseBody(UpdateCardSchema, await c.req.json());
  const card = await cardsService.update(
    c.req.param("setId"),
    c.req.param("cardId"),
    userId,
    body,
  );
  return c.json({ card });
});

sets.delete("/:setId/cards/:cardId", authMiddleware, async (c) => {
  const userId = c.get("userId") as string;
  const result = await cardsService.remove(
    c.req.param("setId"),
    c.req.param("cardId"),
    userId,
  );
  return c.json(result);
});

export default sets;
