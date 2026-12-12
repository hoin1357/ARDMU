import {MeshoptEncoder as E} from 'meshoptimizer';
await E.ready;
const align=n=>(n+3)&~3;
export function optimizedGLB(array,minStep=.008){
 const src=Buffer.from(array), n=src.readUInt32LE(12), j=JSON.parse(src.subarray(20,20+n)), original=src.subarray(28+n);
 const groups=new Map(), transforms=new Map();
 for(const m of j.meshes)for(const p of m.primitives){
  for(const k of ['POSITION','NORMAL'])groups.set(p.attributes[k],k);
  groups.set(p.indices,'INDEX');
 }
 let alloc=0,extent=0;
 const parts=[];
 for(const [id,k] of groups){
  const a=j.accessors[id],v=j.bufferViews[a.bufferView],off=(v.byteOffset||0)+(a.byteOffset||0);
  const count=a.count;
  let width,bytes,mode;
  if(k==='POSITION'){
   width=8;bytes=Buffer.alloc(width*count);mode='ATTRIBUTES';
   const center=a.min.map((x,i)=>(x+a.max[i])*.5), step=Math.max(minStep,...a.min.map((x,i)=>(a.max[i]-x)/65000));
   transforms.set(id,{translation:center,scale:[step,step,step]});
   const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
   for(let i=0;i<count;i++)for(let k=0;k<3;k++){
    const v=Math.round((original.readFloatLE(off+i*12+4*k)-center[k])/step);
    if(Math.abs(v)>32760)throw Error('Coordinate outside quantization '+v);
    bytes.writeInt16LE(v,i*width+2*k);min[k]=Math.min(min[k],v);max[k]=Math.max(max[k],v);
   }
   a.componentType=5122;a.min=min;a.max=max;v.byteStride=width;
  }else if(k==='NORMAL'){
   width=4;bytes=Buffer.alloc(width*count);mode='ATTRIBUTES';
   for(let i=0;i<count;i++)for(let k=0;k<3;k++)bytes.writeInt8(Math.max(-127,Math.min(127,Math.round(original.readFloatLE(off+i*12+4*k)*127))),i*width+k);
   a.componentType=5120;a.normalized=true;delete a.min;delete a.max;v.byteStride=width;
  }else{
   width=a.componentType===5123?2:4;bytes=original.subarray(off,off+count*width);mode='TRIANGLES';
   delete v.byteStride;
  }
  const compressed=mode==='ATTRIBUTES'?E.encodeVertexBuffer(bytes,count,width):E.encodeIndexBuffer(bytes,count,width);
  v.buffer=1;v.byteOffset=extent;v.byteLength=count*width;delete a.byteOffset;extent+=align(v.byteLength);
  v.extensions={EXT_meshopt_compression:{buffer:0,byteOffset:alloc,byteLength:compressed.length,byteStride:width,count,mode,filter:'NONE'}};
  parts.push([alloc,Buffer.from(compressed)]);alloc+=align(compressed.length);
 }
 for(const x of j.nodes)if(x.mesh!==undefined)Object.assign(x,transforms.get(j.meshes[x.mesh].primitives[0].attributes.POSITION));
 j.buffers=[{byteLength:alloc},{byteLength:extent,extensions:{EXT_meshopt_compression:{fallback:true}}}];
 j.extensionsUsed=[...new Set([...(j.extensionsUsed||[]),'EXT_meshopt_compression','KHR_mesh_quantization'])];
 j.extensionsRequired=['EXT_meshopt_compression','KHR_mesh_quantization'];
 const data=Buffer.from(JSON.stringify(j));
 const head=align(data.length), binStart=28+head;
 const out=Buffer.alloc(binStart+alloc);out.writeUInt32LE(0x46546c67,0);out.writeUInt32LE(2,4);out.writeUInt32LE(out.length,8);
 out.writeUInt32LE(head,12);out.writeUInt32LE(0x4e4f534a,16);out.fill(32,20,20+head);data.copy(out,20);
 out.writeUInt32LE(alloc,20+head);out.writeUInt32LE(0x004e4942,24+head);
 for(const [off,b] of parts)b.copy(out,binStart+off);
 return out;
}
