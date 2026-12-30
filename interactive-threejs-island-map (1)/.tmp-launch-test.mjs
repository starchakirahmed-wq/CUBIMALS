import { chromium } from 'playwright';

const browser = await chromium.launch({ headless: true, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 900, height: 1200 } });
page.on('pageerror', e => console.log('PAGEERROR', e.message));
page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.log('CONSOLE', m.type(), m.text().slice(0, 300)); });
const resp = await page.goto('file:///C:/Users/dell/Desktop/CUBIMALS/www/game.html');
console.log('status', resp && resp.status());
await page.waitForTimeout(2500);
console.log('title', await page.title());
console.log('loading class', await page.locator('#loading').getAttribute('class'));
await page.screenshot({ path: new URL('./.tmp-shot-start.png', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1') });
await browser.close();
console.log('done');
