import { notFound } from "next/navigation";
import { DevFicha } from "@/app/dev/ficha/preview";

export const metadata = { title: "Prévia da ficha" };

export default function DevFichaPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return <DevFicha />;
}
