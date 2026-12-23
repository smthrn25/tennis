# Puts the people and what they do into one file: python3 tools/crowd/pack.py people_m.json people_f.json moves.json models/crowd.bin
import sys,json,struct,numpy as np
pm,pf,mv,out=sys.argv[1:5]; M={}; B={}; D=b''; H={}
def put(a):
    global D
    o=len(D); D+=a.tobytes(); D+=b'\0'*(-len(D)%4); return o
for f in (pm,pf):
    d=json.load(open(f)); M.update(d['mesh']); B.update(d['body'])
for n,m in sorted(M.items()):
    p=np.array(m['p']); k=len(p); P=np.zeros((k,4),np.int16); P[:,:3]=np.round(p*8192); P[:,3]=m['c']; N=np.zeros((k,4),np.int8); q=np.array(m['n']); N[:,:3]=np.round(q/np.linalg.norm(q,axis=1,keepdims=True)*127); S=np.zeros((k,4),np.uint8); S[:,:2]=m['j']; S[:,2]=np.round(np.array(m['w'])*255); S[:,3]=np.round(np.array(m['a'])*255); I=np.array(m['i'],np.uint16).reshape(-1)
    H[n]=dict(n=k,p=put(P),N=put(N),s=put(S),i=put(I),t=len(I))
mo=json.load(open(mv)); R={}
for k,r in mo['rows'].items(): R[k]=dict(p=put(np.array(np.round(np.array(r['p'])*8192),np.int16)),q=put(np.array(r['q'],np.int16)))
j=json.dumps(dict(mesh=H,body=B,clips=mo['clips'],parent=mo['parent'],seat=mo['seat'],rows=R),separators=(',',':')).encode(); j+=b' '*(-len(j)%4)
open(out,'wb').write(struct.pack('<I',len(j))+j+D); print(out,len(D)+len(j)+4,'bytes; frames',sum(c['n'] for c in mo['clips']))
