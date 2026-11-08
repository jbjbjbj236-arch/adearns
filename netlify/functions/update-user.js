import { db, formatUser } from "./db.js";

// Maps frontend camelCase keys to SQLite snake_case columns.
// Objects are JSON.stringify'd before insert.
const COLUMN_MAP = {
  balance:     { col: "balance",     serialize: false },
  watchedAds:  { col: "watched_ads", serialize: true  },
  orders:      { col: "orders",      serialize: true  },
  referrals:   { col: "referrals",   serialize: true  },
  referralCode: { col: "referral_code", serialize: false },
};

export const handler = async (event) => {
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, body: JSON.stringify({ error: "Method not allowed" }) };
  }

  let body;
  try {
    body = JSON.parse(event.body ?? "{}");
  } catch {
    return { statusCode: 400, body: JSON.stringify({ error: "Invalid JSON body" }) };
  }

  const { username, updates } = body;

  if (!username || !updates || typeof updates !== "object") {
    return {
      statusCode: 400,
      body: JSON.stringify({ error: "username and updates object are required" }),
    };
  }

  const setClauses = [];
  const args = [];

  for (const [key, value] of Object.entries(updates)) {
    const mapping = COLUMN_MAP[key];
    if (!mapping) continue; // silently skip unknown keys

    const serialized = mapping.serialize ? JSON.stringify(value) : value;
    setClauses.push(`${mapping.col} = ?`);
    args.push(serialized);
  }

  if (setClauses.length === 0) {
    return {
      statusCode: 400,
      body: JSON.stringify({ error: "No valid update keys provided" }),
    };
  }

  args.push(username);

  await db.execute({
    sql: `UPDATE users SET ${setClauses.join(", ")} WHERE username = ?`,
    args,
  });

  const result = await db.execute({
    sql: "SELECT * FROM users WHERE username = ?",
    args: [username],
  });

  if (result.rows.length === 0) {
    return { statusCode: 404, body: JSON.stringify({ error: "User not found" }) };
  }

  const user = formatUser(result.rows[0]);
  delete user.password;

  return {
    statusCode: 200,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ success: true, user }),
  };
};
