const { db } = require("./db");
const crypto = require("crypto");

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Content-Type": "application/json",
};

exports.handler = async (event) => {
  try {
    // Handle CORS preflight before processing the request.
    if (event.httpMethod === "OPTIONS") {
      return {
        statusCode: 200,
        headers: corsHeaders,
        body: "",
      };
    }

    if (event.httpMethod !== "POST") {
      return {
        statusCode: 405,
        headers: corsHeaders,
        body: JSON.stringify({ error: "Method not allowed" }),
      };
    }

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
        headers: corsHeaders,
        body: JSON.stringify({
          error: "Username, email, and password are required",
        }),
      };
    }

    const hashedPassword = crypto
      .createHash("sha256")
      .update(password)
      .digest("hex");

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
        String(username),
        String(email),
        hashedPassword,
        10.00,
        country == null ? "Other" : String(country),
        phone == null ? null : String(phone),
        joined,
        0,
        0,
        0,
        JSON.stringify([]),
        referredBy ? String(referredBy) : null,
        JSON.stringify([]),
        JSON.stringify([]),
      ],
    });

    // Credit the referrer after successful registration.
    if (referredBy) {
      await db.execute({
        sql: `
          UPDATE users
          SET balance = COALESCE(balance, 0) + 10.00
          WHERE username = ?
        `,
        args: [String(referredBy)],
      });
    }

    // Telegram notification is optional and must not break registration.
    if (process.env.BOT_TOKEN && process.env.CHAT_ID) {
      try {
        await fetch(
          `https://api.telegram.org/bot${process.env.BOT_TOKEN}/sendMessage`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              chat_id: process.env.CHAT_ID,
              text: "New user registered: " + username,
            }),
          }
        );
      } catch (telegramError) {
        console.error("Telegram notification failed:", telegramError);
      }
    }

    return {
      statusCode: 200,
      headers: corsHeaders,
      body: JSON.stringify({ success: true }),
    };

  } catch (err) {
    console.error("Registration error:", err);

    return {
      statusCode: 500,
      headers: corsHeaders,
      body: JSON.stringify({
        error: err.message,
      }),
    };
  }
};
