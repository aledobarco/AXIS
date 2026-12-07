import type { NextConfig } from "next";

// AXIS: cada tela depende do usuário logado, então a renderização é dinâmica.
// cacheComponents fica desligado de propósito (ver docs/decisoes.md, ADR-11).
const nextConfig: NextConfig = {
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  poweredByHeader: false,
};

export default nextConfig;
