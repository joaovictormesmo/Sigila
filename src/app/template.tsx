"use client";

import { motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import { easeOut } from "@/components/motion/ease";

let hasNavigated = false;

export default function Template({ children }: { children: React.ReactNode }) {
  const reduce = useReducedMotion();
  const [animate, setAnimate] = useState(hasNavigated && !reduce);

  useEffect(() => {
    hasNavigated = true;
  }, []);

  if (reduce || !animate) return <div className="min-h-full">{children}</div>;

  return (
    <motion.div
      className="min-h-full"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: easeOut }}
    >
      {children}
    </motion.div>
  );
}
