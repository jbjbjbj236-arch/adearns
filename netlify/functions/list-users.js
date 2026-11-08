const { db, formatUser } = require('./db');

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
    let rows;
    if (country) {
      const result = await db.execute({
        sql: 'SELECT * FROM users WHERE country = ? ORDER BY joined DESC',
        args: [country]
      });
      rows = result.rows || [];
    } else {
      const result = await db.execute({
        sql: 'SELECT * FROM users ORDER BY joined DESC',
        args: []
      });
      rows = result.rows || [];
    }

    const users = rows.map(formatUser);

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
