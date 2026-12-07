import { reviewOperation } from "@/backend/modules/records/controller/records";
export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  return reviewOperation(request, (await context.params).id);
}
