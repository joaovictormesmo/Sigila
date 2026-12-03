import { BookingScreen } from "@/components/screens/booking-screen";

export const metadata = { title: "Agendar" };

export default async function PublicBookingPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ servico?: string }>;
}) {
  const { slug } = await params;
  const query = await searchParams;
  return <BookingScreen slug={slug} serviceSlug={query.servico ?? null} />;
}
