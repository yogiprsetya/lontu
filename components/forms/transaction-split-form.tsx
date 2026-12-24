"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2Icon, SplitIcon } from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { CategoryPicker } from "@/components/forms/category-picker";
import { FormField } from "@/components/forms/form-field";
import { MoneyInput } from "@/components/forms/money-input";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useBackToList } from "@/hooks/use-back-to-list";
import { splitTransaction } from "@/hooks/use-transactions";
import { applyServerErrors } from "@/lib/form-errors";
import {
  transactionSplitFormSchema,
  type Transaction,
  type TransactionSplitInput,
} from "@/lib/schemas/transaction";
import { failureMessage } from "@/lib/offline/network-error";

export function TransactionSplitForm({ transaction }: { transaction: Transaction }) {
  const backToList = useBackToList();
  const [open, setOpen] = useState(false);
  const form = useForm<TransactionSplitInput>({
    resolver: zodResolver(transactionSplitFormSchema(transaction.amount)),
    defaultValues: { amount: 0, categoryId: transaction.categoryId ?? "" },
  });

  const onSubmit = form.handleSubmit(async (input) => {
    try {
      await splitTransaction(transaction.id, input);
      toast.success("Transaksi berhasil dibagi");
      backToList();
    } catch (error) {
      if (!applyServerErrors(error, form.setError)) {
        toast.error(failureMessage(error, "Gagal membagi transaksi. Coba lagi."));
      }
    }
  });

  return (
    <>
      <Button type="button" variant="outline" className="mt-3 w-full" onClick={() => setOpen(true)}>
        <SplitIcon aria-hidden />
        Bagi transaksi
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Bagi transaksi expense</DialogTitle>
            <DialogDescription>
              Nominal yang dipisah menjadi expense baru. Akun, tanggal, dan deskripsi tetap sama.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
            <Controller
              control={form.control}
              name="amount"
              render={({ field, fieldState }) => (
                <FormField
                  id="split-amount"
                  label="Nominal transaksi baru"
                  error={fieldState.error?.message}
                >
                  <MoneyInput
                    id="split-amount"
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    invalid={!!fieldState.error}
                    describedBy="split-amount-message"
                  />
                </FormField>
              )}
            />
            <Controller
              control={form.control}
              name="categoryId"
              render={({ field, fieldState }) => (
                <FormField
                  id="split-category"
                  label="Kategori expense baru"
                  error={fieldState.error?.message}
                >
                  <CategoryPicker
                    id="split-category"
                    kind="spending"
                    value={field.value}
                    onChange={field.onChange}
                    invalid={!!fieldState.error}
                    describedBy="split-category-message"
                  />
                </FormField>
              )}
            />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Batal
              </Button>
              <Button type="submit" disabled={form.formState.isSubmitting}>
                {form.formState.isSubmitting && (
                  <Loader2Icon className="animate-spin" aria-hidden />
                )}
                Bagi transaksi
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
