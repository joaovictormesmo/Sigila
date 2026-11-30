import type { Metadata } from "next";
import { Fraunces, Outfit } from "next/font/google";
import "./globals.css";

const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-outfit",
});

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
});

export const metadata: Metadata = {
  title: {
    default: "Sigila",
    template: "%s · Sigila",
  },
  description:
    "Agenda, fichas em sigilo e financeiro para profissionais autônomas no Brasil.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${outfit.variable} ${fraunces.variable} h-full`}>
      <body className="min-h-full font-sans text-ink antialiased">{children}</body>
    </html>
  );
}
