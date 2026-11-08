const { db } = require("./db");
const crypto = require("crypto");
const headers = { "Content-Type": "application/json" };

exports.handler = async (event) => {
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, headers, body: JSON.stringify({ error: "Method not allowed" }) };
  }

  try {
    const { username, password } = JSON.parse(event.body || "{}");
    if (!username || !password) return { statusCode: 400, headers, body: JSON.stringify({ error: "Missing fields" }) };

    const hashedPassword = crypto.createHash('sha256').update(password).digest('hex');

    const result = await db.execute({
      sql: "SELECT * FROM users WHERE username = ? LIMIT 1",
      args: [String(username)]
    });

    const user = result.rows[0];
    if (!user || user.password !== hashedPassword) {
      return { statusCode: 401, headers, body: JSON.stringify({ error: "Wrong credentials" }) };
    }

    // Parse the JSON fields before sending to frontend
    const safeUser = { ...user };
    delete safeUser.password;
    safeUser.watchedAds = JSON.parse(safeUser.watched_ads || "{}");
    safeUser.orders = JSON.parse(safeUser.orders || "[]");
    safeUser.referrals = JSON.parse(safeUser.referrals || "[]");

    return { statusCode: 200, headers, body: JSON.stringify({ ok: true, user: safeUser }) };
  } catch (err) {
    console.error("Login error:", err);
    return { statusCode: 500, headers, body: JSON.stringify({ error: err.message }) };
  }
};
