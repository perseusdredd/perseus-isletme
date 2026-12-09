import test from "node:test";
import assert from "node:assert/strict";
import { contactKeyFor, memoryText } from "./contacts";
import { buildLearnPrompt, sanitizeLearn } from "./agent/learn";

test("kişi anahtarı: IG/WA gönderen kimliği, diğerleri ad", () => {
  assert.equal(contactKeyFor("INSTAGRAM", "1789", "Zeynep A."), "1789");
  assert.equal(contactKeyFor("WHATSAPP", "90532", "Ali"), "90532");
  assert.equal(contactKeyFor("GOOGLE", "rev-1", "  Zeynep A. "), "ad:zeynep a.");
  assert.equal(contactKeyFor("GOOGLE", null, "İLKER Işık"), "ad:ilker ışık");
  assert.equal(contactKeyFor("INSTAGRAM", null, "Ece"), "ad:ece");
});

test("hafıza metni türe göre gruplanır, boşsa boş", () => {
  assert.equal(memoryText([]), "");
  const t = memoryText([
    { kind: "LIKE", label: null, text: "Cam kenarı masa" },
    { kind: "STYLE", label: "Hitap", text: "“Sen”, samimi" },
    { kind: "DISLIKE", label: null, text: "Kampanya mesajı" },
  ]);
  assert.match(t, /^Nasıl cevap sever:\n- Hitap: “Sen”, samimi\nSever:\n- Cam kenarı masa\nSevmez \/ istemez:\n- Kampanya mesajı$/);
});

test("öğrenme çıktısı süzülür: tekrar, boş metin, kullanıcı notu silme, sınır", () => {
  const existing = [
    { id: "n1", kind: "LIKE", label: null, text: "Cam kenarı masa", origin: "AI" },
    { id: "n2", kind: "DISLIKE", label: null, text: "Kampanya", origin: "USER" },
  ];
  const out = sanitizeLearn(
    {
      add: [
        { kind: "LIKE", label: "yok sayılır", text: "cam kenarı masa", evidence: null },
        { kind: "LIKE", label: null, text: "   ", evidence: null },
        { kind: "STYLE", label: "Hitap", text: "Sen diye yazılmayı sever", evidence: "selam kanka" },
        { kind: "LIKE", label: null, text: "Yulaf sütü", evidence: null },
        { kind: "CAUTION", label: null, text: "Bekletildi, 3 yıldız", evidence: null },
        { kind: "LIKE", label: null, text: "Fazladan", evidence: null },
      ],
      remove: ["n1", "n2", "yok"],
    },
    existing,
  );
  assert.deepEqual(out.remove, ["n1"]);
  assert.equal(out.add.length, 3);
  assert.deepEqual(out.add.map((a) => a.text), ["Sen diye yazılmayı sever", "Yulaf sütü", "Bekletildi, 3 yıldız"]);
  assert.equal(out.add[0].label, "Hitap");
  assert.equal(out.add[1].label, null);
});

test("öğrenme istemi yazışmayı ve notları içerir", () => {
  const p = buildLearnPrompt(
    "Zeynep",
    [{ id: "n1", kind: "LIKE", label: null, text: "Latte", origin: "AI" }],
    [{ id: "m1", inbound: true, body: "Yarın yer var mı?", rating: null, at: new Date(), channel: "Instagram" }],
  );
  assert.match(p, /\[AI\] id=n1 LIKE: Latte/);
  assert.match(p, /Zeynep \[Instagram\]: Yarın yer var mı\?/);
});
