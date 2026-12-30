"""Run Blender -b --factory-startup -P rig-cast.py after extract-cast.py.
Build volume-preserving armatures and bake garage, Flux and Ember frames.
Axes in fitting tables are game X, up, back. Coordinates are height fractions.
"""
from pathlib import Path
import bpy
import numpy as np
from mathutils import Vector, Matrix
from math import sin,cos,acos

root=Path(__file__).parent
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
names=['Sol','Ruby','Frost','Iris','Scout','Orion']
# Shoulder, elbow, wrist, hip, knee, ankle, neck and rigid head threshold.
fits=[
 # Sol's chin extends below .777. Keep the entire jaw on the head bone.
 [( .095,.698,0),(.232,.675,0),(.36,.664,.017),(.064,.445,0),(.091,.246,0),(.098,.055,.015),(.762,.735)],
 [(.094,.76,-.015),(.235,.736,-.02),(.366,.722,-.016),(.056,.515,0),(.058,.282,0),(.055,.052,.016),(.824,.837)],
 [(.092,.78,.012),(.223,.774,.012),(.343,.772,.017),(.057,.52,0),(.05,.296,-.012),(.05,.055,0),(.837,.85)],
 [(.09,.774,.01),(.106,.625,.076),(.097,.492,.094),(.05,.517,0),(.045,.266,-.087),(.035,.053,-.119),(.824,.841)],
 [(.101,.765,.014),(.186,.645,.01),(.254,.558,-.083),(.053,.50,-.013),(.065,.27,-.014),(.075,.046,.005),(.82,.847)],
 [(.095,.79,.05),(.245,.79,.05),(.393,.79,.05),(.046,.537,.026),(.047,.287,.016),(.04,.05,.015),(.816,.838)]]

def unit(v):
    return v/np.linalg.norm(v)

def solve(a,b,c,start,goal,pole):
    """Two-bone IK with a pole vector and joint flexion limits."""
    l,m=np.linalg.norm(b-a),np.linalg.norm(c-b)
    axis=unit(goal-start)
    reach=np.clip(np.linalg.norm(goal-start),abs(l-m)+.018,l+m-.002)
    along=(l*l-m*m+reach*reach)/(2*reach)
    bend=unit(pole-axis*np.dot(axis,pole))
    joint=start+axis*along+bend*np.sqrt(max(0,l*l-along*along))
    end=start+axis*reach
    assert abs(np.linalg.norm(joint-start)-l)<1e-5 and abs(np.linalg.norm(end-joint)-m)<1e-5
    return joint,end

def transform(a,b,c,d):
    rot=Vector(b-a).rotation_difference(Vector(d-c)).to_matrix().to_4x4()
    return Matrix.Translation(Vector(c))@rot@Matrix.Translation(-Vector(a))

def bake(i):
    src=np.load(root/f'raw{i}.npz')
    p=src['p'].copy()
    p[:,2]-=p[:,2].min()
    p/=p[:,2].max()
    if i<3:p=p[:,[1,0,2]]*[-1,-1,1]
    p=p[:,[0,2,1]]
    x,y,z=p.T
    faces=src['tri']
    height=[2.35,1.97,1.99,1.92,1.95,1.94][i]
    neck,cut= fits[i][-1]
    base=np.array([0,*fits[i][3][1:]])
    pivot=np.array([0,neck,fits[i][0][2]])
    bones={'pelvis':(base,base+[0,.065,0],None),'spine':(base,pivot,'pelvis'),'head':(pivot,pivot+[0,.1,0],'spine')}
    for sign,side in [(-1,'R'),(1,'L')]:
        a,b,c,d,e,f=np.array(fits[i][:6])*[sign,1,1]
        if i==3 and sign<0:
            a,b,c=np.array([[-.094,.76,-.064],[-.101,.606,-.1],[-.07,.512,-.181]])
            e,f=np.array([[-.037,.258,.055],[-.047,.076,.19]])
        for label,first,last,parent in [
            ('upper',a,b,'spine'),('fore',b,c,'upper'+side),('hand',c,c+unit(c-b)*.084,'fore'+side),
            ('thigh',d,e,'pelvis'),('shin',e,f,'thigh'+side),('foot',f,f+[0,-.039,-.086],'shin'+side)]:
            bones[label+side]=(first,last,parent)
    keys=list(bones)
    # Seed segment ownership and diffuse only across actual triangle edges.
    distances=[]
    for key,(a,b,_) in bones.items():
        ab=b-a
        t=np.clip((p-a)@ab/(ab@ab),0,1)
        dist=np.linalg.norm(p-a-np.outer(t,ab),axis=1)
        if key=='spine':dist-=.018
        if key=='pelvis':dist-=.009
        if key.startswith(('upper','fore','hand')):
            dist[np.abs(x)<.067]+=.12
            if i==2:dist[z>.069]+=.3
        distances.append(dist)
    owner=np.argmin(distances,axis=0)
    if i>=4:
        for group in np.unique(src['skin']):
            side='L' if group.endswith(('_l','.l')) else 'R'
            for label,aliases in [('upper',('upperarm','arm_stretch')),('fore',('lowerarm','forearm')),('hand',('hand','thumb','index','middle','ring','pinky','little','wrist')),('thigh',('thigh',)),('shin',('calf','leg_stretch')),('foot',('foot','toes','ball'))]:
                if group.lower().startswith(aliases):
                    owner[src['skin']==group]=keys.index(label+side)
                    break
    if i==3:
        # Iris walks with the right arm across the waist. Spread labels
        # along the surface from unambiguous limb and torso landmarks.
        import heapq
        graph=[[] for _ in p]
        for a,b,c in faces:
            for j,k in [(a,b),(b,c),(c,a)]:
                length=np.linalg.norm(p[j]-p[k])
                graph[j].append((k,length))
                graph[k].append((j,length))
        best=np.full(len(p),np.inf)
        heap=[]
        def seed(mask,label):
            for j in np.where(mask)[0]:
                best[j]=0
                owner[j]=keys.index(label)
                heapq.heappush(heap,(0,j))
        seed((y>.54)&(y<.8)&(abs(x)<.055)&(z>-.125)&(z<.04),'spine')
        seed((y>.46)&(y<.545)&(abs(x)<.088)&(z>-.1)&(z<.063),'pelvis')
        seed((y>.65)&(y<.746)&(x<-.091),'upperR')
        seed((y>.524)&(y<.62)&(x<-.078)&(z<-.109),'foreR')
        seed((y>.39)&(y<.51)&(z<-.181),'handR')
        seed((y>.647)&(y<.73)&(x>.043)&(z>.062),'upperL')
        seed((y>.501)&(y<.612)&(x>.062)&(z>.08),'foreL')
        seed((y<.47)&(x>.08)&(z>.074),'handL')
        for side,sgn in [('R',-1),('L',1)]:
            seed((y>.31)&(y<.42)&(x*sgn>.015)&(z<.062),'thigh'+side)
        while heap:
            cost,j=heapq.heappop(heap)
            if cost>best[j]:continue
            for k,length in graph[j]:
                if y[k]<.3 or y[k]>.81:continue
                if cost+length<best[k]:
                    best[k]=cost+length
                    owner[k]=owner[j]
                    heapq.heappush(heap,(best[k],k))
        owner[(y>.767)&(z>.059)]=2
    owner[src['labels']=='Backpack']=1
    owner[y>cut]=2
    weights=np.eye(len(keys))[owner]
    u,v=np.concatenate([faces[:,[0,1]],faces[:,[1,2]],faces[:,[2,0]]]).T
    u,v=np.r_[u,v],np.r_[v,u]
    counts=np.maximum(1,np.bincount(u,minlength=len(p)))
    for _ in range([12,12,12,5,7,7][i]):
        for j in range(len(keys)):
            weights[:,j]=.35*weights[:,j]+.65*np.bincount(u,weights=weights[v,j],minlength=len(p))/counts
    weights[y>=cut]=np.eye(len(keys))[2]
    weights[weights<.008]=0
    empty=weights.sum(axis=1)==0
    weights[empty]=np.eye(len(keys))[owner[empty]]
    weights/=weights.sum(axis=1,keepdims=True)
    data=bpy.data.armatures.new(names[i])
    rig=bpy.data.objects.new(names[i],data)
    bpy.context.collection.objects.link(rig)
    bpy.context.view_layer.objects.active=rig
    bpy.ops.object.mode_set(mode='EDIT')
    for name,(a,b,parent) in bones.items():
        bone=data.edit_bones.new(name)
        bone.head=a*height
        bone.tail=b*height
        if parent:bone.parent=data.edit_bones[parent]
    bpy.ops.object.mode_set(mode='OBJECT')
    mesh=bpy.data.meshes.new(names[i])
    mesh.from_pydata((p*height).tolist(),[],faces.tolist())
    obj=bpy.data.objects.new(names[i]+' body',mesh)
    bpy.context.collection.objects.link(obj)
    obj.parent=rig
    for j,key in enumerate(keys):
        vg=obj.vertex_groups.new(name=key)
        w=np.round(weights[:,j]*255).astype(int)
        for value in np.unique(w[w>0]):
            vg.add(np.flatnonzero(w==value).tolist(),float(value)/255,'REPLACE')
    mod=obj.modifiers.new('Preserve volume','ARMATURE')
    mod.object=rig
    mod.use_deform_preserve_volume=True
    poses=[]
    for frame in range(3):
        bpy.context.scene.frame_set(frame+1)
        ride=frame!=0
        seat=np.array([0,.108 if i==0 else .137,[-.04,-.04,-.09,-.05,-.052,-.062][i] if frame==1 else -.105]) if ride else base*height
        tilt=(1.58 if frame==2 else [1.02,1.04,1.03,.99,1.00,.985][i]) if ride else 0
        if i==0 and frame==2:
            seat=np.array([0,.14,-.62])
            tilt=1.4
        rootmove=Matrix.Translation(Vector(seat-base*height))
        lean=Matrix.Translation(Vector(seat))@Matrix.Rotation(-tilt,4,'X')@Matrix.Translation(-Vector(base*height))
        neckpose=np.array(lean@Vector(pivot*height))
        transforms={'pelvis':rootmove,'spine':lean,'head':Matrix.Translation(Vector(neckpose-pivot*height))}
        for sign,side in [(-1,'R'),(1,'L')]:
            for arm in (True,False):
                labels=['upper','fore','hand'] if arm else ['thigh','shin','foot']
                first,second,last=[label+side for label in labels]
                a,b,c,d=[np.array(t)*height for t in (*bones[first][:2],*bones[last][:2])]
                if not ride and (not arm or i==3):
                    transforms.update({k:Matrix.Identity(4) for k in [first,second,last]})
                    continue
                start=np.array((lean if arm else rootmove)@Vector(a))
                if ride:
                    goal=np.array([sign*.38,.207,-.937 if i==3 else -.909] if arm else [sign*.422,-.435,.155 if frame==1 else .126])
                    if arm and frame==2:goal=np.array([sign*.43,-.20,-.87])
                    # Sol's wrists sit above the imported Cube.003 side grips.
                    if i==0 and arm and frame==2:goal=np.array([sign*.63,-.23,-1.28])
                    pole=np.array([sign*.83,-1.,.54] if arm else [sign*.41,-.18,-1])
                else:
                    goal=np.array([sign*.34,a[1]-.53,-.06])
                    pole=np.array([sign*.4,0,1])
                joint,end=solve(a,b,c,start,goal,pole)
                if i==0 and arm and frame==2:assert np.linalg.norm(end-goal)<.01,'Sol must reach the side grips'
                transforms[first]=transform(a,b,start,joint)
                transforms[second]=transform(b,c,joint,end)
                direction=([0,-.43,-1] if ride else [0,-1,-.15]) if arm else [0,-.25,-1]
                if arm and frame==2:direction=[0,-1,-.2]
                if i==3 and arm:
                    d=np.array([.108,.405,.093] if sign>0 else [-.046,.452,-.226])*height
                    direction=[0,-.12,-1]
                transforms[last]=transform(c,d,end,end+direction)
                if ride:print(names[i],frame,first,'reach error',round(np.linalg.norm(end-goal),3))
        for key in keys:
            bone=rig.pose.bones[key]
            bone.matrix=transforms[key]@bone.bone.matrix_local
            bpy.context.view_layer.update()
            for channel in ['location','rotation_quaternion']:
                bone.keyframe_insert(data_path=channel,frame=frame+1)
        ev=obj.evaluated_get(bpy.context.evaluated_depsgraph_get())
        coords=np.array([v.co[:] for v in ev.data.vertices])
        # Every facial vertex must move as one rigid unit.
        delta=coords[y>=cut]-p[y>=cut]*height
        assert np.max(np.ptp(delta,axis=0))<.0001
        if ride:coords+=np.array([0,1.03,.35])
        poses.append(coords)
    np.savez(root/f'pose{i}',stand=poses[0],flux=poses[1],ember=poses[2])
    rig.rotation_euler.x=np.pi/2
    rig.location.x=(i-2.5)*1.6

for i in [0,1,2,4,5]:bake(i)
bpy.context.scene.frame_start=1
bpy.context.scene.frame_end=3
bpy.context.scene.frame_set(1)
bpy.ops.wm.save_as_mainfile(filepath=str(root/'cast-rigs.blend'),compress=True)
