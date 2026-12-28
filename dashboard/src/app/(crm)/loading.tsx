import { PageSkeleton } from "@/components/ui/skeletons";

// Shown on every page of the dashboard while the next page is being opened.
export default function Loading() {
  return <PageSkeleton />;
}
