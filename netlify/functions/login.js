const { db } = require('./db');

function formatUser(row) {
  if (!row) return null;
  const parse = (v, d) => (typeof v === 'string' ? JSON.parse(v) : (v || d));
  return {
    username: row.username,
    email: row.email,
    balance: Number(row.balance || 0),
    country: row.country || 'Other',
    joined: Number(row.joined),
    unlocked: Boolean(row.unlocked),
    checkinDay: row.checkin_day || null,
    storyDay: row.story_day || null,
    watchedAds: parse(row.watched_ads, {}),
    referredBy: row.referred_by || null,
    referrals: parse(row.referrals, []),
    orders: parse(row.orders, [])
  };
}

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Method Not Allowed' })
    };
  }

  let body;
  try {
    body = JSON.parse(event.body || '{}');
  } catch {
    return {
      statusCode: 400,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Invalid JSON body' })
    };
  }

  const { username, password } = body;
  if (!username || !password) {
    return {
      statusCode: 400,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Wrong credentials' })
    };
  }

  try {
    const result = await db.execute({
      sql: 'SELECT * FROM users WHERE username = ?',
      args: [username]
    });
    const rows = result.rows;
    if (!rows || rows.length === 0) {
      return {
        statusCode: 401,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: 'Wrong credentials' })
      };
    }

    const row = rows[0];
    if (row.password !== password) {
      return {
        statusCode: 401,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: 'Wrong credentials' })
      };
    }

    const user = formatUser(row);
    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ok: true, user })
    };
  } catch (err) {
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: err.message || 'Database error' })
    };
  }
};
