const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../dist');
const types={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.png':'image/png','.svg':'image/svg+xml','.wav':'audio/wav','.ttf':'font/ttf'};
const address='http://127.0.0.1:48117/';
function ready(){
 console.log(address);
 if(process.argv.includes('--open') && process.platform==='win32'){
  require('node:child_process').execFile('rundll32.exe',['url.dll,FileProtocolHandler',address]);
 }
}
const server=http.createServer((req,res)=>{
 const url=new URL(req.url,'http://localhost');
 if(url.pathname==='/mobile'){res.setHeader('Content-Type','text/html');return res.end('<style>body{background:#ddd;margin:0}iframe{border:0}</style><iframe width="390" height="844" src="/"></iframe>');}
 const file=path.resolve(root,'.'+(url.pathname==='/'?'/index.html':url.pathname));
 if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);return res.end();}
 res.setHeader('Content-Type',types[path.extname(file)]||'text/plain');
 res.setHeader('Content-Length',fs.statSync(file).size);
 fs.createReadStream(file).pipe(res);
});
server.on('error',async error=>{
 if(error.code==='EADDRINUSE'&&process.argv.includes('--open')){
  try{
   const response=await fetch(address,{signal:AbortSignal.timeout(2500)});
   if((await response.text()).includes('Spell &amp; Bloom'))return ready();
  }catch{}
 }
 console.error('Could not start Spell and Bloom:',error.message);
 process.exitCode=1;
});
server.listen(48117,'127.0.0.1',ready);
