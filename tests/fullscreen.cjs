const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const ext = path.resolve(__dirname, '../extension');

(async () => {
  const ctx = await chromium.launchPersistentContext('', {
    channel: 'chromium', headless: true,
    args: ['--disable-extensions-except='+ext, '--load-extension='+ext]
  });
  try {
    const page = ctx.pages()[0];
    page.setDefaultTimeout(3500);
    // Servir la página en memoria para que Chromium cargue el content script.
    await page.route('**/*', route => route.fulfill({
      contentType: 'text/html',
      body: `<style>#movie_player { width:640px; height:360px; background:black }</style>
        <ytd-watch-flexy>
          <div id="movie_player" tabindex="-1">
            <div class="ytp-right-controls"><button class="ytp-size-button">Cine</button></div>
          </div>
        </ytd-watch-flexy>
        <script>
          document.querySelector('#movie_player').ondblclick = () => {
            if (document.fullscreenElement) document.exitFullscreen();
            else document.documentElement.requestFullscreen();
          };
        </script>`
    }));
    await page.goto('https://www.youtube.com/watch?v=fixture');
    const player = page.locator('#movie_player');
    const button = page.locator('.ft-toggle');
    await button.waitFor();
    await page.keyboard.press('Shift+t');
    for (const expected of [true, true, false]) {
      if (!expected) await page.keyboard.press('Shift+t');
      await page.waitForTimeout(300);
      assert.equal(await button.getAttribute('aria-pressed'), String(expected));
      await player.dblclick();
      await page.waitForFunction(() => !!document.fullscreenElement);
      await player.dblclick();
      await page.waitForFunction(() => !document.fullscreenElement);
      await page.waitForTimeout(500);
      assert.equal(await player.evaluate(el => el.matches(':popover-open')), expected);
      assert.equal(await button.getAttribute('aria-pressed'), String(expected));
      console.log('Doble clic, FullTab restaurado:', expected);
    }
  } finally { await ctx.close(); }
})();
