const fs=require('fs'),read=p=>fs.readFileSync(p,'utf8'),dir=process.argv[2]||'/tmp/table-studies/dist';
fs.mkdirSync(dir,{recursive:true});
if(!read('js/02-support-systems.js').includes('v0.71.4-dev · Every chip colour'))throw Error('Wrong build');
const shim=read('js/showdown-lab-host.js').split('const SHIM = '+String.fromCharCode(96))[1].split(String.fromCharCode(96))[0];
const script=s=>'<script>'+s.replace(/<\/script/gi,'<\\/script')+'\n</script>';
let html=read('index.html').replace(/<script id="pwa-service-worker">[\s\S]*?<\/script>/,'')
.replace(/<link rel="(manifest|icon|apple-touch-icon)"[^>]+>/g,'')
.replace(/<link rel="stylesheet" href="([^"?]+)[^"]*">/g,(_,p)=>'<style>'+read(p).replace(/env\(safe-area-inset-top(?:,\s*0px)?\)/g,'59px').replace(/env\(safe-area-inset-bottom(?:,\s*0px)?\)/g,'34px')+'</style>')
.replace(/<script src="([^"?]+)[^"]*"><\/script>/g,(_,p)=>script(read(p)))
.replace('<head>',()=>'<head>'+script(shim+'\nconst labAudio=parent.lab.context;if(labAudio)window.AudioContext=window.webkitAudioContext=function(){return labAudio}'))
.replace('</body>',()=>'<style>'+read('css/table-studies.css')+'</style>'+script(read('js/table-studies.js'))+'</body>');
fs.cpSync('assets',dir+'/assets',{recursive:true});
fs.writeFileSync(dir+'/game.html',html);
fs.writeFileSync(dir+'/index.html',read('table-studies.html').replace('/*fonts*/',()=>read('css/01-foundation.css').split('@font-face').slice(1,4).map(s=>'@font-face'+s.split('}')[0]+'}').join('')));
