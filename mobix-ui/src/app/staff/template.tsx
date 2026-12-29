import { FadeIn } from "@/components/motion";

export default function Template({ children }: { children: React.ReactNode }) {
  return <FadeIn>{children}</FadeIn>;
}
