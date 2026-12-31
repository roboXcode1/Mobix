import type { Metadata } from "next";
import { BranchesView } from "./branchesView";

export const metadata: Metadata = {
  title: "Branches",
  description: "Find a Mobix branch near you. See addresses, call ahead or get directions.",
};

export default function BranchesPage() {
  return <BranchesView />;
}
