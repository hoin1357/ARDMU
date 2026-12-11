from pathlib import Path
import struct, json, sys, re
from PIL import Image
from io import BytesIO
src,out=map(Path,sys.argv[1:3]); data=src.read_bytes(); b,c=struct.unpack_from('<II',data,12)
assert c==0x4e4f534a
g=json.loads(data[20:20+b]); buf=data[28+b:]
assert len(g['buffers'])==1 and g['buffers'][0].get('uri') is None
assert not any(t.get('uri') for t in g.get('images',[]))
views=g['bufferViews']; active=sorted({a['bufferView'] for a in g['accessors']})
def channel(s):
 s=s/255
 return s/12.92 if s<=.04045 else ((s+.055)/1.055)**2.4
for mat in g['materials']:
 q=mat.get('pbrMetallicRoughness',{})
 t=q.get('baseColorTexture')
 if not t: continue
 image=g['images'][g['textures'][t['index']]['source']]
 iv=views[image['bufferView']]; off=iv.get('byteOffset',0)
 with Image.open(BytesIO(buf[off:off+iv['byteLength']])) as f:
  pixel=f.convert('RGB').resize((1,1),Image.Resampling.BOX).getpixel((0,0))
 fact=q.get('baseColorFactor',[1,1,1,1])
 q['baseColorFactor']=[round(fact[i]*channel(pixel[i]),6) for i in range(3)]+[fact[3]]

assert all(v.get('buffer',0)==0 for v in views) and not any('sparse' in a for a in g['accessors'])
keep=bytearray(); changes={}
for i in active:
 old=views[i].copy(); offset,length=old.get('byteOffset',0),old['byteLength']; n=len(keep); pad=(-n)%4; keep.extend(b'\0'*pad)
 old['byteOffset']=len(keep); keep.extend(buf[offset:offset+length]); changes[i]=(len(changes),old)
for a in g['accessors']: a['bufferView']=changes[a['bufferView']][0]
g['bufferViews']=[v for _,v in changes.values()]
g['buffers'][0]['byteLength']=len(keep)
def scrub(o):
 if isinstance(o,dict):
  for k in tuple(o):
   if k.lower().endswith('texture'): del o[k]
   else: scrub(o[k])
 elif isinstance(o,list):
  for v in o: scrub(v)
for m in g.get('materials',[]): scrub(m)
for k in ('images','textures','samplers'): g.pop(k,None)
if 'extensionsUsed' in g: g['extensionsUsed']=[s for s in g['extensionsUsed'] if s!='KHR_texture_transform']
for n in g['nodes']:
 extra=n.get('extras',{})
 keep_extra={k:extra[k] for k in ('survey_level','부위') if k in extra}
 if 'survey_plan' in extra:
  plan=json.loads(extra['survey_plan'])
  keys=('id','label','origin','angle','height','rects','blocks','treads','lifts','spawn','doors','openAir','floorLevels','interiorDoors','stairShift')
  keep_extra['survey_plan']=json.dumps({k:plan[k] for k in keys if k in plan},ensure_ascii=False,separators=(',',':'))
 if keep_extra: n['extras']=keep_extra
 else: n.pop('extras',None)
payload=json.dumps(g,ensure_ascii=False,separators=(',',':')).encode()
assert not re.search(rb'(/workspace/|/tmp/|drive\.google\.com|libfile_|\.mp4|\.jpe?g)',payload,re.I)
payload+=b' '*((-len(payload))%4);keep.extend(b'\0'*((-len(keep))%4))
h=struct.pack('<4sII',b'glTF',2,28+len(payload)+len(keep))+struct.pack('<II',len(payload),0x4e4f534a)
out.write_bytes(h+payload+struct.pack('<II',len(keep),0x004e4942)+keep)
print(out,len(keep),len(data),out.stat().st_size)
