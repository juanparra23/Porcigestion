import { completeTask } from "@/backend/modules/calendar/controller/calendar";
export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  return completeTask(request, id);
}
