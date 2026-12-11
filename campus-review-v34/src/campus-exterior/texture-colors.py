import json,struct,sys,io,math
from PIL import Image
with open(sys.argv[1],'rb') as f:
 f.seek(12); n,_=struct.unpack('<II',f.read(8)); j=json.loads(f.read(n)); f.read(8); off=f.tell()
 def rgb(im):
  d=j['bufferViews'][im['bufferView']];f.seek(off+d['byteOffset']); im=Image.open(io.BytesIO(f.read(d['byteLength'])))
  im.thumbnail((32,32)); a=list(im.convert('RGBA').getdata()); a=[p for p in a if p[3]>188] or a
  from statistics import median
  def linear(n):
   x=n/255; return x/12.92 if x<.04045 else ((x+.055)/1.055)**2.4
  return [round(linear(median([p[i] for p in a])),6) for i in range(3)]
 colors={}
 for i,d in enumerate(j['images']):
  try:colors[i]=rgb(d)
  except (KeyError,ValueError,OSError):pass
 print(json.dumps({i:colors[k['source']] for i,k in enumerate(j['textures']) if 'source' in k and k['source'] in colors},separators=(',',':')))
