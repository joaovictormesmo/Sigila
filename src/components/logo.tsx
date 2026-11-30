export function Logo({
  variant = "auto",
  className = "h-8",
}: {
  /** auto acompanha o tema do sistema. ink no cromado escuro, linen no claro, sage em faixa sálvia. */
  variant?: "auto" | "ink" | "linen" | "sage";
  className?: string;
  light?: boolean;
}) {
  if (variant === "auto") {
    return (
      <span className={`inline-flex items-center ${className}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/svg/logo-horizontal-ink.svg" alt="sigila" width={142} height={48} className="logo-on-dark h-full w-auto" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/svg/logo-horizontal-linen.svg" alt="" width={142} height={48} className="logo-on-light h-full w-auto" />
      </span>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={`/brand/svg/logo-horizontal-${variant}.svg`} alt="sigila" width={142} height={48} className={`${className} w-auto`} />
  );
}
