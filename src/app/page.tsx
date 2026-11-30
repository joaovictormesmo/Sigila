import { SalesHome } from "@/components/landing/sales-home";
import { landingFaq } from "@/lib/landing/content";
import { TRIAL_DAYS } from "@/lib/plans/config";

export const metadata = {
  description: `Agenda, fichas e o caixa do seu trabalho, com sigilo. Teste de ${TRIAL_DAYS} dias do Pro, sem cartão.`,
};

export default function HomePage() {
  const faq = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: landingFaq().map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faq) }} />
      <SalesHome />
    </>
  );
}
