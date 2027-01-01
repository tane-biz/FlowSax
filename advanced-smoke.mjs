import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const p = await browser.newPage();
  const errors = [];
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e.message);
  });
  p.setDefaultTimeout(5000);
  await p.addInitScript(() => {
    if (!localStorage.fs1)
      localStorage.fs1 = JSON.stringify({
        id: 17,
        staff: true,
        bpm: 120,
        count: false,
      });
  });
  await p.goto(process.env.FLOWSAX_TEST_URL || "http://localhost:4190");
  const click = (t) => p.getByText(t, { exact: true }).first().click();
  const pick = async (n) => {
    await click("レッスン");
    await p
      .locator("dialog .line")
      .nth(n - 1)
      .click();
  };
  const B = () => p.locator(".assignment button").last().click();
  const press = (t) => p.getByTitle(t, { exact: true }).click();
  const shot = async (name) => {
    if (process.env.CAPTURE)
      await p.screenshot({ path: "/tmp/" + name + ".png", fullPage: true });
  };
  assert.equal(await p.locator(".slur").count(), 2);
  await press("再生");
  await p.waitForTimeout(1000);
  await press("一時停止");
  await pick(20);
  await press("再生");
  await p.waitForTimeout(1100);
  await press("一時停止");
  await pick(21);
  await press("再生");
  await p.locator(".ear").waitFor({ timeout: 8000 });
  await press("一時停止");
  await pick(26);
  await B();
  await shot("tie");
  await p.evaluate(() => {
    window.beats = [];
    new MutationObserver(() =>
      beats.push(document.querySelector(".time").textContent),
    ).observe(document.querySelector(".time"), {
      subtree: true,
      characterData: true,
    });
  });
  await press("再生");
  await p.waitForFunction(() =>
    window.beats.some((b) => b.includes(".5 / 4 拍")),
  );
  await p.waitForTimeout(800);
  assert(await p.evaluate(() => beats.some((b) => b.includes(".5 / 4 拍"))));
  await press("一時停止");
  await p.setViewportSize({ width: 360, height: 900 });
  for (let i = 18; i <= 36; i++) {
    await pick(i);
    await B();
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      String(i),
    );
    if ([24, 31, 36].includes(i)) await shot("lesson" + i);
    await click("カード");
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      String(i),
    );
    await click("五線譜");
  }
  await click("目標曲ノート・区間の保存");
  await p.getByLabel("曲のメモ").fill("強弱を試す");
  await p.getByLabel("開始小節").selectOption("4");
  await p.getByLabel("終了小節").selectOption("7");
  await click("区間を保存");
  await p.getByLabel("反復区間").selectOption("0");
  await p.reload();
  await click("目標曲ノート・区間の保存");
  await click("呼び出す　4〜7小節");
  assert.equal(await p.getByLabel("曲のメモ").inputValue(), "強弱を試す");
  assert.equal(
    await p.locator(".current .bar").first().getAttribute("data-measure"),
    "4",
  );
  await shot("book");
  assert.deepEqual(errors, []);
  console.log(
    "18–36 playback, ear training, mobile layout, song notes and saved range OK",
  );
} finally {
  await browser.close();
}
