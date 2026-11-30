export type AnalyticsEvent = "visita" | "demo" | "cadastro" | "primeiro_atendimento";

declare global {
  interface Window {
    plausible?: (event: string) => void;
    umami?: { track: (event: string) => void };
  }
}

/** Não faz nada se o script de analytics não foi carregado. */
export function track(event: AnalyticsEvent) {
  if (typeof window === "undefined") return;
  window.plausible?.(event);
  window.umami?.track(event);
}
