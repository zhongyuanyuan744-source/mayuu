// Three.js, local GLB models, PNG fallback for browsers without WebGL.
(() => {
  const canvas = document.querySelector("[data-character-model]");
  const stage = canvas?.closest(".character-stage");
  if (!canvas || !stage || !window.THREE || !THREE.GLTFLoader || !window.MAYUU_MODELS) return;
  window.MAYUU_3D_STATUS = "initializing";

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power" });
  } catch (_) {
    window.MAYUU_3D_STATUS = "WebGL unavailable";
    return;
  }

  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.NoToneMapping;

  const scene = new THREE.Scene();
  const character = new THREE.Group();
  const keyFor={basic:'default',denim:'warmStyled',wrap:'deepStyled',ballet:'ballet',
    satin:'default',cloud:'default',track:'default',city:'warmStyled',noir:'warmStyled'};
  const light=new THREE.HemisphereLight(0xfff4ff,0xefe0fc,.76);
  const keyLight=new THREE.DirectionalLight(0xffece9,.62);
  keyLight.position.set(2,4,4);
  const rim=new THREE.DirectionalLight(0xdda8ff,.86);
  rim.position.set(-3,2,-3);
  scene.add(character,light,keyLight,rim);
  const camera=new THREE.OrthographicCamera(-1,1,1,-1,.01,20);
  const loader=new THREE.GLTFLoader(),cache=new Map();
  const reducedMotion=matchMedia('(prefers-reduced-motion:reduce)').matches;
  const turn=stage.querySelector(".turn"),slider=turn.querySelector("input");
  let requestId=0,current=null,targetY=0,config=null;
  const fallback=stage.querySelector('[data-character-image]');
  const hair=UUHair(),wardrobe=UUWardrobe(),doll=new THREE.Group();
  doll.add(wardrobe.root);
  character.add(doll);doll.scale.setScalar(1.88);doll.position.y=-.953;
  const sceneStyle={zoom:1,tilt:0,focus:0,light:'opal',exposure:100};
  const inStudio=()=>document.body.dataset.activeScreen==='studio';
  const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
  const smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t)};
  function crownTop(s){
    const crown=s?.hair==='pony'?1.184:s?.hair==='buns'?1.11:s?.hair==='curls'?1.08:1.05;
    return crown+.056+(s?.height||0)*.00188;
  }
  function compose(cam,ratio,mode){
    const photo=mode==='studio',face=mode==='face';
    const z=photo?sceneStyle.zoom:face?1.69:1;
    // Keep the swept tail in frame when the head turns. The face view follows height.
    const pony=config?.hair==='pony';
    const halfWidth=pony?.85:.665;
    const headroom=Math.max(0,crownTop(config)-(photo?1.215:1.3));
    const h=Math.max(2.43+(face?0:2*headroom),1.42/ratio,2*halfWidth*(face?z:1)/ratio)/z;
    const t=photo?sceneStyle.tilt*Math.PI/180:0;
    const f=photo?sceneStyle.focus:face?.53+(config?.height||0)*.00188:.085;
    Object.assign(cam,{top:h/2,bottom:-h/2,left:-h*ratio/2,right:h*ratio/2});
    cam.position.set(0,f+4*Math.sin(t),4*Math.cos(t));cam.lookAt(0,f,0);cam.updateProjectionMatrix();
    const [key,rimColor,fill]={opal:[0xfff4ed,0xe5acff,0xfff7ff],rose:[0xffb5b7,0xffd986,0xffe1d7],dusk:[0xc9caff,0xff93df,0xe6dfff]}[photo?sceneStyle.light:'opal'];
    keyLight.color.set(key);rim.color.set(rimColor);light.color.set(fill);
    let intensity=photo?sceneStyle.exposure/100:1;
    keyLight.intensity=.62*intensity;light.intensity=.76*intensity;rim.intensity=.82*intensity;
  }
  function sizeViewer(){
    const w=stage.clientWidth,h=stage.clientHeight;
    if(!w||!h)return;
    if(canvas.width!==Math.floor(w*renderer.getPixelRatio())||canvas.height!==Math.floor(h*renderer.getPixelRatio()))renderer.setSize(w,h,false);
    const focus=document.body.dataset.activeScreen==='creator'&&stage.dataset.focus==='face';
    compose(camera,w/h,inStudio()?'studio':focus?'face':'full');
    renderer.render(scene,camera);
  }
  const deliveries = new Map();
  window.mayuuDeliver = (key, encoded) => {
    const resolve = deliveries.get(key);
    if (!resolve) return;
    const raw = atob(encoded);
    const bytes = new Uint8Array(raw.length);
    for (let i=0;i<raw.length;i++) bytes[i]=raw.charCodeAt(i);
    resolve(bytes.buffer);
  };
  async function modelBytes(key,url) {
    if (location.protocol!=='file:') {
      const result=await fetch(url);
      if (!result.ok) throw Error("Could not load "+url);
      return result.arrayBuffer();
    }
    // Safari permits local script tags when file-to-file fetch is restricted.
    return new Promise((resolve,reject)=>{
      const script=document.createElement('script');
      const finish = () => {script.remove();deliveries.delete(key)};
      deliveries.set(key,data=>{finish();resolve(data)});
      script.src=url+'.js';
      script.onerror=()=>{finish();reject(Error("Missing local model "+key))};
      document.head.append(script);
    });
  }
  function unpack(data) {
    return new Promise((resolve,reject)=>loader.parse(data,"",gltf=>resolve(gltf.scene),reject));
  }
  const pending = new Map();
  function parseModel(key) {
    if(cache.has(key)) {
      const model=cache.get(key);
      cache.delete(key);cache.set(key,model);
      return Promise.resolve(model);
    }
    if(pending.has(key)) return pending.get(key);
    const job=loadModel(key).then(model=>{
      cache.set(key,model);
      return model;
    }).finally(()=>pending.delete(key));
    pending.set(key,job);
    return job;
  }
  function trimCache() {
    for(const [key,model] of cache) {
      if(cache.size<=3) break;
      if(model===current || key==='default') continue;
      cache.delete(key);
      const textures=new Set();
      model.traverse(node=>{
        if(!node.isMesh)return;
        node.geometry.dispose();
        for(const value of Object.values(node.material)) if(value?.isTexture)textures.add(value);
        node.material.dispose();
      });
      for(const tex of textures)tex.dispose();
    }
  }
  // Blender corrections are separate from the source GLBs. Each record is a
  // vertex id, three signed offsets, smoothing & arm weights and a trim flag.
  function readSurface(geometry,key){
    const pos=geometry.attributes.position,weights=new Float32Array(pos.count);
    const arms=new Float32Array(pos.count),trim=new Uint8Array(pos.count);
    const data=window.UU_SURFACES?.[key];
    if(data?.count===pos.count && data.stride===13){
      const bytes=Uint8Array.from(atob(data.data),c=>c.charCodeAt(0));
      const view=new DataView(bytes.buffer);
      for(let k=0;k<bytes.length;k+=data.stride){
        const v=view.getUint32(k,true);
        for(let t=0;t<3;t++)pos.array[3*v+t]+=view.getInt16(k+4+t*2,true)/4000000;
        weights[v]=bytes[k+10]/255;
        arms[v]=view.getUint8(k+11)/255;
        trim[v]=view.getUint8(k+12);
      }
    }
    if(data?.patch && data.count===pos.count){
      for(const i of data.patch)weights[i]=.9;
    }
    return {weights,arms,trim};
  }
  function prepareSkin(geometry,weights){
    const pos=geometry.attributes.position;
    // Share only lighting across UV seams. Keep the original UVs, vertex
    // indices and fabric textures. Build the neighbourhood once per mesh.
    const groups=new Map(), alias=new Int32Array(pos.count).fill(-1);
    const used=[],skin=[],faces=geometry.index.array.slice();
    for(let j=0;j<faces.length;j++){
      const i=faces[j];
      if(alias[i]===-1){
        const id=pos.getX(i)+','+pos.getY(i)+','+pos.getZ(i);
        if(!groups.has(id))groups.set(id,i);
        alias[i]=groups.get(id);
        used.push(i);
        if(alias[i]===i && weights[i]>0)skin.push(i);
      }
      faces[j]=alias[i];
    }
    const ring=Array.from({length:skin.length},()=>[]);
    const row=new Int32Array(pos.count).fill(-1);
    skin.forEach((v,i)=>row[v]=i);
    for(let k=0;k<faces.length;k+=3){
      for(let t=0;t<3;t++){
        const i=row[faces[k+t]];
        if(i>=0)ring[i].push(3*faces[k+(t+1)%3],3*faces[k+(t+2)%3]);
      }
    }
    const offsets=new Uint32Array(skin.length+1);
    for(let i=0;i<ring.length;i++)offsets[i+1]=offsets[i]+ring[i].length;
    const neighbours=new Uint32Array(ring.flat());
    const welded=new THREE.BufferGeometry();
    welded.setAttribute('position',pos);
    welded.setIndex(new THREE.BufferAttribute(faces,1));
    const work=new Float32Array(pos.array.length);
    return function updateNormals(){
      welded.computeVertexNormals();
      const n=welded.attributes.normal.array,out=geometry.attributes.normal;
      // Only filter skin. Leave fabric folds, jewellery and lashes crisp.
      for(let pass=0;pass<7;pass++){
        for(let i=0;i<skin.length;i++){
          const v=skin[i],u=v*3;
          let x=0,y=0,z=0;
          for(let j=offsets[i];j<offsets[i+1];j++){
            const a=neighbours[j];
            x+=n[a];y+=n[a+1];z+=n[a+2];
          }
          const w=.74*weights[v],s=w/(offsets[i+1]-offsets[i]);
          work[u]=n[u]*(1-w)+x*s;
          work[u+1]=n[u+1]*(1-w)+y*s;
          work[u+2]=n[u+2]*(1-w)+z*s;
        }
        for(const v of skin){
          const i=3*v;n[i]=work[i];n[i+1]=work[i+1];n[i+2]=work[i+2];
        }
      }
      welded.normalizeNormals();
      for(const v of used)out.copyAt(v,welded.attributes.normal,alias[v]);
      out.needsUpdate=true;
    };
  }
  // Slice each clothed body at the neck, below the original hair geometry.
  // The shared head is always taken from the original neutral image-1 model.
  const necks={default:.555,ballet:.587,warmStyled:.653,deepStyled:.648};
  function section(mesh,key,head){
    const g=mesh.geometry.clone(),p=g.attributes.position,idx=g.index.array;
    const {weights,arms,trim}=readSurface(g,key);
    const collar={warmStyled:.670,deepStyled:.664,ballet:.593};
    const cut=head ? .567 : (window.UU_SURFACES?.[key]?.count===p.count && collar[key] || necks[key]),indices=[];
    for(let i=0;i<idx.length;i+=3){
      const y=(p.getY(idx[i])+p.getY(idx[i+1])+p.getY(idx[i+2]))/3;
      if(head?y<cut:y>=cut)continue;
      if(trim[idx[i]]||trim[idx[i+1]]||trim[idx[i+2]])continue;
      indices.push(idx[i],idx[i+1],idx[i+2]);
    }
    // Close the shoulder openings left by the original model's attached curls.
    const patch=window.UU_SURFACES?.[key]?.patch;
    if(patch && window.UU_SURFACES[key].count===p.count)indices.push(...patch);
    g.setIndex(indices);
    const mat=mesh.material.clone();
    const uniforms={cut:{value:0},tone:{value:new THREE.Color()},blush:{value:0},fabric:{value:new THREE.Color()},mix:{value:0}};
    mat.userData.controls=uniforms;
    mat.roughness=.96;mat.metalness=0;mat.normalScale?.set(.52,.52);
    mat.customProgramCacheKey=()=>head?'sharedHead':key;
    g.setAttribute('armUU',new THREE.BufferAttribute(arms,1));
    mat.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,{styleUU:uniforms.cut,toneUU:uniforms.tone,blushUU:uniforms.blush,clothUU:uniforms.fabric,dyeUU:uniforms.mix});
      shader.vertexShader='attribute vec3 restUU; attribute float armUU; varying float limbUU; varying vec3 localUU;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n localUU=restUU; limbUU=armUU;');
      const test=head?'smoothstep(94.,172.,c.r)':{
        default:'smoothstep(30.,48.,c.r-c.b)',
        ballet:'smoothstep(27.,46.,c.r-c.b)*smoothstep(20.,35.,c.r-c.g)',
        warmStyled:'smoothstep(132.,190.,c.r)*smoothstep(50.,94.,c.r-c.b)*step(.15,localUU.y)',
        deepStyled:'smoothstep(88.,130.,c.r)*smoothstep(55.,99.,c.r-c.b)*(1.-smoothstep(119.,157.,c.g))*step(.084,localUU.y)'
      }[key];
      const ref=head?'254.,220.,202.':{default:'252.,217.,193.',ballet:'249.,211.,188.',warmStyled:'247.,181.,123.',deepStyled:'153.,77.,32.'}[key];
      shader.fragmentShader='varying vec3 localUU; varying float limbUU; uniform vec3 toneUU,clothUU; uniform float blushUU,dyeUU,styleUU;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
        #include <map_fragment>
        vec3 c=LinearTosRGB(vec4(diffuseColor.rgb,1.)).rgb*255.;
        float skin=${test};
        ${!head&&key==='deepStyled'?'if(localUU.y>.606)skin=1.;':''}
        vec3 flesh=clamp(toneUU+(c-vec3(${ref}))/310.,vec3(.015),vec3(1.));
        ${!head&&key==='deepStyled'?'flesh=mix(flesh,toneUU,smoothstep(.604,.619,localUU.y));':''}
        ${head?`
          float blush=exp(-pow(length((vec2(abs(localUU.x),localUU.y)-vec2(.105,.602))/vec2(.043,.024)),2.))*smoothstep(.055,.11,localUU.z);
          flesh=mix(flesh,vec3(.97,.32,.46),blush*blushUU*.58);
          float lip=exp(-pow(length((vec2(localUU.x,localUU.y)-vec2(.0,.602))/vec2(.014,.005)),2.));
          flesh=mix(flesh,vec3(.65,.21,.32),lip*.36*step(.1,localUU.z));
        `:''}
        vec3 fabric=clamp(c/255.,vec3(0.),vec3(1.));
        ${head?'':`
          // The tailored overlays replace the original fabric, never the face.
          if(styleUU>0.5 && styleUU<3.5){
            if(localUU.y<.311 && limbUU<.1) discard;
            if(localUU.y>.19 && localUU.y<.471 && limbUU<.15 && abs(localUU.x)<.091) discard;
            if(localUU.y>.19 && skin<.90) discard;
            if(localUU.y>.19 && localUU.y<.34 && limbUU<.4) discard;
            if(localUU.y>.454 && styleUU>1.5 && styleUU<2.5 && localUU.y<.551) discard;
          }
          if(styleUU>3.5 && styleUU<4.5 && localUU.y>.48 && localUU.y<.665 && limbUU<.4) discard;
          if(styleUU>3.5 && skin<.52){
            float l=dot(fabric,vec3(.25,.55,.20));
            bool top=localUU.y>.507;
            if(styleUU<4.5){
              fabric=l*vec3(1.27,1.134,.98);
            }else{
              vec3 cell=floor(localUU*128.);
              float dotId=fract(sin(dot(cell,vec3(127.1,311.7,74.7)))*4321.);
              float grain=fract(sin(dot(floor(localUU*490.),vec3(21.1,71.3,121.)))*358.44);
              float fleck=smoothstep(.67,.985,dotId)*smoothstep(.26,.83,grain)*smoothstep(.1,.38,sin(localUU.y*92.+localUU.x*59.+localUU.z*54.)*.5+.5);
              fabric=vec3(.025)+l*vec3(.145,.137,.164);
              if(!top && localUU.y>.075)fabric+=vec3(.62,.392,.176)*fleck;
            }
          }
          float value=dot(fabric,vec3(.26,.55,.19));
          fabric=mix(fabric,clothUU*value*1.09,dyeUU);
        `}
        diffuseColor.rgb=sRGBToLinear(vec4(mix(fabric,flesh,skin),1.)).rgb;
      `).replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, .535, skin);
      `).replace('#include <normal_fragment_maps>',`
        vec3 skinNormal = normal;
        #include <normal_fragment_maps>
        normal=normalize(mix(normal,skinNormal,.975*skin));
      `).replace('#include <tonemapping_fragment>',`
        gl_FragColor.rgb=mix(gl_FragColor.rgb,gl_FragColor.rgb*.845+diffuseColor.rgb*.095,skin);
        #include <tonemapping_fragment>
      `);
    };
    const part=new THREE.Mesh(g,mat);part.frustumCulled=false;
    const updateNormals=prepareSkin(g,weights);
    part.userData={original:p.array.slice(),head,key,updateNormals,arms};
    // Face tints and shoes stay anchored as the height sliders move.
    g.setAttribute('restUU',new THREE.BufferAttribute(part.userData.original,3));
    return part;
  }
  async function loadModel(key){
    const obj=await unpack(await modelBytes(key,window.MAYUU_MODELS[key]));
    const mesh=obj.getObjectByProperty('isMesh',true);
    const body=section(mesh,key,false);
    if(key==='default'){
      const head=section(mesh,key,true);
      doll.add(head,hair.root);body.userData.shared=head;
    }
    mesh.geometry.dispose();mesh.material.dispose();
    return body;
  }
  const neck=new THREE.Mesh(new THREE.SphereGeometry(1,48,32),new THREE.MeshStandardMaterial({roughness:.56}));
  neck.scale.set(.030,.050,.028);
  doll.add(neck);
  const palette={porcelain:[1,.867,.81],peach:[1,.756,.638],honey:[.867,.57,.37],cocoa:[.63,.347,.216],umber:[.405,.218,.166]};
  // All 3D garment layers use the same rest-space deformation as their body.
  function bodyFit(x,h,z,arm,key,s,out,i){
    const width=({default:1,ballet:1,warmStyled:1.16,deepStyled:.864})[key];
    const volume=({slender:-.145,balanced:0,soft:.205})[s.shape];
    const armOffset=.00024*s.shoulders+.00013*Math.max(0,s.waist,s.hips);
    const shoulders=Math.exp(-Math.pow((h-.895)/.107,2)),waist=Math.exp(-Math.pow((h-.68)/.135,2)),hips=Math.exp(-Math.pow((h-.493)/.15,2));
    const lower=1-smooth(.71,.98,h);
    const torso=.0035*(waist*s.waist+hips*s.hips+shoulders*s.shoulders);
    const follow=arm*(key==='warmStyled'?1:.78);
    const delta=((width-1)*lower+volume*(.23+.77*lower)+torso*(1-follow))
                *smooth(.02,.16,h)*(1-smooth(.91,1,h));
    const legRise=smooth(.035,.66,h);
    out.setXYZ(i,x*(1+delta)+Math.sign(x)*follow*armOffset,h*.559+s.height*.001*(.78*legRise+.22*h),z*(1+delta*.78));
  }
  function fit(part,s){
    const {original,head,key}=part.userData;
    const attr=part.geometry.attributes.position;
    const u=part.material.userData.controls;
    const tone=palette[s.skin];
    u.tone.value.setRGB(...tone);
    u.cut.value=head?0:({satin:1,cloud:2,track:3,city:4,noir:5})[s.outfit]||0;
    u.blush.value=s.blush/100;u.mix.value=s.fabric==='original'?0:.84;
    u.fabric.value.set(s.fabric==='original'?'#ffffff':s.fabric).convertLinearToSRGB();
    const rise=s.height*.001;
    const variant=(head?[s.cheeks,s.ears,s.height]:[s.shape,s.waist,s.hips,s.shoulders,s.height]).join(',');
    if(variant===part.userData.fit)return;
    part.userData.fit=variant;
    for(let i=0;i<attr.count;i++){
      const x=original[3*i],y=original[3*i+1],z=original[3*i+2],a=Math.abs(x);
      if(head){
        const ear=smooth(.167,.21,a)*(1-smooth(.698,.765,y));
        const cheek=smooth(.046,.13,a)*(1-smooth(.128,.19,a))*smooth(.02,.14,z)*(1-smooth(.61,.704,y));
        attr.setXYZ(i,x*(1+cheek*s.cheeks*.0025+ear*s.ears*.0015),y+rise+ear*s.ears*.00034,z+cheek*s.cheeks*.00017);
      }else{
        bodyFit(x,y/necks[key],z,part.userData.arms[i],key,s,attr,i);
      }
    }
    attr.needsUpdate=true;
    part.userData.updateNormals();
  }
  function dress(s){
    const head=cache.get('default').userData.shared;
    fit(head,s);fit(current,s);
    const backNeck=current.userData.key==='deepStyled'?.012:current.userData.key==='warmStyled'?-.003:-.011;
    neck.position.set(0,.561+s.height*.001, backNeck);
    neck.material.color.setRGB(...palette[s.skin]).convertSRGBToLinear();
    hair.root.position.y=s.height*.001;
    hair.update(s);
    wardrobe.update(s,bodyFit,neck.material.color);
    stage.dataset.appliedTone=s.skin;
    stage.dataset.garment=s.outfit;
    stage.dataset.model=keyFor[s.outfit];stage.dataset.source=window.MAYUU_MODELS[keyFor[s.outfit]];
    sizeViewer();
    fallback.hidden=true;
    stage.classList.add('is-3d-ready');turn.hidden=false;
  }
  async function showModel(s){
    const id=++requestId,key=keyFor[s.outfit];config=s;
    stage.setAttribute('aria-busy','true');
    document.querySelector('[data-retry]').hidden=true;
    try{
      const [,model]=await Promise.all([parseModel('default'),parseModel(key)]);
      if(id!==requestId)return;
      if(current!==model){
        if(current)doll.remove(current);
        current=model;doll.add(model);
        trimCache();
      }
      dress(s);
      window.MAYUU_3D_STATUS='ready '+key;
      stage.setAttribute('aria-busy','false');
      if(['keychain','pickup'].includes(document.body.dataset.activeScreen))captureFront();
    }catch(error){
      if(id!==requestId)return;
      stage.setAttribute('aria-busy','false');
      stage.classList.remove('is-3d-ready');turn.hidden=true;
      fallback.hidden=false;
      document.querySelector('[data-retry]').hidden=false;
      window.MAYUU_3D_STATUS='error '+key;
      console.warn(error);
    }
  }
  // Use the current shaded mesh as the artwork inside the acrylic preview.
  // Render synchronously so the caller never needs preserveDrawingBuffer.
  function captureFront() {
    if (!current || !stage.classList.contains("is-3d-ready") ||
        stage.getAttribute("aria-busy")==="true") return;
    const angle=character.rotation.y;
    const resolution=renderer.getPixelRatio();
    const top=Math.max(1.29,crownTop(config));
    const width=(top+1.06)*510/788;
    const shot=new THREE.OrthographicCamera(-width/2,width/2,top,-1.06,.01,20);
    shot.position.z=4;
    try {
      character.rotation.y=0;
      compose(camera,510/788,"full"); // Identical light on fresh loads and after visiting the photo studio.
      renderer.setPixelRatio(1);
      renderer.setSize(510,788,false);
      renderer.render(scene,shot);
      const print=document.querySelector('[data-keychain-character]');
      print.src=canvas.toDataURL("image/png");
      print.dataset.rendered=stage.dataset.model;
      print.dataset.garment=stage.dataset.garment;
      print.dataset.tone=stage.dataset.appliedTone;
    } catch (error) {
      console.warn("Using the matching original illustration for this preview",error);
    } finally {
      character.rotation.y=angle;
      renderer.setPixelRatio(resolution);
      sizeViewer();
    }
  }
  window.addEventListener("mayuu:print",captureFront);
  // The preview and the saved portrait share the same camera, model and background.
  const backdrop=new Image();
  backdrop.src='assets/UU-opal-studio.png';
  function capturePhotoFile(){
    if (!current || stage.getAttribute('aria-busy')==='true' || !backdrop.naturalWidth) throw Error('Wait for the model and lighting to load.');
    const w=1600,h=2000,ratio=w/h,scale=renderer.getPixelRatio();
    const output=document.createElement('canvas');output.width=w;output.height=h;
    const ctx=output.getContext('2d');
    const shot=camera.clone();
    try{
      renderer.setPixelRatio(1);renderer.setSize(w,h,false);
      compose(shot,ratio,'studio');
      renderer.render(scene,shot);
      const s=Math.max(w/backdrop.width,h/backdrop.height);
      ctx.drawImage(backdrop,(w-backdrop.width*s)/2,(h-backdrop.height*s)/2,backdrop.width*s,backdrop.height*s);
      ctx.fillStyle={opal:'#fffcf318',rose:'#ff759735',dusk:'#7765c35c'}[sceneStyle.light];
      ctx.fillRect(0,0,w,h);
      ctx.drawImage(canvas,0,0,w,h);
      return output.toDataURL('image/png');
    }finally{
      renderer.setPixelRatio(scale);sizeViewer();
    }
  }
  window.uuStudio={
    preloadDefault(){
      // Share the first load with showModel. A failed warmup can be retried on entry.
      return parseModel('default').catch(()=>{});
    },
    setup(values){Object.assign(sceneStyle,values);sizeViewer()},
    capture:capturePhotoFile,
    reset(){rotate(0)}
  };

  let frame = 0;
  function drawTurn() {
    frame = 0;
    if (!current) return;
    const arc=targetY-character.rotation.y;
    const delta = Math.atan2(Math.sin(arc),Math.cos(arc));
    const finished = reducedMotion || Math.abs(delta) < 0.001;
    character.rotation.y = finished ? targetY : character.rotation.y + delta * 0.24;
    renderer.render(scene, camera);
    if (!finished) frame = requestAnimationFrame(drawTurn);
  }
  function rotate(degrees) {
    slider.value = degrees;
    slider.setAttribute("aria-valuetext",slider.value+" degrees");
    targetY = Number(slider.value) * Math.PI / 180;
    if (!frame) frame = requestAnimationFrame(drawTurn);
  }
  slider.oninput = () => rotate(slider.value);
  turn.querySelector("button").onclick = () => rotate(0);
  let drag;
  canvas.onpointerdown = event => {
    canvas.setPointerCapture(event.pointerId);
    drag = { x: event.clientX, angle: Number(slider.value) };
  };
  canvas.onpointermove = event => {
    if (drag) rotate(((drag.angle + (event.clientX-drag.x)*360/canvas.clientWidth + 180)%360+360)%360-180);
  };
  canvas.onlostpointercapture = () => { drag = null; };
  canvas.addEventListener("webglcontextlost", event => {
    event.preventDefault();
    ++requestId;
    turn.hidden = true;
    stage.classList.remove("is-3d-ready");
    fallback.hidden=false;
    stage.setAttribute('aria-busy','false');
    stage.removeAttribute("data-model");
  });
  let latest;
  canvas.addEventListener("webglcontextrestored", () => latest && showModel(latest));
  window.addEventListener("mayuu:asset", event => {latest=event.detail; showModel(latest);});
  window.addEventListener("mayuu:resize", sizeViewer);
  window.addEventListener("resize", sizeViewer);
  if (window.ResizeObserver) new ResizeObserver(sizeViewer).observe(stage);
})();
