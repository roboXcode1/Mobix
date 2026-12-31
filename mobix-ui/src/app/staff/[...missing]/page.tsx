import { notFound } from "next/navigation";

/** Unknown addresses under /staff, so that "Page not found" shows inside the staff layout. */
export default function Missing() {
  notFound();
}
