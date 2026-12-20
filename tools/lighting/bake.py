"""Bake object-space visibility on mesh vertices only. No changes to the image files.
Run from the app root with numpy, scipy and embreex. Writes individual lighting files.
"""
from pathlib import Path
import numpy as np
import json
from scipy.spatial import cKDTree
from scipy.sparse import csr_matrix
from embreex.rtcore_scene import EmbreeScene
from embreex.mesh_construction import TriangleMesh
from meshio_local import readmesh
out=Path('public/assets')
def unit(x):return x/np.maximum(np.linalg.norm(x,axis=1,keepdims=True),1e-8)
def smooth(v,t,values,amount=.49):
 i=t.ravel();j=np.roll(t,1,1).ravel()
 W=csr_matrix((np.ones(len(i)),(i,j)),shape=(len(v),len(v)))
 W=W+W.T
 norm=(W@np.ones(len(v)))[:,None]
 for _ in range(2):values=(1-amount)*values+amount*(W@values)/np.maximum(norm,1)
 return values
def encode(x):
 return (np.clip(x,0,1)*255+.5).astype('u1')
def bodies(name):
 scene,buf,D=readmesh(name)
 surface=EmbreeScene()
 objs=[]
 for key in ['Skin','Hair','Fabric']:
  obj=D[key]
  objs.append(TriangleMesh(surface,obj['POSITION'].astype('f'),obj['t'].astype('i')))
 rng=np.random.default_rng(7112)
 with (out/(name+'-light.bin')).open('wb') as f:
  for key in ['Skin','Fabric']:
   ob=D[key];v=ob['POSITION'];n=unit(ob['NORMAL'])
   # Estimate broad soft light occlusion, narrow cavity and transmitted-light attenuation.
   m=len(v);avg=np.zeros((m,4))
   samples=54 if 'lite' not in name else 44
   ori=v+n*.00021
   # Select outgoing rays distributed over a sphere. Set a nonzero offset to limit self-contact.
   for j in range(samples):
    y=1-2*(j+.5)/samples
    r=(1-y*y)**.5
    alpha=j*2.39996323+rng.uniform(-.18,.18,m)
    rot=np.stack((np.sin(alpha)*r,np.full(m,y),np.cos(alpha)*r),axis=1).astype('f')
    d=unit(n+rot)
    dist=np.minimum(surface.run(ori,d,query="DISTANCE"),1.0)
    avg[:,0]+=np.exp(-dist/.116)
    avg[:,1]+=np.exp(-dist/.009)
    bulb=unit(np.array([[-.61,.87,.89]],dtype='f')+rot*.51)
    result=surface.run(ori,bulb,query='DISTANCE')
    avg[:,2]+=(result<.64)*np.clip(np.sum(bulb*n,1)*3,0,1)
   avg/=samples
   avg[:,3]=np.minimum(surface.run(v-n*.00025,-n,query="DISTANCE"),.025)/.025
   avg=smooth(v,ob['t'],avg)
   f.write(encode(avg).tobytes())
   print(name,key,m,np.round(np.mean(avg,axis=0),3),flush=True)
def anatomy():
 data=json.load(open('core/parts.json'))
 file=(out/'atlas.bin').read_bytes()
 def read(p):
  v=np.frombuffer(file,'<u2',count=p['vertices']*3,offset=p['start']).reshape(-1,3)
  t=np.frombuffer(file,'<u2',count=p['faces']*3,offset=p['start']+p['vertices']*6).reshape(-1,3)
  return (np.array(p['lo'])+v/65535*np.array(p['size'])).astype('f'),t.astype('i')
 # Distance to catalogued coronary surface, used ONLY for epicardial material variation.
 vessel=cKDTree(np.vstack([read(p)[0] for p in data if p['move']=='heart' and ('artery' in p['name'].lower() or 'vein' in p['name'].lower())]))
 # Keep local interreflections in each organ even when the adjacent systems are hidden.
 # Large batches sit in separate cells to prevent unrelated surfaces casting shadows.
 f=(out/'relief.bin').open('wb')
 for base in range(0,len(data),120):
  group=data[base:base+120];V=[];T=[];sizes=[];pre=0
  for j,p in enumerate(group):
   v,t=read(p)
   V.append(v+np.array([[j%5,(j//5)%5,(j//25)]],dtype='f')*1.6)
   T.append(t+pre);sizes.append(len(v));pre+=len(v)
  v=np.vstack(V);t=np.vstack(T)
  sc=EmbreeScene();ob=TriangleMesh(sc,v,t)
  norm=np.zeros_like(v)
  faces=np.cross(v[t[:,1]]-v[t[:,0]],v[t[:,2]]-v[t[:,0]])
  for idx in t.T:np.add.at(norm,idx,faces)
  norm=unit(norm)
  ori=v+norm*.000045
  av=np.zeros((len(v),4));samples=33
  for i in range(samples):
   y=1-2*(i+.5)/samples;u=i*2.39996323;r=(1-y*y)**.5
   direction=unit(norm+np.array([np.sin(u)*r,y,np.cos(u)*r],dtype='f'))
   dist=np.minimum(sc.run(ori,direction,query="DISTANCE"),1.0)
   av[:,0]+=np.exp(-dist/.018)
   av[:,1]+=np.exp(-dist/.0018)
  av/=samples
  av[:,2]=np.minimum(sc.run(v-norm*.00002,-norm,query="DISTANCE"),.008)/.008
  av=smooth(v,t,av,.38)
  offset=0
  for p,count in zip(group,sizes):
   if p['id']=='FMA7274':
    dist=vessel.query(read(p)[0])[0]
    av[offset:offset+count,3]=np.exp(-np.maximum(dist-.0004,0)/.003)
   offset+=count
  f.write(encode(av).tobytes())
  print(base,len(v),np.mean(av,axis=0).round(3),flush=True)
 f.close()
if __name__=='__main__':
 anatomy()
 for name in ['male-lite','female-lite','male','female']:bodies(name)
