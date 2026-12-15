// node validation/tools/build-winning-hand.cjs [output.html] from repository root
const fs=require('fs'), read=p=>fs.readFileSync(p,'utf8');
let html=read('index.html');
if(!read('js/02-support-systems.js').includes('v0.71.4-dev · Every chip colour'))throw Error('Wrong baseline');
const shim=read('js/showdown-lab-host.js').split('const SHIM = '+String.fromCharCode(96))[1].split(String.fromCharCode(96))[0];
const script=s=>'<script>'+s.replace(/<\/script/gi,'<\\/script')+'\n</script>';
const boot=shim+'\nconst labAudio=parent.lab.context;if(labAudio){window.AudioContext=window.webkitAudioContext=function(){return labAudio}}';
html=html.replace(/<script id="pwa-service-worker">[\s\S]*?<\/script>/,'')
 .replace(/<link rel="(manifest|icon|apple-touch-icon)"[^>]+>/g,'')
 .replace(/<link rel="stylesheet" href="([^"?]+)[^"]*">/g,(_,p)=>'<style>'+read(p)+'</style>')
 .replace(/<script src="([^"?]+)[^"]*"><\/script>/g,(_,p)=>script(read(p)))
 .replace('<head>',()=>'<head>'+script(boot))
 .replace('</body>',()=>'<style>#btn-award-pot-console.loaded{translate:0 4px;filter:brightness(.82)}</style>'+script(read('js/winning-stage.js'))+script(read('js/winning-hand.js'))+'</body>');
if(!html.includes('const labAudio'))throw Error('shim missing');
const paths={};
for(const f of new Set(html.match(/assets\/[\w./-]+\.(?:png|jpg)/ig)))if(fs.existsSync(f))paths[f]='data:image/'+(/png$/i.test(f)?'png':'jpeg')+';base64,'+fs.readFileSync(f).toString('base64');
const host=read('winning-hand.template.html').replace('/*ASSETS*/{}',()=>JSON.stringify(paths)).replace('/*SOURCE*/""',()=>JSON.stringify(html).replace(/</g,'\\u003c'));
fs.writeFileSync(process.argv[2]||'Winning-Hand-R2.html',host);console.log(Object.keys(paths).length,host.length)
