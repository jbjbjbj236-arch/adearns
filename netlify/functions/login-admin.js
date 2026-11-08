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
  const expectedPass = process.env.ADMIN_PASSWORD || process.env.ADMIN_PASS || 'Junehyd#0456768';
  const expectedUser = process.env.ADMIN_USER || 'A';

  // If username is supplied, verify both; if only password supplied, verify password
  if (username && username !== expectedUser) {
    return {
      statusCode: 401,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Wrong admin credentials' })
    };
  }

  if (!password || password !== expectedPass) {
    return {
      statusCode: 401,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Wrong admin credentials' })
    };
  }

  const token = process.env.ADMIN_TOKEN;
  if (!token) {
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'ADMIN_TOKEN environment variable not configured' })
    };
  }

  return {
    statusCode: 200,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ok: true, token })
  };
};
