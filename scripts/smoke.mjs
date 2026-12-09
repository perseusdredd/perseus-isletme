// Playwright duman testi. Kullanim: npm run build && npm start (3100) ; node scripts/smoke.mjs
import { chromium } from "playwright";
const base = process.env.BASE_URL ?? "http://localhost:3100";
const email = `smoke${Date.now()}@example.com`;
const br = await chromium.launch();
const out = [];
const ok = (n, c, d = "") => { out.push({ n, c, d }); console.log(c ? "OK  " : "FAIL", n, d); };
async function shots(page, name) {
  for (const w of [375, 1280]) {
    await page.setViewportSize({ width: w, height: 800 });
    await page.waitForTimeout(300);
    const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    await page.screenshot({ path: `shots/${name}-${w}.png`, fullPage: true });
    ok(`tasma yok ${name} ${w}px`, over <= 0, `fazla=${over}`);
  }
  await page.setViewportSize({ width: 1280, height: 800 });
}
const page = await br.newPage();
try {
  await page.goto(base + "/"); await shots(page, "landing");
  await page.goto(base + "/kayit"); await page.waitForLoadState("networkidle");
  await page.fill('input[name=name]', "Smoke Test");
  await page.fill('input[name=email]', email);
  await page.fill('input[name=password]', "sifre12345");
  await page.click("button");
  await page.waitForURL(/\/app/, { timeout: 30000 });
  ok("kayit -> panel", true, page.url());
  if (page.url().includes("onboarding") || await page.locator('input[name=category]').count()) {
    await page.fill('input[name=name]', "Test Kafe");
    await page.fill('input[name=category]', "kafe");
    await page.fill('input[name=city]', "Istanbul");
    await page.fill('textarea[name=description]', "Mahalle kafesi");
    await page.click("button:has-text('Kaydet')");
    await page.waitForTimeout(2500);
    ok("profil kaydi", true, page.url());
  }
  await page.goto(base + "/app/dashboard"); await shots(page, "dashboard");
  page.on("response", (r) => { if (r.status() >= 300 && !r.url().includes("_next")) console.log("  ", r.status(), r.url()); });
  await page.goto(base + "/app/inbox"); await page.waitForLoadState("networkidle");
  await page.click("text=Deneme mesajı üret");
  await page.waitForTimeout(3000);
  await page.reload(); await page.waitForLoadState("networkidle");
  const items = page.locator('main aside ul button');
  ok("mock mesaj geldi", (await items.count()) > 0, `liste=${await items.count()}`);
  await items.first().click(); await page.waitForTimeout(1500);
  await shots(page, "inbox");
  const approve = page.locator("button:visible", { hasText: /Onayla ve gönder|Düzenle ve gönder|Yanıt kutusuna al/ }).first();
  ok("taslak uretildi", (await approve.count()) > 0);
  if (await approve.count()) { await approve.click(); await page.waitForTimeout(2500); ok("onaylandi", true); }
  for (const p of ["kisiler", "ciraklik", "rapor", "ayarlar"]) {
    await page.goto(base + "/app/" + p); await page.waitForLoadState("networkidle");
    ok(`sayfa ${p}`, !(await page.locator("text=Application error").count()), page.url());
    await shots(page, p);
  }
  await page.goto(base + "/app/ciraklik");
  console.log((await page.innerText("main")).slice(0, 600));
} catch (e) { ok("istisna", false, String(e).slice(0, 1500)); await page.screenshot({ path: "shots/error.png" }).catch(() => {}); }
await br.close();
process.exit(out.some((o) => !o.c) ? 1 : 0);
