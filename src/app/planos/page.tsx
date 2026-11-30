import Link from "next/link";
import { SiteFrame } from "@/components/site-frame";
import { PricingTable } from "@/components/pricing/pricing-table";

export const metadata = { title: "Planos" };

export default function PlanosPage() {
  return (
    <SiteFrame>
      <div className="mx-auto max-w-5xl py-8">
        <p className="text-xs font-medium uppercase tracking-[0.14em] text-text-faint">Preços</p>
        <h1 className="mt-2 text-4xl font-semibold tracking-tight">Um profissional, um preço claro.</h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-text-secondary">
          Quem atende sozinha paga, no mercado, algo entre R$ 40 e R$ 90 por mês. O Pro fica em R$ 39,90,
          ou R$ 29,90 se você fechar o ano. Os 14 dias de teste não pedem cartão.
        </p>
        <div className="mt-8">
          <PricingTable checkout />
        </div>
        <p className="mt-6 text-sm text-text-secondary">
          Quer ver antes de criar a conta? <Link href="/demo" className="underline">Abrir a prévia</Link>
        </p>
      </div>
    </SiteFrame>
  );
}
