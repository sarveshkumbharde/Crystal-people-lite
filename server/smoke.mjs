import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdir } from "node:fs/promises";
await mkdir("../.local", { recursive: true });
import { once } from "node:events";
const url = process.env.TEST_DATABASE_URL;
if (
  !/^postgresql:\/\/[^/]+@(127\.0\.0\.1|localhost):\d+\/crystal_test$/.test(
    url || "",
  )
)
  throw Error("Requires local crystal_test");
Object.assign(process.env, {
  DATABASE_URL: url,
  SESSION_SECRET: randomUUID(),
  GEMINI_API_KEY: "",
  APP_ORIGIN: "http://127.0.0.1:4189",
});
const { application } = await import("./dist/src/app.js");
const { db } = await import("./dist/src/db.js");
const server = application().listen(4189, "127.0.0.1");
await once(server, "listening");
let browser, createdId;
try {
  browser = await chromium.launch({
    channel: process.env.CHROME_CHANNEL || "chrome",
  });
  const page = await browser.newPage({
    viewport: { width: 1366, height: 820 },
  });
  page.setDefaultTimeout(6000);
  page.on("pageerror", (e) => console.error(e.message));
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  const visible = (text) =>
    page.getByText(text, { exact: true }).first().waitFor();
  const fit = async () =>
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
  await page.goto(process.env.APP_ORIGIN + "/manager");
  await visible("Continue as manager");
  await page.screenshot({ path: "../.local/login.png" });
  await fit();
  await click("Continue as manager");
  await click("Pending");
  const name = (
    await page.locator(".person button").first().getAttribute("aria-label")
  ).slice(7);
  await page.reload();
  await visible("Team reviews");
  await page.screenshot({ path: "../.local/team.png" });
  for (const edit of [false, true]) {
    if (edit) {
      await click("Sign out");
      await click("Continue as manager");
    }
    await click((edit ? "Edit " : "Review ") + name);
    if (!edit)
      for (const n of [5, 1, 4].entries())
        await page
          .locator(".ratings")
          .nth(n[0])
          .locator("label")
          .nth(n[1] - 1)
          .click();
    else
      assert.equal(
        await page.locator("textarea").inputValue(),
        "Clear weekly updates.",
      );
    const comment = edit
      ? "Clear weekly updates. Share a checklist."
      : "Clear weekly updates.";
    await page.locator("textarea").fill(comment);
    await click("Improve feedback");
    await visible("Gemini is disabled. No API key is configured.");
    await fit();
    const response = page.waitForResponse(
      (r) =>
        r.url().includes("/api/manager/reviews") &&
        r.request().method() === (edit ? "PATCH" : "POST"),
    );
    await click("Save review");
    const saved = await response;
    assert.equal(saved.status(), edit ? 200 : 201);
    const id = (await saved.json()).id;
    if (edit) assert.equal(id, createdId);
    else createdId = id;
    await page.getByRole("status").filter({ hasText: "Saved" }).waitFor();
    await page.reload();
    await page
      .getByRole("button", { name: "Edit " + name, exact: true })
      .waitFor();
    await click("Sign out");
    await page.setViewportSize({ width: 360, height: 800 });
    await fit();
    await page.locator("select").selectOption({ label: name });
    await click("Continue as employee");
    await visible(comment);
    await page.reload();
    await visible(comment);
    assert.equal(
      await page
        .locator("article")
        .first()
        .locator("b")
        .allTextContents()
        .then((x) => x.join(",")),
      "Average 3.3,5/5,1/5,4/5",
    );
    await click("Generate insights");
    await visible("Gemini is disabled. No API key is configured.");
    await fit();
    await page.screenshot({ path: "../.local/mobile.png" });
  }
  await click("Sign out");
  await visible("Continue as employee");
  assert.equal(await page.locator("article").count(), 0);
  console.log("Desktop and 360px mobile review round trip passed");
} finally {
  await browser?.close();
  server.close();
  if (createdId) await db.review.delete({ where: { id: createdId } });
  await db.$disconnect();
}
