const { createClient } = require('@libsql/client');

const db = createClient({
  url: process.env.TURSO_DATABASE_URL,
  authToken: process.env.TURSO_AUTH_TOKEN
});
exports.db = db;

exports.formatUser = function formatUser(row) {
  if (!row) return null;
  return {
    username: row.username,
    email: row.email,
    balance: Number(row.balance || 0),
    country: row.country || 'Other',
    joined: Number(row.joined),
    unlocked: Boolean(row.unlocked),
    checkinDay: row.checkin_day || null,
    storyDay: row.story_day || null,
    watchedAds: typeof row.watched_ads === 'string' ? JSON.parse(row.watched_ads || '{}') : (row.watched_ads || {}),
    referredBy: row.referred_by || null,
    referrals: typeof row.referrals === 'string' ? JSON.parse(row.referrals || '[]') : (row.referrals || []),
    orders: typeof row.orders === 'string' ? JSON.parse(row.orders || '[]') : (row.orders || [])
  };
};

exports.handler = async () => ({
  statusCode: 404,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ error: 'Not an endpoint' })
});
