// Scalp, fringe, swept locks and pins in the local space of image-1 UU.
// Each coiffure is independent of the fitted garment and the body mesh.
window.UUHair = function UUHair(){
  const T=THREE, root=new T.Group(), hairGroup=new T.Group(), jewels=new T.Group();
  root.name="UU / hair and adornments";root.add(hairGroup,jewels);
  const pearl=new T.MeshStandardMaterial({color:0xfff0ea,roughness:.19,metalness:.15,emissive:0x38262c});
  const gold=new T.MeshStandardMaterial({color:0xf7bd8c,roughness:.28,metalness:.45});
  const silk=new T.MeshStandardMaterial({color:0xe18abb,roughness:.42});

  // A continuous crown with shallow incised partings and rounded hems.
  function createSculptedHair(root){
    const T=THREE, pi=Math.PI, tau=pi*2;
    const clamp=t=>Math.min(1,Math.max(0,t)), ease=t=>(t=clamp(t),t*t*(3-2*t));
    const blend=(a,b,t)=>a+(b-a)*t, V=(x,y,z)=>new T.Vector3(x,y,z);
    const vinyl=new T.MeshStandardMaterial({roughness:.415,metalness:.01,side:T.DoubleSide,vertexColors:true});
    const metal=new T.MeshStandardMaterial({color:0xd5a172,roughness:.24,metalness:.36});
    const pearl=new T.MeshStandardMaterial({color:0xffe5dd,roughness:.28,metalness:.12});
    // Coat follows the actual crown and its changing view normal. The long soft
    // reflection is intentionally smoother than the fine moulded grooves.
    vinyl.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <tonemapping_fragment>',`
        vec3 N = normal;
        float facing = clamp(dot(N,normalize(vViewPosition)),0.,1.);
        float fresnel=pow(1.-facing,3.0);
        vec3 softBox=normalize(vec3(-.5,.9,1.));
        float gleam=pow(max(0.,dot(softBox,N)),23.);
        float silk=pow(max(0.,dot(normalize(vec3(.5,.7,1.)),N)),12.);
        vec3 ink = diffuseColor.rgb;
        float pale = clamp(dot(ink,vec3(.34,.5,.16)),0.,1.);
        vec3 reflected = mix(vec3(.99,.82,.83),vec3(1.,.94,.86),pale);
        gl_FragColor.rgb=gl_FragColor.rgb*(.935-.09*pale)+
          reflected*(.069*gleam+.023*silk+.016*fresnel)+vec3(.003,.001,.001);
        #include <tonemapping_fragment>
      `);
    };
    function shell(n,m,point){
      const pos=[],colour=[],indices=[];
      for(let j=0;j<=m;j++)for(let i=0;i<n;i++){
        const [x,y,z,k=1,w=0]=point(i/n,j/m);
        pos.push(x,y,z);
        colour.push(k*(1+w),k,k*(1-w*.44));
        if(j<m){
          const row=n,a=j*n+i,b=j*n+(i+1)%n;
          indices.push(a,a+row,b,b,a+row,b+row);
        }
      }
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
      geo.setAttribute('color',new T.Float32BufferAttribute(colour,3));
      geo.setIndex(indices);geo.computeVertexNormals();root.add(new T.Mesh(geo,vinyl));
    }
    // Change the spacing, depth and length of each lock as it moves from root to tip.
    function cap(bob,kind){
      const parts=bob?[-pi,-2.53,-2.04,-1.65,-1.32,-1.03,-.835,-.574,-.395,.014,.145,.502,.787,1.02,1.29,1.75,2.18,2.76,pi]:
      [-pi,-2.58,-2.17,-1.67,-1.24,-.91,-.673,-.404,.014,.19,.64,.89,1.39,1.96,2.4,pi];
      const n=parts.length-1;
      shell(n*24,96,(u,v)=>{
        const l=Math.floor(u*n),p=u*n-l;
        const a=blend(parts[l],parts[l+1],p),ab=Math.abs(a),front=Math.cos(a);
        const part=-.41;
        const dist=Math.abs(a-part);
        const root=1-ease(v/.7);
        const end=ease((v-.62)/.34);
        const groove=Math.pow(Math.abs(Math.cos(pi*p)),33),scallop=Math.pow(Math.sin(pi*p),.85);
        const wedge=(p<.5?1-p*2:p*2-1)**8;
        const side=ease((ab-.743)/.174);
        let hem;
        if(bob){
          const bang=.815+.007*Math.sin(a*5)-.01*front+.005*Math.sin(10*a+.2)
            +(.006+.006*Math.cos(15*a))*wedge+.0025*(1-scallop);
          hem=blend(bang,.578+.012*Math.cos(2*a)+.009*Math.sin(a*5)+.006*wedge,side);
        }else{
          hem=.894+.04*Math.exp(-dist*3.9)-.004*Math.sin(a*6)
              -.17*ease((ab-.41)/1.22)-.114*ease((ab-1.67)/1.22)
              +.003*wedge+.026*Math.exp(-((ab-1.52)**2)/.16);
        }
        if(kind==='buns'||kind==='waves'){
          hem=.919-.174*ease((ab-.34)/.96)-.132*ease((ab-1.6)/1.16)+.012*Math.cos(a*4);
        }
        if(kind==='pixie')hem=.848-.101*ease((ab-.32)/.83)-.112*ease((ab-1.66)/1.1);
        if(kind==='braids')hem=.92-.174*ease((ab-.38)/.77)-.132*ease((ab-1.58)/1.12)+.012*Math.sin(5*a);
        if(kind==='curls')hem=.906-.251*ease((ab-.43)/.73)-.022*ease((ab-1.59)/.67);
        const rim=Math.max(0,(v-.94)/.06)*pi*.95;
        const ry=Math.max(0,hem-.797),t=Math.acos(ry/.246);
        const extended=Math.max(0,.797-hem);
        const arc=t*.246;
        const d=Math.min(1,v/.94)*(arc+extended);
        const phi=Math.min(t,d/.246);
        const down=Math.max(0,d-arc),neck=clamp(down/.213);
        const th=Math.sin(phi);
        const angle=bob?a-.105*Math.sin(pi*v)*front+.04*end*front:
          a+(.14*Math.sin(2*a+.2)+.12)*Math.sin(v*pi)+.08*Math.sin(a+1)*Math.sin(v*4.1);
        const sweep=bob?-.008:.01;
        const xShift=sweep*root-.003*Math.sin(v*pi);
        const sculpt=ease((v-.17)/.64)*(.63+.37*Math.cos(l*4.99));
        const fine=Math.exp(-(((p-.57-.21*Math.cos(l*15.73))/.084)**2))*ease((v-.32-.24*Math.cos(l*7.73))/.42);
        const flute=(.0047*scallop-.0028*groove-.001*fine)*sculpt;
        const earZone=Math.exp(-((ab-1.71)**2)/.29);
        const y0=.797+.246*Math.cos(phi)-down;
        const extrusion=.045*earZone*ease((.88-y0)/.18);
        const flip=bob?side*(.008*neck+extrusion-.025*ease((neck-.55)/.48)):
          -.083*neck*neck-.01*ease((v-.73)/.23);
        const roll=(bob?.012:.014)*(1-Math.cos(rim));
        const taper=.014*ease((neck-.6)/.4);
        const rs=flute+flip-roll-taper+.0018*Math.sin(5*a)*th;
        const y=.797+.246*Math.cos(phi)-down-.011*Math.sin(rim);
        const x=xShift+(.245+rs)*Math.sin(angle)*th;
        const z=(.229+rs)*Math.cos(angle)*th-.008*neck;
        const lum=(1-.17*groove*sculpt-.065*fine-.21*neck+.075*Math.cos(a*2)*th+.078*end-.31*(rim/pi))*(.762+.238*th);
        return [x,y,z,lum,.075*end];
      });
    }
    // Tapered swept ribbons with a soft oval section, controlled roll and a fine centre ridge.
    function petal(path,width,depth,axis,opt={}){
      const spline=new T.CatmullRomCurve3(path.map(p=>V(...p)));
      const guide=V(...axis).normalize();
      const rings=64, along=[];
      for(let i=0;i<=rings;i++){
        const t=i/rings;
        const mid=spline.getPointAt(t),D=spline.getTangentAt(t);
        let X=guide.clone().addScaledVector(D,-guide.dot(D)).normalize();
        if(opt.twist)X.applyAxisAngle(D,opt.twist*(t-.5));
        const Y=D.clone().cross(X);
        along.push({mid,X,Y});
      }
      shell(36,rings,(u,v)=>{
        const {mid,X,Y}=along[Math.round(v*rings)],q=tau*u;
        const radius=Math.pow(Math.sin(pi*v),opt.power||.49)*(.003+1.17-.4*v);
        const x=Math.cos(q),y=Math.sin(q);
        const bevel=Math.exp(-Math.pow((x-.29)*10,2))*Math.sin(pi*v);
        const r=1-.061*bevel;
        let pos=mid.clone().addScaledVector(X,x*width*radius).addScaledVector(Y,y*depth*radius*r);
        return [...pos.toArray(),(.81+.18*Math.sin(pi*v)-.17*bevel)*(opt.light||1),.052*v];
      });
    }
    function bobStyle(){
      cap(true);
      for(const sign of [-1,1]){
        petal([[sign*.097,.977,.065],[sign*.161,.92,.128],[sign*.193,.79,.139],
          [sign*.191,.684,.137],[sign*.192,.615,.139],[sign*.174,.595,.134]],.029,.021,[sign*.74,0,-.65],{twist:.25,power:.38});
        petal([[sign*.161,.932,.013],[sign*.233,.801,.04],[sign*.262,.717,.054],
          [sign*.272,.648,.056],[sign*.28,.585,.04],[sign*.298,.589,.028]],.049,.019,[0,0,1],{twist:.48});
      }
    }
    function ponyStyle(){
      cap(false);
      const tie=new T.Mesh(new T.TorusGeometry(.060,.012,14,64),metal);
      tie.position.set(.021,1.033,-.102);tie.rotation.x=1.07;root.add(tie);
      for(let i=0;i<7;i++){
        const a=i*.89;
        const stone=new T.Mesh(new T.SphereGeometry(.009,16,10),pearl);
        stone.position.set(.021+.06*Math.cos(a),1.033+.029*Math.sin(a),-.102+.053*Math.sin(a));root.add(stone);
      }
      petal([[.003,.976,-.064],[.04,1.056,-.127],[.149,1.043,-.187],[.219,.928,-.212],[.221,.759,-.223],[.259,.615,-.215],[.189,.494,-.205]],.09,.082,[0,.3,1],{power:.38,twist:.34});
      for(let i=0;i<7;i++){
        const a=tau*i/7,f=Math.sin(a),g=Math.cos(a);
        petal([[.007,1.002,-.07],[.04+.016*f,1.056+.037*f,-.141+.035*g],
          [.15+.032*f,1.042+.055*f,-.178+.065*g],
          [.229+.074*f,.926+.02*f,-.204+.061*g],
          [.221+.054*f,.761,-.228+.072*g],[.25+.067*f,.626+.039*g,-.21+.066*g],
          [.191+.041*f,.508+.04*g,-.199+.045*g],[.177+.032*f,.473+.065*g,-.187+.038*g]],
          .044,.032,[0,.22,1],{twist:1.2,light:1.02-.06*f,power:.53});
      }
      // Side part and interleaved bangs.
      petal([[-.088,.935,.122],[-.042,.951,.148],[.058,.958,.159],[.148,.895,.154],[.186,.824,.136],[.202,.772,.096]],.065,.031,[0,1,-.68],{twist:-.36});
      petal([[-.096,.918,.125],[-.042,.927,.194],[.036,.89,.216],[.131,.842,.185],[.195,.802,.135]],.035,.018,[0,1,-.2],{twist:-.23,light:1.04});
      petal([[-.057,.923,.179],[.018,.862,.222],[.075,.823,.214],[.118,.8,.199]],.009,.008,[0,1,-.23],{light:1.08});
      petal([[-.067,.944,.108],[-.114,.928,.153],[-.168,.874,.154],[-.195,.817,.137],[-.191,.781,.117]],.041,.022,[.78,0,.56],{twist:-.62});
      for(let s of [-1,1]){
        petal([[s*.166,.879,.102],[s*.193,.81,.125],[s*.208,.742,.132],[s*.18,.678,.129],[s*.184,.627,.123],[s*.206,.598,.106]],.018,.013,[1,0,0],{twist:.65});
      }
    }
    // The head stays fixed. A centre part opens into two curved panels above the temples.
    function curtains(long){
      for(const s of [-1,1]){
        const side=(path,w,h,axis,opt)=>petal(path.map(([x,y,z])=>[s*x,y,z]),w,h,[axis[0]*s,axis[1],axis[2]],opt);
        const lift=s===1?.003:0;
        side([[.004,.96,.11],[.047,.975+lift,.169],[.102,.942,.187],[.155,.871,.167],[.194,.793,.136],[.214,.761,.092]],
          .058,.029,[.66,.48,-.74],{power:.51,twist:s*.22});
        side([[.004,.959,.143],[.02,.931,.202],[.067,.872+lift,.221],[.149,.822,.188],[.186,.783,.131]],
          .032,.017,[.5,.68,-.45],{twist:-s*.4,light:1.04});
        if(long){
          side([[.029,.924,.178],[.026,.886,.215],[.055,.838,.234],[.083,.823,.223]],.011,.009,[1,0,0]);
        }
      }
    }
    function bunsStyle(){
      cap(false,'buns');
      curtains(false);
      for(const s of [-1,1]){
        // A rounded chignon with six broad folds turning into a central knot.
        shell(102,44,(u,v)=>{
          const angle=tau*u,lat=pi*(v-.5),rho=Math.cos(lat);
          const swirl=angle+s*(.95*lat+.42*Math.sin(lat));
          const fold=(.5+.5*Math.cos(6*swirl+.64*Math.sin(swirl*2)))**3;
          const r=.112-.010*fold*rho+.005*Math.cos(swirl*3)*rho;
          const z=r*Math.sin(lat)*(1-.24*Math.pow(Math.sin(lat),12));
          const x=Math.sin(angle)*rho*r,y=Math.cos(angle)*rho*r;
          return [s*.181+x,.982+y*.97+z*.23,-.041+z*.97-y*.23,.96-.15*fold*rho+.05*Math.sin(lat),.03];
        });
        petal([[s*.154,.892,.119],[s*.204,.81,.132],[s*.194,.739,.146],
          [s*.164,.674,.163],[s*.187,.602,.135],[s*.169,.558,.149]],.017,.012,[1,0,0],{twist:s*.74});
        petal([[s*.195,.814,.118],[s*.193,.724,.132],[s*.181,.679,.149],
          [s*.205,.636,.135],[s*.19,.587,.133]],.008,.007,[1,0,0]);
      }
    }
    function wavesStyle(){
      cap(false,'waves');
      for(const s of [-1,1]){
        // Wide, overlapping S-curves, with the longest layer behind the shoulders.
        for(let j=0;j<9;j++){
          const a=1.04+j*.247, x=s*Math.sin(a), z=Math.cos(a);
          const length=.19+.06*Math.cos(2.19*j+s)+.027*Math.sin(3.01*j);
          const ripple=.024*Math.sin(j*1.91+s);
          const drift=.16*Math.sin(1.46*j+s),rise=.5+.5*Math.sin(2.3*j+s);
          const path=[[x*.048,1.012,.054*z],
            [s*Math.sin(a+drift)*(.135+.015*rise),.996+.017*rise,Math.cos(a+drift)*(.119+.017*rise)],
            [s*Math.sin(a+.5*drift)*(.209+.012*rise),.908+.008*rise,Math.cos(a+.5*drift)*(.196+.011*rise)],
            [x*.25,.757,.226*z],[x*(.258+ripple),.654,.225*z-.018],
            [x*(.227+ripple),.562,.225*z-.036],[x*.265,.47,.213*z-.059],
            [x*(.24-ripple),.368,.196*z-.071],[x*(.249+ripple),length+.074,.194*z-.075],
            [x*(.191+ripple),length,.197*z-.074]];
          petal(path,.058,.036,[z*s,0,-Math.sin(a)],{twist:s*(.65+.25*Math.sin(j)),power:.35,light:1-.04*(j%3)});
        }
        petal([[s*.078,.97,.09],[s*.181,.908,.145],[s*.225,.781,.152],[s*.198,.68,.164],
          [s*.224,.579,.162],[s*.181,.47,.152],[s*.21,.385,.126],[s*.182,.302,.118],[s*.143,.29,.128]],
          .035,.024,[s*.9,0,-.4],{twist:s*1.05,light:1.03});
        petal([[s*.155,.912,.107],[s*.195,.811,.161],[s*.204,.751,.171],[s*.176,.665,.173],
          [s*.202,.573,.177],[s*.165,.509,.168],[s*.172,.46,.158]],.014,.012,[1,0,0],{twist:s*.58});
      }
      curtains(true);
    }
    function pixieStyle(){
      cap(false,'pixie');
      // Side swept short fringe, staggered edges and a feathered nape.
      const fringe=[
        [[-.107,.951,.086],[-.039,.988,.131],[.069,.96,.164],[.149,.876,.167],[.185,.822,.124]],
        [[-.098,.944,.149],[-.042,.955,.187],[.037,.908,.214],[.09,.842,.208],[.147,.807,.181]],
        [[-.083,.949,.159],[-.052,.926,.194],[-.028,.872,.227],[.01,.836,.232],[.018,.785,.222]],
        [[-.091,.945,.143],[-.116,.921,.181],[-.118,.868,.2],[-.079,.813,.224],[-.087,.76,.205]],
        [[-.095,.931,.142],[-.15,.882,.17],[-.149,.814,.179],[-.176,.776,.16]]
      ];
      fringe.forEach((path,i)=>petal(path,[.055,.045,.035,.038,.031][i],.022,[.82,.23,-.18],{twist:(i-2)*.35,power:.59,light:1.03-.04*(i%3)}));
      for(const s of [-1,1]){
        for(let j=0;j<9;j++){
          const a=.97+j*.262,x=s*Math.sin(a),z=Math.cos(a),k=Math.sin(j*2.61+s);
          const y=.675+.055*z+.016*k;
          const sweep=.19*Math.sin(1.58*j+s);
          const h=.5+.5*Math.sin(3.1*j+s);
          petal([[x*.036,1.019,.033*z],
            [s*Math.sin(a+sweep)*(.11+.026*h),1.011+.008*k,Math.cos(a+sweep)*(.111+.024*h)],
            [s*Math.sin(a+.57*sweep)*(.196+.012*h),.931+.008*k,Math.cos(a+.57*sweep)*(.183+.013*h)],
            [x*(.231+.008*h),.837,.223*z],
            [x*(.231+.011*k),y+.082,.229*z],[x*.22,y+.028,.209*z-.023],
            [x*(.253+.018*k),y,.203*z-.055]],.049,.026,[s*z,0,-Math.sin(a)],{twist:s*.87,power:.55,light:1-.03*(j%3)});
        }
        petal([[s*.101,.954,.085],[s*.189,.886,.133],[s*.214,.812,.137],
          [s*.193,.74,.131],[s*.162,.683,.147]],.031,.022,[1,0,0],{twist:-s*.8});
        petal([[s*.185,.881,.088],[s*.231,.82,.068],[s*.25,.769,.042],[s*.274,.756,.01]],.024,.014,[0,0,1]);
      }
    }
    // A ribbon spirals around its guide. Parallel transport keeps tight curls and
    // the twisting sections of the plaits smooth even when a curve turns back.
    function coil(path,radius,opts){
      const curve=new T.CatmullRomCurve3(path.map(p=>V(...p)));
      const n=opts.rings, frames=curve.computeFrenetFrames(n,false);
      const points=Array.from({length:n+1},(_,i)=>curve.getPointAt(i/n));
      shell(opts.sides,n,(u,v)=>{
        const j=Math.round(v*n),a=tau*u;
        const [r,k,wobble,tone]=opts.profile(a,v);
        const pos=points[j].clone().addScaledVector(frames.normals[j],radius*r*Math.cos(a))
          .addScaledVector(frames.binormals[j],radius*k*Math.sin(a)).addScaledVector(frames.tangents[j],wobble*radius);
        return [...pos.toArray(),tone,.05*v];
      });
      return curve;
    }
    function braidsStyle(){
      cap(false,'braids');
      for(const s of [-1,1]){
        for(let j=0;j<12;j++){
          const a=1.014+j*.185,x=s*Math.sin(a),z=Math.cos(a),f=Math.cos(4.5*j+s);
          const tip=.21+.043*f+.056*Math.sin(j*1.57);
          const part=.164-.32*j/11;
          const path=[[s*.003,1.041-2.1*part*part,part],
            [x*.089,1.028+.002*f-1.98*part*part,part+.023*z],
            [x*.158,.995+.006*f-.007*Math.abs(z),z*.155+.238*part],
            [x*.215,.916,.21*z+.05*part],[x*.244,.814,.23*z],[x*(.247+.019*Math.sin(a)**12),.703,.224*z],
            [x*.252,.538,.195*z-.012],[x*(.257+.012*f),.393,.184*z-.012],
            [x*(.25-.012*f),tip+.046,.181*z-.021],[x*(.24-.012*f),tip,.18*z-.029]];
          const braid=coil(path,.023,{
            rings:188,sides:20,profile(a,v){
              const t=v*tau*12.5+.55*j;
              const crossing=Math.cos(t+1.3*Math.cos(a*2))*Math.cos(a);
              const crease=(.5+.5*Math.cos(t*2+3.2*Math.cos(a*2)))**4;
              const thickness=ease(v/.072)*(1-.19*v)*(1-ease((v-.94)/.06));
              const r=thickness*(1+.14*crossing-.134*crease);
              return [r,r,0,.98-.31*crease+.036*crossing];
            }
          });
          if([0,3,7,10].includes(j)){
            const at=.68+.142*Math.sin(j*2.7+s*.82);
            const band=new T.Mesh(new T.CylinderGeometry(.024,.024,.021,24),metal);
            band.position.copy(braid.getPointAt(at));
            band.quaternion.setFromUnitVectors(V(0,1,0),braid.getTangentAt(at));root.add(band);
          }
        }
        petal([[s*.003,.957,.137],[s*.074,.955,.176],[s*.156,.913,.158],[s*.188,.83,.135],
          [s*.191,.78,.14],[s*.174,.727,.13]],.024,.016,[s*.8,.13,-.4],{twist:-s*.82});
      }
    }
    function curlsStyle(){
      cap(false,'curls');
      // Stagger adjacent rows so the part, temples and nape each turn differently.
      function curl(cx,cy,cz,a,phase,radius,length,turns){
        const path=[];
        for(let k=0;k<=22;k++){
          const t=k/22,q=phase+turns*t*tau;
          const dist=radius*(.77+.23*Math.sin(pi*t));
          const side=dist*Math.cos(q),out=dist*(.9*Math.sin(q)+.55);
          path.push([cx+Math.sin(a)*out+Math.cos(a)*side,cy-t*length,cz+Math.cos(a)*out-Math.sin(a)*side]);
        }
        coil(path,radius*.87,{
          rings:40,sides:14,profile(a,v){
            const groove=(.5+.5*Math.cos(3*a+v*3.2))**5;
            const r=Math.sin(pi*v)**.39*(1.27-.5*v)*(1-.08*groove);
            return [r,r,0,(.995-.114*groove-.105*v)*(.95+.06*Math.cos(phase))];
          }
        });
      }
      for(let s of [-1,1]){
        for(let j=0;j<10;j++){
          for(let layer=0;layer<4;layer++){
            const phase=2.3*j+layer*5.2+s+.49*Math.sin(4*j+layer*s);
            const a=s*(.934+j*.236+.056*Math.sin(phase)+.19*Math.max(0,layer-2));
            const y=1.024-layer*.1+.018*Math.sin(phase*.84);
            const r=[.152,.213,.234,.217][layer]+.008*Math.cos(phase);
            curl(r*Math.sin(a),y,r*Math.cos(a),a,phase,.035+.004*Math.sin(phase),
              .16+.036*Math.sin(phase),s*(1.21+.29*Math.sin(phase)));
          }
        }
        for(let j=0;j<4;j++){
          curl(s*(.025+.032*j),1.064-.025*j/3,-.055+.019*Math.sin(j+s),s*(pi-1.3*j/3),1.8*j+s,.037,.138,s*1.21);
        }
        for(let j=0;j<6;j++){
          const x=s*(.017+.034*j),y=1.061-.086*(j/5)**1.5;
          curl(x,y,.115-.043*(j/5),s*j*.16,j*2.5+s,.038,.167+.029*Math.sin(j*2),s*1.34);
          curl(x,y-.059,.222-.091*(j/5)**2,s*j*.15,j*2+s,.024+.002*Math.cos(j),.185+.034*Math.sin(j*3.48+s),-s*(1.41+.19*Math.cos(j*1.3+s)));
        }
      }
    }
    return {bob:bobStyle,pony:ponyStyle,buns:bunsStyle,waves:wavesStyle,pixie:pixieStyle,
      braids:braidsStyle,curls:curlsStyle,vinyl};
  }
  const sculpt=createSculptedHair(hairGroup);
  const ball=new T.SphereGeometry(1,32,20);
  function bead(parent,x,y,z,r,mat,sy=r,sz=r){
    const o=new T.Mesh(ball,mat);o.scale.set(r,sy,sz);o.position.set(x,y,z);parent.add(o);return o;
  }
  function clear(g){for(const o of [...g.children]){if(o.geometry!==ball)o.geometry.dispose();g.remove(o)}}
  function adorn(kind,hasHair,styleName){
    clear(jewels);
    if(kind==='none')return;
    // The band and flowers sit on the outer locks, including the volume at the temples.
    const [rx,ry,depth,offset,cz]={
      bare:[.224,.209,.046,.17,.153],
      bob:[.246,.248,.063,.17,.157],
      pony:[.246,.248,.063,.159,.19],
      buns:[.246,.248,.063,.154,.215],
      waves:[.264,.249,.111,.154,.214],
      pixie:[.255,.25,.108,.159,.205],
      braids:[.26,.257,.105,.154,.196],
      curls:[.292,.278,.132,.164,.232]
    }[styleName];
    if(kind==='pearls'){
      const count=styleName==='curls'?12:11;
      for(let i=-count;i<=count;i++){
        const a=i*1.331/count;
        const lift=depth>.09?.013*Math.sin(2*a)**2:0;
        bead(jewels,(rx+lift)*Math.sin(a),.796+(ry+lift)*Math.cos(a),depth,.015+(i%2===0?.003:0),pearl);
      }
    }else{
      for(let s of [-1,1]){
        const cx=offset*s,cy=hasHair?.925:.911;
        for(let i=0;i<5;i++){
          const a=i*1.257;
          const o=bead(jewels,cx+.027*Math.cos(a),cy+.027*Math.sin(a),cz,.026,silk,.018,.012);
          o.rotation.z=a;
        }
        bead(jewels,cx,cy,cz+.014,.015,pearl);
        for(let i=0;i<4;i++)bead(jewels,cx+.026*s,cy-.033-i*.016,cz,.007,i===3?pearl:gold)
      }
    }
  }
  let previous={};
  return {root,update(s){
    if(previous.hair!==s.hair){
      clear(hairGroup);
      if(s.hair!=='bare')sculpt[s.hair]();
    }
    if(previous.hair!==s.hair||previous.pin!==s.pin)adorn(s.pin,s.hair!=='bare',s.hair);
    sculpt.vinyl.color.set(s.dye).convertSRGBToLinear();
    previous={...s};
  }};
};
