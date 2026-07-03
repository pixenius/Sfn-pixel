import type { ProjectId } from "./primitives";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  newsletter: boolean;
  createdAt: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface RegisterInput extends LoginInput {
  name: string;
  password_confirmation: string;
  newsletter: boolean;
}

export interface AuthTokenResponse {
  token: string;
}

export interface SeparateRequest {
  width: number;
  height: number;
  bytes: number;
  mimetype: string;
  histogram: string;
  colors: string;
  app_name: string;
  app_version: string;
  i18n: string;
}

export interface SeparateResponse {
  ok: true;
  exportId: string;
}

export interface TelemetryService {
  // fire-and-forget: never blocks export, never throws into the caller
  trackExport(input: { projectId: ProjectId; layerCount: number; colors: 6 | 12 }): void;
}

export interface ExportApi {
  // local export only — no network round trip required before producing
  // output (Decision 4, blueprint Section 10).
  exportProject(layers: { name: string; bytes: Uint8Array }[]): Promise<Blob>;
}
