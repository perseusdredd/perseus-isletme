import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getBusiness } from "../../session";

export const dynamic = "force-dynamic";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const b = await getBusiness();
  if (!b) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });
  const { id } = await params;
  const c = await db.conversation.findFirst({
    where: { id, businessId: b.id },
    include: { channel: { select: { type: true, label: true } }, messages: { orderBy: { createdAt: "asc" } } },
  });
  if (!c) return NextResponse.json({ error: "Bulunamadi" }, { status: 404 });
  return NextResponse.json({
    id: c.id,
    contactName: c.contactName,
    subject: c.subject,
    channel: c.channel.type,
    channelLabel: c.channel.label,
    messages: c.messages.map((m) => ({
      id: m.id,
      direction: m.direction,
      status: m.status,
      body: m.body,
      rating: m.rating,
      createdAt: m.createdAt,
    })),
  });
}
