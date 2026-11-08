const { db } = require("./db");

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
    const body = JSON.parse(event.body || "{}");

    const reqToken =
      event.headers["x-admin-token"] ||
      event.headers["X-Admin-Token"] ||
      body.adminToken;

    if (!process.env.ADMIN_TOKEN || reqToken !== process.env.ADMIN_TOKEN) {
      return {
        statusCode: 401,
        headers,
        body: JSON.stringify({ error: "Unauthorized" }),
      };
    }

    const { username, delta } = body;
    const change = Number(delta);

    if (!username || !Number.isFinite(change)) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: "Invalid username or delta" }),
      };
    }

    const result = await db.execute({
      sql: `
        UPDATE users
        SET balance = MAX(0, COALESCE(balance, 0) + ?)
        WHERE username = ?
      `,
      args: [change, String(username)],
    });

    if (Number(result.rowsAffected) === 0) {
      return {
        statusCode: 404,
        headers,
        body: JSON.stringify({ error: "User not found" }),
      };
    }

    const updated = await db.execute({
      sql: "SELECT balance FROM users WHERE username = ?",
      args: [String(username)],
    });

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        ok: true,
        balance: Number(updated.rows[0].balance),
      }),
    };
  } catch (err) {
    console.error("Adjust balance error:", err);

    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: "Balance update failed" }),
    };
  }
};
