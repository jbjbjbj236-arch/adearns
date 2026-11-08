const { db } = require("./db");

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
          country
        ) VALUES (?, ?, ?, ?, ?)
      `,
      args: [
        username,
        amount,
        payout_details,
        phone || null,
        country || "Other",
      ],
    });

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
            text:
              "Cashout: " +
              payout_details +
              " | Phone: " +
              (phone || "") +
              " | Country: " +
              (country || ""),
          }),
        }
      );
    }

    return {
      statusCode: 201,
      body: JSON.stringify({
        success: true,
        message: "Cashout submitted successfully",
      }),
    };
  } catch (error) {
    console.error("Cashout error:", error);

    return {
      statusCode: 500,
      body: JSON.stringify({
        error: "Cashout submission failed",
      }),
    };
  }
};
