import {
  badRequest,
  fieldError,
  invalidJson,
  transactionChanged,
  transactionNotEditable,
  transactionNotFound,
} from "@/lib/api/errors";
import { withAuth } from "@/lib/api/with-auth";
import { splitTransaction } from "@/lib/server/transactions";

export const POST = withAuth<{ id: string }>(async (req, { userId, params }) => {
  const body = await req.json().catch(() => undefined);
  if (body === undefined) return invalidJson();

  const result = await splitTransaction(userId, params.id, body);
  if ("notFound" in result) return transactionNotFound();
  if ("notEditable" in result) return transactionNotEditable();
  if ("changed" in result) return transactionChanged();
  if ("validation" in result) return badRequest(result.validation);
  if ("invalid" in result) return fieldError(result.invalid.field, result.invalid.message);
  return Response.json(result.transaction, { status: 201 });
});
