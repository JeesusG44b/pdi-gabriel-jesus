import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { Deadline, GoalStatus, Visibilidade } from "@/types";
import { getBindings } from "./bindings";
import { adminMiddleware, isAdminRequest, marcarRespostaDeSessao } from "./auth";
import { registrarMudancaDeStatus } from "./cronica";

export const goalSchema = z.object({
  id: z.string().min(1),
  categoria: z.string().trim().min(1, "Categoria é obrigatória"),
  titulo: z.string().trim().min(1, "Título é obrigatório"),
  descricao: z.string().default(""),
  dataPrazo: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data de prazo é obrigatória"),
  prioridade: z.enum(["Alta", "Média", "Baixa"]),
  status: z.enum(["Planejado", "Em progresso", "Concluído"]),
  icon: z.string().optional(),
  progresso: z.number().int().min(0).max(100).optional(),
  cicloId: z.string().min(1).nullable().optional(),
  trilhaId: z.string().min(1).nullable().optional(),
  visibilidade: z.enum(["publica", "admin"]).default("publica"),
});

interface GoalRow {
  id: string;
  categoria: string;
  titulo: string;
  descricao: string;
  data_prazo: string;
  prioridade: string;
  status: string;
  icon: string | null;
  progresso: number | null;
  ciclo_id: string | null;
  trilha_id: string | null;
  visibilidade: string;
}

function rowToDeadline(r: GoalRow): Deadline {
  return {
    id: r.id,
    categoria: r.categoria,
    titulo: r.titulo,
    descricao: r.descricao,
    dataPrazo: r.data_prazo,
    prioridade: r.prioridade as Deadline["prioridade"],
    status: r.status as Deadline["status"],
    icon: r.icon ?? undefined,
    progresso: r.progresso ?? undefined,
    cicloId: r.ciclo_id ?? undefined,
    trilhaId: r.trilha_id ?? undefined,
    visibilidade: r.visibilidade as Visibilidade,
  };
}

// Visitante só recebe metas com visibilidade = 'publica'. Filtro no SQL, não na UI.
export async function selectGoals(DB: D1Database, admin: boolean): Promise<Deadline[]> {
  const sql = admin
    ? "SELECT * FROM goals ORDER BY data_prazo ASC"
    : "SELECT * FROM goals WHERE visibilidade = 'publica' ORDER BY data_prazo ASC";
  const { results } = await DB.prepare(sql).all<GoalRow>();
  return results.map(rowToDeadline);
}

export const listGoals = createServerFn({ method: "GET" }).handler(
  async (): Promise<Deadline[]> => {
    marcarRespostaDeSessao();
    const { DB } = await getBindings();
    return selectGoals(DB, await isAdminRequest());
  },
);

export type GoalInput = z.infer<typeof goalSchema>;

export async function gravarGoal(DB: D1Database, data: GoalInput, agora = Date.now()): Promise<void> {
  // Para a crônica: o status que a meta tinha antes desta gravação, se ela já existia.
  const { results: antes } = await DB.prepare("SELECT status FROM goals WHERE id = ?1")
    .bind(data.id)
    .all<{ status: string }>();
  const anterior = (antes[0]?.status as GoalStatus | undefined) ?? null;
  await DB.prepare(
    `INSERT INTO goals (id, categoria, titulo, descricao, data_prazo, prioridade, status, icon, progresso,
       ciclo_id, trilha_id, visibilidade)
     VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12)
     ON CONFLICT(id) DO UPDATE SET
       categoria = ?2, titulo = ?3, descricao = ?4, data_prazo = ?5,
       prioridade = ?6, status = ?7, icon = ?8, progresso = ?9,
       ciclo_id = ?10, trilha_id = ?11, visibilidade = ?12,
       updated_at = datetime('now')`,
  )
    .bind(
      data.id,
      data.categoria,
      data.titulo,
      data.descricao,
      data.dataPrazo,
      data.prioridade,
      data.status,
      data.icon ?? null,
      data.progresso ?? null,
      data.cicloId ?? null,
      data.trilhaId ?? null,
      data.visibilidade,
    )
    .run();
  // Meta nova só entra na crônica se já nasce fora de "Planejado".
  if (anterior !== null || data.status !== "Planejado") {
    await registrarMudancaDeStatus(
      DB,
      { goalId: data.id, titulo: data.titulo, de: anterior, para: data.status, visibilidade: data.visibilidade },
      agora,
    );
  }
}

export const upsertGoal = createServerFn({ method: "POST" })
  .middleware([adminMiddleware])
  .inputValidator(goalSchema)
  .handler(async ({ data }) => {
    const { DB } = await getBindings();
    await gravarGoal(DB, data);
    return { ok: true };
  });

export const statusDaMetaSchema = z.object({
  id: z.string().min(1),
  status: z.enum(["Planejado", "Em progresso", "Concluído"]),
});

/**
 * Muda só o status de uma meta e devolve o status anterior, para quem chamou poder desfazer.
 * Devolve null se a meta não existe.
 */
export async function mudarStatusDaMeta(
  DB: D1Database,
  id: string,
  status: GoalStatus,
  agora = Date.now(),
): Promise<{ anterior: GoalStatus } | null> {
  const { results } = await DB.prepare("SELECT status, titulo, visibilidade FROM goals WHERE id = ?1")
    .bind(id)
    .all<{ status: string; titulo: string; visibilidade: string }>();
  if (results.length === 0) return null;
  const meta = results[0];
  const anterior = meta.status as GoalStatus;
  if (anterior !== status) {
    await DB.prepare("UPDATE goals SET status = ?2, updated_at = datetime('now') WHERE id = ?1").bind(id, status).run();
    await registrarMudancaDeStatus(
      DB,
      { goalId: id, titulo: meta.titulo, de: anterior, para: status, visibilidade: meta.visibilidade as Visibilidade },
      agora,
    );
  }
  return { anterior };
}

// Troca de status pelo castelo (SPEC 9.4, regra 14). Só admin: o botão escondido na tela é
// conveniência, a checagem que vale é esta.
export const setGoalStatus = createServerFn({ method: "POST" })
  .middleware([adminMiddleware])
  .inputValidator(statusDaMetaSchema)
  .handler(async ({ data }) => {
    const { DB } = await getBindings();
    const resultado = await mudarStatusDaMeta(DB, data.id, data.status);
    if (!resultado) throw new Error("Meta não encontrada");
    return { ok: true as const, anterior: resultado.anterior };
  });

export const deleteGoal = createServerFn({ method: "POST" })
  .middleware([adminMiddleware])
  .inputValidator(z.object({ id: z.string().min(1) }))
  .handler(async ({ data }) => {
    const { DB } = await getBindings();
    await DB.prepare("DELETE FROM goals WHERE id = ?1").bind(data.id).run();
    return { ok: true };
  });
