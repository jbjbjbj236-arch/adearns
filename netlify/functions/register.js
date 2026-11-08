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
    const existing = await db.sql`SELECT username FROM users WHERE username = ${username}`;
    if (existing && existing.length > 0) {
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
      const refCheck = await db.sql`SELECT username FROM users WHERE LOWER(username) = LOWER(${cleanRef})`;
      if (refCheck && refCheck.length > 0) {
        actualReferrer = refCheck[0].username;
        const refItem = [{ user: username, ts: now }];
        const refOrder = [{ name: `Referral bonus: @${username}`, price: 10.00, ts: now }];
        await db.sql`
          UPDATE users
          SET balance = balance + 10.00,
              referrals = COALESCE(referrals, '[]'::jsonb) || ${JSON.stringify(refItem)}::jsonb,
              orders = COALESCE(orders, '[]'::jsonb) || ${JSON.stringify(refOrder)}::jsonb
          WHERE username = ${actualReferrer}
        `;
      }
    }

    await db.sql`
      INSERT INTO users (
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
      ) VALUES (
        ${username},
        ${email},
        ${password},
        10.00,
        ${country || 'Other'},
        ${now},
        false,
        NULL,
        NULL,
        ${JSON.stringify({})}::jsonb,
        ${actualReferrer || cleanRef || null},
        ${JSON.stringify([])}::jsonb,
        ${JSON.stringify(initialOrders)}::jsonb
      )
    `;

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ok: true })
    };
  } catch (err) {
    if (err.code === '23505') {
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
