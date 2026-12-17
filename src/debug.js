// Diagnóstico: abra o site com ?debug para ver erros na tela.
if(/[?&]debug/.test(location.search)){const show=m=>{const d=document.createElement("pre");d.style.cssText="position:fixed;top:0;left:0;right:0;max-height:50vh;overflow:auto;background:#600;color:#fff;font-size:14px;z-index:99999;margin:0;padding:8px;white-space:pre-wrap";d.textContent=m;(document.body||document.documentElement).appendChild(d)};
addEventListener("error",e=>show("ERRO: "+e.message+" @ "+(e.filename||"")+":"+e.lineno+":"+e.colno),true);
addEventListener("unhandledrejection",e=>show("PROMISE: "+(e.reason&&(e.reason.stack||e.reason.message)||e.reason)));
const ce=console.error;console.error=(...a)=>{show("console.error: "+a.map(x=>x&&(x.message||JSON.stringify(x))||String(x)).join(" "));ce(...a)}}

if(/[?&]debug/.test(location.search)){addEventListener("load",()=>{try{const c=document.createElement("canvas");const g=c.getContext("webgl2")||c.getContext("webgl");const i=g&&g.getExtension("WEBGL_debug_renderer_info");console.error("DIAG WebGL: "+(g?("ok "+(i?g.getParameter(i.UNMASKED_RENDERER_WEBGL):"")):"NAO DISPONIVEL")+" | maplibre "+(window.maplibregl?maplibregl.getVersion?.():"nao carregou"))}catch(e){console.error("DIAG "+e.message)}
 setTimeout(()=>{const cv=document.querySelector("#map canvas");console.error("DIAG canvas: "+(cv?cv.width+"x"+cv.height+" lost="+(cv.getContext("webgl2")||cv.getContext("webgl"))?.isContextLost?.():"nenhum")+" | estilo carregado="+(window.__M?.map?.isStyleLoaded?.()))},9000)})}
