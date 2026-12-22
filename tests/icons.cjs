const {chromium}=require('playwright');

(async()=>{
 const browser=await chromium.launch({channel:'chromium'});
 const page=await browser.newPage();
 await page.setContent(`<style>body{margin:0}svg{width:100%}</style>
 <svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">
 <linearGradient id="red" x2="0.4" y2="1"><stop stop-color="#ff505b"/><stop offset="1" stop-color="#ec003a"/></linearGradient>
 <rect x="0" y="1" width="32" height="30" rx="8" fill="url(#red)"/>
 <path transform="translate(2.8 2.8) scale(1.1)" d="M4 4h16q2 0 2 2v12q0 2-2 2H4q-2 0-2-2V6q0-2 2-2ZM10 8H6v3m8 5h4v-3" fill="none" stroke="white" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`);
 for(const width of [16,32,48,128]){
 await page.setViewportSize({width,height:width});
 await page.screenshot({path:'extension/icons/'+width+'.png',omitBackground:true});
 }
 await browser.close();
})();