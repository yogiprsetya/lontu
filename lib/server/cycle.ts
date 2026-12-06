import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { DEFAULT_CYCLE_START_DAY } from "@/lib/period";

/** The user's financial month start (SPEC-period); 1 (calendar month) when the row is gone. */
export async function cycleStartDayOf(userId: string): Promise<number> {
  const [row] = await db
    .select({ cycleStartDay: users.cycleStartDay })
    .from(users)
    .where(eq(users.id, userId));
  return row?.cycleStartDay ?? DEFAULT_CYCLE_START_DAY;
}
