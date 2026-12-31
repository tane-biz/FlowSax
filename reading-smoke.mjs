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
  await click("レッスン");
  await page.locator("dialog .line").nth(10).click();
  const seek = async (v) =>
    page.locator("input[type=range]").evaluate((el, val) => {
      Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        "value",
      ).set.call(el, val);
      el.dispatchEvent(new Event("input", { bubbles: true }));
    }, v);
  const visible = () =>
    page
      .locator(".bar")
      .evaluateAll((nodes) => nodes.map((n) => Number(n.dataset.measure)));
  for (const width of [1280, 800, 390, 360]) {
    await page.setViewportSize({ width, height: 900 });
    await click("五線譜");
    await seek(8);
    assert.deepEqual(await visible(), width > 620 ? [5, 6, 3, 4] : [3, 4]);
    assert.equal(await page.locator(".active").count(), 1);
    const y = (await page.locator(".transport").boundingBox()).y;
    if (!process.env.FLOWSAX_TEST_URL)
      await page.screenshot({
        path: "/tmp/sax" + width + ".png",
        fullPage: true,
      });
    await seek(63);
    assert.equal((await page.locator(".transport").boundingBox()).y, y);
    await press("リピート");
    assert.equal((await visible())[0], 1);
    await press("リピート");
    await click("カード");
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await seek(0);
  }
  await page.setViewportSize({ width: 1280, height: 960 });
  for (let i = 0; i < 16; i++) await press("テンポを上げる");
  await seek(7);
  await press("再生");
  await page.locator('[data-measure="3"] .active').waitFor();
  assert.deepEqual(await visible(), [5, 6, 3, 4]);
  await page.locator('[data-measure="5"] .active').waitFor();
  assert.deepEqual(await visible(), [5, 6, 7, 8]);
  await press("一時停止");
  await page.locator("[aria-label=反復区間]").selectOption("8");
  await press("リピート");
  await press("再生");
  await page.locator('[data-measure="16"] .active').waitFor();
  await page
    .locator(".badge")
    .getByText("あなたの番")
    .waitFor({ timeout: 6500 });
  await page.locator('[data-measure="16"] .active').waitFor();
  await page.locator('[data-measure="15"] .active').waitFor();
  assert.deepEqual(errors, []);
  console.log("2段の更新・途中再生・15〜16小節ループ OK");
} finally {
  await browser.close();
}
