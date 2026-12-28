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
  await page.goto("http://localhost:4173");
  for (const width of [360, 390, 760, 1280]) {
    await page.setViewportSize({ width, height: 880 });
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
  }
  const press = (title) => page.getByTitle(title, { exact: true }).click();
  for (let i = 0; i < 16; i++) await press("テンポを上げる");
  await press("再生");
  for (const text of ["お手本", "あなたの番"]) {
    await page.locator(".badge").getByText(text).waitFor({ timeout: 9000 });
    console.log(text);
  }
  await page.locator("dialog").waitFor({ timeout: 6000 });
  await page.getByText("伴奏に入れた", { exact: true }).click();
  await page.reload();
  await page.getByText("練習記録", { exact: true }).click();
  await page.locator(".history").waitFor({ timeout: 2500 });
  assert.deepEqual(errors, []);
  console.log("ok");
} finally {
  await browser.close();
}
