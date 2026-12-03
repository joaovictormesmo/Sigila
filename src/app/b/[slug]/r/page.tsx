import { ManageBookingScreen } from "@/components/screens/manage-booking-screen";

export const metadata = { title: "Sua reserva" };

export default async function ManageBookingPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <ManageBookingScreen slug={slug} />;
}
