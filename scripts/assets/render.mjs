// Renders PNG icons and the Open Graph image with headless Chromium.
import { chromium } from '@playwright/test';
import { readFileSync } from 'node:fs';

const svg = readFileSync('public/favicon.svg', 'utf8');
const browser = await chromium.launch();
const page = await browser.newPage();

async function icon(size, file, pad = 0, bg = 'transparent') {
  await page.setViewportSize({ width: size, height: size });
  const inner = size - pad * 2;
  await page.setContent(`<html><body style="margin:0;background:${bg}"><div style="padding:${pad}px">${svg.replace('<svg ', `<svg width="${inner}" height="${inner}" `)}</div></body></html>`);
  await page.screenshot({ path: `public/${file}`, omitBackground: bg === 'transparent' });
}
await icon(32, 'favicon-32.png');
await icon(180, 'apple-touch-icon.png', 0, '#1f1d1a');
await icon(192, 'icon-192.png');
await icon(512, 'icon-512.png');
await icon(512, 'icon-maskable-512.png', 70, '#1f1d1a');

await page.setViewportSize({ width: 1200, height: 630 });
await page.setContent(`<html><body style="margin:0;width:1200px;height:630px;background:#fbfaf7;font-family:-apple-system,'Segoe UI',Roboto,Arial,sans-serif;color:#1f1d1a;display:flex;flex-direction:column;justify-content:center;padding:0 80px;box-sizing:border-box">
  <div style="display:flex;align-items:center;gap:18px;font-size:34px">${svg.replace('<svg ', '<svg width="56" height="56" ')}<span>Stress<b style="color:#c2410c">Prompter</b></span></div>
  <div style="font-size:64px;font-weight:750;letter-spacing:-1.5px;line-height:1.1;margin-top:34px">Read your English script<br>without the wrong stress.</div>
  <div style="font-size:46px;margin-top:40px;line-height:1.9">
    de<b style="color:#c2410c">vel</b>op &nbsp; <b style="color:#c2410c">da</b>ta &nbsp; <ruby>Nginx<rt style="font-size:20px;color:#0e7490;font-weight:600">en-jin-EKS</rt></ruby> &nbsp; <ruby>Ku<b style="color:#c2410c"></b>ber<b style="color:#c2410c">net</b>es<rt style="font-size:20px;color:#0e7490;font-weight:600">koo-ber-NET-eez</rt></ruby>
  </div>
  <div style="font-size:26px;color:#57534e;margin-top:26px">A free teleprompter for non-native speakers. Runs in your browser.</div>
</body></html>`);
await page.screenshot({ path: 'public/og.png' });
await browser.close();
console.log('icons and og.png rendered');
