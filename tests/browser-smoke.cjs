const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const base = process.env.FLEETHOUND_TEST_URL || 'http://127.0.0.1:8765/';
(async () => {
  const browser = await chromium.launch({ headless:true, executablePath:process.env.FLEETHOUND_CHROMIUM_PATH });
  try {
    const context = await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(base);
    await page.getByRole('button',{name:/Start Inspection/}).click();
    await page.waitForURL('**/demo/');
    assert.equal(await page.title(),'FleetHound | Inspection Demo');
    await page.getByLabel('Equipment',{exact:true}).selectOption('SL-014');
    await page.getByRole('link',{name:'Open this asset’s inspection link'}).click();
    assert.equal(await page.getByLabel('Equipment',{exact:true}).inputValue(),'SL-014');
    assert.equal(await page.locator('#checklist fieldset').count(),6);
    for (const fieldset of await page.locator('#checklist fieldset').all()) {
      await fieldset.getByLabel('Pass').check();
    }
    await page.getByRole('group',{name:'Wheels check (sample)'}).getByLabel('Fail').check();
    await page.getByRole('button',{name:'Submit inspection'}).click();
    await page.getByText(/Add a note explaining the failure/).waitFor();
    await page.getByLabel(/Notes/).fill('<b>Sample damage</b>');
    await page.getByRole('button',{name:'Submit inspection'}).click();
    await page.getByText('Demo failure saved.',{exact:false}).waitFor();
    await page.getByText('SL-014 · Review required',{exact:true}).waitFor();
    await page.getByText('<b>Sample damage</b>',{exact:true}).waitFor();
    assert.equal(await page.locator('#history b').count(),0);
    await page.reload();
    await page.getByText('1 failed inspection',{exact:true}).waitFor();
    await page.getByRole('searchbox').fill('unknown-value');
    await page.getByText('No matching inspections.',{exact:true}).waitFor();
    await page.getByRole('searchbox').fill('sample damage');
    assert.equal(await page.locator('#history li').count(),1);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),true);
    await page.goto(new URL('demo/?equipment=UNKNOWN',base).href);
    await page.getByRole('alert').waitFor();
    assert.equal(await page.getByLabel('Equipment',{exact:true}).inputValue(),'');
    await page.getByLabel('Equipment',{exact:true}).selectOption('EX-003');
    await page.getByRole('group',{name:'Controls check (sample)'}).getByLabel('Pass').check();
    await page.getByRole('group',{name:'Tracks check (sample)'}).getByLabel('Pass').check();
    await page.getByRole('button',{name:'Submit inspection'}).click();
    await page.getByText('Demo inspection passed and was saved.',{exact:true}).waitFor();
    await page.getByText('EX-003 · Excavator · PASS',{exact:true}).waitFor();
    await page.getByText('SL-014 · Review required',{exact:true}).waitFor();
    assert.deepEqual(errors,[]);
    console.log('PASS: root entry, mobile layout, deep link, invalid asset, failure validation, flag, escaped notes, reload, and search.');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode=1; });
