/**
 * Photographs the first scene in each language, for the card that social
 * networks and messengers show next to a link to the site.
 *
 * It opens the real page in an invisible Chrome and controls it through the
 * DevTools protocol, so the picture always matches the site.
 *
 * Run: npm run dev, then in a second terminal npm run social:images
 * Set CHROME_PATH if Chrome is not in its usual Windows folder.
 */
import { spawn } from "node:child_process";
import { mkdir, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createInterface } from "node:readline";
import { setTimeout as wait } from "node:timers/promises";
import sharp from "sharp";

const SITE = "http://localhost:3000";
const LOCALES = ["en", "fa"];
const OUTPUT_FOLDER = "public/social";
const CHROME =
  process.env.CHROME_PATH ??
  "C:/Program Files/Google/Chrome/Application/chrome.exe";

/** The size social networks ask for. */
const IMAGE = { width: 1200, height: 630 };
/** The page is laid out smaller than the picture, so its title reads well. */
const PAGE_WIDTH = 800;
/** Photographed larger than needed: shrinking it afterwards smooths the edges. */
const PIXEL_RATIO = 2;
/** The first visit is slow, because the development server builds the page. */
const LONGEST_LOAD_MS = 60_000;
const CHECK_EVERY_MS = 250;
/** After loading, the light and the last details still need a few frames. */
const SETTLE_MS = 2_000;
const JPEG_OPTIONS = { quality: 88, chromaSubsampling: "4:4:4", mozjpeg: true };

/** Ten past ten, as in watch advertisements: the hands frame the brand. */
const FREEZE_CLOCK = `
  const RealDate = Date;
  globalThis.Date = class extends RealDate {
    constructor(...args) {
      super(...(args.length ? args : [2026, 0, 1, 10, 9, 35]));
    }
  };
`;
/** The loading dial disappears once the watch has been drawn. */
const IS_LOADED = `
  (() => {
    const dial = document.querySelector("[role=progressbar]");
    return Boolean(dial) && getComputedStyle(dial).visibility === "hidden";
  })()
`;
/** Links and scroll hints make no sense in a still picture. */
const HIDE_CONTROLS = `
  const style = document.createElement("style");
  style.textContent = "nav, section p, nextjs-portal { display: none !important }";
  document.head.append(style);
`;

function launchChrome(profile) {
  return spawn(
    CHROME,
    [
      "--headless=new",
      "--remote-debugging-port=0",
      `--user-data-dir=${profile}`,
      "--hide-scrollbars",
      "about:blank",
    ],
    { stdio: ["ignore", "ignore", "pipe"] },
  );
}

/** Chrome picks a free port and prints its address. */
async function readDebuggerHost(chrome) {
  for await (const line of createInterface({ input: chrome.stderr })) {
    const address = line.match(/ws:\/\/([^/]+)/);
    if (address) return address[1];
  }
  throw new Error("Chrome closed before it was ready.");
}

async function openTab(host) {
  const response = await fetch(`http://${host}/json/new`, { method: "PUT" });
  const { webSocketDebuggerUrl } = await response.json();
  const socket = new WebSocket(webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    socket.onopen = resolve;
    socket.onerror = reject;
  });

  const pending = new Map();
  let lastId = 0;
  socket.onmessage = ({ data }) => {
    const { id, result, error } = JSON.parse(data);
    if (!pending.has(id)) return;
    const { resolve, reject } = pending.get(id);
    pending.delete(id);
    if (error) reject(new Error(error.message));
    else resolve(result);
  };

  return (method, params = {}) =>
    new Promise((resolve, reject) => {
      const id = ++lastId;
      pending.set(id, { resolve, reject });
      socket.send(JSON.stringify({ id, method, params }));
    });
}

async function waitUntilLoaded(send) {
  const deadline = Date.now() + LONGEST_LOAD_MS;
  while (Date.now() < deadline) {
    const { result } = await send("Runtime.evaluate", {
      expression: IS_LOADED,
    });
    if (result.value === true) return;
    await wait(CHECK_EVERY_MS);
  }
  throw new Error("The watch did not load in time.");
}

async function photograph(host, locale) {
  const send = await openTab(host);
  await send("Page.enable");
  await send("Emulation.setDeviceMetricsOverride", {
    width: PAGE_WIDTH,
    height: (PAGE_WIDTH * IMAGE.height) / IMAGE.width,
    deviceScaleFactor: PIXEL_RATIO,
    mobile: false,
  });
  // Without motion the page draws only once, so it never lowers its resolution
  // to keep up with the slow drawing of an invisible browser.
  await send("Emulation.setEmulatedMedia", {
    features: [{ name: "prefers-reduced-motion", value: "reduce" }],
  });
  await send("Page.addScriptToEvaluateOnNewDocument", { source: FREEZE_CLOCK });
  await send("Page.navigate", { url: `${SITE}/${locale}` });
  await waitUntilLoaded(send);
  await wait(SETTLE_MS);
  await send("Runtime.evaluate", { expression: HIDE_CONTROLS });

  const { data } = await send("Page.captureScreenshot", { format: "png" });
  const output = `${OUTPUT_FOLDER}/${locale}.jpg`;
  await sharp(Buffer.from(data, "base64"))
    .resize(IMAGE)
    .jpeg(JPEG_OPTIONS)
    .toFile(output);
  console.info(`Saved ${output}`);
}

await mkdir(OUTPUT_FOLDER, { recursive: true });
const profile = await mkdtemp(join(tmpdir(), "social-images-"));
const chrome = launchChrome(profile);
const closed = new Promise((resolve) => chrome.once("close", resolve));

try {
  const host = await readDebuggerHost(chrome);
  // One at a time: Chrome does not draw frames in a tab that is behind another.
  for (const locale of LOCALES) await photograph(host, locale);
} finally {
  chrome.kill();
  await closed;
  await rm(profile, { recursive: true, force: true, maxRetries: 5 });
}
process.exit();
