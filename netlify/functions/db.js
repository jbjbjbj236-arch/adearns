import { createClient } from "@libsql/client";

export const db = createClient({
  url: process.env.TURSO_DATABASE_URL,
  authToken: process.env.TURSO_AUTH_TOKEN,
});

/**
 * Parses a raw Turso row into a clean user object.
 * Turso returns JSON columns as strings — parse them back.
 * @param {Object} row
 * @returns {Object}
 */
export function formatUser(row) {
  return {
    id:           row.id,
    username:     row.username,
    password:     row.password,
    balance:      row.balance ?? 0,
    watched_ads:  safeParseJSON(row.watched_ads,  []),
    orders:       safeParseJSON(row.orders,        []),
    referrals:    safeParseJSON(row.referrals,     []),
    referral_code: row.referral_code ?? null,
    created_at:   row.created_at ?? null,
  };
}

function safeParseJSON(value, fallback) {
  if (value === null || value === undefined) return fallback;
  if (typeof value !== "string") return value;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}
