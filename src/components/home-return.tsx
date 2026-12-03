"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cx } from "@/components/ui";
import { homeReturnFor, type HomeReturnTarget } from "@/lib/home-return";

export function HomeReturnLink({
  href,
  label,
  ariaLabel,
  className,
}: {
  href: HomeReturnTarget["href"];
  label: HomeReturnTarget["label"];
  ariaLabel: HomeReturnTarget["ariaLabel"];
  className?: string;
}) {
  return (
    <Link
      href={href}
      aria-label={ariaLabel}
      className={cx(
        "shadow-ui-btn inline-flex min-h-11 min-w-11 shrink-0 items-center gap-1.5 rounded-full bg-surface px-3.5 text-sm font-semibold text-ink",
        className,
      )}
    >
      <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true" className="shrink-0 text-accent">
        <path
          d="M12.75 4.75 7.25 10l5.5 5.25"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span className="whitespace-nowrap">{label}</span>
    </Link>
  );
}

/** Atalho fixo só nas telas sem cabeçalho próprio (404 e prévias internas). */
export function HomeReturn() {
  const pathname = usePathname() || "/";
  const target = homeReturnFor(pathname);
  if (!target || target.mount !== "page") return null;

  return (
    <HomeReturnLink
      href={target.href}
      label={target.label}
      ariaLabel={target.ariaLabel}
      className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-[max(1rem,env(safe-area-inset-left))] z-[28]"
    />
  );
}
