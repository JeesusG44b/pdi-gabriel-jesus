import type {
  CareerStep,
  Ciclo,
  Contribution,
  CronicaEntry,
  Deadline,
  Disciplina,
  Event,
  Fase,
  Goal,
  GoalStatus,
  RoadmapArea,
  SoftSkill,
  Status,
  Trilha,
} from "@/types";

// Modelo do castelo (SPEC 9.3): traduz os dados do PDI em lugares e objetos.
// Funções puras, sem Phaser: rodam no loader da rota (servidor) e nos testes.

export type EstadoMeta = "ruina" | "obra" | "restaurado";
export type EstadoEstandarte = "rasgado" | "remendado" | "inteiro";

export const ESTADO_DA_META: Record<GoalStatus, EstadoMeta> = {
  Planejado: "ruina",
  "Em progresso": "obra",
  Concluído: "restaurado",
};

export const ESTADO_DO_ESTANDARTE: Record<Status, EstadoEstandarte> = {
  "preciso-estudar": "rasgado",
  estudando: "remendado",
  domino: "inteiro",
};

export const ROTULO_DOMINIO: Record<Status, string> = {
  "preciso-estudar": "Preciso estudar",
  estudando: "Estudando",
  domino: "Domino",
};

export const ROTULO_FASE: Record<Fase, string> = {
  cursada: "Cursada",
  cursando: "Cursando",
  futura: "Futura",
};

export interface MetaCastelo {
  id: string;
  titulo: string;
  descricao: string;
  prazo: string; // YYYY-MM-DD
  prioridade: Deadline["prioridade"];
  status: GoalStatus;
  progresso?: number;
  cicloNome?: string;
  trilhaNome: string;
  estado: EstadoMeta;
}

export interface EstandarteCastelo {
  nome: string;
  status: Status;
  estado: EstadoEstandarte;
  trilhaNome: string;
}

export interface TomoCastelo {
  id: string;
  nome: string;
  semestre: number;
  fase: Fase;
  dominio: Status;
  ementa: string;
  aplicacao: string;
  recursoTitulo: string;
  recursoUrl: string | null;
  entregavel: string;
}

export interface AlaCastelo {
  trilhaId: string;
  nome: string;
  foco: string;
  diaSemana: string;
  horasSemana: number;
  metas: MetaCastelo[];
  estandartes: EstandarteCastelo[];
  tomos: TomoCastelo[];
  metasConcluidas: number;
  /** 0 a 1. Sem metas, vale 0. Define a iluminação da ala. */
  fracaoConcluida: number;
}

/** Etapa da carreira, um degrau da torre. As anteriores à atual estão restauradas. */
export interface EtapaCastelo {
  id: string;
  titulo: string;
  foco: string;
  atual: boolean;
  estado: EstadoMeta;
}

/** Soft skill, um estandarte da capela. */
export interface SoftSkillCastelo {
  id: string;
  titulo: string;
  descricao: string;
  status: SoftSkill["status"];
  estado: EstadoEstandarte;
}

/** Contribuição, uma peça da sala de troféus. */
export interface TrofeuCastelo {
  id: string;
  titulo: string;
  categoria: string;
  descricao: string;
  tecnologias: string[];
  impactos: string[];
  status: Contribution["status"];
  estado: EstadoMeta;
  link?: string;
}

export interface EventoCastelo {
  id: string;
  titulo: string;
  data: string;
  tipo: string;
}

export type SalaEspecial = "torre" | "capela" | "trofeus";

export const NOME_DA_SALA: Record<SalaEspecial, string> = {
  torre: "Torre da carreira",
  capela: "Capela das soft skills",
  trofeus: "Sala de troféus",
};

export interface CasteloData {
  alas: AlaCastelo[];
  torre: { etapas: EtapaCastelo[]; metasDeCarreira: string[] };
  capela: SoftSkillCastelo[];
  trofeus: TrofeuCastelo[];
  eventos: EventoCastelo[];
  /** Mudanças de status das metas, da mais recente para a mais antiga. */
  cronica: CronicaEntry[];
  /** O que não pertence a nenhuma trilha e fica na galeria do salão central. */
  gerais: { metas: MetaCastelo[]; estandartes: EstandarteCastelo[] };
  cicloAtual?: { nome: string; inicio: string; fim: string };
}

export interface FontesDoCastelo {
  trilhas: Trilha[];
  metas: Deadline[];
  roadmap: RoadmapArea[];
  disciplinas: Disciplina[];
  ciclos: Ciclo[];
  carreira: { steps: CareerStep[]; goals: Goal[] };
  softSkills: SoftSkill[];
  contribuicoes: Contribution[];
  eventos: Event[];
  cronica: CronicaEntry[];
}

const ESTADO_DA_CONTRIBUICAO: Record<Contribution["status"], EstadoMeta> = {
  Planejado: "ruina",
  "Em andamento": "obra",
  Concluído: "restaurado",
};

export function buildCastelo(fontes: FontesDoCastelo): CasteloData {
  const cicloPorId = new Map(fontes.ciclos.map((c) => [c.id, c]));
  const areaPorId = new Map(fontes.roadmap.map((a) => [a.id, a]));

  const idsDeTrilha = new Set(fontes.trilhas.map((t) => t.id));

  const paraMeta = (m: Deadline, trilhaNome: string): MetaCastelo => ({
    id: m.id,
    titulo: m.titulo,
    descricao: m.descricao,
    prazo: m.dataPrazo,
    prioridade: m.prioridade,
    status: m.status,
    progresso: m.progresso,
    cicloNome: m.cicloId ? cicloPorId.get(m.cicloId)?.nome : undefined,
    trilhaNome,
    estado: ESTADO_DA_META[m.status] ?? "ruina",
  });

  const paraEstandartes = (area: RoadmapArea | undefined, trilhaNome: string): EstandarteCastelo[] =>
    (area?.techs ?? []).map((t) => ({
      nome: t.name,
      status: t.status,
      estado: ESTADO_DO_ESTANDARTE[t.status] ?? "rasgado",
      trilhaNome,
    }));

  const alas = fontes.trilhas.map((trilha): AlaCastelo => {
    const metas = fontes.metas.filter((m) => m.trilhaId === trilha.id).map((m) => paraMeta(m, trilha.nome));

    // A área do roadmap e a trilha compartilham o id (ex.: "cloud").
    const estandartes = paraEstandartes(areaPorId.get(trilha.id), trilha.nome);

    const tomos = fontes.disciplinas
      .filter((d) => d.trilhaId === trilha.id)
      .map(
        (d): TomoCastelo => ({
          id: d.id,
          nome: d.nome,
          semestre: d.semestre,
          fase: d.fase,
          dominio: d.dominio,
          ementa: d.ementaResumo,
          aplicacao: d.aplicacaoTrabalho,
          recursoTitulo: d.recursoTitulo,
          recursoUrl: d.recursoUrl,
          entregavel: d.entregavel,
        }),
      );

    const metasConcluidas = metas.filter((m) => m.estado === "restaurado").length;
    return {
      trilhaId: trilha.id,
      nome: trilha.nome,
      foco: trilha.foco,
      diaSemana: trilha.diaSemana,
      horasSemana: trilha.horasSemana,
      metas,
      estandartes,
      tomos,
      metasConcluidas,
      fracaoConcluida: metas.length === 0 ? 0 : metasConcluidas / metas.length,
    };
  });

  // Meta sem trilha (ou com trilha que não existe mais) e área do roadmap que não é trilha
  // (ex.: "Certificações") não têm ala: ficam na galeria do salão (SPEC 9.3).
  const gerais = {
    metas: fontes.metas
      .filter((m) => !m.trilhaId || !idsDeTrilha.has(m.trilhaId))
      .map((m) => paraMeta(m, "Geral")),
    estandartes: fontes.roadmap.filter((a) => !idsDeTrilha.has(a.id)).flatMap((a) => paraEstandartes(a, a.area)),
  };

  // Torre: as etapas antes da atual já foram vencidas, a atual está em obra, as seguintes em ruína.
  const indiceAtual = fontes.carreira.steps.findIndex((s) => s.current);
  const etapas = fontes.carreira.steps.map(
    (s, i): EtapaCastelo => ({
      id: s.id,
      titulo: s.title,
      foco: s.focus,
      atual: i === indiceAtual,
      estado: indiceAtual < 0 || i > indiceAtual ? "ruina" : i === indiceAtual ? "obra" : "restaurado",
    }),
  );

  const capela = fontes.softSkills.map(
    (s): SoftSkillCastelo => ({
      id: s.id,
      titulo: s.title,
      descricao: s.description,
      status: s.status,
      estado: s.status === "Já pratico" ? "inteiro" : "remendado",
    }),
  );

  const trofeus = fontes.contribuicoes.map(
    (c): TrofeuCastelo => ({
      id: c.id,
      titulo: c.title,
      categoria: c.category,
      descricao: c.description,
      tecnologias: c.technologies,
      impactos: c.impacts,
      status: c.status,
      estado: ESTADO_DA_CONTRIBUICAO[c.status] ?? "ruina",
      link: c.link,
    }),
  );

  const atual = fontes.ciclos.find((c) => c.status === "atual");
  return {
    alas,
    gerais,
    torre: { etapas, metasDeCarreira: fontes.carreira.goals.map((g) => g.title) },
    capela,
    trofeus,
    eventos: fontes.eventos.map((e) => ({ id: e.id, titulo: e.title, data: e.date, tipo: e.type })),
    cronica: fontes.cronica,
    cicloAtual: atual ? { nome: atual.nome, inicio: atual.inicio, fim: atual.fim } : undefined,
  };
}

/**
 * SPEC 9.4, regra 4: a sala tem um número fixo de posições (slots) e os dados ocupam
 * as primeiras. O que não couber fica fora da cena e aparece só nos painéis de lista.
 */
export function distribuir<T>(itens: T[], slots: number): { colocados: T[]; excedentes: T[] } {
  const n = Math.max(0, slots);
  return { colocados: itens.slice(0, n), excedentes: itens.slice(n) };
}

// O que o personagem pode acionar. A cena emite, o React mostra a legenda e o pergaminho.
export type Alvo =
  | { tipo: "meta"; meta: MetaCastelo }
  | { tipo: "estandarte"; estandarte: EstandarteCastelo }
  | { tipo: "estante"; ala: AlaCastelo }
  | { tipo: "porta"; ala: AlaCastelo }
  | { tipo: "portal"; sala: SalaEspecial }
  | { tipo: "etapa"; etapa: EtapaCastelo }
  | { tipo: "softskill"; softskill: SoftSkillCastelo }
  | { tipo: "trofeu"; trofeu: TrofeuCastelo }
  | { tipo: "sobre" }
  | { tipo: "cronica" }
  | { tipo: "saida" };

/** Abre pergaminho (true) ou troca de sala (false). */
export function abrePergaminho(alvo: Alvo): boolean {
  return alvo.tipo !== "saida" && alvo.tipo !== "porta" && alvo.tipo !== "portal";
}

/** Texto curto mostrado sob o jogo quando o personagem está perto de um alvo. */
export function legendaDoAlvo(alvo: Alvo): string {
  switch (alvo.tipo) {
    case "meta":
      return `Meta: ${alvo.meta.titulo} (${alvo.meta.status})`;
    case "estandarte":
      return `Tecnologia: ${alvo.estandarte.nome} (${ROTULO_DOMINIO[alvo.estandarte.status]})`;
    case "estante":
      return `Estante: ${alvo.ala.tomos.length} disciplinas de ${alvo.ala.nome}`;
    case "porta":
      if (alvo.ala.metas.length === 0) return `Porta: ala ${alvo.ala.nome}`;
      if (alaRestaurada(alvo.ala)) return `Porta: ala ${alvo.ala.nome} (restaurada: todas as metas concluídas)`;
      return `Porta: ala ${alvo.ala.nome} (${alvo.ala.metasConcluidas} de ${alvo.ala.metas.length} metas concluídas)`;
    case "portal":
      return `Porta: ${NOME_DA_SALA[alvo.sala]}`;
    case "etapa":
      return `Etapa da carreira: ${alvo.etapa.titulo}${alvo.etapa.atual ? " (atual)" : ""}`;
    case "softskill":
      return `Soft skill: ${alvo.softskill.titulo} (${alvo.softskill.status})`;
    case "trofeu":
      return `Contribuição: ${alvo.trofeu.titulo} (${alvo.trofeu.status})`;
    case "sobre":
      return "Altar: sobre este PDI";
    case "cronica":
      return "Livro: crônica do castelo";
    case "saida":
      return "Porta: voltar ao salão";
  }
}

export type LocalCastelo =
  | { sala: "salao" }
  | { sala: "ala"; trilhaId: string; nome: string }
  | { sala: SalaEspecial };

/** Ala com pelo menos uma meta e todas concluídas: a sala aparece totalmente restaurada. */
export function alaRestaurada(ala: AlaCastelo): boolean {
  return ala.metas.length > 0 && ala.metasConcluidas === ala.metas.length;
}

/** Frase da crônica para uma mudança, sem a data. */
export function fraseDaCronica(e: CronicaEntry): string {
  if (e.para === "Concluído") return `${e.titulo}: concluída.`;
  if (e.de === null) return `${e.titulo}: começou como ${e.para}.`;
  return `${e.titulo}: de ${e.de} para ${e.para}.`;
}

/** A meta com este id no estado atual do castelo, esteja ela em uma ala ou na galeria geral. */
export function metaPorId(data: CasteloData, id: string): MetaCastelo | undefined {
  return [...data.alas.flatMap((ala) => ala.metas), ...data.gerais.metas].find((m) => m.id === id);
}

/** Um ponto do salão para onde o mapa leva o personagem. */
export interface DestinoCastelo {
  /** "altar", "galeria", "ala:<trilhaId>" ou "sala:<torre|capela|trofeus>". */
  id: string;
  rotulo: string;
}

export const destinoDaAla = (trilhaId: string) => `ala:${trilhaId}`;
export const destinoDaSala = (sala: SalaEspecial) => `sala:${sala}`;

/** Destinos do mapa, na ordem em que aparecem no salão, da esquerda para a direita. */
export function destinosDoCastelo(data: CasteloData): DestinoCastelo[] {
  const curto: Record<SalaEspecial, string> = { torre: "Torre", capela: "Capela", trofeus: "Troféus" };
  const destinos: DestinoCastelo[] = [
    { id: "altar", rotulo: "Altar" },
    { id: "cronica", rotulo: "Crônica" },
    ...data.alas.map((ala) => ({ id: destinoDaAla(ala.trilhaId), rotulo: ala.nome })),
    ...(Object.keys(curto) as SalaEspecial[]).map((sala) => ({ id: destinoDaSala(sala), rotulo: curto[sala] })),
  ];
  // A galeria só entra no mapa quando há algo nela.
  if (data.gerais.metas.length + data.gerais.estandartes.length > 0) {
    destinos.push({ id: "galeria", rotulo: "Galeria" });
  }
  return destinos;
}

/** Destino do mapa que corresponde ao lugar atual, para marcá-lo como "você está aqui". */
export function destinoDoLocal(local: LocalCastelo): string | null {
  if (local.sala === "salao") return null;
  return local.sala === "ala" ? destinoDaAla(local.trilhaId) : destinoDaSala(local.sala);
}

export type PaginaTradicional = "/" | "/metas" | "/objetivo-carreira" | "/soft-skills" | "/contribuicoes";

/** Rota tradicional equivalente ao lugar onde o personagem está (SPEC 9.2). */
export function paginaDoLocal(local: LocalCastelo): { to: PaginaTradicional; label: string } {
  switch (local.sala) {
    case "salao":
      return { to: "/", label: "Sobre" };
    case "ala":
      return { to: "/metas", label: "Metas" };
    case "torre":
      return { to: "/objetivo-carreira", label: "Objetivo" };
    case "capela":
      return { to: "/soft-skills", label: "Soft Skills" };
    case "trofeus":
      return { to: "/contribuicoes", label: "Contribuições" };
  }
}
