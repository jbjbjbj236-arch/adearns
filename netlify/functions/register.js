const db = require("./db");

const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const TELEGRAM_CHAT_ID = process.env.TELEGRAM_CHAT_ID;

async function sendTelegram(message) {
  if (!TELEGRAM_BOT_TOKEN || !TELEGRAM_CHAT_ID) return;
  const url = `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`;
  await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: TELEGRAM_CHAT_ID,
      text: message,
      parse_mode: "HTML",
    }),
  });
}

exports.handler = async function (event) {
  if (event.httpMethod !== "POST") {
    return {
      statusCode: 405,
      body: JSON.stringify({ error: "Method Not Allowed" }),
    };
  }

  let body;
  try {
    body = JSON.parse(event.body);
  } catch {
    return {
      statusCode: 400,
      body: JSON.stringify({ error: "Invalid JSON body" }),
    };
  }

  const { username, email, password, phone, country, referredBy } = body;

  if (!username || !email || !password) {
    return {
      statusCode: 400,
      body: JSON.stringify({ error: "username, email, and password are required" }),
    };
  }

  try {
    // Check if username or email already exists
    const existing = await db.execute({
      sql: "SELECT id FROM users WHERE username = ? OR email = ? LIMIT 1",
      args: [username, email],
    });

    if (existing.rows.length > 0) {
      return {
        statusCode: 409,
        body: JSON.stringify({ error: "Username or email already registered" }),
      };
    }

    // Insert new user
    await db.execute({
      sql: `INSERT INTO users (username, email, password, phone, country, referred_by, balance, created_at)
            VALUES (?, ?, ?, ?, ?, ?, 0, datetime('now'))`,
      args: [username, email, password, phone || null, country || null, referredBy || null],
    });

    // Credit referrer if applicable
    if (referredBy) {
      await db.execute({
        sql: "UPDATE users SET balance = balance + 10 WHERE username = ?",
        args: [referredBy],
      });
    }

    // Send Telegram notification
    await sendTelegram(
      `<b>New Registration</b>\n` +
        `👤 Username: <code>${username}</code>\n` +
        `📧 Email: <code>${email}</code>\n` +
        `📱 Phone: <code>${phone || "N/A"}</code>\n` +
        `🌍 Country: <code>${country || "N/A"}</code>\n` +
        `🔗 Referred By: <code>${referredBy || "None"}</code>`
    );

    return {
      statusCode: 200,
      body: JSON.stringify({ success: true, message: "Registration successful" }),
    };
  } catch (err) {
    console.error("Registration error:", err);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: "Internal server error", detail: err.message }),
    };
  }
};
