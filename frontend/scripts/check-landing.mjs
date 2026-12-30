import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import { chromium } from 'playwright'
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined}),dir='/tmp/glocalizer-restyle-qa',errors=[],consoleErrors=[]
await fs.mkdir(dir,{recursive:true})
const base=process.env.PREVIEW_URL??'http://127.0.0.1:5173'
const heroFixture='data:image/webp;base64,'+(await fs.readFile(new URL('../src/assets/studio/hero-character.webp',import.meta.url))).toString('base64')
const resultFixture='data:image/jpeg;base64,'+(await fs.readFile(new URL('../src/assets/LandingAssets/Local-poster.jpg',import.meta.url))).toString('base64')
async function setup({width=1440,height=1024,lang='ko',motion='no-preference',state='empty'}={}){
 let ogqState=state
 const context=await browser.newContext({viewport:{width,height},reducedMotion:motion})
 await context.addInitScript(lang=>localStorage.setItem('glocalizer:siteLang',lang),lang)
 await context.route('https://**/*',r=>r.abort())
 await context.route('**/api/v1/**',r=>{
  const p=new URL(r.request().url()).pathname
  if(p.endsWith('/ogq/stickers'))return r.fulfill({status:ogqState==='failure'?503:200,json:{stickers:ogqState==='success'?Array.from({length:12},(_,i)=>({assetId:'sticker-'+i,title:'Sticker '+i,thumbnailUrl:heroFixture})):[]}})
  if(p.endsWith('/landing/showcases'))return r.fulfill({status:state==='failure'?503:200,json:{showcases:state==='success'?[{id:'test',kind:'localization',languageCode:'en',originalUrl:heroFixture,resultUrl:resultFixture,sortOrder:0}]:[]}})
  if(p.endsWith('/generation/config'))return r.fulfill({json:{enabled:true}})
  if(p.endsWith('/auth/me'))return r.fulfill({status:401,json:{error:{message:'Not signed in'}}})
  return r.fulfill({json:{projects:[]}})
 })
 const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&!m.text().includes('Failed to load resource'))consoleErrors.push(m.text())})
 await page.goto(base+'/',{waitUntil:'networkidle'});await page.locator('.main-restyle').waitFor();await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(650)
 return {context,page,setOgqState:value=>{ogqState=value}}
}
async function overflow(page,label){
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'page overflow '+label)
 const bad=await page.locator('main h1,main h2,main h3,header:not(.creator-voice-author)').evaluateAll(nodes=>nodes.filter(n=>{const r=n.getBoundingClientRect();return r.left<-.5||r.right>innerWidth+.5||n.scrollWidth>n.clientWidth+1}).map(n=>({text:n.textContent,rect:n.getBoundingClientRect().toJSON(),scroll:n.scrollWidth,client:n.clientWidth})))
 assert.deepEqual(bad,[],'text bounds '+label)
}
async function scene(page,i){await page.evaluate(i=>{const s=document.querySelector('.remake-story'),h=document.querySelector('header').offsetHeight;scrollTo(0,s.offsetTop-h+(s.offsetHeight-innerHeight+h)*(i/4+.1))},i);await page.waitForFunction(index=>document.querySelectorAll('.remake-scene-copy:not(.remake-scene-copy-sizer) .remake-scene-progress > span[data-active="true"]').length===index+1,i);await page.waitForTimeout(550)}
let cases=0
try {
for(const width of (process.env.LANDING_SKIP_MATRIX === '1' ? [] : [360,390,768,1280,1440]))for(const lang of ['ko','en','ja','zh']){
 const {page,context}=await setup({width,height:width<600?844:1024,lang})
 const label=`${width} ${lang}`
 assert.equal(await page.locator('html').getAttribute('lang'),lang)
 assert.equal(await page.locator('.remake-hero-art').count(),1)
 assert.equal(await page.locator('.remake-translation-strip').count(),1)
 assert.equal(await page.locator('.remake-video-intro').count(),0)
 const h=await page.locator('header.site-header').boundingBox(),title=await page.locator('h1').boundingBox();assert.ok(title.y>=h.height)
 await overflow(page,label)
 await page.screenshot({path:`${dir}/matrix-hero-${width}-${lang}.png`})
 for(let i=0;i<4;i++){
  await scene(page,i)
  const sceneTitles={ko:['이모티콘 생성','다국어 현지화','AI 문구 추천','출시 전 검토'],en:['Sticker creation','Caption localization','AI caption suggestions','Pre-release review'],ja:['スタンプ生成','多言語ローカライズ','AI文言の提案','公開前チェック'],zh:['表情生成','多语言本地化','AI文案推荐','发布前检查']}
  assert.equal(await page.locator('.remake-scene-copy:not(.remake-scene-copy-sizer) h2').innerText(),sceneTitles[lang][i])
  await overflow(page,`${label} scene ${i}`)
  const b=await page.evaluate(()=>{const c=document.querySelector('.remake-scene-copy:not(.remake-scene-copy-sizer)').getBoundingClientRect(),d=document.querySelector('.remake-device').getBoundingClientRect(),h=document.querySelector('header').getBoundingClientRect();return{copy:c.toJSON(),device:d.toJSON(),header:h.bottom,height:innerHeight}})
  assert.ok(b.copy.top>=b.header-1,JSON.stringify({label,i,...b}));assert.ok(b.device.bottom<=b.height+1,JSON.stringify({label,i,...b}))
  if(width<=900)assert.ok(b.device.top>=b.copy.bottom-1,JSON.stringify({label,i,...b}))
  if(width<=900) {
   const clearance=await page.locator('.remake-product-window').evaluate(n=>{const windowRect=n.getBoundingClientRect(),screen=n.querySelector('.remake-product-screen').getBoundingClientRect();return {top:screen.top-windowRect.top,height:windowRect.height}})
   assert.ok(clearance.top>=clearance.height*.049,`${label}: phone content clears camera cutout`)
  }

  assert.equal(await page.locator(width<=900?'.remake-device-frame-mobile':'.remake-device-frame-desktop').isVisible(),true)
  if(i===2){assert.equal(await page.locator('.remake-product-window[data-captured="true"] .remake-mock').count(),1,`${label}: scene ${i} mock`);assert.equal(await page.locator('.remake-product-live, .remake-product-capture').count(),0)}
  else if(lang==='ko')assert.equal(await page.locator('.remake-product-capture').evaluate(n=>n.naturalWidth),width<=900?390:1280)
  else assert.equal(await page.locator('.remake-product-live').getAttribute('src'),{0:'/generate',1:'/localize',3:'/review'}[i])
 }
 await page.locator('.remake-workflow-grid').scrollIntoViewIfNeeded();await page.waitForTimeout(850)
 const cards=page.locator('.remake-workflow-grid article')
 assert.equal(await cards.count(),3)
 for(let i=0;i<3;i++){
  await cards.nth(i).scrollIntoViewIfNeeded();await page.waitForTimeout(450)
  assert.equal(await cards.nth(i).getAttribute('data-visible'),'true')
  assert.ok(await cards.nth(i).locator(':scope > :first-child').evaluate(n=>n.classList.contains('remake-workflow-visual')&&(n.tagName==='IMG'||n.tagName==='VIDEO')))
  assert.equal(await cards.nth(i).locator('a').getAttribute('href'),['/generate','/localize','/review'][i])
 }
 await page.locator('.landing-ending').scrollIntoViewIfNeeded();await overflow(page,`${label} final`)
 assert.equal(await page.locator('.remake-final-card, .sample-switcher, .landing-footer-watermark').count(),0)
 assert.equal(await page.locator('.landing-ending img').count(),6)
 assert.equal(await page.locator('footer.landing-footer-compact').count(),1)
 await page.evaluate(()=>scrollTo(0,0));await page.locator('.remake-scroll-button').click();await page.waitForTimeout(1300)
 assert.ok((await page.locator('.remake-story').boundingBox()).y<=h.height+2)
 await page.locator('.landing-ending-cta').click();await page.waitForURL('**/dashboard')
 await context.close();cases++;console.log('matrix passed',label)
}
// The rotating headline reserves its longest phrase and pauses outside the hero.
{
 const {page,context}=await setup({width:390})
 const seen=new Set(),sizes=new Set()
 for(let i=0;i<22;i++) {
  const sample=await page.locator('.remake-hero-roll').evaluate(n=>{
   const r=n.getBoundingClientRect()
   return {width:r.width,height:r.height,visible:[...n.querySelectorAll('.roll-layer')].filter(layer=>[...layer.querySelectorAll('.animate-roll-word')].every(char=>{const b=char.getBoundingClientRect();return b.top>=r.top&&b.bottom<=r.bottom&&Number(getComputedStyle(char).opacity)>.99})).map(layer=>layer.textContent)}
  })
  sample.visible.forEach(word=>seen.add(word));sizes.add(`${sample.width}/${sample.height}`)
  await page.waitForTimeout(400)
 }
 assert.deepEqual([...seen].sort(),['만드세요','현지화하세요','검토하세요','AI로 추천 받으세요'].sort())
 assert.equal(sizes.size,1,'headline dimensions stay fixed')
 await page.locator('.remake-story').evaluate(n=>n.scrollIntoView({block:'start'}))
 await page.waitForFunction(()=>document.querySelector('.remake-hero').dataset.motionPaused==='true')
 assert.equal(await page.locator('.remake-hero .animate-roll-word').first().evaluate(n=>getComputedStyle(n).animationPlayState),'paused')
 const before=await page.locator('.remake-hero .animate-roll-word').first().evaluate(n=>getComputedStyle(n).transform)
 await page.waitForTimeout(200)
 assert.equal(await page.locator('.remake-hero .animate-roll-word').first().evaluate(n=>getComputedStyle(n).transform),before)
 await page.evaluate(()=>scrollTo(0,0))
 await page.waitForFunction(()=>document.querySelector('.remake-hero').dataset.motionPaused==='false')
 await context.close()
}
for(const width of [390,1440])for(const lang of ['ko','en','ja','zh']){
 const {page,context}=await setup({width,lang,motion:'reduce'})
 assert.equal(await page.locator('.remake-story-scene').count(),4)
 assert.equal(await page.locator('.remake-hero .animate-roll-word').first().evaluate(n=>getComputedStyle(n).animationName),'none')
 assert.equal(await page.locator('.remake-hero .roll-layer').nth(1).evaluate(n=>getComputedStyle(n).opacity),'0')
 assert.equal(await page.locator('.remake-workflow-grid article[data-visible="true"]').count(),3)
 assert.equal(await page.locator('.remake-video-intro').count(),0)
 await overflow(page,`reduced ${width} ${lang}`)
 await context.close()
}
for(const state of ['success','empty','failure']){
 const {page,context,setOgqState}=await setup({state})
 if(state==='success'){
  await page.locator('.remake-cases').waitFor();assert.equal(await page.locator('.remake-case-card').count(),1)
  const slider=page.locator('.remake-case-compare input');await slider.scrollIntoViewIfNeeded();await slider.focus();await page.keyboard.press('ArrowRight');assert.equal(await slider.inputValue(),'51')
  assert.ok((await page.locator('.remake-case-compare img').nth(1).getAttribute('style')).includes('51%'))
  await page.locator('.remake-ogq-proof').scrollIntoViewIfNeeded();assert.equal(await page.locator('.ogq-tilt-card img').count(),12)
  await page.screenshot({path:`${dir}/ogq-success.png`})
 }else{
  await page.locator('.ogq-gallery-error').waitFor();assert.equal(await page.locator('.remake-cases').count(),0)
  setOgqState('success')
  await page.locator('.ogq-gallery-error button').click()
  await page.locator('.ogq-tilt-card img').first().waitFor()
  await page.locator('.ogq-tilt-scene').scrollIntoViewIfNeeded()
  await page.waitForFunction(()=>document.querySelector('.ogq-tilt-scene').classList.contains('is-visible'))
  assert.equal(await page.locator('.ogq-tilt-card img').count(),12)
  const scene=await page.locator('.ogq-tilt-scene').boundingBox()
  await page.mouse.move(scene.x+scene.width*.7,scene.y+scene.height*.5)
  await page.waitForFunction(()=>document.querySelector('.ogq-tilt-scene').classList.contains('is-interacting'))

 }
 await context.close()
}
{
 const {page,context}=await setup({width:768,height:600})
 assert.equal(await page.locator('.remake-story-scene').count(),4);await overflow(page,'short viewport');await context.close()
}
// Header navigation, hero CTA, workflow links, and language switching stay usable.
{
 const {page,context}=await setup({width:390})
 for(const lang of ['en','ja','zh','ko']){
  await page.locator('footer .language-picker select').selectOption(lang)
  assert.equal(await page.locator('html').getAttribute('lang'),lang);await overflow(page,'switch '+lang)
 }
 for(const [selector,path] of [['.remake-hero-actions > button:first-child','/dashboard'],['#site-mobile-menu a[href="/service"]','/service'],['#site-mobile-menu a[href="/login"]','/login'],['.remake-workflow-link:nth-of-type(1)','/login?next=%2Fgenerate%3F']]){
  await page.goto(base+'/',{waitUntil:'networkidle'});
  if(selector.startsWith('#site-mobile-menu'))await page.locator('.site-mobile-menu > button').click()
  await page.locator(selector).first().click();await page.waitForURL(url=>url.pathname+url.search===path)
 }
 for(const i of [1,2]){await page.goto(base+'/',{waitUntil:'networkidle'});await page.locator('.remake-workflow-link').nth(i).click();await page.waitForURL('**'+['/generate','/localize','/review'][i])}
 await context.close()
}
assert.deepEqual(errors,[]);assert.deepEqual(consoleErrors,[])
await fs.writeFile(dir+'/checks.json',JSON.stringify({responsiveLocaleCases:cases,serviceSceneChecks:cases*4,reducedMotionCases:8,ogqStates:3,runtimeErrors:errors,consoleErrors},null,2))
console.log(`PASS: ${cases} viewport/locale matrix cases, ${cases * 4} scenes; rotating headline, 8 reduced-motion cases, OGQ/showcase states and navigation.`)

} finally { await browser.close() }
