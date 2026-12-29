import { Hono } from "hono";
import { authMiddleware } from "../middlewares/auth.middleware";
import { meService } from "../services/me.service";
import { UpdateUserSettingsSchema } from "../schemas/apiRequests";
import { parseBody as validate } from "../utils/validate";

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

me.get("/settings", async (c) => {
  const userId = c.get("userId") as string;
  const settings = await meService.getSettings(userId);
  return c.json({ settings });
});

me.patch("/settings", async (c) => {
  const userId = c.get("userId") as string;
  const body = await c.req.json();
  const settings = validate(UpdateUserSettingsSchema, body);

  const updatedSettings = await meService.updateSettings(userId, settings);
  return c.json({ settings: updatedSettings });
});

export default me;
