import { handlePublicCancel } from "@/lib/booking/public-actions";

export const runtime = "nodejs";

export async function POST(request: Request) {
  return handlePublicCancel(request);
}
