"use client";

import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { useRef } from "react";

const EDITORIAL_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

export function Reveal({
  children,
  className,
  delay = 0,
  y = 24,
  duration = 0.75,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  y?: number;
  duration?: number;
}) {
  const prefersReducedMotion = useReducedMotion();

  if (prefersReducedMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration, delay, ease: EDITORIAL_EASE }}
    >
      {children}
    </motion.div>
  );
}

export function TextMaskReveal({
  children,
  className,
  delay = 0,
  duration = 0.9,
  immediate = false,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  duration?: number;
  immediate?: boolean;
}) {
  const prefersReducedMotion = useReducedMotion();

  if (prefersReducedMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <div className={`overflow-hidden ${className ?? ""}`}>
      {immediate ? (
        <motion.div
          initial={{ y: "110%" }}
          animate={{ y: "0%" }}
          transition={{ duration, delay, ease: EDITORIAL_EASE }}
        >
          {children}
        </motion.div>
      ) : (
        <motion.div
          initial={{ y: "110%" }}
          whileInView={{ y: "0%" }}
          viewport={{ once: true, amount: 0.12 }}
          transition={{ duration, delay, ease: EDITORIAL_EASE }}
        >
          {children}
        </motion.div>
      )}
    </div>
  );
}

export function ParallaxImageFrame({
  children,
  className,
  innerClassName,
  offset = 7,
  scale = 1.14,
}: {
  children: React.ReactNode;
  className?: string;
  innerClassName?: string;
  offset?: number;
  scale?: number;
}) {
  const prefersReducedMotion = useReducedMotion();
  const wrapperRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: wrapperRef,
    offset: ["start end", "end start"],
  });
  const y = useTransform(
    scrollYProgress,
    [0, 1],
    [`-${offset}%`, `${offset}%`],
  );

  return (
    <div ref={wrapperRef} className={`relative overflow-hidden ${className ?? ""}`}>
      {prefersReducedMotion ? (
        <div className={`h-full w-full ${innerClassName ?? ""}`}>{children}</div>
      ) : (
        <motion.div
          className={`h-full w-full will-change-transform ${innerClassName ?? ""}`}
          style={{ y, scale }}
        >
          {children}
        </motion.div>
      )}
    </div>
  );
}

export function HairlineReveal({
  className,
  delay = 0,
  duration = 0.85,
}: {
  className?: string;
  delay?: number;
  duration?: number;
}) {
  const prefersReducedMotion = useReducedMotion();

  if (prefersReducedMotion) {
    return <div aria-hidden="true" className={className} />;
  }

  return (
    <motion.div
      aria-hidden="true"
      className={`origin-left ${className ?? ""}`}
      initial={{ scaleX: 0 }}
      whileInView={{ scaleX: 1 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration, delay, ease: EDITORIAL_EASE }}
    />
  );
}
