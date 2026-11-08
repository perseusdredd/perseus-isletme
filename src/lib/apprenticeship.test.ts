import { test } from "node:test";
import assert from "node:assert/strict";
import {
  clampLevel, maxLevelFor, planAction, matchesAutoRule, isSensitive, evaluateLevel, rates, applyPromotion,
  type Outcome,
} from "./apprenticeship";

const rep = (o: Outcome, n: number): Outcome[] => Array(n).fill(o);

test("reklam modulu en fazla seviye 2", () => {
  assert.equal(maxLevelFor("ADS"), 2);
  assert.equal(clampLevel("ADS", 4), 2);
  assert.equal(applyPromotion("ADS", 2), 2);
  assert.equal(clampLevel("REVIEWS", 9), 4);
  assert.equal(clampLevel("REVIEWS", 0), 1);
});

test("seviye 1: gonderim yok, sadece oneri", () => {
  assert.equal(planAction(1, { channel: "GOOGLE", rating: 5, body: "Harika" }), "suggest");
});

test("seviye 2: her sey onaya gider", () => {
  assert.equal(planAction(2, { channel: "GOOGLE", rating: 5, body: "Harika" }), "approval");
});

test("seviye 3: 4-5 yildiz otomatik, dusuk puan onaya", () => {
  assert.equal(planAction(3, { channel: "GOOGLE", rating: 5, body: "Cok guzel" }), "auto");
  assert.equal(planAction(3, { channel: "GOOGLE", rating: 4, body: "Iyi" }), "auto");
  assert.equal(planAction(3, { channel: "GOOGLE", rating: 3, body: "Idare eder" }), "approval");
  assert.equal(planAction(3, { channel: "GOOGLE", rating: 1, body: "Berbat" }), "approval");
});

test("seviye 3: hassas kelime iceren 5 yildiz bile onaya gider", () => {
  assert.equal(planAction(3, { channel: "GOOGLE", rating: 5, body: "Iade istiyorum ama yine de guzel" }), "approval");
  assert.ok(isSensitive("AVUKATIMA danisacagim"));
  assert.ok(isSensitive("Alerji yaptı"));
  assert.ok(!isSensitive("Cok lezzetli"));
});

test("seviye 3: puansiz DM otomatik gitmez", () => {
  assert.equal(planAction(3, { channel: "INSTAGRAM", body: "Tesekkurler" }), "approval");
});

test("seviye 4: 3 yildiz ve tesekkur DM otomatik, soru DM onaya", () => {
  assert.equal(planAction(4, { channel: "GOOGLE", rating: 3, body: "Fena degil" }), "auto");
  assert.equal(planAction(4, { channel: "GOOGLE", rating: 2, body: "Kotu" }), "approval");
  assert.equal(planAction(4, { channel: "INSTAGRAM", body: "Tesekkurler!" }), "auto");
  assert.equal(planAction(4, { channel: "INSTAGRAM", body: "Pazar acik misiniz?" }), "approval");
  assert.equal(matchesAutoRule(2, { channel: "GOOGLE", rating: 5, body: "x" }), false);
});

test("yuksek onay orani yukselme onerir", () => {
  const d = evaluateLevel({ type: "REVIEWS", level: 2, outcomes: rep("approved", 10) });
  assert.equal(d.kind, "promote");
  assert.equal(d.kind === "promote" && d.toLevel, 3);
});

test("az veri ile yukselme onerilmez", () => {
  const d = evaluateLevel({ type: "REVIEWS", level: 2, outcomes: rep("approved", 6) });
  assert.equal(d.kind, "none");
});

test("onay orani esigin altindaysa yukselme yok", () => {
  const o: Outcome[] = [...rep("approved", 8), ...rep("rejected", 2)];
  assert.equal(evaluateLevel({ type: "REVIEWS", level: 2, outcomes: o }).kind, "none");
});

test("cok reddedilen bir basamak dusurur", () => {
  const o: Outcome[] = [...rep("approved", 3), ...rep("rejected", 3)];
  const d = evaluateLevel({ type: "REVIEWS", level: 3, outcomes: o });
  assert.equal(d.kind, "demote");
  assert.equal(d.kind === "demote" && d.toLevel, 2);
});

test("hata da dusurur", () => {
  const d = evaluateLevel({ type: "REVIEWS", level: 3, outcomes: rep("failed", 5) });
  assert.equal(d.kind, "demote");
});

test("seviye 1'den daha asagi dusmez", () => {
  const d = evaluateLevel({ type: "REVIEWS", level: 1, outcomes: rep("rejected", 8) });
  assert.equal(d.kind, "none");
});

test("seviye 4'e cikmak icin rapor denetimi gerekir", () => {
  const o = rep("approved", 10);
  assert.equal(evaluateLevel({ type: "REVIEWS", level: 3, outcomes: o }).kind, "none");
  assert.equal(evaluateLevel({ type: "REVIEWS", level: 3, outcomes: o, reportReviewed: true }).kind, "promote");
});

test("reklam seviye 2'de yukselme onerisi yok", () => {
  assert.equal(evaluateLevel({ type: "ADS", level: 2, outcomes: rep("approved", 10) }).kind, "none");
});

test("pencere sadece son 10 sonucu sayar", () => {
  const o: Outcome[] = [...rep("rejected", 20), ...rep("approved", 10)];
  const r = rates(o);
  assert.equal(r.n, 10);
  assert.equal(r.approvalRate, 1);
  assert.equal(evaluateLevel({ type: "REVIEWS", level: 1, outcomes: o }).kind, "promote");
});
