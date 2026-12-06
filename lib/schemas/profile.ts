import { z } from "zod";

export const profileSchema = z
  .object({
    displayName: z.string().trim().min(1, "Nama wajib diisi").max(80, "Maksimal 80 karakter"),
    phone: z.string().trim().max(32, "Maksimal 32 karakter").nullable(),
    location: z.string().trim().max(100, "Maksimal 100 karakter").nullable(),
    currency: z.literal("IDR", "Saat ini hanya IDR"),
    // The financial month starts on this day (SPEC-period). 1 keeps the calendar month.
    cycleStartDay: z
      .int("Tanggal awal tidak valid")
      .min(1, "Minimal tanggal 1")
      .max(31, "Maksimal tanggal 31"),
  })
  .partial();

export type ProfileInput = z.infer<typeof profileSchema>;

export type Profile = {
  id: string;
  email: string;
  displayName: string | null;
  image: string | null;
  phone: string | null;
  location: string | null;
  currency: string;
  cycleStartDay: number;
};
