// Diagnóstico: abra o site com ?debug para ver erros na tela.
if(/[?&]debug/.test(location.search)){const show=m=>{const d=document.createElement("pre");d.style.cssText="position:fixed;bottom:0;left:0;right:0;max-height:40vh;overflow:auto;background:#300;color:#fff;font-size:12px;z-index:99999;margin:0;padding:8px;white-space:pre-wrap";d.textContent=m;(document.body||document.documentElement).appendChild(d)};
addEventListener("error",e=>show("ERRO: "+e.message+" @ "+(e.filename||"")+":"+e.lineno+":"+e.colno),true);
addEventListener("unhandledrejection",e=>show("PROMISE: "+(e.reason&&(e.reason.stack||e.reason.message)||e.reason)));
const ce=console.error;console.error=(...a)=>{show("console.error: "+a.map(x=>x&&(x.message||JSON.stringify(x))||String(x)).join(" "));ce(...a)}}
