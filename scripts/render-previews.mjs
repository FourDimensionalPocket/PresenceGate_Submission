import { bundle } from "@remotion/bundler";
import {
  openBrowser,
  selectComposition,
  renderStill,
} from "@remotion/renderer";
import fs from "node:fs/promises";

const scenes = JSON.parse(await fs.readFile("src/scenes.json", "utf8"));
const serveUrl = await bundle({ entryPoint: "src/index.ts" });
const browser = await openBrowser("chrome", {
  browserExecutable: "C:/Program Files/Google/Chrome/Application/chrome.exe",
});
try {
  const composition = await selectComposition({
    serveUrl,
    id: "PresenceGateFinal",
    puppeteerInstance: browser,
  });
  await fs.mkdir("out/review", { recursive: true });
  let offset = 0;
  for (const [i, s] of scenes.entries()) {
    const num = String(i + 1).padStart(2, "0");
    if (s.kind === "opening") {
      await renderStill({
        serveUrl,
        composition,
        puppeteerInstance: browser,
        frame: offset + 50,
        output: `out/review/${num}-${s.kind}-cover.png`,
      });
      await renderStill({
        serveUrl,
        composition,
        puppeteerInstance: browser,
        frame: offset + 260,
        output: `out/review/${num}-${s.kind}.png`,
      });
    } else {
      await renderStill({
        serveUrl,
        composition,
        puppeteerInstance: browser,
        frame: offset + 120,
        output: `out/review/${num}-${s.kind}.png`,
      });
    }
    offset += s.seconds * 30;
  }
  console.log(`Rendered previews for ${scenes.length} scenes`);
} finally {
  await browser.close({ silent: true });
}
