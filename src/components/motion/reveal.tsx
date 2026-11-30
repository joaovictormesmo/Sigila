"use client";

import { motion, useInView, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { formatBRL } from "@/lib/money";

const ease = [0.22, 1, 0.36, 1] as const;

export function Reveal({
  children,
  delay = 0,
  className,
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  const reduce = useReducedMotion();
  if (reduce) return <div className={className}>{children}</div>;
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-48px" }}
      transition={{ duration: 0.45, delay, ease }}
    >
      {children}
    </motion.div>
  );
}

export function Pressable({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const reduce = useReducedMotion();
  if (reduce) return <div className={className}>{children}</div>;
  return (
    <motion.div className={className} whileHover={{ y: -2 }} whileTap={{ scale: 0.985 }} transition={{ duration: 0.16 }}>
      {children}
    </motion.div>
  );
}

export function CountUp({ cents }: { cents: number }) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-40px" });
  const [value, setValue] = useState(reduce ? cents : 0);

  useEffect(() => {
    if (!inView) return;
    if (reduce) {
      setValue(cents);
      return;
    }
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / 700);
      const eased = 1 - (1 - progress) ** 3;
      setValue(Math.round(cents * eased));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [inView, cents, reduce]);

  return <span ref={ref}>{formatBRL(value)}</span>;
}

export function GrowBar({
  label,
  valueLabel,
  ratio,
}: {
  label: string;
  valueLabel: string;
  ratio: number;
}) {
  const reduce = useReducedMotion();
  const width = `${Math.max(0, Math.min(100, Math.round(ratio * 100)))}%`;
  return (
    <div>
      <div className="mb-1.5 flex justify-between gap-3 text-xs text-ink-soft">
        <span>{label}</span>
        <span>{valueLabel}</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-paper-deep">
        <motion.div
          className="h-full origin-left rounded-full bg-ink/80"
          initial={reduce ? false : { scaleX: 0 }}
          whileInView={{ scaleX: 1 }}
          viewport={{ once: true, margin: "-40px" }}
          transition={{ duration: 0.7, ease }}
          style={{ width }}
        />
      </div>
    </div>
  );
}
