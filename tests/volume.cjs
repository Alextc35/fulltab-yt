const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const ext = path.resolve(__dirname, '../extension');

// Vídeo local con una señal de prueba de baja amplitud. Medir a ambos
// lados del GainNode permite comprobar la ganancia con la salida silenciada.
const fixture = `<!doctype html>
<style>
#movie_player{width:900px;height:340px;position:relative;background:#141414}
video{width:100%;height:280px}.ytp-volume-slider{height:40px}
.ytp-volume-panel{width:56px}.ytp-left-controls{margin-left:60px}
.ytp-volume-slider-handle{position:absolute;top:14px}
</style>
<div id="movie_player">
<video class="html5-main-video" loop playsinline></video>
<div class="ytp-left-controls"><div class="ytp-volume-area">
<div class="ytp-volume-panel ytp-volume-control-hover" role="slider" tabindex="0">
<div class="ytp-volume-slider"><div class="ytp-volume-slider-handle"></div></div>
</div></div></div></div><input>
<script>
const player=document.getElementById('movie_player'), video=player.querySelector('video');
player.getVolume=()=>Math.round(video.volume*100);
player.setVolume=n=>video.volume=n/100;
player.mute=()=>video.muted=true;
player.unMute=()=>video.muted=false;

async function start() {
  const ctx=new AudioContext(), audio=ctx.createMediaStreamDestination();
  const tone=ctx.createOscillator(), quiet=ctx.createGain();
  quiet.gain.value=0.04;
  tone.connect(quiet).connect(audio);
  tone.start();
  const canvas=document.createElement('canvas'), stream=canvas.captureStream(12);
  stream.addTrack(audio.stream.getAudioTracks()[0]);
  const recorder=new MediaRecorder(stream);
  const data=[];
  recorder.ondataavailable=e=>data.push(e.data);
  recorder.onstop=()=>{
    video.src=URL.createObjectURL(new Blob(data,{type:recorder.mimeType}));
    video.play();
    ctx.close();
  };
  recorder.start();
  for(let i=0;i<18;i++){
    canvas.getContext('2d').fillRect(i,0,1,1);
    await new Promise(resolve=>setTimeout(resolve,80));
  }
  recorder.stop();
}
const connect=MediaElementAudioSourceNode.prototype.connect;
MediaElementAudioSourceNode.prototype.connect=function(gain) {
  const input=this.context.createAnalyser(), output=this.context.createAnalyser();
  connect.call(this,input);
  gain.connect(output);
  function peak(analyser){
    const data=new Float32Array(analyser.fftSize);
    analyser.getFloatTimeDomainData(data);
    return Math.max(...data);
  }
  window.ratio=()=>peak(output)/peak(input);
  return connect.call(this,gain);
};
document.addEventListener('click', start, {once:true});
</script>`;

(async()=>{
  const ctx=await chromium.launchPersistentContext('',{
    channel:'chromium',headless:true,
    args:['--mute-audio','--disable-extensions-except='+ext,'--load-extension='+ext]
  });
  try {
    const page=ctx.pages()[0];
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.setDefaultTimeout(6000);
    await page.route('**/*',route=>route.fulfill({contentType:'text/html',body:fixture}));
    await page.goto('https://www.youtube.com/watch?v=fixture');
    await page.locator('video').click();
    await page.waitForFunction(()=>!!document.querySelector('video')?.videoWidth);
    const panel=page.locator('.ytp-volume-panel');
    await panel.hover();
    await page.waitForTimeout(300);
    const box=await panel.boundingBox();
    assert.ok(box);
    const move=level=>page.mouse.move(box.x+6+level*44/100,box.y+20,{steps:10});
    async function check(level,limit){
      await page.waitForTimeout(310);
      assert.equal(await panel.getAttribute('aria-valuenow'),String(level));
      assert.equal(await panel.getAttribute('aria-valuemax'),String(limit));
      assert.equal((await panel.boundingBox())?.width,12+44*limit/100);
      if(level>=100){
        const ratio=await page.evaluate('window.ratio?.()');
        if(level>100 || ratio!==undefined){
          console.log(level,ratio);
          assert.ok(Math.abs(ratio-level/100)<0.04);
        }
      }
    }
    await move(50);
    await page.mouse.down();
    await check(50,100);
    await move(100);
    await check(100,200);
    assert.equal(await page.evaluate('typeof window.ratio'),'undefined');
    await move(200);
    await check(200,300);
    await move(300);
    await check(300,400);
    await move(450);
    await check(400,400);
    await page.mouse.up();
    await panel.focus();
    await page.keyboard.press('ArrowDown');
    await check(395,400);
    await page.mouse.move(box.x+30,box.y+20);
    await page.mouse.wheel(0,-100);
    await check(400,400);
    await page.evaluate('video.muted=true');
    await check(0,100);
    await page.evaluate('video.muted=false');
    await check(400,400);
    await move(400);
    await page.mouse.down();
    await move(100);
    await page.mouse.up();
    await check(100,200);
    await panel.focus();
    await page.keyboard.press('ArrowUp');
    await check(105,200);
    await page.evaluate("window.dispatchEvent(new Event('yt-navigate-start'))");
    await check(100,200);
    assert.deepEqual(errors,[]);
    console.log('OK');
  } finally {await ctx.close();}
})();
