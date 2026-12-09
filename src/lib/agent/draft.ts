import { clientFor, recordUsage } from "./ai";

export const AGENT_MODEL = "claude-sonnet-5-5";

export type DraftInput = {
  business: { name: string; category: string; city: string; description?: string | null; tone: string; phone?: string | null };
  channel: "MOCK" | "INSTAGRAM" | "GOOGLE" | "WHATSAPP";
  contactName: string;
  subject?: string | null;
  /** Eskiden yeniye; son gelen kayit cevaplanacak mesajdir. */
  thread: { inbound: boolean; body: string; rating?: number | null }[];
  /** Kisi hafizasi (lib/contacts.ts memoryText). Bos olabilir. */
  memory?: string;
  /** Anahtar secimi ve kullanim kaydi icin. */
  businessId?: string;
};

export type DraftResult = { text: string; source: "claude" | "mock" };

const TONES: Record<string, string> = {
  samimi: "samimi, sıcak ve içten",
  resmi: "resmi, saygılı ve profesyonel",
  eglenceli: "neşeli, enerjik ve esprili ama saygılı",
  profesyonel: "profesyonel, net ve kibar",
};

function toneText(tone: string) {
  return TONES[tone.toLowerCase()] ?? tone;
}

function firstName(n: string) {
  return n.trim().split(/\s+/)[0] || "";
}

/** Anahtar yokken kullanilan deterministik yanit: ayni girdi her zaman ayni cikti. */
export function mockDraft(i: DraftInput): string {
  const last = [...i.thread].reverse().find((m) => m.inbound);
  const name = firstName(i.contactName);
  const hi = name ? `Merhaba ${name}` : "Merhaba";
  const bye = `${i.business.name} ekibi`;
  const formal = i.business.tone.toLowerCase() === "resmi";
  const TR_ASCII: Record<string, string> = { "ç": "c", "ğ": "g", "ı": "i", "ö": "o", "ş": "s", "ü": "u" };
  const body = (last?.body ?? "").toLocaleLowerCase("tr-TR").replace(/[çğıöşü]/g, (c) => TR_ASCII[c]).replace(/\u0307/g, "");
  const rating = last?.rating ?? null;

  if (rating != null) {
    if (rating >= 4)
      return formal
        ? `${hi}, değerli yorumunuz için teşekkür ederiz. Sizi tekrar ağırlamaktan memnuniyet duyarız.\n${bye}`
        : `${hi}, güzel yorumun için çok teşekkür ederiz! Seni tekrar aramızda görmek isteriz.\n${bye}`;
    if (rating === 3)
      return `${hi}, geri bildiriminiz için teşekkür ederiz. Deneyiminizi daha iyi yapmak için neleri geliştirebiliriz? Düzeltmek isteriz.\n${bye}`;
    return `${hi}, yaşadığınız olumsuz deneyim için çok üzgünüz. Durumu düzeltmek isteriz, ${i.business.phone ? `bize ${i.business.phone} numarasından` : "bize mesaj yoluyla"} ulaşırsanız hemen ilgilenelim.\n${bye}`;
  }
  if (/saat|acik|kapan/.test(body)) return `${hi}, çalışma saatlerimizi size hemen iletelim. Başka bir sorunuz olursa yazabilirsiniz.\n${bye}`;
  if (/rezervasyon|randevu/.test(body)) return `${hi}, rezervasyon için gün ve saat bilgisini yazarsanız ayarlayalım.\n${bye}`;
  if (/fiyat|ucret|liste/.test(body)) return `${hi}, güncel fiyat bilgisini size iletiyoruz. Merak ettiğiniz ürün varsa yazabilirsiniz.\n${bye}`;
  if (/kargo|teslimat|gonder/.test(body)) return `${hi}, teslimat seçenekleri konusunda size yardımcı olalım. Adresinizi yazar mısınız?\n${bye}`;
  if (/tesekkur|sag ?ol/.test(body)) return `${hi}, bize yazdığınız için biz teşekkür ederiz! Her zaman bekleriz.\n${bye}`;
  return `${hi}, mesajınız için teşekkür ederiz. En kısa sürede size döneceğiz.\n${bye}`;
}

function systemPrompt(i: DraftInput) {
  const b = i.business;
  const kanal =
    i.channel === "GOOGLE" ? "Google yorumu yanıtı (herkese açık)" : i.channel === "INSTAGRAM" ? "Instagram DM" : i.channel === "WHATSAPP" ? "WhatsApp mesajı" : "Genel mesaj";
  return [
    `Sen "${b.name}" işletmesinin (${b.category}, ${b.city}) müşteri iletişimi asistanısın.`,
    b.description ? `İşletme hakkında: ${b.description}` : "",
    `Ton: ${toneText(b.tone)}.`,
    `Kanal: ${kanal}.`,
    "Kurallar: Türkçe yaz. Kısa tut (en fazla 4 cümle). Bilmediğin saat, fiyat, adres, kampanya gibi bilgileri UYDURMA; bilgi gerekiyorsa müşteriden ayrıntı iste veya işletmenin döneceğini söyle. Olumsuz yorumda özür dile ve çözüm için iletişime davet et. Sadece yanıt metnini yaz, açıklama veya tırnak ekleme.",
    b.phone ? `İşletme telefonu: ${b.phone}` : "",
    i.memory
      ? `Bu kişi hakkında daha önce öğrenilenler (cevabı buna göre kişiselleştir; hitap ve uzunluk tercihine uy, istemediği şeyi önerme; bilgileri kişiye sayıp dökme):\n${i.memory}`
      : "",
  ]
    .filter(Boolean)
    .join("\n");
}

function toMessages(i: DraftInput): { role: "user" | "assistant"; content: string }[] {
  const out: { role: "user" | "assistant"; content: string }[] = [];
  for (const m of i.thread.slice(-10)) {
    const role = m.inbound ? "user" : "assistant";
    const text = (m.rating != null ? `[${m.rating}/5 yildiz] ` : "") + m.body;
    const prev = out[out.length - 1];
    if (prev && prev.role === role) prev.content += `\n${text}`;
    else out.push({ role, content: text });
  }
  if (out[0]?.role === "assistant") out.unshift({ role: "user", content: `(${i.contactName} ile konuşma başladı)` });
  if (out.length === 0 || out[out.length - 1].role !== "user") out.push({ role: "user", content: "(yanıt bekliyor)" });
  return out;
}

export async function generateDraft(i: DraftInput): Promise<DraftResult> {
  const ai = await clientFor(i.businessId);
  if (!ai) return { text: mockDraft(i), source: "mock" };
  try {
    const res = await ai.client.messages.create({
      model: AGENT_MODEL,
      max_tokens: 400,
      system: systemPrompt(i),
      messages: toMessages(i),
    });
    await recordUsage(i.businessId, "DRAFT", AGENT_MODEL, ai.source, res.usage);
    const text = res.content
      .map((c) => (c.type === "text" ? c.text : ""))
      .join("")
      .trim();
    if (!text) throw new Error("boş yanıt");
    return { text, source: "claude" };
  } catch (e) {
    console.error("[agent] Claude hatası, sahte yanıta düşüldü:", e instanceof Error ? e.message : e);
    return { text: mockDraft(i), source: "mock" };
  }
}
