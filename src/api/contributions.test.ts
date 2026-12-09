import { describe, expect, it } from "vitest";
import { contributionSchema, gravarContribution, selectContributions } from "./contributions";
import { criarDbDeTeste } from "./testDb";

const base = {
  id: "c1",
  icon: "Sparkles",
  title: "Site do PDI",
  category: "Projetos",
  status: "Em andamento" as const,
};

describe("link da contribuição", () => {
  it("aceita link https e o devolve na leitura", async () => {
    const db = criarDbDeTeste();
    await gravarContribution(db, contributionSchema.parse({ ...base, link: "https://github.com/usuario/projeto" }));
    expect((await selectContributions(db))[0].link).toBe("https://github.com/usuario/projeto");
  });

  it("contribuição sem link continua válida e vem sem o campo", async () => {
    const db = criarDbDeTeste();
    await gravarContribution(db, contributionSchema.parse(base));
    expect((await selectContributions(db))[0].link).toBeUndefined();
  });

  it("apagar o link no formulário (texto vazio vira null) remove o link", async () => {
    const db = criarDbDeTeste();
    await gravarContribution(db, contributionSchema.parse({ ...base, link: "https://exemplo.dev/x" }));
    await gravarContribution(db, contributionSchema.parse({ ...base, link: null }));
    expect((await selectContributions(db))[0].link).toBeUndefined();
  });

  it("recusa o que não é https, inclusive javascript:", () => {
    for (const link of ["javascript:alert(1)", "http://exemplo.dev", "exemplo.dev", "https://a b", 'https://x"onload=']) {
      expect(contributionSchema.safeParse({ ...base, link }).success, link).toBe(false);
    }
  });

  it("mantém tecnologias e impactos como listas", async () => {
    const db = criarDbDeTeste();
    await gravarContribution(db, contributionSchema.parse({ ...base, technologies: ["React"], impacts: ["Deploy serverless"] }));
    expect(await selectContributions(db)).toMatchObject([{ technologies: ["React"], impacts: ["Deploy serverless"] }]);
  });
});
