"""Run with blender --background --factory-startup --python tests/assets.py."""
import bpy
import pathlib
for model in ["male","female"]:
 p=pathlib.Path("editable",model+".blend").resolve()
 bpy.ops.wm.open_mainfile(filepath=str(p))
 scene=bpy.context.scene
 keys=[ob.name for ob in scene.objects if ob.type=='MESH' and ob.data.shape_keys and ob.data.shape_keys.animation_data]
 packed=[im.name for im in bpy.data.images if im.packed_file]
 assert scene.frame_end>=240 and packed and keys
 print("CHECK",model,"frame range",scene.frame_start,scene.frame_end,"fps",scene.render.fps,"packed images",len(packed),"shape animation",keys,flush=True)
 print("CHECK",model,"objects",[ob.name for ob in scene.objects if ob.type=='MESH'], flush=True)
