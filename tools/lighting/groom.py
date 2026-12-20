from meshio_local import *
from embreex.rtcore_scene import EmbreeScene
from embreex.mesh_construction import TriangleMesh
def surf(m):
 sc=EmbreeScene()
 o=TriangleMesh(sc,m['POSITION'],m['t'].astype('i'))
 def shoot(x,y):
  origins=np.stack((x,y,np.full_like(y,.34)),axis=-1).astype('f').reshape(-1,3)
  rays=np.broadcast_to(np.array([0,0,-1],dtype='f'),origins.shape).copy()
  d=sc.run(origins,rays,query='DISTANCE')
  return (.34-d).reshape(y.shape)
 return shoot
# Follow the existing scalp surface with directional guide curves. The extra
# geometry consists of tapered fine fibres with smooth colour variation.
def build(name):
 male=name.startswith('male')
 H=1.81 if male else 1.68
 m,buf,D=readmesh(name)
 hair=surf(D['Hair']);skin=surf(D['Skin'])
 rng=np.random.default_rng(271828)
 x,y=np.meshgrid(np.linspace(-.040,.040,501)*H,np.linspace(.933,1.003,304)*H)
 hz=hair(x,y);sz=skin(x,y)
 border=np.argmax((hz>sz)&(hz>.065),axis=0)
 by=y[border,np.arange(len(border))]/H
 def fringe(x):return np.interp(x,np.linspace(-.040,.040,501),by)
 K=2300 if 'lite' in name else 5800
 root=rng.uniform(-.038,.038,(K,1))
 group=np.round(root*1400)
 stray=(rng.random((K,1))<.082)
 spread=.0018+.00034*np.cos(724*root)+.00061*np.sin(375*root)
 y=fringe(root)+rng.normal(-.00042,.00108,(K,1))-rng.exponential(.00082,(K,1))-.00054*np.sin(group*1.3)-stray*.0019
 t=np.linspace(0,1,9)[None,:]
 lift=rng.uniform(.00021,.00116,(K,1))+stray*rng.uniform(.0008,.0022,(K,1))
 length=rng.uniform(.005,.013,(K,1))*(1+stray*.73)
 drag=rng.normal(0,.27,(K,1))+.23*np.sin(430*root)
 drift=(.73 if male else .01)+.29*np.sin(root*156)+drag
 cx=root+t*length*drift*(1-np.abs(root)*15)+np.sin(t*3.14)*(.0011*drag+rng.normal(0,.00068,(K,1)))
 cy=y+t*length*(.85+.36*t)+np.sin(t*3.14)*drag*.0016
 z=np.maximum(skin(cx*H,cy*H),hair(cx*H,cy*H))
 cz=z+H*(np.sin(t*3.14)*lift+.00009-.00022*t**5)
 w=np.sin(np.pi*(t+.19)/1.19)**.41*rng.uniform(.000025,.000088,(K,1))*H
 # Pack interleaved centreline positions, tapered half width and reflectance.
 valid=(cz.min(axis=1)>.064)&(abs(np.diff(cz,axis=1)).max(axis=1)<.007)
 shade=rng.uniform(.4,1.0,(K,1))*(1+np.sin(np.pi*t)*.19)
 data=np.stack((cx*H,cy*H,cz,w,shade),axis=2)[valid]
 path='public/assets/'+name+'-fibres.bin'
 data.astype('<f4').tofile(path)
 print(path,data.shape)
for name in ['male','female','male-lite','female-lite']:build(name)
