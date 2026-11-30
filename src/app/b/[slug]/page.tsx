import { BookingScreen } from "@/components/screens/booking-screen";

export const metadata = { title: "Agendar" };

export default async function PublicBookingPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <BookingScreen slug={slug} />;
}
