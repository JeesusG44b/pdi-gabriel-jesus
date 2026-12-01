// Limite de tentativas de login (SPEC 10.2): 5 senhas erradas em 15 minutos bloqueiam
// novas tentativas daquele endereço até a janela passar. Login certo zera a contagem.
// Funções com o banco como parâmetro, para rodar nos testes sem o Worker.

export const MAX_FALHAS = 5;
export const JANELA_MS = 15 * 60 * 1000;

export interface EstadoDoLimite {
  bloqueado: boolean;
  /** Minutos até a tentativa mais antiga sair da janela. 0 se não está bloqueado. */
  minutosRestantes: number;
}

export async function consultarLimite(DB: D1Database, chave: string, agora: number): Promise<EstadoDoLimite> {
  const { results } = await DB.prepare(
    "SELECT criado_em FROM login_attempts WHERE chave = ?1 AND criado_em > ?2 ORDER BY criado_em ASC",
  )
    .bind(chave, agora - JANELA_MS)
    .all<{ criado_em: number }>();
  if (results.length < MAX_FALHAS) return { bloqueado: false, minutosRestantes: 0 };
  // Libera quando a falha que completa o limite, contando das mais recentes, sair da janela.
  const libera = results[results.length - MAX_FALHAS].criado_em + JANELA_MS;
  return { bloqueado: true, minutosRestantes: Math.max(1, Math.ceil((libera - agora) / 60_000)) };
}

export async function registrarFalha(DB: D1Database, chave: string, agora: number): Promise<void> {
  await DB.prepare("INSERT INTO login_attempts (chave, criado_em) VALUES (?1, ?2)").bind(chave, agora).run();
  // Aproveita a escrita para apagar o que já saiu da janela, de qualquer endereço.
  await DB.prepare("DELETE FROM login_attempts WHERE criado_em <= ?1").bind(agora - JANELA_MS).run();
}

export async function limparFalhas(DB: D1Database, chave: string): Promise<void> {
  await DB.prepare("DELETE FROM login_attempts WHERE chave = ?1").bind(chave).run();
}
