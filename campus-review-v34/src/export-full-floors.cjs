const path=require('node:path'),fs=require('node:fs'),http=require('node:http'),os=require('node:os');
const {spawn}=require('node:child_process'), {randomUUID}=require('node:crypto');
const v=process.env.DMU_VIEWER, deps=path.join(v,'node_modules'),source=process.env.DMU_PACKED;
const es=require(path.join(deps,'esbuild'));
// The expected, committed ARDMU model SHA; never reuse an old build's label.
const revision=process.env.DMU_MODEL_REVISION;
if(!/^[a-f0-9]{40}$/.test(revision||''))throw Error('Set DMU_MODEL_REVISION to the full, verified review commit.');
(async()=>{
 const out=path.resolve(process.argv[2]);fs.mkdirSync(out,{recursive:true});
 const compiled=await es.build({entryPoints:[process.argv[3]==='ground-link'?'src/export-ground-link.js':'src/export-full-floors.js'],bundle:true,write:false,define:{__DMU_MODEL_REVISION__:JSON.stringify(revision)},nodePaths:[deps],plugins:[{name:'dmu',setup(b){b.onResolve({filter:/^dmu:/},a=>({path:path.join(v,a.path.slice(4))}));}}]});
 const token='/'+randomUUID();let done,bad,child;const finished=new Promise((a,b)=>{done=a;bad=b;});
 const server=http.createServer(async(req,res)=>{
  const k=req.url.slice(token.length+1);
  if(req.method==='GET'&&req.url===token){res.setHeader('Content-Type','text/html');return res.end('<!doctype html><script src="'+token+'/app.js"></script>');}
  if(req.method==='GET'&&k==='app.js'){res.setHeader('Content-Type','application/javascript');return res.end(compiled.outputFiles[0].contents);}
  if(req.method==='GET'&&k==='campus.glb'){res.setHeader('Content-Type','model/gltf-binary');return fs.createReadStream(source).pipe(res);}
  if(req.method!=='POST'||!req.url.startsWith(token+'/')||!/^([a-z0-9-]+\.glb|floors\.json|complete|error)$/.test(k)){res.writeHead(404);return res.end();}
  try{const c=[];for await (const x of req)c.push(x);const z=Buffer.concat(c);if(k==='complete')done();
   else if(k==='error')bad(new Error(z.toString()));else{fs.writeFileSync(path.join(out,k),z);console.log(k,z.length);}res.end('OK');}
  catch(e){bad(e);res.writeHead(500);res.end();}
 });
 const profile=fs.mkdtempSync(path.join(os.tmpdir(),'dmu-floor-export-'));
 const timeout=setTimeout(()=>bad(Error('exact full-floor export timed out')),160000);
 try{await new Promise(r=>server.listen(0,'127.0.0.1',r));child=spawn((process.env.DMU_CHROME||'chromium'),['--headless=new','--disable-gpu','--disable-extensions','--no-first-run','--user-data-dir='+profile,'http://127.0.0.1:'+server.address().port+token],{stdio:'ignore'});child.once('error',bad);child.once('exit',n=>bad(Error('exporter closed '+n)));await finished;}
 finally{clearTimeout(timeout);if(child&&child.exitCode===null){const c=new Promise(r=>child.once('close',r));child.kill();await c;}server.closeAllConnections();server.close();fs.rmSync(profile,{recursive:true,force:true,maxRetries:4,retryDelay:100});}
})().catch(e=>{console.error(e);process.exitCode=1;});
