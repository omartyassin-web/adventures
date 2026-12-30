// Stage 1 graphics extension. No external resources; Babylon APIs supplied by the existing bundle.
// All effects are scoped to the Crystal Valley scene and disposed when another level opens.
export function installValleyGraphics(ctx) {
  const {scene, engine, camera, sun, hemi, shadow, V3, C3, C4, Plane, MeshBuilder, VertexData,
    Texture, DynamicTexture, StandardMaterial, PBRMaterial, HDRCubeTexture, MirrorTexture,
    SSAO2, VolumetricLight, MotionBlur, ParticleSystem, ColorCurves, isTouch} = ctx;
  let disposed=false, tier='', auto=false, blurRequested=false, reflection=null, riverPbr=null;
  let ao=null, rays=null, sunMesh=null, blur=null, dust=null, sky=null, skyTexture=null;
  let time=0, fpsTime=0, fpsCount=0, badWindows=0, warmup=0, downgradeAt=0;
  const caps=engine.getCaps(), canMRT=Boolean(caps.drawBuffersExtension && engine.webGLVersion>=2);
  const notes={}, materials=new Map(), maps=new Map(), originalSky=scene.getMeshByName('painted atmospheric sky');
  const river=scene.getMeshByName('shimmering river'), originalRiver=river?.material;
  const treeMaterials=new Set(scene.meshes.filter(m=>/^detailed (oak|willow|magic-tree)/.test(m.name)).map(m=>m.material));
  const diagnostic=()=>({stage:0,preset:tier,automatic:auto,flags:{procedural:true,normalMaps:tier!=='low',
    roughnessMaps:tier!=='low',ambientOcclusion:ao?'ssao2':tier!=='low'?'material occlusion':'off',
    hdri:!!sky?.isEnabled(),softShadows:tier!=='low',planarReflection:!!reflection,
    subsurface:scene.materials.some(m=>m.subSurface?.isScatteringEnabled)?'skin diffusion + translucency':tier!=='low'?'PBR translucency':'off',
    particles:!!dust?.isStarted(),volumetric:!!rays,motionBlur:!!blur,colorGrading:true},notes:{...notes}});
  function optional(name,fn) {
    try { const val=fn(); delete notes[name]; return val; }
    catch(err) { notes[name]=String(err?.message||err); console.warn('[Valley graphics]',name,err); return null; }
  }
  const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
  const mix=(a,b,t)=>a+(b-a)*t;
  // Seamless value noise at integer frequencies; retains the original collision geometry.
  function hash(x,y,seed) { let h=Math.imul(x+seed,374761393)^Math.imul(y+seed*7,668265263); h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967295; }
  function noise(u,v,f,seed) {
    const x=u*f,y=v*f,ix=Math.floor(x),iy=Math.floor(y);
    let a=x-ix,b=y-iy;a=a*a*(3-2*a);b=b*b*(3-2*b);
    const wrap=n=>((n%f)+f)%f;
    return mix(mix(hash(wrap(ix),wrap(iy),seed),hash(wrap(ix+1),wrap(iy),seed),a),
      mix(hash(wrap(ix),wrap(iy+1),seed),hash(wrap(ix+1),wrap(iy+1),seed),a),b);
  }
  function fbm(u,v,seed) { return .48*noise(u,v,4,seed)+.26*noise(u,v,12,seed+1)+.16*noise(u,v,30,seed+2)+.10*noise(u,v,62,seed+3); }
  function makeMaps(kind) {
    if(maps.has(kind))return maps.get(kind);
    const N=256, seed={earth:81,path:45,wood:13,stone:56,leaf:17,water:24}[kind], height=new Float32Array(N*N);
    for(let y=0;y<N;y++)for(let x=0;x<N;x++){
      const u=x/N,v=y/N;let h=fbm(u,v,seed);
      if(kind==='wood') h=.48*noise(u,v,18,seed)+.31*noise(u*3,v,42,seed+3)+.21*noise(u,v,62,seed+11);
      if(kind==='water')h=.55*Math.sin(2*Math.PI*(u*4+v*7+.22*Math.sin(2*Math.PI*v*3)))+.35*Math.sin(2*Math.PI*(u*11-v*5))+.1*h;
      height[y*N+x]=h;
    }
    const nm=new DynamicTexture('valley '+kind+' tangent normal',{width:N,height:N},scene,true,Texture.TRILINEAR_SAMPLINGMODE);
    const orm=new DynamicTexture('valley '+kind+' occlusion roughness metallic',{width:N,height:N},scene,true,Texture.TRILINEAR_SAMPLINGMODE);
    for(const t of [nm,orm]){t.wrapU=t.wrapV=Texture.WRAP_ADDRESSMODE;t.gammaSpace=false;t.anisotropicFilteringLevel=4;}
    const nctx=nm.getContext(),rctx=orm.getContext(),nData=nctx.createImageData(N,N),rData=rctx.createImageData(N,N);
    const at=(x,y)=>height[((y+N)%N)*N+((x+N)%N)];
    const rough={earth:.88,path:.82,wood:.79,stone:.73,leaf:.66,water:.23}[kind];
    const strength=kind==='water'?1.45:kind==='wood'?3.1:2.4;
    for(let y=0;y<N;y++)for(let x=0;x<N;x++){
      const p=(y*N+x)*4,h=at(x,y);
      const dx=(at(x-1,y)-at(x+1,y))*strength,dy=(at(x,y-1)-at(x,y+1))*strength;
      const inv=1/Math.hypot(dx,dy,1);
      nData.data[p]=255*(dx*inv*.5+.5);nData.data[p+1]=255*(dy*inv*.5+.5);
      nData.data[p+2]=255*(inv*.5+.5);nData.data[p+3]=255;
      const basin=clamp((at(x-2,y)+at(x+2,y)+at(x,y-2)+at(x,y+2))*.25-h,0,.22);
      rData.data[p]=255*clamp(1-basin*1.8,.65,1);
      rData.data[p+1]=255*clamp(rough+(h-.5)*.2,.1,.99);
      rData.data[p+2]=0;rData.data[p+3]=255;
    }
    nctx.putImageData(nData,0,0);rctx.putImageData(rData,0,0);nm.update(false);orm.update(false);
    nm.level=kind==='water'?.38:kind==='leaf'?.25:.53;
    const item={nm,orm};maps.set(kind,item);return item;
  }
  function typeFor(m) {
    const n=m.name.toLowerCase();
    if(n==='land')return 'earth';
    if(n==='sandy path')return 'path';
    if(/bark|wood warm|light timber/.test(n))return 'wood';
    if(/slate|lightstone|terracotta|stucco/.test(n))return 'stone';
    if(/^leaf\d|^turf$|blossom/.test(n))return 'leaf';
    return null;
  }
  function applySurfaceMaps(level) {
    for(const m of scene.materials) {
      if(!(m instanceof PBRMaterial))continue;
      const kind=typeFor(m);if(!kind)continue;
      if(!materials.has(m))materials.set(m,{bump:m.bumpTexture,metal:m.metallicTexture,rough:m.roughness,metallic:m.metallic,
        green:m.useRoughnessFromMetallicTextureGreen,alpha:m.useRoughnessFromMetallicTextureAlpha,
        blue:m.useMetallnessFromMetallicTextureBlue,red:m.useAmbientOcclusionFromMetallicTextureRed});
      const old=materials.get(m);
      if(level==='low') { m.bumpTexture=old.bump;m.metallicTexture=old.metal;m.roughness=old.rough;m.metallic=old.metallic;
        m.useRoughnessFromMetallicTextureGreen=old.green;m.useRoughnessFromMetallicTextureAlpha=old.alpha;
        m.useMetallnessFromMetallicTextureBlue=old.blue;m.useAmbientOcclusionFromMetallicTextureRed=old.red;continue; }
      const t=makeMaps(kind);m.bumpTexture=t.nm;m.metallicTexture=t.orm;m.roughness=1;m.metallic=0;
      m.useRoughnessFromMetallicTextureAlpha=false;m.useRoughnessFromMetallicTextureGreen=true;
      m.useMetallnessFromMetallicTextureBlue=true;m.useAmbientOcclusionFromMetallicTextureRed=true;
    }
  }
  optional('terrain',()=>{
    const land=scene.getMeshByName('rolling valley'),pos=land?.getVerticesData('position'),old=land?.getVerticesData('color');
    if(!land||!pos||!old)return;
    const colors=new Float32Array(old);
    for(let i=0;i<pos.length/3;i++){
      const x=pos[i*3],z=pos[i*3+2],f=fbm(x/44,z/44,71),d=.87+f*.29;
      colors[i*4]*=d*.99;colors[i*4+1]*=d;colors[i*4+2]*=d*(.94+f*.12);
    }
    land.setVerticesData('color',colors,false,4);
  });
  function setTranslucency(level) {
    for(const m of scene.materials){
      if(!(m instanceof PBRMaterial)||!m.subSurface)continue;
      const name=m.name.toLowerCase(),skin=/^(skin|blush)(adam|asinat|taim)$/.test(name);
      const treeAtlas=treeMaterials.has(m),leaves=/^leaf\d|blossom/.test(name)||treeAtlas;
      if(!skin&&!leaves)continue;
      const ss=m.subSurface;ss.isTranslucencyEnabled=level!=='low';
      if(level==='low'){ss.isScatteringEnabled=false;continue;}
      ss.useAlbedoToTintTranslucency=true;
      ss.translucencyIntensity=skin?.22:treeAtlas?.11:.4;
      ss.minimumThickness=.01;ss.maximumThickness=skin?.09:.045;
      ss.diffusionDistance=skin?new C3(.16,.075,.035):new C3(.095,.15,.035);
      // True screen-space diffusion only for skin in Ultra on MRT devices. Translucency is the portable fallback.
      if(skin&&level==='ultra'&&canMRT)optional('skin diffusion',()=>{
        if(scene.enableSubSurfaceForPrePass?.()) { ss.scatteringDiffusionProfile=new C3(1,.42,.23);ss.isScatteringEnabled=true; }
      });
      else ss.isScatteringEnabled=false;
    }
  }
  function setupSky() {
    if(sky)return;
    const skyMat=new StandardMaterial('valley HDR sky material',scene);
    sky=MeshBuilder.CreateBox('valley HDRI sky',{size:295},scene);sky.setEnabled(false);
    sky.infiniteDistance=true;sky.isPickable=false;sky.alwaysSelectAsActiveMesh=true;
    skyMat.backFaceCulling=false;skyMat.disableLighting=true;skyMat.disableDepthWrite=true;
    skyMat.diffuseColor=C3.Black();skyMat.specularColor=C3.Black();sky.material=skyMat;
    const ready=()=>{if(disposed||!skyTexture)return;sky.setEnabled(true);originalSky?.setEnabled(false);if(reflection)reflection.renderList=opaqueMeshes();};
    skyTexture=new HDRCubeTexture('./assets/ambient.hdr',scene,256,false,true,false,true,null,
      (msg)=>{notes.hdri=String(msg||'HDR not available');sky?.setEnabled(false);originalSky?.setEnabled(true);});
    skyTexture.coordinatesMode=Texture.SKYBOX_MODE;skyTexture.level=.85;skyMat.reflectionTexture=skyTexture;
    if(skyTexture.isReady())ready();else skyTexture.onLoadObservable.addOnce(ready);
    scene.environmentIntensity=.54;
    hemi.intensity=1.22; sun.intensity=2.8;
  }
  function opaqueMeshes() {return scene.meshes.filter(m=>m.isEnabled()&&m!==river&&m!==sunMesh
      &&m.getTotalVertices?.()>0&& !/sparkle|waterfall|walking path|grass blades|atmospheric sky/.test(m.name));}
  function rebuildReflection(level) {
    if(reflection&&riverPbr&&reflection.__quality===level){reflection.renderList=opaqueMeshes();return;}
    if(river)river.material=originalRiver;
    if(reflection){reflection.dispose();reflection=null;}
    if(riverPbr){riverPbr.dispose(false,false);riverPbr=null;}
    if(!river||!['high','ultra'].includes(level))return;
    optional('planar reflection',()=>{
      const positions=river.getVerticesData('position'),indices=river.getIndices();
      if(!river.isVerticesDataPresent('normal')&&positions&&indices){const normals=[];VertexData.ComputeNormals(positions,indices,normals);river.setVerticesData('normal',normals,false,3);}
      reflection=new MirrorTexture('valley planar river reflection',level==='ultra'?1024:512,scene,true);
      reflection.__quality=level;reflection.mirrorPlane=new Plane(0,-1,0,-.35);
      reflection.coordinatesMode=Texture.PROJECTION_MODE;reflection.level=.76;reflection.refreshRate=level==='ultra'?2:3;
      reflection.renderList=opaqueMeshes();reflection.clearColor=new C4(.43,.64,.78,1);
      riverPbr=new PBRMaterial('valley moving reflective water',scene);riverPbr.backFaceCulling=false;
      riverPbr.albedoColor=new C3(.075,.43,.43);riverPbr.emissiveColor=new C3(.015,.075,.068);
      riverPbr.metallic=.16;riverPbr.roughness=.24;riverPbr.reflectivityColor=new C3(.2,.4,.4);
      riverPbr.reflectionTexture=reflection;riverPbr.environmentIntensity=.9;riverPbr.bumpTexture=makeMaps('water').nm;
      riverPbr.bumpTexture.uScale=.8;riverPbr.bumpTexture.vScale=1.7;river.material=riverPbr;
    });
  }
  function setAO(level) {
    if(ao){ao.dispose();ao=null;}
    if(!canMRT||!['high','ultra'].includes(level))return;
    optional('screen-space AO',()=>{
      if(!SSAO2.IsSupported)return;
      ao=new SSAO2('valley contact occlusion',scene,{ssaoRatio:level==='ultra'?.6:.5,blurRatio:.5},[camera],true);
      ao.radius=1.3;ao.totalStrength=.72;ao.base=.15;ao.samples=level==='ultra'?16:8;
      ao.expensiveBlur=false;ao.maxZ=90;
    });
    if(!ao)notes.ambientOcclusion='Material AO fallback';
  }
  function makeParticle(name,capacity,texture,options) {
    const ps=new ParticleSystem(name,capacity,scene);ps.particleTexture=texture;
    Object.assign(ps,options);ps.start();return ps;
  }
  function setParticles(level) {
    if(!dust)optional('particles',()=>{
      const t=new DynamicTexture('valley tiny particle',{width:32,height:32},scene,false,Texture.BILINEAR_SAMPLINGMODE);
      t.hasAlpha=true;const c=t.getContext(),grad=c.createRadialGradient(16,16,0,16,16,15);
      grad.addColorStop(0,'rgba(255,248,214,.9)');grad.addColorStop(.28,'rgba(255,240,180,.6)');grad.addColorStop(1,'rgba(255,230,155,0)');
      c.clearRect(0,0,32,32);c.fillStyle=grad;c.fillRect(0,0,32,32);t.update(false);
      dust=makeParticle('valley airborne pollen',220,t,{emitter:new V3(0,0,0),minEmitBox:new V3(-10,0,-8),maxEmitBox:new V3(10,4,13),
        color1:new C4(.99,.88,.55,.74),color2:new C4(.8,.92,.57,.46),colorDead:new C4(.8,.8,.4,0),
        minSize:.023,maxSize:.075,minLifeTime:3,maxLifeTime:6,minEmitPower:.05,maxEmitPower:.17,
        direction1:new V3(-.65,.2,-.2),direction2:new V3(.55,.5,.35),gravity:new V3(0,.015,0),
        updateSpeed:.012,emitRate:16,blendMode:ParticleSystem.BLENDMODE_STANDARD});
    });
    if(dust){dust.emitRate={low:3,medium:11,high:19,ultra:29}[level];if(!dust.isStarted())dust.start();}
  }
  function setRays(level) {
    if(rays){rays.dispose(camera);rays=null;}
    if(sunMesh){sunMesh.dispose(false,true);sunMesh=null;}
    if(!['high','ultra'].includes(level))return;
    optional('volumetric light',()=>{
      // Screen-space single-scattering with a quarter-resolution occlusion pass.
      sunMesh=MeshBuilder.CreateSphere('valley sun source',{diameter:2.4,segments:12},scene);
      sunMesh.position=new V3(29,27,68);sunMesh.isPickable=false;
      const m=new StandardMaterial('valley warm light source',scene);m.disableLighting=true;
      m.diffuseColor=C3.Black();m.emissiveColor=new C3(1,.89,.67);sunMesh.material=m;
      rays=new VolumetricLight('valley sun shafts',{postProcessRatio:.5,passRatio:.25},camera,sunMesh,
        level==='ultra'?46:28,Texture.BILINEAR_SAMPLINGMODE,engine,false,scene);
      rays.includedMeshes=[sunMesh,...opaqueMeshes().filter(m=>/detailed|scenery|bridge|ridge|rolling valley/.test(m.name))];
      rays.exposure=.12;rays.weight=.29;rays.decay=.95;rays.density=.83;
    });
  }
  function setBlur(level) {
    if(blur){blur.dispose(camera);blur=null;}
    if(!blurRequested||!canMRT||!['high','ultra'].includes(level))return;
    optional('motion blur',()=>{
      blur=new MotionBlur('valley optional camera motion blur',scene,.65,camera,Texture.BILINEAR_SAMPLINGMODE,
        engine,false,0,false,true);
      blur.isObjectBased=false;blur.motionStrength=.17;blur.motionBlurSamples=8;
    });
  }
  function grade(level) {
    const ip=scene.imageProcessingConfiguration;
    ip.toneMappingEnabled=true;ip.exposure=1.08;ip.contrast=1.14;ip.vignetteEnabled=level!=='low';
    const curve=new ColorCurves();curve.globalSaturation=12;curve.highlightsHue=43;
    curve.highlightsDensity=12;curve.shadowsHue=186;curve.shadowsDensity=8;curve.midtonesSaturation=5;
    ip.colorCurves=curve;ip.colorCurvesEnabled=true;
  }
  function apply(level) {
    if(disposed)return;
    tier=level;warmup=0;fpsTime=0;fpsCount=0;badWindows=0;
    optional('hardware scale',()=>engine.setHardwareScalingLevel({low:1.65,medium:isTouch?1.18:1.08,high:1,ultra:.85}[level]));
    optional('surfaces',()=>applySurfaceMaps(level));
    optional('shadows',()=>{
      scene.shadowsEnabled=level!=='low';
      if(level!=='low') {
        if(level==='ultra'&&engine.webGLVersion>=2) {
          shadow.useContactHardeningShadow=true;shadow.contactHardeningLightSizeUVRatio=.055;shadow.filteringQuality=0;
        } else {shadow.usePercentageCloserFiltering=true;shadow.filteringQuality=level==='high'?1:2;}
        shadow.setDarkness(.24);shadow.bias=.001;shadow.normalBias=.025;
      }
    });
    optional('sky',setupSky);optional('grade',()=>grade(level));optional('translucency',()=>setTranslucency(level));
    optional('reflection setup',()=>rebuildReflection(level));optional('particle setup',()=>setParticles(level));optional('AO setup',()=>setAO(level));optional('light shafts setup',()=>setRays(level));optional('motion blur setup',()=>setBlur(level));
  }
  const frame=scene.onBeforeRenderObservable.add(()=>{
    if(disposed)return;
    const dt=Math.min(.08,Math.max(.001,engine.getDeltaTime()/1000));time+=dt;
    if(riverPbr?.bumpTexture){riverPbr.bumpTexture.uOffset=time*.021;riverPbr.bumpTexture.vOffset=time*.031;}
    const hero=ctx.getHero()?.root;
    if(dust&&hero)dust.emitter.copyFrom(hero.position);
    if(sunMesh){sunMesh.position.set(camera.position.x+29,camera.position.y+27,camera.position.z+68);}
    if(auto&&tier!=='low'&&ctx.isPlaying()) {
      warmup+=dt;if(warmup>5){fpsTime+=dt;fpsCount++;if(fpsTime>3){
        const fps=fpsCount/fpsTime;badWindows=fps<27?badWindows+1:0;fpsTime=0;fpsCount=0;
        if(badWindows>=2&&time>downgradeAt){downgradeAt=time+8;const next=tier==='high'?'medium':'low';setTimeout(()=>{if(!disposed&&auto)apply(next);},0);}
      }}
    }
  });
  function cleanup() {
    if(disposed)return;disposed=true;scene.onBeforeRenderObservable.remove(frame);
    optional('cleanup blur',()=>blur?.dispose(camera));optional('cleanup rays',()=>rays?.dispose(camera));
    optional('cleanup AO',()=>ao?.dispose());optional('cleanup particles',()=>dust?.dispose());
    if(river)river.material=originalRiver;
    optional('cleanup reflection',()=>reflection?.dispose());optional('cleanup ray source',()=>sunMesh?.dispose(false,true));
    // Remaining maps/materials/sky are owned by the scene and released by scene.dispose().
  }
  return {
    setQuality(requested,motion) {
      const nextAuto=requested==='auto',nextBlur=!!motion,previousBlur=blurRequested;auto=nextAuto;blurRequested=nextBlur;
      const level=auto?(isTouch?'medium':'high'):['low','medium','high','ultra'].includes(requested)?requested:'medium';
      if(level===tier){if(previousBlur!==blurRequested)setBlur(tier);return;}
      apply(level);
    },
    heroChanged() {if(!tier||disposed)return;optional('hero translucency',()=>setTranslucency(tier));if(reflection)reflection.renderList=opaqueMeshes();},
    dispose:cleanup,diagnostic
  };
}
