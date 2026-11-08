const { db, formatUser } = require("./db");
const bcrypt = require("bcryptjs");
const crypto = require("crypto");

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
      args: [String(username).trim()],
    });

    const user = result.rows?.[0];

    if (!user || typeof user.password !== "string") {
      return {
        statusCode: 401,
        headers,
        body: JSON.stringify({ error: "Wrong credentials" }),
      };
    }

    const storedHash = user.password;
    let validPassword = false;
    let needsUpgrade = false;

    // Current bcrypt hashes.
    if (/^\$2[aby]\$/.test(storedHash)) {
      validPassword = await bcrypt.compare(String(password), storedHash);
    } else if (/^[a-f0-9]{64}$/i.test(storedHash)) {
      // Legacy accounts used SHA-256. Verify once, then upgrade on successful login.
      const legacyHash = crypto
        .createHash("sha256")
        .update(String(password))
        .digest("hex");

      const expected = Buffer.from(storedHash, "hex");
      const actual = Buffer.from(legacyHash, "hex");

      validPassword =
        expected.length === actual.length &&
        crypto.timingSafeEqual(expected, actual);

      needsUpgrade = validPassword;
    }

    if (!validPassword) {
      return {
        statusCode: 401,
        headers,
        body: JSON.stringify({ error: "Wrong credentials" }),
      };
    }

    if (needsUpgrade) {
      const upgradedHash = await bcrypt.hash(String(password), 10);

      // Compare-and-swap prevents overwriting a password changed concurrently.
      await db.execute({
        sql: "UPDATE users SET password = ? WHERE username = ? AND password = ?",
        args: [upgradedHash, String(user.username), storedHash],
      });

      user.password = upgradedHash;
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
