"""After extract-cast.py, run with Python and NumPy to bake garage and ride poses."""
import base64,json
import numpy as np

def ramp(x,a,b):
    t=np.clip((x-a)/(b-a),0,1)
    return t*t*(3-2*t)

def mix(a,b,t):
    return a+(b-a)*t[:,None]

def move(p,a,b,c,d):
    # Rotate the source bone onto its destination while preserving cross-sections.
    u=b-a
    v=d-c
    axis=u/np.linalg.norm(u)
    target=v/np.linalg.norm(v)
    k=np.cross(axis,target)
    q=p-a
    cross=np.cross(k,q)
    return c+q+cross+np.cross(k,cross)/(1+axis@target)+np.outer(q@axis,target)*(np.linalg.norm(v)/np.linalg.norm(u)-1)

def pack(a,t):
    return base64.b64encode(np.asarray(a,dtype=t).tobytes()).decode()

models=[]
for i in range(6):
    src=np.load('raw%d.npz'%i)
    pts=src['p']
    tri=src['tri']
    labels=src['labels']
    pts[:,2]-=pts[:,2].min()
    pts/=pts[:,2].max()
    if i<3:
        pts=pts[:,[1,0,2]]*[-1,-1,1]
    # Model coordinates: X right, Y up, Z back.
    p=pts[:,[0,2,1]]
    x,y,z=p.T
    side=np.where(x<0,-1.,1.)
    if i==3:
        side=np.where((y<.45)&(np.abs(x)<.07),np.sign(x-.44*z),side)
    edges=np.concatenate([tri[:,[0,1]],tri[:,[1,2]],tri[:,[2,0]]])
    u,v=np.concatenate([edges,edges[:,::-1]]).T
    count=np.maximum(1,np.bincount(u,minlength=len(p)))
    def smooth(values,n):
        for _ in range(n):
            values=.35*values+.65*np.bincount(u,weights=values[v],minlength=len(p))/count
        return values
    height=[2.09,1.96,1.96,1.92,1.94,1.94][i]
    h=[.44,.506,.516,.525,.51,.515][i]
    shoulder=[.695,.753,.783,.783,.79,.79][i]
    depth=[0,-.014,.016,-.018,0,.05][i]
    hip=np.array([0,h,depth])
    seat=np.array([0,.14,0])
    top=np.array([0,shoulder,depth])
    dest=np.array([0,.48,-.47])
    ride=move(p*height,hip*height,top*height,seat,dest)
    neck=top+[0,.045,0]
    ride=mix(ride,(p-neck)*height+[0,.58,-.54],ramp(y,shoulder+.006,shoulder+.084))
    stand=p*1.91
    for s in [-1,1]:
        leg=np.array([[.055*s,h,depth],[.065*s,h*.54,depth-.012],[.077*s,.051,depth]])
        if i==3:leg[:,2]=[0,-s*.076,-s*.145]
        if i==0:leg[:,0]=[s*.061,s*.09,s*.098]
        target=np.array([[.148*s,.132,0],[.405*s,-.16,-.487],[.389*s,-.44,.149]])
        upper,lower=[move(p*height,leg[k]*height,leg[k+1]*height,target[k],target[k+1]) for k in range(2)]
        lower=mix(lower,(p-leg[2])*height+target[2],ramp(y,.115,.044))
        bent=mix(lower,upper,ramp(y,h*.42,h*.66))
        ride=mix(ride,bent,(side==s)*ramp(y,h+.041,h-.068))
        arm=np.array([[.091*s,shoulder,depth],[.231*s,shoulder-.022,depth],[.36*s,shoulder-.027,depth]])
        if i==5:arm=np.array([[.094*s,.79,.05],[.245*s,.79,.05],[.393*s,.79,.05]])
        if i==4:arm=np.array([[.1*s,.79,0],[.18*s,.661,-.016],[.258*s,.544,-.088]])
        if i==3:
            arm=np.array([[.09,.783,.02],[.106,.625,.076],[.108,.44,.10]] if s>0 else [[-.094,.76,-.064],[-.101,.606,-.1],[-.059,.49,-.193]])
        lengths=np.linalg.norm(np.diff(arm,axis=0),axis=1)
        a,b,c=arm
        def dist(a,b):
            u=b-a
            return np.linalg.norm(p-a-np.outer(np.clip((p-a)@u/(u@u),0,1),u),axis=1)
        distance=np.minimum(dist(a,b),dist(b,c+(c-b)*.65))
        weight=ramp(distance,.094,.056)*ramp(x*s,.062,.13)
        if i!=3:
            weight=np.maximum(weight,ramp(x*s,.122,.177)*ramp(y,.39,.49))
        if i==3:
            weight=ramp(distance,.056,.034)*ramp(s*x,.038,.09)
            if s<0:weight=np.maximum(weight,ramp(-z,.115,.159)*ramp(y,.32,.41)*ramp(y,.75,.57))
        if i==4:weight[labels=='Backpack']=0
        weight=smooth(weight,24 if i==3 else 5)
        armT=(p-a)@(b-a)/(lengths[0]**2)
        def arms(goals):
            upper,lower=[move(p*height,arm[k]*height,arm[k+1]*height,goals[k],goals[k+1]) for k in range(2)]
            return mix(upper,lower,ramp(armT,.79,1.2))
        ride=mix(ride,arms(np.array([[.224*s,.477,-.47],[.408*s,.176,-.511],[.384*s,.214,-.91]])),weight)
        if i!=3:
            stand=mix(stand,arms(np.array([a*1.91,[.323*s,a[1]*1.91-.253,depth],[.358*s,a[1]*1.91-.526,-.069]])),weight)
    # Relax stretched transition triangles at elbows and hips.
    for mesh in (ride,stand):
        for _ in range(8):
            stretch=np.linalg.norm(mesh[u]-mesh[v],axis=1)-np.linalg.norm(p[u]-p[v],axis=1)*2.2
            affected=np.zeros(len(p))
            np.maximum.at(affected,u,ramp(stretch,.018,.09))
            for j in range(3):
                mesh[:,j]+=(smooth(mesh[:,j],1)-mesh[:,j])*affected
    # Lean forward over the tank to clear the raised tail, keeping grips fixed.
    ride[:,2]-=.153*ramp(ride[:,1],.055,.46)*ramp(ride[:,2],-.91,-.62)
    assert np.isfinite(ride).all()
    if i==4:
        # Scout's source scene has no packed maps. Keep its fallback colors.
        colors=np.tile([36,48,69],(len(p),1))
        colors[(y>.594)&(y<shoulder+.04)]=[110,161,117]
        colors[(y>.14)&(y<.268)]=[83,122,89]
        colors[(y>.52)&(y<.542)]=[110,161,117]
        colors[y>shoulder+.056]=[202,142,107]
        colors[labels=='Hair']=[54,33,25]
        colors[labels=='Backpack']=[63,64,46]
        colors[labels=='Eye']=[45,52,62]
        for j in range(3):
            colors[:,j]=smooth(colors[:,j].astype(float),2)
        models.append([pack(np.rint(m*10000),'<i2') for m in (stand,ride)]+[pack(tri,'<u2'),pack(colors,'u1')])
        continue

    # A Blender vertex can have several UVs at a seam. Split only these
    # corners, keeping the same UV mapping for the two fitted poses.
    settings=json.load(open('map-settings.json'))
    names=src['surfaces']
    order=np.argsort(names,kind='stable')
    uv=np.rint(src['uv'].reshape(-1,3,2)[order].reshape(-1,2)*65535).astype(int)
    keys,faces=np.unique(np.column_stack([tri[order].ravel(),uv]),axis=0,return_inverse=True)
    ids=keys[:,0]
    assert len(ids)<65536
    groups=[]
    for name in np.unique(names):
        material=settings.get(name)
        if not material:
            print('Unmapped',name)
            assert name=='Rubber'
        groups.append([int(np.sum(names==name))*3,material])
    print(i,len(ids),uv.min(),uv.max())
    models.append([pack(np.rint(m[ids]*10000),'<i2') for m in (stand,ride)]+[
        pack(faces,'<u2'),pack(keys[:,1:]/65535,'<f4'),groups])
open('cast.js','w').write('// Generated by pose-cast.py\nconst castMeshes='+json.dumps(models)+'\n')
