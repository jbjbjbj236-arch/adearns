const { db } = require("./db");
const bcrypt = require("bcryptjs");

const headers = {
  "Content-Type": "application/json",
};

exports.handler = async (event) => {
  if (event.httpMethod !== "POST") {
    return {
      statusCode: 405,
      headers,
      body: JSON.stringify({ error: "Method not allowed" }),
    };
  }

  try {
    const {
      username,
      email,
      password,
      phone,
      country,
      referredBy,
    } = JSON.parse(event.body || "{}");

    if (!username || !email || !password) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({
          error: "Username, email, and password are required",
        }),
      };
    }

    const cleanUsername = String(username).trim();
    const cleanEmail = String(email).trim().toLowerCase();

    if (!/^[a-zA-Z0-9_]{3,20}$/.test(cleanUsername)) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: "Invalid username" }),
      };
    }

    if (String(password).length < 8) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({
          error: "Password must be at least 8 characters",
        }),
      };
    }

    const existing = await db.execute({
      sql: "SELECT username FROM users WHERE username = ? OR email = ? LIMIT 1",
      args: [cleanUsername, cleanEmail],
    });

    if (existing.rows.length > 0) {
      return {
        statusCode: 409,
        headers,
        body: JSON.stringify({
          error: "Username or email already exists",
        }),
      };
    }

    const hashedPassword = await bcrypt.hash(String(password), 10);
    const joined = Date.now();

    await db.execute({
      sql: `
        INSERT INTO users (
          username,
          email,
          password,
          balance,
          country,
          phone,
          joined,
          unlocked,
          checkin_day,
          story_day,
          watched_ads,
          referred_by,
          referrals,
          orders
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      args: [
        cleanUsername,
        cleanEmail,
        hashedPassword,
        10.00,
        country ? String(country) : "Other",
        phone ? String(phone) : null,
        joined,
        0,
        0,
        0,
        JSON.stringify({}),
        referredBy ? String(referredBy) : null,
        JSON.stringify([]),
        JSON.stringify([]),
      ],
    });

    if (referredBy && String(referredBy) !== cleanUsername) {
      await db.execute({
        sql: `
          UPDATE users
          SET balance = COALESCE(balance, 0) + 10.00
          WHERE username = ?
        `,
        args: [String(referredBy)],
      });
    }

    if (process.env.BOT_TOKEN && process.env.CHAT_ID) {
      try {
        await fetch(
          `https://api.telegram.org/bot${process.env.BOT_TOKEN}/sendMessage`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              chat_id: process.env.CHAT_ID,
              text: `New user registered: ${cleanUsername}`,
            }),
          }
        );
      } catch (err) {
        console.error("Telegram notification failed:", err);
      }
    }

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({ success: true }),
    };
  } catch (err) {
    console.error("Registration error:", err);

    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: "Registration failed" }),
    };
  }
};
