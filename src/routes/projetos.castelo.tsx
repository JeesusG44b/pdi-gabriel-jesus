import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, ExternalLink } from "lucide-react";
import { profile, siteUrl } from "@/data/profile";

const REPO = "https://github.com/JeesusG44b/pdi-gabriel-jesus";

export const Route = createFileRoute("/projetos/castelo")({
  head: () => ({
    meta: [
      { title: "Como o castelo foi feito · PDI Gabriel Jesus" },
      {
        name: "description",
        content:
          "Estudo de caso do Modo Castelo: um PDI navegável como jogo de plataforma, com as decisões de dados, mapas, arte, acessibilidade e segurança.",
      },
      { property: "og:title", content: "Como o castelo foi feito" },
      {
        property: "og:description",
        content: "As decisões por trás de um PDI que vira castelo: dados, mapas, arte, acessibilidade e segurança.",
      },
      { property: "og:image", content: `${siteUrl}/images/og-castelo.png` },
      { property: "og:image:alt", content: "O avatar em pixel art diante do vitral restaurado do castelo" },
    ],
  }),
  component: Page,
});

const stack = ["React", "TypeScript", "TanStack Start", "Phaser 4", "Cloudflare Workers", "D1", "Vitest"];

const numeros = [
  { valor: "1", rotulo: "fonte de dados para as páginas e para o jogo" },
  { valor: "5", rotulo: "mapas: salão, ala, torre, capela e sala de troféus" },
  { valor: "100+", rotulo: "testes automatizados" },
  { valor: "0", rotulo: "arquivos de áudio: o som é sintetizado no navegador" },
];

const decisoes = [
  {
    titulo: "O jogo lê os mesmos dados das páginas",
    texto:
      "O castelo não tem conteúdo próprio. Ele chama as mesmas funções de servidor que alimentam Metas, Roadmap e Contribuições, e um modelo puro transforma isso em salas, peças e estandartes. O que é privado no site continua privado no jogo, sem regra duplicada.",
  },
  {
    titulo: "Mapas gerados por script, no formato do Tiled",
    texto:
      "Cada sala é um JSON que abre no editor Tiled, mas nasce de um script. O mapa marca pontos nomeados (porta, meta, estandarte) e os dados do PDI preenchem esses pontos. Uma única sala de ala serve a todas as trilhas.",
  },
  {
    titulo: "Arte livre, mais pixels desenhados em código",
    texto:
      "O cenário vem de um pack com licença CC0. O que o pack não tinha (estandartes, estante, andaimes, bandeirolas) é desenhado pixel a pixel em código. O personagem do pack foi redesenhado por script para virar o meu avatar.",
  },
  {
    titulo: "O jogo é opcional; o conteúdo, não",
    texto:
      "Tudo o que está no castelo também está nas páginas. Quem não joga usa a lista \"Ir até\", que leva a cada sala sem andar. A legenda é lida por leitor de tela, o celular ganha botões de toque, o som começa desligado e as transições respeitam a preferência por menos movimento.",
  },
  {
    titulo: "O motor só carrega em /castelo",
    texto:
      "O Phaser entra por importação dinâmica, só no navegador e só nessa rota. A home e as outras páginas não pagam o peso do jogo, e a página do castelo já chega com texto e links renderizados no servidor.",
  },
  {
    titulo: "Editar pelo jogo, com volta",
    texto:
      "Logado como admin, eu mudo o status de uma meta dentro do castelo e a peça se restaura na hora. A ação é reversível, então não pede confirmação: executa e oferece Desfazer. Toda mutação é conferida no servidor, e cada mudança entra na crônica do salão.",
  },
];

function Page() {
  return (
    <article className="py-10">
      <header className="max-w-3xl">
        <span className="text-xs font-semibold uppercase tracking-widest text-primary-deep">Estudo de caso</span>
        <h1 className="mt-3 text-4xl leading-tight md:text-5xl">Como o castelo foi feito</h1>
        <p className="mt-4 text-lg text-foreground/80">
          Um plano de desenvolvimento costuma ser uma planilha que ninguém abre. Transformei o meu em um castelo em
          ruínas: cada meta concluída restaura uma peça, e qualquer pessoa pode andar pelas salas.
        </p>
        <ul className="mt-5 flex flex-wrap gap-1.5" aria-label="Tecnologias">
          {stack.map((t) => (
            <li key={t} className="rounded-md bg-secondary px-2 py-1 text-xs text-secondary-foreground">
              {t}
            </li>
          ))}
        </ul>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            to="/castelo"
            className="inline-flex min-h-11 items-center gap-2 rounded-full gradient-primary px-5 font-medium text-white shadow-soft transition-opacity duration-150 hover:opacity-90"
          >
            Entrar no castelo
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <a
            href={REPO}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border bg-card px-5 font-medium transition hover:bg-secondary"
          >
            Ver o código
            <ExternalLink className="h-4 w-4" aria-hidden="true" />
            <span className="sr-only"> (abre em nova aba)</span>
          </a>
        </div>
      </header>

      {/* A arte foi feita para fundo escuro: a moldura mantém a cor da parede nos dois temas. */}
      <figure className="mt-10 overflow-hidden rounded-3xl border border-border bg-card">
        <div className="grid grid-cols-2 bg-[#272638]">
          {[
            { src: "/castelo/arte/janela.png", rotulo: "Em ruína" },
            { src: "/castelo/arte/janela-restaurado.png", rotulo: "Restaurado" },
          ].map((p) => (
            <div key={p.rotulo} className="flex flex-col items-center gap-3 px-4 pt-8">
              <span className="rounded-full bg-black/40 px-3 py-1 text-xs font-medium text-white">{p.rotulo}</span>
              <img
                src={p.src}
                alt=""
                width={151}
                height={174}
                loading="lazy"
                className="h-44 w-auto [image-rendering:pixelated] md:h-64"
              />
            </div>
          ))}
        </div>
        <figcaption className="p-4 text-sm text-muted-foreground">
          O vitral do salão antes e depois. As cores do site só aparecem no que já foi restaurado.
        </figcaption>
      </figure>

      <div className="mt-12 grid gap-10 md:grid-cols-2">
        <section aria-labelledby="caso-desafio">
          <h2 id="caso-desafio" className="text-2xl font-bold">
            O desafio
          </h2>
          <p className="mt-3 text-foreground/80">
            Mostrar progresso de um jeito que dê vontade de olhar, sem criar um segundo lugar para manter. O castelo
            precisava refletir o PDI real sozinho, funcionar no celular e não esconder nada de quem só quer ler.
          </p>
        </section>
        <section aria-labelledby="caso-papel">
          <h2 id="caso-papel" className="text-2xl font-bold">
            Meu papel
          </h2>
          <p className="mt-3 text-foreground/80">
            Defini o conceito, o mapeamento entre o PDI e as salas e cada decisão de produto e de arquitetura. A
            implementação foi feita em par com o Claude Code: eu especifiquei, revisei e aprovei cada pull request, e
            as regras ficaram registradas em uma spec no repositório.
          </p>
        </section>
      </div>

      <section aria-labelledby="caso-decisoes" className="mt-12">
        <h2 id="caso-decisoes" className="text-2xl font-bold">
          Decisões que moldaram o projeto
        </h2>
        <ol className="mt-6 grid gap-4 md:grid-cols-2">
          {decisoes.map((d, i) => (
            <li key={d.titulo} className="rounded-3xl border border-border bg-card p-6">
              <span className="font-mono text-sm text-primary-deep">{String(i + 1).padStart(2, "0")}</span>
              <h3 className="mt-2 text-lg font-semibold leading-snug">{d.titulo}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{d.texto}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="caso-numeros" className="mt-12">
        <h2 id="caso-numeros" className="text-2xl font-bold">
          Em números
        </h2>
        <dl className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-4">
          {numeros.map((n) => (
            <div key={n.rotulo} className="flex flex-col-reverse rounded-3xl border border-border bg-card p-5">
              <dt className="mt-1 text-sm text-muted-foreground">{n.rotulo}</dt>
              <dd className="font-display text-4xl text-foreground">{n.valor}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="caso-seguranca" className="mt-12 max-w-3xl">
        <h2 id="caso-seguranca" className="text-2xl font-bold">
          Segurança, porque o site é público
        </h2>
        <p className="mt-3 text-foreground/80">
          O repositório é aberto e o site tem uma área de admin, então tratei como produto. Script inline só roda com
          o nonce da requisição, o login trava depois de cinco tentativas erradas e nenhum dado privado chega ao
          HTML de quem não está logado.
        </p>
      </section>

      <section aria-labelledby="caso-links" className="mt-12 rounded-3xl border border-border bg-card p-6 md:p-10">
        <h2 id="caso-links" className="text-2xl font-bold">
          Veja funcionando
        </h2>
        <p className="mt-3 max-w-xl text-muted-foreground">
          O castelo está no ar e o código é aberto. A arte de terceiros está creditada, com autor e licença.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            to="/castelo"
            className="inline-flex min-h-11 items-center gap-2 rounded-full gradient-primary px-5 font-medium text-white shadow-soft transition-opacity duration-150 hover:opacity-90"
          >
            Entrar no castelo
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <a
            href={profile.linkedin}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border bg-card px-5 font-medium transition hover:bg-secondary"
          >
            Falar comigo no LinkedIn
            <span className="sr-only"> (abre em nova aba)</span>
          </a>
          <a
            href="/castelo/CREDITOS.md"
            className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border bg-card px-5 font-medium transition hover:bg-secondary"
          >
            Ver créditos de arte
          </a>
        </div>
      </section>
    </article>
  );
}
