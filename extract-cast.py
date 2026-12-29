import bpy,collections
from pathlib import Path
root=Path(__file__).parent
names=['SuperPoweredGoldenWarrior','Woman_01','FuturisticGirl','woman_63_10K','Survival_Character','Scifi+Male+uv']
for i,n in enumerate(names):
 bpy.ops.wm.open_mainfile(filepath=str(root.parent/'BLEND OUTPUT'/(n+'.blend')),use_scripts=False)
 obs=bpy.context.scene.objects

 import numpy as np
 import bmesh
 parts=[]
 skin=[]
 uvs=[]
 surfaces=[]
 for o in obs:
  if o.type!='MESH' or o.name in ['Plane','floor','Eyeleash','Eyebrows','Mouth1','Eye lash','Tongue','Teeth'] or not o.visible_get() or o.hide_render:continue
  if len(o.data.vertices)>25000:
   bm=bmesh.new()
   bm.from_mesh(o.data)
   bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=max(o.data.vertices[0].co.length,1)*.000001)
   bm.to_mesh(o.data)
   bm.free()
   bpy.context.view_layer.objects.active=o
   mod=o.modifiers.new('Game','DECIMATE')
   mod.ratio=min(1,(17000 if i<3 else 2200)/max(1,len(o.data.vertices)))
   bpy.ops.object.modifier_apply(modifier=mod.name)
  mesh=o.data
  mesh.calc_loop_triangles()
  pts=np.array([o.matrix_world@v.co for v in mesh.vertices])
  tri=np.array([t.vertices[:] for t in mesh.loop_triangles],dtype=int)
  if not len(tri):continue
  colors=np.zeros_like(pts)
  if i>=4:
   groups=[g.name for g in o.vertex_groups]
   skin.extend([groups[max(v.groups,key=lambda g:g.weight).group] if v.groups else '' for v in mesh.vertices])
  for t in mesh.loop_triangles:
   name=o.material_slots[t.material_index].name
   surfaces.append(name)
   layer=mesh.uv_layers[1] if name=='Blue and gold marble' and len(mesh.uv_layers)>1 else mesh.uv_layers.active
   uvs.extend([layer.data[k].uv[:] if layer else (0,0) for k in t.loops])
  parts.append((pts,tri,colors,o.name))
  print(i,o.name,len(pts),len(tri),flush=True)
 offset=0
 faces=[]
 for p,f,c,name in parts:
  faces.append(f+offset)
  offset+=len(p)
 np.savez(root/f'raw{i}',skin=skin,uv=uvs,surfaces=surfaces,p=np.concatenate([t[0] for t in parts]),tri=np.concatenate(faces),color=np.concatenate([t[2] for t in parts]),labels=np.concatenate([np.repeat(t[3],len(t[0])) for t in parts]))
