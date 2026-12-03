"use client";

import { motion, useReducedMotion } from "motion/react";
import { useEffect, useId, useRef, useState } from "react";
import { easeOut } from "@/components/motion/ease";

const SHACKLE = "M 80 130 V 88 A 48 48 0 0 1 176 88 V 130";
const BODY =
  "M 72 110 H 184 A 22 22 0 0 1 206 132 V 156 A 78 78 0 0 1 50 156 V 132 A 22 22 0 0 1 72 110 Z";
const S_PATH =
  "M 128.337 201.000 Q 137.539 201.000 144.091 198.302 Q 150.643 195.604 154.112 190.521 Q 157.581 185.439 157.581 178.309 Q 157.581 174.117 156.232 170.793 Q 154.883 167.469 152.089 164.915 Q 149.294 162.362 145.055 160.531 Q 140.815 158.701 135.034 157.544 L 128.723 156.243 Q 124.820 155.424 122.291 154.365 Q 119.762 153.305 118.557 151.883 Q 117.353 150.462 117.353 148.391 Q 117.353 146.223 118.702 144.536 Q 120.051 142.850 122.532 141.911 Q 125.013 140.971 128.241 140.971 Q 133.396 140.971 136.527 143.452 Q 139.659 145.934 139.996 150.270 L 156.135 150.270 Q 155.943 143.043 152.498 137.840 Q 149.053 132.637 142.839 129.818 Q 136.624 127.000 128.096 127.000 Q 119.762 127.000 113.402 129.794 Q 107.043 132.589 103.478 137.599 Q 99.913 142.609 99.913 149.306 Q 99.913 157.207 105.260 162.290 Q 110.608 167.372 120.870 169.492 L 128.241 171.082 Q 132.480 171.949 135.178 173.081 Q 137.876 174.214 139.153 175.707 Q 140.430 177.201 140.430 179.272 Q 140.430 181.585 138.936 183.343 Q 137.443 185.102 134.769 186.065 Q 132.095 187.029 128.434 187.029 Q 124.387 187.029 121.400 185.752 Q 118.413 184.475 116.727 182.042 Q 115.040 179.609 114.896 176.189 L 98.419 176.189 Q 98.467 184.186 102.008 189.727 Q 105.549 195.267 112.246 198.133 Q 118.943 201.000 128.337 201.000 Z";

export function SigilaLock({
  open,
  size = 72,
  label = "Cadeado Sigila",
  className,
}: {
  open: boolean;
  size?: number;
  label?: string;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const maskId = `sigila-keyhole-${useId().replace(/:/g, "")}`;
  const duration = reduce ? 0 : 0.7;
  const seen = useRef(false);
  const [closing, setClosing] = useState(false);

  useEffect(() => {
    if (!seen.current) {
      seen.current = true;
      return;
    }
    setClosing(!open);
  }, [open]);

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 -32 256 288"
      width={size}
      height={size}
      role="img"
      aria-label={label}
      className={className}
      overflow="visible"
    >
      <defs>
        <mask id={maskId}>
          <rect x="0" y="-32" width="256" height="288" fill="#fff" />
          <motion.path
            d={S_PATH}
            fill="#000"
            initial={false}
            animate={{ opacity: open ? 0 : 1 }}
            transition={{
              duration: reduce ? 0 : 0.4,
              delay: reduce || open ? 0 : 0.5,
              ease: easeOut,
            }}
          />
        </mask>
      </defs>
      <g mask={`url(#${maskId})`}>
        <motion.g
          initial={false}
          animate={{ y: open ? -40 : closing && !reduce ? [ -40, 2, 0 ] : 0 }}
          transition={
            closing && !open && !reduce
              ? { duration, times: [0, 0.78, 1], ease: easeOut }
              : { duration, ease: easeOut }
          }
        >
          <path
            d={SHACKLE}
            fill="none"
            stroke="#B86F47"
            strokeWidth="28"
            strokeLinecap="butt"
            strokeLinejoin="round"
          />
        </motion.g>
        <path d={BODY} fill="#B86F47" />
      </g>
    </svg>
  );
}
