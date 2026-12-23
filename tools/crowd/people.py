# The audience, made from the two players (models/hero_*.glb, unpacked by unpack.mjs): eight people in two levels of detail.
# python3 tools/crowd/people.py <folder with hero_m.glb, hero_f.glb (unpacked)> <out folder>  ->  people.json (points, normals, joints, part codes)
# Part codes: 0 shirt, 1 skin, 2 hair, 3 trousers or skirt, 4 shoes, 5 dark, 6 white, 7 the second colour (cap, collar, what is worn under a jacket).
import bpy,bmesh,sys,json,math,numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree
SRC,OUT=sys.argv[1:3]
JN=['pelvis','spine','chest','neck','head','ual','fal','hal','uar','far','har','thl','shl','fol','thr','shr','for']
def joint(b):
    s=b[-2:]; k={'_l':0,'_r':3}.get(s,0); q={'_l':0,'_r':3}.get(s,0)
    if b.startswith('upperarm'): return 5+k
    if b.startswith('lowerarm'): return 6+k
    if b.startswith(('hand','index','middle','pinky','ring','thumb')): return 7+k
    if b.startswith('thigh'): return 11+q
    if b.startswith('calf'): return 12+q
    if b.startswith(('foot','ball')): return 13+q
    return {'spine_01':1,'spine_02':2,'spine_03':2,'clavicle_l':2,'clavicle_r':2,'neck_01':3,'head':4,'tail_1':4,'tail_2':4}.get(b,0)
class M:      # a triangle mesh: points, normals, joint weights, code
    def __init__(s,V,F,N,W,code): s.V,s.F,s.N,s.W=np.asarray(V,float),np.asarray(F,int).reshape(-1,3),np.asarray(N,float),np.asarray(W,float); s.c=np.full(len(s.V),code) if np.isscalar(code) else np.asarray(code)
    def take(s,vm):      # the faces whose corners are all in the mask
        f=s.F[vm[s.F].all(1)]; u=np.unique(f); m=np.zeros(len(s.V),int); m[u]=np.arange(len(u)); return M(s.V[u],m[f],s.N[u],s.W[u],s.c[u])
    def off(s,d): return M(s.V+s.N*np.asarray(d).reshape(-1,1),s.F,s.N,s.W,s.c)
    def code(s,c): return M(s.V,s.F,s.N,s.W,c)
def join(*q):
    q=[x for x in q if x is not None]; n=0; F=[]
    for x in q: F.append(x.F+n); n+=len(x.V)
    return M(np.vstack([x.V for x in q]),np.vstack(F),np.vstack([x.N for x in q]),np.vstack([x.W for x in q]),np.concatenate([x.c for x in q]))
def grab(o):
    me=o.data; me.calc_loop_triangles(); mw=np.array(o.matrix_world); V=np.array([v.co for v in me.vertices]); V=V@mw[:3,:3].T+mw[:3,3]; F=np.array([t.vertices for t in me.loop_triangles]); N=np.zeros_like(V); lv=np.array([l.vertex_index for l in me.loops])
    ln=np.array([c.vector for c in me.corner_normals]); np.add.at(N,lv,ln); N=N@mw[:3,:3].T; N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9
    g={i.index:joint(i.name) for i in o.vertex_groups}; W=np.zeros((len(V),17))
    for i,v in enumerate(me.vertices):
        for e in v.groups: W[i,g[e.group]]+=e.weight
    W/=W.sum(1,keepdims=True)+1e-9
    # the points are doubled along the seams: weld them
    k=np.round(V,5); _,ix,inv=np.unique(k,axis=0,return_index=True,return_inverse=True); inv=inv.reshape(-1); N2=np.zeros((len(ix),3)); np.add.at(N2,inv,N); N2/=np.linalg.norm(N2,axis=1,keepdims=True)+1e-9; F=inv[F]; F=F[(F[:,0]!=F[:,1])&(F[:,1]!=F[:,2])&(F[:,0]!=F[:,2])]
    return M(V[ix],F,N2,W[ix],0)
def to_obj(m,name='t'):
    me=bpy.data.meshes.new(name); me.from_pydata(m.V.tolist(),[],m.F.tolist()); me.update(); o=bpy.data.objects.new(name,me); bpy.context.scene.collection.objects.link(o); return o
def ev(o):
    d=bpy.context.evaluated_depsgraph_get(); e=o.evaluated_get(d); me=e.to_mesh(); me.calc_loop_triangles(); V=np.array([v.co for v in me.vertices]); F=np.array([t.vertices for t in me.loop_triangles]); N=np.array([v.normal for v in me.vertices]); e.to_mesh_clear(); return V,F,N
def drop(o): me=o.data; bpy.data.objects.remove(o); bpy.data.meshes.remove(me)
def near(src,V,k=3):      # weights and codes of the closest points
    kd=KDTree(len(src.V)); [kd.insert(v,i) for i,v in enumerate(src.V)]; kd.balance(); W=np.zeros((len(V),17)); c=np.zeros(len(V),int)
    for i,v in enumerate(V):
        q=kd.find_n(v,k); w=np.array([1/(d+1e-4) for _,_,d in q]); w/=w.sum()
        for (_,j,_),a in zip(q,w): W[i]+=src.W[j]*a
        c[i]=src.c[q[0][1]]
    return W,c
def filled(m,at=None):      # eye sockets, mouth, neck, cuffs: every hole gets a lid (at: only the holes there)
    o=to_obj(m); bm=bmesh.new(); bm.from_mesh(o.data); e=[x for x in bm.edges if x.is_boundary and (at is None or at((x.verts[0].co+x.verts[1].co)/2))]; bmesh.ops.holes_fill(bm,edges=e,sides=0); bmesh.ops.triangulate(bm,faces=[f for f in bm.faces if len(f.verts)>3]); bm.verts.index_update(); F=[[v.index for v in f.verts] for f in bm.faces]; bm.free(); drop(o); return M(m.V,F,m.N,m.W,m.c)
def sliced(m,*planes):      # cut off along planes (point, direction of what goes), with clean edges
    o=to_obj(m); bm=bmesh.new(); bm.from_mesh(o.data)
    for co,no in planes: bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],dist=1e-5,plane_co=co,plane_no=no,clear_outer=True)
    bmesh.ops.triangulate(bm,faces=[f for f in bm.faces if len(f.verts)>3]); bm.verts.index_update(); V=np.array([v.co for v in bm.verts]); F=[[v.index for v in f.verts] for f in bm.faces]; bm.free(); drop(o); kd=KDTree(len(m.V)); [kd.insert(v,i) for i,v in enumerate(m.V)]; kd.balance(); ix=[kd.find(v)[1] for v in V]; return M(V,F,m.N[ix],m.W[ix],m.c[ix])
def skinny(m,vox,sm=4,code=None,solid=0,push=0):      # one closed, smooth skin around everything; open sheets (hair) get a thickness first
    o=to_obj(m if solid else filled(m))
    if solid: t=o.modifiers.new('t','SOLIDIFY'); t.thickness=solid; t.offset=0
    a=o.modifiers.new('r','REMESH'); a.mode='VOXEL'; a.voxel_size=vox; b=o.modifiers.new('s','SMOOTH'); b.factor=.5; b.iterations=sm; V,F,N=ev(o); drop(o); V=V+N*push; W,c=near(m,V); return M(V,F,N,W,c if code is None else code)
def outer(m,inside,d=.004):      # leaves out what lies under another skin (the inner side of the hair)
    t=BVHTree.FromPolygons(inside.V.tolist(),inside.F.tolist()); k=np.ones(len(m.V),bool)
    for i,v in enumerate(m.V):
        p,n,f,q=t.find_nearest(v)
        if p is not None and (Vector(v)-p).dot(n)<-d: k[i]=False
    # whole triangles go only when all three corners are hidden
    f=m.F[k[m.F].any(1)]; u=np.unique(f); r=np.zeros(len(m.V),int); r[u]=np.arange(len(u)); return M(m.V[u],r[f],m.N[u],m.W[u],m.c[u])
def cut(m,tris,keep=None):      # fewer triangles; the shading stays that of the full mesh
    if len(m.F)<=tris: return m
    o=to_obj(m); a=o.modifiers.new('d','DECIMATE'); a.ratio=tris/len(m.F); a.use_collapse_triangulate=True
    if keep is not None: g=o.vertex_groups.new(name='k'); [g.add([i],float(w),'REPLACE') for i,w in enumerate(keep) if w>0]; a.vertex_group='k'; a.invert_vertex_group=True; a.vertex_group_factor=1.0
    V,F,_=ev(o); drop(o); t=BVHTree.FromPolygons(m.V.tolist(),m.F.tolist()); N=np.zeros_like(V); 
    for i,v in enumerate(V):
        p,n,f,d=t.find_nearest(v); A=m.V[m.F[f]]; B=np.linalg.lstsq(np.vstack([A.T,np.ones(3)]),np.append(np.array(p),1),rcond=None)[0].clip(0,1); q=(m.N[m.F[f]]*B[:,None]).sum(0); N[i]=q/(np.linalg.norm(q)+1e-9)
    W,c=near(m,V); return M(V,F,N,W,c)
def only(m,j): W=np.zeros((len(m.V),17)); W[:,j]=1; return M(m.V,m.F,m.N,W,m.c)
def tube(rings,code,j,cap=(1,1)):      # rings: lists of points
    V=np.vstack(rings); n=len(rings[0]); F=[]
    for r in range(len(rings)-1):
        for i in range(n): a=r*n+i; b=r*n+(i+1)%n; F+= [[a,b,a+n],[b,b+n,a+n]]
    V=list(V)
    for e,k in((0,cap[0]),(len(rings)-1,cap[1])):
        if k: V.append(np.mean(rings[e],0)); c=len(V)-1; F+=[[e*n+(i+1)%n,e*n+i,c] if e==0 else [e*n+i,e*n+(i+1)%n,c] for i in range(n)]
    V=np.array(V); F=np.array(F); m=M(V,F,np.zeros_like(V),np.zeros((len(V),17)),code); m.W[:,j]=1; return shade(m)
def shade(m):
    fn=np.cross(m.V[m.F[:,1]]-m.V[m.F[:,0]],m.V[m.F[:,2]]-m.V[m.F[:,0]]); N=np.zeros_like(m.V)
    for k in range(3): np.add.at(N,m.F[:,k],fn)
    m.N=N/(np.linalg.norm(N,axis=1,keepdims=True)+1e-9); return m
def build(sex):
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=f'{SRC}/hero_{sex}.glb'); ob={o.name:o for o in bpy.data.objects if o.type=='MESH'}; P={k:grab(o) for k,o in ob.items() if k in('skin','eyes','shoes','bot_shorts','bot_skirt','top_tee','top_tank','top_polo','socks','beard','hair_short','hair_curly','hair_buzz','hair_swept','hair_long','hair_pony','hair_bun','hair_messy')}
    arm=[o for o in bpy.data.objects if o.type=='ARMATURE'][0]; hd=lambda b:np.array(arm.matrix_world@arm.data.bones[b].head_local); T=lambda b:np.array(arm.matrix_world@arm.data.bones[b].tail_local)
    J=[hd('pelvis'),hd('spine_01'),hd('spine_03')*.5+hd('spine_02')*.5,hd('neck_01'),hd('head')]+[hd(b+s) for s in('_l','_r') for b in('upperarm','lowerarm','hand')]+[hd(b+s) for s in('_l','_r') for b in('thigh','calf','foot')]
    neckz=hd('neck_01')[2]; wr=abs(hd('hand_l')[0]); an=hd('foot_l')[2]; hipz=hd('thigh_l')[2]; kx=abs(hd('calf_l')[0]); ky=hd('calf_l')[1]; sho=abs(hd('upperarm_l')[0]); shz=hd('upperarm_l')[2]
    sk=P['skin'].code(1); x,y,z=np.abs(sk.V[:,0]),sk.V[:,1],sk.V[:,2]
    eyes=P['eyes']; ec=[eyes.V[eyes.V[:,0]*s>0].mean(0) for s in(1,-1)]; top=sk.V[:,2].max()
    head=only(filled(sk.take((z>neckz-.045)&(x<.135))),4); q=np.clip((head.V[:,2]-(neckz+.005))/.05,0,1); head.W[:,4]=q; head.W[:,3]=1-q
    hands=[only(skinny(sk.take((x>wr-.012)&(sk.V[:,0]*s>0)),.0085,5,1),7 if s>0 else 10) for s in(1,-1)]
    arms=[sk.take((x>.17)&(x<wr+.012)&(z>1.2)&(sk.V[:,0]*s>0)) for s in(1,-1)]; legs=[sk.take((z<hipz+.02)&(z>an+.0)&(x<.3)&(sk.V[:,0]*s>-.004)) for s in(1,-1)]
    ring=lambda c,r,ax:np.array([[c[0]+(r*math.cos(t) if ax==2 else 0),c[1]+r*(math.sin(t) if ax==2 else math.cos(t)),c[2]+(0 if ax==2 else r*math.sin(t))] for t in np.linspace(0,2*np.pi,14,endpoint=False)])
    def trousers(wide=.009,hem=.012):      # the shorts and two long legs, melted into one
        q=P['bot_shorts']; T=[filled(sliced(q,((0,0,hipz-(.15 if sex=='m' else .11)),(0,0,-1))))]; r1=.094 if sex=='m' else .099
        for s_ in (1,-1):
            l=sk.V[(sk.V[:,0]*s_>0)&(x<.3)]; R=[]
            for zz in np.linspace(hipz-.09,an+.008,12):
                q=l[np.abs(l[:,2]-zz)<.03]; k=(hipz-.09-zz)/(hipz-.09-an); c=q[:,:2].mean(0) if len(q)>8 and zz<hipz-.4 else np.array([s_*kx,hd('thigh_l')[1]*(1-k)+(hd('foot_l')[1]-.01)*k]); r=np.percentile(np.linalg.norm(q[:,:2]-c,axis=1),95) if len(q)>8 and zz<hipz-.4 else 0; R.append(ring([c[0],c[1],zz],max(r+wide,r1+(.072-r1)*min(1,k/.45)+(.054+hem-.072)*max(0,(k-.45)/.55)),2))
            T.append(tube(R,3,12 if s_>0 else 15))
        t=skinny(join(*T),.011,7,3)
        for i,v in enumerate(t.V):      # each height belongs to its bone, softly at the knee
            sd=0 if v[0]>0 else 3; kn=hd('calf_l')[2]; a=np.clip((v[2]-(kn-.05))/.1,0,1); b_=np.clip((v[2]-(hipz-.13))/.15,0,1); w=np.zeros(17); w[11+sd]=a*(1-b_); w[12+sd]=1-a; w[0]=a*b_; t.W[i]=w/w.sum()
        return t
    def longs(k,r0=.07,r1=.05):      # a top with long sleeves: the tee and two tubes, melted into one
        q=P[k]; T=[filled(sliced(q,((sho+.035,0,0),(1,0,0)),((-sho-.035,0,0),(-1,0,0))))]
        for s_ in (1,-1):
            l=sk.V[(sk.V[:,0]*s_>0)&(z>1.2)]; R=[]; X=np.linspace(sho+.0,wr-.012,10)
            for xx in X: q=l[np.abs(np.abs(l[:,0])-xx)<.025]; f=(xx-X[0])/(X[-1]-X[0]); c=q[:,1:].mean(0) if len(q)>6 and xx>.4 else np.array([hd('upperarm_l')[1]*(1-f)+hd('hand_l')[1]*f,shz]); r=np.percentile(np.linalg.norm(q[:,1:]-c,axis=1),95)+.009 if len(q)>6 and xx>.4 else 0; R.append(ring([s_*xx,c[0],c[1]],max(r,r0*(1-f)+r1*f),0))
            T.append(tube(R,0,5 if s_>0 else 8))
        t=skinny(join(*T),.0105,6,0); el=hd('lowerarm_l')[0]
        for i,v in enumerate(t.V):
            xx=abs(v[0])
            if xx>sho+.03: sd=0 if v[0]>0 else 3; a=np.clip((xx-(el-.045))/.09,0,1); b_=np.clip((sho+.10-xx)/.07,0,1); w=np.zeros(17); w[6+sd]=a; w[5+sd]=(1-a)*(1-b_); q=t.W[i].copy(); t.W[i]=w+q*b_ if b_>0 else w; t.W[i]/=t.W[i].sum()
        return t
    def shirt(k,d=0.): m=P[k].code(0); return m.off(np.full(len(m.V),d)) if d else m
    hem=P['top_tee'].V[:,2].min()
    def tuck(m,d=.017): m=sliced(m,((0,0,hem+.05),(0,0,1))); k=np.clip((m.V[:,2]-hem+.012)/.035,0,1); return M(m.V-m.N*(d*k)[:,None],m.F,m.N,m.W,m.c)
    lid=lambda m:filled(m,lambda c:c.z>shz and abs(c.x)<.15)
    def cap(brim,lo=0,code=7):      # a cap or a sun hat around the real skull
        hv=head.V[head.V[:,2]>top-.125]; c=(hv.max(0)+hv.min(0))/2; rx,ry=(hv.max(0)-hv.min(0))[:2]/2+.014; h=.118; n=8 if lo else 14; R=[]; zb=top-.098; g=1.03 if lo else 1; rx*=g; ry*=g
        for f,k in(((0,1.0),(.66,.93),(.97,.5)) if lo else ((0,1.0),(.45,.985),(.75,.86),(.93,.55))): R.append(np.array([[c[0]+rx*k*math.sin(a),c[1]-ry*k*math.cos(a),zb+h*f] for a in np.linspace(0,2*np.pi,n,endpoint=False)]))
        m=tube(R,code,4,(0,1)); q=[]
        if brim=='sun':
            for k,dz in(((1.0,.004),(1.62,-.034)) if lo else ((1.0,.004),(1.32,-.012),(1.62,-.034))): q.append(np.array([[c[0]+rx*k*math.sin(a),c[1]-ry*k*math.cos(a),zb+dz+.01*math.cos(2*a)*(k-1)] for a in np.linspace(0,2*np.pi,n,endpoint=False)]))
            b=tube(q,code,4,(0,0))
        else:
            na=4 if lo else 7; A=np.linspace(-1.05,1.05,na); V=[]; F=[]; K=((1.0,.006),(1.72,-.03)) if lo else ((1.0,.006),(1.42,-.006),(1.72,-.03))
            for k,dz in K: V+=[[c[0]+rx*(k if k==1 else 1+(k-1)*.35)*math.sin(a),c[1]-ry*(1*math.cos(a)+(k-1)*math.cos(a*.75)),zb+dz-.012*a*a*(k-1)*3] for a in A]
            for r_ in range(len(K)-1):
                for i in range(na-1): a=r_*na+i; F+=[[a,a+1,a+na],[a+1,a+na+1,a+na]]
            b=M(V,F,np.zeros((len(V),3)),np.zeros((len(V),17)),code); b.W[:,4]=1; b=shade(b)
        u=M(b.V-np.array([0,0,.004]),b.F[:,::-1],-b.N,b.W,b.c); return join(m,b,u)
    def bared(m): r=np.hypot(m.V[:,0]/.1,(m.V[:,1]-head.V[head.V[:,2]>top-.125][:,1].mean())/.12); k=~((m.V[:,2]>top-.07)&(r<1.35)); f=m.F[k[m.F].any(1)]; u=np.unique(f); q=np.zeros(len(m.V),int); q[u]=np.arange(len(u)); return M(m.V[u],q[f],m.N[u],m.W[u],m.c[u])
    def hair(k,vox=.0075,sm=3): return only(outer(skinny(P[k].code(2),vox,sm,2,.012),head),4)
    def under(h):      # hair under a cap: what stands out over it is pressed in
        hv=head.V[head.V[:,2]>top-.125]; c=(hv.max(0)+hv.min(0))/2; rx,ry=(hv.max(0)-hv.min(0))[:2]/2+.006; zb=top-.1; V=h.V.copy(); up=V[:,2]>zb-.012; r=np.hypot((V[:,0]-c[0])/rx,(V[:,1]-c[1])/ry); f=np.where(up,np.minimum(1,1/np.maximum(r,1e-3)),1); V[:,0]=c[0]+(V[:,0]-c[0])*f; V[:,1]=c[1]+(V[:,1]-c[1])*f; V[:,2]=np.where(up,np.minimum(V[:,2],top+.002),V[:,2]); return M(V,h.F,h.N,h.W,h.c)
    def hood(): 
        R=[]; 
        for a in np.linspace(-2.2,2.2,9): c=np.array([.092*math.sin(a),.062+.085*math.cos(a)-.02,neckz-.012+.02*math.cos(a)]); o=np.array([math.sin(a),math.cos(a),0]); R.append(np.array([c+(o*math.cos(b)*.03+np.array([0,0,1])*math.sin(b)*.042) for b in np.linspace(0,2*np.pi,6,endpoint=False)]))
        return tube(R,0,2,(1,1))
    shoe=[P['shoes'].take((P['shoes'].V[:,0]*s>0)) for s in(1,-1)]; shoe=[only(skinny(m.code(4),.009,2,4),13 if s>0 else 16) for m,s in zip(shoe,(1,-1))]
    cuff=np.abs(P['top_tee'].V[:,0]).max(); bare=[a.take(np.abs(a.V[:,0])>cuff-.04) for a in arms]
    def bareleg(ends):      # the leg goes on a little under the hem
        out=[]
        for l,s_ in zip(legs,(1,-1)):
            l=l.take(l.V[:,2]<ends+.02); zt=l.V[:,2].max(); q=l.V[l.V[:,2]>zt-.035]; c=q[:,:2].mean(0); r=np.percentile(np.linalg.norm(q[:,:2]-c,axis=1),70); t=tube([ring([c[0],c[1],h],r*k,2) for h,k in((zt+.06,.94),(zt-.02,.97))][::-1],1,11 if s_>0 else 14,(0,0)); out.append(join(l,t))
        return out
    def skirted(m):      # shorts and skirts go with the thighs
        for i,p_ in enumerate(m.V): k=np.clip((p_[2]-(hipz-.13))/.15,0,1); l=np.clip(.5+p_[0]/.09,0,1); w=np.zeros(17); w[0]=k; w[11]=(1-k)*l; w[14]=(1-k)*(1-l); m.W[i]=w
        return m
    def skirt(z0=.955,z1=.50,n=16):      # to the knee; close behind, so that one can sit on it
        R=[]
        for f in (0,.22,.55,1): R.append(np.array([[(.152+.038*f)*math.sin(a),.022+.012*f-(.120-.012*f if math.cos(a)>0 else .118-.012*f)*math.cos(a),z0+(z1-z0)*f] for a in np.linspace(0,2*np.pi,n,endpoint=False)]))
        return skirted(tube(R[::-1],3,0,(1,0)))
    bermuda=lambda w,h,z1:sliced(trousers(w,h),((0,0,z1),(0,0,-1)))
    cup=tube([np.array([[-abs(hd('hand_r')[0])-.085+.0,hd('hand_r')[1]-.0,0]]+0*np.zeros((1,3)))]*0+[np.array([[-wr-.080+r*math.cos(a),hd('hand_r')[1]+r*math.sin(a),hd('hand_r')[2]-.052-h] for a in np.linspace(0,2*np.pi,7,endpoint=False)]) for r,h in((.027,-.055),(.035,.055))][::-1],8,10,(1,1))
    collar=P['top_polo'].code(7)
    sock=[P['socks'].take(P['socks'].V[:,0]*s>0).code(6) for s in(1,-1)]; vest=sliced(P['top_tee'],((sho+.03,0,shz),(1,0,.25)),((-sho-.03,0,shz),(-1,0,.25)))
    D={}
    if sex=='m': D={
        'm1':dict(top=[lid(shirt('top_tee'))],arm=bare,leg=[tuck(trousers())],hair=hair('hair_short')),
        'm2':dict(top=[longs('top_tee'),collar],arm=[],leg=[tuck(trousers(.01,.018))],hair=hair('hair_curly',.0095,4)),
        'm3':dict(top=[lid(shirt('top_tee')),collar],arm=bare,leg=[skirted(tuck(P['bot_shorts'].code(3)))]+bareleg(P['bot_shorts'].V[:,2].min())+sock,hair=under(hair('hair_short')),hat='cap'),
        'm4':dict(top=[longs('top_tee',.078,.058),hood()],arm=[],leg=[tuck(trousers(.012,.022))],hair=hair('hair_swept'))}
    else: D={
        'f1':dict(top=[lid(shirt('top_tee'))],arm=bare,leg=[tuck(trousers(.007,.006))],hair=hair('hair_long',.009,3)),
        'f2':dict(top=[lid(shirt('top_tee'))],arm=bare,leg=[tuck(bermuda(.010,.016,.60))]+bareleg(.60)+sock,hair=under(hair('hair_pony')),hat='cap'),
        'f3':dict(top=[longs('top_tee',.062,.046)],arm=[],leg=[tuck(trousers(.012,.034))],hair=hair('hair_bun',.009,3)),
        'f4':dict(top=[lid(vest)],arm=arms,leg=[tuck(skirt())]+bareleg(.515)+sock,hair=under(hair('hair_long',.009,3)),hat='sun')}
    facew=lambda m:np.clip((-(m.V[:,1]-ec[0][1])-(-.045))/.03,0,1)*np.clip((m.V[:,2]-(ec[0][2]-.115))/.02,0,1)*.6
    out={}
    for n,d in D.items():
        body=join(*d['top'],*d['arm'],*d['leg'],head,*hands,*shoe,d['hair'],*([cap(d['hat'])] if 'hat' in d else [])); tree=BVHTree.FromPolygons(body.V.tolist(),body.F.tolist())
        for lod,B in enumerate((dict(head=300,hair=260,hand=70,arm=80,top=360,coll=60,leg=250,shin=56,shoe=56,hat=190),dict(head=44,hair=44,hand=8,arm=14,top=70,coll=0,leg=60,shin=12,shoe=8,hat=36))):
            h=head; hr=d['hair']
            if 'hat' in d: h=bared(h); hr=bared(hr)
            # long sleeves need some more
            L=[cut(h,B['head'],facew(h)),cut(hr,B['hair'])]+[cut(m,B['hand']) for m in hands]+[cut(m,B['arm']) for m in d['arm']]+[cut(d['top'][0],B['top']+(0 if d['arm'] else B['arm']*2))]+[cut(m,B['coll'] or 14) for m in d['top'][1:] if B['coll'] or m.c[0]==1]+[cut(d['leg'][0],B['leg'])]+[cut(m,B['shin'] if m.c[0]==1 else B['shin']//3) for m in d['leg'][1:]]+[cut(m,B['shoe']) for m in shoe]+([cap(d['hat'],lod)] if 'hat' in d else [])+([cup] if lod==0 else [])
            # what a cap hides, and the skin under the clothes, is left out by the pieces themselves; light that does not get into folds and corners:
            m=join(*L); ao=np.ones(len(m.V)); rs=np.random.default_rng(1); dirs=rs.normal(size=(40,3)); dirs/=np.linalg.norm(dirs,axis=1,keepdims=True); dirs[:,2]=np.where(rs.random(40)<.35,np.abs(dirs[:,2]),dirs[:,2])
            for i in range(len(m.V)):
                hit=0; tot=0; o=Vector(m.V[i]+m.N[i]*.012)
                for r in dirs:
                    c=float(r@m.N[i]); r=r if c>0 else -r; c=abs(c); tot+=c; q=tree.ray_cast(o,Vector(r),.32)
                    if q[0] is not None: hit+=c*(1-q[3]/.32)
                ao[i]=max(1-hit/tot,.72 if m.W[i,4]>.5 and m.c[i]==1 and m.V[i,1]<ec[0][1]+.03 and m.V[i,2]>ec[0][2]-.10 else 0)
            # two joints at the most
            ix=np.argsort(-m.W,axis=1)[:,:2]; w=np.take_along_axis(m.W,ix,1); w/=w.sum(1,keepdims=True); swap=ix[:,0]>ix[:,1]
            Y=lambda a:np.stack([a[:,0],a[:,2],-a[:,1]],1)      # Blender -> glTF axes
            out[f'{n}_{lod}']=dict(p=np.round(Y(m.V),4).tolist(),n=np.round(Y(m.N),3).tolist(),i=m.F.tolist(),j=ix.tolist(),w=np.round(w[:,0],3).tolist(),c=m.c.astype(int).tolist(),a=np.round(ao,3).tolist()); print(n,lod,[len(q.F) for q in L],len(m.V),'points',len(m.F),'triangles','ao %.2f..%.2f'%(ao.min(),ao.max()),flush=True)
    Yv=lambda v:[round(float(v[0]),4),round(float(v[2]),4),round(float(-v[1]),4)]
    return out,dict(joints=[Yv(v) for v in J],eye=Yv(ec[0]),top=round(float(top),4),mouth=[round(float(ec[0][2]-.0745),4)],tip=Yv(T('middle_03_l')))
A={}; K={}
for s in ('m','f') if len(sys.argv)<4 else sys.argv[3]:
    a,k=build(s); A.update(a); K[s]=k
json.dump(dict(mesh=A,body=K),open(f'{OUT}/people_{"".join(K)}.json','w'))
