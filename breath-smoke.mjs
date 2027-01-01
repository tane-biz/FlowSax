import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const p = await browser.newPage({ viewport: { width: 1300, height: 960 } });
  p.setDefaultTimeout(4000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.addInitScript(() => {
    const access = new EventTarget(),
      port = Object.assign(new EventTarget(), {
        id: "1",
        name: "YDS-122",
        state: "connected",
        open: async () => {},
        close: async () => {},
      });
    access.inputs = new Map([["1", port]]);
    Object.defineProperty(navigator, "requestMIDIAccess", {
      value: async () => access,
    });
    window.send = (...bytes) =>
      port.dispatchEvent(
        Object.assign(new Event("midimessage"), {
          data: Uint8Array.from(bytes),
        }),
      );
    window.unplug = () => {
      port.state = "disconnected";
      access.dispatchEvent(new Event("statechange"));
    };
  });
  await p.goto(process.env.FLOWSAX_TEST_URL || "http://127.0.0.1:4185");
  const click = (t) => p.getByText(t, { exact: true }).first().click();
  await click("息の練習");
  await click("USB接続");
  await p.getByText("信号待ち").waitFor();
  await p.evaluate(() => send(144, 71, 90));
  await p.waitForTimeout(200);
  assert(await p.locator(".bstart").isDisabled());
  await p.evaluate(() => send(176, 2, 55));
  await click("今の息を基準にする");
  assert.equal(await p.locator(".bbase input").inputValue(), "55");
  await click("山型");
  await click("PCで確認音を鳴らす");
  await click("１分練習を始める");
  await p.evaluate(() => {
    let a = 0;
    window.pulse = setInterval(
      () => send(176, 2, Math.round(48 + 16 * Math.sin((a += 0.1)))),
      40,
    );
  });
  await p.waitForTimeout(300);
  await p.waitForTimeout(5200);
  assert(
    (await p.locator(".bplot polyline").last().getAttribute("points")).length >
      80,
  );
  await p.screenshot({ path: "/tmp/bdesk.png", fullPage: true });
  for (const width of [320, 360, 390, 620, 750, 810, 960, 1100]) {
    await p.setViewportSize({ width, height: 900 });
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      String(width),
    );
    if (width === 360)
      await p.screenshot({ path: "/tmp/bmob.png", fullPage: true });
  }
  await p.evaluate(() => {
    clearInterval(window.pulse);
    const now = performance.now.bind(performance);
    performance.now = () => now() + 64000;
  });
  await p.getByText("おつかれさまでした").waitFor();
  await click("もう一度");
  await p.evaluate(() => {
    unplug();
  });
  await p.getByText("入力待ち").waitFor();
  assert(await p.locator(".bstart").isDisabled());
  await click("練習室");
  await p.locator(".hero").waitFor();
  assert.deepEqual(errors, []);
  console.log(
    "USB MIDI simulation, calibration, chart, disconnect and navigation OK",
  );
} finally {
  await browser.close();
}
