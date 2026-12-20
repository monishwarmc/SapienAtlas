import os, ctypes as c, json
os.environ['EGL_PLATFORM']='surfaceless'
egl=c.CDLL('libEGL.so.1');gl=c.CDLL('libGLESv2.so.2')
ptr=c.c_void_p; i=c.c_int; uint=c.c_uint; P=c.POINTER
def f(lib,name,result,*args):
 fn=getattr(lib,name);fn.restype=result;fn.argtypes=args;return fn
D=f(egl,'eglGetDisplay',ptr,ptr)(0)
assert f(egl,'eglInitialize',i,ptr,ptr,ptr)(D,None,None)
assert f(egl,'eglBindAPI',i,uint)(0x30a0)
cfg=ptr();n=i()
attr=(i*5)(0x3033,1,0x3040,64,0x3038)
assert f(egl,'eglChooseConfig',i,ptr,P(i),P(ptr),i,P(i))(D,attr,c.byref(cfg),1,c.byref(n)) and n.value
context=f(egl,'eglCreateContext',ptr,ptr,ptr,ptr,P(i))(D,cfg,None,(i*3)(0x3098,3,0x3038))
assert f(egl,'eglMakeCurrent',i,ptr,ptr,ptr,ptr)(D,None,None,context)
print(f(gl,'glGetString',c.c_char_p,uint)(0x1F02))
def check(what,o,kind):
 ok=i();getattr(gl,'glGet'+what+'iv')(o,kind,c.byref(ok))
 if not ok.value:
  buf=c.create_string_buffer(2048)
  getattr(gl,'glGet'+what+'InfoLog')(o,2048,None,buf)
  print(buf.value.decode());return False
 return True
failed=0
for name,s in json.load(open('shaders.json')).items():
 print(name,end=' ')
 prog=gl.glCreateProgram()
 for k,typ in [('vert',0x8b31),('frag',0x8b30)]:
  o=gl.glCreateShader(typ)
  value=c.c_char_p(s[k].encode());gl.glShaderSource(o,1,c.byref(value),None);gl.glCompileShader(o)
  if not check('Shader',o,0x8B81):failed+=1
  gl.glAttachShader(prog,o)
 gl.glLinkProgram(prog)
 if not check('Program',prog,0x8b82):failed+=1
 else:print('linked')
print('Failures',failed)
exit(int(failed>0))
