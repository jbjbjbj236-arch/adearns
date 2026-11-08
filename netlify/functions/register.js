const { db } = require("./db");
const crypto = require("crypto");

exports.handler = async (event) => {
  if (event.httpMethod !== "POST") {
    return {
      statusCode: 405,
      body: JSON.stringify({ error: "Method not allowed" }),
    };
  }

  try {
    const {
      username,
      email,
      password,
      phone = null,
      country = "Other",
      referredBy = null,
    } = JSON.parse(event.body || "{}");

    if (!username || !email || !password) {
      return {
        statusCode: 400,
        body: JSON.stringify({
          error: "Username, email, and password are required",
        }),
      };
    }

    const hashedPassword = crypto
      .createHash("sha256")
      .update(password)
      .digest("hex");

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
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      args: [
        username,
        email,
        hashedPassword,
        10.0,
        country,
        phone,
        Math.floor(Date.now() / 1000),
        0,
        0,
        0,
        JSON.stringify([]),
        referredBy,
        JSON.stringify([]),
        JSON.stringify([]),
      ],
    });

    if (referredBy) {
      await db.execute({
        sql: `
          UPDATE users
          SET balance = balance + 10.00
          WHERE username = ?
        `,
        args: [referredBy],
      });
    }

    if (process.env.BOT_TOKEN && process.env.CHAT_ID) {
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
    }

    return {
      statusCode: 201,
      body: JSON.stringify({
        success: true,
        message: "Registration successful",
      }),
    };
  } catch (error) {
    console.error("Registration error:", error);

    return {
      statusCode: 500,
      body: JSON.stringify({
        error: "Registration failed",
      }),
    };
  }
};
