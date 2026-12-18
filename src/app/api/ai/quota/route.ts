import { NextResponse } from "next/server";
import { getUser } from "@/lib/auth/actions";
import { getUserAiQuotaSnapshot } from "@/lib/ai/quota";

export async function GET(): Promise<NextResponse> {
  const user = await getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const snapshot = await getUserAiQuotaSnapshot(user.id);
  return NextResponse.json(snapshot, {
    headers: { "Cache-Control": "no-store" },
  });
}
