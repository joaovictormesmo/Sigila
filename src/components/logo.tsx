export function Logo({ light = false }: { light?: boolean }) {
  const ink = light ? "#F3EEE4" : "#1F4D3A";
  const mark = light ? "#F3EEE4" : "#1F4D3A";
  const plate = light ? "transparent" : "#1F4D3A";
  const glyph = light ? "#1F4D3A" : "#F3EEE4";
  return (
    <span className="inline-flex items-center gap-2">
      <svg width="28" height="28" viewBox="0 0 32 32" aria-hidden="true">
        <rect width="32" height="32" rx="8" fill={plate} stroke={mark} strokeWidth={light ? 1.6 : 0} />
        <circle cx="16" cy="14" r="5.5" fill="none" stroke={light ? glyph : "#F3EEE4"} strokeWidth="1.8" />
        <rect x="11.5" y="17" width="9" height="7" rx="1.6" fill={light ? glyph : "#F3EEE4"} />
        <rect x="14.6" y="19.2" width="2.8" height="3" rx="0.6" fill="#1F4D3A" />
      </svg>
      <span className="font-serif text-xl tracking-tight" style={{ color: ink }}>
        Sigila
      </span>
    </span>
  );
}
