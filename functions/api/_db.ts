// Minimal ambient types for Cloudflare Pages Functions & D1 so tsc --noEmit passes
// without requiring @cloudflare/workers-types in package.json.
export interface D1ResultMeta {
  changes?: number;
}

export interface D1Result<T = unknown> {
  results: T[];
  success: boolean;
  meta?: D1ResultMeta;
}

export interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  first<T = Record<string, unknown>>(colName?: string): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<D1Result<T>>;
  run<T = unknown>(): Promise<D1Result<T>>;
}

export interface D1Database {
  prepare(query: string): D1PreparedStatement;
  batch<T = unknown>(statements: D1PreparedStatement[]): Promise<D1Result<T>[]>;
}

export interface Env {
  DB: D1Database;
}

export interface PagesFunctionContext<E = Env> {
  request: Request;
  env: E;
  next: () => Promise<Response>;
}

export type PagesFunction<E = Env> = (
  context: PagesFunctionContext<E>
) => Response | Promise<Response>;

export interface UserRow {
  id: string;
  username: string;
  display_name: string;
  password_hash?: string;
  is_guest: number;
  avatar_id: string;
  points: number;
  matches: number;
  wins: number;
  landmarks_built: number;
  takeovers_done: number;
  created_at: string;
  updated_at: string;
}

export interface PublicUser {
  id: string;
  username: string;
  display_name: string;
  is_guest: boolean;
  avatar_id: string;
  points: number;
  matches: number;
  wins: number;
  landmarks_built: number;
  takeovers_done: number;
  created_at: string;
  updated_at: string;
}

export const ALLOWED_AVATAR_IDS = new Set([
  'sultan',
  'fox',
  'cyborg',
  'lion',
  'wizard',
  'dragon',
]);

let schemaInitialized = false;

export async function ensureBaseTables(db: D1Database): Promise<void> {
  if (schemaInitialized) return;
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        username TEXT UNIQUE NOT NULL,
        display_name TEXT NOT NULL,
        password_hash TEXT NOT NULL,
        is_guest INTEGER DEFAULT 0,
        avatar_id TEXT DEFAULT 'sultan',
        points INTEGER DEFAULT 1000,
        matches INTEGER DEFAULT 0,
        wins INTEGER DEFAULT 0,
        landmarks_built INTEGER DEFAULT 0,
        takeovers_done INTEGER DEFAULT 0,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )`
    )
    .run();

  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS sessions (
        token TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        created_at TEXT NOT NULL
      )`
    )
    .run();

  await db
    .prepare(`CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id)`)
    .run();

  await db
    .prepare(`CREATE INDEX IF NOT EXISTS idx_users_rank ON users(points DESC, wins DESC)`)
    .run();

  schemaInitialized = true;
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return bytesToHex(new Uint8Array(digest));
}

/**
 * Generates a salted SHA-256 password hash using Web Crypto API (zero external packages).
 */
export async function hashPassword(password: string): Promise<string> {
  const saltBytes = new Uint8Array(16);
  crypto.getRandomValues(saltBytes);
  const saltHex = bytesToHex(saltBytes);
  const hashHex = await sha256Hex(`${saltHex}:${password}`);
  return `${saltHex}:${hashHex}`;
}

function timingSafeEqualStr(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [saltHex, expectedHex] = parts;
  if (!saltHex || !expectedHex) return false;
  const computed = await sha256Hex(`${saltHex}:${password}`);
  return timingSafeEqualStr(computed, expectedHex);
}

export function extractBearerToken(request: Request): string | null {
  const authHeader = request.headers.get('Authorization') ?? request.headers.get('authorization');
  if (!authHeader) return null;
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  const token = match?.[1]?.trim();
  return token && token.length >= 16 ? token : null;
}

export function toPublicUser(row: UserRow): PublicUser {
  return {
    id: row.id,
    username: row.username,
    display_name: row.display_name,
    is_guest: Boolean(row.is_guest),
    avatar_id: ALLOWED_AVATAR_IDS.has(row.avatar_id) ? row.avatar_id : 'sultan',
    points: Number(row.points ?? 1000),
    matches: Number(row.matches ?? 0),
    wins: Number(row.wins ?? 0),
    landmarks_built: Number(row.landmarks_built ?? 0),
    takeovers_done: Number(row.takeovers_done ?? 0),
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export async function getAuthUser(
  request: Request,
  env: Env
): Promise<{ user: PublicUser; token: string } | null> {
  const token = extractBearerToken(request);
  if (!token) return null;
  await ensureBaseTables(env.DB);

  const row = await env.DB.prepare(
    `SELECT u.id, u.username, u.display_name, u.is_guest, u.avatar_id,
            u.points, u.matches, u.wins, u.landmarks_built, u.takeovers_done,
            u.created_at, u.updated_at
     FROM sessions s
     INNER JOIN users u ON u.id = s.user_id
     WHERE s.token = ?
     LIMIT 1`
  )
    .bind(token)
    .first<UserRow>();

  if (!row) return null;
  return { user: toPublicUser(row), token };
}

export function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

export function sanitizeDisplayName(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/\s+/g, ' ').trim().slice(0, 24);
}

export function normalizeUsername(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.trim().toLowerCase();
}

export function isValidUsername(username: string): boolean {
  return /^[a-z0-9_]{3,20}$/.test(username);
}

export function sanitizeAvatarId(raw: unknown): string {
  if (typeof raw === 'string' && ALLOWED_AVATAR_IDS.has(raw)) {
    return raw;
  }
  return 'sultan';
}
