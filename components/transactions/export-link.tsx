import { DownloadIcon } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { useCycleStartDay } from "@/hooks/use-profile";
import { exportHref, type ListFilters } from "@/lib/transaction-filters";

/** A plain link: the session cookie goes along, and the server names the file. */
export function ExportLink({ filters }: { filters: ListFilters }) {
  const cycleStartDay = useCycleStartDay();
  return (
    <a
      href={exportHref(filters, cycleStartDay)}
      download
      className={buttonVariants({ variant: "outline" })}
    >
      <DownloadIcon aria-hidden />
      Ekspor CSV
    </a>
  );
}
