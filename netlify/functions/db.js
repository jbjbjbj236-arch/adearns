const { createClient } = require("@libsql/client");

const db = createClient({
  url: process.env.TURSO_DATABASE_URL,
  authToken: process.env.TURSO_AUTH_TOKEN,
});

function parseJSON(value, fallback) {
  if (value == null || value === "") {
    return fallback;
  }

  if (typeof value !== "string") {
    return value;
  }

  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

function formatUser(row) {
  if (!row) return null;

  return {
    ...row,
    watched_ads: parseJSON(row.watched_ads, {}),
    orders: parseJSON(row.orders, []),
    referrals: parseJSON(row.referrals, []),
    unlocked: Number(row.unlocked) === 1 ? 1 : 0,
    balance: Number(row.balance ?? 0),
    joined: Number(row.joined ?? 0),
  };
}

module.exports = { db, formatUser };
