import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { PriceAlert, PropertyListing, UserProfile } from './types';

interface StoredUser extends UserProfile {
  passwordHash: string;
  passwordSalt: string;
  favorites: PropertyListing[];
  alerts: PriceAlert[];
}

interface DatabaseSchema {
  users: StoredUser[];
}

const DATA_DIR = path.join(process.cwd(), 'data');
const DB_PATH = path.join(DATA_DIR, 'gtnelqotun-db.json');
export const SESSION_COOKIE_NAME = 'gtnelqotun_session';

function getAuthSecret(): string {
  return (
    process.env.AUTH_SECRET ||
    process.env.GEMINI_API_KEY ||
    'gtnelqotun-local-dev-secret-change-in-prod'
  );
}

function readDb(): DatabaseSchema {
  try {
    if (!fs.existsSync(DB_PATH)) {
      return { users: [] };
    }
    const raw = fs.readFileSync(DB_PATH, 'utf8');
    const parsed = JSON.parse(raw) as DatabaseSchema;
    return Array.isArray(parsed.users) ? parsed : { users: [] };
  } catch {
    return { users: [] };
  }
}

function writeDb(db: DatabaseSchema): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), 'utf8');
}

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

export function signSessionToken(userId: string): string {
  const payload = Buffer.from(
    JSON.stringify({ uid: userId, iat: Date.now() })
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', getAuthSecret())
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

export function verifySessionToken(token: string | undefined): string | null {
  if (!token || !token.includes('.')) return null;
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', getAuthSecret())
    .update(payload)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;

  try {
    const decoded = JSON.parse(
      Buffer.from(payload, 'base64url').toString('utf8')
    ) as { uid?: string };
    return decoded.uid || null;
  } catch {
    return null;
  }
}

export function registerUser(
  email: string,
  password: string,
  name?: string
): { user: UserProfile; favorites: PropertyListing[]; alerts: PriceAlert[] } {
  const normalizedEmail = email.trim().toLowerCase();
  if (!normalizedEmail || !normalizedEmail.includes('@')) {
    throw new Error('Bitte gib eine gültige E-Mail-Adresse ein.');
  }
  if (!password || password.length < 6) {
    throw new Error('Das Passwort muss mindestens 6 Zeichen lang sein.');
  }

  const db = readDb();
  if (db.users.some((u) => u.email === normalizedEmail)) {
    throw new Error('Für diese E-Mail-Adresse existiert bereits ein Konto.');
  }

  const salt = crypto.randomBytes(16).toString('hex');
  const stored: StoredUser = {
    id: `usr_${crypto.randomUUID()}`,
    email: normalizedEmail,
    name: (name || normalizedEmail.split('@')[0]).trim(),
    createdAt: Date.now(),
    passwordSalt: salt,
    passwordHash: hashPassword(password, salt),
    favorites: [],
    alerts: [],
  };

  db.users.push(stored);
  writeDb(db);

  return {
    user: {
      id: stored.id,
      email: stored.email,
      name: stored.name,
      createdAt: stored.createdAt,
    },
    favorites: [],
    alerts: [],
  };
}

export function authenticateUser(
  email: string,
  password: string
): { user: UserProfile; favorites: PropertyListing[]; alerts: PriceAlert[] } {
  const normalizedEmail = email.trim().toLowerCase();
  const db = readDb();
  const found = db.users.find((u) => u.email === normalizedEmail);
  if (!found) {
    throw new Error('E-Mail oder Passwort stimmt nicht.');
  }

  const candidateHash = hashPassword(password, found.passwordSalt);
  const a = Buffer.from(candidateHash, 'hex');
  const b = Buffer.from(found.passwordHash, 'hex');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    throw new Error('E-Mail oder Passwort stimmt nicht.');
  }

  return {
    user: {
      id: found.id,
      email: found.email,
      name: found.name,
      createdAt: found.createdAt,
    },
    favorites: found.favorites || [],
    alerts: found.alerts || [],
  };
}

export function getUserById(
  userId: string
): { user: UserProfile; favorites: PropertyListing[]; alerts: PriceAlert[] } | null {
  const db = readDb();
  const found = db.users.find((u) => u.id === userId);
  if (!found) return null;
  return {
    user: {
      id: found.id,
      email: found.email,
      name: found.name,
      createdAt: found.createdAt,
    },
    favorites: found.favorites || [],
    alerts: found.alerts || [],
  };
}

export function syncUserFavorites(
  userId: string,
  favorites: PropertyListing[]
): PropertyListing[] {
  const db = readDb();
  const found = db.users.find((u) => u.id === userId);
  if (!found) throw new Error('Benutzer nicht gefunden.');
  found.favorites = favorites;
  writeDb(db);
  return found.favorites;
}

export function addUserAlert(
  userId: string,
  alert: Omit<PriceAlert, 'id' | 'createdAt' | 'active'>
): PriceAlert[] {
  const db = readDb();
  const found = db.users.find((u) => u.id === userId);
  if (!found) throw new Error('Benutzer nicht gefunden.');

  const newAlert: PriceAlert = {
    ...alert,
    id: `alert_${crypto.randomUUID().slice(0, 8)}`,
    active: true,
    createdAt: Date.now(),
  };

  found.alerts = [newAlert, ...(found.alerts || [])];
  writeDb(db);
  return found.alerts;
}

export function deleteUserAlert(userId: string, alertId: string): PriceAlert[] {
  const db = readDb();
  const found = db.users.find((u) => u.id === userId);
  if (!found) throw new Error('Benutzer nicht gefunden.');

  found.alerts = (found.alerts || []).filter((a) => a.id !== alertId);
  writeDb(db);
  return found.alerts;
}

export function updateAlertCheckStats(
  userId: string,
  alertId: string,
  matchedCount: number
): PriceAlert[] {
  const db = readDb();
  const found = db.users.find((u) => u.id === userId);
  if (!found) return [];

  found.alerts = (found.alerts || []).map((a) =>
    a.id === alertId
      ? { ...a, lastCheckedAt: Date.now(), lastMatchedCount: matchedCount }
      : a
  );
  writeDb(db);
  return found.alerts;
}
