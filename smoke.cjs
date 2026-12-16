const assert = require('node:assert/strict');
const { chromium, devices } = require('playwright');
const { createServer } = require('node:http');
const { readFile } = require('node:fs/promises');
const { resolve, extname } = require('node:path');

(async () => {
  const root = __dirname;
  const types = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.jpg':'image/jpeg'};
  const server = createServer(async (req, res) => {
    const path = new URL(req.url, 'http://localhost').pathname;
    const name = resolve(root, '.' + (path === '/' ? '/index.html' : path));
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
      await page.addInitScript(() => { Math.random = () => 0.4; });
      await page.goto(url);
      assert.equal(await page.locator('#hand button').count(),4);
      assert.match(await page.locator('#ownStats').textContent(), /40 LIFE/);
      assert.deepEqual(await page.evaluate(()=>p.map(x=>x.deck.length)),[36,36]);
      assert.deepEqual(await page.evaluate(()=>p.map(x=>x.hand.length)),[4,4]);
      assert.match(await page.locator('#log').textContent(),/both players start with 4 cards/);
      // Advance through two complete rounds via the real controls. No AI plays
      // in this fixture, so deck sizes isolate the normal draw from abilities.
      for(let targetRound=2;targetRound<=3;targetRound++){
        for(let i=0;i<5 && (await page.evaluate(()=>round))<targetRound;i++){
          await page.evaluate(()=>{p[1].energy=0;});
          await page.locator('#next').click();
        }
        assert.equal(await page.evaluate(()=>round),targetRound);
        assert.equal(await page.locator('#hand button').count(),3+targetRound);
        assert.deepEqual(await page.evaluate(()=>p.map(x=>x.deck.length)),[37-targetRound,37-targetRound]);
      }
      await page.getByRole('button',{name:'New match'}).click();
      assert.equal(await page.locator('#hand button').count(),4);
      const app = await page.evaluate(() => {
        const grid = getComputedStyle(document.querySelector('#own')).gridTemplateColumns.split(' ');
        const hand=document.querySelector('#hand');
        return {grid:grid.length,scrolls: hand.scrollWidth>hand.clientWidth,pageWidth:document.documentElement.scrollWidth,viewport:innerWidth};
      });
      if(name==='touch portrait')assert.equal(app.scrolls,false,'four opening cards fit without scrolling');
      assert.equal(app.pageWidth,app.viewport, name+' page overflow');
      assert.equal(app.grid, name==='desktop'||name==='touch landscape'?6:3);
      assert.equal(await page.evaluate(async()=> (await Promise.all(Object.values(art).map(async src=>{const img=new Image();img.src=src;await img.decode();return img.naturalWidth===864}))).every(Boolean)),true);
      await page.evaluate(()=>{
        const map=Object.fromEntries(official.map(c=>[c[0],c]));
        p[0].hand = ['Batman','Superman','Wonder Woman','Martian Manhunter'].map(n=>{const t=map[n];return {name:t[0],cost:t[1],atk:t[2],def:t[3],kw:t[4],damage:0,tap:false}});
        p[0].energy=1;
        p[1].energy=0;
        p[0].field.fill(null);
        render();
      });
      const batman=page.getByRole('button',{name:/^(inspect|play) Batman$/i});
      const superman=page.getByRole('button',{name:/^(inspect|play) Superman$/i});
      assert.deepEqual(await superman.locator('.hand-stats small').allTextContents(),['ATK','DEF']);
      assert.equal((await superman.locator('.hand-cost').textContent()).trim(),'6');
      assert.doesNotMatch(await superman.textContent(),/Immune|breakthrough/);
      assert(await superman.locator('.hand-portrait').evaluate(image=>image.complete && image.naturalWidth>0));
      if(name==='touch portrait'&&process.env.HAND_SHOT)await page.screenshot({path:process.env.HAND_SHOT});
      if(name==='desktop'){
        assert(await superman.isDisabled());
        const face=batman.locator('.hand-face');
        const before=await face.boundingBox();
        const hit=await batman.boundingBox();
        const point={x:hit.x+hit.width/2,y:hit.y+hit.height*.7};
        await page.mouse.move(point.x,point.y);
        await page.waitForTimeout(260);
        const after=await face.boundingBox();
        assert(after.y < before.y-45 && after.width > hit.width*1.20, 'desktop card lifts and enlarges');
        const stillHovered=await batman.evaluate(el=>el.matches(':hover'));
        assert(stillHovered,'lift must not move the click target');
        await page.mouse.move(point.x,after.y+28);
        assert(await batman.evaluate(el=>el.matches(':hover')),'raised card stays clickable');
        await page.mouse.click(point.x,after.y+28);
      } else {
        if(name==='touch portrait'){
          const overflowing=await page.evaluate(()=>{
            p[0].hand.push(...p[0].hand.slice(2,4));
            render();
            const strip=$('hand');
            return strip.scrollWidth>strip.clientWidth;
          });
          assert(overflowing,'larger hands still scroll');
        }
        assert(!(await superman.isDisabled()));
        if(opts.hasTouch) await superman.tap(); else await superman.click();
        const modal=page.getByRole('dialog',{name:'Superman'});
        await modal.waitFor();
        assert.match(await modal.textContent(),/Needs 6 energy/);
        assert(await modal.locator('#inspectArt').isVisible());
        assert.match(await modal.locator('#inspectDetail').textContent(),/Immune to combat/);
        if(name==='touch portrait'&&process.env.INSPECT_SHOT)await page.screenshot({path:process.env.INSPECT_SHOT});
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
      assert.equal(await page.locator('#hand button').count(),4);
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
