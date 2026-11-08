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
      balance,
      watched_ads,
      orders,
      checkin_day,
    } = JSON.parse(event.body || "{}");

    if (!username) {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: "Username is required" }),
      };
    }

    const updates = [];
    const args = [];

    if (balance !== undefined) {
      updates.push("balance = ?");
      args.push(balance);
    }

    if (watched_ads !== undefined) {
      updates.push("watched_ads = ?");
      args.push(JSON.stringify(watched_ads));
    }

    if (orders !== undefined) {
      updates.push("orders = ?");
      args.push(JSON.stringify(orders));
    }

    if (checkin_day !== undefined) {
      updates.push("checkin_day = ?");
      args.push(checkin_day);
    }

    if (updates.length === 0) {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: "No fields to update" }),
      };
    }

    args.push(username);

    const result = await db.execute({
      sql: `
        UPDATE users
        SET ${updates.join(", ")}
        WHERE username = ?
      `,
      args,
    });

    if (Number(result.rowsAffected) === 0) {
      return {
        statusCode: 404,
        body: JSON.stringify({ error: "User not found" }),
      };
    }

    return {
      statusCode: 200,
      body: JSON.stringify({
        success: true,
        message: "User updated successfully",
      }),
    };
  } catch (error) {
    console.error("Update user error:", error);

    return {
      statusCode: 500,
      body: JSON.stringify({ error: "Failed to update user" }),
    };
  }
};
