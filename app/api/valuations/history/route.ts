import { accountNotFound, badRequest } from "@/lib/api/errors";
import { withAuth } from "@/lib/api/with-auth";
import { todayInJakarta } from "@/lib/date";
import { assetHistoryQuerySchema } from "@/lib/schemas/asset-history";
import { cycleStartDayOf } from "@/lib/server/cycle";
import { assetHistory } from "@/lib/server/queries/asset-history";

export const GET = withAuth(async (req, { userId }) => {
  const parsed = assetHistoryQuerySchema.safeParse(
    Object.fromEntries(new URL(req.url).searchParams),
  );
  if (!parsed.success) return badRequest(parsed.error);

  const { range, accountId = null } = parsed.data;
  const cycleStartDay = await cycleStartDayOf(userId);
  const history = await assetHistory(userId, {
    range,
    accountId,
    today: todayInJakarta(),
    cycleStartDay,
  });
  return history ? Response.json(history) : accountNotFound();
});
