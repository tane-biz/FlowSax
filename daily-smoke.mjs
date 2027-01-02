import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const p = await browser.newPage({ timezoneId: "Asia/Tokyo" });
  p.setDefaultTimeout(4500);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.clock.setFixedTime(new Date("2026-04-01T03:00:00Z"));
  await p.goto(process.env.FLOWSAX_TEST_URL || "http://127.0.0.1:4196");
  const click = (t) => p.getByText(t, { exact: true }).first().click();
  const today = () => p.locator(".dailyLink").click();
  const close = () => p.getByTitle("閉じる").click();
  const row = (n) => p.locator(".dailyTask").nth(n);
  const shot = async (n) => {
    if (process.env.CAPTURE)
      await p.screenshot({ path: "/tmp/" + n + ".png", fullPage: true });
  };
  await today();
  await p.getByLabel("練習済みの範囲").selectOption("13");
  await click("反映する");
  assert.match(await row(1).innerText(), /L13/);
  await shot("daily");
  await p.setViewportSize({ width: 360, height: 850 });
  await shot("dayphone");
  await click("10分");
  await row(0).click();
  await p.locator(".quick").click();
  await row(1).click();
  await p.locator(".quick").click();
  await p.locator(".course").waitFor();
  await click("ここまで");
  await shot("grades");
  await p.locator(".grade").first().click();
  await p.getByText(/次の復習.*2026\/04\/02/).waitFor();
  await click("今日の練習に戻る");
  assert.equal(await p.locator(".dailyRow.complete").count(), 2);
  await p.reload();
  await today();
  assert.equal(await p.locator(".dailyRow.complete").count(), 2);
  await row(2).click();
  await click("練習を記録");
  await p.locator(".grade").last().click();
  await p.getByText(/次の復習.*2026\/04\/04/).waitFor();
  await close();
  await p.clock.setFixedTime(new Date("2026-04-01T15:01:00Z"));
  await p.reload();
  await today();
  assert.equal(await p.locator(".dailyRow.complete").count(), 0);
  assert.match(await row(1).innerText(), /L13/);
  const tasks = await p.locator(".dailyTask").allInnerTexts();
  assert(
    !tasks.some(
      (text) =>
        text.includes("新しい課題") ||
        (text.includes("復習") && text.includes("L12")),
    ),
  );
  assert.match(tasks.at(-1), /自由演奏[\s\S]*L12/);
  await p.locator(".dailyTask").last().click();
  await click("自由演奏を完了");
  assert.equal(await p.locator(".dailyRow.complete").count(), 1);
  await p.locator(".todayBody summary").last().click();
  assert.match(await p.locator(".todayBody").innerText(), /L12.*2026\/04\/04/);
  assert.deepEqual(errors, []);
  console.log(
    "Daily plan, short timer, rating, local midnight, persistence OK",
  );
} finally {
  await browser.close();
}
