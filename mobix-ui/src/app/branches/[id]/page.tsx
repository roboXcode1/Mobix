import type { Metadata } from "next";
import { pageInfoService } from "@/business/services/pageInfoService";
import { BranchView } from "./branchView";

export async function generateMetadata({ params }: PageProps<"/branches/[id]">): Promise<Metadata> {
  return pageInfoService.branch((await params).id);
}

export default function BranchPage() {
  return <BranchView />;
}
