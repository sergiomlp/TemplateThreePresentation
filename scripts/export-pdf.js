// npm run pdf → presentacion.pdf (una página por slide, con todos sus pasos)
import { chromium } from 'playwright-core';
import { preview, build } from 'vite';

const size = { width: 1600, height: 900 };
// Usa el Chrome instalado; CHROME_PATH permite indicar otro ejecutable
const launch = process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' };

await build({ logLevel: 'warn' });
const server = await preview({ preview: { port: 4555 }, logLevel: 'warn' });
const browser = await chromium.launch(launch);
try {
  const page = await browser.newPage({ viewport: size });
  await page.goto(`${server.resolvedUrls.local[0]}?export`);
  await page.waitForFunction(() => window.deck?.getState().slide >= 0);
  const { total } = await page.evaluate(() => window.deck.getState());

  const images = [];
  for (let i = 0; i < total; i++) {
    // 999 se recorta al último paso
    await page.evaluate((n) => window.deck.goTo(n, 999), i);
    await page.waitForTimeout(1200);
    images.push((await page.screenshot({ type: 'jpeg', quality: 90 })).toString('base64'));
  }

  const sheet = await browser.newPage();
  await sheet.setContent(`<style>body{margin:0}img{display:block;width:${size.width}px;height:${size.height}px;break-after:page}</style>${images
    .map((data) => `<img src="data:image/jpeg;base64,${data}">`).join('')}`);
  await sheet.pdf({ path: 'presentacion.pdf', width: `${size.width}px`, height: `${size.height}px`, printBackground: true });
  console.log(`presentacion.pdf: ${total} páginas`);
} finally {
  await browser.close();
  await server.close();
}
