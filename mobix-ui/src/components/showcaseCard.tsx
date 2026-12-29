"use client";
import { motion } from "framer-motion";

/** The one product card frame: large picture, badges, details, actions. */
export function ShowcaseCard({ image, badges, brand, name, category, price, children }: {
  image: React.ReactNode; badges?: React.ReactNode; brand: React.ReactNode; name: React.ReactNode;
  category: React.ReactNode; price: React.ReactNode; children: React.ReactNode;
}) {
  return (
    <motion.article initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} whileHover={{ y: -6 }}
      className="group flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-card transition-shadow hover:shadow-lift">
      <div className="relative">{image}{badges}</div>
      <div className="flex flex-1 flex-col border-t border-line p-3 sm:p-4">
        <p className="truncate text-[0.7rem] font-semibold tracking-widest text-brand uppercase">{brand}</p>
        <h3 className="mt-1 line-clamp-2 min-h-[2.75rem] leading-snug font-semibold break-words text-navy">{name}</h3>
        <p className="truncate text-sm text-muted">{category}</p>
        <div className="mt-auto pt-3">
          {price}
          {children}
        </div>
      </div>
    </motion.article>
  );
}

export function CardGrid({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 sm:gap-5 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">{children}</div>;
}
