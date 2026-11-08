const { db } = require('./db');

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

  const { username, email, password, country = 'Other', referredBy } = body;

  if (!username || !email || !password) {
    return {
      statusCode: 400,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Missing required fields' })
    };
  }

  try {
    const existing = await db.execute({
      sql: 'SELECT username FROM users WHERE username = ?',
      args: [username]
    });
    if (existing.rows && existing.rows.length > 0) {
      return {
        statusCode: 400,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: 'Username taken' })
      };
    }

    const now = Date.now();
    const initialOrders = [{ name: 'Signup Bonus', price: 10.00, ts: now }];

    const cleanRef = typeof referredBy === 'string' ? referredBy.trim().replace(/^@/, '') : null;
    let actualReferrer = null;

    if (cleanRef && cleanRef.toLowerCase() !== username.toLowerCase()) {
      const refCheck = await db.execute({
        sql: 'SELECT username FROM users WHERE LOWER(username) = LOWER(?)',
        args: [cleanRef]
      });
      if (refCheck.rows && refCheck.rows.length > 0) {
        actualReferrer = refCheck.rows[0].username;
        const refItem = [{ user: username, ts: now }];
        const refOrder = [{ name: `Referral bonus: @${username}`, price: 10.00, ts: now }];
        await db.execute({
          sql: `UPDATE users
                SET balance = balance + 10.00,
                    referrals = COALESCE(referrals, '[]') || ?,
                    orders = COALESCE(orders, '[]') || ?
                WHERE username = ?`,
          args: [JSON.stringify(refItem), JSON.stringify(refOrder), actualReferrer]
        });
      }
    }

    await db.execute({
      sql: `INSERT INTO users (
              username,
              email,
              password,
              balance,
              country,
              joined,
              unlocked,
              checkin_day,
              story_day,
              watched_ads,
              referred_by,
              referrals,
              orders
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [
        username,
        email,
        password,
        10.00,
        country || 'Other',
        now,
        0,
        null,
        null,
        JSON.stringify({}),
        actualReferrer || cleanRef || null,
        JSON.stringify([]),
        JSON.stringify(initialOrders)
      ]
    });

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ok: true })
    };
  } catch (err) {
    const code = err.code || '';
    if (code === '23505' || code.startsWith('SQLITE_CONSTRAINT')) {
      return {
        statusCode: 400,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: 'Username taken' })
      };
    }
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: err.message || 'Database error' })
    };
  }
};
