import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { createClientOnlyFn } from "@tanstack/react-start";
import { ArrowBigUp, ArrowRight, ChevronLeft, ChevronRight, Hand, Volume2, VolumeX } from "lucide-react";
import { createCasteloInput, type CasteloHandle, type CasteloInputKey } from "@/castelo/input";
import {
  abrePergaminho,
  alaRestaurada,
  destinoDoLocal,
  destinosDoCastelo,
  legendaDoAlvo,
  paginaDoLocal,
  type Alvo,
  type CasteloData,
  type LocalCastelo,
} from "@/castelo/model";
import { SomCastelo } from "@/castelo/som";
import { Pergaminho } from "./Pergaminho";

// O Phaser só entra por este import dinâmico. createClientOnlyFn tira o import do bundle
// do servidor, então o Worker não carrega a engine (SPEC 9.4, regra 2).
const loadCastelo = createClientOnlyFn(() => import("@/castelo/createGame"));

type Estado = "carregando" | "pronto" | "erro";

// A tela de entrada aparece na primeira visita. A escolha fica só neste navegador.
const CHAVE_INTRO = "castelo:intro-vista";

function introJaVista(): boolean {
  try {
    return window.localStorage.getItem(CHAVE_INTRO) === "1";
  } catch {
    return false; // armazenamento bloqueado: mostra a entrada de novo, sem quebrar
  }
}

function marcarIntroVista() {
  try {
    window.localStorage.setItem(CHAVE_INTRO, "1");
  } catch {
    /* sem armazenamento, a entrada volta na próxima visita */
  }
}

const KBD = "rounded border border-white/25 bg-white/10 px-1.5 py-0.5 font-mono text-xs";

function legendaDoLocal(local: LocalCastelo, data: CasteloData): string {
  if (local.sala === "salao") {
    return "Salão central. As portas levam às alas, à torre, à capela e aos troféus; ao fundo, a galeria geral.";
  }
  if (local.sala === "ala") {
    const ala = data.alas.find((a) => a.trilhaId === local.trilhaId);
    if (!ala) return `Ala ${local.nome}.`;
    if (ala.metas.length === 0) return `Ala ${ala.nome}: nenhuma meta cadastrada.`;
    if (alaRestaurada(ala)) return `Ala ${ala.nome}: sala restaurada, as ${ala.metas.length} metas concluídas.`;
    return `Ala ${ala.nome}: ${ala.metasConcluidas} de ${ala.metas.length} metas concluídas.`;
  }
  if (local.sala === "torre") {
    const atual = data.torre.etapas.find((e) => e.atual);
    return atual ? `Torre da carreira. Etapa atual: ${atual.titulo}.` : "Torre da carreira.";
  }
  if (local.sala === "capela") {
    const praticadas = data.capela.filter((s) => s.estado === "inteiro").length;
    return `Capela das soft skills: ${praticadas} de ${data.capela.length} já praticadas.`;
  }
  const concluidas = data.trofeus.filter((t) => t.estado === "restaurado").length;
  return `Sala de troféus: ${concluidas} de ${data.trofeus.length} contribuições concluídas.`;
}

export function CasteloGame({ data }: { data: CasteloData }) {
  const holder = useRef<HTMLDivElement>(null);
  const input = useRef(createCasteloInput());
  const handle = useRef<CasteloHandle | null>(null);
  const dataRef = useRef(data);
  const abertoRef = useRef(false);
  const som = useRef<SomCastelo | null>(null);
  if (!som.current) som.current = new SomCastelo();
  const [somLigado, setSomLigado] = useState(false);
  const [estado, setEstado] = useState<Estado>("carregando");
  const [foco, setFoco] = useState<Alvo | null>(null);
  const [aberto, setAberto] = useState<Alvo | null>(null);
  const [local, setLocal] = useState<LocalCastelo>({ sala: "salao" });
  // null até o jogo carregar; depois, true na primeira visita.
  const [intro, setIntro] = useState<boolean | null>(null);
  const botaoEntrar = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let cancelado = false;
    loadCastelo()
      .then(({ createGame }) => {
        if (cancelado || !holder.current) return;
        handle.current = createGame(holder.current, {
          input: input.current,
          reducedMotion: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
          data: dataRef.current,
          som: som.current!,
          onFoco: setFoco,
          onAbrir: (alvo) => {
            som.current?.pergaminho();
            setAberto(alvo);
          },
          onLocal: setLocal,
        });
        setEstado("pronto");
        setIntro(!introJaVista());
      })
      .catch((erro) => {
        console.error(erro);
        if (!cancelado) setEstado("erro");
      });
    return () => {
      cancelado = true;
      handle.current?.destruir();
      handle.current = null;
      som.current?.desligar();
    };
  }, []);

  // O jogo só fica com o teclado quando o foco está nele ou em lugar nenhum. Com o foco em
  // um link, botão ou no pergaminho, Enter, espaço e setas voltam a valer para a página.
  const sincronizarTeclado = useCallback(() => {
    const el = document.activeElement;
    const focoNoJogo = !el || el === document.body || !!holder.current?.contains(el);
    handle.current?.teclado(focoNoJogo && !abertoRef.current);
  }, []);

  useEffect(() => {
    const depois = () => window.setTimeout(sincronizarTeclado, 0);
    document.addEventListener("focusin", sincronizarTeclado);
    document.addEventListener("focusout", depois);
    // Na fase de captura, antes do Phaser ver a tecla: garante o estado certo mesmo que
    // o navegador não tenha disparado os eventos de foco (aba em segundo plano, por exemplo).
    window.addEventListener("keydown", sincronizarTeclado, true);
    return () => {
      document.removeEventListener("focusin", sincronizarTeclado);
      document.removeEventListener("focusout", depois);
      window.removeEventListener("keydown", sincronizarTeclado, true);
    };
  }, [sincronizarTeclado]);

  // Dados novos do servidor (uma meta mudou de status): a sala atual é redesenhada no lugar.
  useEffect(() => {
    if (dataRef.current === data) return;
    dataRef.current = data;
    handle.current?.atualizar(data);
  }, [data]);

  // Pergaminho ou tela de entrada abertos: o jogo para e solta o teclado; os botões de toque são zerados.
  useEffect(() => {
    const bloqueado = aberto !== null || intro === true;
    abertoRef.current = bloqueado;
    if (bloqueado) Object.assign(input.current, createCasteloInput());
    handle.current?.pausar(bloqueado);
    sincronizarTeclado();
  }, [aberto, intro, sincronizarTeclado, estado]);

  // A entrada recebe o foco ao aparecer, para Enter já valer.
  useEffect(() => {
    if (intro) botaoEntrar.current?.focus();
  }, [intro]);

  const entrar = (comSom: boolean) => {
    if (comSom) setSomLigado(som.current?.ligar() ?? false);
    marcarIntroVista();
    setIntro(false);
    holder.current?.focus();
  };

  // Atalho do mapa: leva o personagem ao salão, em frente ao destino, e devolve o teclado ao jogo.
  const irPara = (destino: string) => {
    handle.current?.irPara(destino);
    holder.current?.focus();
  };

  const fechar = useCallback(() => setAberto(null), []);

  // O som só existe depois deste clique (SPEC 9.2: desligado por padrão).
  const alternarSom = () => {
    if (som.current?.ligado) {
      som.current.desligar();
      setSomLigado(false);
    } else {
      setSomLigado(som.current?.ligar() ?? false);
    }
  };

  const botao = (tecla: CasteloInputKey, rotulo: string, icone: React.ReactNode) => {
    const soltar = () => {
      input.current[tecla] = false;
    };
    return (
      <button
        type="button"
        onPointerDown={(e) => {
          input.current[tecla] = true;
          // A captura mantém o botão pressionado se o dedo escorregar para fora.
          // Pode falhar se o ponteiro já não estiver ativo; o toque vale do mesmo jeito.
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {
            /* sem captura */
          }
        }}
        onPointerUp={soltar}
        onPointerCancel={soltar}
        onLostPointerCapture={soltar}
        onContextMenu={(e) => e.preventDefault()}
        className="h-16 w-[4.5rem] touch-none select-none rounded-2xl border border-border bg-card text-foreground shadow-soft flex flex-col items-center justify-center gap-0.5 active:bg-secondary"
      >
        {icone}
        <span className="text-sm font-medium">{rotulo}</span>
      </button>
    );
  };

  const pagina = paginaDoLocal(local);
  const destinos = destinosDoCastelo(data);
  const aqui = destinoDoLocal(local);
  const acao = foco ? (abrePergaminho(foco) ? "ler" : "entrar") : null;

  return (
    <div>
      {/* A caixa do jogo nunca muda de tamanho. A tela de entrada é uma camada por cima dela que,
          no celular, pode passar da altura da caixa e cobrir a legenda, sem empurrar nada. */}
      <div className="relative">
        <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-border bg-[#272638]">
          <div
            ref={holder}
            role="application"
            tabIndex={0}
            aria-label="Castelo. Use as setas para andar, espaço para pular e E para interagir."
            className="absolute inset-0 rounded-2xl focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
          />
          {estado !== "pronto" && (
            <p
              role="status"
              className="absolute inset-0 flex items-center justify-center px-6 text-center text-sm text-slate-200"
            >
              {estado === "carregando"
                ? "Abrindo os portões do castelo..."
                : "Não foi possível carregar o castelo neste navegador. O conteúdo completo está nas páginas do menu."}
            </p>
          )}
        </div>
        {intro && (
          <div
            role="group"
            aria-labelledby="castelo-intro-titulo"
            className="absolute inset-x-0 top-0 z-10 flex min-h-full items-center justify-center rounded-2xl border border-border bg-[#14131f] p-4"
          >
            <div className="max-w-md text-center">
              <h2 id="castelo-intro-titulo" className="font-display text-2xl tracking-wide text-white">
                Explore o PDI como um castelo
              </h2>
              <p className="mt-2 text-sm text-slate-200">
                Cada porta leva a uma parte do plano. O que eu concluo restaura as salas.
              </p>
              <p className="mt-3 text-sm text-slate-200 pointer-coarse:hidden">
                <kbd className={KBD}>←</kbd> <kbd className={KBD}>→</kbd> andar, <kbd className={KBD}>Espaço</kbd> pular,{" "}
                <kbd className={KBD}>E</kbd> interagir.
              </p>
              <p className="mt-3 hidden text-sm text-slate-200 pointer-coarse:block">
                Use os botões abaixo do jogo para andar, pular e interagir.
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                <button
                  ref={botaoEntrar}
                  type="button"
                  onClick={() => entrar(false)}
                  className="inline-flex min-h-11 items-center rounded-full gradient-primary px-5 text-sm font-medium text-white shadow-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  Entrar no castelo
                </button>
                <button
                  type="button"
                  onClick={() => entrar(true)}
                  className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/30 px-5 text-sm font-medium text-white transition hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  <Volume2 className="h-4 w-4" aria-hidden="true" />
                  Entrar com som
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Legenda: diz por escrito onde o personagem está e o que há à frente. Altura fixa, sem pulo de layout. */}
      {/* Com a entrada aberta, a linha fica invisível (mantendo o espaço) para não aparecer cortada sob a camada. */}
      <div
        className={`mt-3 flex min-h-11 flex-wrap items-center justify-between gap-x-4 gap-y-2 ${intro ? "invisible" : ""}`}
      >
        <p aria-live="polite" className="text-sm text-muted-foreground">
          {foco ? (
            <>
              <span className="font-medium text-foreground">{legendaDoAlvo(foco)}.</span>{" "}
              <span className="pointer-coarse:hidden">
                Aperte <kbd className="rounded border border-border bg-card px-1.5 py-0.5 font-mono text-xs">E</kbd> para{" "}
                {acao}.
              </span>
            </>
          ) : (
            legendaDoLocal(local, data)
          )}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={alternarSom}
            className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border bg-card px-4 text-sm font-medium transition hover:bg-secondary"
          >
            {somLigado ? (
              <Volume2 className="h-4 w-4" aria-hidden="true" />
            ) : (
              <VolumeX className="h-4 w-4" aria-hidden="true" />
            )}
            {somLigado ? "Desligar som" : "Ligar som"}
          </button>
          <Link
            to={pagina.to}
            className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border bg-card px-4 text-sm font-medium transition hover:bg-secondary"
          >
            Ver como página: {pagina.label}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>

      {/* Mapa: atalhos para cada porta do salão, que tem várias telas de largura. */}
      {estado === "pronto" && (
        <nav aria-label="Mapa do castelo" className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-sm text-muted-foreground">Ir até:</span>
          {destinos.map((destino) => (
            <button
              key={destino.id}
              type="button"
              onClick={() => irPara(destino.id)}
              aria-current={destino.id === aqui ? "location" : undefined}
              className="inline-flex min-h-11 items-center rounded-full border border-border bg-card px-4 text-sm font-medium transition hover:bg-secondary aria-[current]:border-primary aria-[current]:text-primary-deep"
            >
              {destino.rotulo}
            </button>
          ))}
        </nav>
      )}

      {/* Controles de toque: só em telas de toque (SPEC 9.2). */}
      <div className="mt-3 hidden items-center justify-between pointer-coarse:flex">
        <div className="flex gap-2">
          {botao("left", "Esquerda", <ChevronLeft className="h-6 w-6" aria-hidden="true" />)}
          {botao("right", "Direita", <ChevronRight className="h-6 w-6" aria-hidden="true" />)}
        </div>
        <div className="flex gap-2">
          {botao("interact", "Interagir", <Hand className="h-6 w-6" aria-hidden="true" />)}
          {botao("jump", "Pular", <ArrowBigUp className="h-6 w-6" aria-hidden="true" />)}
        </div>
      </div>

      <Pergaminho alvo={aberto} data={data} onFechar={fechar} devolverFoco={holder} />
    </div>
  );
}
