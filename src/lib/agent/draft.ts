import Anthropic from "@anthropic-ai/sdk";

export const AGENT_MODEL = "claude-sonnet-5-5";

export type DraftInput = {
  business: { name: string; category: string; city: string; description?: string | null; tone: string; phone?: string | null };
  channel: "MOCK" | "INSTAGRAM" | "GOOGLE";
  contactName: string;
  subject?: string | null;
  /** Eskiden yeniye; son gelen kayit cevaplanacak mesajdir. */
  thread: { inbound: boolean; body: string; rating?: number | null }[];
};

export type DraftResult = { text: string; source: "claude" | "mock" };

const TONES: Record<string, string> = {
  samimi: "samimi, sicak ve icten",
  resmi: "resmi, saygili ve profesyonel",
  eglenceli: "neseli, enerjik ve esprili ama saygili",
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
  const body = (last?.body ?? "").toLocaleLowerCase("tr-TR");
  const rating = last?.rating ?? null;

  if (rating != null) {
    if (rating >= 4)
      return formal
        ? `${hi}, degerli yorumunuz icin tesekkur ederiz. Sizi tekrar agirlamaktan memnuniyet duyariz.\n${bye}`
        : `${hi}, guzel yorumun icin cok tesekkur ederiz! Seni tekrar aramizda gormek isteriz.\n${bye}`;
    if (rating === 3)
      return `${hi}, geri bildiriminiz icin tesekkur ederiz. Deneyiminizi daha iyi yapmak icin neleri gelistirebiliriz? Duzeltmek isteriz.\n${bye}`;
    return `${hi}, yasadiginiz olumsuz deneyim icin cok uzgunuz. Durumu duzeltmek isteriz, ${i.business.phone ? `bize ${i.business.phone} numarasindan` : "bize mesaj yoluyla"} ulasirsaniz hemen ilgilenelim.\n${bye}`;
  }
  if (/saat|acik|kapan/.test(body)) return `${hi}, calisma saatlerimizi size hemen iletelim. Baska bir sorunuz olursa yazabilirsiniz.\n${bye}`;
  if (/rezervasyon|randevu/.test(body)) return `${hi}, rezervasyon icin gun ve saat bilgisini yazarsaniz ayarlayalim.\n${bye}`;
  if (/fiyat|ucret|liste/.test(body)) return `${hi}, guncel fiyat bilgisini size iletiyoruz. Merak ettiginiz urun varsa yazabilirsiniz.\n${bye}`;
  if (/kargo|teslimat|gonder/.test(body)) return `${hi}, teslimat secenekleri konusunda size yardimci olalim. Adresinizi yazar misiniz?\n${bye}`;
  if (/tesekkur|sag ?ol/.test(body)) return `${hi}, bize yazdiginiz icin biz tesekkur ederiz! Her zaman bekleriz.\n${bye}`;
  return `${hi}, mesajiniz icin tesekkur ederiz. En kisa surede size donecegiz.\n${bye}`;
}

function systemPrompt(i: DraftInput) {
  const b = i.business;
  const kanal =
    i.channel === "GOOGLE" ? "Google yorumu yaniti (herkese acik)" : i.channel === "INSTAGRAM" ? "Instagram DM" : "Genel mesaj";
  return [
    `Sen "${b.name}" isletmesinin (${b.category}, ${b.city}) musteri iletisimi asistanisin.`,
    b.description ? `Isletme hakkinda: ${b.description}` : "",
    `Ton: ${toneText(b.tone)}.`,
    `Kanal: ${kanal}.`,
    "Kurallar: Turkce yaz. Kisa tut (en fazla 4 cumle). Bilmedigin saat, fiyat, adres, kampanya gibi bilgileri UYDURMA; bilgi gerekiyorsa musteriden ayrinti iste veya isletmenin donecegini soyle. Olumsuz yorumda ozur dile ve cozum icin iletisime davet et. Sadece yanit metnini yaz, aciklama veya tirnak ekleme.",
    b.phone ? `Isletme telefonu: ${b.phone}` : "",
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
  if (out[0]?.role === "assistant") out.unshift({ role: "user", content: `(${i.contactName} ile konusma basladi)` });
  if (out.length === 0 || out[out.length - 1].role !== "user") out.push({ role: "user", content: "(yanit bekliyor)" });
  return out;
}

export async function generateDraft(i: DraftInput): Promise<DraftResult> {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return { text: mockDraft(i), source: "mock" };
  try {
    const client = new Anthropic({ apiKey: key });
    const res = await client.messages.create({
      model: AGENT_MODEL,
      max_tokens: 400,
      system: systemPrompt(i),
      messages: toMessages(i),
    });
    const text = res.content
      .map((c) => (c.type === "text" ? c.text : ""))
      .join("")
      .trim();
    if (!text) throw new Error("bos yanit");
    return { text, source: "claude" };
  } catch (e) {
    console.error("[agent] Claude hatasi, sahte yanita dusuldu:", e instanceof Error ? e.message : e);
    return { text: mockDraft(i), source: "mock" };
  }
}
