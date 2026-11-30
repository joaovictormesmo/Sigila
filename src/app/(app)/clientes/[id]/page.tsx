import { ClientRecordScreen } from "@/components/screens/client-record-screen";

export const metadata = { title: "Ficha" };

export default async function ClientPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ClientRecordScreen clientId={id} />;
}
