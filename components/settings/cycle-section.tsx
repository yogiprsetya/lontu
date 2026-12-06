"use client";

import { useState } from "react";
import { CalendarRangeIcon, ChevronDownIcon, ChevronRightIcon } from "lucide-react";
import { toast } from "sonner";
import { ResponsiveModal } from "@/components/layout/responsive-modal";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Label } from "@/components/ui/label";
import { useCycleStartDay, useProfile, updateProfile } from "@/hooks/use-profile";
import { invalidate } from "@/lib/cache-invalidation";
import { failureMessage } from "@/lib/offline/network-error";
import { cycleMonthRange, formatPeriodLabel, periodOfDate } from "@/lib/period";

const rowClass =
  "flex min-h-11 w-full items-center gap-3 rounded-md px-3 py-2 text-left text-base outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50";

const DAYS = Array.from({ length: 31 }, (_, i) => i + 1);

function describe(day: number) {
  if (day === 1) return "Siklus sama dengan bulan kalender (tanggal 1 sampai akhir bulan).";
  const current = periodOfDate(new Date().toISOString().slice(0, 10), day);
  const { from, to } = cycleMonthRange(current, day);
  return `${formatPeriodLabel(current)}: ${from} sampai ${to}.`;
}

/** "Tanggal awal siklus": the financial month may start after the 1st (SPEC-period). */
export function CycleSection() {
  const [open, setOpen] = useState(false);
  const cycleStartDay = useCycleStartDay();
  const { data } = useProfile();

  return (
    <>
      <button
        type="button"
        className={rowClass}
        onClick={() => setOpen(true)}
        disabled={!data}
        aria-label={`Tanggal awal siklus, saat ini tanggal ${cycleStartDay}`}
      >
        <CalendarRangeIcon className="size-5 text-muted-foreground" aria-hidden />
        <span className="flex-1">Tanggal awal siklus</span>
        <span className="text-muted-foreground">Tanggal {cycleStartDay}</span>
        <ChevronRightIcon className="size-4 text-muted-foreground" aria-hidden />
      </button>
      <CycleModal open={open} onOpenChange={setOpen} initial={cycleStartDay} />
    </>
  );
}

function CycleModal({
  open,
  onOpenChange,
  initial,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initial: number;
}) {
  const [day, setDay] = useState(initial);
  const [saving, setSaving] = useState(false);

  async function save() {
    setSaving(true);
    try {
      await updateProfile({ cycleStartDay: day });
      // Every report is a range over the cycle, so changing it makes them all stale.
      await invalidate("transactions");
      toast.success("Tanggal awal siklus disimpan");
      onOpenChange(false);
    } catch (err) {
      toast.error(failureMessage(err, "Gagal menyimpan tanggal awal siklus."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <ResponsiveModal
      open={open}
      onOpenChange={onOpenChange}
      title="Tanggal awal siklus"
      description="Bulan keuangan dimulai di tanggal ini, bukan selalu tanggal 1."
      dismissible={!saving}
      footer={
        <Button onClick={() => void save()} disabled={saving}>
          Simpan
        </Button>
      }
    >
      <div className="flex flex-col gap-4 pb-4">
        <div className="flex flex-col gap-2">
          <Label htmlFor="cycle-start-day">Tanggal</Label>
          <DropdownMenu>
            <DropdownMenuTrigger
              id="cycle-start-day"
              render={<Button variant="field" />}
              className="w-full"
            >
              Tanggal {day}
              <ChevronDownIcon className="size-4 text-muted-foreground" aria-hidden />
            </DropdownMenuTrigger>

            <DropdownMenuContent>
              <DropdownMenuRadioGroup
                value={String(day)}
                onValueChange={(value) => setDay(Number(value))}
                className="grid grid-cols-7 gap-0.5"
              >
                {DAYS.map((d) => (
                  <DropdownMenuRadioItem
                    key={d}
                    value={String(d)}
                    closeOnClick
                    aria-label={`Tanggal ${d}`}
                    variant="cell"
                  >
                    {d}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <p className="text-sm text-muted-foreground">{describe(day)}</p>
        <p className="text-sm text-muted-foreground">
          Laporan bulan lalu ikut dihitung ulang dengan siklus ini.
        </p>
      </div>
    </ResponsiveModal>
  );
}
