-- 端末間の共有データ。space は同期コードの SHA-256（コード自体は保存しない）
CREATE TABLE IF NOT EXISTS spaces (
  space TEXT PRIMARY KEY,
  rev INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS spaces_created ON spaces (created_at);
CREATE TABLE IF NOT EXISTS records (
  space TEXT NOT NULL,
  id TEXT NOT NULL,
  data TEXT NOT NULL,
  updated_at INTEGER NOT NULL,
  deleted INTEGER NOT NULL DEFAULT 0,
  rev INTEGER NOT NULL,
  PRIMARY KEY (space, id)
);
CREATE INDEX IF NOT EXISTS records_rev ON records (space, rev);
