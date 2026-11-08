import bcrypt from "bcryptjs";
import { db, formatUser } from "./db.js";

export const handler = async (event) => {
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, body: JSON.stringify({ error: "Method not allowed" }) };
  }

  let body;
  try {
    body = JSON.parse(event.body ?? "{}");
  } catch {
    return { statusCode: 400, body: JSON.stringify({ error: "Invalid JSON body" }) };
  }

  const { username, password } = body;

  if (!username || !password) {
    return {
      statusCode: 400,
      body: JSON.stringify({ error: "username and password are required" }),
    };
  }

  const result = await db.execute({
    sql: "SELECT * FROM users WHERE username = ?",
    args: [username],
  });

  if (result.rows.length === 0) {
    return { statusCode: 401, body: JSON.stringify({ error: "Invalid credentials" }) };
  }

  const user = formatUser(result.rows[0]);

  const passwordMatch = await bcrypt.compare(password, user.password);
  if (!passwordMatch) {
    return { statusCode: 401, body: JSON.stringify({ error: "Invalid credentials" }) };
  }

  delete user.password;

  return {
    statusCode: 200,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ success: true, user }),
  };
};
