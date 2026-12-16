const assert = require('node:assert/strict');
const { chromium, devices } = require('playwright');
const { createServer } = require('node:http');
const { readFile } = require('node:fs/promises');
const { resolve, extname } = require('node:path');

(async () => {
  const root = __dirname;
  const types = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.jpg':'image/jpeg'};
  const server = createServer(async (req, res) => {
    const name = resolve(root, '.' + (req.url === '/' ? '/index.html' : req.url));
    if (!name.startsWith(root + '/')) return res.writeHead(404).end();
    try { res.writeHead(200, {'Content-Type': types[extname(name)] || 'application/octet-stream'}).end(await readFile(name)); }
    catch { res.writeHead(404).end(); }
  }).listen(0, '127.0.0.1');
  await new Promise(r => server.once('listening', r));
  let browser;
  const url = 'http://127.0.0.1:'+server.address().port;
  const variants = [
    ['touch portrait', devices['iPhone 13']],
    ['touch landscape', devices['iPhone 13 landscape']],
    ['desktop', {viewport:{width:1440,height:900}}],
    ['narrow desktop', {viewport:{width:800,height:740}}]
  ];
  try {
    browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
    for (const [name,opts] of variants) {
      const context = await browser.newContext(opts);
      const page = await context.newPage({ viewport: opts.viewport });
      const errors = [];
      page.on('pageerror', e=>errors.push(e.message));
      page.on('response', r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url());});
      await page.goto(url);
      assert.equal(await page.locator('#hand button').count(),7);
      assert.match(await page.locator('#ownStats').textContent(), /40 LIFE/);
      const app = await page.evaluate(() => {
        const grid = getComputedStyle(document.querySelector('#own')).gridTemplateColumns.split(' ');
        const hand=document.querySelector('#hand');
        return {grid:grid.length,scrolls: hand.scrollWidth>hand.clientWidth,pageWidth:document.documentElement.scrollWidth,viewport:innerWidth};
      });
      assert.equal(app.pageWidth,app.viewport, name+' page overflow');
      assert.equal(app.grid, name==='desktop'||name==='touch landscape'?6:3);
      assert.equal(await page.evaluate(async()=> (await Promise.all(Object.values(art).map(async src=>{const img=new Image();img.src=src;await img.decode();return img.naturalWidth===864}))).every(Boolean)),true);
      await page.evaluate(()=>{
        const map=Object.fromEntries(official.map(c=>[c[0],c]));
        p[0].hand = ['Batman','Superman','Hawkgirl','Green Lantern','Wonder Woman','The Flash','Martian Manhunter'].map(n=>{const t=map[n];return {name:t[0],cost:t[1],atk:t[2],def:t[3],kw:t[4],damage:0,tap:false}});
        p[0].energy=1;
        p[1].energy=0;
        p[0].field.fill(null);
        render();
      });
      const batman=page.getByRole('button',{name:/^(inspect|play) Batman$/i});
      const superman=page.getByRole('button',{name:/^(inspect|play) Superman$/i});
      if(name==='desktop'){
        assert(await superman.isDisabled());
        let before=await batman.boundingBox();
        await page.mouse.move(before.x+before.width/2,before.y+before.height*0.7);
        await page.waitForTimeout(230);
        const transform=await batman.evaluate(el=>getComputedStyle(el).transform);
        assert(transform.includes('1.17'), 'desktop hover enlarges card: '+transform);
        await batman.focus();
        await page.keyboard.press('Enter');
      } else {
        if(name==='touch portrait')assert(app.scrolls);
        assert(!(await superman.isDisabled()));
        if(opts.hasTouch) await superman.tap(); else await superman.click();
        const modal=page.getByRole('dialog',{name:'Superman'});
        await modal.waitFor();
        assert.match(await modal.textContent(),/Needs 6 energy/);
        assert(await modal.getByRole('button',{name:/play/i}).isDisabled());
        await modal.getByRole('button',{name:'Close'}).click();
        if(opts.hasTouch) await batman.tap(); else await batman.click();
        const playable=page.getByRole('dialog',{name:'Batman'});
        await playable.waitFor();
        await playable.getByRole('button',{name:/play/i}).click();
      }
      const skip=page.getByRole('button',{name:'Done / Skip'});
      if(await skip.isVisible())await skip.click();
      await page.locator('#own .unit').filter({hasText:'Batman'}).waitFor();
      assert.match(await page.locator('#ownStats').textContent(),/0 ENERGY/);
      await page.locator('#next').click();
      await page.waitForFunction(()=>phase!=='Build');
      await page.getByRole('button',{name:'New match'}).click();
      assert.equal(await page.locator('#hand button').count(),7);
      await page.evaluate(()=>{
        const entry=n=>{const t=official.find(row=>row[0]===n);return {name:t[0],cost:t[1],atk:t[2],def:t[3],kw:t[4],damage:0,tap:false}};
        p[0].field=[entry('Batman'),entry('Hawkgirl'),entry('The Flash'),null,null,null];
        p[1].field.fill(null);
        p[1].energy=0;
        render();
      });
      page.on('dialog', d=>d.accept());
      await page.getByRole('button',{name:/Batman – Final Armor/}).click();
      await page.locator('#own .unit').filter({hasText:'Batman – Final Armor'}).waitFor();
      assert.equal(await page.locator('#own .unit').count(),1);
      assert.deepEqual(errors,[]);
      console.log(name+': passed');
      await context.close();
    }
  } finally {
    if (browser) await browser.close();
    server.close();
  }
})().catch(err => {console.error(err);process.exitCode=1;});
