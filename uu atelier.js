// Presets replace the whole look. Outfit and optional hair pairing are separate.
const standard={shape:'balanced',height:0,shoulders:0,waist:0,hips:0,cheeks:0,ears:0,blush:42,
  skin:'porcelain',hair:'bare',dye:'#57354a',pin:'none',outfit:'basic',fabric:'original'};
const yesterday={...standard,hair:'bob',skin:'peach',outfit:'denim',dye:'#392538'};
const pearl={...standard,hair:'buns',pin:'pearls',outfit:'ballet',dye:'#af80c5',blush:62};
const state={look:{...standard},panel:'body',stream:null,photoUrl:null,origin:'creator'};
const $=selector=>document.querySelector(selector);
const $$=selector=>[...document.querySelectorAll(selector)];
const screens=Object.fromEntries($$('[data-screen]').map(el=>[el.dataset.screen,el]));
const image=$('[data-character-image]'),stage=$('.character-stage'),panel=$('#choices');
const visual={basic:'assets/image-1素人uu.png'};
let heldHair=null;
const available=!!window.uuStudio;
const combinations={
  basic:['bare','#57354a','none'],denim:['bob','#392538','none'],wrap:['curls','#392538','none'],
  satin:['waves','#eac392','none'],cloud:['curls','#57354a','flower'],track:['pony','#eac392','none'],
  city:['braids','#392538','none'],noir:['pixie','#392538','none'],ballet:['buns','#af80c5','pearls']
};
for(const id of Object.keys(combinations)){
  if(!visual[id])visual[id]='assets/UU-look-'+id+'.png?v=8';
}
const fields={
  body:['Body shape','shape',{slender:'Elongated',balanced:'Balanced',soft:'Soft'}],
  height:['Height','height',{'-65':'Petite','0':'Mid','65':'Tall'}],
  face:['Face','cheeks',{}],
  skin:['Skin tone','skin',{porcelain:'Shell',peach:'Peach',honey:'Honey',cocoa:'Cocoa',umber:'Umber'}],
  hair:['Hair','hair',{bare:'Bare',bob:'Bob',buns:'Buns',waves:'Waves',curls:'Curls',pony:'Pony',braids:'Braids',pixie:'Pixie'}],
  outfit:['Outfit','outfit',{basic:'Basic',denim:'Denim',wrap:'Wrap',satin:'Satin',cloud:'Cloud',track:'Track',city:'City',noir:'Noir',ballet:'Ballet'}]
};
const ranges={
  body:[['shoulders','Shoulders'],['waist','Waist'],['hips','Hips']],
  height:[['height','Stature',-80,80]],
  face:[['cheeks','Cheeks'],['ears','Ear tips'],['blush','Blush',0,100]]
};
const colors={porcelain:'#ffddce',peach:'#ffc1a2',honey:'#dd915e',cocoa:'#a15937',umber:'#67382a'};
const dyes={'#392538':'Ink','#57354a':'Cacao','#eac392':'Honey','#e28dae':'Rose','#af80c5':'Lilac','#86badb':'Sky'};
const fabrics={original:'Original','#ffa4c9':'Petal','#bc92fc':'Iris','#71c5ed':'Lagoon','#6ecbb8':'Mint','#efac67':'Apricot'};
function snapshot(mayuu){
  const data={mayuu,look:{...state.look},panel:state.panel,origin:state.origin};
  if(mayuu==='pickup' && document.body.dataset.activeScreen==='pickup')data.phase=pickup.dataset.phase;
  return data;
}
function remember(name){
  history.replaceState(snapshot(name),'',name==='creator'?'#creator-shell':location.hash);
}
function showScreen(name){
  clearTimeout(productionTimer);
  if(name==='scan')window.uuStudio?.preloadDefault();
  if(name==='keychain'){
    $('[data-design-status]').textContent='';
    window.dispatchEvent(new Event('mayuu:print'));
  }
  if(name==='pickup'){
    updatePrint();
    const phase=history.state?.phase;
    showPickupPhase(['ready','collected'].includes(phase)?phase:'confirm');
  }
  document.body.dataset.activeScreen=name;
  const slot={creator:'.editor-view',confirmation:'.preview-view',studio:'.studio-view'}[name];
  if(slot&&stage.parentElement!==$(slot))$(slot).append(stage);
  Object.entries(screens).forEach(([k,el])=>{
    el.classList.toggle('is-active',k===name);el.inert=k!==name;el.setAttribute('aria-hidden',String(k!==name));
  });
  window.scrollTo(0,0);window.dispatchEvent(new Event('mayuu:resize'));
}
function summary(name){
  const s=state.look;
  if(name==='height')return s.height>0?'+'+s.height:String(s.height);
  if(name==='face')return 'Blush '+s.blush+'%';
  const [,key,labels]=fields[name];return labels[s[key]];
}
function sync(){
  const look=state.look;
  $$('[data-panel]').forEach(button=>{
    button.querySelector('small').textContent=summary(button.dataset.panel);
    button.setAttribute('aria-expanded',String(button.dataset.panel===state.panel));
  });
  $$('[data-preset]').forEach(button=>{
    const preset=button.dataset.preset==='default'?standard:yesterday;
    button.setAttribute('aria-pressed',String(Object.keys(preset).every(k=>preset[k]===look[k])));
  });
  $$('[data-pick]').forEach(button=>{
    const key=button.dataset.pick;
    button.setAttribute('aria-pressed',String(button.dataset.value===String(look[key])));
    button.disabled=key==='dye'&&look.hair==='bare';
  });
  $$('.fine-controls input').forEach(input=>{
    input.value=look[input.name];input.nextElementSibling.textContent=Number(input.value)>0?'+'+input.value:input.value;
  });
  const pair=$('[data-pair]');
  if(pair){
    const [hair,dye,pin]=combinations[look.outfit];
    const match=hair===look.hair&&dye===look.dye&&pin===look.pin;
    pair.textContent=match?(heldHair?'Undo hair':'Hair matched'):'Match hairstyle';
    pair.disabled=match&&!heldHair;
    pair.title=heldHair?'Restore the previous hairstyle, colour and accessories':match?
      'Hair and accessories match this outfit':'Try the hairstyle, colour and accessories for this outfit';
  }
  const summaryText=['body','skin','hair','outfit'].map(summary).join(' · ');
  $('[data-selection]').textContent=image.alt=summaryText;
  stage.querySelector('canvas').setAttribute('aria-label',summaryText+'. Drag to turn.');
  Object.assign(stage.dataset,{shape:look.shape,hair:look.hair,tone:look.skin,outfit:look.outfit,height:look.height});
  if(image.getAttribute('src')!==visual[look.outfit])image.src=visual[look.outfit];
  const print=$('[data-keychain-character]');
  if(print.dataset.signature!==JSON.stringify(look)){
    print.src=image.src;print.dataset.signature=JSON.stringify(look);delete print.dataset.rendered;delete print.dataset.garment;
  }
  window.dispatchEvent(new CustomEvent('mayuu:asset',{detail:{...look}}));
  $('[data-save-status]').textContent='';
  if(document.body.dataset.activeScreen==='creator')remember('creator');
}
function inputs(host,specs,values,change){
  specs.forEach(([key,label,min=-50,max=50,step=1])=>{
    const row=document.createElement('label');row.className='adjust';
    row.innerHTML='<span>'+label+'</span><input type="range" name="'+key+'" min="'+min+'" max="'+max+'" step="'+step+'"><output></output>';
    const input=row.querySelector('input');input.value=values[key];row.lastChild.textContent=input.value;
    input.oninput=()=>{row.lastChild.textContent=input.value;change(key,Number(input.value))};
    host.append(row);
  });
}
function pick(host,key,value,label,html){
  const button=document.createElement('button');
  button.dataset.pick=key;button.dataset.value=value;button.innerHTML=html;
  button.setAttribute('aria-label',label);button.title=label;
  button.onclick=()=>{if(['hair','pin','dye','outfit'].includes(key))heldHair=null;state.look[key]=key==='height'?Number(value):value;sync()};
  host.append(button);return button;
}
function rowOptions(key,title,options,swatch=true){
  const row=document.createElement('div');row.className='mini-options';
  row.innerHTML='<span>'+title+'</span>';
  for(const [value,label] of Object.entries(options)){
    const btn=pick(row,key,value,label,swatch?'':label);
    if(swatch){btn.className='pigment';btn.style.setProperty('--pigment',value==='original'?'linear-gradient(135deg,#fff,#efd4ec,#a5b7fa)':value)}
  }
  $('.fine-controls').append(row)
}
function openPanel(name){
  if(!available && name) name='outfit';
  state.panel=name;stage.dataset.focus=['hair','face'].includes(name)?'face':'full';
  panel.hidden=!name;$('.creator-continue').hidden=!!name;
  if(name){
    const [title,key,options]=fields[name];panel.dataset.category=name;$('#panel-title').textContent=title;
    const host=$('.panel-options'),fine=$('.fine-controls');host.replaceChildren();fine.replaceChildren();
    const order=name==='height'?['-65','0','65']:Object.keys(options);
    for(const value of order){
      let label=options[value],visual=name==='skin'?'<i class="tone-swatch" style="--tone:'+colors[value]+'"></i>':
        '<img alt="" src="assets/UU-option-'+name+'-'+value+'.png?v=8">';
      pick(host,key,value,label,'<span class="sample">'+visual+'</span><b>'+label+'</b>').className='panel-option panel-option--'+name;
    }
    if(ranges[name])inputs(fine,ranges[name],state.look,(k,v)=>{state.look[k]=v;sync()});
    if(name==='hair')rowOptions('dye','Colour',dyes);
    if(name==='hair')rowOptions('pin','Detail',{none:'None',pearls:'Pearls',flower:'Bloom'},false);
    if(name==='outfit'&&available){
      rowOptions('fabric','Tint',fabrics);
      const btn=document.createElement('button');
      btn.className='pair-hair';btn.type='button';btn.dataset.pair='';
      btn.onclick=()=>{
        const [hair,dye,pin]=combinations[state.look.outfit];
        const current=state.look;
        if(heldHair){
          Object.assign(current,heldHair);heldHair=null;
        }else{
          heldHair={hair:current.hair,dye:current.dye,pin:current.pin};
          Object.assign(current,{hair,dye,pin});
        }
        sync();
      };
      fine.append(btn);
    }
    $('.panel-context').textContent=({face:'Closed eyes, a little colour.',height:'Adjust height with both feet grounded.',skin:'Your features stay the same.',hair:'',body:'',outfit:''})[name];
    $('[data-next]').innerHTML=(name==='outfit'?'PREVIEW UU':'CHOOSE OUTFIT')+' <span>↗</span>';
    $('.panel-context').hidden=!$('.panel-context').textContent;
  }
  sync();
}
function closePanel(){
  const last=state.panel;openPanel(null);if(last)$('[data-panel="'+last+'"]').focus({preventScroll:true});
}
$$('[data-panel]').forEach(btn=>btn.onclick=()=>openPanel(btn.dataset.panel));
$('[data-panel-close]').onclick=closePanel;
$('[data-next]').onclick=()=>state.panel==='outfit'?preview():openPanel('outfit');
$$('[data-preset]').forEach(btn=>btn.onclick=()=>{
  heldHair=null;
  const base=btn.dataset.preset==='default';state.look={...(base?standard:yesterday)};openPanel(base?'body':'outfit')
});
$('[data-retry]').onclick=sync;
if(!available){
  image.hidden=false;
  $('.fallback-note').hidden=false;
  $$('[data-action="studio"],[data-panel]:not([data-panel="outfit"])').forEach(b=>b.hidden=true);
  document.body.classList.add('flat');
  document.querySelector('.panel-context').hidden=true;
}
const video = $('[data-camera]');
const canvas = $('[data-scan-canvas]');
const placeholder = $('[data-scan-placeholder]');
const scanStatus = $('[data-scan-status]');
const scanPhoto = $('[data-scan-photo]');
const captureButton = $('[data-action="capture"]');
const retakeButton = $('[data-action="retake"]');
const continueButton = $('[data-action="continue"]');
const personalReference = $('[data-personal-reference]');
const personalPhoto = $('[data-personal-photo]');

let cameraRequest = 0;
async function openCamera() {
  try {
    stopCamera();
    if (!navigator.mediaDevices?.getUserMedia) throw new Error("Camera unavailable");
    const request=++cameraRequest;
    const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" }, audio: false });
    if (request!==cameraRequest) {stream.getTracks().forEach(t=>t.stop());return;}
    state.stream=stream;
    video.srcObject = state.stream;
    video.hidden = false;
    scanPhoto.hidden = true;
    placeholder.hidden = true;
    captureButton.hidden = false;
    retakeButton.hidden = true;
    continueButton.hidden = true;
    scanStatus.textContent = "FRAME YOURSELF, THEN TAKE A PHOTO";
  } catch (error) {
    scanStatus.textContent = "CAMERA UNAVAILABLE / USE A PHOTO OR SKIP";
  }
}

function stopCamera() {
  cameraRequest++;
  state.stream?.getTracks().forEach((track) => track.stop());
  state.stream = null;
  video.srcObject = null;
  video.hidden = true;
}

function showPhoto(src) {
  scanPhoto.src = src;
  scanPhoto.hidden = false;
  personalPhoto.src = src;
  personalReference.hidden = false;
  placeholder.hidden = true;
  captureButton.hidden = true;
  retakeButton.hidden = false;
  continueButton.hidden = false;
  scanStatus.textContent = "YOUR PHOTO IS READY / CONTINUE WHEN YOU ARE";
}

function capturePhoto() {
  if (!state.stream || !video.videoWidth) { scanStatus.textContent = "CAMERA IS STARTING / TRY AGAIN"; return; }
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  canvas.getContext("2d").drawImage(video, 0, 0, canvas.width, canvas.height);
  showPhoto(canvas.toDataURL("image/jpeg", 0.9));
  stopCamera();
}

function usePhoto(file) {
  if (!file) return;
  stopCamera();
  if (state.photoUrl) URL.revokeObjectURL(state.photoUrl);
  state.photoUrl = URL.createObjectURL(file);
  showPhoto(state.photoUrl);
}

function goToCreator(){
  stopCamera();showScreen('creator');openPanel(!available||state.look.outfit!=='basic'?'outfit':'body');remember('creator');
}
function move(name,hash){
  const current=document.body.dataset.activeScreen;
  if(name==='studio')state.origin=current;
  remember(current);
  history.pushState(snapshot(name),'',hash);showScreen(name);
}
function preview(){move('confirmation','#preview');$('[data-action="edit"]').focus({preventScroll:true})}
function backTo(target){
  if(history.state?.mayuu===document.body.dataset.activeScreen)history.back();
  else showScreen(target);
}
window.addEventListener('popstate',event=>{
  const data=event.state;
  showScreen(data?.mayuu||'creator');
  if(data?.look){heldHair=null;state.look={...data.look};state.origin=data.origin;openPanel(data.panel)}
  if(data?.mayuu==='studio')setupCamera();
});
document.addEventListener('keydown',event=>{
  if(event.key!=='Escape')return;
  const screen=document.body.dataset.activeScreen;
  if(screen==='creator')closePanel();
  if(screen==='studio')backTo(state.origin);
  if(screen==='confirmation')backTo('creator');
  if(screen==='keychain')backTo('confirmation');
  if(screen==='pickup')backTo('keychain');
});
function saveVersion(key,status){
  try{
    const s=state.look;
    localStorage.setItem(key,JSON.stringify({...s,body:s.shape,version:3,savedAt:new Date().toISOString()}));
    if(key==='mayuu-saved-character')showSaved();
    status.textContent='Saved on this device';
  }catch{status.textContent='Saving is unavailable in this browser.'}
}
const defaults={zoom:1,focus:.1,tilt:0,exposure:100,light:'opal'},settings={...defaults};
function lightStudio(){
  $('.photo-frame').dataset.light=settings.light;
  $$('[data-light]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.light===settings.light)));
  window.uuStudio?.setup(settings);
}
function setupCamera(){
  const controls=$('[data-camera-options]');controls.replaceChildren();
  inputs(controls,[['zoom','Zoom',.85,2.35,.05],['focus','Framing',-.5,.85,.005],['tilt','Angle',-24,24],['exposure','Light',55,135]],settings,
    (k,v)=>{settings[k]=v;lightStudio()});
  lightStudio();
}
$$('[data-action="studio"]').forEach(button=>button.onclick=()=>{
  move('studio','#studio');setupCamera();$('[data-photo-message]').textContent='';
});
$('[data-action="leave-studio"]').onclick=()=>backTo(state.origin);
$$('[data-light]').forEach(el=>el.onclick=()=>{settings.light=el.dataset.light;lightStudio()});
$('[data-camera-reset]').onclick=()=>{Object.assign(settings,defaults);window.uuStudio.reset();setupCamera()};
$('[data-grid]').onclick=event=>{
  const g=$('.guides');g.hidden=!g.hidden;event.currentTarget.setAttribute('aria-pressed',String(!g.hidden));
};
$('[data-shoot]').onclick=()=>{
  try{
    const link=document.createElement('a');link.href=window.uuStudio.capture();
    link.download='MAYUU-'+Date.now()+'.png';document.body.append(link);link.click();link.remove();
    $('[data-photo-message]').textContent='PNG · 1600 × 2000';
  }catch{$('[data-photo-message]').textContent='Wait for UU to load, then try again.'}
};
$('[data-action="camera"]').onclick = openCamera;
$('[data-action="capture"]').onclick = capturePhoto;
$('[data-action="retake"]').onclick = openCamera;
$('[data-action="continue"]').onclick = goToCreator;
$('[data-action="skip"]').onclick = goToCreator;
$('[data-photo-input]').onchange = event => { usePhoto(event.target.files[0]); event.target.value = ""; };
$('[data-action="preview"]').onclick = preview;
$('[data-action="edit"]').onclick = () => backTo("creator");
$('[data-action="save"]').onclick = () => saveVersion("mayuu-saved-character", $("[data-save-status]"));
const printImage=$('[data-keychain-character]');
const pickup=screens.pickup;
const displayButton=$('.machine-screen');
const trayButton=$('.machine-tray');
const machineAction=$('[data-action="use-machine"]');
const keychainStatus=$('[data-keychain-status]');
let productionTimer;

// The machine and the finished charm share the editor's front render.
function updatePrint(){
  for(const copy of $$('[data-print-copy]')){
    if(copy.src!==printImage.src)copy.src=printImage.src;
  }
}
printImage.addEventListener('load',updatePrint);
const phases={
  confirm:['Confirm your UU on the in-store machine to make your acrylic keychain.', 'CONFIRM & MAKE', 'Confirm your UU'],
  making:['The machine is making your keychain. Watch the tray below the screen.', 'MAKING YOUR UU…', 'Making your keychain'],
  ready:['Your keychain is ready. Tap the lit tray to take it home.', 'COLLECT KEYCHAIN', 'Ready to collect'],
  collected:['Your UU, now a little keepsake. Save a copy of your design to take with you.', 'SAVE DESIGN', '']
};
function showPickupPhase(phase){
  clearTimeout(productionTimer);
  const done=phase==='collected';
  const [guide,action,label]=phases[phase];
  pickup.dataset.phase=phase;
  $('.machine').hidden=done;
  $('.collected-charm').hidden=!done;
  $('#pickup-title span').textContent=done?'TAKE IT':'IN-STORE';
  $('#pickup-title em').textContent=done?'HOME.':'PICKUP.';
  $('[data-pickup-guide]').textContent=guide;
  $('[data-display-label]').textContent=label;
  displayButton.disabled=phase!=='confirm';
  trayButton.disabled=phase!=='ready';
  machineAction.textContent=action;
  machineAction.disabled=phase==='making';
  keychainStatus.textContent='';
}
function useMachine(){
  if(document.body.dataset.activeScreen!=='pickup')return;
  switch(pickup.dataset.phase){
    case 'confirm':
      showPickupPhase('making');
      productionTimer=setTimeout(()=>{
        showPickupPhase('ready');
        remember('pickup');
      },matchMedia('(prefers-reduced-motion:reduce)').matches?100:1800);
      break;
    case 'ready':
      showPickupPhase('collected');
      remember('pickup');
      machineAction.focus({preventScroll:true});
      break;
    case 'collected':
      saveKeychainDesign();
      break;
  }
}

// Local keepsake only. No photos, orders or personal data leave the device.
// file: pages cannot always export canvases containing local PNGs.
// Load the original PNG bytes only for this fallback.
let localPrintAssets;
async function printableImage(outfit){
  if(location.protocol!=='file:' || printImage.src.startsWith('data:'))return printImage;
  if(!localPrintAssets){
    localPrintAssets=new Promise((resolve,reject)=>{
      const bundle=document.createElement('script');
      bundle.onload=resolve;
      bundle.onerror=()=>{localPrintAssets=null;reject(new Error('Missing local illustrations'))};
      bundle.src='assets/UU-keychain-flat.js?v=8';
      document.head.append(bundle);
    });
  }
  await localPrintAssets;
  const original=new Image();
  original.src=window.mayuuFlatPrints[outfit];
  await original.decode();
  return original;
}
async function saveKeychainDesign(){
  const from=document.body.dataset.activeScreen;
  const status=from==='pickup'?keychainStatus:$('[data-design-status]');
  const outfit=state.look.outfit;
  try{
    if(!printImage.complete||!printImage.naturalWidth||stage.getAttribute('aria-busy')==='true'){
      status.textContent='Please wait for your design to load.';
      return;
    }
    const art=await printableImage(outfit);
    if(document.body.dataset.activeScreen!==from || state.look.outfit!==outfit)return;
    const card=document.createElement('canvas');
    card.width=1080;card.height=1440;
    const ctx=card.getContext('2d');
    const paper=ctx.createLinearGradient(0,0,0,1440);
    paper.addColorStop(0,'#fffcf7');paper.addColorStop(1,'#f6e8e8');
    ctx.fillStyle=paper;ctx.fillRect(0,0,1080,1440);
    ctx.textAlign='center';ctx.fillStyle='#34283a';ctx.font='46px Georgia,serif';
    ctx.fillText('M A Y U U',540,124);
    ctx.save();
    ctx.fillStyle='#fffaf9';ctx.strokeStyle='#e5c2c2';ctx.lineWidth=3;
    ctx.shadowColor='#82465c29';ctx.shadowBlur=48;ctx.shadowOffsetY=28;
    ctx.beginPath();ctx.roundRect(224,305,632,868,[312,312,182,182]);ctx.fill();ctx.stroke();ctx.restore();
    ctx.lineWidth=8;ctx.strokeStyle='#b88760';ctx.beginPath();ctx.arc(540,252,62,0,2*Math.PI);
    ctx.moveTo(540,314);ctx.lineTo(540,364);ctx.stroke();
    const scale=Math.min(565/art.naturalWidth,760/art.naturalHeight);
    const w=art.naturalWidth*scale,h=art.naturalHeight*scale;
    ctx.drawImage(art,540-w/2,750-h/2,w,h);
    ctx.fillStyle='#934365';ctx.font='italic 66px Georgia,serif';
    ctx.fillText('Every Body is MAYUU.',540,1300);
    ctx.fillStyle='#725f69';ctx.font='22px Arial,sans-serif';
    ctx.fillText('MY UU    /    ACRYLIC KEYCHAIN DESIGN',540,1375);
    const link=document.createElement('a');
    link.href=card.toDataURL('image/png');
    link.download='MAYUU-'+outfit+'-keychain.png';
    document.body.append(link);link.click();link.remove();
    saveVersion('mayuu-keychain-idea',status);
  }catch{status.textContent='Could not save the design. Please try again.'}
}
function openKeychain(){
  move('keychain','#keychain');
  $('[data-action="confirm-keychain"]').focus({preventScroll:true});
}
function openPickup(){
  move('pickup','#pickup');
  machineAction.focus({preventScroll:true});
}
$('[data-action="keychain"]').onclick=openKeychain;
$('[data-action="back-to-uu"]').onclick=()=>backTo('confirmation');
$('[data-action="confirm-keychain"]').onclick=openPickup;
$('[data-action="back-to-design"]').onclick=()=>backTo('keychain');
$('[data-action="save-design"]').onclick=saveKeychainDesign;
machineAction.onclick=displayButton.onclick=trayButton.onclick=useMachine;
window.addEventListener("pagehide", stopCamera);


const entry=new URLSearchParams(location.search),saved=history.state;
if(saved?.look && screens[saved.mayuu]){
  state.look={...standard,...saved.look};state.origin=saved.origin;
  showScreen(saved.mayuu);openPanel(saved.panel);if(saved.mayuu==='studio')setupCamera();
}else if(['#creator-shell','#keychain','#pickup'].includes(location.hash)){
  const destination=location.hash;
  if(entry.get("state")==="warmBalanced")state.look={...yesterday,outfit:entry.get('outfit')==='styled'?'denim':'basic'};
  if(entry.get("look")==="pearl")state.look={...pearl};
  const outfit=entry.get('look');
  if(Object.hasOwn(combinations,outfit)){
    const [hair,dye,pin]=combinations[outfit];
    state.look={...standard,outfit,hair,dye,pin};
  }
  if(entry.get('state')==='darkSoft')state.look={...standard,shape:'soft',skin:'cocoa',hair:'curls',outfit:entry.get('outfit')==='styled'?'wrap':'basic'};
  if(entry.get('state')==='lightElongated')state.look={...standard,shape:'slender',hair:'waves',dye:'#eac392',outfit:entry.get('outfit')==='styled'?'ballet':'basic'};
  goToCreator();
  if(destination==='#creator-shell'&&entry.get('panel')==='hair'&&available)openPanel('hair');
  if(destination!=='#creator-shell'){
    move('confirmation','#preview');
    move('keychain','#keychain');
    if(destination==='#pickup')move('pickup','#pickup');
  }
}else showScreen("scan");

// Keep a saved avatar recoverable across sessions without retaining photo data.
function showSaved(){
  const restore=$('[data-restore]');
  try{
    const saved=JSON.parse(localStorage.getItem('mayuu-saved-character'));
    if(saved?.version!==3 || !available)return;
    const look={...standard};
    for (const name of Object.keys(look)) {
      if(typeof saved[name]!==typeof look[name])return;
      look[name]=saved[name];
    }
    if(!Object.hasOwn(fields.hair[2],look.hair)||!Object.hasOwn(fields.body[2],look.shape)||
      !Object.hasOwn(colors,look.skin)||!Object.hasOwn(visual,look.outfit)||
      !Object.hasOwn(dyes,look.dye)||!Object.hasOwn(fabrics,look.fabric))return;
    restore.hidden=false;
    restore.onclick=()=>{heldHair=null;state.look={...look};openPanel('outfit')};
  }catch{restore.hidden=true}
}
showSaved();
