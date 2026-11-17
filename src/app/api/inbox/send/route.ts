import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { getConnector } from "@/lib/connectors";
import { getBusiness } from "../session";

const schema = z.object({ conversationId: z.string().min(1), body: z.string().trim().min(1).max(4000) });

export async function POST(req: Request) {
  const b = await getBusiness();
  if (!b) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });
  const p = schema.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "Geçersiz istek" }, { status: 400 });
  const conv = await db.conversation.findFirst({
    where: { id: p.data.conversationId, businessId: b.id },
    include: { channel: true },
  });
  if (!conv) return NextResponse.json({ error: "Bulunamadi" }, { status: 404 });
  const res = await getConnector(conv.channel.type).sendMessage(conv.channel, conv, p.data.body);
  if (!res.ok) return NextResponse.json({ error: res.error ?? "Gonderilemedi" }, { status: 502 });
  const msg = await db.message.create({
    data: { conversationId: conv.id, direction: "OUTBOUND", status: "SENT", body: p.data.body },
  });
  await db.conversation.update({ where: { id: conv.id }, data: { lastMessageAt: msg.createdAt } });
  return NextResponse.json({ ok: true, id: msg.id });
}
