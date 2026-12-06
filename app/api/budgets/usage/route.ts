import { badRequest, fieldError } from "@/lib/api/errors";
import { withAuth } from "@/lib/api/with-auth";
import { todayInJakarta } from "@/lib/date";
import { periodOfDate } from "@/lib/period";
import { budgetUsageQuerySchema } from "@/lib/schemas/budget-usage";
import { cycleStartDayOf } from "@/lib/server/cycle";
import { budgetUsage } from "@/lib/server/queries/budget-usage";

export const GET = withAuth(async (req, { userId }) => {
  const parsed = budgetUsageQuerySchema.safeParse(
    Object.fromEntries(new URL(req.url).searchParams),
  );
  if (!parsed.success) return badRequest(parsed.error);

  const cycleStartDay = await cycleStartDayOf(userId);
  // The schema checks the format only; the ceiling follows the user's cycle, not the calendar.
  if (parsed.data.period > periodOfDate(todayInJakarta(), cycleStartDay))
    return fieldError("period", "Periode maksimal bulan ini");

  return Response.json(await budgetUsage(userId, parsed.data.period, cycleStartDay));
});
