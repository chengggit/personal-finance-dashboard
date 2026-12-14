CREATE TABLE currencies (
  code TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  symbol TEXT
);

CREATE TABLE categories (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('expense', 'income')),
  icon TEXT NOT NULL,
  color TEXT NOT NULL
);

CREATE TABLE accounts (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  kind TEXT NOT NULL,
  opening_balance_minor INTEGER NOT NULL DEFAULT 0,
  last4 TEXT,
  color TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE transactions (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL CHECK (type IN ('expense', 'income', 'transfer')),
  date TEXT NOT NULL,
  description TEXT NOT NULL,
  amount_minor INTEGER NOT NULL,
  category_id TEXT NOT NULL,
  account_id TEXT NOT NULL REFERENCES accounts (id),
  to_account_id TEXT REFERENCES accounts (id),
  note TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE budgets (
  id TEXT PRIMARY KEY,
  category_id TEXT NOT NULL REFERENCES categories (id),
  month TEXT NOT NULL,
  limit_minor INTEGER NOT NULL
);

CREATE TABLE goals (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  saved_minor INTEGER NOT NULL,
  target_minor INTEGER NOT NULL,
  target_date TEXT NOT NULL,
  icon TEXT NOT NULL,
  color TEXT NOT NULL
);

CREATE TABLE settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  display_name TEXT NOT NULL,
  currency TEXT NOT NULL REFERENCES currencies (code),
  theme TEXT NOT NULL,
  date_format TEXT NOT NULL,
  number_locale TEXT NOT NULL,
  default_account_id TEXT,
  start_page TEXT NOT NULL,
  week_starts_on TEXT NOT NULL,
  notifications_json TEXT NOT NULL
);

CREATE INDEX transactions_date ON transactions (date);
CREATE INDEX transactions_account ON transactions (account_id);
CREATE INDEX transactions_to_account ON transactions (to_account_id);
CREATE INDEX budgets_month ON budgets (month);
