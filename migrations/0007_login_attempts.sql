-- Tentativas de login com senha errada, para limitar força bruta (SPEC 10.2).
-- `chave` é um HMAC do IP: o endereço em si nunca é gravado.
CREATE TABLE IF NOT EXISTS login_attempts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  chave TEXT NOT NULL,
  criado_em INTEGER NOT NULL -- epoch em milissegundos
);

CREATE INDEX IF NOT EXISTS idx_login_attempts_chave ON login_attempts (chave, criado_em);
