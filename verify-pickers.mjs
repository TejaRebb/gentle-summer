// Run from the Marginalia folder with Playwright Chromium installed.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch();
try {
  const p=await browser.newPage({viewport:{width:800,height:700}});
  p.setDefaultTimeout(3500);
  const errors=[];
  p.on('pageerror',e=>errors.push(e));
  await p.setContent('<input id="before" type="date"><form style="width:210px"></form>');
  await p.addStyleTag({path:'wwwroot/styles.css'});
  await p.addStyleTag({path:'wwwroot/pickers.css'});
  await p.addScriptTag({path:'wwwroot/pickers.js'});
  const count=selector=>p.locator(selector).count();
  assert.equal(await count('.pk-native'),0);
  await p.evaluate(()=>{
    document.querySelector('form').innerHTML=`
    <label><span id="caption">Choice</span><select id="s" title="Which" class="w-where"><option value="">Choose</option><optgroup label="A &amp; B"><option disabled>Skip</option><option value="a">&lt;b&gt;A</option><option value="b">B</option></optgroup></select></label>
    <input type="date" id="d" value="2024-02-29">
    <input type="time" id="t" value="10:07">
    <input type="datetime-local" required id="dt">
    <input type="time" required id="rt">
    <input type="date" required id="rd">
    <select multiple></select><select size="2"></select><input type="month"><input type="week"><input type="number">
    <input id="off" type="date" disabled>`;
    window.events=[];
    for(const type of ['input','change']) document.addEventListener(type,e=>window.events.push([e.target.id,e.type]));
  });
  assert.equal(await count('.pk-native'),9);
  assert.equal(await count('.pk-btn'),8);
  assert(await p.isDisabled('#off + button'));
  assert.equal(await p.getAttribute('.w-where.dd-btn','title'),'Which');
  await p.click('#caption');
  assert.equal(await p.innerText('.dd-g'),'A & B');
  await p.keyboard.press('ArrowDown');
  assert.equal(await p.innerText(':focus'),'<b>A');
  await p.keyboard.press('Enter');
  assert.equal(await p.inputValue('#s'),'a');
  assert.deepEqual(await p.evaluate(()=>events.splice(0)),[['s','input'],['s','change']]);
  await p.keyboard.press('ArrowUp');
  await p.keyboard.press('Escape');
  assert.equal(await count('.pk-pop'),0);
  await p.evaluate(()=>document.querySelector('form').reset());
  await p.waitForTimeout(30);
  assert.equal(await p.inputValue('#s'),'');
  assert.equal(await p.innerText('.dd-btn .dd-v'),'<b>A');
  await p.click('#d + button');
  assert.equal(await count('.dp-d'),42);
  assert.equal(await p.getAttribute('.dp-d:first-child','data-d'),'2024-01-29');
  assert.equal(await p.getAttribute(':focus','data-d'),'2024-02-29');
  await p.click('[data-nav="1"]');
  assert.equal(await p.textContent('.dp-t'),'March 2024');
  await p.click('.dp-d.out[data-d="2024-02-26"]');
  assert.equal(await p.inputValue('#d'),'2024-02-26');
  await p.click('#rd + button');
  assert.equal(await count('[data-act=clear]'),0);
  await p.click('[data-act=today]');
  assert(await p.inputValue('#rd'));
  assert.equal(await p.innerText('#t + button'),'10:07 am');
  await p.click('#t + button');
  assert.equal(await count('.dd-o'),97);
  assert.equal(await count('.dd-o.on'),0);
  await p.click('[data-v="23:45"]');
  assert.equal(await p.innerText('#t + button'),'11:45 pm');
  await p.click('#rt + button');
  assert.equal(await count('.dd-o'),96);
  await p.keyboard.press('Tab');
  assert.equal(await count('.pk-pop'),0);
  await p.evaluate(()=>events.length=0);
  await p.click('.pk-dt .dp-btn');
  await p.click('[data-act=today]');
  const date=await p.inputValue('#dt');
  assert(date.endsWith('T09:00'));
  assert.deepEqual(await p.evaluate(()=>events.splice(0)),[['dt','input'],['dt','change']]);
  await p.click('.pk-dt .tp-btn');
  await p.click('[data-v="12:15"]');
  assert.equal(await p.inputValue('#dt'),date.slice(0,11)+'12:15');
  await p.click('.pk-dt .dp-btn');
  await p.click('[data-act=clear]');
  await p.click('.pk-dt .tp-btn');
  await p.click('[data-v="02:15"]');
  assert.equal(await p.inputValue('#dt'),'');
  await p.evaluate(()=>{
    document.documentElement.dataset.theme='dark';
    const el=document.createElement('input');
    el.type='date';el.id='edge';
    document.body.append(el);
  });
  await p.locator('#edge + button').evaluate(b=>b.style.cssText='position:fixed;right:0;bottom:0;width:150px');
  await p.click('#edge + button');
  const box=await p.locator('.dp-pop').boundingBox();
  assert(box.x+box.width<=793&&box.y+box.height<660);
  await p.evaluate(()=>document.querySelector('#edge + button').remove());
  assert.equal(await count('.pk-pop'),0);
  assert.deepEqual(errors.map(e=>e.message),['n is not defined']);
  console.log('Picker controls, Q1, keyboard, events, dates, 96 slots, combined input, edge placement and removal passed.');
} finally { await browser.close(); }
