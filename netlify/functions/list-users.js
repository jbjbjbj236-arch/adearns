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
  if (event.httpMethod !== 'GET') {
    return {
      statusCode: 405,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Method Not Allowed' })
    };
  }

  const reqToken = event.headers['x-admin-token'] || event.headers['X-Admin-Token'];
  if (!process.env.ADMIN_TOKEN || reqToken !== process.env.ADMIN_TOKEN) {
    return {
      statusCode: 401,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Unauthorized' })
    };
  }

  const country = event.queryStringParameters && event.queryStringParameters.country;

  try {
    let result;
    if (country) {
      result = await db.execute({
        sql: 'SELECT * FROM users WHERE country = ? ORDER BY joined DESC',
        args: [country]
      });
    } else {
      result = await db.execute({
        sql: 'SELECT * FROM users ORDER BY joined DESC',
        args: []
      });
    }

    const users = (result.rows || []).map(formatUser);

    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store'
      },
      body: JSON.stringify({ ok: true, users })
    };
  } catch (err) {
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: err.message || 'Database error' })
    };
  }
};
