-- Savvy Bee schema. Money is BIGINT kobo everywhere. Timestamps are timestamptz (UTC).
-- Run with `npm run migrate` (idempotent).

CREATE TABLE IF NOT EXISTS users (
  id              TEXT PRIMARY KEY,
  phone           TEXT UNIQUE NOT NULL,          -- E.164 without +, e.g. 2348012345678
  name            TEXT NOT NULL DEFAULT '',
  email           TEXT NOT NULL DEFAULT '',
  email_confirmed BOOLEAN NOT NULL DEFAULT FALSE,
  dob             TEXT NOT NULL DEFAULT '',
  pin_hash        TEXT,                          -- scrypt hash of the 4-digit transaction PIN
  bvn_masked      TEXT,                          -- 22•••••1234, shown in the app
  bvn_enc         TEXT,                          -- AES-GCM ciphertext, never returned by the API
  nin_masked      TEXT,
  nin_enc         TEXT,
  address         TEXT NOT NULL DEFAULT '',
  address_status  TEXT NOT NULL DEFAULT 'none' CHECK (address_status IN ('none','in_review','verified')),
  floor_kobo      BIGINT NOT NULL DEFAULT 0,     -- Safety Floor
  payday          SMALLINT NOT NULL DEFAULT 25,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS otp_challenges (
  id          TEXT PRIMARY KEY,
  phone       TEXT NOT NULL,
  code_hash   TEXT NOT NULL,
  attempts    SMALLINT NOT NULL DEFAULT 0,
  expires_at  TIMESTAMPTZ NOT NULL,
  used_at     TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS kyc_checks (
  id          TEXT PRIMARY KEY,
  user_id     TEXT NOT NULL REFERENCES users(id),
  kind        TEXT NOT NULL CHECK (kind IN ('bvn','nin','address')),
  provider_session TEXT,
  status      TEXT NOT NULL CHECK (status IN ('started','verified','failed','in_review')),
  raw         JSONB,                             -- provider response, minus images
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- The Savvy Bee Wallet: one Flutterwave static virtual account (NUBAN) per user.
CREATE TABLE IF NOT EXISTS wallets (
  user_id        TEXT PRIMARY KEY REFERENCES users(id),
  account_number TEXT UNIQUE NOT NULL,
  bank_name      TEXT NOT NULL,
  account_name   TEXT NOT NULL,
  tx_ref         TEXT UNIQUE NOT NULL,           -- sbw_<userId>; inflow webhooks match on this
  order_ref      TEXT NOT NULL,
  frozen         BOOLEAN NOT NULL DEFAULT FALSE,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Append-only wallet ledger. Balance = sum(amount) where status in ('posted','held').
-- A held debit reserves money before a provider call; it becomes posted on success, released on failure.
CREATE TABLE IF NOT EXISTS ledger_entries (
  id           TEXT PRIMARY KEY,
  user_id      TEXT NOT NULL REFERENCES users(id),
  amount       BIGINT NOT NULL,                  -- signed kobo: + credit, - debit
  kind         TEXT NOT NULL CHECK (kind IN ('opening','inflow','transfer','bill','fee','pot','invest','hive','reversal')),
  category     TEXT NOT NULL,
  status       TEXT NOT NULL CHECK (status IN ('posted','held','released')),
  ref          TEXT NOT NULL,                    -- provider or internal reference
  narration    TEXT NOT NULL,
  counterparty TEXT,
  internal     BOOLEAN NOT NULL DEFAULT FALSE,   -- money between the user's own pots
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
-- One entry per provider reference per user: this is what makes webhooks idempotent.
CREATE UNIQUE INDEX IF NOT EXISTS ledger_ref_uniq ON ledger_entries (user_id, ref);
CREATE INDEX IF NOT EXISTS ledger_user_time ON ledger_entries (user_id, created_at DESC);

-- Linked banks via Mono Connect. View only: we never move money out of these except a user-approved DirectPay debit.
CREATE TABLE IF NOT EXISTS linked_accounts (
  id             TEXT PRIMARY KEY,                -- Mono account id
  user_id        TEXT NOT NULL REFERENCES users(id),
  bank_code      TEXT NOT NULL,
  bank_name      TEXT NOT NULL,
  type           TEXT NOT NULL,
  account_number TEXT NOT NULL,
  balance_kobo   BIGINT NOT NULL DEFAULT 0,
  status         TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','reauth','unlinked')),
  last_synced    TIMESTAMPTZ,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS bank_transactions (
  id          TEXT PRIMARY KEY,                   -- Mono transaction id
  account_id  TEXT NOT NULL REFERENCES linked_accounts(id) ON DELETE CASCADE,
  user_id     TEXT NOT NULL REFERENCES users(id),
  date        TIMESTAMPTZ NOT NULL,
  narration   TEXT NOT NULL,
  amount      BIGINT NOT NULL,                    -- positive kobo
  direction   TEXT NOT NULL CHECK (direction IN ('in','out')),
  category    TEXT NOT NULL,                      -- our categoriser, not Mono's
  internal    BOOLEAN NOT NULL DEFAULT FALSE
);
CREATE INDEX IF NOT EXISTS btx_user_time ON bank_transactions (user_id, date DESC);

CREATE TABLE IF NOT EXISTS transfers (
  ref           TEXT PRIMARY KEY,                 -- our reference, sent to Flutterwave
  user_id       TEXT NOT NULL REFERENCES users(id),
  bank_code     TEXT NOT NULL,
  bank_name     TEXT NOT NULL,
  account_number TEXT NOT NULL,
  account_name  TEXT NOT NULL,
  amount        BIGINT NOT NULL,
  fee           BIGINT NOT NULL,
  narration     TEXT NOT NULL,
  status        TEXT NOT NULL CHECK (status IN ('pending','successful','failed')),
  provider_id   TEXT,
  message       TEXT,
  entry_id      TEXT NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS bill_payments (
  id            TEXT PRIMARY KEY,
  user_id       TEXT NOT NULL REFERENCES users(id),
  request_id    TEXT UNIQUE NOT NULL,             -- VTpass request_id (Lagos time prefix)
  category      TEXT NOT NULL,
  biller        TEXT NOT NULL,
  service_id    TEXT NOT NULL,
  customer_ref  TEXT NOT NULL,
  customer_name TEXT,
  plan          TEXT,
  amount        BIGINT NOT NULL,
  status        TEXT NOT NULL CHECK (status IN ('pending','delivered','failed','reversed')),
  token         TEXT,
  units         NUMERIC,
  entry_id      TEXT NOT NULL,
  requery_count SMALLINT NOT NULL DEFAULT 0,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS goals (
  id            TEXT PRIMARY KEY,
  user_id       TEXT NOT NULL REFERENCES users(id),
  name          TEXT NOT NULL,
  target        BIGINT NOT NULL,
  saved         BIGINT NOT NULL DEFAULT 0,
  color         TEXT NOT NULL DEFAULT 'amber',
  monthly       BIGINT NOT NULL DEFAULT 0,
  day           SMALLINT NOT NULL DEFAULT 1,
  paused_cycles SMALLINT NOT NULL DEFAULT 0,
  locked_until  TIMESTAMPTZ,
  due           DATE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS budgets (
  user_id   TEXT NOT NULL REFERENCES users(id),
  category  TEXT NOT NULL,
  amount    BIGINT NOT NULL,
  PRIMARY KEY (user_id, category)
);

CREATE TABLE IF NOT EXISTS subscriptions (
  id               TEXT PRIMARY KEY,
  user_id          TEXT NOT NULL REFERENCES users(id),
  name             TEXT NOT NULL,
  amount           BIGINT NOT NULL,
  source           TEXT NOT NULL,                 -- 'wallet' or linked account id
  day              SMALLINT NOT NULL,
  last_opened_days INTEGER NOT NULL DEFAULT 0,
  cancelled        BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS holdings (
  user_id  TEXT NOT NULL REFERENCES users(id),
  ticker   TEXT NOT NULL,
  name     TEXT NOT NULL,
  kind     TEXT NOT NULL CHECK (kind IN ('fund','stock')),
  units    NUMERIC NOT NULL,
  cost     BIGINT NOT NULL,
  PRIMARY KEY (user_id, ticker)
);

CREATE TABLE IF NOT EXISTS notifications (
  id         TEXT PRIMARY KEY,
  user_id    TEXT NOT NULL REFERENCES users(id),
  title      TEXT NOT NULL,
  body       TEXT NOT NULL,
  tone       TEXT NOT NULL DEFAULT 'info',
  read       BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Every webhook we receive, raw, before processing. Unique on (provider, event_id) so retries are no-ops.
CREATE TABLE IF NOT EXISTS webhook_events (
  provider    TEXT NOT NULL,
  event_id    TEXT NOT NULL,
  payload     JSONB NOT NULL,
  processed   BOOLEAN NOT NULL DEFAULT FALSE,
  result      TEXT,
  received_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (provider, event_id)
);

-- Client-supplied Idempotency-Key for money-moving POSTs. Same key returns the first response.
CREATE TABLE IF NOT EXISTS idempotency_keys (
  user_id    TEXT NOT NULL,
  key        TEXT NOT NULL,
  response   JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, key)
);

-- Wallet commitments Nahl plans around: bills and goal transfers that leave the wallet on a day of the month.
CREATE TABLE IF NOT EXISTS commitments (
  id        TEXT PRIMARY KEY,
  user_id   TEXT NOT NULL REFERENCES users(id),
  name      TEXT NOT NULL,
  amount    BIGINT NOT NULL,
  day       SMALLINT NOT NULL CHECK (day BETWEEN 1 AND 31),
  kind      TEXT NOT NULL CHECK (kind IN ('bill','transfer','goal')),
  goal_id   TEXT REFERENCES goals(id) ON DELETE CASCADE
);

-- Every Nahl question and answer, for evaluation. Holds financial context: same access rules as the ledger.
CREATE TABLE IF NOT EXISTS nahl_logs (
  id              TEXT PRIMARY KEY,
  user_id         TEXT NOT NULL REFERENCES users(id),
  question        TEXT NOT NULL,
  answer          JSONB NOT NULL,
  source          TEXT NOT NULL CHECK (source IN ('claude','rules')),
  fallback_reason TEXT,
  tools           JSONB NOT NULL DEFAULT '[]',
  model           TEXT,
  ms              INTEGER NOT NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS nahl_logs_user_time ON nahl_logs (user_id, created_at DESC);
