import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { createIsomorphicFn, getGlobalStartContext } from "@tanstack/react-start";
import { routeTree } from "./routeTree.gen";

// Nonce da política de conteúdo (SPEC 10.1). No servidor ele vem do contexto da requisição,
// posto em src/server.ts; no navegador, da meta tag que o próprio router escreve no HTML.
// Com ele em `ssr.nonce`, o router marca os scripts inline que gera (dados de hidratação).
const nonceDaRequisicao = createIsomorphicFn()
  .server((): string | undefined => {
    try {
      return (getGlobalStartContext() as { nonce?: string } | undefined)?.nonce;
    } catch {
      return undefined; // router criado fora de uma requisição com contexto
    }
  })
  .client((): string | undefined => {
    return document.querySelector<HTMLMetaElement>('meta[property="csp-nonce"]')?.content || undefined;
  });

export const getRouter = () => {
  const queryClient = new QueryClient();

  const router = createRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: true,
    defaultPreloadStaleTime: 0,
    ssr: { nonce: nonceDaRequisicao() },
  });

  return router;
};
