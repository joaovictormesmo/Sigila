import type { Metadata, Viewport } from "next";
import { Fraunces, Outfit } from "next/font/google";
import { Analytics } from "@/components/analytics";
import { siteUrl } from "@/lib/site";
import "./globals.css";

const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-outfit",
  display: "swap",
});

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
});

const description =
  "Agenda, fichas e o caixa do seu trabalho, com sigilo. Teste de 14 dias, sem cartão.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: {
    default: "sigila",
    template: "%s · sigila",
  },
  description,
  applicationName: "sigila",
  authors: [{ name: "sigila" }],
  openGraph: {
    type: "website",
    locale: "pt_BR",
    url: siteUrl(),
    siteName: "sigila",
    title: "sigila",
    description,
  },
  twitter: {
    card: "summary_large_image",
    title: "sigila",
    description,
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#151412",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${outfit.variable} ${fraunces.variable} h-full`}>
      <body className="min-h-full font-sans text-ink antialiased">
        {children}
        <Analytics />
      </body>
    </html>
  );
}
