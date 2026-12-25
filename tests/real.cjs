const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const ext = path.resolve(__dirname, '../extension');

(async () => {
  const ctx = await chromium.launchPersistentContext('', {
    channel: 'chromium', headless: true, viewport: {width:950, height:510},
    args: ['--disable-extensions-except='+ext, '--load-extension='+ext]
  });
  try {
    const page = ctx.pages()[0];
    const panel = await ctx.newPage();
    await panel.goto('file:///' + path.join(ext, 'panel.html'));
    assert.equal(await panel.locator('a').count(), 2);
    assert.deepEqual((await panel.locator('li').allTextContents()).map(s=>s.trim().replace(/\s+/g,' ')), ['Modo FullTab Shift + T','Modo Imagen en Imagen P','Volumen 0 – 400 %']);
    assert.doesNotMatch(await panel.locator('body').innerText(),/Esc/);
    await panel.locator('body').screenshot({path:'tests/panel.png'});
    await panel.close();
    await page.goto('https://www.youtube.com/watch?v=c87Vxgl1c90',{waitUntil:'domcontentloaded'});
    page.setDefaultTimeout(7500);
    await page.waitForTimeout(5000);
    await page.locator('button').filter({hasText:/Rechazar|Reject/i}).first().click({timeout:3000}).catch(()=>{}); await page.waitForTimeout(3000);
    const btn = page.locator('.ft-toggle');
    const player = page.locator('#movie_player');
    const press = key => page.keyboard.press(key);
    async function check(on) {
      await page.waitForTimeout(550);
      assert.equal(await btn.count(),1);
      await page.waitForSelector('.ft-toggle[aria-pressed='+on+']',{timeout:2000});
      const box = await player.boundingBox();
      assert.ok(box);
      const state = await player.locator('video.html5-main-video').first().evaluate(v => {
        if (!(v instanceof HTMLVideoElement)) throw new Error('No se encontró el vídeo principal');
        return [v.currentTime, v.paused];
      });
      console.log(on?'FullTab':'YouTube',box,state);
      if(on) assert.deepEqual(box,{x:0,y:0,...page.viewportSize()});
      else assert.ok(box.y>0);
    }
    await btn.waitFor({state:'visible'});
    await page.waitForTimeout(2300);
    await player.hover();
    await page.locator('.ytp-large-play-button').first().click({timeout:2000}).catch(()=>{});
    await page.waitForTimeout(2500);
    await check(false);
    await btn.hover();
    await page.waitForTimeout(300); const b = await btn.boundingBox();
    const icon = await btn.locator('svg').boundingBox();
    assert.ok(b && icon, 'El botón de FullTab y su icono deben estar visibles');
    console.log('Botón e icono', b, icon);
    async function tooltip(name, key, file) {
      await btn.hover();
      const tip = player.locator('.ft-tip');
      await tip.waitFor({state:'visible'});
      await page.waitForTimeout(300);
      assert.equal(await tip.evaluate(el=>getComputedStyle(el).opacity),'1');
      assert.equal(await tip.locator('.ytp-tooltip-bottom-text').evaluate(el=>getComputedStyle(el).backgroundColor),'rgba(0, 0, 0, 0.3)');
      assert.equal(await tip.textContent(),name+key);
      assert.equal(await btn.getAttribute('title'),null);
      const box = await btn.boundingBox();
      const rect = await tip.boundingBox();
      assert.ok(box && rect, 'El botón y el tooltip deben estar visibles');
      assert.ok(Math.abs(rect.y+rect.height+22-box.y)<1);
      await page.screenshot({path:'tests/'+file+'.png',clip:{x:box.x-155,y:box.y-62,width:300,height:110}});
    }
    await tooltip('Modo FullTab','Shift + T','controls');
    assert.ok(Math.abs(icon.x+icon.width/2-b.x-b.width/2)<1);
    assert.ok(Math.abs(icon.y+icon.height/2-b.y-b.height/2)<1);
    await press('Shift+t');
    await check(true);
    await tooltip('Vista predeterminada','Shift + T','exit');
    const pip = page.locator('.ft-pip');
    await pip.hover();
    await page.waitForTimeout(300);
    const pos = await pip.boundingBox();
    assert.ok(pos, 'El botón de imagen en imagen debe estar visible');
    await page.screenshot({path:'tests/pip.png',clip:{x:pos.x-120,y:pos.y-62,width:300,height:110}});
    async function floating(on) {
      await page.waitForFunction(value => !!document.pictureInPictureElement === value, on);
      assert.equal(await pip.getAttribute('aria-pressed'),String(on));
      assert.equal(await pip.getAttribute('aria-label'),on?'Salir de Imagen en Imagen':'Modo Imagen en Imagen');
    }
    await pip.click();
    await floating(true);
    await check(true);
    await page.mouse.move(350,200);
    await pip.hover();
    await page.waitForTimeout(300);
    await page.screenshot({path:'tests/pip-exit.png',clip:{x:pos.x-120,y:pos.y-62,width:300,height:110}});
    await page.screenshot({path:'tests/fulltab-pip.png'});
    await press('p');
    await floating(false);
    await check(true);
    await press('p');
    await floating(true);
    await press('Shift+t');
    await check(false);
    await floating(true);
    await press('Shift+t');
    await check(true);
    await floating(true);
    await page.evaluate(() => document.exitPictureInPicture());
    await floating(false);
    await check(true);
    await page.mouse.move(450,440);
    assert.equal(await player.locator('.ft-tip').count(),0);
    await page.screenshot({path:'tests/fulltab.png'});
    // Cruzar el cambio de distribución de YouTube al maximizar y restaurar.
    const video = player.locator('video.html5-main-video').first();
    const originalVideo = await video.elementHandle();
    for (const [width,height] of [[910,631],[1912,947],[910,631],[1912,947],[720,545]]) {
      await page.setViewportSize({width,height});
      await check(true);
      assert.ok(await player.evaluate(el => el.matches(':popover-open')));
      assert.ok(await video.evaluate((el,original) => el === original, originalVideo));
      const bounds = await video.boundingBox();
      assert.ok(bounds && bounds.width > 0 && bounds.height > 0);
    }
    await originalVideo.dispose();
    await press('Shift+t');
    await check(false);
    await page.setViewportSize({width:1366,height:768});
    await page.waitForTimeout(600);
    await player.hover();
    await btn.click();
    await check(true);
    await player.hover();
    await btn.click();
    await check(false);
    const theater = () => page.locator('ytd-watch-flexy[theater],ytd-watch-grid[theater]').count();
    if (!await theater()) await press('t');
    await page.waitForTimeout(750);
    console.log('Cine',await theater(), await page.locator('.ytp-right-controls button').evaluateAll(bs=>bs.map(b=>[b.className,b.ariaLabel])));
    assert.equal(await theater(),1);
    await press('Shift+t');
    await check(true);
    await press('Escape');
    await check(false);
    assert.equal(await theater(),0);
    await press('Shift+t');
    await check(true);
    await press('p');
    await floating(true);
    await player.hover();
    await page.locator('.ytp-size-button,button[aria-keyshortcuts="t" i],button[aria-label$="(t)" i]').first().click();
    await check(false);
    assert.equal(await theater(),1);
    await floating(true);
    await page.screenshot({path:'tests/cinema-pip.png'});
    await press('Shift+t');
    await check(true);
    assert.equal(await theater(),0);
    await floating(true);
    await press('t');
    await check(false);
    assert.equal(await theater(),1);
    await floating(true);
    await press('p');
    await floating(false);
    await press('Escape');
    await check(false);
    assert.equal(await theater(),0);
    for (const mode of ['default','cinema','fulltab']) {
      const cases = [['double','double'],['p','f'],['Shift+t','button']];
      if (mode === 'fulltab') cases.push(['p','button'],['p','double']);
      for (const [shortcut, entry] of cases) {
        console.log('Pantalla completa', mode, entry, shortcut);
        if (mode === 'cinema') await press('t');
        if (mode === 'fulltab') await press('Shift+t');
        await check(mode === 'fulltab');
        assert.equal(await theater(),Number(mode === 'cinema'));
        if (entry === 'f') await press('f');
        else if (entry === 'double') await player.dblclick();
        else {
          await player.hover();
          await player.locator('.ytp-fullscreen-button').first().click();
        }
        await page.waitForFunction(()=>!!document.fullscreenElement);
        await btn.waitFor({state:'hidden'});
        await pip.waitFor({state:'hidden'});
        if (shortcut === 'double') await player.dblclick();
        else await press(shortcut);
        await page.waitForFunction(()=>!document.fullscreenElement);
        await floating(shortcut === 'p');
        await check(mode === 'fulltab' || shortcut === 'Shift+t');
        assert.equal(await theater(),Number(mode === 'cinema' && shortcut !== 'Shift+t'));
        if (shortcut === 'p') {
          await press('p');
          await floating(false);
        }
        await press('Escape');
        await check(false);
      }
    }
    await page.locator('input[name="search_query"]').first().focus({timeout:3000});
    await press('Shift+t');
    await press('p');
    await floating(false);
    await check(false);
    console.log('OK');
  } finally { await ctx.close(); }
})();
