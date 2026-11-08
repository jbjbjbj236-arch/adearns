const { db } = require("./db");

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Content-Type": "application/json",
};

exports.handler = async (event) => {
  try {
    // Handle CORS preflight.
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
      amount,
      payout_details,
      phone,
      country,
    } = JSON.parse(event.body || "{}");

    if (
      !username ||
      amount === undefined ||
      amount === null ||
      !payout_details
    ) {
      return {
        statusCode: 400,
        headers: corsHeaders,
        body: JSON.stringify({
          error: "Username, amount, and payout details are required",
        }),
      };
    }

    await db.execute({
      sql: `
        INSERT INTO cashouts (
          username,
          amount,
          payout_details,
          phone,
          country,
          created_at
        )
        VALUES (?, ?, ?, ?, ?, ?)
      `,
      args: [
        String(username),
        Number(amount),
        String(payout_details),
        phone || null,
        country || "Other",
        Date.now(),
      ],
    });

    // Optional Telegram notification.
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
              text:
                "Cashout request: " +
                username +
                " | Amount: " +
                amount,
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
    console.error("Cashout error:", err);

    return {
      statusCode: 500,
      headers: corsHeaders,
      body: JSON.stringify({
        error: err.message,
      }),
    };
  }
};
