import "server-only";
import crypto from "node:crypto";
import { connection } from "next/server";
import { cookies } from "next/headers";

const COOKIE_NAME = "vendor_session";
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

function getSecret() {
  const secret = process.env.VENDOR_AUTH_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!secret) throw new Error("Missing VENDOR_AUTH_SECRET");
  return secret;
}

function b64url(input: string | Buffer) {
  return Buffer.from(input).toString("base64url");
}
function unb64url(input: string) {
  return Buffer.from(input, "base64url").toString("utf8");
}

export function hashPassword(password: string) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `scrypt$${salt}$${hash}`;
}

export function verifyPassword(password: string, stored: string) {
  const [scheme, salt, hash] = stored.split("$");
  if (scheme !== "scrypt" || !salt || !hash) return false;
  const actual = Buffer.from(hash, "hex");
  const derived = crypto.scryptSync(password, salt, 64);
  if (actual.length !== derived.length) return false;
  return crypto.timingSafeEqual(actual, derived);
}

type SessionPayload = { vid: string; email: string; exp: number };

function sign(payload: SessionPayload) {
  const body = b64url(JSON.stringify(payload));
  const sig = crypto.createHmac("sha256", getSecret()).update(body).digest("base64url");
  return `${body}.${sig}`;
}

function verify(token: string, now: number): SessionPayload | null {
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;
  const expected = crypto.createHmac("sha256", getSecret()).update(body).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const payload = JSON.parse(unb64url(body)) as SessionPayload;
    if (!payload.vid || !payload.exp) return null;
    if (now > payload.exp) return null;
    return payload;
  } catch {
    return null;
  }
}

export async function createVendorSession(vendor: { id: string; email: string }) {
  const token = sign({ vid: vendor.id, email: vendor.email, exp: Date.now() + SESSION_TTL_MS });
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_MS / 1000,
  });
}

export async function clearVendorSession() {
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, "", { httpOnly: true, sameSite: "lax", path: "/", maxAge: 0 });
}

export async function getVendorSession() {
  await connection();
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;
  return verify(token, Date.now());
}
