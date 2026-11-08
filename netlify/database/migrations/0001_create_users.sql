CREATE TABLE users (
  username TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  password TEXT NOT NULL,
  balance NUMERIC(12,2) NOT NULL DEFAULT 0,
  country TEXT DEFAULT 'Other',
  joined BIGINT NOT NULL,
  unlocked BOOLEAN NOT NULL DEFAULT false,
  checkin_day TEXT,
  story_day TEXT,
  watched_ads JSONB DEFAULT '{}'::jsonb,
  referred_by TEXT,
  referrals JSONB DEFAULT '[]'::jsonb,
  orders JSONB DEFAULT '[]'::jsonb
);
