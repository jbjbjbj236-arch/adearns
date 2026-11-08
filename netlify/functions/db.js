
const { createClient } = require("@libsql/client");

const db = createClient({
  url: process.env.TURSO_DATABASE_URL,
  authToken: process.env.TURSO_AUTH_TOKEN,
});

// Force schema creation on startup
async function initDB() {
  try {
    await db.execute(`
      CREATE TABLE IF NOT EXISTS users (
        username TEXT PRIMARY KEY,
        email TEXT NOT NULL,
        password TEXT NOT NULL,
        balance REAL NOT NULL DEFAULT 0,
        country TEXT DEFAULT 'Other',
        phone TEXT,
        joined INTEGER NOT NULL,
        unlocked INTEGER NOT NULL DEFAULT 0,
        checkin_day TEXT,
        story_day TEXT,
        watched_ads TEXT DEFAULT '{}',
        referred_by TEXT,
        referrals TEXT DEFAULT '[]',
        orders TEXT DEFAULT '[]'
      );
    `);

    await db.execute(`
      CREATE TABLE IF NOT EXISTS cashouts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT NOT NULL,
        amount REAL NOT NULL,
        payout_details TEXT NOT NULL,
        phone TEXT,
        country TEXT,
        status TEXT DEFAULT 'pending',
        created_at INTEGER NOT NULL
      );
    `);

    console.log("Database tables initialized successfully.");
  } catch (err) {
    console.error("Database init error:", err);
  }
}

initDB();

module.exports = { db };
