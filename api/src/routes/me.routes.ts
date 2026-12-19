import { Hono } from "hono";
import { authMiddleware } from "../middlewares/auth.middleware";
import { meService } from "../services/me.service";

const me = new Hono();

me.use("*", authMiddleware);

me.get("/recents", async (c) => {
  const userId = c.get("userId") as string;
  const recents = await meService.recents(userId);
  return c.json({ recents });
});

me.get("/stats", async (c) => {
  const userId = c.get("userId") as string;
  const stats = await meService.stats(userId);
  return c.json({ stats });
});

export default me;
