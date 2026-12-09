import { describe, expect, it } from "vitest";
import type { CareerStep, Ciclo, Contribution, Deadline, Disciplina, RoadmapArea, SoftSkill, Trilha } from "@/types";
import {
  abrePergaminho,
  alaRestaurada,
  buildCastelo,
  destinoDoLocal,
  destinosDoCastelo,
  distribuir,
  fraseDaCronica,
  legendaDoAlvo,
  metaPorId,
  paginaDoLocal,
} from "./model";

const trilhas: Trilha[] = [
  { id: "cloud", nome: "Cloud AWS", icon: "cloud", diaSemana: "segunda", horasSemana: 1, foco: "Serverless" },
  { id: "dados", nome: "Dados e SQL", icon: "database", diaSemana: "terça", horasSemana: 1, foco: "SQL" },
];

const ciclos: Ciclo[] = [
  { id: "ciclo-1", nome: "Ciclo 1", inicio: "2026-09-29", fim: "2026-12-31", foco: "", status: "atual" },
];

function meta(id: string, trilhaId: string | undefined, status: Deadline["status"]): Deadline {
  return {
    id,
    categoria: "x",
    titulo: `Meta ${id}`,
    descricao: "d",
    dataPrazo: "2026-12-31",
    prioridade: "Média",
    status,
    cicloId: "ciclo-1",
    trilhaId,
    visibilidade: "publica",
  };
}

const roadmap: RoadmapArea[] = [
  {
    id: "cloud",
    area: "Cloud AWS",
    icon: "cloud",
    techs: [
      { name: "AWS Lambda", status: "estudando" },
      { name: "IAM", status: "preciso-estudar" },
      { name: "SQL", status: "domino" },
    ],
  },
];

const disciplina: Disciplina = {
  id: "redes",
  nome: "Redes de Computadores",
  semestre: 8,
  fase: "cursando",
  trilhaId: "cloud",
  ementaResumo: "TCP/IP",
  ementaFonte: "generica",
  aplicacaoTrabalho: "Webhook",
  recursoTitulo: "Kurose",
  recursoUrl: null,
  entregavel: "Diagrama",
  dominio: "estudando",
  arquivada: false,
  visibilidade: "publica",
};

const steps: CareerStep[] = [
  { id: "junior", title: "SE Júnior", focus: "Base" },
  { id: "pleno", title: "SE Pleno", focus: "Integrações", current: true },
  { id: "senior", title: "SE Sênior", focus: "Autonomia" },
];

const softSkills: SoftSkill[] = [
  { id: "ponte", icon: "users", title: "Ponte entre áreas", description: "Traduzo", status: "Já pratico" },
  { id: "negocio", icon: "chart", title: "Visão de negócio", description: "Converter", status: "Em desenvolvimento" },
];

function contribuicao(id: string, status: Contribution["status"]): Contribution {
  return { id, icon: "book", title: `Contribuição ${id}`, category: "Estudos", description: "d", technologies: ["AWS"], impacts: ["i"], status };
}

const extras = {
  carreira: { steps, goals: [{ id: "g1", title: "Fechar os projetos" }] },
  softSkills,
  contribuicoes: [contribuicao("a", "Concluído"), contribuicao("b", "Em andamento"), contribuicao("c", "Planejado")],
  eventos: [],
  cronica: [],
};

function castelo(metas: Deadline[]) {
  return buildCastelo({ trilhas, metas, roadmap, disciplinas: [disciplina], ciclos, ...extras });
}

describe("buildCastelo", () => {
  it("cria uma ala por trilha, na ordem das trilhas", () => {
    expect(castelo([]).alas.map((a) => a.trilhaId)).toEqual(["cloud", "dados"]);
  });

  it("traduz o status da meta em estado de restauração", () => {
    const ala = castelo([
      meta("a", "cloud", "Planejado"),
      meta("b", "cloud", "Em progresso"),
      meta("c", "cloud", "Concluído"),
    ]).alas[0];
    expect(ala.metas.map((m) => m.estado)).toEqual(["ruina", "obra", "restaurado"]);
    expect(ala.metas[0].cicloNome).toBe("Ciclo 1");
  });

  it("põe cada meta só na ala da sua trilha e ignora meta sem trilha", () => {
    const { alas } = castelo([meta("a", "cloud", "Planejado"), meta("b", "dados", "Planejado"), meta("c", undefined, "Planejado")]);
    expect(alas[0].metas.map((m) => m.id)).toEqual(["a"]);
    expect(alas[1].metas.map((m) => m.id)).toEqual(["b"]);
  });

  it("calcula a fração concluída, que define a iluminação", () => {
    const ala = castelo([meta("a", "cloud", "Concluído"), meta("b", "cloud", "Planejado")]).alas[0];
    expect(ala.metasConcluidas).toBe(1);
    expect(ala.fracaoConcluida).toBe(0.5);
  });

  it("ala sem metas tem fração zero, não NaN", () => {
    expect(castelo([]).alas[0].fracaoConcluida).toBe(0);
  });

  it("traduz o domínio da tecnologia em estado do estandarte", () => {
    expect(castelo([]).alas[0].estandartes.map((e) => e.estado)).toEqual(["remendado", "rasgado", "inteiro"]);
  });

  it("trilha sem área no roadmap fica sem estandartes", () => {
    expect(castelo([]).alas[1].estandartes).toEqual([]);
  });

  it("leva as disciplinas da trilha para a estante", () => {
    const { alas } = castelo([]);
    expect(alas[0].tomos.map((t) => t.id)).toEqual(["redes"]);
    expect(alas[1].tomos).toEqual([]);
  });

  it("meta sem trilha, ou com trilha que não existe, vai para a galeria geral", () => {
    const { gerais, alas } = castelo([meta("a", undefined, "Concluído"), meta("b", "extinta", "Planejado"), meta("c", "cloud", "Planejado")]);
    expect(gerais.metas.map((m) => [m.id, m.trilhaNome, m.estado])).toEqual([
      ["a", "Geral", "restaurado"],
      ["b", "Geral", "ruina"],
    ]);
    expect(alas[0].metas.map((m) => m.id)).toEqual(["c"]);
  });

  it("área do roadmap que não é trilha vira estandarte da galeria geral", () => {
    const { gerais } = buildCastelo({
      trilhas,
      metas: [],
      roadmap: [...roadmap, { id: "certificacoes", area: "Certificações", icon: "award", techs: [{ name: "CLF-C02", status: "estudando" }] }],
      disciplinas: [],
      ciclos,
      ...extras,
    });
    expect(gerais.estandartes).toEqual([
      { nome: "CLF-C02", status: "estudando", estado: "remendado", trilhaNome: "Certificações" },
    ]);
  });

  it("toda meta recebida aparece em exatamente um lugar do castelo", () => {
    const metas = [meta("a", "cloud", "Planejado"), meta("b", "dados", "Planejado"), meta("c", undefined, "Planejado"), meta("d", "extinta", "Planejado")];
    const { alas, gerais } = castelo(metas);
    const ids = [...alas.flatMap((a) => a.metas), ...gerais.metas].map((m) => m.id).sort();
    expect(ids).toEqual(["a", "b", "c", "d"]);
  });

  it("expõe o ciclo atual", () => {
    expect(castelo([]).cicloAtual?.nome).toBe("Ciclo 1");
  });
});

describe("torre, capela e troféus", () => {
  it("etapas antes da atual estão restauradas, a atual em obra, as seguintes em ruína", () => {
    const { etapas, metasDeCarreira } = castelo([]).torre;
    expect(etapas.map((e) => [e.id, e.estado, e.atual])).toEqual([
      ["junior", "restaurado", false],
      ["pleno", "obra", true],
      ["senior", "ruina", false],
    ]);
    expect(metasDeCarreira).toEqual(["Fechar os projetos"]);
  });

  it("sem etapa atual, toda a torre fica em ruína", () => {
    const { torre } = buildCastelo({
      trilhas,
      metas: [],
      roadmap,
      disciplinas: [],
      ciclos,
      ...extras,
      carreira: { steps: steps.map((s) => ({ ...s, current: false })), goals: [] },
    });
    expect(torre.etapas.map((e) => e.estado)).toEqual(["ruina", "ruina", "ruina"]);
  });

  it("soft skill praticada vira estandarte inteiro; em desenvolvimento, remendado", () => {
    expect(castelo([]).capela.map((s) => [s.id, s.estado])).toEqual([
      ["ponte", "inteiro"],
      ["negocio", "remendado"],
    ]);
  });

  it("o status da contribuição define o estado do troféu", () => {
    expect(castelo([]).trofeus.map((t) => t.estado)).toEqual(["restaurado", "obra", "ruina"]);
  });

  it("legenda e página tradicional das salas especiais", () => {
    const c = castelo([]);
    expect(legendaDoAlvo({ tipo: "portal", sala: "torre" })).toBe("Porta: Torre da carreira");
    expect(legendaDoAlvo({ tipo: "etapa", etapa: c.torre.etapas[1] })).toBe("Etapa da carreira: SE Pleno (atual)");
    expect(legendaDoAlvo({ tipo: "softskill", softskill: c.capela[1] })).toBe(
      "Soft skill: Visão de negócio (Em desenvolvimento)",
    );
    expect(legendaDoAlvo({ tipo: "trofeu", trofeu: c.trofeus[0] })).toBe("Contribuição: Contribuição a (Concluído)");
    expect(abrePergaminho({ tipo: "portal", sala: "capela" })).toBe(false);
    expect(paginaDoLocal({ sala: "torre" }).to).toBe("/objetivo-carreira");
    expect(paginaDoLocal({ sala: "capela" }).to).toBe("/soft-skills");
    expect(paginaDoLocal({ sala: "trofeus" }).to).toBe("/contribuicoes");
  });
});

describe("sala restaurada e crônica", () => {
  it("ala só conta como restaurada com metas, e todas concluídas", () => {
    expect(alaRestaurada(castelo([]).alas[0])).toBe(false);
    expect(alaRestaurada(castelo([meta("a", "cloud", "Concluído"), meta("b", "cloud", "Em progresso")]).alas[0])).toBe(false);
    const cheia = castelo([meta("a", "cloud", "Concluído"), meta("b", "cloud", "Concluído")]).alas[0];
    expect(alaRestaurada(cheia)).toBe(true);
    expect(legendaDoAlvo({ tipo: "porta", ala: cheia })).toBe(
      "Porta: ala Cloud AWS (restaurada: todas as metas concluídas)",
    );
  });

  it("a frase da crônica diz o que mudou", () => {
    const base = { id: 1, goalId: "a", titulo: "Badge", data: "2026-12-08T12:00:00.000Z" };
    expect(fraseDaCronica({ ...base, de: "Em progresso", para: "Concluído" })).toBe("Badge: concluída.");
    expect(fraseDaCronica({ ...base, de: "Planejado", para: "Em progresso" })).toBe("Badge: de Planejado para Em progresso.");
    expect(fraseDaCronica({ ...base, de: null, para: "Em progresso" })).toBe("Badge: começou como Em progresso.");
  });
});

describe("metaPorId", () => {
  it("acha a meta em uma ala ou na galeria geral", () => {
    const c = castelo([meta("a", "cloud", "Planejado"), meta("b", undefined, "Concluído")]);
    expect(metaPorId(c, "a")?.estado).toBe("ruina");
    expect(metaPorId(c, "b")?.trilhaNome).toBe("Geral");
    expect(metaPorId(c, "nada")).toBeUndefined();
  });
});

describe("mapa do castelo", () => {
  it("lista altar, alas e salas na ordem do salão; sem galeria quando ela está vazia", () => {
    expect(destinosDoCastelo(castelo([])).map((d) => d.id)).toEqual([
      "altar",
      "cronica",
      "ala:cloud",
      "ala:dados",
      "sala:torre",
      "sala:capela",
      "sala:trofeus",
    ]);
  });

  it("inclui a galeria quando há meta sem trilha", () => {
    const destinos = destinosDoCastelo(castelo([meta("a", undefined, "Planejado")]));
    expect(destinos.at(-1)).toEqual({ id: "galeria", rotulo: "Galeria" });
  });

  it("marca o destino do lugar atual", () => {
    expect(destinoDoLocal({ sala: "salao" })).toBeNull();
    expect(destinoDoLocal({ sala: "ala", trilhaId: "cloud", nome: "Cloud AWS" })).toBe("ala:cloud");
    expect(destinoDoLocal({ sala: "capela" })).toBe("sala:capela");
  });
});

describe("distribuir", () => {
  it("ocupa os slots na ordem e separa o que não coube", () => {
    expect(distribuir([1, 2, 3], 2)).toEqual({ colocados: [1, 2], excedentes: [3] });
  });

  it("aceita menos itens que slots", () => {
    expect(distribuir([1], 4)).toEqual({ colocados: [1], excedentes: [] });
  });
});

describe("alvos", () => {
  const { alas } = castelo([meta("a", "cloud", "Em progresso")]);

  it("porta e saída trocam de sala; os demais alvos abrem pergaminho", () => {
    expect(abrePergaminho({ tipo: "porta", ala: alas[0] })).toBe(false);
    expect(abrePergaminho({ tipo: "porta", ala: alas[1] })).toBe(false);
    expect(abrePergaminho({ tipo: "saida" })).toBe(false);
    expect(abrePergaminho({ tipo: "sobre" })).toBe(true);
    expect(abrePergaminho({ tipo: "meta", meta: alas[0].metas[0] })).toBe(true);
  });

  it("a legenda traz o status por escrito, não só por cor", () => {
    expect(legendaDoAlvo({ tipo: "meta", meta: alas[0].metas[0] })).toBe("Meta: Meta a (Em progresso)");
    expect(legendaDoAlvo({ tipo: "estandarte", estandarte: alas[0].estandartes[1] })).toBe(
      "Tecnologia: IAM (Preciso estudar)",
    );
  });

  it("a legenda da porta resume o progresso da ala", () => {
    expect(legendaDoAlvo({ tipo: "porta", ala: alas[0] })).toBe("Porta: ala Cloud AWS (0 de 1 metas concluídas)");
    expect(legendaDoAlvo({ tipo: "porta", ala: alas[1] })).toBe("Porta: ala Dados e SQL");
  });

  it("aponta a página tradicional equivalente ao local", () => {
    expect(paginaDoLocal({ sala: "salao" }).to).toBe("/");
    expect(paginaDoLocal({ sala: "ala", trilhaId: "cloud", nome: "Cloud AWS" }).to).toBe("/metas");
  });
});
