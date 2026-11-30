import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-lg px-4 py-20">
      <h1 className="font-sans font-bold tracking-tight text-4xl">Página não encontrada</h1>
      <p className="mt-3 text-sm text-ink-soft">Esse endereço não existe no Sigila.</p>
      <Link href="/" className="mt-6 inline-block text-sm underline">
        Voltar ao início
      </Link>
    </div>
  );
}
