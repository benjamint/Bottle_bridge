import "@vibecodeapp/proxy"; // DO NOT REMOVE OTHERWISE VIBECODE PROXY WILL NOT WORK
import { Hono } from "hono";
import { cors } from "hono/cors";
import "./env";
import { auth } from "./auth";
import { logger } from "hono/logger";
import { listingsRouter } from "./routes/listings";
import { pickupsRouter } from "./routes/pickups";
import { usersRouter } from "./routes/users";
import { createVibecodeSDK, StorageError } from "@vibecodeapp/backend-sdk";

const vibecode = createVibecodeSDK();

// Type the Hono app with user/session variables
const app = new Hono<{
  Variables: {
    user: typeof auth.$Infer.Session.user | null;
    session: typeof auth.$Infer.Session.session | null;
  };
}>();

// CORS middleware - validates origin against allowlist
const allowed = [
  /^http:\/\/localhost(:\d+)?$/,
  /^http:\/\/127\.0\.0\.1(:\d+)?$/,
  /^https:\/\/[a-z0-9-]+\.dev\.vibecode\.run$/,
  /^https:\/\/[a-z0-9-]+\.vibecode\.run$/,
  /^https:\/\/[a-z0-9-]+\.vibecodeapp\.com$/,
];

app.use(
  "*",
  cors({
    origin: (origin) => (origin && allowed.some((re) => re.test(origin)) ? origin : null),
    credentials: true,
  })
);

// Logging
app.use("*", logger());

// Auth middleware - populates user/session for all routes
app.use("*", async (c, next) => {
  const session = await auth.api.getSession({ headers: c.req.raw.headers });
  if (!session) {
    c.set("user", null);
    c.set("session", null);
    await next();
    return;
  }
  c.set("user", session.user);
  c.set("session", session.session);
  await next();
});

// Mount auth handler
app.all('/api/auth/*', async (c) => {
  return auth.handler(c.req.raw);
});

// Health check endpoint
app.get("/health", (c) => c.json({ status: "ok" }));

// API routes
app.route("/api/listings", listingsRouter);
app.route("/api/pickups", pickupsRouter);
app.route("/api/users", usersRouter);

// File upload endpoint
app.post("/api/upload", async (c) => {
  const user = c.get("user");
  if (!user) return c.json({ error: { message: "Unauthorized", code: "UNAUTHORIZED" } }, 401);

  const formData = await c.req.formData();
  const file = formData.get("file");

  if (!file || !(file instanceof File)) {
    return c.json({ error: { message: "No file provided", code: "NO_FILE" } }, 400);
  }

  try {
    const result = await vibecode.storage.upload(file);
    return c.json({ data: result });
  } catch (error) {
    if (error instanceof StorageError) {
      const statusCode = (error.statusCode || 500) as 400 | 401 | 403 | 404 | 500;
      return c.json({ error: { message: error.message, code: "STORAGE_ERROR" } }, statusCode);
    }
    return c.json({ error: { message: "Upload failed", code: "UPLOAD_FAILED" } }, 500);
  }
});

const port = Number(process.env.PORT) || 3000;

export default {
  port,
  fetch: app.fetch,
};

