import { chromium } from "playwright";
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
const page = await browser.newPage({ viewport: { width: 1360, height: 930 } });
page.on("pageerror", (e) => console.log("ERROR", e.message));
page.on("console", (m) => console.log(m.text().slice(0, 150)));
await page.goto("http://localhost:4173");
await page.waitForTimeout(450);
await page.screenshot({ path: "/tmp/ui.png" });
await page.setViewportSize({ width: 390, height: 844 });
await page.screenshot({ path: "/tmp/mobile.png", fullPage: true });
page.setDefaultTimeout(5000);
const click = (t) => page.getByText(t, { exact: true }).first().click();
const title = (t) => page.getByTitle(t, { exact: true }).click();
await click("吹き方ガイド");
await click("次へ");
await click("次へ");
await click("シを聴く");
await title("閉じる");
await click("五線譜");
await page.waitForTimeout(350);
await page.screenshot({ path: "/tmp/staff.png" });
await click("レッスン");
await page.locator("dialog .line").nth(8).click();
await page.selectOption('select[aria-label="反復区間"]', "2");
await title("お気に入り");
await click("練習を記録");
await click("もう一度");
await click("練習に戻る");
await page.reload();
await click("練習記録");
await page.locator(".history").first().click();
await title("再生");
await page.waitForTimeout(5000);
await title("一時停止");
console.log(await page.locator(".time").innerText());
await browser.close();
