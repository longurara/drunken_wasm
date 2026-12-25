param(
  [string]$Name = "cap-tex-6",
  [int]$Seconds = 214,
  [int]$CapMs = 183200
)
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$cli = Join-Path $root "UEWASM\rustlift\target\release\uewasm-cli.exe"
$web = Join-Path $root "builds\PUKEY_GODDESS_SHOT_TRICK\web"
$report = Join-Path $root "reports\$Name"

$js = @'
const c=()=>document.getElementById('canvas');
const mv=(dx,dy)=>{c().dispatchEvent(new MouseEvent('mousemove',{bubbles:true,clientX:640,clientY:360,movementX:dx,movementY:dy})); console.log('[mv] '+dx+','+dy);};
for(const [t,dx,dy] of [[147500,-50,-67],[150500,3,-12],[158500,0,62]]){ setTimeout(()=>mv(dx,dy),t); }
const sc=(x,y,lag)=>{ const cv=c(); if(!cv) return; cv.dispatchEvent(new MouseEvent('mousemove',{bubbles:true,clientX:x,clientY:y,movementX:0,movementY:0})); setTimeout(()=>{ const v=c(); if(!v) return; v.dispatchEvent(new MouseEvent('mousedown',{bubbles:true,clientX:x,clientY:y,button:0,buttons:1})); setTimeout(()=>window.dispatchEvent(new MouseEvent('mouseup',{bubbles:true,clientX:x,clientY:y,button:0,buttons:0})),lag||70); },lag||70); };
const fixed=[[105000,1080,585],[108000,1080,585],[111000,1080,585],[114000,1080,585],[131000,1080,700],[137000,990,670],[145000,1095,780]];
for(const p of fixed) setTimeout(()=>{ sc(p[1],p[2]); console.log('[bot] fixed '+p[0]+' '+p[1]+','+p[2]); },p[0]);
window.uewCaptureFrame = 1;
window.uewCapturePixels = [];
window.uewCaptureTex = [];
window.uewCaptureAllCbs = true;
setTimeout(()=>{ try{ window.uewCaptureFrame = (Module.uewg.frames|0) + 4; console.log('[cap] requested at frames='+(Module.uewg.frames|0)+' target='+window.uewCaptureFrame); }catch(e){ console.log('[cap] req err '+e.message); } }, 183200);
function ti(id){ try{ const o=Module.uewg.o[id]; if(!o) return id+':none'; if(o.width!==undefined) return id+':tex '+o.width+'x'+o.height+' '+o.format+' usage='+o.usage; if(o.size!==undefined) return id+':buf '+o.size; return id+':obj'; }catch(e){ return id+':err'; } }
function pngFromCanvas(oc,tag){ const u=oc.toDataURL('image/jpeg',0.78); const b=u.slice(u.indexOf(',')+1); console.log('[thumb] '+tag+' len='+b.length); for(let i=0;i<b.length;i+=1400) console.log('[thumb-'+tag+'-'+Math.floor(i/1400)+'] '+b.slice(i,i+1400)); }
function makeThumb(srcCanvas,tag){ const oc=document.createElement('canvas'); oc.width=320; oc.height=180; const ctx=oc.getContext('2d'); ctx.fillStyle='#404040'; ctx.fillRect(0,0,320,180); const s=Math.min(320/srcCanvas.width,180/srcCanvas.height); ctx.drawImage(srcCanvas,(320-srcCanvas.width*s)/2,(180-srcCanvas.height*s)/2,srcCanvas.width*s,srcCanvas.height*s); pngFromCanvas(oc,tag); }
async function texRender(id,tag){ try{ const g=Module.uewg, dev=g.device, t=g.o[id]; if(!t||t.width===undefined) return; const w=t.width,h=t.height; const m=dev.createShaderModule({code:'@group(0) @binding(0) var t: texture_2d<f32>; @group(0) @binding(1) var s: sampler; struct V { @builtin(position) p: vec4<f32>, @location(0) uv: vec2<f32> }; @vertex fn vs(@builtin(vertex_index) i: u32) -> V { let uv = vec2<f32>(f32((i << 1u) & 2u), f32(i & 2u)); var o: V; o.p = vec4<f32>(uv * vec2<f32>(2.0, -2.0) + vec2<f32>(-1.0, 1.0), 0.0, 1.0); o.uv = uv; return o; } @fragment fn fs(v: V) -> @location(0) vec4<f32> { let c = textureSample(t, s, v.uv); return vec4<f32>(c.rgb, 1.0); }'}); const pipe=dev.createRenderPipeline({layout:'auto',vertex:{module:m,entryPoint:'vs'},fragment:{module:m,entryPoint:'fs',targets:[{format:'rgba8unorm'}]},primitive:{topology:'triangle-list'}}); const bg=dev.createBindGroup({layout:pipe.getBindGroupLayout(0),entries:[{binding:0,resource:t.createView()},{binding:1,resource:dev.createSampler({magFilter:'linear',minFilter:'linear'})}]}); const s=Math.min(480/w,300/h,1); const tw=Math.max(1,Math.round(w*s)), th=Math.max(1,Math.round(h*s)); const rt=dev.createTexture({size:[tw,th],format:'rgba8unorm',usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.COPY_SRC}); const bpr=(tw*4+255)&~255; const buf=dev.createBuffer({size:bpr*th,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ}); const enc=dev.createCommandEncoder(); const rp=enc.beginRenderPass({colorAttachments:[{view:rt.createView(),loadOp:'clear',storeOp:'store',clearValue:[0.25,0.25,0.25,1]}]}); rp.setPipeline(pipe); rp.setBindGroup(0,bg); rp.draw(3); rp.end(); enc.copyTextureToBuffer({texture:rt},{buffer:buf,bytesPerRow:bpr,rowsPerImage:th},[tw,th,1]); dev.queue.submit([enc.finish()]); await buf.mapAsync(GPUMapMode.READ); const raw=new Uint8Array(buf.getMappedRange()); const cv=document.createElement('canvas'); cv.width=tw; cv.height=th; const ctx=cv.getContext('2d'); const im=ctx.createImageData(tw,th); for(let y=0;y<th;y++) for(let x=0;x<tw;x++){ const so=y*bpr+x*4, dof=(y*tw+x)*4; im.data[dof]=raw[so]; im.data[dof+1]=raw[so+1]; im.data[dof+2]=raw[so+2]; im.data[dof+3]=255; } ctx.putImageData(im,0,0); makeThumb(cv,tag); buf.unmap(); buf.destroy(); rt.destroy(); }catch(e){ console.log('[render] err '+tag+' '+e.message); } }
async function texAlpha(id,tag){ try{ const t=Module.uewg.o[id]; if(!t||t.width===undefined||!/^(bgra8unorm|rgba8unorm)/.test(t.format)) return; const w=t.width,h=t.height,bpr=(w*4+255)&~255; const buf=Module.uewg.device.createBuffer({size:bpr*h,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ}); const enc=Module.uewg.device.createCommandEncoder(); enc.copyTextureToBuffer({texture:t,mipLevel:0},{buffer:buf,bytesPerRow:bpr,rowsPerImage:h},[w,h,1]); Module.uewg.device.queue.submit([enc.finish()]); await buf.mapAsync(GPUMapMode.READ); const src=new Uint8Array(buf.getMappedRange()); let sum=0,lo=0,hi=0,green=0; for(let i=0;i<src.length;i+=4){ sum+=src[i+3]; if(src[i+3]<64) lo++; else if(src[i+3]>192) hi++; if(src[i+1]>150 && src[i+1]>src[i]*1.5 && src[i+1]>src[i+2]*1.5) green++; } const n=w*h; console.log('[alpha] '+tag+' mean='+(sum/n).toFixed(1)+' <64='+(lo*100/n).toFixed(1)+'% >192='+(hi*100/n).toFixed(1)+'% greenpx='+(green*100/n).toFixed(1)+'%'); buf.unmap(); buf.destroy(); }catch(e){ console.log('[alpha] err '+tag+' '+e.message); } }
async function readBuf(id,off,size,tag){ try{ const o=Module.uewg.o[id]; if(!o||o.size===undefined) return; const dev=Module.uewg.device; const tmp=dev.createBuffer({size:256,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ}); const enc=dev.createCommandEncoder(); enc.copyBufferToBuffer(o,off||0,tmp,0,Math.min(256,size||256)); dev.queue.submit([enc.finish()]); await tmp.mapAsync(GPUMapMode.READ); const ab=tmp.getMappedRange(); const u32=new Uint32Array(ab.slice(0,64)); const f32=new Float32Array(ab.slice(0,64)); console.log('[buf] '+tag+' id='+id+' u32='+Array.from(u32).join(',')+' f32='+Array.from(f32).map(x=>(Math.round(x*1e6)/1e6)).join(',')); tmp.unmap(); tmp.destroy(); }catch(e){ console.log('[buf] err '+tag+' '+e.message); } }
function parseRes(res){ const out=[]; for(const grp of (res||[])){ if(!grp) continue; for(const x of grp){ if(typeof x==='string'){ const m=/^(\d+)#(.+)$/.exec(x); if(m) out.push([+m[1],m[2]]); } } } return out; }
function analyze(){ const C=Module.uewgCaptured; if(!C){ return; }
  try{
    let scene=-1,sn=0; C.events.forEach((ev,i)=>{ const n=(ev.draws||[]).length; if(n>sn && n<=200){ sn=n; scene=i; } });
    let scene2=-1,sn2=0; const isScene = ii => C.images[ii] && C.images[ii].fmt==='rgba16float' && C.images[ii].w===1280 && C.images[ii].mean[0] < 1.5;
    C.events.forEach((ev,i)=>{ const n=(ev.draws||[]).length; const rd=ev.reads||[]; if(rd.some(x=>x!==null&&x!==undefined&&isScene(x)) && n>sn2){ sn2=n; scene2=i; } });
    console.log('[cap] events='+C.events.length+' images='+C.images.length+' scene=$(scene) draws='+sn+' scene2='+scene2+' draws='+sn2);
    const ds=C.events[scene2].draws||[]; const seen=new Set(); let n=0;
    for(let di=0; di<ds.length; di++){ const d=ds[di]; const ents=parseRes(d.res); const big=ents.filter(([b,v])=>{ const m=/^t(\d+)$/.exec(v); if(!m) return false; const o=Module.uewg.o[+m[1]]; return o&&o.width>=1000; }); if(!big.length) continue; console.log('[cand] d'+di+' vs='+d.vs+' ps='+d.ps+' n='+d.count+' big='+big.map(([b,v])=>b+':'+ti(+v.slice(1))).join(' | ')); if(di===45||big.length>=2){ console.log('[candres] d'+di+' '+JSON.stringify(ents.map(([b,v])=>b+'#'+v))); if(d.cbs){ for(const k of ['2:0','2:1','2:2']){ if(d.cbs[k]) console.log('[cbs] '+k+' '+JSON.stringify(k==='2:0'?d.cbs[k].slice(0,8).concat(d.cbs[k].slice(150,170)):d.cbs[k]).slice(0,900)); } } for(const [b,v] of ents){ if(b===18){ const m=/^b(\d+)@(\d+)\+(\d+)$/.exec(v); if(m) readBuf(+m[1],+m[2],+m[3],'t2@d'+di); } } }
      for(const [b,v] of big) if(!seen.has(v) && n<10){ seen.add(v); n++; const id=+v.slice(1); texRender(id,'r'+id); const o=Module.uewg.o[id]; if(o.width>=2500 && /^(bgra8unorm|rgba8unorm)/.test(o.format)) texAlpha(id,'a'+id); } }
  }catch(e){ console.log('[cap] analyze err '+e.message+' '+e.stack); }
}
setInterval(()=>{ if(Module.uewgCaptured && !window.__capDone){ window.__capDone=1; setTimeout(analyze, 300); } }, 1000);
'@

$clicks = New-Object System.Collections.Generic.List[string]
@("44:640:482","54:640:600","64:1168:685","86:640:432","97:640:568") | ForEach-Object { $clicks.Add($_) }
$clickStr = $clicks -join ","

$press = New-Object System.Collections.Generic.List[string]
@("100:Enter","106:Enter","110:Enter","114:Enter","126:w","128:w","133:w","141:w","153:w","156:w","159:w","162:w","165:w","172:space","175:space","178:space","181:space","184:space","187:space","176:e") | ForEach-Object { $press.Add($_) }
$pressStr = $press -join ","

& $cli test $web --seconds $Seconds --query "lowq=1" --click $clickStr --press $pressStr --init $js --report $report 2>&1 | Select-Object -Last 3

$c = Get-Content (Join-Path $report "console.txt")
"cap=$(($c | Select-String '\[cap\]').Count) cand=$(($c | Select-String '\[cand\]').Count) thumb=$(($c | Select-String '\[thumb\]').Count) buf=$(($c | Select-String '\[buf\]').Count) alpha=$(($c | Select-String '\[alpha\]').Count)"
$c | Select-String 'captured frame|\[cap\]|^\[log\] \[cand\]|^\[log\] \[alpha\]|^\[log\] \[buf\]|^\[log\] \[cbs\]' | Select-Object -First 24 | ForEach-Object { $_.Line.Substring(0,[Math]::Min(360,$_.Line.Length)) }
