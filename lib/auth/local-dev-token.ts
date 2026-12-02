import crypto from "node:crypto";

import { isRole, type Role } from "@/lib/permissions/rbac";

import type { AuthUser } from "./types";

interface TokenPayload {
  id: string;
  email: string;
  displayName: string;
  role: Role;
  exp: number;
}

const globalForSecret = globalThis as unknown as {
  __bloomstackLocalDevSecret?: string;
};

export function getLocalDevSessionSecret(): string {
  if (process.env.LOCAL_DEV_SESSION_SECRET) {
    return process.env.LOCAL_DEV_SESSION_SECRET;
  }
  if (!globalForSecret.__bloomstackLocalDevSecret) {
    globalForSecret.__bloomstackLocalDevSecret = crypto
      .randomBytes(32)
      .toString("hex");
  }
  return globalForSecret.__bloomstackLocalDevSecret;
}

function signPayload(encoded: string, secret: string): string {
  return crypto.createHmac("sha256", secret).update(encoded).digest("base64url");
}

export function createLocalDevSessionToken(
  user: AuthUser,
  options?: { secret?: string; nodeEnv?: string; ttlSeconds?: number },
): string {
  const nodeEnv = options?.nodeEnv ?? process.env.NODE_ENV;
  if (nodeEnv === "production") {
    throw new Error(
      "Local-dev session tokens cannot be issued in production.",
    );
  }

  const secret = options?.secret ?? getLocalDevSessionSecret();
  const ttlSeconds = options?.ttlSeconds ?? 86_400;
  const payload: TokenPayload = {
    id: user.id,
    email: user.email,
    displayName: user.displayName,
    role: user.role,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };

  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url",
  );
  const sig = signPayload(encoded, secret);
  return `${encoded}.${sig}`;
}

export function verifyLocalDevSessionToken(
  token: string | undefined,
  options?: { secret?: string; nodeEnv?: string },
): AuthUser | null {
  const nodeEnv = options?.nodeEnv ?? process.env.NODE_ENV;
  if (nodeEnv === "production") {
    return null;
  }
  if (!token) return null;

  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, providedSig] = parts;
  if (!encoded || !providedSig) return null;

  const secret = options?.secret ?? getLocalDevSessionSecret();
  const expectedSig = signPayload(encoded, secret);

  const a = Buffer.from(providedSig, "utf8");
  const b = Buffer.from(expectedSig, "utf8");
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8"),
    ) as Partial<TokenPayload>;

    if (
      typeof parsed.id !== "string" ||
      typeof parsed.email !== "string" ||
      typeof parsed.displayName !== "string" ||
      typeof parsed.role !== "string" ||
      !isRole(parsed.role) ||
      typeof parsed.exp !== "number" ||
      parsed.exp < Math.floor(Date.now() / 1000)
    ) {
      return null;
    }

    return {
      id: parsed.id,
      email: parsed.email,
      displayName: parsed.displayName,
      role: parsed.role,
    };
  } catch {
    return null;
  }
}
