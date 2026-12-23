"use client";

import { motion, useReducedMotion, useScroll, useSpring } from "framer-motion";

function ScrollProgressBar() {
  const prefersReducedMotion = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 32,
    restDelta: 0.001,
  });

  if (prefersReducedMotion) {
    return null;
  }

  return (
    <motion.div
      aria-hidden="true"
      className="pointer-events-none fixed top-0 right-0 left-0 z-[70] h-[2.5px] origin-left bg-gradient-to-r from-[#2D6A5B] via-[#5FA08F] to-[#D9C79E] will-change-transform"
      style={{ scaleX }}
    />
  );
}

export function SmoothScrollProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <ScrollProgressBar />
      {children}
    </>
  );
}
