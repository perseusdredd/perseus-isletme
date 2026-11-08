import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getBusiness } from "../session";

export const dynamic = "force-dynamic";

export async function GET() {
  const b = await getBusiness();
  if (!b) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });
  const rows = await db.conversation.findMany({
    where: { businessId: b.id },
    orderBy: { lastMessageAt: "desc" },
    take: 100,
    include: {
      channel: { select: { type: true, label: true } },
      messages: { orderBy: { createdAt: "desc" }, take: 1 },
    },
  });
  return NextResponse.json({
    conversations: rows.map((c) => {
      const last = c.messages[0];
      return {
        id: c.id,
        contactName: c.contactName,
        subject: c.subject,
        channel: c.channel.type,
        channelLabel: c.channel.label,
        lastMessageAt: c.lastMessageAt,
        preview: last?.body.slice(0, 90) ?? "",
        lastDirection: last?.direction ?? null,
        lastInboundAt: last?.direction === "INBOUND" ? last.createdAt : null,
        rating: last?.rating ?? null,
      };
    }),
  });
}
