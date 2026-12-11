// Usage: node build-v36-h1.mjs --directory V35/src/campus-exterior --nav V35/build-world-walk.mjs
//   --base-dir ORIGINAL_PUBLIC_SITE --exterior TREES_FIXED.bin --native NATIVE.glb
//   [--out-dir output-dir] [--nav-only] [--report /tmp/proof.json]
import fs from 'node:fs';import path from 'node:path';import {pathToFileURL} from 'node:url';import {gzipSync,gunzipSync} from 'node:zlib';import {createHash} from 'node:crypto';
import {hall1Registration,hall1FloorData,fixedHall1Windows} from './hall1-entrance.mjs';
const args=process.argv.slice(2),arg=k=>{const i=args.indexOf('--'+k);return i<0?null:args[i+1]},here=path.dirname(new URL(import.meta.url).pathname);
const src=arg('directory')||here,d=arg('base-dir'),nd=arg('nav'),o=arg('out-dir'),report=arg('report');
const importFile=async filename=>import(pathToFileURL(path.resolve(filename)).href);
const {build,parseGlb,encodeGlb,validate}=await importFile(path.join(src,'unify-campus.mjs'));
const {buildWorldWalk,loadNative,readJson}=await importFile(nd);
const c=hall1Registration(readJson(path.join(src,'v35-world-registration.json'))),full=readJson(path.join(d,'dist/floors/floors.bin')),f=hall1FloorData(full);
const base=readJson(path.join(d,'dist/campus/walk.bin')),ext=(await loadNative(path.join(d,'src/campus-exterior/ui')))(base);
const nav=buildWorldWalk(base,f,c,ext);
console.log('registrations',JSON.stringify(nav.report.held),'new',nav.report.operable.filter(x=>x.startsWith('hq1')));
if(nav.report.held.length||nav.report.operable.length!==11)throw Error('Missing door: '+JSON.stringify(nav.report.held));
const checked={nav:nav.report,figures:{oldOperatingDoorRemoved:!nav.data.doors.some(d=>d.id==='hq1-south_registered_half'),newPortalsAndStandingPositions:nav.data.worldNav.portals.filter(d=>d.id.startsWith('hq1-'))}};
async function publish(){
const {glb,report:r}=await build({dist:path.join(d,'dist'),exterior:arg('exterior'),native:arg('native'),palette:path.join(d,'src/campus-exterior/texture-colors.json'),config:c});
const s=parseGlb(glb),guide=fixedHall1Windows(s);validate(s.j);const merged=encodeGlb(s.j,[[0,s.b],...guide.parts]);
checked.figures.gltf={nodes:s.j.nodes.length,doorPivots:s.j.nodes.filter(n=>n.extras?.dmuRole==='doorPivot').length,windows:s.j.nodes.filter(n=>n.name==='H1_1F_FIXED_FRONTAGE').length};checked.figures.sourceChanges={ext:r.parts.exterior,lib:r.parts['lib-1f'],hq:r.parts['1h-1f']};
const {verify}=await import('./verify-v36-h1.mjs');checked.qa=await verify(merged,nav.data,ext);
const ship=(name,buf)=>{const bytes=gzipSync(buf,{level:name==='walk.bin'?9:6}),sha=createHash('sha256').update(bytes).digest('hex');if(o){const dest=path.join(o,name),present=fs.existsSync(dest);if(present){const have=createHash('sha256').update(fs.readFileSync(dest)).digest('hex');if(have!==sha){const pin=arg('replace-'+name);if(have!==pin)throw Error('Will not replace unpinned export '+name+' '+have);const fd=fs.openSync(dest,'r+');try{fs.writeSync(fd,bytes,0,bytes.length,0);fs.ftruncateSync(fd,bytes.length);fs.fsyncSync(fd);}finally{fs.closeSync(fd);}}}else fs.writeFileSync(dest,bytes,{flag:'wx'});}console.log(name,bytes.length,sha);return {bytes:bytes.length,sha256:sha};};
checked.artifacts={campus:ship('campus.bin',merged),walk:ship('walk.bin',JSON.stringify(nav.data))};
}
if(!args.includes('--nav-only'))await publish();if(report)fs.writeFileSync(report,JSON.stringify(checked,null,2));if(args.includes('--nav-only')&&arg('dev-walk'))fs.writeFileSync(arg('dev-walk'),gzipSync(JSON.stringify(nav.data)));
