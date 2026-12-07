"use client";

import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ChevronDownIcon } from "lucide-react";
import { toast } from "sonner";
import type { z } from "zod";
import { AccountPicker } from "@/components/forms/account-picker";
import { CategoryPicker } from "@/components/forms/category-picker";
import { FormField } from "@/components/forms/form-field";
import { MoneyInput } from "@/components/forms/money-input";
import { TYPE_STYLES } from "@/components/transactions/type-styles";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Switch } from "@/components/ui/switch";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { createRule, updateRule } from "@/hooks/use-recurring";
import { useReportSubmitting } from "@/hooks/use-report-submitting";
import { applyServerErrors } from "@/lib/form-errors";
import { failureMessage } from "@/lib/offline/network-error";
import {
  paydayHint,
  reschedulesMissed,
  ruleFormDefaults,
  type RulePreset,
  toUpdateInput,
} from "@/lib/recurring-form";
import { NEW_RULE_GROUPS, RECURRING_GROUPS } from "@/lib/recurring-format";
import { CATEGORY_KIND_FOR } from "@/lib/schemas/category";
import {
  type RecurringCreateInput,
  type RecurringRule,
  type RecurringType,
  recurringCreateSchema,
} from "@/lib/schemas/recurring";

type FormValues = z.input<typeof recurringCreateSchema>;

type ControlledField = {
  value: string | undefined;
  onChange: (value: string) => void;
};

const DAYS = Array.from({ length: 31 }, (_, i) => i + 1);

const NAME_PLACEHOLDERS: Record<RecurringType, string> = {
  income: "mis. Gaji",
  expense: "mis. Netflix, Sewa",
  saving: "mis. Dana darurat",
  transfer: "mis. Dana darurat",
};

type RecurringFormProps = {
  /** Edit this rule; omit to create one. */
  rule?: RecurringRule;
  preset?: RulePreset;
  /** The active payday rule, to warn before its flag moves. */
  currentPayday?: RecurringRule;
  today: string;
  onDone: () => void;
  /** Reports the save request in flight, for a Simpan button outside the form. */
  onSubmitting?: (submitting: boolean) => void;
};

export function RecurringForm({
  rule,
  preset,
  currentPayday,
  today,
  onDone,
  onSubmitting,
}: RecurringFormProps) {
  const {
    register,
    control,
    handleSubmit,
    setError,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<FormValues, unknown, RecurringCreateInput>({
    resolver: zodResolver(recurringCreateSchema),
    defaultValues: ruleFormDefaults({ rule, preset }),
  });
  useReportSubmitting(isSubmitting, onSubmitting);
  const [type, dayOfMonth, isPayday, accountId] = useWatch({
    control,
    name: ["type", "dayOfMonth", "isPayday", "accountId"],
  });

  const onSubmit = handleSubmit(async (input) => {
    try {
      if (rule) {
        await updateRule(rule.id, toUpdateInput(input));
        toast.success("Aturan diperbarui");
      } else {
        await createRule(input);
        toast.success("Aturan ditambahkan");
      }
      onDone();
    } catch (err) {
      if (!applyServerErrors(err, setError))
        toast.error(failureMessage(err, "Gagal menyimpan aturan. Coba lagi."));
    }
  });

  function changeType(next: RecurringType) {
    setValue("type", next);
    // The category kind follows the type, a transfer has none, and only income can be payday.
    setValue("categoryId", next === "transfer" ? undefined : "");
    setValue("toAccountId", next === "transfer" ? "" : undefined);
    if (next !== "income") setValue("isPayday", false);
  }

  return (
    <form id="recurring-form" onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      {rule ? (
        <p className="text-sm text-muted-foreground">
          Jenis:{" "}
          <span className="font-medium text-foreground">
            {RECURRING_GROUPS.find((g) => g.type === rule.type)?.label}
          </span>{" "}
          (tidak bisa diubah)
        </p>
      ) : (
        <div role="group" aria-labelledby="recurring-type-label" className="flex flex-col gap-2">
          <span id="recurring-type-label" className="text-sm font-medium">
            Jenis
          </span>
          <ToggleGroup
            variant="outline"
            spacing={0}
            className="grid w-full grid-cols-3"
            value={[type]}
            onValueChange={(next) => next[0] && changeType(next[0] as RecurringType)}
          >
            {NEW_RULE_GROUPS.map(({ type: value, label }) => {
              const { icon: Icon } = TYPE_STYLES[value];
              return (
                <ToggleGroupItem key={value} value={value}>
                  <Icon className="size-4" aria-hidden />
                  {label}
                </ToggleGroupItem>
              );
            })}
          </ToggleGroup>
        </div>
      )}

      <FormField id="recurring-name" label="Nama" error={errors.name?.message}>
        <Input
          id="recurring-name"
          autoComplete="off"
          maxLength={60}
          placeholder={NAME_PLACEHOLDERS[type]}
          aria-invalid={!!errors.name}
          aria-describedby="recurring-name-message"
          {...register("name")}
        />
      </FormField>

      <Controller
        control={control}
        name="amount"
        render={({ field }) => (
          <FormField id="recurring-amount" label="Nominal" error={errors.amount?.message}>
            <MoneyInput
              id="recurring-amount"
              value={field.value}
              onChange={field.onChange}
              onBlur={field.onBlur}
              invalid={!!errors.amount}
              describedBy="recurring-amount-message"
            />
          </FormField>
        )}
      />

      <Controller
        control={control}
        name="accountId"
        render={({ field }) => (
          <FormField
            id="recurring-account"
            label={type === "transfer" ? "Dari akun" : "Akun"}
            error={errors.accountId?.message}
          >
            <AccountPicker
              id="recurring-account"
              value={field.value}
              onChange={field.onChange}
              accountType="transaction"
              keep={rule?.accountId}
              invalid={!!errors.accountId}
              describedBy="recurring-account-message"
            />
          </FormField>
        )}
      />

      {type === "transfer" ? (
        <Controller
          control={control}
          name="toAccountId"
          render={({ field }) => (
            <RecurringDestinationField
              field={field}
              error={errors.toAccountId?.message}
              exclude={accountId || undefined}
              keep={rule?.toAccountId ?? undefined}
              invalid={!!errors.toAccountId}
            />
          )}
        />
      ) : (
        <Controller
          control={control}
          name="categoryId"
          render={({ field }) => (
            <RecurringCategoryField
              field={field}
              type={type as Exclude<RecurringType, "transfer">}
              error={errors.categoryId?.message}
              keep={rule?.categoryId ?? undefined}
              invalid={!!errors.categoryId}
            />
          )}
        />
      )}

      <Controller
        control={control}
        name="dayOfMonth"
        render={({ field }) => (
          <FormField
            id="recurring-day"
            label="Tanggal tiap bulan"
            error={errors.dayOfMonth?.message}
            hint={
              reschedulesMissed(rule, Number(dayOfMonth), today)
                ? "Aturan ini terlambat. Mengubah tanggal melewati kejadian yang tertinggal; jatuh tempo dihitung ulang dari hari ini."
                : "Bulan yang lebih pendek memakai hari terakhirnya."
            }
          >
            <DropdownMenu>
              <DropdownMenuTrigger
                id="recurring-day"
                aria-invalid={!!errors.dayOfMonth}
                aria-describedby="recurring-day-message"
                render={<Button variant="field" />}
                className="w-full"
              >
                {field.value ? (
                  `Tanggal ${field.value}`
                ) : (
                  <span className="font-normal text-muted-foreground">Pilih tanggal</span>
                )}
                <ChevronDownIcon className="size-4 text-muted-foreground" aria-hidden />
              </DropdownMenuTrigger>

              <DropdownMenuContent>
                <DropdownMenuRadioGroup
                  value={field.value ?? null}
                  onValueChange={field.onChange}
                  className="grid grid-cols-7 gap-0.5"
                >
                  {DAYS.map((day) => (
                    <DropdownMenuRadioItem
                      key={day}
                      value={day}
                      closeOnClick
                      aria-label={`Tanggal ${day}`}
                      variant="cell"
                    >
                      {day}
                    </DropdownMenuRadioItem>
                  ))}
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          </FormField>
        )}
      />

      {type === "income" && (
        <Controller
          control={control}
          name="isPayday"
          render={({ field }) => (
            <div className="flex flex-col gap-1">
              <Label htmlFor="recurring-payday" variant="row">
                Ini gaji saya
                <Switch
                  id="recurring-payday"
                  checked={!!field.value}
                  onCheckedChange={field.onChange}
                  aria-describedby="recurring-payday-message"
                />
              </Label>
              <p
                id="recurring-payday-message"
                className={
                  errors.isPayday ? "text-sm text-destructive" : "text-sm text-muted-foreground"
                }
              >
                {errors.isPayday?.message ??
                  paydayHint(!!isPayday, currentPayday, rule?.id) ??
                  "Dipakai untuk menghitung berapa yang bebas sampai gajian."}
              </p>
            </div>
          )}
        />
      )}
    </form>
  );
}

function RecurringDestinationField({
  field,
  error,
  exclude,
  keep,
  invalid,
}: {
  field: ControlledField;
  error?: string;
  exclude?: string;
  keep?: string;
  invalid: boolean;
}) {
  return (
    <FormField id="recurring-to-account" label="Ke akun aset" error={error}>
      <AccountPicker
        id="recurring-to-account"
        value={field.value ?? ""}
        onChange={field.onChange}
        exclude={exclude}
        accountType="asset"
        keep={keep}
        invalid={invalid}
        describedBy="recurring-to-account-message"
      />
    </FormField>
  );
}

function RecurringCategoryField({
  field,
  type,
  error,
  keep,
  invalid,
}: {
  field: ControlledField;
  type: Exclude<RecurringType, "transfer">;
  error?: string;
  keep?: string;
  invalid: boolean;
}) {
  return (
    <FormField id="recurring-category" label="Kategori" error={error}>
      <CategoryPicker
        key={type}
        id="recurring-category"
        kind={CATEGORY_KIND_FOR[type]}
        keep={keep}
        value={field.value ?? ""}
        onChange={field.onChange}
        invalid={invalid}
        describedBy="recurring-category-message"
      />
    </FormField>
  );
}
