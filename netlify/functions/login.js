const { db, formatUser } = require("./db");
const bcrypt = require("bcryptjs");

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
    const { username, password } = JSON.parse(event.body || "{}");

    if (!username || !password) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: "Username and password required" }),
      };
    }

    const result = await db.execute({
      sql: "SELECT * FROM users WHERE username = ? LIMIT 1",
      args: [String(username)],
    });

    const user = result.rows?.[0];

    if (!user || !user.password) {
      return {
        statusCode: 401,
        headers,
        body: JSON.stringify({ error: "Wrong credentials" }),
      };
    }

    const validPassword = await bcrypt.compare(
      String(password),
      String(user.password)
    );

    if (!validPassword) {
      return {
        statusCode: 401,
        headers,
        body: JSON.stringify({ error: "Wrong credentials" }),
      };
    }

    const safeUser = formatUser(user);
    delete safeUser.password;

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({ ok: true, user: safeUser }),
    };
  } catch (err) {
    console.error("Login error:", err);

    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: "Login failed" }),
    };
  }
};
