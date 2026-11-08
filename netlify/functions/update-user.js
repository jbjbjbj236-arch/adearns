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

const allowedCols = {
  balance: 'balance',
  country: 'country',
  email: 'email',
  password: 'password',
  joined: 'joined',
  unlocked: 'unlocked',
  checkinDay: 'checkin_day',
  checkin_day: 'checkin_day',
  storyDay: 'story_day',
  story_day: 'story_day',
  watchedAds: 'watched_ads',
  watched_ads: 'watched_ads',
  referredBy: 'referred_by',
  referred_by: 'referred_by',
  referrals: 'referrals',
  orders: 'orders'
};

const jsonCols = ['watched_ads', 'referrals', 'orders'];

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

  const { username, updates } = body;
  if (!username || !updates || typeof updates !== 'object') {
    return {
      statusCode: 400,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Missing username or updates object' })
    };
  }

  try {
    if (updates.delete === true) {
      await db.execute({
        sql: 'DELETE FROM users WHERE username = ?',
        args: [username]
      });
      return {
        statusCode: 200,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ok: true, deleted: true })
      };
    }

    const setClauses = [];
    const values = [];
    const seenCols = new Set();

    for (const [key, rawVal] of Object.entries(updates)) {
      const col = allowedCols[key];
      if (!col || seenCols.has(col)) continue;
      seenCols.add(col);
      values.push(jsonCols.includes(col) ? JSON.stringify(rawVal) : rawVal);
      setClauses.push(`"${col}" = ?`);
    }

    if (setClauses.length === 0) {
      const current = await db.execute({
        sql: 'SELECT * FROM users WHERE username = ?',
        args: [username]
      });
      if (!current.rows || current.rows.length === 0) {
        return {
          statusCode: 404,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ error: 'User not found' })
        };
      }
      return {
        statusCode: 200,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ok: true, user: formatUser(current.rows[0]) })
      };
    }

    values.push(username);
    const result = await db.execute({
      sql: `UPDATE users SET ${setClauses.join(', ')} WHERE username = ? RETURNING *`,
      args: values
    });

    if (!result.rows || result.rows.length === 0) {
      return {
        statusCode: 404,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: 'User not found' })
      };
    }

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ok: true, user: formatUser(result.rows[0]) })
    };
  } catch (err) {
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: err.message || 'Database error' })
    };
  }
};
