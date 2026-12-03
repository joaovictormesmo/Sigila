import { notFound } from "next/navigation";
import { ServicesScreen } from "@/components/screens/services-screen";

export const metadata = { title: "Prévia dos serviços" };

export default function DevServicosPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <div className="mx-auto max-w-5xl px-4 py-6 md:px-8">
      <ServicesScreen preview />
    </div>
  );
}
