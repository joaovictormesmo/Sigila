"use client";

import { useEffect, useState } from "react";

export function ServiceQr({ url }: { url: string }) {
  const [svg, setSvg] = useState("");

  useEffect(() => {
    let cancelled = false;
    void import("qrcode").then((qr) =>
      qr
        .toString(url, {
          type: "svg",
          margin: 1,
          width: 220,
          color: { dark: "#151412", light: "#F1ECE6" },
        })
        .then((markup) => {
          if (!cancelled) setSvg(markup.replace(/<\?xml[^>]*>/, ""));
        }),
    );
    return () => {
      cancelled = true;
    };
  }, [url]);

  if (!svg) return <div className="mx-auto h-56 w-56 rounded-2xl bg-linen" aria-hidden="true" />;
  return (
    <div
      className="mx-auto w-fit rounded-2xl bg-linen p-3 [&_svg]:h-auto [&_svg]:w-56"
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}
