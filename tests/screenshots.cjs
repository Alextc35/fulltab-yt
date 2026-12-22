const { chromium } = require('playwright');
const path = require('node:path');
const fs = require('node:fs');
const ext = path.resolve(__dirname, '../extension');
const out = path.resolve(__dirname, '../docs/images');

(async () => {
  fs.mkdirSync(out,{recursive:true});
  const ctx = await chromium.launchPersistentContext('', {
    channel: 'chromium', headless: true, viewport: {width:960,height:540},
    deviceScaleFactor: 1.5, colorScheme:'dark', locale:'es-ES',
    args: ['--disable-extensions-except='+ext, '--load-extension='+ext,'--mute-audio']
  });
  try {
    const page = ctx.pages()[0];
    page.setDefaultTimeout(12000);
    await page.goto('https://www.youtube.com/watch?v=c87Vxgl1c90',{waitUntil:'domcontentloaded'});
    await page.locator('button').filter({hasText:/Rechazar todo|Reject all/i}).first().click({timeout:9500}).catch(()=>{});
    await page.waitForTimeout(3600);
    const player = page.locator('#movie_player');
    const video = player.locator('video.html5-main-video').first();
    const full = player.locator('.ft-toggle');
    const pip = player.locator('.ft-pip');
    await page.waitForFunction(() => document.title.includes('New DeskTab'));
    await full.waitFor();
    await video.evaluate(async v => {
      if (!(v instanceof HTMLVideoElement)) throw new Error('El reproductor no contiene un vídeo válido');
      v.muted = true;
      await v.play();
      v.pause();
      v.currentTime = 2.4;
    });
    await page.waitForFunction(() => {
      const v = document.querySelector('#movie_player video.html5-main-video');
      return v instanceof HTMLVideoElement && v.readyState >= 2 && !v.seeking &&
        v.currentTime < 3 && v.duration > 55 && v.duration < 57;
    });
    async function capture(name, control, label, detail = false) {
      await page.mouse.move(350,180);
      await control.hover();
      await player.locator('.ft-tip').filter({hasText:label}).waitFor();
      await page.waitForTimeout(450);
      const box = await player.boundingBox();
      if (!box) throw new Error('El reproductor no está visible');
      const clip = detail ? {x:box.x+box.width-408,y:box.y+box.height-116,width:408,height:116} : undefined;
      const file = path.join(out,name+(detail?'.png':'.jpg'));
      await page.screenshot({path:file,clip,...(detail?{}:{quality:90})});
      console.log(file);
    }
    await capture('youtube',full,'Modo FullTab');
    await capture('activar-fulltab',full,'Modo FullTab',true);
    await full.click();
    await page.waitForTimeout(500);
    await capture('fulltab',full,'Vista predeterminada');
    await capture('volver',full,'Vista predeterminada',true);
    await capture('activar-pip',pip,'Modo Imagen en Imagen',true);
    await pip.click();
    await page.waitForFunction(() => !!document.pictureInPictureElement);
    await capture('salir-pip',pip,'Salir de Imagen en Imagen',true);
    await pip.click();
    await page.waitForFunction(() => !document.pictureInPictureElement);
  } finally { await ctx.close(); }
})();
