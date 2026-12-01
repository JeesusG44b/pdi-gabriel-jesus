import { beforeEach, describe, expect, it } from "vitest";
import { consultarLimite, JANELA_MS, limparFalhas, MAX_FALHAS, registrarFalha } from "./loginLimit";
import { criarDbDeTeste } from "./testDb";

const T0 = 1_800_000_000_000;
const MIN = 60_000;

describe("limite de tentativas de login", () => {
  let DB: D1Database;
  beforeEach(() => {
    DB = criarDbDeTeste();
  });

  async function falhar(chave: string, vezes: number, inicio = T0, passo = 1000) {
    for (let i = 0; i < vezes; i++) await registrarFalha(DB, chave, inicio + i * passo);
  }

  it("sem falhas, não bloqueia", async () => {
    expect(await consultarLimite(DB, "a", T0)).toEqual({ bloqueado: false, minutosRestantes: 0 });
  });

  it("uma falha a menos que o limite ainda passa", async () => {
    await falhar("a", MAX_FALHAS - 1);
    expect((await consultarLimite(DB, "a", T0 + MIN)).bloqueado).toBe(false);
  });

  it("no limite, bloqueia e diz quantos minutos faltam", async () => {
    await falhar("a", MAX_FALHAS);
    const estado = await consultarLimite(DB, "a", T0 + MIN);
    expect(estado.bloqueado).toBe(true);
    expect(estado.minutosRestantes).toBe(14);
  });

  it("libera quando a janela passa", async () => {
    await falhar("a", MAX_FALHAS);
    expect((await consultarLimite(DB, "a", T0 + JANELA_MS - 1)).bloqueado).toBe(true);
    expect((await consultarLimite(DB, "a", T0 + JANELA_MS + 1)).bloqueado).toBe(false);
  });

  it("o bloqueio de um endereço não afeta outro", async () => {
    await falhar("a", MAX_FALHAS);
    expect((await consultarLimite(DB, "b", T0 + MIN)).bloqueado).toBe(false);
  });

  it("login certo zera a contagem", async () => {
    await falhar("a", MAX_FALHAS);
    await limparFalhas(DB, "a");
    expect((await consultarLimite(DB, "a", T0 + MIN)).bloqueado).toBe(false);
  });

  it("registrar uma falha apaga as que já saíram da janela", async () => {
    await falhar("velho", 3);
    await registrarFalha(DB, "novo", T0 + JANELA_MS + MIN);
    const { results } = await DB.prepare("SELECT chave FROM login_attempts").all<{ chave: string }>();
    expect(results.map((r) => r.chave)).toEqual(["novo"]);
  });
});
