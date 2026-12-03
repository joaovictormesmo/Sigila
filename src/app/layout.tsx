import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { Analytics } from "@/components/analytics";
import { HomeReturn } from "@/components/home-return";
import { ToastProvider } from "@/components/motion/toast";
import { siteUrl } from "@/lib/site";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
  variable: "--font-inter",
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
    images: [{ url: "/og-image.png", width: 1200, height: 630, alt: "sigila" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "sigila",
    description,
    images: ["/og-image.png"],
  },
  icons: {
    icon: [
      { url: "/brand/svg/icon-app.svg", type: "image/svg+xml" },
      { url: "/brand/png/favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/brand/png/favicon-64.png", sizes: "64x64", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#EAE3D9",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${inter.variable} ${inter.className} h-full`}>
      <body className="min-h-full bg-background font-sans text-base text-text-primary antialiased">
        <ToastProvider>
          {children}
          <HomeReturn />
        </ToastProvider>
        <Analytics />
      </body>
    </html>
  );
}
