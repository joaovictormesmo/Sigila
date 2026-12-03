import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // O navegador em 127.0.0.1 precisa disto no `next dev` do Next 16.
  // Sem isso o app não hidrata e os botões não respondem.
  allowedDevOrigins: ["127.0.0.1"],
  // Cache Components (padrão do Next.js 16) fica desligado de propósito.
  // Quase toda tela depende de quem está logado, e a chave das fichas só
  // existe no navegador. O modo cache exigiria Suspense em volta de cada
  // cookie e esconderia a lógica do produto — ruim para quem está aprendendo.
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
