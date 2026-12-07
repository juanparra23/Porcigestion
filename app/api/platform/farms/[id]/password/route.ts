import { resetOwnerPassword } from "@/backend/modules/platform/controller/platform";
export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  return resetOwnerPassword(request, (await context.params).id);
}
