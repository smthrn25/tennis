# audio/crowd_*.mp3 (the audience of the human edition): python3 -I tools/crowd_audio.py <folder with the Freesound previews, <id>.mp3> <out folder>
# Every piece is cut out of real recordings (all CC0, see README), made as loud as the others, thickened to a bigger crowd where one take was
# recorded by a few dozen people, and laid into two files with silence in between. Prints the table CUT for js/crowd.js: [file, start, length].
import sys,subprocess,json,numpy as np
from scipy import signal
from scipy.io import wavfile
SRC,OUT=sys.argv[1:3]; SR=44100; rng=np.random.default_rng(7); cache={}
def load(i):
    if i not in cache: cache[i]=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f'{SRC}/{i}.mp3','-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).astype(np.float64)
    return cache[i]
def rate(x,r): return signal.resample(x,int(len(x)/r)) if abs(r-1)>1e-3 else x
def bp(x,lo,hi):
    x=signal.sosfilt(signal.butter(3,lo,'hp',fs=SR,output='sos'),x); return signal.sosfilt(signal.butter(2,hi,'lp',fs=SR,output='sos'),x)
def fade(x,a,b):      # raised cosine at both ends
    x=x.copy(); n=int(a*SR); m=int(b*SR)
    if n: x[:n]*=0.5-0.5*np.cos(np.pi*np.arange(n)/n)
    if m: x[-m:]*=0.5+0.5*np.cos(np.pi*np.arange(m)/m)
    return x
def ticks(x):      # single clicks (a ball, a shutter) in a dense crowd: where the top of the spectrum jumps for a moment, take the frames around it
    f,t,Z=signal.stft(x,SR,nperseg=1024,noverlap=768); hi=np.log(np.abs(Z[f>6000]).mean(0)+1e-7); med=signal.medfilt(hi,31); bad=hi>med+0.75
    bad=np.convolve(bad,np.ones(5),'same')>0; A=np.abs(Z); ok=np.where(~bad)[0]
    for k in np.where(bad)[0]:
        q=ok[np.argsort(np.abs(ok-k))[:8]]; m=A[:,q].mean(1); Z[:,k]*=np.minimum(1,m/(A[:,k]+1e-9))
    return signal.istft(Z,SR,nperseg=1024,noverlap=768)[1][:len(x)]
def loud(x):      # the loudest 0.4 s, weighted like the ear (K-weighting, roughly: less bass, more presence)
    y=signal.sosfilt(signal.butter(2,120,'hp',fs=SR,output='sos'),x); y=y+0.6*signal.sosfilt(signal.butter(1,1700,'hp',fs=SR,output='sos'),y); n=int(0.4*SR)
    c=np.cumsum(np.concatenate([[0],y*y])); e=(c[n:]-c[:-n])/n if len(y)>n else np.array([np.mean(y*y)]); return 10*np.log10(e.max()+1e-12)
def limit(x,top=0.9):      # soft: only the tips of single claps are rounded
    k=0.62; a=np.abs(x); return np.where(a<k,x,np.sign(x)*(k+(top-k)*np.tanh((a-k)/(top-k))))
# name: (file, [(source, from, to, gain, rate, delay) ..], low cut, high cut, fade in, fade out, level in dB, options)
A,B='a','b'
def T(*q): return [(s,a,b,*(list(r)+[1,1,0][len(r):])) for s,a,b,*r in q]
P={
 # applause: polite (golf, a hall), then the real thing (an ATP match from the microphones over the stands; a match outside)
 'c0':(A,T((479967,.08,5.45)),160,9000,.04,.5,-24,''),'c1':(A,T((764255,.68,8.2,1),(764255,1.4,8.2,.6,.93,.25)),170,9500,.12,.7,-23,''),
 'c2':(A,T((764263,1.0,6.3,1),(764263,1.5,6.3,.8,1.07,.1)),170,8500,.1,.6,-25,'n'),
 'b0':(A,T((114052,287.36,293.8)),170,11000,.06,1.2,-19,'t'),'b1':(A,T((114052,193.86,198.5)),170,11000,.12,1.1,-19,'t'),'b2':(A,T((114052,122.75,127.78)),170,11000,.3,1.0,-19,'t'),
 'b3':(A,T((490341,20.3,29.6)),190,12000,.1,1.3,-19,'t'),
 # the breath, the "oh!": quick ones for what happens in a rally
 'o0':(A,T((764311,.72,2.0,1),(764314,.6,1.9,.8,.94,.03)),190,8500,.02,.35,-19,''),'o1':(A,T((764312,.7,1.9,1),(764315,.55,1.9,.8,1.05,.02)),190,8500,.02,.35,-19,''),
 'o2':(A,T((764313,.72,2.2,1),(764312,.7,1.9,.7,.92,.05)),190,8500,.02,.4,-19,''),'o3':(A,T((764315,.55,1.9,1),(764311,.72,2.0,.7,.9,.04)),190,8500,.02,.35,-19,''),
 'o4':(A,T((764319,.46,3.1,1),(764319,.46,3.1,.7,.93,.05)),190,8000,.03,.6,-19,''),'o5':(A,T((764320,.82,3.1,1),(764320,.82,3.1,.7,1.07,.04)),190,8000,.03,.6,-19,''),
 # "ohhh": so near. The first is from the ATP match, the last from a full ice hockey arena
 'h0':(A,T((114052,90.2,92.47)),210,9000,.12,.3,-20,'t'),'h1':(A,T((764325,3.0,6.4,1),(764328,2.8,6.4,.8,.95,.06)),180,8000,.12,.9,-19,''),'h2':(A,T((764324,1.02,4.2,1),(764321,.95,4.4,.8,.96,.1)),180,7500,.12,1.0,-22,'n'),
 'h3':(A,T((577098,1.86,5.3)),150,9000,.1,1.3,-19,'t'),
 # yes!
 'y0':(A,T((764274,.0,2.92,1),(764274,.0,2.92,.7,.94,.06)),190,9000,.03,.6,-19,''),
 'w0':(B,T((764271,.45,3.7,1),(764271,.45,3.7,.8,.92,.05),(764301,2.95,6.2,.6,1.04,.1)),180,9000,.05,.7,-18,''),
 'e0':(B,T((764272,.5,8.1,1),(764272,.5,8.1,.7,.94,.12)),180,10000,.08,1.0,-18,''),
 'e1':(B,T((764259,.78,11.4,1),(764257,.5,11.2,.6,1.03,.1)),180,10000,.1,1.6,-18,''),
 'e2':(B,T((764273,.9,8.6,1),(764327,5.9,13.6,.8,.96,.1)),190,9000,.25,2.0,-19,''),
 'r0':(B,T((698265,.0,12.6)),170,11000,.12,3.5,-18,''),
 'q0':(B,T((763915,.95,4.6)),500,9000,.15,1.0,-22,''),'q1':(B,T((763915,8.6,12.9)),500,9000,.15,1.0,-22,''),
 # a rally that will not end: the voice goes up. And talk after something nobody expected
 'u0':(B,T((764326,.5,3.55,1),(764325,1.0,3.3,.7,.94,.5)),180,7500,.5,.35,-21,''),'g0':(B,T((764309,.62,7.2,1)),190,7500,.05,1.8,-21,''),
}
# claps together (a review): single ones, a handful of takes laid over each other so that it is a stand and not a room
S1=[26.235,26.875,27.53,28.19,28.81,29.42,30.03,30.63,31.23]
def norm(x,db): return limit(x*10**((db+7-loud(x))/20))
files={A:[np.zeros(int(.3*SR))],B:[np.zeros(int(.3*SR))]}; pos={A:.3,B:.3}; cut={}
def put(n,f,x):
    cut[n]=[f,round(pos[f],3),round(len(x)/SR,3)]; gap=np.zeros(int(.22*SR)); files[f]+=[x,gap]; pos[f]+=(len(x)+len(gap))/SR
for n,(f,L,lo,hi,fi,fo,db,o) in P.items():
    N=0; parts=[]
    for s,a,b,g,r,d in L:
        x=load(s)[int(a*SR):int(b*SR)]
        if 't' in o: x=ticks(x)
        x=rate(x,r); x=x/(np.sqrt(np.mean(x*x))+1e-9); x=fade(x,.02,.08); parts.append((int(d*SR),x*g)); N=max(N,int(d*SR)+len(x))
    y=np.zeros(N)
    for d,x in parts: y[d:d+len(x)]+=x
    y=bp(y,lo,hi)
    if 'n' in o:      # quiet takes: what lies under them is taken out (spectral floor)
        F,TT,Z=signal.stft(y,SR,nperseg=2048,noverlap=1536); M=np.abs(Z); fl=np.quantile(M,.06,axis=1,keepdims=True)*1.3; Z*=np.clip((M-fl)/(M+1e-9),.12,1); y=signal.istft(Z,SR,nperseg=2048,noverlap=1536)[1][:N]
    put(n,f,norm(fade(y,fi,fo),db))
x=load(488472)
for k in range(8):
    y=np.zeros(int(.5*SR))
    for q in range(5):
        t=S1[(k*3+q*2)%9]; z=rate(x[int((t-.012)*SR):int((t+.42)*SR)],1+rng.uniform(-.07,.07)); z=z/np.abs(z).max(); d=int(abs(rng.normal(0,.016))*SR) if q else 0; z=z[:len(y)-d]; y[d:d+len(z)]+=z*(1 if q<2 else .75)
    put(f'k{k}',A,norm(fade(bp(y,170,9000),.002,.16),-20))
for f in files:
    y=np.concatenate(files[f]); wavfile.write(f'{OUT}/crowd_{f}.wav',SR,(np.clip(y,-1,1)*32767).astype(np.int16)); subprocess.run(['ffmpeg','-v','error','-y','-i',f'{OUT}/crowd_{f}.wav','-ac','1','-codec:a','libmp3lame','-b:a','96k',f'{OUT}/crowd_{f}.mp3'],check=True)
# the bed: people talking, far away. Two rooms full of people and the hall of the ATP match between two points, made into a loop
def loop(x,n,c):
    y=x[:n+c].copy(); w=np.sin(np.linspace(0,np.pi/2,c)); y[:c]=y[:c]*w+x[n:n+c]*w[::-1]; return y[:n]
n=int(16*SR); c=int(1.6*SR); q=lambda i,a,lo,hi:(lambda z:z/np.sqrt(np.mean(z*z)))(bp(ticks(load(i)[int(a*SR):int(a*SR)+n+c]),lo,hi))
y=1.0*q(764346,1.95,190,3200)+.75*rate(q(764345,1.2,190,3000),1)+.7*q(114052,200.2,210,5200)+.55*q(114052,246.4,210,5200); y=loop(y,n,c); y*=10**((-19-loud(y))/20); y=np.concatenate([y[-int(.1*SR):],y,y[:int(.3*SR)]])      # (the loop runs from 0.1 s on)
wavfile.write(f'{OUT}/crowd_bed.wav',SR,(limit(y)*32767).astype(np.int16)); subprocess.run(['ffmpeg','-v','error','-y','-i',f'{OUT}/crowd_bed.wav','-ac','1','-codec:a','libmp3lame','-b:a','72k',f'{OUT}/crowd_bed.mp3'],check=True)
print('export const CUT = '+json.dumps(cut).replace('"',"'")+';'); print({f:round(pos[f],1) for f in pos},file=sys.stderr)
