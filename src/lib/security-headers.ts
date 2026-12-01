// Cabeçalhos de segurança de toda resposta gerada pelo Worker (SPEC 10.1).
// Os arquivos estáticos não passam por aqui: os deles ficam em public/_headers.

// A política de conteúdo libera só o que o site usa:
// - scripts e estilos do próprio site. 'unsafe-inline' fica porque o TanStack Start injeta
//   scripts inline (dados de hidratação, tema) e não confirmei na documentação um jeito de
//   passar nonce para eles. Mesmo assim, script de outro domínio não roda.
// - Google Fonts (folha de estilo e arquivos de fonte), usado pela tipografia (SPEC 6.2).
// - imagens do site, data:/blob: (canvas do castelo) e https: (imagem de evento cadastrada por URL).
// - blob: em media e worker, para o Phaser.
const CSP_BASE = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  "img-src 'self' data: blob: https:",
  "connect-src 'self'",
  "media-src 'self' blob:",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
];

export function securityHeaders(https: boolean): Record<string, string> {
  const headers: Record<string, string> = {
    "Content-Security-Policy": [...CSP_BASE, ...(https ? ["upgrade-insecure-requests"] : [])].join("; "),
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
    "Cross-Origin-Opener-Policy": "same-origin",
  };
  // HSTS só faz sentido em HTTPS; em http://localhost o navegador ignora, e não deve ser enviado.
  if (https) headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains";
  return headers;
}

/** Devolve a mesma resposta com os cabeçalhos de segurança. Não sobrescreve um CSP já definido. */
export function withSecurityHeaders(response: Response, requestUrl: string): Response {
  // Troca de protocolo (WebSocket, usado pelo HMR em desenvolvimento) não pode ser reconstruída.
  if (response.status === 101) return response;
  const https = requestUrl.startsWith("https://");
  // Respostas vindas de fetch têm cabeçalhos imutáveis: copia antes de alterar.
  const saida = new Response(response.body, response);
  for (const [nome, valor] of Object.entries(securityHeaders(https))) {
    if (!saida.headers.has(nome)) saida.headers.set(nome, valor);
  }
  return saida;
}
