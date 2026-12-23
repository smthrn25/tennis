# segments of real motion -> channels for js/react.js. usage: python3 -I bake.py TOOLS BVHDIR clips.json out.js
import sys; sys.path.insert(0,sys.argv[1]); import numpy as np, json, base64, bvh
from scipy.ndimage import gaussian_filter1d as gf
B,cf,out=sys.argv[2:5]; C=json.load(open(cf)); FPS=C.get('fps',25); DIM=C['dims']; cache={}; OUT={}; raw=[]
U=lambda v:v/np.maximum(1e-9,np.linalg.norm(v,axis=-1,keepdims=True))
def rs(a,T,g): return np.stack([np.interp(g,T,a[:,i]) for i in range(a.shape[1])],1)
# measures of the figure in the game (metres)
DM=dict(leg=DIM['thigh']+DIM['shin'],**DIM)
def segd(p,a,b):      # distance of points p (..,3) to the segment a-b
    ab=b-a; k=np.clip(((p-a)*ab).sum(-1)/np.maximum(1e-9,(ab*ab).sum(-1)),0,1); return np.linalg.norm(p-(a+ab*k[...,None]),axis=-1)
def racket(v,c,h):
    n=len(v['fR']); leg=DM['leg']; pel=np.stack([0*v['pel'][:,1],0.08+v['pel'][:,1]*leg,0*v['pel'][:,1]],1); mid=pel+U(v['tr'])*DM['shUp']; sh=U(v['sh'])
    shR,shL=mid+sh*DM['shW'],mid-sh*DM['shW']; hdp=mid+U(v['hd'])*DM['headUp']+U(v['upC'])*0.05; f=U(v['fR']); el=shR+U(v['uR'])*DM['upper']; hR=el+f*DM['fore']; G=hR+f*0.06
    eL=shL+U(v['uL'])*DM['upper']; hL=eL+U(v['fL'])*(DM['fore']+0.12); hip=U(v['hip']); kn=[]
    for s_,sg in(('R',1),('L',-1)):
        a=pel+hip*sg*DM['hw']; b=np.stack([v['an'+s_][:,0],v['an'+s_][:,1]+0.08/leg,v['an'+s_][:,2]],1)*leg; kn.append((a,(a+b)/2+U(v['k'+s_])*0.06,b))
    th=U(v['tR']-f*(v['tR']*f).sum(1,keepdims=True)); bn=np.cross(f,th)
    A=np.radians(np.array([38,50,62,74,86,98])); F=np.radians(np.arange(-110,111,10)); aa,ff=[q.ravel() for q in np.meshgrid(A,F,indexing='ij')]; K=len(aa)
    d=f[:,None]*np.cos(aa)[None,:,None]+(th[:,None]*np.cos(ff)[None,:,None]+bn[:,None]*np.sin(ff)[None,:,None])*np.sin(aa)[None,:,None]      # n,K,3
    up=np.clip((hR[:,1]-shR[:,1])/0.35+0.6,0,1); a0=np.radians(np.interp(up,[0,1],c.get('ra',[52,72])))
    C=0.9*(aa[None]-a0[:,None])**2/0.35**2*0.25+c.get('wf',0.35)*(ff[None]/np.radians(60))**2
    pts=[0.12,0.24,0.36,0.47,0.58]; rad=[0.02,0.02,0.09,0.14,0.09]; pen=lambda x,s_:np.maximum(0,x)/s_
    for q,r in zip(pts,rad):
        P_=G[:,None]+d*q
        C+=6*pen(0.15+r+0.03-np.linalg.norm(P_-hdp[:,None],axis=-1),0.1)**2      # head
        C+=6*pen(0.17+0.6*r-segd(P_,pel[:,None],mid[:,None]),0.1)**2          # trunk
        C+=4*pen(0.06+0.6*r-segd(P_,eL[:,None],hL[:,None]),0.08)**2          # the other arm
        C+=3*pen(0.06+0.5*r-segd(P_,el[:,None],shR[:,None]),0.08)**2
        for a,k_,b in kn: C+=4*pen(0.09+0.5*r-np.minimum(segd(P_,a[:,None],k_[:,None]),segd(P_,k_[:,None],b[:,None])),0.08)**2
        C+=6*pen(0.04+r-P_[...,1],0.06)**2
    H_=G[:,None]+d*0.47                                                       # the head of the racket seen from in front
    for cx,cy in ((0,0.12),(0.34,0.12),(-0.34,0.12)):                       # (from the front, and from either side)
        vw=U(np.array([cx,cy,1.0])); e=H_-hdp[:,None]; dep=(e*vw).sum(-1); off_=np.linalg.norm(e-dep[...,None]*vw,axis=-1); C+=2.2*np.where(dep>-0.05,pen(0.36-off_,0.12)**2,0)*(1.0 if cx==0 else 0.5)
        e=H_-(pel*0.35+mid*0.65)[:,None]; dep=(e*vw).sum(-1); off_=np.linalg.norm(e-dep[...,None]*vw,axis=-1); C+=0.25*np.where(dep>0,pen(0.3-off_,0.12)**2,0)
    hi=np.clip((hR[:,1]-shR[:,1]+0.05)/0.2,0,1)[:,None]; C+=c.get('wu',1.2)*hi*np.maximum(0,0.55-d[...,1])**2/0.3      # with the arm up the racket points up
    if 'rk' in c:      # wanted directions at some moments: [time, x, y, d, weight]
        for q in c['rk']: i=int(round(q[0]/h)); w_=np.exp(-((np.arange(n)-i)*h/0.12)**2)*q[4]; C+=w_[:,None]*(1-(d*U(np.array(q[1:4],float))).sum(-1))*8
    W_=c.get('ws',2.2)*(0.04/h)**0; M=C[0].copy(); B_=np.zeros((n,K),int)
    for i in range(1,n):
        cs=np.clip(d[i-1]@d[i].T,-1,1); st=(np.arccos(cs)/0.35)**2*W_; T_=M[:,None]+st; B_[i]=T_.argmin(0); M=T_.min(0)+C[i]
    j=int(M.argmin()); path=[j]
    for i in range(n-1,0,-1): j=B_[i][j]; path.append(j)
    path=path[::-1]; r=d[np.arange(n),path]; r=U(gf(r,0.05/h,axis=0,mode='nearest')); 
    if c.get('v'): a_=np.degrees(np.arccos(np.clip((r*f).sum(1),-1,1))); hh=G+r*0.47; print('   racket: to the forearm %.0f..%.0f, turned %.0f..%.0f, clear of the head %.2f m, fastest %.0f deg/frame'%(a_.min(),a_.max(),np.degrees(ff[path]).min(),np.degrees(ff[path]).max(),np.linalg.norm(hh-hdp,axis=1).min(),np.degrees(np.arccos(np.clip((r[1:]*r[:-1]).sum(1),-1,1))).max()))
    return r
off=0
for name,c in C['clips'].items():
    f=c['f']
    if f not in cache: cache[f]=bvh.load(f'{B}/{f}.bvh',step=2)
    D=cache[f]; P=D['P']; R=D['R']; T=np.arange(D['n'])*D['dt']; t0,t1=c['t']; sp=c.get('sp',1.0); pad=0.6
    a,b=max(0,int((t0-pad)/D['dt'])),min(D['n'],int((t1+pad)/D['dt'])+2); S='Right','Left'; mir=c.get('mir',0)
    # body axes: x right, y up, d forward  (bvh: x left, y up, z forward)
    X=lambda v:np.stack([-v[...,0],v[...,1],v[...,2]],-1)
    p={k:X(v[a:b]) for k,v in P.items()}; ax=lambda j,e:X(np.einsum('fij,j->fi',R[j][a:b],np.array(e,float)))
    t=T[a:b]
    ch={}; 
    pel=p['Hips'].copy(); hipx=p['RightUpLeg']-p['LeftUpLeg']; shx=p['RightArm']-p['LeftArm']
    J={'pel':(p['RightUpLeg']+p['LeftUpLeg'])/2,'hip':U(hipx),'upH':ax('Hips',(0,1,0)),'sh':U(shx),'upC':ax('Spine1',(0,1,0)),'mid':(p['RightArm']+p['LeftArm'])/2,'hd':(p['Head']*0.4+p['Head_end']*0.6),'hf':ax('Head',(0,0,1)),'hu':ax('Head',(0,1,0))}
    for s,q in (('R','Right'),('L','Left')):
        J['u'+s]=U(p[q+'ForeArm']-p[q+'Arm']); J['f'+s]=U(p[q+'Hand']-p[q+'ForeArm']); J['t'+s]=ax(q+'Hand',(0,0,1)); J['g'+s]=ax(q+'Hand',(1,0,0) if q=='Left' else (-1,0,0))
        J['an'+s]=p[q+'Foot']; J['kn'+s]=p[q+'Leg']; J['to'+s]=p[q+'ToeBase']; J['hp'+s]=p[q+'UpLeg']
    if mir:      # the other way round: left and right change places
        M=np.array([-1,1,1]); N={}
        for k,v in J.items():
            q=k; 
            if k[-1] in 'RL' and k[:-1] in('u','f','t','g','an','kn','to','hp'): q=k[:-1]+('L' if k[-1]=='R' else 'R')
            N[q]=v*M*(-1 if k in('hip','sh') else 1)
        J=N
    leg=np.mean([np.linalg.norm(J['hp'+s]-J['kn'+s],axis=1).mean()+np.linalg.norm(J['kn'+s]-J['an'+s],axis=1).mean() for s in 'LR'])
    ank=np.percentile(np.concatenate([J['anL'][:,1],J['anR'][:,1]]),4)
    dt=D['dt']; sm=lambda v,s:gf(v,s/dt,axis=0,mode='nearest')
    hd=np.unwrap(np.arctan2((U(hipx)[:,2]*-1),U(hipx)[:,0])); 
    if mir: hd=np.unwrap(np.arctan2(-J['hip'][:,2],J['hip'][:,0]))
    yaw=sm(hd,0.16); k0=(t>=t0-0.02)&(t<=t0+0.12); h0=yaw[k0].mean() if 'h0' not in c else np.radians(c['h0'])
    # yaw>0: turned to the right (x+)
    # what 'upright' is for this recording: the mean tilt of hips, chest and head over a neutral stretch
    cal=c.get('cal'); 
    if cal:
        ca,cb=int(cal[0]/D['dt']),min(D['n'],int(cal[1]/D['dt'])); Xc=lambda v:np.stack([-v[...,0],v[...,1],v[...,2]],-1); axc=lambda j,e:Xc(np.einsum('fij,j->fi',R[j][ca:cb],np.array(e,float)))
        hx=Xc(P['RightUpLeg'][ca:cb]-P['LeftUpLeg'][ca:cb]); yc=np.arctan2(-hx[:,2],hx[:,0]); cs,sn=np.cos(yc),np.sin(yc); rc=lambda v:np.stack([v[:,0]*cs-v[:,2]*sn,v[:,1],v[:,0]*sn+v[:,2]*cs],1)
        CAL={k:U(rc(axc(j,e)).mean(0)) for k,j,e in(('upH','Hips',(0,1,0)),('upC','Spine1',(0,1,0)),('hf','Head',(0,0,1)),('hu','Head',(0,1,0)))}
        if mir: CAL={k:v*np.array([-1,1,1]) for k,v in CAL.items()}
    def rot(v,y): cs,sn=np.cos(y),np.sin(y); return np.stack([v[:,0]*cs-v[:,2]*sn,v[:,1],v[:,0]*sn+v[:,2]*cs],1)
    root=J['pel'].copy(); i0=np.argmin(abs(t-t0)); rr=rot(np.stack([root[:,0]-root[i0,0],0*root[:,0],root[:,2]-root[i0,2]],1),np.full(len(t),h0))/leg
    V={}; V['pel']=np.stack([rr[:,0],(root[:,1]-ank)/leg,rr[:,2]],1)
    rel=lambda q:rot(np.stack([q[:,0]-root[:,0],(q[:,1]-ank),q[:,2]-root[:,2]],1),yaw)/leg
    for k in('hip','upH','sh','upC','hf','hu'): V[k]=rot(J[k],yaw)
    if cal:
        def turn(m,to):      # the rotation that takes m to 'to'
            v=np.cross(m,to); q=np.dot(m,to); K=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]); return np.eye(3)+K+K@K/(1+q)
        V['upH']=V['upH']@turn(CAL['upH'],np.array([0,1,0.])).T; V['upC']=V['upC']@turn(CAL['upC'],U(np.array([0,1,0.03]))).T
        B0=np.stack([np.cross(CAL['hu'],CAL['hf'])*-1,CAL['hu'],CAL['hf']],1); B0[:,1]=np.cross(B0[:,2],B0[:,0])*-1; Q=B0.T      # head axes -> x y d
        V['hf']=V['hf']@Q.T if False else V['hf']; hp0=np.arcsin(CAL['hf'][1]); V['hf']=np.stack([V['hf'][:,0],V['hf'][:,1]*np.cos(hp0)-np.hypot(V['hf'][:,0],V['hf'][:,2])*np.sin(hp0),V['hf'][:,2]],1); V['hf']=U(V['hf'])
    ty=lambda k:np.arctan2(-V[k][:,2],V[k][:,0])
    tw=np.arctan2(np.sin(ty('hip')-ty('sh')),np.cos(ty('hip')-ty('sh'))); lim=np.radians(c.get('tw',30)); t2=lim*np.tanh(tw/lim); 
    seg=(t>=t0)&(t<=t1); 
    if c.get('v'): print('   twist hips-shoulders %.0f..%.0f -> %.0f..%.0f'%(*np.degrees([tw[seg].min(),tw[seg].max()]),*np.degrees([t2[seg].min(),t2[seg].max()])))
    dh=t2-tw; V['hip']=np.stack([rot(V['hip'][i:i+1],np.array([-dh[i]]))[0] for i in range(len(t))]); V['upH']=np.stack([rot(V['upH'][i:i+1],np.array([-dh[i]]))[0] for i in range(len(t))])
    V['tr']=U(rot(J['mid']-J['pel'],yaw)); V['hd']=U(rot(J['hd']-J['mid'],yaw))
    for s in 'RL':
        for k in 'uftg': V[k+s]=rot(J[k+s],yaw)
        V['an'+s]=rel(J['an'+s]); q=rot(J['to'+s]-J['an'+s],yaw); fy=np.unwrap(np.arctan2(q[:,0],q[:,2])); fy-=2*np.pi*np.round(np.median(fy)/(2*np.pi))
        # which way the knee points: where it bends; a straight leg says nothing about that, so there it follows the foot and the hips
        ax_=J['an'+s]-J['hp'+s]; e_=J['kn'+s]-J['hp'+s]; e_=e_-ax_*((e_*ax_).sum(1)/(ax_*ax_).sum(1))[:,None]; bw=np.clip((np.linalg.norm(e_,axis=1)/leg*0.89-0.02)/0.05,0,1)[:,None]; hy_=np.arctan2(-V['hip'][:,2],V['hip'][:,0]); ky=hy_+0.55*np.arctan2(np.sin(fy-hy_),np.cos(fy-hy_)); fk=np.stack([np.sin(ky),0*ky+0.05,np.cos(ky)],1)
        kv=U(rot(e_,yaw)); ka=np.arctan2(kv[:,0],kv[:,2]); dk=np.arctan2(np.sin(ka-ky),np.cos(ka-ky)); ka2=ky+np.clip(dk,-0.6,0.6); kv=np.stack([np.sin(ka2)*np.hypot(kv[:,0],kv[:,2]),kv[:,1],np.cos(ka2)*np.hypot(kv[:,0],kv[:,2])],1); V['k'+s]=U(sm(fk*(1-bw)+U(kv)*bw,0.05)); 
        pi=np.arctan2(-q[:,1],np.hypot(q[:,0],q[:,2])); V['ft'+s]=np.stack([fy,pi-np.percentile(pi,12)],1)
    yk=c.get('yk',1.0); yaw2=(yaw-h0)*yk+h0
    if 'yc' in c: q=np.array(c['yc'],float); yaw2=yaw2+np.radians(np.interp(t-t0,q[:,0],q[:,1])); yaw2=sm(yaw2,0.12)
    vx=np.gradient(root[:,0],t); vz=np.gradient(root[:,2],t); lv=rot(np.stack([vx,0*vx,vz],1),yaw); wv=rot(lv,-yaw2); R2=np.cumsum(wv*np.gradient(t)[:,None],0); R2[:,0]-=R2[i0,0]; R2[:,2]-=R2[i0,2]
    for s in 'RL':
        fw=np.stack([J['an'+s][:,0],J['an'+s][:,2]],1); tw=np.stack([J['to'+s][:,0],J['to'+s][:,2]],1); mv=sm(np.minimum(np.linalg.norm(np.gradient(fw,t,axis=0),axis=1),np.linalg.norm(np.gradient(tw,t,axis=0),axis=1)),0.03); hy=J['to'+s][:,1]; hy=hy-np.percentile(hy,5); on=(mv<c.get('fv',0.45))&(hy<0.06)
        W2=R2+rot(V['an'+s]*leg,-yaw2); fy=V['ft'+s][:,0]+yaw2; cor=np.full((len(t),3),np.nan); i=0; ne=0
        while i<len(t):
            if on[i]:
                j=i
                while j<len(t) and on[j]: j+=1
                if (j-i)*dt>0.1: m=slice(i+(j-i)//4,j-(j-i)//4); cor[i:j,0]=W2[m,0].mean()-W2[i:j,0]; cor[i:j,1]=W2[m,2].mean()-W2[i:j,2]; cor[i:j,2]=fy[m].mean()-fy[i:j]; ne+=1
                i=j
            else: i+=1
        k=np.arange(len(t)); ok=~np.isnan(cor[:,0]); 
        if ok.any():
            for q in range(3): cor[:,q]=np.interp(k,k[ok],cor[ok,q])
            cor=gf(cor,0.035/dt,axis=0,mode='nearest'); W2[:,0]+=cor[:,0]; W2[:,2]+=cor[:,1]; V['an'+s]=rot(W2-R2,yaw2)/leg; V['ft'+s][:,0]+=0.7*cor[:,2]
        if c.get('v'): print('   foot',s,'stands',ne,'moved max %.2f m'%(np.nanmax(np.hypot(cor[:,0],cor[:,1])) if ok.any() else 0))
    root2=rot(R2,np.full(len(t),h0))/leg; V['pel'][:,0]=root2[:,0]; V['pel'][:,2]=root2[:,2]; yaw=yaw2
    g=np.arange(0,int(round((t1-t0)/sp*FPS))+1)/FPS*sp+t0; cols=[]; order=['pel','hip','upH','tr','sh','upC','hd','hf','hu','uR','fR','tR','uL','fL','tL','anR','kR','ftR','anL','kL','ftL']
    V['tR']=racket({k:(rs(sm(V[k],0.03),t,g)) for k in V},c,1/FPS); T0=t; t_=g
    for k in order:
        if k=='tR': cols.append(V[k]); continue
        v=sm(V[k],0.05 if k[0] in 'tgh' and k not in('tr',) else 0.03); cols.append(rs(v,t,g))
    y=rs(sm(yaw[:,None],0.03),t,g)-h0; A=np.concatenate([y]+cols,1); 
    OUT[name]=dict(n=len(g),o=off); off+=len(g); raw.append(A)
    print(name,f,'leg %.3f'%leg,'n',len(g),'root end',A[-1,1:4].round(2),'yaw end %.0f'%np.degrees(A[-1,0]),'speed %.2f m/s'%(np.linalg.norm(np.diff(A[:,[1,3]],axis=0),axis=1).sum()*leg/((t1-t0))))
A=np.concatenate(raw); I=np.clip(np.round(A*4096),-32768,32767).astype(np.int16)      # +-8
W=I.shape[1]; d=I.copy(); d[1:]=(I[1:].astype(np.int32)-I[:-1]).astype(np.int16)      # differences pack better
json.dump(dict(W=W,fps=FPS,clips=OUT),open(out+'.json','w')); open(out,'w').write(f"export const FPS = {FPS}, W = {W}, SEG = {json.dumps({k:[v['o'],v['n']] for k,v in OUT.items()})};\nexport const D = '{base64.b64encode(d.T.tobytes()).decode()}';\n"); print('W',W,'frames',len(A),'bytes',len(open(out).read()))
