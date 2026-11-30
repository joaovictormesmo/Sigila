import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/painel", "/agenda", "/clientes", "/servicos", "/recebimentos", "/financeiro", "/pessoal", "/ajustes", "/comecar"],
    },
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
