import { createServerFn } from "@tanstack/react-start";
import { getBindings } from "./bindings";

/**
 * Momento da última mudança de conteúdo, em epoch ms: a mais recente entre edição de meta,
 * edição de disciplina e mudança de status registrada na crônica. null se o banco estiver vazio.
 */
export async function selectUltimaAtualizacao(DB: D1Database): Promise<number | null> {
  const { results } = await DB.prepare(
    `SELECT MAX(ms) AS ms FROM (
       SELECT MAX(CAST(strftime('%s', updated_at) AS INTEGER)) * 1000 AS ms FROM goals
       UNION ALL
       SELECT MAX(CAST(strftime('%s', updated_at) AS INTEGER)) * 1000 FROM disciplinas
       UNION ALL
       SELECT MAX(criado_em) FROM goal_status_log
     )`,
  ).all<{ ms: number | null }>();
  return results[0]?.ms ?? null;
}

export const getUltimaAtualizacao = createServerFn({ method: "GET" }).handler(async (): Promise<number | null> => {
  const { DB } = await getBindings();
  return selectUltimaAtualizacao(DB);
});

/** "dezembro de 2026". Fuso fixo para o servidor e o navegador escreverem o mesmo texto. */
export function formatarMesEAno(ms: number): string {
  return new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric", timeZone: "America/Sao_Paulo" }).format(
    new Date(ms),
  );
}
