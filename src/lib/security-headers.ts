// Cabeçalhos de segurança de toda resposta gerada pelo Worker (SPEC 10.1).
// Os arquivos estáticos não passam por aqui: os deles ficam em public/_headers.

// A política de conteúdo libera só o que o site usa:
// - scripts do próprio site e os inline que levam o nonce da requisição (dados de hidratação
//   do router e o script do tema). Sem nonce (desenvolvimento, onde o Vite injeta scripts
//   inline próprios), vale 'unsafe-inline'.
// - estilos do próprio site e inline: atributos style do React, do Phaser e do Radix não
//   aceitam nonce.
// - Google Fonts (folha de estilo e arquivos de fonte), usado pela tipografia (SPEC 6.2).
// - imagens do site, data:/blob: (canvas do castelo) e https: (imagem de evento cadastrada por URL).
// - blob: em media e worker, para o Phaser.
const CSP_BASE = [
  "default-src 'self'",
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

/** 16 bytes aleatórios em base64, um por requisição. */
export function gerarNonce(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return btoa(String.fromCharCode(...bytes));
}

export function securityHeaders(https: boolean, nonce?: string): Record<string, string> {
  const scriptSrc = nonce ? `script-src 'self' 'nonce-${nonce}'` : "script-src 'self' 'unsafe-inline'";
  const headers: Record<string, string> = {
    "Content-Security-Policy": [scriptSrc, ...CSP_BASE, ...(https ? ["upgrade-insecure-requests"] : [])].join("; "),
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
export function withSecurityHeaders(response: Response, requestUrl: string, nonce?: string): Response {
  // Troca de protocolo (WebSocket, usado pelo HMR em desenvolvimento) não pode ser reconstruída.
  if (response.status === 101) return response;
  const https = requestUrl.startsWith("https://");
  // Respostas vindas de fetch têm cabeçalhos imutáveis: copia antes de alterar.
  const saida = new Response(response.body, response);
  for (const [nome, valor] of Object.entries(securityHeaders(https, nonce))) {
    if (!saida.headers.has(nome)) saida.headers.set(nome, valor);
  }
  return saida;
}
