# What the audience does: real people sitting, getting up and sitting down (CMU motion capture), and on top of them the arms for
# clapping, cheering, gasping and so on, solved so that palms meet and hands touch the head.
# python3 tools/crowd/moves.py <folder with the .bvh files> <people_m.json> <people_f.json> <out.json>
import sys,os,json,math,numpy as np
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','moves')); import bvh
SRC,PM,PF,OUT=sys.argv[1:5]
JN=['pelvis','spine','chest','neck','head','ual','fal','hal','uar','far','har','thl','shl','fol','thr','shr','for']; PA=[-1,0,1,2,3,2,5,6,2,8,9,0,11,12,0,14,15]
SEAT,PZ,FZ=.41,-.075,.30      # top of the seat, where the pelvis is over it, where people stand
v=lambda *a:np.array(a,float); U=lambda a:a/(np.linalg.norm(a)+1e-9); sm=lambda x:(lambda t:t*t*(3-2*t))(np.clip(x,0,1)); mix=lambda a,b,t:a+(b-a)*t
def rx(a): c,s=math.cos(a),math.sin(a); return np.array([[1,0,0],[0,c,-s],[0,s,c]])
def ry(a): c,s=math.cos(a),math.sin(a); return np.array([[c,0,s],[0,1,0],[-s,0,c]])
def rz(a): c,s=math.cos(a),math.sin(a); return np.array([[c,-s,0],[s,c,0],[0,0,1]])
def orth(M): u,_,w=np.linalg.svd(M); r=u@w; return r if np.linalg.det(r)>0 else u@np.diag([1,1,-1])@w
def rot(a,t): a=U(a); K=np.array([[0,-a[2],a[1]],[a[2],0,-a[0]],[-a[1],a[0],0]]); return np.eye(3)+math.sin(t)*K+(1-math.cos(t))*K@K
def frame(d0,h0,d,h):      # the turn that takes direction d0 and hinge h0 to d and h
    def B(a,b): a=U(a); b=U(b-a*(a@b)); return np.stack([a,b,np.cross(a,b)],1)
    return B(d,h)@B(d0,h0).T
def quat(R):
    t=np.trace(R)
    if t>0: s=math.sqrt(t+1)*2; q=[(R[2,1]-R[1,2])/s,(R[0,2]-R[2,0])/s,(R[1,0]-R[0,1])/s,s/4]
    else:
        i=int(np.argmax(np.diag(R))); j,k=(i+1)%3,(i+2)%3; s=math.sqrt(max(1e-9,1+R[i,i]-R[j,j]-R[k,k]))*2; q=[0,0,0,0]; q[i]=s/4; q[j]=(R[j,i]+R[i,j])/s; q[k]=(R[k,i]+R[i,k])/s; q[3]=(R[k,j]-R[j,k])/s
    q=np.array(q); return q/np.linalg.norm(q)
class Real:      # a recording, turned so that the person faces forward
    C={}
    def __init__(s,n):
        if n not in Real.C: Real.C[n]=bvh.load(f'{SRC}/{n}.bvh',step=2)
        s.m=Real.C[n]; s.dt=s.m['dt']; s.fl=min(np.percentile(s.m['P'][f][:,1],3) for f in('LeftFoot','RightFoot'))
    def yaw(s,t): P=s.m['P']; f=min(s.m['n']-1,int(t/s.dt)); a=P['LeftUpLeg'][f]-P['RightUpLeg'][f]+P['LeftArm'][f]-P['RightArm'][f]; return math.atan2(-a[2],a[0])
    def at(s,t,Y):
        x=np.clip(t/s.dt,0,s.m['n']-1.001); i=int(x); k=x-i; P=lambda n:Y@mix(s.m['P'][n][i],s.m['P'][n][i+1],k); R=lambda n:Y@orth(mix(s.m['R'][n][i],s.m['R'][n][i+1],k)); return P,R
class Body:
    def __init__(s,f):
        d=json.load(open(f))['body']; k=list(d)[0]; d=d[k]; s.k=k; s.J=np.array(d['joints']); s.eye=np.array(d['eye']); s.tip=np.array(d['tip']); J=s.J; s.lu=np.linalg.norm(J[6]-J[5]); s.lf=np.linalg.norm(J[7]-J[6]); s.lt=np.linalg.norm(J[12]-J[11]); s.ls=np.linalg.norm(J[13]-J[12]); s.lh=np.linalg.norm(s.tip-J[7]); s.an=J[13][1]; s.stand=J[0][1]
    def two(s,A,T,l1,l2,pole):      # elbow or knee
        d=T-A; L=np.clip(np.linalg.norm(d),abs(l1-l2)+.01,(l1+l2)*.997); u=U(d); T=A+u*L; a=(l1*l1-l2*l2+L*L)/(2*L); h=math.sqrt(max(1e-8,l1*l1-a*a)); p=U(pole-u*(pole@u)); return A+u*a+p*h,T
    def solve(s,pel,Rt,arm,leg):
        # pel: pelvis; Rt: turns of pelvis, spine, chest, neck, head; arm[i]: function(S) -> wrist, pole, finger direction, palm direction; leg[i]: ankle, pole, foot direction, planted
        J=s.J; R=[None]*17; P=[None]*17; P[0]=pel
        for j in range(5): R[j]=Rt[j]
        for j in range(1,5): P[j]=P[j-1]+R[j-1]@(J[j]-J[j-1])
        for i,(a,sg) in enumerate(((5,1),(8,-1))):
            A=P[2]+R[2]@(J[a]-J[2]); w,pole,f,n,lift=arm[i](s,P,R); A=A+R[2]@v(0,.035*lift,0); E,W=s.two(A,w,s.lu,s.lf,pole); du,df=U(E-A),U(W-E); h=np.cross(du,df)
            if np.linalg.norm(h)<.05: h=np.cross(du,U(pole))*-1
            d0=v(sg,0,0); h0=v(0,-sg,0); P[a],P[a+1],P[a+2]=A,E,W; R[a]=frame(d0,h0,du,h); Rh=frame(d0,v(0,-1,0),f,n); Rf=frame(d0,h0,df,h)
            # the forearm takes two thirds of the turn of the hand
            q=Rf.T@Rh; tw=math.atan2((q[2,1]-q[1,2])*sg*sg,q[1,1]+q[2,2]); R[a+1]=Rf@rx(tw*.62); R[a+2]=Rh
        for i,(a,sg) in enumerate(((11,1),(14,-1))):
            A=P[0]+R[0]@(J[a]-J[0]); an,pole,fd,flat=leg[i]; K,F=s.two(A,an,s.lt,s.ls,pole); dt,ds=U(K-A),U(F-K); h=np.cross(dt,ds)
            if np.linalg.norm(h)<.12: h=mix(np.cross(U(pole),v(0,-1,0))*-1,h,np.linalg.norm(h)/.12)
            P[a],P[a+1],P[a+2]=A,K,F; x=v(1,0,0); R[a]=frame(U(J[a+1]-J[a]),x,dt,h); R[a+1]=frame(U(J[a+2]-J[a+1]),x,ds,h); g=v(fd[0],0,fd[2]); g=U(g); Rf=frame(v(0,0,1),v(0,1,0),g,v(0,1,0)); Rb=frame(v(0,0,1),v(0,1,0),U(fd),v(0,1,0)); R[a+2]=orth(mix(Rb,Rf,flat))
        return P,R
def real(b,rec,t,Y,seat=None,stand=None,yb=None,fix=None,calm=.8):      # one moment of a recording on our body
    P,R=rec.at(t,Y); hp=P('Hips'); k=(b.lt+b.ls)/.83; low=rec.fl; H=hp[1]-low
    y0,y1=yb or (0,1); q=np.clip((H-y0)/(y1-y0),0,1.02) if seat is not None else 1; pel=v(0,mix(SEAT+.095,b.stand-.012,q),mix(PZ,FZ,sm(q)))
    Rt=[R('Hips'),orth(R('LowerBack')+R('Spine')),R('Spine1'),orth(mix(R('Neck1')+R('Neck')*.6+R('Spine1')*.4,np.eye(3)*2,calm*.6)),orth(mix(R('Head'),np.eye(3),calm))]      # (calm: the head looks ahead; the ball turns it)
    legs=[]
    for sd in('Left','Right'):
        a,kn,to=P(sd+'Foot'),P(sd+'Leg'),P(sd+'ToeBase'); up=P(sd+'UpLeg'); r=(a-hp)*k; y=b.an+max(0,(a[1]-low-.015))*k; flat=1-sm((a[1]-low-.03)/.06); an=v(pel[0]+r[0],y,pel[2]+r[2]) if fix is None else v(fix[0]*(1 if sd=='Left' else -1),b.an,fix[1]); ax=U(a-up); pole=kn-up-(ax*((kn-up)@ax)); pole=U(pole+v(0,.05,.12)); legs.append([an,pole,U(to-a),flat])
    def arm(sd,sg):
        def f(b,PP,RR):
            u,e,w=P(sd+'Arm'),P(sd+'ForeArm'),P(sd+'Hand'); A=PP[2]+RR[2]@(b.J[5 if sg>0 else 8]-b.J[2]); du,df=U(e-u),U(w-e); E=A+du*b.lu; W=E+df*b.lf; Rw=R(sd+'Hand'); fd=mix(U(Rw@v(sg,0,0)),df,.35); return W,E-A,U(fd),U(Rw@v(0,-1,0)),0
        return f
    return pel,Rt,[arm('Left',1),arm('Right',-1)],legs
# ---- arms made by hand, in the frame of the chest (S: middle of the shoulders) or of the head
def frm(b,P,R): S=P[2]+R[2]@((b.J[5]+b.J[8])/2-b.J[2]); return S,R[2]
def perp(n,f): return U(n-f*(n@f))
def clap(C,A,ph,sd,tilt=0,wide=.4):      # palms that meet; ph 0 = the hit
    sg=1 if sd==0 else -1; o=abs(math.sin(math.pi*ph))**.85*A*(wide if sd==0 else 1)
    def f(b,P,R):
        S,Rc=frm(b,P,R); fd=U(v(-.22,.60+tilt,.74) if sd==0 else v(.30,.86+tilt,.42)); n=perp(v(-sg,0,0),fd); q=rot(v(0,1,0.2),sg*o*1.5); fd=q@fd; n=q@n; c=v(*C)+v(sg*o*1.0,-.28*o,-.22*o); w=c-fd*b.lh*.44-n*.016; return S+Rc@w,Rc@U(v(sg*.62,-.80+tilt*.5,-.25)),Rc@fd,Rc@n,.25+max(0,C[1]+.1)*1.6
    return f
def put(w,pole,fd,n,lift=0,head=False,sd=0):      # a hand somewhere (left hand given; the right one is mirrored)
    sg=1 if sd==0 else -1; X=v(sg,1,1)
    def f(b,P,R):
        S,Rc=(P[4],R[4]) if head else frm(b,P,R); Rb=R[2]; return S+Rc@(v(*w)*X),Rb@U(v(*pole)*X),Rc@U(v(*fd)*X),Rc@perp(v(*n)*X,U(v(*fd)*X)),lift
    return f
def blend(f,g,k):      # from one arm to another
    k=float(np.clip(k,0,1))
    def h(b,P,R):
        if k<=0: return f(b,P,R)
        if k>=1: return g(b,P,R)
        a,c=f(b,P,R),g(b,P,R); fd=U(mix(a[2],c[2],k)); return mix(a[0],c[0],k),U(mix(a[1],c[1],k)),fd,perp(mix(a[3],c[3],k),fd),mix(a[4],c[4],k)
    return h
def bend(Rt,p=0,y=0,r=0,head=0,hy=0):      # the back leans (p forward), turns (y) and tilts (r); the head on its own
    f=(.25,.6,1.0,1.0,1.0); return [ry(y*k)@rx(p*k)@rz(r*k)@(R if i<3 else R) @ (np.eye(3) if i<3 else np.eye(3)) for i,(k,R) in enumerate(zip(f,Rt))][:3]+[ry(y+hy*.4)@rx(p*.6+head*.4)@rz(r)@Rt[3],ry(y+hy)@rx(p*.35+head)@rz(r)@Rt[4]]
CL=[]; rows={}
def clip(name,fps,n,fn,loop=0,fade=0,**k):      # fn(body, seconds) -> what solve() needs; loop: the last moments run into the first
    for b in BO:
        F=[]
        for i in range(n):
            t=i/fps; P,R=b.solve(*fn(b,t)); q=np.array([quat(r) for r in R]); p=np.array(P[0])
            if loop and fade and i>=n-fade:
                w=sm((i-(n-fade)+1)/(fade+1)); P2,R2=b.solve(*fn(b,t-n/fps)); q2=np.array([quat(r) for r in R2]); q2*=np.sign((q*q2).sum(1,keepdims=True)+1e-9); q=q*(1-w)+q2*w; q/=np.linalg.norm(q,axis=1,keepdims=True); p=p*(1-w)+P2[0]*w
            F.append((p,q))
        rows.setdefault(b.k,[]).extend(F)
    CL.append(dict(name=name,fps=fps,n=n,loop=int(loop),**k)); print(name,n,flush=True)
BO=[Body(PM),Body(PF)]
def seg(n,a,**k):      # a stretch of a recording as a function of time; facing is that of its middle
    r=Real(n); y=k.pop('y',None); Y=ry(-r.yaw(a+1.0 if y is None else y)); return lambda b,t:real(b,r,a+t,Y,**k)
TW=2*math.pi
S1=(.44,.9); A1=seg('14_31',4.35,seat=1,yb=(.47,.92),y=5.); A2=seg('14_32',13.7,seat=1,yb=(.47,.92),y=14.3); B1=seg('13_05',6.2,seat=1,yb=(.50,.92),y=7.5); C1=seg('13_05',31.6,seat=1,yb=(.50,.92),y=33.); D1=seg('14_30',12.9,seat=1,yb=(.47,.92),y=13.2)
def plant(f,x=.115,z=.31):      # both feet on the ground, side by side
    def g(b,t): p,R,a,l=f(b,t); s=1; return p,R,a,[[v(x*s,b.an,z),v(.18*s,.6,1),U(v(.16*s,0,1)),1.] for s in(1,-1)]
    return g
def sit(base,p=0,y=0,r=0,head=0,hy=0,arms=None,up=None,feet=1):
    base=plant(base) if feet else base
    def g(b,t):
        q=base(b,t); f=lambda x:x(t) if callable(x) else x; pel=q[0]+(v(0,up(t),0) if up else 0); a=q[2] if arms is None else [arms(t,i,q[2][i]) for i in(0,1)]; return pel,bend(q[1],f(p),f(y),f(r),f(head),f(hy)),a,q[3]
    return g
# standing: a real, easy stand with the weight going from one leg to the other
ST=Real('142_08'); STY=ry(-ST.yaw(1.0))
def stand(p=0,y=0,r=0,head=0,hy=0,arms=None,dip=0,hop=0,sway=0,w=.13,sp=1.0):
    def g(b,t):
        q=real(b,ST,.3+.55*(1-math.cos(TW*t/2)),STY); f=lambda x:x(t) if callable(x) else x; h=max(0,f(hop)); d=f(dip); s=f(sway); pel=v(s,b.stand-.014-.02-d+h,FZ-.01-.25*d); feet=[[v(w*k,b.an+max(0,h-.004)*1.0,FZ-.015+(.02 if k>0 else -.02)),v(.12*k,.3,1),U(v(.2*k,-min(.7,h*7),1)),1.0 if h<.004 else .15] for k in(1,-1)]; a=q[2] if arms is None else [arms(t,i,q[2][i]) for i in(0,1)]; return pel,bend([orth(mix(np.eye(3),m,.8)) for m in q[1]],f(p),f(y),f(r)-s*.8,f(head),f(hy)),a,feet
    return g
per=lambda f,T,k:(lambda b,t:f(b,k*(1-math.cos(TW*t/T))))      # there and back again, so that a short loop closes
# ---- the list
clip('sit',20,100,sit(per(A1,5,.8),p=.02,head=lambda t:.02*math.sin(TW*t/5)),loop=1)
clip('sit2',20,90,sit(per(A2,4.5,.6),p=.05,r=.02,arms=lambda t,i,q:blend(q,put((.02+.03*(1 if i==0 else -1),-.36,.27),(.75,-.7,-.2),(-.75,-.2,.62),(-.25,-.9,0),0,sd=i),1.0)),loop=1)      # hands in the lap
def at(w,pole,fd,n,sd=0,lift=0):      # a hand somewhere over the seat, whatever the back does
    sg=1 if sd==0 else -1; X=v(sg,1,1)
    def f(b,P,R): g=U(v(*fd)*X); return v(*w)*X,v(*pole)*X,g,perp(v(*n)*X,g),lift
    return f
clip('lean',20,80,sit(per(A1,4,.7),p=lambda t:.44+.02*math.sin(TW*t/4),head=-.36,arms=lambda t,i,q:at((.045,.585,.345+.0*i) if i==0 else (.03,.61,.355),(.9,-.15,-.5),(-.55,-.35,.75) if i==0 else (-.62,-.15,.75),(-.55,-.6,-.6) if i==0 else (-.2,-1,.2),i)),loop=1)      # elbows on the knees
clip('tense',20,80,sit(per(A1,4,.7),p=lambda t:.46+.02*math.sin(TW*t/2),head=-.36,arms=lambda t,i,q:put((.030,-.125,.120),(.42,-1,.12),(-.36,.93,.05),(-.5,0,-1) if i==0 else (-.6,0,-1),0,True,i)),loop=1)      # hands before the mouth
def crossed(b,t):      # men: the ankle on the other knee; women: one knee over the other
    pel,R,arms,_=per(A2,4.5,.6)(b,t); w=.012*math.sin(TW*t/4.5); m=b.k=='m'; bob=.012*math.sin(TW*t/1.5)*(.5+.5*math.sin(TW*t/4.5))
    legs=[[v(.10,b.an,.315),v(.12,.6,1),U(v(.10,0,1)),1.],[v(.115,.565,.315),v(-.92,.62,.40),U(v(.80,-.12+bob*4,.62)),0.] if m else [v(.165,.255+bob,.475),v(-.02,1,.42),U(v(.16,-.42,.88)),0.]]
    A=[at((.10,.665,.235),(.9,-.4,-.2),(-.62,-.22,.55),(-.1,-1,-.1),0),at((-.285,.66,.235),(-.4,-.6,-.4),(.10,-.25,1),(.1,-1,-.1) ,0)] if m else [at((.02,.665,.225),(.9,-.5,-.2),(-.55,-.12,.80),(-.1,-1,-.1),0),at((-.02,.69,.215),(-.9,-.5,-.2),(.55,-.12,.80),(.1,-1,-.1),0)]
    return pel,bend(R,-.02 if m else .03,y=.05,r=w,head=.02),A,legs
clip('cross',20,90,crossed,loop=1)
fold=lambda t,i,q:put((-.095,-.200+.006*math.sin(TW*t/4.5),.245) if i==0 else (-.085,-.225+.006*math.sin(TW*t/4.5),.190),(.75,-.72,.12),(-.80,.22,-.55) if i==0 else (-.88,.02,-.42),(-.45,-.10,-1) if i==0 else (-.35,-.3,-1),0,sd=i)
clip('fold',20,90,sit(per(A1,4.5,.7),p=-.03,head=.03,arms=fold),loop=1)
# clapping: polite, keen (sitting), keen (standing), over the head, all together
def claps(C,A,hz,tilt=0,drift=.012,hits=None): return lambda t,i,q:clap((C[0]+drift*math.sin(TW*t/2),C[1]+drift*math.cos(TW*t/2),C[2]),A*(1+.12*math.sin(TW*t)),t*hz,i,tilt)
hit=lambda t,hz:abs(math.cos(math.pi*t*hz))**6
clip('clap1',30,60,sit(per(A1,2,.5),p=lambda t:.05+.008*hit(t,3.5),head=lambda t:.02+.03*math.sin(TW*t/2),arms=claps((.015,-.205,.285),.075,3.5)),loop=1,fade=0,hz=3.5)
clip('clap2',30,60,sit(per(A2,2,.5),p=lambda t:.03+.016*hit(t,4),r=lambda t:.03*math.sin(TW*t/2),head=lambda t:-.05+.05*math.sin(TW*t),arms=claps((.0,-.075,.315),.13,4)),loop=1,fade=0,hz=4)
clip('clap3',30,60,stand(p=lambda t:.03+.02*hit(t,4),r=lambda t:.02*math.sin(TW*t/2),head=lambda t:-.03+.04*math.sin(TW*t),dip=lambda t:.016*(1-hit(t,2)),sway=lambda t:.028*math.sin(TW*t/2),arms=claps((.0,-.06,.325),.15,4)),loop=1,hz=4)
clip('clap4',30,60,stand(p=lambda t:-.03+.02*hit(t,3),head=-.18,dip=lambda t:.02*(1-hit(t,3)),sway=lambda t:.03*math.sin(TW*t/2),arms=claps((.0,.60,.10),.17,3,.75)),loop=1,hz=3)
clip('slow',30,30,sit(per(A2,1,.0),p=lambda t:.03+.03*hit(t,1),head=lambda t:-.03-.02*hit(t,1),arms=lambda t,i,q:clap((0,-.09,.32),.25,t,i,0,.75)),loop=1,hz=1)
# cheering
def wave(t,i,q): s=1 if i==0 else -1; a=TW*t; return put((.27+.05*math.sin(a*1.5+i),.43+.035*math.sin(a*2+.6),.07+.05*math.cos(a*1.5+i)),(.8,.25,.35),(.18*math.sin(a*1.5+i)+.1,1,.08),(-.25,0,1),1,sd=i)
clip('cheer',30,60,stand(p=lambda t:-.05+.04*math.sin(TW*t*2),r=lambda t:.03*math.sin(TW*t/2),head=-.16,dip=lambda t:.05*max(0,-math.sin(TW*t*2)),hop=lambda t:.075*max(0,math.sin(TW*t*2)),arms=wave),loop=1)
def pump(t,i,q):      # one arm in the air, the other one hangs
    if i==0: return lambda b,P,R:(lambda a:(a[0]+v(.045,.01,.02),)+tuple(a[1:]))(q(b,P,R))
    k=.5-.5*math.cos(TW*t*2); return put((.21+.02*k,.30+.17*k,.12-.03*k),(.8,.05,.3),(.02,1,.12-.1*k),(-.3,0,1),1,sd=1)
clip('pump',30,60,stand(p=lambda t:.03*abs(math.cos(TW*t)),y=.08,head=-.10,dip=lambda t:.03*abs(math.cos(TW*t)),arms=pump),loop=1)
# getting up, sitting down (a real person)
UP=seg('111_10',.55,seat=1,yb=(.475,.87),y=.8,fix=(.115,.31)); DN=seg('113_15',1.42,seat=1,yb=(.45,.93),y=2.2,fix=(.115,.31))
rdy=lambda i:clap((0,-.08,.31),.12,.5,i)
clip('up',30,40,lambda b,t:(lambda q:(q[0],bend(q[1],0),[blend(q[2][i],rdy(i),sm((t-.55)/.6)) for i in(0,1)],q[3]))(UP(b,t*1.12)))
clip('down',30,46,lambda b,t:(lambda q:(q[0],bend(q[1],0),[blend(rdy(i),q[2][i],sm(t/.7)) for i in(0,1)],q[3]))(DN(b,t*1.1)))
# short reactions in the seat: up to the pose, a moment there, back to the lap
def shot(base,T,pose,a=.22,h=.9,z=.5,p=0,y=0,r=0,head=0,up=None):
    e=lambda t:sm(t/a)*(1-sm((t-a-h)/z)); f=lambda x,t:x(t) if callable(x) else x
    return sit(per(base,T,.5),p=lambda t:e(t)*f(p,t),y=lambda t:e(t)*f(y,t),r=lambda t:e(t)*f(r,t),head=lambda t:e(t)*f(head,t),arms=lambda t,i,q:blend(q,pose(t,i),e(t)) if pose(t,i) else q,up=(lambda t:e(t)*f(up,t)) if up else None)
mouth=lambda t,i:put((.050,-.112+.004*math.sin(9*t),.128),(.45,-.9,.15),(-.42,.90,-.05),(-.15,0,-1),.3,True,i)
clip('gasp',30,66,shot(A1,2.2,mouth,.24,1.15,.6,p=-.10,head=lambda t:.05,up=.012))
crown=lambda t,i:put((.135,.165,.02),(1,.12,-.05),(-.72,.32,-.55),(-.45,-.85,.1),.9,True,i)
clip('head',30,84,shot(A2,2.8,crown,.38,1.55,.7,p=lambda t:.02+.05*math.sin(t*2),head=-.10,r=lambda t:.03*math.sin(t*2.4)))
brow=lambda t,i:put((.035,.045,.140),(.55,-.75,.35),(-.45,.88,-.05),(-.05,.1,-1),.3,True,i) if i==1 else None
clip('palm',30,75,shot(A1,2.5,brow,.36,1.25,.7,p=.17,head=.30))
fists=lambda t,i:put((.23+.02*math.sin(16*t),.40+.05*math.sin(16*t),.10),(.8,.1,.3),(.05,1,.1),(-.3,0,1),1,sd=i)
clip('yes',30,54,shot(A2,1.8,fists,.20,.95,.5,p=-.05,head=-.14,up=lambda t:.035*abs(math.sin(8*t))))
toss=lambda t,i:put((.36,-.20+.03*math.sin(6*t),.22),(.55,-.8,-.1),(.62,.10,.75),(0,1,.15),.35,sd=i)      # palms up: what was that?
clip('what',30,60,shot(A1,2.0,toss,.26,.95,.55,p=-.04,head=-.05,r=.03))
sip=lambda t,i:put((.055,-.045,.15),(.75,-.55,.35),(-.55,.35,-.62),(-.6,-.1,-.75),.3,True,i) if i==1 else None
clip('sip',20,64,shot(A1,3.2,sip,.7,1.3,.8,p=-.04,head=-.12))
say=lambda t,i,q:blend(q,put((.17+.04*math.sin(TW*t/2),-.20+.05*math.sin(TW*t/1.33+1),.27+.03*math.cos(TW*t/2)),(.6,-.8,-.1),(-.15,.35,.9),(-.5,.75,0),.1,sd=1),.55+.45*math.sin(TW*t/4)) if i==1 else q
clip('talk',20,80,sit(per(A1,4,1.),y=.22,r=lambda t:.02*math.sin(TW*t/2),head=lambda t:.03*math.sin(TW*t/1.33),hy=.55,arms=say),loop=1,fade=0)
nod=lambda t:.05*max(0,math.sin(TW*t))*(.5+.5*math.sin(TW*t/4))
clip('talk2',20,80,sit(per(A2,4,.8),p=.03,y=-.20,r=lambda t:-.02*math.sin(TW*t/2),head=nod,hy=-.52,arms=lambda t,i,q:put((.02+.03*(1 if i==0 else -1),-.36,.27),(.75,-.7,-.2),(-.75,-.2,.62),(-.25,-.9,0),0,sd=i)),loop=1,fade=0)      # the one who listens
# up with the arms in the air and down again, once (the wave)
def ola(b,t):
    k=sm(t/.55)*(1-sm((t-.95)/.7)); q=UP(b,(.1+1.45*k)*1.0); return q[0],bend(q[1],-.05*k,head=-.12*k),[blend(q[2][i],put((.24,.47,.08),(.8,.2,.3),(.12,1,.05),(-.2,0,1),1,sd=i),sm((k-.25)/.6)) for i in(0,1)],q[3]
clip('ola',30,54,ola)
N=sum(c['n'] for c in CL); print('frames',N)
json.dump(dict(clips=CL,seat=SEAT,parent=PA,rows={k:dict(p=[[round(float(x),4) for x in p] for p,_ in F],q=[[int(round(x*32767)) for x in q.reshape(-1)] for _,q in F]) for k,F in rows.items()}),open(OUT,'w'))
