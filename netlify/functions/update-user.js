const { db } = require("./db");
const headers = { "Content-Type": "application/json" };

exports.handler = async (event) => {
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, headers, body: JSON.stringify({ error: "Method not allowed" }) };
  }

  try {
    const { username, updates } = JSON.parse(event.body || "{}");
    
    if (!username || !updates) {
      return { statusCode: 400, headers, body: JSON.stringify({ error: "Missing data" }) };
    }

    const fields = [];
    const args = [];

    // Map JS keys to SQLite columns
    for (const [key, value] of Object.entries(updates)) {
      if (key === 'balance') { fields.push("balance = ?"); args.push(value); }
      if (key === 'watchedAds') { fields.push("watched_ads = ?"); args.push(JSON.stringify(value)); }
      if (key === 'orders') { fields.push("orders = ?"); args.push(JSON.stringify(value)); }
      if (key === 'checkin_day') { fields.push("checkin_day = ?"); args.push(value); }
    }

    if (fields.length === 0) return { statusCode: 200, headers, body: JSON.stringify({ success: true }) };

    args.push(String(username));

    await db.execute({
      sql: `UPDATE users SET ${fields.join(", ")} WHERE username = ?`,
      args
    });

    return { statusCode: 200, headers, body: JSON.stringify({ success: true }) };
  } catch (err) {
    console.error("Update error:", err);
    return { statusCode: 500, headers, body: JSON.stringify({ error: err.message }) };
  }
};
