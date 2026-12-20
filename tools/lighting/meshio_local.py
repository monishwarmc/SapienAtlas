import numpy as np, json,struct,os
def readmesh(name):
 b=open('public/assets/'+name+'.glb','rb').read()
 m=struct.unpack_from('<I',b,12)[0];scene=json.loads(b[20:20+m]);buf=bytearray(b[28+m:])
 def acc(idx):
  data=scene['accessors'][idx]
  start=scene['bufferViews'][data['bufferView']].get('byteOffset',0)+data.get('byteOffset',0)
  return np.frombuffer(buf,dtype={5126:'<f4',5123:'<u2',5125:'<u4',5121:'u1'}[data['componentType']],count=data['count']*{'VEC3':3,'VEC4':4,'VEC2':2,'SCALAR':1}[data['type']],offset=start).reshape((data['count'],-1))
 meshes={}
 for obj in scene['meshes']:
  prim=obj['primitives'][0];m={k:acc(i) for k,i in prim['attributes'].items()};m['t']=acc(prim['indices']).reshape(-1,3);meshes[obj['name']]=m
 return scene,buf,meshes
