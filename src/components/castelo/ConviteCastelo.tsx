import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";

// Convite para o Modo Castelo na home (SPEC 9.4, regra 13). Sem ele, só quem lê o menu
// descobre que o castelo existe. É um link comum: não carrega o jogo nem o Phaser na home.
export function ConviteCastelo() {
  return (
    <section aria-labelledby="convite-castelo-titulo" className="py-6">
      <div className="flex flex-col overflow-hidden rounded-3xl border border-border bg-card md:flex-row">
        {/* A arte foi feita para fundo escuro, então a moldura mantém a cor da parede nos dois temas. */}
        <div className="flex h-40 shrink-0 items-end justify-center bg-[#272638] md:h-auto md:w-56">
          <img
            src="/castelo/arte/janela-restaurado.png"
            alt=""
            width={151}
            height={174}
            loading="lazy"
            className="h-36 w-auto [image-rendering:pixelated] md:h-44"
          />
        </div>
        <div className="flex flex-1 flex-col items-start justify-center gap-3 p-6 md:p-8">
          <span className="text-xs font-semibold uppercase tracking-widest text-primary-deep">Modo castelo</span>
          <h2 id="convite-castelo-titulo" className="text-2xl font-bold text-foreground md:text-3xl">
            Explore este PDI como um castelo
          </h2>
          <p className="max-w-xl text-muted-foreground">
            As mesmas trilhas, metas e contribuições, em um castelo que se restaura a cada coisa que eu concluo. Dá
            para andar pelas salas no teclado ou no celular.
          </p>
          <Link
            to="/castelo"
            className="mt-1 inline-flex min-h-11 items-center gap-2 rounded-full gradient-primary px-5 font-medium text-white shadow-soft transition-opacity duration-150 hover:opacity-90"
          >
            Entrar no castelo
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link
            to="/projetos/castelo"
            className="inline-flex min-h-11 items-center text-sm font-medium text-primary-deep underline underline-offset-2"
          >
            Ler como ele foi feito
          </Link>
        </div>
      </div>
    </section>
  );
}
