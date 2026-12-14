const $=s=>document.querySelector(s), main=$('main'), dialog=$('dialog'),nav=$('nav');
const arrow='<svg><use href="#arrow"/></svg>',phone='<svg><use href="#phone"/></svg>';
const services=[
['Modular kitchens',9,'Plan storage, worktops and lighting around the way you cook.'],
['Living rooms',10,'Arrange seating, lighting and finishes around the way you gather.'],
['Bedrooms',12,'Pair soft lighting with bedside storage and a custom headboard.'],
['Wardrobes',15,'Combine hanging rails, shelves and drawers to suit your clothes.'],
['Dining spaces',16,'Choose seating, table proportions and lighting for shared meals.'],
['TV units',2,'Frame your screen with concealed wiring and tailored shelving.'],
['False ceilings',4,'Define the room with a ceiling plan for recessed lights and fans.'],
['Full home interiors',6,'Coordinate furniture, colours and finishes across your home.']];
const examples=[[10,'Sunlit living room',1],[9,'White oak kitchen',0],[12,'Charcoal bedroom',2],[16,'Garden dining room',4],[15,'Timber wardrobe',3],[2,'Media wall',5],[8,'Kitchen with open shelving',0],[1,'Walnut and leather lounge',1],[13,'Bedroom in sage',2],[4,'Recessed lighting',6],[6,'Open-plan retreat',7],['k6','City bedroom',2]];
const slides=[[10,'Living room'],[9,'Modular kitchen'],[12,'Bedroom'],[16,'Dining space']];
let slide=0;
const btn=(title,to)=>'<a class="btn" href="#'+to+'">'+title+arrow+'</a>';
function card(pic,title,action){return '<button class="card" onclick="'+action+'"><div><img loading="lazy" width="800" height="600" alt="" src="'+pic+'.jpg"></div><h3>'+title+arrow+'</h3></button>'}
function serviceCards(ids){return ids.map(i=>card(services[i][1],services[i][0],'showItem('+i+',true)')).join('')}
function showItem(i,service=false){
const [pic,title,id]=service?[services[i][1],services[i][0],i]:examples[i];
$('#detail').innerHTML='<img src="'+pic+'.jpg" alt="'+title+'"><div class="info"><h3>'+title+'</h3><p>'+services[id][2]+'</p>'+btn('Get a quote','quote/'+id)+'</div>';dialog.showModal()}
$('.close').onclick=()=>dialog.close();dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
function change(step){slide=(slide+step+slides.length)%slides.length;document.querySelectorAll('.hero img').forEach((el,i)=>el.classList.toggle('on',i===slide));$('.count b').textContent='0'+(slide+1);$('.line i').style.width=(slide+1)*25+'%';$('.controls strong').textContent=slides[slide][1]}
function home(){
main.innerHTML=`<div class="hero">${slides.map(([pic,name],i)=>'<img class="'+(i?'':'on')+'" src="'+pic+'.jpg" alt="'+name+'" fetchpriority="'+(i?'low':'high')+'">').join('')}
<div class="intro"><div class="label">Custom home interiors</div><h1>Bringing your<br><em>vision to life.</em></h1><div class="actions">${btn('Explore services','services')}<a class="btn ghost" href="#quote">Get a quote</a></div></div>
<div class="controls"><div class="count"><b>01</b><div class="line"><i></i></div><span>04</span></div><div class="count"><strong aria-live="polite"></strong><button class="prev" aria-label="Previous interior" onclick="change(-1)">${arrow}</button><button aria-label="Next interior" onclick="change(1)">${arrow}</button></div></div></div>
<div class="benefits"><div><svg viewBox="0 0 40 40"><path d="M3 15 11 6h18l8 9-17 20zM3 15h34M20 35l-8-20 8-9 8 9-8 20M11 6l1 9m17-9-1 9"/></svg>Premium quality</div><div><svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="16"/><path d="M20 9v11l8 5"/></svg>On-time delivery</div><div><svg viewBox="0 0 40 40"><path d="M6 28 29 5l6 6-23 23-8 2zM6 28l6 6M25 9l6 6M15 18 4 7l4-4 11 11m6 6 11 11-5 5-11-11M8 11l3-3M26 31l3-3"/></svg>Customized designs</div></div>
<section><div class="row"><h2>Explore by room</h2><a href="#services">All services →</a></div><div class="grid">${serviceCards([0,1,2])}</div></section>`;change(-slide)
}
function quote(id){
main.innerHTML=`<section class="split"><div><div class="label">Get a quote</div><h2>Tell us about your home</h2><p>Submit your details to DreamHomez for a quote. You can also message us on WhatsApp after submitting.</p>
<form><label>Full name<input autocomplete="name" name="Name" required maxlength="80" pattern=".*\\S.*"></label><label>Mobile number<input name="Mobile" type="tel" autocomplete="tel" required pattern="[+]?[0-9 ]{10,18}" title="Enter a mobile number with at least 10 digits"></label>
<label>Property location<input name="Location" required maxlength="120" placeholder="Area or city"></label><label>Property type<select name="Property" required><option value="">Select</option>${['1 BHK','2 BHK','3 BHK','4+ BHK','Villa','Commercial','Other'].map(x=>'<option>'+x+'</option>').join('')}</select></label>
<label>Service required<select required name="Service"><option value="">Select</option>${services.map(([n],i)=>'<option '+(i===Number(id)?'selected':'')+'>'+n+'</option>').join('')}<option>Multiple rooms</option></select></label>
<label>Budget (optional)<input name="Budget" placeholder="Approx. ₹" maxlength="40"></label><label class="wide">Project details (optional)<textarea name="Details" rows="3" maxlength="600"></textarea></label>
<label class="wide">Enquire with<select id="recipient"><option value="919346708994">Mulla Abbas · 9346708994</option><option value="919394848967">Shaik Faisal · 9394848967</option></select></label>
<button class="btn wide">Submit enquiry ${arrow}</button></form></div><img src="1.jpg" alt="Warm living room with timber and leather furniture"></section>`;
const form=$('form'),mobile=form.elements.Mobile; mobile.oninput=()=>mobile.setCustomValidity('');
let submissionId=crypto.randomUUID();form.addEventListener("input",()=>submissionId=crypto.randomUUID());form.onsubmit=async e=>{e.preventDefault();if(mobile.value.replace(/\D/g,'').length<10){mobile.setCustomValidity('Enter at least 10 digits');mobile.reportValidity();return}
let message='Hello DreamHomez, I would like a quote.\n'+Array.from(new FormData(form)).filter(([k,v])=>v.trim()).map(([k,v])=>k+': '+v.trim()).join('\n');const to=$('#recipient').value,submit=form.querySelector('button');
if(submit.disabled)return;
const payload={...Object.fromEntries(new FormData(form)),id:submissionId,Contact:to==='919346708994'?'Mulla Abbas':'Shaik Faisal'};
submit.disabled=true;submit.textContent='Saving…';form.querySelectorAll('input,select,textarea').forEach(el=>el.disabled=true);
try{
const result=await fetch('/api/enquiries',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
if(!result.ok||!(await result.json()).saved)throw Error();
form.parentElement.innerHTML='<div class="label">Enquiry received</div><h2>Your details are saved.</h2><p>Our team can now review your request. You may also send a copy to '+payload.Contact+' on WhatsApp.</p><a class="btn" target="_blank" rel="noopener noreferrer">Open WhatsApp</a><p><a href="#home">Return home →</a></p>';
$('.split .btn').href='https://wa.me/'+to+'?text='+encodeURIComponent(message);scrollTo(0,0)
}catch{
form.querySelectorAll('input,select,textarea,button').forEach(el=>el.disabled=false);submit.textContent='Retry submission';
if(!form.querySelector('[role=alert]'))form.insertAdjacentHTML('beforeend','<p class="wide" role="alert">We could not confirm your enquiry. Check your details and retry, or call us below.</p>')
}
}}
function toggle(open){nav.classList.toggle('open',open);$('#menu').setAttribute('aria-expanded',open);$('#menu').textContent=open?'×':'☰'}
$('#menu').onclick=()=>toggle(!nav.classList.contains('open'));nav.onclick=()=>toggle(false);
function welcome(){
  const cover=document.createElement('div');
  cover.className='welcome';
  cover.setAttribute('aria-label','DreamHomez Interiors');
  cover.setAttribute('role','region');
  cover.innerHTML=`
    <div class="entry-photo"></div>
    <div class="entry-copy">
      <svg class="entry-mark" aria-hidden="true" viewBox="0 0 108 86">
        <path d="M3 46 54 5l51 41M15 41v36h78V41M24 37l30-24 30 24"/>
        <path d="M30 41h10c24 0 24 29 0 29H30m4-29v29m26-29v29m18-29v29M60 55h18M56 41h8m10 0h8M56 70h8m10 0h8"/>
      </svg>
      <h1>Dream<em>Homez</em></h1>
      <div class="entry-sub">Interiors</div>
      <a class="enter" href="#home">Enter home ${arrow}</a>
    </div>`;
  document.body.prepend(cover);
  document.body.classList.add('at-entry');
  for(const el of [$('header'),main,$('footer')])el.inert=true;
  const enter=cover.querySelector('.enter');
  enter.onclick=e=>{
    if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
    e.preventDefault();
    if(cover.classList.contains('opening'))return;
    function finish(){
      if(!cover.isConnected)return;
      location.hash='home';
    }
    if(matchMedia('(prefers-reduced-motion: reduce)').matches)return finish();
    cover.classList.add('opening');
    cover.addEventListener('animationend',event=>{
      if(event.animationName==='openRoom')finish();
    });
    setTimeout(finish,1450);
  };
}
function render(){
const oldCover=$('.welcome');
if(oldCover){
  oldCover.remove();
  document.body.classList.remove('at-entry');
  for(const el of [$('header'),main,$('footer')])el.inert=false;
}
if(/^#projects(?:\/|$)/.test(location.hash)){
  const oldFilter=location.hash.split('/')[1];
  history.replaceState(null,'','#services/'+(/^[0-7]$/.test(oldFilter)?oldFilter:'all'));
}
const [route='home',id]=(location.hash.slice(1)||'home').split('/');dialog.close();toggle(false);
document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('active',a.hash==='#'+route));
if(route==='services'){
  const filter=id!==undefined && services[Number(id)]?Number(id):-1;
  const filters=['All rooms',...services.map(x=>x[0])].map((name,i)=>
    '<a '+(filter===i-1?'class="active" aria-current="true" ':'')+'href="#services/'+(i?i-1:'all')+'">'+name+'</a>').join('');
  const designs=examples.map(([pic,name,category],i)=>
    filter===-1||filter===category?card(pic,name,'showItem('+i+')'):'').join('');
  main.innerHTML=`<section><div class="label">Our services</div><h1>What would you like to design?</h1>
    <p>Choose a service to see what’s included and request a quote.</p>
    <div class="grid">${serviceCards(services.map((_,i)=>i))}</div>
    <div class="ideas" style="margin-top:64px;padding-top:20px;border-top:1px solid #d4c2af">
      <h2>Design inspiration</h2><p>Browse reference photos by room. Select a design to request a quote for a similar space.</p>
      <div class="filters">${filters}</div><div class="grid">${designs}</div>
    </div></section>`;
  if(id!==undefined){
    $('.ideas').scrollIntoView({block:'start'});
    $('.filters .active').focus({preventScroll:true});
    return;
  }
}
else if(route==='quote')quote(id);
else if(route==='contact')main.innerHTML=`<section class="split"><div><div class="label">Contact</div><h1>Let’s talk interiors.</h1><p>Call our team to discuss your room, budget and timeline, or share your requirements on WhatsApp.</p><a class="contact" href="tel:+919346708994">${phone}Mulla Abbas <b>9346708994</b></a><a class="contact" href="tel:+919394848967">${phone}Shaik Faisal <b>9394848967</b></a><br>${btn('Get a quote','quote')}</div><img src="16.jpg" alt="Dining space with garden views"></section>`;
else if(!location.hash||route==='welcome'){home();welcome()}
else if(!oldCover)home();
else {main.tabIndex=-1;main.focus({preventScroll:true})}
window.scrollTo(0,0)}
window.onhashchange=render;render()
