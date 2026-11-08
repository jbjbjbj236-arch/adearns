const { db } = require("./db");

const ALLOWED_FIELDS = {
  balance: "balance",
  watchedAds: "watched_ads",
  watched_ads: "watched_ads",
  orders: "orders",
  checkin_day: "checkin_day",
  story_day: "story_day",
  unlocked: "unlocked",
};

const JSON_FIELDS = new Set([
  "watched_ads",
  "orders",
]);

exports.handler = async (event) => {
  const headers = { "Content-Type": "application/json" };

  if (event.httpMethod !== "POST") {
    return {
      statusCode: 405,
      headers,
      body: JSON.stringify({ error: "Method not allowed" }),
    };
  }

  try {
    const { username, updates } = JSON.parse(event.body || "{}");

    if (!username || !updates || typeof updates !== "object" ||
        Array.isArray(updates)) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: "Invalid update request" }),
      };
    }

    const fields = [];
    const args = [];

    for (const [key, value] of Object.entries(updates)) {
      const column = ALLOWED_FIELDS[key];

      if (!column) continue;

      // Balance changes must go through the authenticated admin endpoint.
      if (column === "balance" || column === "unlocked") continue;

      fields.push(`${column} = ?`);

      args.push(
        JSON_FIELDS.has(column) && typeof value !== "string"
          ? JSON.stringify(value)
          : value
      );
    }

    if (fields.length === 0) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: "No permitted fields to update" }),
      };
    }

    args.push(String(username));

    const result = await db.execute({
      sql: `
        UPDATE users
        SET ${fields.join(", ")}
        WHERE username = ?
      `,
      args,
    });

    if (Number(result.rowsAffected) === 0) {
      return {
        statusCode: 404,
        headers,
        body: JSON.stringify({ error: "User not found" }),
      };
    }

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        message: "User updated successfully",
      }),
    };
  } catch (err) {
    console.error("Update user error:", err);

    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: "Failed to update user" }),
    };
  }
};
