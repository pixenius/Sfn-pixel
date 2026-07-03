import { randomUUID } from "crypto";
import * as http from "http";
import type { IncomingMessage, ServerResponse } from "http";
import type { LoginInput, SeparateRequest } from "@sfn-ink-suite/contracts";
import { ApiError, createSession, createStoredUser, normalizeEmail, toPublicUser, validateRegisterInput, verifyPassword } from "./auth";
import type { ApiConfig } from "./config";
import { loadConfig, PRODUCT_NAME } from "./config";
import { JsonFileStore, type StoredUser } from "./store";

export interface ApiDependencies {
  config?: ApiConfig;
  store?: JsonFileStore;
}

interface RequestContext {
  request: IncomingMessage;
  response: ServerResponse;
  store: JsonFileStore;
  config: ApiConfig;
}

const jsonHeaders = {
  "access-control-allow-headers": "authorization,content-type",
  "access-control-allow-methods": "GET,POST,OPTIONS",
  "access-control-allow-origin": "*",
  "content-type": "application/json",
};

function sendJson(response: ServerResponse, statusCode: number, body: unknown): void {
  response.writeHead(statusCode, jsonHeaders);
  response.end(`${JSON.stringify(body)}\n`);
}

async function readJsonBody<T>(request: IncomingMessage): Promise<T> {
  const chunks: Buffer[] = [];

  for await (const chunk of request) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }

  if (chunks.length === 0) {
    return {} as T;
  }

  return JSON.parse(Buffer.concat(chunks).toString("utf8")) as T;
}

function bearerToken(request: IncomingMessage): string | undefined {
  const authorization = request.headers.authorization;

  if (!authorization?.startsWith("Bearer ")) {
    return undefined;
  }

  return authorization.slice("Bearer ".length);
}

function requireUser(context: RequestContext): StoredUser {
  const token = bearerToken(context.request);
  const session = token ? context.store.findSession(token) : undefined;
  const user = session ? context.store.findUserById(session.userId) : undefined;

  if (!user) {
    throw new ApiError(401, { auth: ["API.AUTH.REQUIRED"] });
  }

  return user;
}

async function register(context: RequestContext): Promise<void> {
  const input = validateRegisterInput(await readJsonBody(context.request));

  if (context.store.findUserByEmail(input.email)) {
    throw new ApiError(422, { email: ["API.EMAIL.TAKEN"] });
  }

  const user = createStoredUser(input);
  const session = createSession(user.id, context.config.tokenTtlMs);

  context.store.insertUser(user);
  context.store.insertSession(session);
  sendJson(context.response, 200, { token: session.token });
}

async function login(context: RequestContext): Promise<void> {
  const input = await readJsonBody<LoginInput>(context.request);
  const email = normalizeEmail(String(input.email ?? ""));
  const password = String(input.password ?? "");
  const user = context.store.findUserByEmail(email);

  if (!user || !verifyPassword(password, user.passwordHash)) {
    throw new ApiError(401, { email: ["API.LOGIN.INVALID"] });
  }

  const session = createSession(user.id, context.config.tokenTtlMs);
  context.store.insertSession(session);
  sendJson(context.response, 200, { token: session.token });
}

function me(context: RequestContext): void {
  sendJson(context.response, 200, toPublicUser(requireUser(context)));
}

async function separate(context: RequestContext): Promise<void> {
  const user = requireUser(context);
  const payload = await readJsonBody<SeparateRequest>(context.request);
  const exportId = randomUUID();

  context.store.insertExport({
    id: exportId,
    userId: user.id,
    payload,
    createdAt: new Date().toISOString(),
  });

  sendJson(context.response, 200, { ok: true, exportId });
}

async function telemetryExport(context: RequestContext): Promise<void> {
  const payload = await readJsonBody(context.request);

  context.store.insertExport({
    id: randomUUID(),
    userId: "anonymous",
    payload,
    createdAt: new Date().toISOString(),
  });

  sendJson(context.response, 202, { ok: true });
}

async function route(context: RequestContext): Promise<void> {
  const requestUrl = new URL(context.request.url ?? "/", "http://127.0.0.1");
  const method = context.request.method ?? "GET";

  if (method === "OPTIONS") {
    context.response.writeHead(204, jsonHeaders);
    context.response.end();
    return;
  }

  if (method === "GET" && requestUrl.pathname === "/health") {
    sendJson(context.response, 200, {
      ok: true,
      app: context.config.productName,
      version: "0.0.0",
    });
    return;
  }

  if (method === "POST" && requestUrl.pathname === "/register") {
    await register(context);
    return;
  }

  if (method === "POST" && requestUrl.pathname === "/login") {
    await login(context);
    return;
  }

  if (method === "GET" && requestUrl.pathname === "/me") {
    me(context);
    return;
  }

  if (method === "POST" && requestUrl.pathname === "/separate") {
    await separate(context);
    return;
  }

  if (method === "POST" && requestUrl.pathname === "/telemetry/export") {
    await telemetryExport(context);
    return;
  }

  sendJson(context.response, 404, { errors: { route: ["API.ROUTE.NOT_FOUND"] } });
}

export function createApiServer(dependencies: ApiDependencies = {}): http.Server {
  const config = dependencies.config ?? loadConfig();
  const store = dependencies.store ?? new JsonFileStore(config.dataDir);

  return http.createServer((request, response) => {
    route({ request, response, store, config }).catch((error: unknown) => {
      if (error instanceof ApiError) {
        sendJson(response, error.statusCode, { errors: error.errors });
        return;
      }

      sendJson(response, 500, { errors: { server: ["API.SOMETHING_WRONG"] } });
    });
  });
}

export function listen(config: ApiConfig = loadConfig()): http.Server {
  const server = createApiServer({ config });

  server.listen(config.port, config.host, () => {
    console.log(`${PRODUCT_NAME} API: http://${config.host}:${config.port}/health`);
  });

  return server;
}
