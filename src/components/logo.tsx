export function Logo({ light = false }: { light?: boolean }) {
  const ink = light ? "#F1ECE6" : "currentColor";
  return (
    <span className="inline-flex items-center gap-2 text-text-primary" style={light ? { color: ink } : undefined}>
      <svg width="28" height="28" viewBox="0 0 32 32" aria-hidden="true">
        <rect width="32" height="32" rx="8" fill={light ? "transparent" : "#151412"} stroke="#8FAF9A" strokeWidth={light ? 1.6 : 0} />
        <rect x="9" y="14" width="14" height="11" rx="2" fill="none" stroke="#8FAF9A" strokeWidth="1.7" />
        <path d="M12 14v-2.2a4 4 0 0 1 8 0V14" fill="none" stroke="#F1ECE6" strokeWidth="1.7" />
      </svg>
      <span className="font-serif text-xl tracking-tight lowercase" style={{ color: ink }}>
        sigila
      </span>
    </span>
  );
}
