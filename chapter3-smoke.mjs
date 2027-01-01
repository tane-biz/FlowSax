import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(process.env.FLOWSAX_TEST_URL || "http://localhost:4173");
  page.setDefaultTimeout(5000);
  const click = (t) => page.getByText(t, { exact: true }).first().click();
  const press = (t) => page.getByTitle(t, { exact: true }).click();
  const select = async (number) => {
    await click("レッスン");
    await page
      .locator("dialog .line")
      .nth(number - 1)
      .click();
  };
  const shot = async (name) => {
    if (process.env.CAPTURE)
      await page.screenshot({ path: "/tmp/" + name + ".png", fullPage: true });
  };
  await select(12);
  await page.getByTitle("ドを聴く").first().click();
  assert.equal(
    await page.locator('.diagram circle[fill="#beacff"]').count(),
    1,
  );
  assert.equal(
    await page.locator('.diagram circle[fill="#beacff"]').getAttribute("cy"),
    "62",
  );
  await click("五線譜");
  await select(14);
  assert.equal(
    await page.locator(".thumb").getAttribute("data-pressed"),
    "false",
  );
  await page.getByTitle("レ↑を聴く").first().click();
  assert.equal(
    await page.locator(".thumb").getAttribute("data-pressed"),
    "true",
  );
  await shot("d5");
  await click("運指のみ");
  assert.equal(await page.locator(".note small").first().innerText(), "");
  await click("五線譜のみ");
  assert.equal(await page.locator(".side").count(), 0);
  await page.reload();
  assert.equal(await page.locator(".scoreOnly").count(), 1);
  await click("音名＋運指");
  await select(17);
  await page.locator(".assignment button").nth(1).click();
  for (const width of [320, 360, 390, 768, 850, 1280]) {
    await page.setViewportSize({ width, height: 950 });
    await page.waitForTimeout(250);
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      String(width),
    );
    await shot("l17-" + width);
  }
  await click("練習のコツ");
  await press("閉じる");
  await click("10分練習");
  await click("15分");
  await click("最後は五線譜だけで挑戦");
  await shot("timer");
  await click("最初から始める");
  await page.waitForTimeout(1400);
  assert.match(await page.locator(".course").innerText(), /14:5/);
  await press("一時停止");
  await press("最初に戻る");
  await select(13);
  await page.locator(".assignment button").nth(1).click();
  await page.locator('select[aria-label="反復区間"]').selectOption("2");
  await page.locator(".assignment button").first().click();
  assert.equal(await page.locator(".bar").count(), 2);
  assert.deepEqual(errors, []);
  console.log("第3章の運指、譜読み補助、課題切替、タイマー OK");
} finally {
  await browser.close();
}
