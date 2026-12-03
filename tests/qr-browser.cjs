const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { PNG } = require('pngjs');
const jsQR = require('jsqr');
const base = process.env.FLEETHOUND_TEST_URL || 'http://127.0.0.1:8765/';
(async () => {
  const browser = await chromium.launch({ headless:true, executablePath:process.env.FLEETHOUND_CHROMIUM_PATH });
  try {
    const page = await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:3});
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(base);
    await page.getByRole('button',{name:/Print QR Labels/}).click();
    await page.waitForURL('**/demo/labels.html');
    const print = page.getByRole('button',{name:'Print labels'});
    await print.waitFor();
    assert.equal(await print.isEnabled(), true);
    const expected = [['SL-014',6],['EX-003',2]];
    const links = [];
    for (const [id] of expected) {
      const png = PNG.sync.read(await page.getByRole('img',{name:'QR code for '+id}).screenshot());
      const decoded = jsQR(Uint8ClampedArray.from(png.data),png.width,png.height);
      assert.ok(decoded, 'Rendered QR must decode for '+id);
      assert.equal(decoded.data,new URL('demo/?equipment='+id+'#operator',base).href);
      assert.equal(decoded.data,await page.getByRole('link',{name:'Open '+id+' inspection'}).getAttribute('href'));
      links.push(decoded.data);
    }
    await page.emulateMedia({media:'print'});
    assert.equal(await print.isVisible(), false);
    assert.equal(await page.getByRole('img').count(),2);
    for (let i=0;i<links.length;i++) {
      const [id, count] = expected[i];
      await page.goto(links[i]);
      assert.equal(await page.getByLabel('Equipment',{exact:true}).inputValue(),id);
      assert.equal(await page.locator('#checklist fieldset').count(),count);
    }
    assert.deepEqual(errors,[]);
    console.log('PASS: both rendered QR codes decode, open the correct checklists, and remain visible in print mode.');
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1});
