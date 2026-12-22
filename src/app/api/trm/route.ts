import type { NextRequest } from "next/server";
import { isIsoDate } from "@/lib/dates";
import { getUser } from "@/lib/supabase/server";
import { getTrm } from "@/lib/trm";

/** TRM de una fecha, para mostrarla mientras se registra una compra en dólares. */
export async function GET(request: NextRequest) {
  if (!(await getUser())) return new Response(null, { status: 401 });
  const date = request.nextUrl.searchParams.get("date") ?? "";
  if (!isIsoDate(date)) return new Response(null, { status: 400 });
  return Response.json({ rate: await getTrm(date) }, { headers: { "Cache-Control": "private, max-age=3600" } });
}
