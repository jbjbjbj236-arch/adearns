const { db } = require("./db");
const crypto = require("crypto");

const headers = { "Content-Type": "application/json" };

exports.handler = async (event) => {
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, headers, body: JSON.stringify({ error: "Method not allowed" }) };
  }

  try {
    const { username, email, password, phone, country, referredBy } = JSON.parse(event.body || "{}");

    if (!username || !email || !password) {
      return { statusCode: 400, headers, body: JSON.stringify({ error: "Missing required fields" }) };
    }

    const cleanUser = String(username).trim();
    const cleanEmail = String(email).trim().toLowerCase();

    // Using SHA-256 as you had it before
    const hashedPassword = crypto.createHash('sha256').update(password).digest('hex');
    const joined = Date.now();

    await db.execute({
      sql: `INSERT INTO users (username, email, password, balance, country, phone, joined, unlocked, watched_ads, referrals, orders) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [
        cleanUser, cleanEmail, hashedPassword, 10.00, 
        String(country || "Other"), String(phone || ""), 
        joined, 0, "{}", "[]", "[]"
      ],
    });

    // Referral bonus
    if (referredBy && referredBy !== cleanUser) {
      await db.execute({
        sql: `UPDATE users SET balance = balance + 10.00 WHERE username = ?`,
        args: [String(referredBy)],
      });
    }

    return { statusCode: 200, headers, body: JSON.stringify({ success: true }) };
  } catch (err) {
    console.error("Register error:", err);
    if (err.message.includes("UNIQUE constraint failed")) {
      return { statusCode: 400, headers, body: JSON.stringify({ error: "Username or email already taken" }) };
    }
    return { statusCode: 500, headers, body: JSON.stringify({ error: err.message }) };
  }
};
