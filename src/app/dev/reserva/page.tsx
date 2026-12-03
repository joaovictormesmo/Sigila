import { notFound } from "next/navigation";
import { Suspense } from "react";
import { DevReserva } from "@/app/dev/reserva/preview";

export const metadata = { title: "Prévia da reserva" };

export default function DevReservaPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <Suspense>
      <DevReserva />
    </Suspense>
  );
}
