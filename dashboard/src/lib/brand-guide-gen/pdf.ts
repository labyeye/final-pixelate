import puppeteer from "puppeteer";
import { logger } from "@/lib/logger";

export class PdfError extends Error {}
let queue: Promise<unknown> = Promise.resolve();

/** One at a time: every PDF starts a Chrome, and the server is shared with the rest of the dashboard. */
export function htmlToPdf(html: string): Promise<Uint8Array> {
  const job = queue.then(() => make(html));
  queue = job.catch(() => {});
  return job;
}

async function make(html: string) {
  const root = process.getuid?.() === 0; // Chrome does not start for root with its sandbox on
  const browser = await puppeteer.launch({ headless: true, args: root ? ["--no-sandbox"] : [] }).catch((e) => {
    logger.error("brand-guide-gen", "chrome_not_started", { error: e });
    throw new PdfError("Chrome could not start on the server, so the PDF was not made. Run: npx puppeteer browsers install chrome");
  });
  try {
    const page = await browser.newPage();
    await page.setJavaScriptEnabled(false);
    await page.setRequestInterception(true);
    page.on("request", (r) => (/^(data:|about:)/.test(r.url()) ? r.continue() : r.abort()));
    await page.setViewport({ width: 1456, height: 819 });
    await page.setContent(html, { waitUntil: "load", timeout: 45_000 });
    await page.evaluate(() => document.fonts.ready.then(() => true));
    return await page.pdf({ width: "1456px", height: "819px", printBackground: true, timeout: 60_000 });
  } finally {
    await browser.close().catch(() => {});
  }
}
