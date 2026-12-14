const $=s=>document.querySelector(s),main=$('main');
const escapeHTML=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const e=escapeHTML;
const money=n=>n.toLocaleString('en-IN',{currency:'INR',style:'currency',maximumFractionDigits:2});
const when=v=>new Date(v).toLocaleString('en-IN',{timeZone:'Asia/Kolkata',dateStyle:'medium',timeStyle:'short'});
let data,active,query='',stage='',filter='',dirty=false;
const options=(values,selected)=>values.map(v=>'<option '+(v===selected?'selected':'')+'>'+e(v)+'</option>').join('');
async function api(payload){
 const response=await fetch('/api/admin/data',payload?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)}:{cache:'no-store'});
 const result=await response.json().catch(()=>null);
 if(!response.ok||!result)throw Error(result?.message||'Unable to reach your dashboard. Check your sign-in and retry.');
 return result;
}
const heading='<header><a class="brand" href="/">Dream<i>Homez</i></a><small>OWNER DASHBOARD</small></header>';
function message(v){$('#notice').textContent=v}
function table(){
 const rows=data.rows.filter(r=>(!stage||r.stage===stage)&&(!filter||r.contact===filter)&&[r.name,r.id,r.mobile,r.location,r.property,r.service].join(' ').toLowerCase().includes(query.toLowerCase().trim()));
 $('#total').textContent=rows.length+' of '+data.rows.length;
 $('#list').innerHTML=rows.map(r=>`<button class="record" data-id="${e(r.id)}"><span><b>${e(r.name)}</b><small>${e(r.mobile)}</small></span><span>${e(r.service)}<small>${e(r.property)} · ${e(r.location)}</small></span><span>${e(r.contact)}<small>${when(r.received)} IST</small></span><span><em>${e(r.stage)}</em><small>Alert · ${e(r.state||'Not sent')}</small></span><strong>›</strong></button>`).join('')||'<p class="empty">No enquiries match this view.</p>';
}
async function load(){
 data=await api();
 data.rows.forEach(r=>{r.stage||='New';r.items=JSON.parse(r.items||'[]')});
 main.innerHTML=heading+`<div class="top"><h1>Enquiries</h1><div class="actions"><button id="refresh">Refresh</button><button id="mail">Email alerts · ${data.sender?'On':'Off'}</button><a class="primary" href="/api/enquiries.xlsx">Download Excel ↓</a></div></div>
 <div class="stats">${[['All enquiries',data.rows.length],['New',data.rows.filter(r=>r.stage==='New').length],['Visits scheduled',data.rows.filter(r=>r.stage==='Visit scheduled').length],['Confirmed',data.rows.filter(r=>r.stage==='Confirmed').length]].map(([n,v])=>'<div>'+n+'<b>'+v+'</b></div>').join('')}</div>
 <div class="filters"><input type="search" id="search" placeholder="Search name, mobile, location or service" aria-label="Search enquiries" value="${e(query)}"><select id="stage" aria-label="Filter by stage"><option value="">All stages</option>${options(data.stages,stage)}</select><select id="contact" aria-label="Filter by contact"><option value="">All contacts</option>${options([...new Set(data.rows.map(r=>r.contact))],filter)}</select><small id="total"></small></div>
 <div id="list"></div><p>All times are in IST. Open an enquiry to plan a visit or prepare a quotation.</p>
 <dialog aria-label="Owner settings and enquiry details"><button class="close" aria-label="Close">×</button><div id="panel"></div><p role="status" id="notice"></p></dialog>`;
 $('#refresh').onclick=refresh;
 $('#search').oninput=ev=>{query=ev.target.value;table()};
 $('#stage').onchange=ev=>{stage=ev.target.value;table()};
 $('#contact').onchange=ev=>{filter=ev.target.value;table()};
 $('#list').onclick=ev=>{const row=ev.target.closest('[data-id]');if(row)openRecord(data.rows.find(r=>r.id===row.dataset.id))};
 $('#mail').onclick=mailSettings;
 $('.close').onclick=()=>{if(!dirty||confirm('Discard unsaved changes?')){$('dialog').close();dirty=false;$('#panel').innerHTML=''}};
 $('dialog').oncancel=ev=>{ev.preventDefault();$('.close').click()};
 table();
}
async function refresh(){try{await load()}catch(err){alert(err.message)}}
function panel(html){dirty=false;$('#panel').innerHTML=html;message('');$('dialog').showModal();$('dialog').scrollTop=0}
function mailSettings(){
 panel(`<h2>Email alerts</h2><p>${data.sender?'Connected sender · '+e(data.sender):'Notifications are off.'}</p>
 <p>Each new enquiry triggers a short alert to <b>${e(data.owner||'the configured owner')}</b>. Only the reference number is included. Existing enquiries are not emailed automatically.</p>`+
 (data.editable?`<p>Create a <a href="https://resend.com/api-keys" target="_blank" rel="noopener noreferrer">Resend sending key</a>. Use a verified sender, or the test sender if your Resend account uses the owner email above.</p>
 <form id="setup"><label>Sender email<input type="email" required name="sender" value="${e(data.sender||'onboarding@resend.dev')}"></label><label>Sending API key<input required name="token" type="password" autocomplete="off" placeholder="re_…"></label>
 <p>The key is encrypted before storage. Connecting sends a test email to the owner.</p><button class="primary">Send test &amp; enable</button></form>${data.sender?'<button id="disconnect">Turn off &amp; remove key</button>':''}`:'<p>Manage email configuration in the hosting environment.</p>'));
 if(!data.editable)return;
 $('#setup').onsubmit=async ev=>{ev.preventDefault();const form=ev.target,button=form.querySelector('button');button.disabled=true;message('Testing sender…');try{await api({action:'connect',...Object.fromEntries(new FormData(form))});form.reset();await load();alert('Test accepted by Resend. Check your inbox.')}catch(err){message(err.message);button.disabled=false}};
 if($('#disconnect'))$('#disconnect').onclick=async()=>{try{await api({action:'disconnect'});await load()}catch(err){message(err.message)}};
}
function line(item={label:'',qty:1,rate:''}){
 if($('#lines').children.length>=30)return message('You can add up to 30 items.');
 $('#lines').insertAdjacentHTML('beforeend',`<div class="line"><input required maxlength="120" aria-label="Item or measurement" placeholder="Kitchen cabinets · sq ft" value="${e(item.label)}"><input required type="number" step=".01" min=".01" max="100000" aria-label="Quantity" value="${e(item.qty)}"><input required type="number" step=".01" min="0" max="100000000" aria-label="Unit price in rupees" value="${e(item.rate)}"><button type="button" aria-label="Remove line">×</button></div>`);
 recalc()
}
function items(){return Array.from(document.querySelectorAll('.line'),l=>{const [name,q,r]=l.querySelectorAll('input');return {label:name.value.trim(),qty:Number(q.value),rate:Number(r.value)}})}
const amount=i=>Math.round(i.qty*i.rate*100)/100;
const total=rows=>rows.reduce((sum,i)=>sum+amount(i),0);
function recalc(){$('#price').textContent=money(total(items()))}
function openRecord(r){
 active=r;
 const phone=r.mobile.replace(/\D/g,''),num=phone.length===10?'91'+phone:phone;
 panel(`<small>ENQUIRY · ${e(r.id.slice(0,8))} · ${when(r.received)} IST</small><h2>${e(r.name)}</h2>
 <div class="actions"><a href="tel:+${num}">Call ${e(r.mobile)}</a><a href="https://wa.me/${num}" target="_blank" rel="noopener noreferrer">WhatsApp ↗</a></div>
 <p>${e(r.property)} · ${e(r.location)}<br>${e(r.service)} · Budget ${e(r.budget||'unspecified')}<br>Contact · ${e(r.contact)}</p>
 <p class="notes">${e(r.details)}</p><p>Owner alert · <span id="state">${e(r.state||'Not sent')}</span> ${data.sender&&r.state!=='Accepted'?'<button id="retry">Send alert</button>':''}</p>
 <form id="edit"><div class="pair"><label>Stage<select name="stage">${options(data.stages,r.stage)}</select></label><label>Site visit (IST)<input name="visit" type="datetime-local" value="${e(r.visit)}"></label></div>
 <label>Private notes<textarea name="notes" maxlength="2000" rows="3">${e(r.notes)}</textarea></label>
 <h3>Quotation</h3><div class="linehead"><small>Item / unit</small><small>Qty</small><small>Rate (₹)</small></div><div id="lines"></div>
 <div class="top"><button type="button" id="add">+ Add item</button><b id="price"></b></div>
 <div class="actions"><button class="primary" type="submit">Save changes</button><button type="button" id="print">Print / Save PDF</button></div></form>`);
 const form=$('#edit');
 r.items.forEach(line);recalc();
 form.oninput=()=>{dirty=true;message('');recalc()};
 $('#add').onclick=()=>{line();dirty=true};
 $('#lines').onclick=ev=>{if(ev.target.tagName==='BUTTON'){ev.target.parentElement.remove();dirty=true;recalc()}};
 if($('#retry'))$('#retry').onclick=async ev=>{const b=ev.target;b.disabled=true;try{const result=await api({action:'retry',id:r.id});$('#state').textContent=result.state;if(result.state==='Accepted'){r.state=result.state;b.remove();table()}else b.disabled=false}catch(err){message(err.message);b.disabled=false}};
 form.onsubmit=async ev=>{
  ev.preventDefault();const updates={...Object.fromEntries(new FormData(form)),items:items()};
  if(updates.stage==='Visit scheduled'&&!updates.visit)return message('Choose a visit date and time.');
  const button=form.querySelector('[type=submit]');button.disabled=true;
  try{const result=await api({action:'save',id:r.id,revision:r.revision||'',...updates});dirty=false;Object.assign(r,updates,result);await load();openRecord(data.rows.find(x=>x.id===r.id));message('Changes saved.')}catch(err){message(err.message);button.disabled=false}
 };
 $('#print').onclick=()=>{if(!form.reportValidity())return;const rows=items();if(!rows.length||rows.some(i=>!i.label))return message('Add at least one complete quotation item.');
 const print=document.createElement('div');print.id='paper';
 print.innerHTML=`<h2>DreamHomez Interiors</h2><p>Quotation · ${e(r.id.slice(0,8))} · ${when(new Date())} IST</p><h3>${e(r.name)}</h3><p>${e(r.service)} · ${e(r.property)} · ${e(r.location)}</p>
 <table><thead><tr><th>Item</th><th>Quantity</th><th>Unit price</th><th>Amount</th></tr></thead><tbody>${rows.map(i=>'<tr><td>'+e(i.label)+'</td><td>'+i.qty+'</td><td>'+money(i.rate)+'</td><td>'+money(amount(i))+'</td></tr>').join('')}</tbody></table><h3>Total · ${money(total(rows))}</h3><p>Contact · ${e(r.contact)} · ${r.contact==='Mulla Abbas'?'9346708994':'9394848967'}</p>`;
 document.body.append(print);window.print();print.remove()
 };
}
window.addEventListener('beforeunload',event=>{if(dirty){event.preventDefault();event.returnValue=''}});
load().catch(err=>{main.textContent=err.message});
