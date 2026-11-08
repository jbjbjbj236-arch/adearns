import bcrypt from "bcryptjs";
import { db, formatUser } from "./db.js";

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

  const username = body.username;
  const password = body.password;
  const email = body.email;
  const phone = body.phone || "";
  const country = body.country || "Other";

  if (!username || !password) {
    return {
      statusCode: 400,
      body: JSON.stringify({ error: "username and password are required" }),
    };
  }

  // Check for existing user
  const existing = await db.execute({
    sql: "SELECT username FROM users WHERE username = ?",
    args: [username],
  });

  if (existing.rows.length > 0) {
    return { statusCode: 409, body: JSON.stringify({ error: "Username already taken" }) };
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  const referral_code = Math.random().toString(36).slice(2, 8).toUpperCase();

  await db.execute({
    sql: `INSERT INTO users
            (username, email, password, phone, country, balance, watched_ads, orders, referrals, referral_code)
          VALUES (?, ?, ?, ?, ?, 0, '[]', '[]', '[]', ?)`,
    args: [username, email, hashedPassword, phone, country, referral_code],
  });

  const result = await db.execute({
    sql: "SELECT * FROM users WHERE username = ?",
    args: [username],
  });

  const user = formatUser(result.rows[0]);
  // Never send password hash to frontend
  delete user.password;

  return {
    statusCode: 200,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ success: true, user }),
  };
};
