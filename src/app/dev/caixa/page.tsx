import { notFound } from "next/navigation";
import { DevCaixa } from "@/app/dev/caixa/preview";

export const metadata = { title: "Prévia do caixa" };

export default async function DevCaixaPage({
  searchParams,
}: {
  searchParams: Promise<{ receber?: string }>;
}) {
  if (process.env.NODE_ENV === "production") notFound();
  const params = await searchParams;
  return <DevCaixa sheet={params.receber === "1"} />;
}
