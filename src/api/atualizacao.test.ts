import { describe, expect, it } from "vitest";
import { formatarMesEAno, selectUltimaAtualizacao } from "./atualizacao";
import { criarDbDeTeste } from "./testDb";

describe("última atualização", () => {
  it("pega a mudança mais recente entre metas, disciplinas e crônica", async () => {
    const db = criarDbDeTeste();
    expect(await selectUltimaAtualizacao(db)).toBeNull(); // banco vazio
    await db
      .prepare(
        "INSERT INTO goals (id, categoria, titulo, data_prazo, prioridade, status, updated_at) VALUES ('g', 'Cloud', 'Meta', '2026-12-31', 'Alta', 'Pendente', ?1)",
      )
      .bind("2026-11-20 12:00:00")
      .run();
    const antes = await selectUltimaAtualizacao(db);
    expect(antes).toBe(Date.UTC(2026, 10, 20, 12));

    const dezembro = Date.UTC(2026, 11, 8, 15);
    await db
      .prepare("INSERT INTO goal_status_log (goal_id, titulo, de, para, criado_em) VALUES ('g', 'Meta', 'Pendente', 'Concluída', ?1)")
      .bind(dezembro)
      .run();
    expect(await selectUltimaAtualizacao(db)).toBe(dezembro);
  });

  it("escreve mês e ano por extenso, no fuso de São Paulo", () => {
    expect(formatarMesEAno(Date.UTC(2026, 11, 8, 15))).toBe("dezembro de 2026");
    // 01/12 às 02h UTC ainda é 30/11 em São Paulo.
    expect(formatarMesEAno(Date.UTC(2026, 11, 1, 2))).toBe("novembro de 2026");
  });
});
