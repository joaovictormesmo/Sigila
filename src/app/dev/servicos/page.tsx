import { notFound } from "next/navigation";
import { ServicesScreen } from "@/components/screens/services-screen";

export const metadata = { title: "Prévia dos serviços" };

export default async function DevServicosPage({
  searchParams,
}: {
  searchParams: Promise<{ editar?: string }>;
}) {
  if (process.env.NODE_ENV === "production") notFound();
  const params = await searchParams;
  return (
    <div className="mx-auto max-w-5xl px-4 py-6 md:px-8">
      <ServicesScreen preview initialEditId={params.editar ?? null} />
    </div>
  );
}
