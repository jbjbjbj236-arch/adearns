const { db, formatUser } = require('./db');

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
      await db.sql`DELETE FROM users WHERE username = ${username}`;
      return {
        statusCode: 200,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ok: true, deleted: true })
      };
    }

    const setClauses = [];
    const values = [];
    let idx = 1;
    const seenCols = new Set();

    for (const [key, rawVal] of Object.entries(updates)) {
      const col = allowedCols[key];
      if (!col || seenCols.has(col)) continue;
      seenCols.add(col);

      if (['watched_ads', 'referrals', 'orders'].includes(col)) {
        setClauses.push(`"${col}" = $${idx++}::jsonb`);
        values.push(typeof rawVal === 'string' ? rawVal : JSON.stringify(rawVal));
      } else {
        setClauses.push(`"${col}" = $${idx++}`);
        values.push(rawVal);
      }
    }

    if (setClauses.length === 0) {
      const current = await db.sql`SELECT * FROM users WHERE username = ${username}`;
      if (!current || current.length === 0) {
        return {
          statusCode: 404,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ error: 'User not found' })
        };
      }
      return {
        statusCode: 200,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ok: true, user: formatUser(current[0]) })
      };
    }

    values.push(username);
    const query = `UPDATE users SET ${setClauses.join(', ')} WHERE username = $${idx} RETURNING *`;
    const result = await db.pool.query(query, values);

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
