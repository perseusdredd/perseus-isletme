import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getBusiness } from "../session";

export const dynamic = "force-dynamic";

/** GET /api/inbox/tasks?conversationId=... : konusmadaki en son ajan gorevi (taslak). */
export async function GET(req: Request) {
  const b = await getBusiness();
  if (!b) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });
  const conversationId = new URL(req.url).searchParams.get("conversationId");
  if (!conversationId) return NextResponse.json({ error: "conversationId gerekli" }, { status: 400 });
  const task = await db.agentTask.findFirst({
    where: { businessId: b.id, message: { conversationId } },
    orderBy: { createdAt: "desc" },
    include: { approval: true, module: { select: { type: true, level: true } } },
  });
  if (!task) return NextResponse.json({ task: null });
  return NextResponse.json({
    task: {
      id: task.id,
      status: task.status,
      draft: task.draft,
      note: task.note,
      levelAtTime: task.levelAtTime,
      currentLevel: task.module.level,
      approval: task.approval?.status ?? null,
      createdAt: task.createdAt,
    },
  });
}
