import { Hono } from "hono";
import { authMiddleware } from "../middlewares/auth.middleware";
import { parseBody } from "../utils/validate";
import {
  AddFolderSetSchema,
  CreateFolderSchema,
  UpdateFolderSchema,
} from "../schemas/apiRequests";
import { foldersService } from "../services/folders.service";

const folders = new Hono();

folders.use("*", authMiddleware);

folders.get("/", async (c) => {
  const userId = c.get("userId") as string;
  const result = await foldersService.list(userId);
  return c.json({ folders: result });
});

folders.post("/", async (c) => {
  const userId = c.get("userId") as string;
  const body = parseBody(CreateFolderSchema, await c.req.json());
  const folder = await foldersService.create(userId, body);
  return c.json({ folder }, 201);
});

folders.get("/:id", async (c) => {
  const userId = c.get("userId") as string;
  const folder = await foldersService.getById(c.req.param("id"), userId);
  return c.json({ folder });
});

folders.patch("/:id", async (c) => {
  const userId = c.get("userId") as string;
  const body = parseBody(UpdateFolderSchema, await c.req.json());
  const folder = await foldersService.update(c.req.param("id"), userId, body);
  return c.json({ folder });
});

folders.delete("/:id", async (c) => {
  const userId = c.get("userId") as string;
  const result = await foldersService.remove(c.req.param("id"), userId);
  return c.json(result);
});

folders.post("/:id/sets", async (c) => {
  const userId = c.get("userId") as string;
  const body = parseBody(AddFolderSetSchema, await c.req.json());
  const folder = await foldersService.addSet(c.req.param("id"), userId, body);
  return c.json({ folder });
});

folders.delete("/:id/sets/:setId", async (c) => {
  const userId = c.get("userId") as string;
  const result = await foldersService.removeSet(
    c.req.param("id"),
    c.req.param("setId"),
    userId,
  );
  return c.json(result);
});

export default folders;
