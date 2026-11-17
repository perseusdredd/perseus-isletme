import { NextResponse } from "next/server";
import { z } from "zod";
import { decideTask } from "@/lib/agent/process";
import { getBusiness } from "../../session";

const schema = z.object({
  action: z.enum(["approve", "reject"]),
  body: z.string().trim().max(4000).optional(),
});

/** POST /api/inbox/tasks/{id}  { action: "approve" | "reject", body?: duzenlenmis metin } */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const b = await getBusiness();
  if (!b) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });
  const p = schema.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "Geçersiz istek" }, { status: 400 });
  const { id } = await params;
  const r = await decideTask(b.id, id, p.data.action, p.data.body);
  if (!r.ok) return NextResponse.json({ error: r.error }, { status: r.status });
  return NextResponse.json(r);
}
