import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import appCss from "../styles.css?url";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Toaster } from "@/components/ui/sonner";
import { getAdminStatusFn } from "@/api/auth";
import { profile, siteUrl } from "@/data/profile";
import { getUltimaAtualizacao } from "@/api/atualizacao";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold bg-clip-text text-transparent gradient-primary">404</h1>
        <h2 className="mt-4 text-xl font-semibold">Página não encontrada</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          O link que você seguiu não existe ou foi movido.
        </p>
        <Link
          to="/"
          className="mt-6 inline-flex items-center justify-center rounded-full gradient-primary px-5 py-2.5 text-sm font-medium text-white shadow-soft"
        >
          Voltar ao início
        </Link>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold">Algo deu errado</h1>
        <p className="mt-2 text-sm text-muted-foreground">Tente novamente em alguns instantes.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="rounded-full gradient-primary px-5 py-2.5 text-sm font-medium text-white shadow-soft"
          >
            Tentar novamente
          </button>
          <a
            href="/"
            className="rounded-full border border-border bg-card px-5 py-2.5 text-sm font-medium"
          >
            Início
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  beforeLoad: async () => {
    const { isAdmin } = await getAdminStatusFn();
    return { isAdmin };
  },
  loader: async () => ({ ultimaAtualizacao: await getUltimaAtualizacao() }),
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "PDI Gabriel Jesus" },
      {
        name: "description",
        content: `Plano de Desenvolvimento Individual de ${profile.name}, Solutions Engineer: trilhas de estudo, disciplinas da graduação, metas por ciclo e contribuições.`,
      },
      // Prévia ao compartilhar o link (LinkedIn, WhatsApp, Slack). A imagem sai de scripts/gerar-og.py.
      { property: "og:type", content: "website" },
      { property: "og:site_name", content: `PDI ${profile.name}` },
      { property: "og:locale", content: "pt_BR" },
      { property: "og:title", content: `PDI ${profile.name}, ${profile.title}` },
      {
        property: "og:description",
        content: "Trilhas de estudo, metas por ciclo, contribuições e um castelo que se restaura a cada meta concluída.",
      },
      { property: "og:image", content: `${siteUrl}/images/og.png` },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { property: "og:image:alt", content: `PDI ${profile.name}, ${profile.title}, com um vitral em pixel art` },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Fjalla+One&family=IBM+Plex+Mono:wght@500&family=IBM+Plex+Sans:wght@400;500;600&display=swap",
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: React.ReactNode }) {
  // O script do tema é inline: leva o nonce da requisição para passar pela política de conteúdo.
  const nonce = useRouter().options.ssr?.nonce;
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <head>
        {/* Aplica o tema antes da primeira pintura (evita flash de tema errado no SSR) */}
        <script
          nonce={nonce}
          suppressHydrationWarning
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('theme');if(t==='dark'||(!t&&matchMedia('(prefers-color-scheme: dark)').matches)){document.documentElement.classList.add('dark');}}catch(e){}})();`,
          }}
        />
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  return (
    <QueryClientProvider client={queryClient}>
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <main className="flex-1 max-w-6xl w-full mx-auto px-4 md:px-6">
          <Outlet />
        </main>
        <Footer />
      </div>
      {/* Avisos de toast.success e toast.error de todo o site. Sem isto, nenhum aparece. */}
      <Toaster />
    </QueryClientProvider>
  );
}
