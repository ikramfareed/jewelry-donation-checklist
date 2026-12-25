'use strict';
const key = 'jewelryDonationChecklistV1';
const fresh = () => ({ items: [], steps: {} });
const validTypes = ['Rings','Necklaces','Bracelets','Earrings','Watches','Brooches / pins','Pendants / charms','Other jewelry'];
const validConditions = ['Wearable','Needs repair','Broken / incomplete','Unsure'];
let data = fresh();
try {
  const raw = JSON.parse(localStorage.getItem(key) || 'null');
  if (raw && Array.isArray(raw.items)) {
    data.items = raw.items.filter(i => i && typeof i.id === 'string' && validTypes.includes(i.type) && validConditions.includes(i.condition) && Number.isSafeInteger(i.quantity) && i.quantity >= 1 && i.quantity <= 999);
    if (raw.steps && typeof raw.steps === 'object') data.steps = raw.steps;
  }
} catch { /* Start with a clean checklist if stored data is unavailable. */ }
const el = id => document.getElementById(id);
const steps = [...document.querySelectorAll('[data-step]')];
const doneCount = () => steps.filter(s => data.steps[s.dataset.step] === true).length;
function say(message){el('message').textContent=message;}
function save() {try { localStorage.setItem(key,JSON.stringify(data)); return true; } catch { say('Could not save on this device. Export your checklist before closing.'); return false; }}
function render(){
  el('total').textContent=data.items.reduce((n,i)=>n+i.quantity,0);
  el('types').textContent=new Set(data.items.map(i=>i.type)).size;
  el('progress').textContent=doneCount()+'/'+steps.length;
  const list=el('items');list.replaceChildren();
  if(!data.items.length){const li=document.createElement('li');li.className='empty';li.textContent='No items yet. Add the jewelry you want to sort.';list.append(li);}
  for(const item of data.items){
    const li=document.createElement('li'), text=document.createElement('div'), title=document.createElement('strong'), detail=document.createElement('small'), btn=document.createElement('button');
    title.textContent=item.quantity+' × '+item.type;detail.textContent=item.condition;
    text.append(title,detail);btn.type='button';btn.className='remove';btn.textContent='Remove';btn.setAttribute('aria-label','Remove '+title.textContent);
    btn.addEventListener('click',()=>{data.items=data.items.filter(i=>i.id!==item.id);say('Item removed.');save();render();});li.append(text,btn);list.append(li);
  }
  steps.forEach(s=>s.checked=data.steps[s.dataset.step]===true);
  el('clear').disabled=!data.items.length&&!doneCount();
}
el('add').addEventListener('submit',event=>{
  event.preventDefault();const type=el('type').value,condition=el('condition').value,quantity=Number(el('quantity').value);
  if(!validTypes.includes(type)||!validConditions.includes(condition)||!Number.isInteger(quantity)||quantity<1||quantity>999){say('Choose a valid item and quantity from 1 to 999.');return;}
  data.items.push({id:crypto.randomUUID(),type,condition,quantity});say('Item added.');save();render();el('quantity').value='1';
});
steps.forEach(s=>s.addEventListener('change',()=>{data.steps[s.dataset.step]=s.checked;say('Progress updated.');save();render();}));
el('clear').addEventListener('click',()=>{if(confirm('Clear all items and preparation steps?')){data=fresh();say('Checklist cleared.');save();render();}});
el('export').addEventListener('click',()=>{
  const rows=['JEWELRY DONATION CHECKLIST','', 'Items: '+el('total').textContent, ...data.items.map(i=>i.quantity+' x '+i.type+' — '+i.condition),'','Preparation:',...steps.map(s=>(s.checked?'[x] ':'[ ] ')+s.parentElement.textContent.trim()),'', 'Confirm eligibility and packing instructions with your chosen program.'];
  const url=URL.createObjectURL(new Blob([rows.join('\n')],{type:'text/plain;charset=utf-8'}));
  const a=document.createElement('a');a.href=url;a.download='jewelry-donation-checklist.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),3000);say('Checklist exported.');
});
render();
