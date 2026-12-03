import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "sigila",
    short_name: "sigila",
    description: "Agenda, fichas e caixa, com sigilo.",
    start_url: "/",
    display: "standalone",
    background_color: "#EAE3D9",
    theme_color: "#EAE3D9",
    lang: "pt-BR",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/brand/svg/icon-app.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
    ],
  };
}
