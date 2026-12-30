"""Run Blender in background with -P build-riders.py. Units match the cycle."""
import bpy, bmesh, json, base64, struct, sys
from math import pi, sin, cos
from mathutils import Vector, Matrix
from pathlib import Path

root = Path(__file__).parent
bpy.ops.wm.read_factory_settings(use_empty=True)
names = ['Apex', 'Nova', 'Titan', 'Lyra']
pivots = {'stand': (0,0,0), 'leg': (0,0,0), 'pilot': (0,1.03,.35), 'helmet': (0,1.793,-.44)}
models = []
ember = 'ember' in sys.argv

def ember_point(label,p):
    p=Vector(p)
    hip=Vector((0,1.115,.35))
    lean=Matrix.Translation(hip)@Matrix.Rotation(-.65,4,'X')@Matrix.Translation(-hip)
    if joint=='helmet':
        neck=Vector((0,1.7,-.406))
        return p+(lean@neck-neck)
    if joint!='pilot':return p
    side=1 if p.x>=0 else -1
    a=Vector((side*.267,1.532,-.202));b=Vector((side*.449,1.183,-.065));c=Vector((side*.38,1.245,-.565))
    start=lean@a;goal=Vector((side*.43,.83,-.52))
    axis=(goal-start).normalized();l=(b-a).length;m=(c-b).length;d=(goal-start).length
    along=(l*l-m*m+d*d)/(2*d)
    pole=Vector((side*.6,.1,.9));pole=(pole-axis*pole.dot(axis)).normalized()
    elbow=start+axis*along+pole*max(0,l*l-along*along)**.5
    def move(p,a,b,c,d):return (b-a).rotation_difference(d-c)@(p-a)+c
    if label in ('Sleeve','Pauldron','Shoulder shield','Rank'):return move(p,a,b,start,elbow)
    if label=='Gauntlet':return move(p,b,c,elbow,goal)
    if label=='Glove':return p-c+goal
    if label=='Arm light':
        t=max(0,min(1,(p.z+.1)/-.4))
        return move(p,a,b,start,elbow).lerp(move(p,b,c,elbow,goal),t)
    return lean@p

def surface(label, finish, rings):
    if ember:rings=[[ember_point(label,p) for p in ring] for ring in rings]
    verts = [tuple(Vector(p)-Vector(pivots[joint])) for ring in rings for p in ring]
    n = len(rings[0])
    faces = []
    for i in range(len(rings)-1):
        for j in range(n):
            a,b = i*n+j,i*n+(j+1)%n
            faces.append((a,b,b+n,a+n))
    faces += [tuple(range(n)),tuple(range(len(verts)-n,len(verts)))]
    mesh = bpy.data.meshes.new(label)
    mesh.from_pydata([(x,-z+(3 if joint=='stand' else 0),y) for x,y,z in verts],[],faces)
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    bm.to_mesh(mesh)
    bm.free()
    for poly in mesh.polygons:
        poly.use_smooth=True
    obj=bpy.data.objects.new(label,mesh)
    collection.objects.link(obj)
    obj.parent=parents[joint]
    mesh.materials.append(materials[finish])
    positions,indices=groups.setdefault(joint+':'+finish,([],[]))
    offset=len(positions)//3
    mesh.calc_loop_triangles()
    indices.extend(offset+i for t in mesh.loop_triangles for i in t.vertices)
    positions.extend(round(c*10000) for p in verts for c in p)

def tube(label,finish,stations,n=10):
    rings=[]
    for i,(x,y,z,r) in enumerate(stations):
        axis=(Vector(stations[min(i+1,len(stations)-1)][:3])-Vector(stations[max(i-1,0)][:3])).normalized()
        u=axis.cross(Vector((1,0,0)) if abs(axis.x)<.9 else Vector((0,1,0))).normalized()
        v=axis.cross(u)
        rings.append([Vector((x,y,z))+r*(u*cos(a*2*pi/n)+v*sin(a*2*pi/n)) for a in range(n)])
    surface(label,finish,rings)

def shell(label,finish,x,y,z,w,h,d,tilt=0,n=14):
    rings=[]
    for i in range(9):
        a=pi*(i+.02)/8.04
        ring=[]
        for k in range(n):
            b=k*2*pi/n
            dy,dz=h*cos(a),d*sin(a)*sin(b)
            ring.append((x+w*sin(a)*cos(b),y+dy*cos(tilt)-dz*sin(tilt),z+dz*cos(tilt)+dy*sin(tilt)))
        rings.append(ring)
    surface(label,finish,rings)

def encode(fmt,values):
    return base64.b64encode(struct.pack('<'+str(len(values))+fmt,*values)).decode()

for index,name in enumerate(names):
    collection=bpy.data.collections.new(name)
    bpy.context.scene.collection.children.link(collection)
    groups,materials,parents={},{},{}
    for joint,(x,y,z) in pivots.items():
        obj=bpy.data.objects.new(name+' '+joint,None)
        obj.location=(x+(index-1)*1.7,-z,y)
        obj.empty_display_size=.07
        collection.objects.link(obj)
        parents[joint]=obj
    armor=[0x28405b,0xe0e6eb,0xba4920,0x8c49ce][index]
    for key,color in dict(suit=0x121b2a,plate=armor,visor=0x041429,neon=0x44ffff).items():
        m=bpy.data.materials.new(name+' '+key)
        m.diffuse_color=[((color>>k&255)/255)**2.2 for k in (16,8,0)]+[1]
        m.metallic=.65
        m.roughness=.25
        materials[key]=m
    bulk=[1,.89,1.14,.94][index]
    joint='pilot'
    shell('Hip','suit',0,1.115,.35,.245,.17,.27)
    shell('Suit','suit',0,1.35,.012,.265*bulk,.21,.54,.58)
    shell('Chest','plate',0,1.49,-.165,.309*bulk,.2,.314,.53)
    tube('Collar','suit',[(0,1.5,-.18,.152),(0,1.7,-.406,.13)])
    for i in range(4):
        shell('Spine guard','plate',0,1.285+i*.094,.37-i*.123,.18*bulk,.052,.113,.55)
    tube('Spine','neon',[(0,1.324,.411,.014),(0,1.61,.057,.014),(0,1.715,-.185,.014)])
    for s in [-1,1]:
        joint='leg'
        tube('Thigh','suit',[(s*.16,1.12,.38,.122),(s*.321,.973,.151,.144),(s*.395,.808,-.131,.105)])
        tube('Shin','suit',[(s*.395,.8,-.131,.108),(s*.422,.69,.18,.108),(s*.388,.61,.554,.077)])
        shell('Boot','suit',s*.389,.54,.51,.107,.102,.203)
        shell('Knee','plate',s*.417,.805,-.137,.116,.147,.137)
        shell('Shin plate','plate',s*.484,.683,.174,.056,.079,.207,.24)
        tube('Side piping','neon',[(s*.3,1.127,.365,.012),(s*.45,.974,.139,.013),(s*.527,.816,-.11,.011)])
        joint='pilot'
        tube('Sleeve','suit',[(s*.267,1.532,-.202,.114),(s*.393,1.373,-.092,.103),(s*.449,1.183,-.065,.092)])
        tube('Gauntlet','plate',[(s*.449,1.183,-.066,.09),(s*.433,1.189,-.3,.101),(s*.38,1.245,-.565,.069)])
        shell('Pauldron','plate',s*.302,1.521,-.18,.145*bulk,.144*bulk,.18,.45)
        shell('Glove','suit',s*.379,1.239,-.633,.089,.081,.112)
        tube('Arm light','neon',[(s*(.302+.145*bulk),1.55,-.188,.014),(s*.492,1.36,-.1,.012),(s*.54,1.184,-.071,.012),(s*.535,1.194,-.3,.013),(s*.451,1.237,-.557,.011)])
        if index==2:
            shell('Shoulder shield','plate',s*.355,1.593,-.158,.16,.132,.223,.42)
            for k in range(3):
                shell('Rank','neon',s*.509,1.59,-.205+k*.05,.012,.046,.01,.4,8)
    joint='helmet'
    shell('Helmet','plate',0,1.8,-.44,.218,.239,.253,0,24)
    shell('Visor','visor',0,1.783,-.521,.225,.155,.221,0,24)
    shell('Jaw','suit',0,1.663,-.517,.187,.087,.17)
    for s in [-1,1]:
        shell('Comms','suit',s*.211,1.775,-.413,.036,.087,.081)
        shell('Beacon','neon',s*.245,1.775,-.413,.009,.044,.042)
        if index==1:
            tube('Swept fin','plate',[(s*.175,1.877,-.497,.059),(s*.19,1.977,-.332,.055),(s*.21,2.048,-.184,.005)])
        if index==2:
            shell('Brow','suit',s*.102,1.913,-.592,.132,.057,.148,-.25)
    for h in ([.048,-.029] if index==2 else [.045]):
        tube('Visor light','neon',[(.226*sin(a),1.78+h-(.09 if index==1 else .035)*cos(a)**4,-.52-.224*cos(a),.012) for a in [(k-12)*pi/24 for k in range(25)]],8)
    tube('Crown','neon',[(0,1.775,-.187,.011),(0,1.924,-.216,.012),(0,2.022,-.33,.012),(0,2.041,-.46,.012)])
    if index==3:
        for s in (-1,1):
            tube('Halo crest','plate',[(s*.12,1.96,-.56,.042),(s*.14,2.017,-.404,.055),(s*.14,1.91,-.149,.013)])
            tube('Halo light','neon',[(s*.165,1.96,-.56,.009),(s*.195,2.017,-.404,.012),(s*.152,1.91,-.15,.009)])
    # Upright selection pose uses the racing helmet in the game.
    joint='stand'
    waist=[.189,.159,.216,.17][index]
    tube('Core','suit',[(0,.91,0,.155),(0,1.04,0,waist),(0,1.34,0,.193*bulk),(0,1.51,0,.105)],16)
    shell('Pelvis','suit',0,.94,0,.222,.167,.144)
    shell('Armor','plate',0,1.345,0,.267*bulk,.164,.16)
    for k in range(3):
        shell('Abdominal plate','plate',0,1.042+k*.072,-.129,waist*.77,.047,.061)
    for s in [-1,1]:
        x=.27*bulk
        tube('Arm','suit',[(s*x,1.372,0,.095),(s*(x+.073),1.085,0,.071),(s*(x+.09),.875,-.074,.056)])
        shell('Gauntlet','plate',s*(x+.087),.99,-.047,.078,.149,.078,.31)
        shell('Glove','suit',s*(x+.09),.825,-.089,.067,.097,.074)
        shell('Pauldron','plate',s*x,1.4,0,.121*bulk,.112*bulk,.131)
        tube('Chest stripe','neon',[(s*.018,1.28,-.155,.009),(s*.16*bulk,1.376,-.131,.011),(s*x,1.433,-.128,.009)])
        tube('Bracer','neon',[(s*(x+.089),.906,-.131,.009),(s*(x+.083),1.046,-.101,.01)])
        tube('Leg','suit',[(s*.112,.947,0,.117),(s*.155,.683,-.02,.108),(s*.168,.491,-.035,.082),(s*.197,.353,0,.093),(s*.219,.092,.006,.069)])
        shell('Knee','plate',s*.17,.511,-.097,.088,.103,.063)
        shell('Greave','plate',s*.195,.313,-.048,.084,.165,.07,.08)
        tube('Shin light','neon',[(s*.204,.189,-.106,.009),(s*.181,.408,-.122,.009)])
        shell('Boot','suit',s*.22,.084,-.047,.097,.082,.164)
        if index==2:
            shell('Guard','plate',s*.345,1.444,0,.156,.114,.155)
        if index==3:
            tube('Sash','neon',[(s*.14,1.24,-.141,.009),(s*.18,1.08,-.06,.011),(s*.19,.884,-.117,.009)])
    models.append({k:[encode('h',v),encode('H',i)] for k,(v,i) in groups.items()})
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(root/('riders-ember.blend' if ember else 'riders.blend')),compress=True)
(root/('riders-ember.js' if ember else 'riders.js')).write_text('// Generated by build-riders.py\nconst '+('riderEmberData' if ember else 'riderData')+'='+json.dumps(models)+'\n')
