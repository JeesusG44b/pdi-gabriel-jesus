import { describe, expect, it } from "vitest";
import { goalSchema, gravarGoal, mudarStatusDaMeta, selectGoals, statusDaMetaSchema } from "./goals";
import { criarDbDeTeste } from "./testDb";

const meta = {
  categoria: "cloud",
  titulo: "Certificação CLF-C02",
  dataPrazo: "2027-01-31",
  prioridade: "Alta" as const,
  status: "Planejado" as const,
};

describe("goalSchema", () => {
  it("aceita categoria em texto livre vinda do seed e aplica visibilidade publica por padrão", () => {
    const result = goalSchema.parse({ id: "g1", ...meta, cicloId: "ciclo-1", trilhaId: "cloud" });
    expect(result.categoria).toBe("cloud");
    expect(result.visibilidade).toBe("publica");
  });

  it("rejeita visibilidade fora de publica/admin", () => {
    expect(goalSchema.safeParse({ id: "g1", ...meta, visibilidade: "privada" }).success).toBe(false);
  });
});

describe("selectGoals", () => {
  it("visitante não recebe meta com visibilidade = admin", async () => {
    const db = criarDbDeTeste();
    await gravarGoal(db, goalSchema.parse({ id: "publica", ...meta }));
    await gravarGoal(db, goalSchema.parse({ id: "interna", ...meta, visibilidade: "admin" }));

    expect((await selectGoals(db, false)).map((g) => g.id)).toEqual(["publica"]);
    expect((await selectGoals(db, true)).map((g) => g.id).sort()).toEqual(["interna", "publica"]);
  });

  it("devolve ciclo, trilha e visibilidade", async () => {
    const db = criarDbDeTeste();
    await gravarGoal(
      db,
      goalSchema.parse({ id: "g1", ...meta, cicloId: "ciclo-1", trilhaId: "cloud" }),
    );
    const [goal] = await selectGoals(db, false);
    expect(goal.cicloId).toBe("ciclo-1");
    expect(goal.trilhaId).toBe("cloud");
    expect(goal.visibilidade).toBe("publica");
  });
});

describe("mudarStatusDaMeta", () => {
  it("muda o status e devolve o anterior, para desfazer", async () => {
    const db = criarDbDeTeste();
    await gravarGoal(db, goalSchema.parse({ id: "g1", ...meta }));
    expect(await mudarStatusDaMeta(db, "g1", "Concluído")).toEqual({ anterior: "Planejado" });
    expect((await selectGoals(db, false))[0].status).toBe("Concluído");
    expect(await mudarStatusDaMeta(db, "g1", "Planejado")).toEqual({ anterior: "Concluído" });
    expect((await selectGoals(db, false))[0].status).toBe("Planejado");
  });

  it("não mexe nos outros campos da meta", async () => {
    const db = criarDbDeTeste();
    await gravarGoal(db, goalSchema.parse({ id: "g1", ...meta, cicloId: "ciclo-1", trilhaId: "cloud", progresso: 40 }));
    await mudarStatusDaMeta(db, "g1", "Em progresso");
    const [goal] = await selectGoals(db, false);
    expect(goal).toMatchObject({ titulo: meta.titulo, cicloId: "ciclo-1", trilhaId: "cloud", progresso: 40, status: "Em progresso" });
  });

  it("devolve null para meta que não existe", async () => {
    expect(await mudarStatusDaMeta(criarDbDeTeste(), "nada", "Concluído")).toBeNull();
  });

  it("o schema recusa status fora da lista", () => {
    expect(statusDaMetaSchema.safeParse({ id: "g1", status: "Arquivado" }).success).toBe(false);
    expect(statusDaMetaSchema.safeParse({ id: "", status: "Concluído" }).success).toBe(false);
  });
});
