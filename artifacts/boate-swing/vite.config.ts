import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "path";
import runtimeErrorOverlay from "@replit/vite-plugin-runtime-error-modal";

const rawPort = process.env.PORT;

if (!rawPort) {
  throw new Error(
    "PORT environment variable is required but was not provided.",
  );
}

const port = Number(rawPort);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

const basePath = process.env.BASE_PATH;

if (!basePath) {
  throw new Error(
    "BASE_PATH environment variable is required but was not provided.",
  );
}

/**
 * Política de conteúdo (CSP): o navegador só executa os scripts do próprio site e só envia dados
 * para a nossa API. Entra como <meta> porque o GitHub Pages não permite configurar cabeçalhos.
 * Só no build: em desenvolvimento o Vite precisa de scripts embutidos.
 */
function contentSecurityPolicy() {
  const api = (process.env.VITE_API_BASE_URL ?? "").replace(/\/+$/, "");
  return {
    name: "mix-csp",
    apply: "build" as const,
    configResolved(config: { env: Record<string, string> }) {
      if (!api && config.env.VITE_API_BASE_URL) process.env.MIX_CSP_API = config.env.VITE_API_BASE_URL;
    },
    transformIndexHtml(html: string) {
      const apiOrigin = api || process.env.MIX_CSP_API ? new URL(api || process.env.MIX_CSP_API!).origin : "";
      const policy = [
        "default-src 'self'",
        "script-src 'self'",
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
        "font-src 'self' https://fonts.gstatic.com",
        "img-src 'self' data: blob: https:",
        `connect-src 'self' ${apiOrigin}`.trim(),
        "media-src 'self' blob:",
        "frame-src https://www.google.com https://maps.google.com",
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
        "upgrade-insecure-requests",
      ].join("; ");
      // WhatsApp e Facebook só mostram a imagem do link com o endereço completo
      const site = (process.env.SITE_ORIGIN ?? "https://ari-alvessk.github.io").replace(/\/+$/, "");
      const absolute = html.replace(/(<meta (?:property="og:image"|name="twitter:image") content=")(\/[^"]*")/g, `$1${site}$2`);
      const tags = [
        { tag: "meta", attrs: { "http-equiv": "Content-Security-Policy", content: policy }, injectTo: "head-prepend" as const },
        { tag: "meta", attrs: { name: "referrer", content: "strict-origin-when-cross-origin" }, injectTo: "head-prepend" as const },
      ];
      return { html: absolute, tags };
    },
  };
}

export default defineConfig({
  base: basePath,
  plugins: [
    react(),
    tailwindcss(),
    runtimeErrorOverlay(),
    contentSecurityPolicy(),
    ...(process.env.NODE_ENV !== "production" &&
    process.env.REPL_ID !== undefined
      ? [
          await import("@replit/vite-plugin-cartographer").then((m) =>
            m.cartographer({
              root: path.resolve(import.meta.dirname, ".."),
            }),
          ),
          await import("@replit/vite-plugin-dev-banner").then((m) =>
            m.devBanner(),
          ),
        ]
      : []),
  ],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "src"),
      "@assets": path.resolve(import.meta.dirname, "..", "..", "attached_assets"),
    },
    dedupe: ["react", "react-dom"],
  },
  root: path.resolve(import.meta.dirname),
  build: {
    outDir: path.resolve(import.meta.dirname, "dist/public"),
    emptyOutDir: true,
  },
  server: {
    port,
    strictPort: true,
    host: "0.0.0.0",
    allowedHosts: true,
    fs: {
      strict: true,
    },
    proxy: {
      "/api": {
        target: "http://localhost:8080",
        changeOrigin: true,
      },
    },
  },
  preview: {
    port,
    host: "0.0.0.0",
    allowedHosts: true,
  },
});
