import json,io,sys,time,numpy as np,pyarrow.parquet as pq,soundfile as sf,re
from scipy.stats import pearsonr,spearmanr
which=sys.argv[1]; N=int(sys.argv[2])
A2G={'AA':'ɑ','AE':'æ','AH':'ʌ','AO':'ɔ','AW':'aʊ','AY':'aɪ','B':'b','CH':'t͡ʃ','D':'d','DH':'ð','EH':'ɛ','ER':'ɚ','EY':'eɪ','F':'f','G':'ɡ','HH':'h','IH':'ɪ','IY':'i','JH':'d͡ʒ','K':'k','L':'l','M':'m','N':'n','NG':'ŋ','OW':'oʊ','OY':'ɔɪ','P':'p','R':'ɹ','S':'s','SH':'ʃ','T':'t','TH':'θ','UH':'ʊ','UW':'u','V':'v','W':'w','Y':'j','Z':'z','ZH':'ʒ','AX':'ə'}
if which.startswith('g/') or which.endswith('.onnx'):
    import onnxruntime as o
    so=o.SessionOptions(); so.intra_op_num_threads=4
    s=o.InferenceSession(which,so); V=json.load(open('g/vocab.json')); 
    if 'hub' in which: V=json.load(open('hubert-base-phoneme-en/vocab.json'))
    inp=s.get_inputs()[0].name
    run=lambda x:s.run(None,{inp:x[None].astype(np.float32)})[0][0]
else:
    import torch; from transformers import AutoModelForCTC
    m=AutoModelForCTC.from_pretrained(which).eval(); V=json.load(open(which+'/vocab.json'))
    def run(x):
        with torch.no_grad(): return m(torch.tensor(x[None],dtype=torch.float32)).logits[0].numpy()
blank=V.get('[PAD]',V.get('<pad>'))
arpa='AA' in V
def ids(p):
    b=re.sub(r'\d','',p); 
    if b not in A2G: return None
    if arpa: return V.get(b)
    if b=='AH' and p.endswith('0'): return V['ə']
    if which.startswith('wav'): 
        t={'ɹ':'ɹ','ɚ':'ɚ','ɔ':'ɔː','ɑ':'ɑː','u':'uː','d͡ʒ':'dʒ','t͡ʃ':'tʃ','ɛ':'ɛ'}.get(A2G[b],A2G[b])
        return V[t]
    return V[A2G[b]]
def lsm(z): z=z-z.max(-1,keepdims=True); return z-np.log(np.exp(z).sum(-1,keepdims=True))
def viterbi(lp,seq):
    S=[blank]; 
    for q in seq: S+= [q,blank]
    T,L=len(lp),len(S); D=np.full((T,L),-1e9); B=np.zeros((T,L),int); D[0,0]=lp[0,S[0]]; D[0,1]=lp[0,S[1]]
    e=lp[:,S]
    for t in range(1,T):
        for j in range(L):
            c=[D[t-1,j]]+([D[t-1,j-1]] if j>0 else [])+([D[t-1,j-2]] if j>1 and j%2==1 and S[j]!=S[j-2] else [])
            k=int(np.argmax(c)); D[t,j]=c[k]+e[t,j]; B[t,j]=k
    j=L-1 if D[-1,L-1]>D[-1,L-2] else L-2; path=[]
    for t in range(T-1,-1,-1): path.append(j); j-=B[t,j]
    return path[::-1]
def ctc_batch(lp,seqs):  # same-length seqs -> (n,) logp
    seqs=np.array(seqs); n,L=seqs.shape; T=len(lp); S=np.full((n,2*L+1),blank); S[:,1::2]=seqs
    p=np.exp(lp); K=2*L+1; a=np.zeros((n,K)); a[:,0]=p[0,S[:,0]]; a[:,1]=p[0,S[:,1]] if K>1 else 0
    same=np.zeros((n,K),bool); same[:,2:]=S[:,2:]==S[:,:-2]; lg=np.zeros(n)
    c=a.sum(1); a/=c[:,None]; lg+=np.log(c)
    for t in range(1,T):
        b=a.copy(); b[:,1:]+=a[:,:-1]; x=np.zeros_like(a); x[:,2:]=a[:,:-2]; x[same]=0; b+=x; a=b*p[t,S]
        c=a.sum(1)+1e-300; a/=c[:,None]; lg+=np.log(c)
    f=a[:,-1]+(a[:,-2] if K>1 else 0); return lg+np.log(f+1e-300)
if __name__=='__main__':
    tb=pq.read_table('so_test.parquet').take(list(range(0,2500,2500//N))).to_pylist(); P=[];Y=[];W=[];WY=[]; tm=0;dur=0
    phs=[i for k,i in V.items() if i!=blank and k not in('|','[UNK]','<unk>','<s>','</s>') and k[0] not in 'ˈˌ']
    for r in tb:
        x,sr=sf.read(io.BytesIO(r['audio']['bytes'])); x=(x-x.mean())/(x.std()+1e-7); t0=time.time(); lp=lsm(run(x)); tm+=time.time()-t0; dur+=len(x)/sr
        words=[]; ok=True
        for w in r['words']:
            q=[ids(p) for p in w['phones']]
            if None in q: ok=False;break
            words.append((q,w))
        if not ok or len(lp)<20: continue
        path=viterbi(lp,[a for q,_ in words for a in q]); path=np.array(path); k=0
        for q,w in words:
            lo,hi=2*k+1,2*(k+len(q))-1; k+=len(q); f=np.where((path>=lo)&(path<=hi))[0]
            if len(f)==0: continue
            a,b=max(0,f[0]-2),min(len(lp),f[-1]+3); seg=lp[a:b]
            if len(seg)<len(q)*1: continue
            sc=[]
            for i in range(len(q)):
                alt=ctc_batch(seg,[q[:i]+[z]+q[i+1:] for z in phs]); 
                dl=ctc_batch(seg,[q[:i]+q[i+1:]])[0] if len(q)>1 else -1e9
                tgt=alt[phs.index(q[i])]; m0=max(alt.max(),dl); den=m0+np.log(np.exp(alt-m0).sum()+np.exp(dl-m0)); sc.append(tgt-den)
            P+=sc; Y+=w['phones-accuracy']; W.append(np.mean(np.clip(sc,-8,0))); WY.append(w['accuracy'])
    P,Y,W,WY=map(np.array,(P,Y,W,WY)); bad=Y<0.5+0.5
    r=np.argsort(np.argsort(P)); n1=(~bad).sum(); n0=bad.sum(); auc=(r[~bad].sum()-n1*(n1-1)/2)/(n1*n0)
    print(which,'phones',len(P),'bad',n0,'AUC %.3f'%auc,'phonePCC %.3f'%pearsonr(np.clip(P,-8,0),Y)[0],'wordPCC %.3f'%pearsonr(W,WY)[0],'spear %.3f'%spearmanr(W,WY)[0],'rtf %.3f'%(tm/dur)); np.savez('b_'+re.sub(r'\W','_',which),P=P,Y=Y,W=W,WY=WY)
