import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { profile } from "@/data/profile";
import { formatarDataBR, parseLocalDate } from "@/lib/datas";
import {
  ROTULO_DOMINIO,
  ROTULO_FASE,
  type Alvo,
  type CasteloData,
  type MetaCastelo,
  type PaginaTradicional,
  type TomoCastelo,
} from "@/castelo/model";

interface Props {
  alvo: Alvo | null;
  data: CasteloData;
  onFechar: () => void;
  /** Recebe o foco quando o painel fecha: o jogo, que foi quem abriu. */
  devolverFoco: React.RefObject<HTMLElement | null>;
}

// Painel lateral que abre quando o personagem aciona um objeto (SPEC 9.2).
// É leitura rápida, então entra como painel lateral e mantém o jogo à vista.
// O Sheet (Radix Dialog) prende o foco, fecha com Esc e devolve o foco ao fechar (SPEC 9.4, regra 6).
export function Pergaminho({ alvo, data, onFechar, devolverFoco }: Props) {
  return (
    <Sheet open={alvo !== null} onOpenChange={(aberto) => !aberto && onFechar()}>
      <SheetContent
        side="right"
        // Fundo mais claro que o padrão: o jogo, pausado, continua à vista atrás do painel.
        overlayClassName="bg-black/40"
        // Entrada em 300 ms com ease-out e saída em 200 ms com ease-in (o padrão do componente é 500 ms).
        className="w-full overflow-y-auto pt-14 sm:max-w-md data-[state=open]:duration-300 data-[state=open]:ease-out data-[state=closed]:duration-200 data-[state=closed]:ease-in motion-reduce:animate-none! motion-reduce:transition-none!"
        onCloseAutoFocus={(e) => {
          e.preventDefault();
          devolverFoco.current?.focus();
        }}
      >
        {alvo && <Conteudo alvo={alvo} data={data} />}
      </SheetContent>
    </Sheet>
  );
}

function Conteudo({ alvo, data }: { alvo: Alvo; data: CasteloData }) {
  switch (alvo.tipo) {
    case "meta":
      return <Meta meta={alvo.meta} />;
    case "estandarte":
      return (
        <>
          <Cabecalho rotulo="Tecnologia" titulo={alvo.estandarte.nome} />
          <Campos
            campos={[
              ["Domínio", ROTULO_DOMINIO[alvo.estandarte.status]],
              ["Trilha", alvo.estandarte.trilhaNome],
            ]}
          />
          <VerNaPagina to="/roadmap" label="Roadmap" />
        </>
      );
    case "estante":
      return (
        <>
          <Cabecalho
            rotulo="Disciplinas da graduação"
            titulo={`Estante de ${alvo.ala.nome}`}
            descricao={
              alvo.ala.tomos.length === 0
                ? "Nenhuma disciplina ligada a esta trilha ainda."
                : "Cada tomo é uma disciplina que apoia esta trilha."
            }
          />
          <ul className="mt-6 space-y-6">
            {alvo.ala.tomos.map((tomo) => (
              <li key={tomo.id} className="border-t border-border pt-4">
                <Tomo tomo={tomo} />
              </li>
            ))}
          </ul>
          <VerNaPagina to="/roadmap" label="Roadmap" />
        </>
      );
    case "sobre":
      return (
        <>
          <Cabecalho rotulo={profile.title} titulo={profile.name} descricao={profile.bio} />
          {data.cicloAtual && (
            <Campos
              campos={[
                ["Ciclo atual", data.cicloAtual.nome],
                [
                  "Período",
                  `${formatarDataBR(parseLocalDate(data.cicloAtual.inicio))} a ${formatarDataBR(parseLocalDate(data.cicloAtual.fim))}`,
                ],
              ]}
            />
          )}
          <h3 className="mt-6 font-display text-base tracking-wide">Rotina semanal</h3>
          <ul className="mt-2 space-y-2 text-sm">
            {data.alas.map((ala) => (
              <li key={ala.trilhaId} className="flex items-baseline justify-between gap-4 border-b border-border pb-2">
                <span className="capitalize text-muted-foreground">{ala.diaSemana}</span>
                <span className="text-right font-medium">
                  {ala.nome}
                  <span className="ml-2 font-mono text-xs text-muted-foreground tabular-nums">
                    {String(ala.horasSemana).replace(".", ",")} h
                  </span>
                </span>
              </li>
            ))}
          </ul>
          {data.eventos.length > 0 && (
            <Lista titulo="Eventos e participações" itens={data.eventos.map((e) => `${e.titulo} (${e.tipo}, ${e.data})`)} />
          )}
          <VerNaPagina to="/" label="Sobre" />
        </>
      );
    case "etapa": {
      const { etapa } = alvo;
      const situacao = etapa.atual ? "Etapa atual" : etapa.estado === "restaurado" ? "Etapa concluída" : "Próxima etapa";
      return (
        <>
          <Cabecalho rotulo={situacao} titulo={etapa.titulo} descricao={etapa.foco} />
          {etapa.atual && data.torre.metasDeCarreira.length > 0 && (
            <Lista titulo="Metas em andamento" itens={data.torre.metasDeCarreira} />
          )}
          <VerNaPagina to="/objetivo-carreira" label="Objetivo" />
        </>
      );
    }
    case "softskill":
      return (
        <>
          <Cabecalho rotulo="Soft skill" titulo={alvo.softskill.titulo} descricao={alvo.softskill.descricao} />
          <Campos campos={[["Situação", alvo.softskill.status]]} />
          <VerNaPagina to="/soft-skills" label="Soft Skills" />
        </>
      );
    case "trofeu": {
      const { trofeu } = alvo;
      return (
        <>
          <Cabecalho rotulo={trofeu.categoria} titulo={trofeu.titulo} descricao={trofeu.descricao} />
          <Campos campos={[["Status", trofeu.status]]} />
          {trofeu.tecnologias.length > 0 && <Lista titulo="Tecnologias" itens={trofeu.tecnologias} />}
          {trofeu.impactos.length > 0 && <Lista titulo="Impactos" itens={trofeu.impactos} />}
          <VerNaPagina to="/contribuicoes" label="Contribuições" />
        </>
      );
    }
    // Portas e saída trocam de sala: não abrem painel.
    case "porta":
    case "portal":
    case "saida":
      return null;
  }
}

function Meta({ meta }: { meta: MetaCastelo }) {
  const campos: [string, string][] = [
    ["Status", meta.status],
    ["Trilha", meta.trilhaNome],
  ];
  if (meta.cicloNome) campos.push(["Ciclo", meta.cicloNome]);
  campos.push(["Prazo", formatarDataBR(parseLocalDate(meta.prazo))], ["Prioridade", meta.prioridade]);
  if (meta.progresso !== undefined) campos.push(["Progresso", `${meta.progresso}%`]);
  return (
    <>
      <Cabecalho rotulo="Meta" titulo={meta.titulo} descricao={meta.descricao} />
      <Campos campos={campos} />
      <VerNaPagina to="/metas" label="Metas" />
    </>
  );
}

function Tomo({ tomo }: { tomo: TomoCastelo }) {
  return (
    <>
      <h3 className="font-medium">{tomo.nome}</h3>
      <p className="mt-1 text-sm text-muted-foreground">
        Semestre {tomo.semestre} · {ROTULO_FASE[tomo.fase]} · {ROTULO_DOMINIO[tomo.dominio]}
      </p>
      {tomo.ementa && <p className="mt-2 text-sm text-muted-foreground">{tomo.ementa}</p>}
      <dl className="mt-2 space-y-1 text-sm">
        {tomo.aplicacao && <Linha termo="No trabalho" valor={tomo.aplicacao} />}
        {tomo.recursoTitulo && (
          <div>
            <dt className="inline font-medium">Recurso: </dt>
            <dd className="inline text-muted-foreground">
              {tomo.recursoUrl ? (
                <a
                  href={tomo.recursoUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-primary-deep underline underline-offset-2"
                >
                  {tomo.recursoTitulo}
                  <span className="sr-only"> (abre em nova aba)</span>
                </a>
              ) : (
                tomo.recursoTitulo
              )}
            </dd>
          </div>
        )}
        {tomo.entregavel && <Linha termo="Entregável" valor={tomo.entregavel} />}
      </dl>
    </>
  );
}

function Lista({ titulo, itens }: { titulo: string; itens: string[] }) {
  return (
    <>
      <h3 className="mt-6 font-display text-base tracking-wide">{titulo}</h3>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
        {itens.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </>
  );
}

function Linha({ termo, valor }: { termo: string; valor: string }) {
  return (
    <div>
      <dt className="inline font-medium">{termo}: </dt>
      <dd className="inline text-muted-foreground">{valor}</dd>
    </div>
  );
}

function Cabecalho({ rotulo, titulo, descricao }: { rotulo: string; titulo: string; descricao?: string }) {
  return (
    <SheetHeader className="text-left">
      <span className="text-xs font-semibold uppercase tracking-widest text-primary-deep">{rotulo}</span>
      <SheetTitle className="font-display text-2xl font-normal tracking-wide">{titulo}</SheetTitle>
      {/* Radix exige uma descrição; quando não há texto, fica só para leitor de tela. */}
      <SheetDescription className={descricao ? undefined : "sr-only"}>{descricao ?? rotulo}</SheetDescription>
    </SheetHeader>
  );
}

function Campos({ campos }: { campos: [string, string][] }) {
  return (
    <dl className="mt-6 space-y-2 text-sm">
      {campos.map(([termo, valor]) => (
        <div key={termo} className="flex items-baseline justify-between gap-4 border-b border-border pb-2">
          <dt className="text-muted-foreground">{termo}</dt>
          <dd className="text-right font-medium">{valor}</dd>
        </div>
      ))}
    </dl>
  );
}

function VerNaPagina({ to, label }: { to: PaginaTradicional | "/roadmap"; label: string }) {
  return (
    <Link
      to={to}
      className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-full border border-border bg-card px-4 text-sm font-medium transition hover:bg-secondary"
    >
      Ver na página {label}
      <ArrowRight className="h-4 w-4" aria-hidden="true" />
    </Link>
  );
}
