# The joints of the fox of the glTF samples (Khronos glTF-Sample-Assets, Models/Fox; animation: tomkranis, CC BY 4.0) as plain arrays for moves.py
#   python3 -I tools/guard/fox.py Fox.glb fox.npz
import struct, json, numpy as np, sys
b=open(sys.argv[1],'rb').read(); n=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+n]); D=b[28+n:]
def acc(i):
    a=j['accessors'][i]; v=j['bufferViews'][a['bufferView']]; c={'SCALAR':1,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']]; t={5126:'<f4',5123:'<u2',5121:'u1'}[a['componentType']]; o=v.get('byteOffset',0)+a.get('byteOffset',0); return np.frombuffer(D,t,a['count']*c,o).reshape(-1,c)
def R(q): x,y,z,w=q; return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
N=j['nodes']; par={c:i for i,x in enumerate(N) for c in x.get('children',[])}; names=[x.get('name','') for x in N]; J=[i for i,x in enumerate(names) if x.startswith('b_')]
def world(T,Q):
    W={}
    def go(i):
        if i in W: return W[i]
        M=np.eye(4); 
        if 'matrix' in N[i]: M=np.array(N[i]['matrix']).reshape(4,4).T
        else: M[:3,:3]=R(Q.get(i,N[i].get('rotation',[0,0,0,1])))@np.diag(N[i].get('scale',[1,1,1])); M[:3,3]=T.get(i,N[i].get('translation',[0,0,0]))
        W[i]=go(par[i])@M if i in par else M; return W[i]
    return {i:go(i) for i in J}
def slerp(a,b,t):
    d=a@b; b=b if d>=0 else -b; q=a*(1-t)+b*t; return q/np.linalg.norm(q)
out={'names':np.array([names[i] for i in J])}
for A in j['animations']:
    T1=max(acc(s['input']).max() for s in A['samplers']); F=int(round(T1*30)); P=np.zeros((F+1,len(J),3)); M=np.zeros((F+1,len(J),3,3))
    for f in range(F+1):
        t=T1*f/F; T,Q={},{}
        for c in A['channels']:
            s=A['samplers'][c['sampler']]; x=acc(s['input'])[:,0]; v=acc(s['output']); k=np.clip(np.searchsorted(x,t)-1,0,len(x)-2); u=np.clip((t-x[k])/(x[k+1]-x[k]),0,1); nd=c['target']['node']
            if c['target']['path']=='rotation': Q[nd]=slerp(v[k].astype('f8'),v[k+1].astype('f8'),u)
            elif c['target']['path']=='translation': T[nd]=v[k]*(1-u)+v[k+1]*u
        W=world(T,Q); P[f]=[W[i][:3,3] for i in J]; M[f]=[W[i][:3,:3]/np.cbrt(abs(np.linalg.det(W[i][:3,:3]))) for i in J]
    out[A['name']+'P']=P; out[A['name']+'M']=M; out[A['name']+'T']=T1; print(A['name'],T1,F)
W=world({},{}); out['restP']=np.array([W[i][:3,3] for i in J]); out['restM']=np.array([W[i][:3,:3]/np.cbrt(abs(np.linalg.det(W[i][:3,:3]))) for i in J]); np.savez(sys.argv[2],**out)
for n_,p in zip(out['names'],out['restP']): print(n_,p.round(1))
