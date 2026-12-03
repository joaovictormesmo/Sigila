import { IntakeScreen } from "@/components/screens/intake-screen";

export const metadata = {
  title: "Sua ficha",
  robots: { index: false, follow: false },
};

export default async function PublicIntakePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <IntakeScreen slug={slug} />;
}
