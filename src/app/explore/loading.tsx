import { MemeGridSkeleton, Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div className="space-y-8">
      <Skeleton className="h-10 w-64" />
      <MemeGridSkeleton />
    </div>
  );
}
