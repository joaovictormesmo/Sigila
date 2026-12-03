import { FICHA_BADGE_LABEL, type FichaBadge } from "@/lib/clinical";

const BADGE_CLASS: Record<FichaBadge, string> = {
  em_dia: "border-accent text-accent",
  pendente: "border-warning text-warning",
  vencida: "border-warning text-warning",
  aguardando_cofre: "border-line text-text-secondary",
};

export function FichaAgendaNote({
  badge,
  patchMessage,
  whatsAppHref,
}: {
  badge: FichaBadge | null;
  patchMessage: string | null;
  whatsAppHref: string | null;
}) {
  if (!badge && !patchMessage) return null;
  const ask = badge === "pendente" || badge === "vencida";
  return (
    <div className="mt-3 grid gap-2">
      {badge ? (
        <p
          className={`inline-flex min-h-8 w-fit items-center rounded-full border px-3 text-xs font-semibold ${BADGE_CLASS[badge]}`}
        >
          {FICHA_BADGE_LABEL[badge]}
        </p>
      ) : null}
      {patchMessage ? <p className="text-sm leading-6 text-ink-soft">{patchMessage}</p> : null}
      {ask && whatsAppHref ? (
        <a
          href={whatsAppHref}
          target="_blank"
          rel="noreferrer"
          className="inline-flex min-h-11 w-fit items-center justify-center rounded-full border border-line bg-surface px-4 text-sm font-semibold"
        >
          Pedir ficha no WhatsApp
        </a>
      ) : null}
    </div>
  );
}
