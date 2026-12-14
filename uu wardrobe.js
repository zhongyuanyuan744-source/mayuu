// Garments tailored to the body in model space. The same mesh and materials
// are used for the editor, the photo studio and the acrylic print.
window.UUWardrobe=function(){
  const T=THREE,root=new T.Group(),pi=Math.PI,tau=2*pi;
  root.name='UU / wardrobe';
  let look,lastFit;
  const cream='#eed9c3',porcelain='#f6eeed',champagne='#e5ad9c',
    leather='#704632',pink='#e6a8ad',lilac='#a692a7',gold='#d99855';
  const V=([x,y,z])=>new T.Vector3(x,y,z);
  function add(g,c,weight=0,tint=false,gloss=.54){
    const mat=new T.MeshStandardMaterial({color:c,roughness:gloss,metalness:c===gold?.45:0,side:T.DoubleSide});
    mat.color.convertSRGBToLinear();
    const obj=new T.Mesh(g,mat);obj.frustumCulled=false;
    obj.userData={source:g.attributes.position.array.slice(),weight,tint,original:mat.color.clone()};
    root.add(obj);
    return obj;
  }
  function bead(x,y,z,rx,ry,rz,c,weight=0,angle=0,gloss=.42){
    const g=new T.SphereGeometry(1,24,16);
    g.scale(rx,ry,rz);g.rotateZ(angle);g.translate(x,y,z);add(g,c,weight,false,gloss);
  }
  function pipe(points,r,c,w=0,closed=false,tint=false){
    const curve=new T.CatmullRomCurve3(points.map(V),closed);
    add(new T.TubeGeometry(curve,Math.max(24,points.length*2),r,8,closed),c,w,tint);
  }
  function shell(fn,c,w=0,tint=true,gloss=.53,n=64,m=24){
    const pts=[],idx=[];
    for(let j=0;j<=m;j++)for(let i=0;i<n;i++){
      pts.push(...fn(i*tau/n,j/m));
      const a=j*n+i,b=j*n+(i+1)%n;
      if(j<m)idx.push(a,a+n,b,b,a+n,b+n);
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setIndex(idx);
    add(g,c,w,tint,gloss);
    return fn;
  }
  function edge(fn,v,r,c,w=0){
    pipe(Array.from({length:56},(_,i)=>fn(tau*i/56,v)),r,c,w,true);
  }
  // Rows run from shoulder to hem: height, width, depth, z offset, pleat depth, x offset.
  function drape(rows,c,w=0,tint=true,gloss=.56,warp){
    const fn=(a,t)=>{
      const u=t*(rows.length-1),i=Math.min(rows.length-2,Math.floor(u));
      const at=k=>(rows[i][k]||0)*(1-u+i)+(rows[i+1][k]||0)*(u-i);
      const fl=at(4)*(.7*Math.cos(a*12+t)+.3*Math.sin(a*21-2*t));
      const p=[at(5)+(at(1)+fl)*Math.sin(a),at(0),at(3)+(at(2)+fl)*Math.cos(a)];
      return warp?warp(p,t,a):p;
    };
    return shell(fn,c,w,tint,gloss,80,(rows.length-1)*4);
  }
  function bow(x,y,z,s,c,w=0){
    for(const side of [-1,1]){
      const f=side*s;
      pipe([[x,y,z],[x+.019*f,y+.012*s,z],[x+.026*f,y+.005*s,z+.003],[x+.018*f,y-.002*s,z+.004],[x,y,z]],s*.0034,c,w);
      pipe([[x,y,z],[x+.007*f,y-.013*s,z+.001],[x+.015*f,y-.026*s,z]],s*.003,c,w);
    }
    bead(x,y,z+.005,.006*s,.006*s,.006*s,porcelain,w);
  }
  function shoes(shade,runner=false){
    for(const side of [-1,1]){
      const x=side*.057;
      // Cover the part of the upper leg hidden by the GLB's gathered shorts.
      drape([[.314,.045,.05,0,0,x],[.268,.049,.054,0,0,x],[.237,.046,.051,.002,0,x],
        [.216,.042,.048,.003,0,x],[.191,.04,.045,.002,0,x],[.17,.041,.045,-.002,0,x],
        [.151,.043,.047,-.005,0,x],[.126,.042,.045,-.008,0,x],[.104,.039,.043,-.01,0,x],[.083,.036,.039,-.01,0,x]],cream,0,false);
      root.children.at(-1).userData.skin=true;
      const sock=drape([[.119,.049,.055,-.009,0,x],[.111,.049,.056,-.009,0,x],
        [.081,.041,.049,-.006,.001,x],[.043,.041,.052,.005,0,x]],porcelain,0,false);
      edge(sock,0,.003,shade);edge(sock,.12,.0015,shade);
      for(const [y,rx,ry,rz,z,c] of [[.017,.049,.017,.083,.026,cream],[.038,.048,.034,.082,.025,shade],[.061,.044,.024,.052,.007,shade]]){
        bead(x,y,z,rx,ry,rz,c);
      }
      if(runner){
        for(let j=0;j<3;j++)pipe([[x-.021,.076-.005*j,.038+.012*j],[x,.08-.006*j,.043+.012*j],[x+.021,.076-.005*j,.038+.012*j]],.0026,cream);
        pipe([[x-.042,.035,.063],[x,.038,.104],[x+.042,.035,.063]],.003,lilac);
      }else bow(x,.069,.062,.83,porcelain);
    }
  }
  function neckline(){
    drape([[.554,.029,.03,-.009],[.54,.057,.041,-.008],[.515,.069,.058,-.005],[.49,.071,.068,0],[.462,.073,.071,0]],cream,0,false);
    root.children.at(-1).userData.skin=true;
  }
  function satin(){
    neckline();
    const dress=drape([[.506,.079,.069,.002],[.472,.099,.092,.003,.003],[.416,.107,.098,.003,.004],
      [.352,.125,.098,.002,.004],[.294,.139,.101,0,.005],[.214,.153,.105,0,.008],
      [.16,.165,.112,0,.011],[.10,.174,.13,-.012,.015],[.01,.208,.184,-.038,.022]],champagne,0,true,.34,
      ([x,y,z],t,a)=>{
        const flow=Math.max(0,(t-.5)*2);
        const rise=Math.pow(Math.max(0,(Math.cos(a-.18)+.32)/1.32),2);
        y+=flow*(.184*rise+.006*Math.sin(12*a))-.014*(1-t)*Math.cos(2*a);
        return [x,y,z];
      });
    edge(dress,0,.003,cream);edge(dress,1,.003,cream);
    // Fine pearls along the bias binding.
    for(let i=0;i<17;i++){
      const [x,y,z]=dress((i-8)*.119,.025);
      bead(x,y+.001,z+.003,.0028,.0028,.0028,porcelain);
    }
    for(const s of [-1,1]){
      pipe([[s*.051,.493,.053],[s*.056,.548,.023],[s*.055,.55,-.033],[s*.056,.505,-.052]],.0058,champagne,0,false,true);
    }
    // Draped seam lines and hand-set pearls.
    for(let j=0;j<4;j++){
      const pts=[];
      for(let k=0;k<=20;k++){
        const v=k/20,a=-1.34+2.37*v;
        const [x,y,z]=dress(a,.28+.052*j+.079*Math.sin(pi*v)-.065*v);
        pts.push([x*1.01,y,z*1.02]);
      }
      pipe(pts,.0025,'#f3c3ae',0,false,true);
    }
    for(let i=0;i<7;i++){
      const a=i*tau/7;
      bead(.096+.018*Math.sin(a),.378+.019*Math.cos(a),.074,.009,.014,.006,cream,0,-a);
    }
    bead(.096,.378,.083,.009,.009,.009,gold);
    shoes('#f3cbb7');
  }
  function cloud(){
    const sweater=drape([[.56,.041,.045,-.009],[.55,.082,.065,-.012],[.542,.096,.068,-.012],[.516,.105,.084,0,.002],[.429,.119,.104,0,.003],
      [.341,.136,.111,0,.005],[.295,.141,.106,0,.007],[.279,.129,.099]],cream);
    edge(sweater,0,.006,pink);edge(sweater,.975,.005,'#efcdb6');
    const frill=drape([[.281,.132,.093],[.255,.145,.101,0,.008],[.225,.153,.109,0,.009]],'#f1c8bc',0,true,.52,
      ([x,y,z],t,a)=>[x,y+.005*Math.cos(a*16)*t,z]);
    edge(frill,1,.004,porcelain);
    for(const side of [-1,1]){
      const sleeve=drape([[.544,.014,.03,-.02,0,side*.065],[.533,.037,.049,-.02,0,side*.079],[.510,.042,.052,-.017,.001,side*.087],
        [.467,.045,.059,-.015,.002,side*.102],[.402,.05,.06,-.008,.002,side*.128],
        [.372,.05,.057,.002,.005,side*.143],[.352,.032,.046,.008,.002,side*.156],[.344,.031,.045,.008,0,side*.162]],cream,
        (x,y)=>Math.min(1,Math.max(0,(.514-y)/.085)));
      edge(sleeve,1,.004,pink,1);
    }
    for(let i=0;i<6;i++){
      const a=i*tau/6;
      bead(.023*Math.sin(a),.426+.023*Math.cos(a),.106,.011,.017,.005,i%2?pink:'#dfb3d2',0,-a);
    }
    bead(0,.426,.109,.012,.012,.007,porcelain);
    shoes('#e8a1ab');
  }
  function track(){
    neckline();
    // Bare midriff between the ribbed top and running shorts.
    drape([[.46,.092,.08,0],[.415,.088,.075,0],[.37,.092,.078,0],[.342,.102,.077]],cream,0,false);
    root.children.at(-1).userData.skin=true;
    const vest=drape([[.515,.073,.059],[.506,.086,.074],[.484,.095,.086],[.45,.098,.094],[.422,.097,.087],[.416,.095,.086]],porcelain,0,true,.6,([x,y,z],t,a)=>[x,y-(1-t)**3*.026*Math.cos(a)**4,z]);
    edge(vest,1,.0034,'#ddc9d2');edge(vest,0,.002,'#eee0e4');
    for(const s of [-1,1]){
      pipe([[s*.048,.481,.065],[s*.053,.542,.029],[s*.055,.55,-.032],[s*.046,.485,-.064]],.013,porcelain);
      // Split the lower hem into two leg openings, with a continuous waistband.
      const shorts=shell((a,t)=>{
        const sn=Math.sin(a),cs=Math.cos(a);
        const u=s*sn,leg=Math.min(1,Math.max(0,(t-.14)/.62));
        const half=.112+.018*Math.sin(t*2.16);
        const waistX=(1+u)*.5;
        const x=s*half*waistX;
        const y=.346-.106*t+.029*t*t*Math.max(0,u)**4;
        const z=(1-leg)*Math.sign(cs)*.092*Math.sqrt(1-waistX*waistX)
                  +leg*.082*cs+.002*t*Math.sin(a*7);
        return [x,y,z];
      },lilac,0,true,.53,72,22);
      edge(shorts,1,.003,porcelain);
      pipe([[s*.112,.352,0],[s*.130,.31,0],[s*.133,.28,0]],.003,porcelain);
    }

    const band=drape([[.365,.103,.086],[.348,.112,.094,.002],[.333,.122,.096,.002,.001]],'#9a829b');
    edge(band,0,.0025,porcelain);bow(0,.349,.104,.68,porcelain);shoes(porcelain,true);
  }
  function bag(noir){
    const shade=noir?'#261f2e':leather;
    const x=noir?-.149:-.072,y=noir?.249:.332,z=noir?-.01:.122;
    const w=noir?.035:.052;
    if(noir){
      pipe([[-.112,.336,-.046],[x,.309,.003],[x-w*.66,.28,z]],.004,shade,1);
      pipe([[-.112,.336,-.046],[-.12,.312,-.032],[x+w*.66,.28,z]],.004,shade,1);
    }else{
      pipe([[.057,.571,.005],[.076,.548,.061],[.071,.514,.085],[.046,.454,.108],[-.009,.399,.115],[x,.336,z],[-.122,.367,.04],[-.11,.37,-.014],[-.091,.392,-.055],[-.058,.431,-.086],[.041,.524,-.086],[.054,.554,-.067],[.057,.571,.005]],.009,leather);
    }
    const arm=noir?1:0;
    const pouch=drape([[y+.04,.89*w,.02,z,0,x],[y+.035,w,.026,z,0,x],[y-.035,w,.026,z,0,x],[y-.041,.95*w,.021,z,0,x]],shade,arm,false);
    for(const v of [0,1]){
      edge(pouch,v,.003,shade,arm);
      bead(x,y+(v?-.04:.04),z,w*.94,.003,.023,shade,arm);
    }
    bead(x,y+.014,z+.021,w,.022,.012,noir?'#352b38':'#89573e',arm);
    bead(x,y-.002,z+.035,.006,.006,.003,gold,arm);
  }
  function city(){
    const tee=drape([[.568,.036,.042],[.56,.083,.062,.001],[.551,.096,.066,.001],[.532,.097,.069,.006],[.493,.104,.088,.013],[.454,.108,.087,.014,.003],
      [.411,.112,.085,.012,.004],[.348,.124,.097,.012,.006]],cream,0,true,.64,
      ([x,y,z],t)=>[x,y-.026*t*x/.124,z]);
    edge(tee,0,.005,'#debcac');edge(tee,1,.002,'#eed4bf');
    for(let s of [-1,1]){
      const sleeve=drape([[.552,.018,.028,s*.019,0,s*.069+.008],[.538,.039,.044,s*.019,0,s*.075+.008],[.512,.044,.046,s*.024,0,s*.082+.008],
        [.458,.044,.049,s*.023,.002,s*.102+.008],[.433,.042,.048,s*.022,.002,s*.102+.008]],cream,(x,y)=>Math.min(1,Math.max(0,(.51-y)/.076)));
      edge(sleeve,1,.003,'#e7ccbc',1);
    }
    bag(false);
  }
  function rebuild(kind){
    root.children.slice().forEach(o=>{root.remove(o);o.geometry.dispose();o.material.dispose()});
    ({satin,cloud,track,city,noir:()=>bag(true)})[kind]?.();
  }
  return {root,update(s,bodyFit,skinColour){
    const key=['city','noir'].includes(s.outfit)?'warmStyled':'default';
    const fit=[s.outfit,s.shape,s.height,s.shoulders,s.waist,s.hips].join();
    if(look!==s.outfit){rebuild(s.outfit);look=s.outfit}
    for(const obj of root.children){
      const {source,weight,tint,skin,original}=obj.userData,g=obj.geometry;
      obj.material.color.copy(original);
      if(skin)obj.material.color.copy(skinColour);
      if(tint&&s.fabric!=='original')obj.material.color.lerp(new T.Color(s.fabric).convertSRGBToLinear(),.84);
      if(lastFit===fit)continue;
      const out=g.attributes.position;
      for(let i=0;i<out.count;i++){
        const x=source[3*i],y=source[3*i+1],z=source[3*i+2];
        const f=typeof weight==='function'?weight(x,y,z):weight;
        bodyFit(x,y/.559,z,f,key,s,out,i);
      }
      out.needsUpdate=true;g.computeVertexNormals();
    }
    lastFit=fit;
  }};
};
