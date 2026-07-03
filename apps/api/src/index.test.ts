import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import type { AddressInfo } from "net";
import { afterEach, describe, expect, it } from "vitest";
import type { ApiConfig } from "./config";
import { PRODUCT_NAME } from "./config";
import { createApiServer } from "./server";

const servers: Array<{ close: () => Promise<void> }> = [];

function temporaryDataDir(): string {
  return fs.mkdtempSync(path.join(os.tmpdir(), "sfn-ink-suite-api-"));
}

async function startApi(): Promise<string> {
  const config: ApiConfig = {
    productName: PRODUCT_NAME,
    host: "127.0.0.1",
    port: 0,
    dataDir: temporaryDataDir(),
    tokenTtlMs: 60_000,
  };
  const server = createApiServer({ config });

  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  servers.push({
    close: () => new Promise((resolve, reject) => server.close((error) => (error ? reject(error) : resolve()))),
  });

  const address = server.address() as AddressInfo;
  return `http://127.0.0.1:${address.port}`;
}

async function json<T>(response: Response): Promise<T> {
  return response.json() as Promise<T>;
}

afterEach(async () => {
  while (servers.length > 0) {
    await servers.pop()?.close();
  }
});

describe("SFN Ink-Suite API", () => {
  it("reports health with product name", async () => {
    const origin = await startApi();
    const response = await fetch(`${origin}/health`);
    const body = await json<{ ok: boolean; app: string }>(response);

    expect(response.status).toBe(200);
    expect(body).toEqual({ ok: true, app: PRODUCT_NAME, version: "0.0.0" });
  });

  it("registers, authenticates, returns /me, and accepts /separate", async () => {
    const origin = await startApi();
    const registerResponse = await fetch(`${origin}/register`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        name: "SFN Tester",
        email: "tester@sfn.local",
        password: "secret1",
        password_confirmation: "secret1",
        newsletter: false,
      }),
    });
    const registerBody = await json<{ token: string }>(registerResponse);

    expect(registerResponse.status).toBe(200);
    expect(registerBody.token).toMatch(/^[A-Za-z0-9_-]+$/);

    const loginResponse = await fetch(`${origin}/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: "tester@sfn.local", password: "secret1" }),
    });
    const loginBody = await json<{ token: string }>(loginResponse);

    expect(loginResponse.status).toBe(200);
    expect(loginBody.token).toMatch(/^[A-Za-z0-9_-]+$/);

    const meResponse = await fetch(`${origin}/me`, {
      headers: { authorization: `Bearer ${loginBody.token}` },
    });
    const meBody = await json<{ email: string; name: string }>(meResponse);

    expect(meResponse.status).toBe(200);
    expect(meBody).toMatchObject({ email: "tester@sfn.local", name: "SFN Tester" });

    const separateResponse = await fetch(`${origin}/separate`, {
      method: "POST",
      headers: {
        authorization: `Bearer ${loginBody.token}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        width: 100,
        height: 100,
        bytes: 332,
        mimetype: "image/png",
        histogram: "{}",
        colors: "[]",
        app_name: "SFN Ink-Suite-test",
        app_version: "0.0.0",
        i18n: "en",
      }),
    });
    const separateBody = await json<{ ok: boolean; exportId: string }>(separateResponse);

    expect(separateResponse.status).toBe(200);
    expect(separateBody.ok).toBe(true);
    expect(separateBody.exportId).toMatch(/^[0-9a-f-]{36}$/);
  });

  it("rejects /separate without a bearer token", async () => {
    const origin = await startApi();
    const response = await fetch(`${origin}/separate`, { method: "POST" });
    const body = await json<{ errors: { auth: string[] } }>(response);

    expect(response.status).toBe(401);
    expect(body.errors.auth).toEqual(["API.AUTH.REQUIRED"]);
  });
});
