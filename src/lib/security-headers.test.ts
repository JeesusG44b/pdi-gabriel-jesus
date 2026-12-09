import { describe, expect, it } from "vitest";
import { gerarNonce, securityHeaders, withSecurityHeaders } from "./security-headers";

describe("cabeçalhos de segurança", () => {
  it("põe os cabeçalhos em uma resposta HTML", () => {
    const r = withSecurityHeaders(new Response("<p>oi</p>", { headers: { "content-type": "text/html" } }), "https://x.dev/");
    expect(r.headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(r.headers.get("X-Frame-Options")).toBe("DENY");
    expect(r.headers.get("Referrer-Policy")).toBe("strict-origin-when-cross-origin");
    expect(r.headers.get("Content-Security-Policy")).toContain("frame-ancestors 'none'");
    expect(r.headers.get("content-type")).toBe("text/html");
  });

  it("preserva corpo, status e cabeçalhos que já existiam", async () => {
    const original = new Response("corpo", { status: 404, headers: { "Cache-Control": "private, no-store", Vary: "Cookie" } });
    const r = withSecurityHeaders(original, "https://x.dev/nada");
    expect(r.status).toBe(404);
    expect(await r.text()).toBe("corpo");
    expect(r.headers.get("Cache-Control")).toBe("private, no-store");
    expect(r.headers.get("Vary")).toBe("Cookie");
  });

  it("só manda HSTS e upgrade-insecure-requests em HTTPS", () => {
    const https = securityHeaders(true);
    const http = securityHeaders(false);
    expect(https["Strict-Transport-Security"]).toContain("max-age=31536000");
    expect(https["Content-Security-Policy"]).toContain("upgrade-insecure-requests");
    expect(http["Strict-Transport-Security"]).toBeUndefined();
    expect(http["Content-Security-Policy"]).not.toContain("upgrade-insecure-requests");
  });

  it("com nonce, script inline só roda com o nonce da requisição", () => {
    const csp = securityHeaders(true, "abc123")["Content-Security-Policy"];
    const scriptSrc = csp.split("; ").find((d) => d.startsWith("script-src"));
    expect(scriptSrc).toBe("script-src 'self' 'nonce-abc123'");
    expect(scriptSrc).not.toContain("unsafe-inline");
    expect(withSecurityHeaders(new Response(""), "https://x.dev/", "zzz").headers.get("Content-Security-Policy")).toContain(
      "'nonce-zzz'",
    );
  });

  it("cada nonce gerado é diferente e tem 16 bytes em base64", () => {
    const a = gerarNonce();
    const b = gerarNonce();
    expect(a).not.toBe(b);
    expect(atob(a)).toHaveLength(16);
  });

  it("a política não libera script de outro domínio nem eval", () => {
    const csp = securityHeaders(true)["Content-Security-Policy"];
    const scriptSrc = csp.split("; ").find((d) => d.startsWith("script-src"));
    expect(scriptSrc).toBe("script-src 'self' 'unsafe-inline'");
    expect(csp).not.toContain("unsafe-eval");
    expect(csp).toContain("object-src 'none'");
  });

  it("não sobrescreve um CSP que a rota já definiu", () => {
    const r = withSecurityHeaders(new Response("", { headers: { "Content-Security-Policy": "default-src 'none'" } }), "https://x.dev/");
    expect(r.headers.get("Content-Security-Policy")).toBe("default-src 'none'");
  });
});
