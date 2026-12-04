import { handlePublicReschedule } from "@/lib/booking/public-actions";

export const runtime = "nodejs";

export async function POST(request: Request) {
  return handlePublicReschedule(request);
}
