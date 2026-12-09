import { beforeEach, describe, expect, it } from "vitest";
import { JANELA_DE_DESFAZER_MS, registrarMudancaDeStatus, selectCronica } from "./cronica";
import { goalSchema, gravarGoal, mudarStatusDaMeta } from "./goals";
import { criarDbDeTeste } from "./testDb";

const T0 = 1_800_000_000_000;
const meta = {
  categoria: "cloud",
  titulo: "Badge serverless",
  dataPrazo: "2026-11-01",
  prioridade: "Média" as const,
  status: "Planejado" as const,
};

describe("crônica do castelo", () => {
  let DB: D1Database;
  beforeEach(() => {
    DB = criarDbDeTeste();
  });

  it("começa vazia", async () => {
    expect(await selectCronica(DB, false)).toEqual([]);
  });

  it("meta nova em Planejado não entra; meta que nasce Concluída entra sem status anterior", async () => {
    await gravarGoal(DB, goalSchema.parse({ id: "a", ...meta }), T0);
    await gravarGoal(DB, goalSchema.parse({ id: "b", ...meta, titulo: "Já pronta", status: "Concluído" }), T0);
    expect((await selectCronica(DB, false)).map((e) => [e.goalId, e.de, e.para])).toEqual([["b", null, "Concluído"]]);
  });

  it("mudar o status pelo castelo registra de, para, título e data", async () => {
    await gravarGoal(DB, goalSchema.parse({ id: "a", ...meta }), T0);
    await mudarStatusDaMeta(DB, "a", "Em progresso", T0 + 1000);
    const [entrada] = await selectCronica(DB, false);
    expect(entrada).toMatchObject({ goalId: "a", titulo: "Badge serverless", de: "Planejado", para: "Em progresso" });
    expect(entrada.data).toBe(new Date(T0 + 1000).toISOString());
  });

  it("editar a meta pelo admin também registra, e só quando o status muda", async () => {
    await gravarGoal(DB, goalSchema.parse({ id: "a", ...meta }), T0);
    await gravarGoal(DB, goalSchema.parse({ id: "a", ...meta, titulo: "Outro título" }), T0 + 1000);
    expect(await selectCronica(DB, false)).toEqual([]);
    await gravarGoal(DB, goalSchema.parse({ id: "a", ...meta, status: "Concluído" }), T0 + 2000);
    expect((await selectCronica(DB, false)).map((e) => [e.de, e.para])).toEqual([["Planejado", "Concluído"]]);
  });

  it("desfazer logo em seguida apaga a linha em vez de criar um vai e volta", async () => {
    await gravarGoal(DB, goalSchema.parse({ id: "a", ...meta }), T0);
    await mudarStatusDaMeta(DB, "a", "Concluído", T0 + 1000);
    await mudarStatusDaMeta(DB, "a", "Planejado", T0 + 5000);
    expect(await selectCronica(DB, false)).toEqual([]);
  });

  it("voltar atrás depois do prazo de desfazer fica registrado", async () => {
    await gravarGoal(DB, goalSchema.parse({ id: "a", ...meta }), T0);
    await mudarStatusDaMeta(DB, "a", "Concluído", T0 + 1000);
    await mudarStatusDaMeta(DB, "a", "Planejado", T0 + 1000 + JANELA_DE_DESFAZER_MS + 1);
    expect((await selectCronica(DB, false)).map((e) => [e.de, e.para])).toEqual([
      ["Concluído", "Planejado"],
      ["Planejado", "Concluído"],
    ]);
  });

  it("vem da mais recente para a mais antiga", async () => {
    await gravarGoal(DB, goalSchema.parse({ id: "a", ...meta }), T0);
    await gravarGoal(DB, goalSchema.parse({ id: "b", ...meta, titulo: "Segunda" }), T0);
    await mudarStatusDaMeta(DB, "a", "Em progresso", T0 + 1000);
    await mudarStatusDaMeta(DB, "b", "Em progresso", T0 + 2000);
    expect((await selectCronica(DB, false)).map((e) => e.goalId)).toEqual(["b", "a"]);
  });

  it("visitante não recebe mudança de meta com visibilidade admin", async () => {
    await gravarGoal(DB, goalSchema.parse({ id: "interna", ...meta, visibilidade: "admin" }), T0);
    await mudarStatusDaMeta(DB, "interna", "Concluído", T0 + 1000);
    expect(await selectCronica(DB, false)).toEqual([]);
    expect((await selectCronica(DB, true)).map((e) => e.goalId)).toEqual(["interna"]);
  });

  it("meta pública que vira admin depois some da crônica do visitante", async () => {
    await gravarGoal(DB, goalSchema.parse({ id: "a", ...meta }), T0);
    await mudarStatusDaMeta(DB, "a", "Concluído", T0 + 1000);
    expect(await selectCronica(DB, false)).toHaveLength(1);
    await gravarGoal(DB, goalSchema.parse({ id: "a", ...meta, status: "Concluído", visibilidade: "admin" }), T0 + 2000);
    expect(await selectCronica(DB, false)).toEqual([]);
  });

  it("registrar sem mudança não cria linha", async () => {
    await registrarMudancaDeStatus(
      DB,
      { goalId: "a", titulo: "x", de: "Planejado", para: "Planejado", visibilidade: "publica" },
      T0,
    );
    expect(await selectCronica(DB, true)).toEqual([]);
  });
});
