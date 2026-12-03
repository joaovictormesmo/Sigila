"use client";

import { animate, motion, useInView, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { useEffect, useRef } from "react";
import { easeOut } from "@/components/motion/ease";
import { formatBRL } from "@/lib/money";

const ease = easeOut;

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
  const inView = useInView(ref, { once: true, margin: "0px" });
  const mv = useMotionValue(reduce ? cents : 0);
  const rounded = useTransform(mv, (value) => formatBRL(Math.round(value)));

  useEffect(() => {
    if (!inView) return;
    if (reduce) {
      mv.set(cents);
      return;
    }
    const controls = animate(mv, cents, { duration: 0.8, ease });
    return () => controls.stop();
  }, [inView, cents, reduce, mv]);

  return (
    <span ref={ref}>
      <motion.span>{rounded}</motion.span>
    </span>
  );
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
          className="h-full origin-left rounded-full bg-primary"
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
