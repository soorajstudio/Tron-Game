"""Run with blender -b --factory-startup -P build-bike.py."""
import sys
import bpy, bmesh, struct, base64, json
from math import sin, cos, tau, pi, copysign
from pathlib import Path

root = Path(__file__).parent
# Append "-- ember" to build the second chassis.
ember = 'ember' in sys.argv[1:]
asset = 'ember-legacy' if ember else 'cycle'
bpy.ops.wm.read_factory_settings(use_empty=True)
palette = dict(paint=0x193244, rubber=0x080d14, ceramic=0x101925, titanium=0x637d8f,
               neon=0xff862b if ember else 0x44ffff, lamp=0xffffff, tail=0xff2759)
materials = {}
for key, rgb in palette.items():
    m = bpy.data.materials.new(key)
    m.diffuse_color = [((rgb >> i & 255)/255)**2.2 for i in (16,8,0)]+[1]
    m.metallic = .15 if key == 'rubber' else .76
    m.roughness = .44 if key == 'rubber' else .21
    materials[key] = m

# Sweep closed cross-sections along the longitudinal axis or around a wheel.
def surface(name, mat, rows, loop=False):
    n, count = len(rows[0]), len(rows)
    faces = []
    for i in range(count if loop else count-1):
        a, b = i*n, ((i+1)%count)*n
        for j in range(n):
            k = (j+1)%n
            faces.append((a+j,a+k,b+k,b+j))
    if not loop:
        faces.extend([tuple(range(n)),tuple(range((count-1)*n,count*n))])
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata([(x,-z,y) for row in rows for x,y,z in row],[],faces)
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    bm.to_mesh(mesh)
    bm.free()
    for p in mesh.polygons:
        p.use_smooth = True
    obj = bpy.data.objects.new(name,mesh)
    bpy.context.collection.objects.link(obj)
    mesh.materials.append(materials[mat])

def angles(n):
    return [tau*i/n for i in range(n)]

def loft(name,mat,stations,side=1,n=20):
    def soft(x):
        return copysign(abs(x)**.72,x)
    rows=[]
    for i in range(len(stations)-1):
        a,b,c,d=[stations[max(0,min(len(stations)-1,k))] for k in (i-1,i,i+1,i+2)]
        for j in range(5 if i==len(stations)-2 else 4):
            t=j/4
            z,x,y,w,h=[q+.5*t*(r-p+t*(2*p-5*q+4*r-s+t*(3*q-3*r+s-p))) for p,q,r,s in zip(a,b,c,d)]
            rows.append([(side*(x+max(.001,w)*soft(cos(u))),y+max(.001,h)*soft(sin(u)),z) for u in angles(n)])
    surface(name,mat,rows)

for end in (-1,1):
    def ring(name,mat,profile):
        surface(name,mat,[[(x,.65+r*cos(a),end*1.23+r*sin(a)) for x,r in profile] for a in angles(80)],True)
    half=[(0,.648),(.105,.646),(.165,.637),(.215,.616),(.253,.576),(.266,.542),(.266,.406),(.25,.378),(.20,.357),(.09,.32),(0,.32)]
    ring('Slick','rubber',half+[(-x,r) for x,r in half[-2:0:-1]])
    for side in (-1,1):
        for mat,x,r,w,h in [('titanium',.259,.397,.012,.015),('ceramic',.266,.482,.023,.082),
                            ('neon',.284,.488,.014,.039),('titanium',.278,.543,.009,.008),
                            ('neon',.172,.342,.014,.006),('titanium',.085,.32,.024,.011)]:
            ring('Rotor',mat,[(side*(x+w*cos(u)),r+h*sin(u)) for u in angles(8)])
        for i in range(24):
            surface('Index','titanium', [[(side*x,.65+r*cos(a),end*1.23+r*sin(a)) for x,r in
                    [(.281,.429),(.294,.429),(.294,.442),(.281,.442)]] for a in (i*tau/24,i*tau/24+.061)])
    if ember:
        continue
    # Split wheel cowling with two luminous longitudinal seams.
    for mat,offset,width,rad,thick in [('paint',0,.305,.699,.046),('ceramic',0,.112,.744,.014),
                                        ('neon',.124,.009,.743,.008),('neon',-.124,.009,.743,.008)]:
        rows=[]
        for i in range(49):
            a=-1.05+2.45*i/48
            rows.append([(offset+width*cos(u),.65+(rad+thick*sin(u))*cos(a),end*(1.23+(rad+thick*sin(u))*sin(a))) for u in angles(20 if mat=='paint' else 8)])
        surface('Cowl',mat,rows)
    for j in range(-2,3):
        loft('Optic','lamp' if end<0 else 'tail',[(end*z,j*.069,.91,.03,h) for z,h in [(1.88,.015),(1.929,.038),(1.946,.024)]],n=8)

if ember:
    # Ember uses a recessed turbine hub and a triangulated fork.
    for end in (-1,1):
        for side in (-1,1):
            for mat,x,r,w,h in [('ceramic',.16,.21,.09,.175),('paint',.233,.154,.053,.11),('neon',.285,.145,.009,.018)]:
                ring('Turbine',mat,[(side*(x+w*cos(u)),r+h*sin(u)) for u in angles(10)])
            for j in range(9):
                a=tau*j/9
                surface('Impeller','titanium',[[(side*x,.65+r*cos(t),end*1.23+r*sin(t)) for x,t in
                    [(.22,a+b),(.25,a+b),(.25,a+b+.125),(.22,a+b+.125)]] for r,b in [(.17,0),(.28,.19),(.355,.36)]])
            for mat,x,h in [('paint',.335,.072),('neon',.377,.016)]:
                loft('Swingarm',mat,[(end*z,x,y,.046 if mat=='paint' else .009,h) for z,y in [(.36,.54),(.63,.57),(1.22,.65),(1.29,.65)]],side,8)
    loft('Reactor','ceramic',[(-.81,0,1.16,.17,.04),(-.51,0,.83,.355,.37),(-.29,0,.61,.36,.4),(.38,0,.63,.31,.39),(.74,0,1.17,.26,.09)],n=8)
    loft('Saddle','rubber',[(-.28,0,1,.18,.04),(.31,0,1.043,.232,.078),(.77,0,1.24,.19,.025)])
    for side in (-1,1):
        for mat,x,h in [('paint',.213,.103),('neon',.348,.018)]:
            width=.15 if mat=='paint' else .014
            loft('Split nose',mat,[(z,x,y,width,k*h) for z,y,k in [(-1.84,1.17,.15),(-1.41,1.37,1),(-.91,1.36,1.24),(-.52,1.06,.88),(-.23,.78,.18)]],side,8)
            loft('Delta tail',mat,[(z,x,y,width,k*h) for z,y,k in [(.38,.93,.3),(.73,1.23,1.25),(1.1,1.42,1.25),(1.72,1.59,.093)]],side,8)
        loft('Headlamp','lamp',[(-1.86,.213,1.18,.104,.021),(-1.75,.213,1.201,.108,.034)],side,8)
        loft('Brake light','tail',[(1.51,.21,1.52,.128,.029),(1.72,.21,1.575,.118,.019)],side,8)
        for i in range(3):
            loft('Reactor rail','neon',[(z,.365,y+i*.068,.016,.018) for z,y in [(-.49,.51),(-.29,.31),(.31,.31),(.55,.51)]],side,8)
        loft('Keel','paint',[(-.58,.28,.58,.038,.022),(-.33,.29,.27,.092,.083),(.38,.29,.28,.089,.081),(.63,.28,.51,.025,.011)],side,8)
else:
    loft('Monocoque','paint',[(-1.34,0,1.34,.08,.02),(-.99,0,1.27,.277,.113),(-.69,0,1.02,.36,.29),(-.38,0,.72,.344,.442),(0,0,.63,.29,.35),(.37,0,.71,.288,.42),(.71,0,1,.29,.24),(1.05,0,1.29,.25,.083),(1.34,0,1.34,.06,.02)],n=32)
    loft('Saddle','rubber',[(-.32,0,1.07,.12,.018),(0,0,.98,.225,.068),(.3,0,1.059,.224,.069),(.68,0,1.238,.09,.02)])
    for side in (-1,1):
        loft('Intake','ceramic',[(-.88,.24,1.19,.06,.025),(-.49,.325,.849,.079,.243),(-.26,.331,.59,.071,.219),(.26,.31,.57,.055,.19),(.73,.259,1.075,.045,.013)],side)
        for i in range(5):
            z=-.28+i*.094
            loft('Cooling vane','titanium',[(z,.38,.43,.01,.012),(z+.032,.39,.518,.024,.076),(z+.109,.373,.66,.011,.009)],side,8)
        rail=[(-1.44,.237,1.297),(-1.11,.307,1.316),(-.74,.388,1.138),(-.48,.414,.639),(-.24,.397,.37),(.28,.365,.377),(.59,.371,.774),(.85,.341,1.19),(1.2,.294,1.33),(1.49,.22,1.29)]
        for mat,dx,dy,w,h in [('paint',0,0,.05,.096),('neon',.05,.014,.009,.017),('titanium',.027,-.079,.012,.009)]:
            loft('Side blade',mat,[(z,x+dx,y+dy,w,h if i not in (0,9) else .004) for i,(z,x,y) in enumerate(rail)],side,12)
        loft('Tail fin','paint',[(.55,.205,1.13,.04,.012),(.94,.225,1.33,.104,.088),(1.34,.222,1.39,.093,.06),(1.69,.207,1.32,.028,.007)],side)
        loft('Running light','neon',[(.8,.311,1.29,.006,.006),(1.1,.328,1.374,.011,.012),(1.41,.303,1.392,.009,.01),(1.67,.234,1.33,.005,.005)],side,8)

bpy.ops.wm.save_as_mainfile(filepath=str(root/(asset+'.blend')),compress=True)
# Batch by finish, quantize in local space, and share indexed geometry between riders.
def pack(fmt,data):
    return base64.b64encode(struct.pack('<'+str(len(data))+fmt,*data)).decode()
out={}
for key in palette:
    verts,indices=[],[]
    for obj in bpy.context.scene.objects:
        if obj.active_material!=materials[key]:
            continue
        mesh=obj.data
        base=len(verts)//3
        mesh.calc_loop_triangles()
        indices.extend(base+i for tri in mesh.loop_triangles for i in tri.vertices)
        for v in mesh.vertices:
            x,y,z=v.co
            verts.extend(round(c*10000) for c in (x,z,-y))
    out[key]=[pack('h',verts),pack('H',indices)]
    print(key,len(indices)//3)
(root/(asset+'.js')).write_text('// Generated by build-bike.py\nconst '+asset+'Data='+json.dumps(out)+'\n')
