import { createFileRoute, Link } from "@tanstack/react-router";
import { SectionTitle } from "@/components/ui-custom/SectionTitle";
import { CasteloGame } from "@/components/castelo/CasteloGame";
import { buildCastelo } from "@/castelo/model";
import { siteUrl } from "@/data/profile";
import { listCareer } from "@/api/career";
import { listCiclos } from "@/api/ciclos";
import { listContributions } from "@/api/contributions";
import { listCronica } from "@/api/cronica";
import { listDisciplinas } from "@/api/disciplinas";
import { listEvents } from "@/api/events";
import { listGoals } from "@/api/goals";
import { listRoadmap } from "@/api/roadmap";
import { listSoftSkills } from "@/api/softSkills";
import { listTrilhas } from "@/api/trilhas";

// O castelo lê as mesmas server functions das páginas tradicionais (SPEC 9.2 e 9.4, regra 1):
// o filtro de visibilidade do servidor vale aqui sem código próprio.
export const Route = createFileRoute("/castelo")({
  loader: async () => {
    const [trilhas, metas, roadmap, disciplinas, ciclos, carreira, softSkills, contribuicoes, eventos, cronica] =
      await Promise.all([
        listTrilhas(),
        listGoals(),
        listRoadmap(),
        listDisciplinas(),
        listCiclos(),
        listCareer(),
        listSoftSkills(),
        listContributions(),
        listEvents(),
        listCronica(),
      ]);
    return buildCastelo({
      trilhas,
      metas,
      roadmap,
      disciplinas,
      ciclos,
      carreira,
      softSkills,
      contribuicoes,
      eventos,
      cronica,
    });
  },
  head: () => ({
    meta: [
      { title: "Castelo · PDI Gabriel Jesus" },
      {
        name: "description",
        content:
          "O mesmo PDI em forma de castelo para explorar: ande, pule e interaja. Todo o conteúdo também está nas páginas do site.",
      },
      { property: "og:title", content: "Castelo · PDI Gabriel Jesus" },
      {
        property: "og:description",
        content: "Explore o PDI como um castelo: cada meta concluída restaura uma peça.",
      },
      { property: "og:image", content: `${siteUrl}/images/og-castelo.png` },
      { property: "og:image:alt", content: "O avatar em pixel art diante do vitral restaurado do castelo" },
    ],
  }),
  component: Page,
});

const controles = [
  { tecla: "Setas ou A e D", acao: "Andar" },
  { tecla: "Espaço", acao: "Pular" },
  { tecla: "E ou Enter", acao: "Interagir" },
  { tecla: "Esc", acao: "Fechar o painel" },
];

const paginas = [
  { to: "/", label: "Sobre" },
  { to: "/objetivo-carreira", label: "Objetivo" },
  { to: "/metas", label: "Metas" },
  { to: "/roadmap", label: "Roadmap" },
  { to: "/contribuicoes", label: "Contribuições" },
  { to: "/soft-skills", label: "Soft Skills" },
] as const;

// Tudo fora de <CasteloGame> é HTML renderizado no servidor (SPEC 9.4, regra 3):
// sem JavaScript, a página continua explicando o que é e levando ao conteúdo.
function Page() {
  const data = Route.useLoaderData();
  return (
    <section className="py-10">
      <SectionTitle
        eyebrow="Modo castelo"
        title="Castelo"
        description="O mesmo PDI, em forma de castelo. O salão central leva a uma ala por trilha, à torre da carreira, à capela das soft skills e à sala de troféus. O que você conclui restaura as salas."
      />

      <CasteloGame data={data} />
      <noscript>
        <p className="mt-3 text-sm text-muted-foreground">
          O castelo precisa de JavaScript. Todo o conteúdo está nas páginas listadas abaixo.
        </p>
      </noscript>

      <div className="mt-8 grid gap-8 md:grid-cols-2">
        <div>
          <h2 className="font-display text-lg tracking-wide">Controles</h2>
          <dl className="mt-3 space-y-2 text-sm">
            {controles.map((c) => (
              <div key={c.acao} className="flex items-baseline justify-between gap-4 border-b border-border pb-2">
                <dt className="font-mono text-muted-foreground">{c.tecla}</dt>
                <dd className="font-medium">{c.acao}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-sm text-muted-foreground">
            No celular, use os botões que aparecem abaixo do jogo.
          </p>
        </div>

        <div>
          <h2 className="font-display text-lg tracking-wide">Ver como página</h2>
          <p className="mt-3 text-sm text-muted-foreground">
            Prefere ler sem jogar? Está tudo aqui:
          </p>
          <ul className="mt-3 flex flex-wrap gap-2">
            {paginas.map((p) => (
              <li key={p.to}>
                <Link
                  to={p.to}
                  className="inline-flex min-h-11 items-center rounded-full border border-border bg-card px-4 text-sm font-medium hover:bg-secondary transition"
                >
                  {p.label}
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm">
            <Link
              to="/projetos/castelo"
              className="inline-flex min-h-11 items-center font-medium text-primary-deep underline underline-offset-2"
            >
              Ler como o castelo foi feito
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}
