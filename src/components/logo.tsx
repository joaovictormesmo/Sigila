export function Logo({
  variant = "auto",
  className = "h-8",
}: {
  /** Mantido por compatibilidade. O lockup é sempre transparente: cadeado cobre e wordmark espresso. */
  variant?: "auto" | "ink" | "linen" | "sage";
  className?: string;
  light?: boolean;
}) {
  void variant;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/brand/svg/logo-lockup.svg"
      alt="sigila"
      width={142}
      height={48}
      draggable={false}
      className={`${className} w-auto border-0 bg-transparent`}
    />
  );
}
