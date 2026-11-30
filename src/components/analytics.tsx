import Script from "next/script";

/**
 * Plausible (padrão) ou Umami. Sem cookie. Fora do ar se as variáveis estiverem vazias.
 * O script entra depois da página, para não atrasar o que a pessoa veio ver.
 */
export function Analytics() {
  const domain = process.env.NEXT_PUBLIC_ANALYTICS_DOMAIN?.trim();
  if (domain) {
    const src = process.env.NEXT_PUBLIC_ANALYTICS_SRC?.trim() || "https://plausible.io/js/script.js";
    return (
      <>
        <Script id="plausible-queue" strategy="afterInteractive">
          {`window.plausible=window.plausible||function(){(window.plausible.q=window.plausible.q||[]).push(arguments)}`}
        </Script>
        <Script defer data-domain={domain} src={src} strategy="afterInteractive" />
      </>
    );
  }

  const umamiId = process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID?.trim();
  const umamiSrc = process.env.NEXT_PUBLIC_UMAMI_SRC?.trim();
  if (umamiId && umamiSrc) {
    return <Script defer src={umamiSrc} data-website-id={umamiId} strategy="afterInteractive" />;
  }

  return null;
}
