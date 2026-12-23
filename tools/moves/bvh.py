# minimal BVH reader: joint positions and world rotations, resampled. units: metres (CMU: 1 unit = 1/0.45 inch -> *0.056444)
import numpy as np, re
def euler(ch, v):
    # v: (F, n) degrees in channel order -> (F,3,3)
    F=v.shape[0]; R=np.tile(np.eye(3),(F,1,1))
    for i,c in enumerate(ch):
        a=np.radians(v[:,i]); s,co=np.sin(a),np.cos(a); M=np.zeros((F,3,3)); 
        if c[0]=='X': M[:,0,0]=1; M[:,1,1]=co; M[:,1,2]=-s; M[:,2,1]=s; M[:,2,2]=co
        elif c[0]=='Y': M[:,1,1]=1; M[:,0,0]=co; M[:,0,2]=s; M[:,2,0]=-s; M[:,2,2]=co
        else: M[:,2,2]=1; M[:,0,0]=co; M[:,0,1]=-s; M[:,1,0]=s; M[:,1,1]=co
        R=np.einsum('fij,fjk->fik',R,M)
    return R
def load(path, step=4, k=0.056444):
    L=open(path,encoding='latin1').read().replace('\r','').split('\n'); st=[]; J=[]; i=0
    while not L[i].strip().startswith('MOTION'):
        w=L[i].split()
        if w and w[0] in('ROOT','JOINT'): J.append(dict(n=w[1],p=st[-1] if st else -1,o=None,c=[])); cur=len(J)-1; pend=cur
        elif w and w[0]=='End': J.append(dict(n=J[st[-1]]['n']+'_end',p=st[-1],o=None,c=[])); pend=len(J)-1
        elif w and w[0]=='{': st.append(pend)
        elif w and w[0]=='}': st.pop()
        elif w and w[0]=='OFFSET': J[st[-1]]['o']=np.array([float(x) for x in w[1:4]])
        elif w and w[0]=='CHANNELS': J[st[-1]]['c']=w[2:]
        i+=1
    i+=1; F=int(L[i].split()[1]); dt=float(L[i+1].split()[2]); rows=[l for l in L[i+2:] if l.strip()]
    A=np.array([[float(x) for x in l.split()] for l in rows[1::step]]); P={}; R={}; c=0      # row 0 is the added T pose
    T0=np.array([float(x) for x in rows[0].split()])[None]
    for q,j in enumerate(J):
        n=len(j['c']); v=A[:,c:c+n]; c+=n; off=np.tile(j['o'],(len(A),1))
        rc=[(a,x) for a,x in enumerate(j['c']) if x.endswith('rotation')]; pc=[a for a,x in enumerate(j['c']) if x.endswith('position')]
        r=euler([x for _,x in rc],v[:,[a for a,_ in rc]]) if rc else np.tile(np.eye(3),(len(A),1,1))
        if j['p']<0: P[j['n']]=(v[:,pc] if pc else off); R[j['n']]=r
        else: a=J[j['p']]['n']; P[j['n']]=P[a]+np.einsum('fij,fj->fi',R[a],off); R[j['n']]=np.einsum('fij,fjk->fik',R[a],r)
    return dict(dt=dt*step,P={a:b*k for a,b in P.items()},R=R,n=len(A))
BONES=[('Hips','LeftUpLeg','k'),('Hips','RightUpLeg','k'),('LeftUpLeg','LeftLeg','b'),('LeftLeg','LeftFoot','b'),('LeftFoot','LeftToeBase','b'),('RightUpLeg','RightLeg','r'),('RightLeg','RightFoot','r'),('RightFoot','RightToeBase','r'),('Hips','Spine','k'),('Spine','Neck','k'),('Neck','Head','k'),('Head','Head_end','k'),('Neck','LeftArm','k'),('Neck','RightArm','k'),('LeftArm','LeftForeArm','b'),('LeftForeArm','LeftHand','b'),('LeftHand','LeftHandIndex1_end','c'),('RightArm','RightForeArm','r'),('RightForeArm','RightHand','r'),('RightHand','RightHandIndex1_end','m')]
