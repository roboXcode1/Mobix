"use client";
import { motion, MotionConfig } from "framer-motion";

/** Turns off movement for people who ask for reduced motion. */
export function MotionProvider({ children }: { children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}

export function FadeIn({ delay = 0, ...props }: React.ComponentProps<typeof motion.div> & { delay?: number }) {
  return <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: "easeOut", delay }} {...props} />;
}
