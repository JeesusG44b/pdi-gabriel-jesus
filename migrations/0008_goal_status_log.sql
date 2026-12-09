-- Crônica do castelo (SPEC 9.4, regra 15): uma linha por mudança de status de meta.
-- Título e visibilidade são cópias do momento da mudança, para a linha continuar legível
-- (e continuar escondida, se for o caso) mesmo que a meta seja editada ou apagada depois.
CREATE TABLE IF NOT EXISTS goal_status_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  goal_id TEXT NOT NULL,
  titulo TEXT NOT NULL,
  de TEXT,            -- status anterior; NULL quando a meta já nasceu com o status
  para TEXT NOT NULL,
  visibilidade TEXT NOT NULL DEFAULT 'publica',
  criado_em INTEGER NOT NULL -- epoch em milissegundos
);

CREATE INDEX IF NOT EXISTS idx_goal_status_log_data ON goal_status_log (criado_em DESC);
CREATE INDEX IF NOT EXISTS idx_goal_status_log_goal ON goal_status_log (goal_id, criado_em DESC);
