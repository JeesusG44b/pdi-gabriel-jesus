import { createServerFn } from "@tanstack/react-start";
import type { CronicaEntry, GoalStatus, Visibilidade } from "@/types";
import { getBindings } from "./bindings";
import { isAdminRequest, marcarRespostaDeSessao } from "./auth";

// Crônica do castelo (SPEC 9.4, regra 15): o histórico das mudanças de status das metas.
// As funções recebem o banco como parâmetro para rodarem nos testes sem o Worker.

/** Uma mudança que desfaz a anterior dentro deste prazo apaga a linha em vez de criar outra. */
export const JANELA_DE_DESFAZER_MS = 2 * 60 * 1000;

const LIMITE = 50;

interface Mudanca {
  goalId: string;
  titulo: string;
  de: GoalStatus | null;
  para: GoalStatus;
  visibilidade: Visibilidade;
}

interface LogRow {
  id: number;
  goal_id: string;
  titulo: string;
  de: string | null;
  para: string;
  criado_em: number;
}

/**
 * Registra uma mudança de status. Sem mudança (de === para), não faz nada.
 * Se ela desfaz a última mudança da mesma meta, feita há pouco, apaga aquela linha:
 * o "Desfazer" do castelo não deixa um vai e volta na crônica.
 */
export async function registrarMudancaDeStatus(DB: D1Database, m: Mudanca, agora: number): Promise<void> {
  if (m.de === m.para) return;
  const { results } = await DB.prepare(
    "SELECT id, de, para, criado_em FROM goal_status_log WHERE goal_id = ?1 ORDER BY criado_em DESC, id DESC LIMIT 1",
  )
    .bind(m.goalId)
    .all<Pick<LogRow, "id" | "de" | "para" | "criado_em">>();
  const ultima = results[0];
  if (ultima && ultima.de === m.para && ultima.para === m.de && agora - ultima.criado_em <= JANELA_DE_DESFAZER_MS) {
    await DB.prepare("DELETE FROM goal_status_log WHERE id = ?1").bind(ultima.id).run();
    return;
  }
  await DB.prepare(
    "INSERT INTO goal_status_log (goal_id, titulo, de, para, visibilidade, criado_em) VALUES (?1, ?2, ?3, ?4, ?5, ?6)",
  )
    .bind(m.goalId, m.titulo, m.de, m.para, m.visibilidade, agora)
    .run();
}

/**
 * As mudanças mais recentes primeiro. Visitante só recebe linhas de metas públicas: vale a
 * visibilidade copiada na linha e também a visibilidade atual da meta, se ela ainda existe.
 */
export async function selectCronica(DB: D1Database, admin: boolean): Promise<CronicaEntry[]> {
  const sql = admin
    ? `SELECT l.id, l.goal_id, l.titulo, l.de, l.para, l.criado_em FROM goal_status_log l
       ORDER BY l.criado_em DESC, l.id DESC LIMIT ${LIMITE}`
    : `SELECT l.id, l.goal_id, l.titulo, l.de, l.para, l.criado_em FROM goal_status_log l
       LEFT JOIN goals g ON g.id = l.goal_id
       WHERE l.visibilidade = 'publica' AND COALESCE(g.visibilidade, 'publica') = 'publica'
       ORDER BY l.criado_em DESC, l.id DESC LIMIT ${LIMITE}`;
  const { results } = await DB.prepare(sql).all<LogRow>();
  return results.map((r) => ({
    id: r.id,
    goalId: r.goal_id,
    titulo: r.titulo,
    de: r.de as GoalStatus | null,
    para: r.para as GoalStatus,
    data: new Date(r.criado_em).toISOString(),
  }));
}

export const listCronica = createServerFn({ method: "GET" }).handler(async (): Promise<CronicaEntry[]> => {
  marcarRespostaDeSessao();
  const { DB } = await getBindings();
  return selectCronica(DB, await isAdminRequest());
});
