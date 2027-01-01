import { chromium } from "playwright";
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
const page = await browser.newPage({ viewport: { width: 1360, height: 930 } });
page.on("pageerror", (e) => console.log("ERROR", e.message));
page.on("console", (m) => console.log(m.text().slice(0, 150)));
await page.goto(process.env.FLOWSAX_TEST_URL || "http://localhost:4173");
await page.waitForTimeout(450);
await page.screenshot({ path: "/tmp/ui.png" });
await page.setViewportSize({ width: 390, height: 844 });
await page.screenshot({ path: "/tmp/mobile.png", fullPage: true });
page.setDefaultTimeout(2000);
const click = (t) => page.getByText(t, { exact: true }).first().click();
const title = (t) => page.getByTitle(t, { exact: true }).click();
await click("10分練習");
await click("5分");
await click("最初から始める");
await page.waitForTimeout(13500);
await title("一時停止");
await page.screenshot({ path: "/tmp/course.png" });
console.log(await page.locator(".course").innerText());
await title("再生");
await page.waitForTimeout(2000);
await click("ここまで");
await click("音が出た");
await title("閉じる");
await browser.close();
