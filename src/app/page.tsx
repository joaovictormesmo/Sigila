import { SalesHome } from "@/components/landing/sales-home";
import { TRIAL_DAYS } from "@/lib/plans/config";

export const metadata = {
  description: `Agenda, clientes e o dinheiro do negócio, com sigilo. Teste de ${TRIAL_DAYS} dias do Pro, sem cartão.`,
};

export default function HomePage() {
  return <SalesHome />;
}
