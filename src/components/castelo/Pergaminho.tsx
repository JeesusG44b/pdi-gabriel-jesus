import { useState } from "react";
import { Link, useRouter } from "@tanstack/react-router";
import { ArrowRight, Undo2 } from "lucide-react";
import { setGoalStatus } from "@/api/goals";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import type { GoalStatus } from "@/types";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { profile } from "@/data/profile";
import { formatarDataBR, parseLocalDate } from "@/lib/datas";
import {
  fraseDaCronica,
  metaPorId,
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
      // O alvo guarda a meta de quando o painel abriu; o status atual vem dos dados.
      return <Meta meta={metaPorId(data, alvo.meta.id) ?? alvo.meta} />;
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
          {trofeu.link && (
            <p className="mt-6">
              <a
                href={trofeu.link}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-primary-deep underline underline-offset-2"
              >
                Ver projeto
                <span className="sr-only"> (abre em nova aba)</span>
              </a>
            </p>
          )}
          <VerNaPagina to="/contribuicoes" label="Contribuições" />
        </>
      );
    }
    case "cronica":
      return (
        <>
          <Cabecalho
            rotulo="Crônica do castelo"
            titulo="O que mudou, e quando"
            descricao={
              data.cronica.length === 0
                ? "Nenhuma mudança registrada ainda. A crônica ganha uma linha cada vez que uma meta muda de status."
                : "Cada linha é uma meta que mudou de status. As mais recentes vêm primeiro."
            }
          />
          {data.cronica.length > 0 && (
            <ol className="mt-6 space-y-3 text-sm">
              {data.cronica.map((entrada) => (
                <li key={entrada.id} className="border-b border-border pb-3">
                  <time dateTime={entrada.data} className="font-mono text-xs text-muted-foreground tabular-nums">
                    {formatarDataBR(new Date(entrada.data))}
                  </time>
                  <p className="mt-1">{fraseDaCronica(entrada)}</p>
                </li>
              ))}
            </ol>
          )}
          <VerNaPagina to="/metas" label="Metas" />
        </>
      );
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
      <TrocarStatus meta={meta} />
      <VerNaPagina to="/metas" label="Metas" />
    </>
  );
}

const STATUS: GoalStatus[] = ["Planejado", "Em progresso", "Concluído"];

type Aviso = { tipo: "feito"; de: GoalStatus; para: GoalStatus } | { tipo: "desfeito"; para: GoalStatus } | { tipo: "erro"; para: GoalStatus };

// Troca de status pelo castelo, só para admin (SPEC 9.4, regra 14). A troca é reversível,
// então acontece na hora e oferece Desfazer, em vez de pedir confirmação. O aviso fica dentro
// do painel: um toast ficaria fora dele, inalcançável enquanto o painel prende o foco.
function TrocarStatus({ meta }: { meta: MetaCastelo }) {
  const admin = useIsAdmin();
  const router = useRouter();
  const [salvando, setSalvando] = useState<GoalStatus | null>(null);
  const [aviso, setAviso] = useState<Aviso | null>(null);
  if (!admin) return null;

  const mudar = async (para: GoalStatus, desfazendo = false) => {
    if (salvando || para === meta.status) return;
    const de = meta.status;
    setSalvando(para);
    try {
      await setGoalStatus({ data: { id: meta.id, status: para } });
      await router.invalidate(); // recarrega os dados: o painel e a sala mostram o status novo
      setAviso(desfazendo ? { tipo: "desfeito", para } : { tipo: "feito", de, para });
    } catch (erro) {
      console.error(erro);
      setAviso({ tipo: "erro", para });
    } finally {
      setSalvando(null);
    }
  };

  return (
    <div className="mt-6">
      <h3 id="trocar-status-titulo" className="font-display text-base tracking-wide">
        Mudar status
      </h3>
      <div role="group" aria-labelledby="trocar-status-titulo" className="mt-2 flex flex-wrap gap-2">
        {STATUS.map((status) => (
          <button
            key={status}
            type="button"
            onClick={() => mudar(status)}
            aria-pressed={status === meta.status}
            disabled={salvando !== null}
            className="inline-flex min-h-11 items-center rounded-full border border-border bg-card px-4 text-sm font-medium transition hover:bg-secondary disabled:opacity-60 aria-pressed:border-primary aria-pressed:bg-secondary aria-pressed:text-primary-deep"
          >
            {salvando === status ? "Salvando..." : status}
          </button>
        ))}
      </div>
      {/* Região viva: o leitor de tela anuncia o resultado sem tirar o foco de onde está. */}
      <div role="status" aria-live="polite" className="mt-3 min-h-11 text-sm">
        {aviso?.tipo === "feito" && (
          <p className="flex flex-wrap items-center gap-2">
            <span>
              Status mudou de {aviso.de} para {aviso.para}. A sala já mostra a mudança.
            </span>
            <button
              type="button"
              onClick={() => mudar(aviso.de, true)}
              disabled={salvando !== null}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-border px-3 font-medium transition hover:bg-secondary disabled:opacity-60"
            >
              <Undo2 className="h-4 w-4" aria-hidden="true" />
              Desfazer
            </button>
          </p>
        )}
        {aviso?.tipo === "desfeito" && <p>Desfeito: o status voltou para {aviso.para}.</p>}
        {aviso?.tipo === "erro" && (
          <p className="flex flex-wrap items-center gap-2">
            <span>O status não mudou para {aviso.para}: a gravação falhou. Nada foi alterado.</span>
            <button
              type="button"
              onClick={() => mudar(aviso.para)}
              disabled={salvando !== null}
              className="inline-flex min-h-11 items-center rounded-full border border-border px-3 font-medium transition hover:bg-secondary disabled:opacity-60"
            >
              Tentar de novo
            </button>
          </p>
        )}
      </div>
    </div>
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
