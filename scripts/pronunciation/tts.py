import json,re,sys,os,numpy as np,subprocess,time
import espeakng_loader,phonemizer
from phonemizer.backend.espeak.wrapper import EspeakWrapper
EspeakWrapper.set_library(espeakng_loader.get_library_path()); EspeakWrapper.set_data_path(espeakng_loader.get_data_path())
import onnxruntime as o
from phonemizer.backend import EspeakBackend
bk=EspeakBackend('en-us',with_stress=True,preserve_punctuation=True)
V=json.load(open('ktok.json'))['model']['vocab']
style=np.fromfile('af_heart.bin',dtype=np.float32).reshape(-1,1,256)
CMU={}
for l in open('cmudict.dict',encoding='latin1'):
    l=l.split('#')[0].split()
    if l: CMU.setdefault(re.sub(r'\(\d\)$','',l[0]),[]).append(l[1:])
M={'AA':'ɑ','AE':'æ','AH':'ʌ','AO':'ɔ','AW':'W','AY':'I','B':'b','CH':'ʧ','D':'d','DH':'ð','EH':'ɛ','ER':'ɜɹ','EY':'A','F':'f','G':'ɡ','HH':'h','IH':'ɪ','IY':'i','JH':'ʤ','K':'k','L':'l','M':'m','N':'n','NG':'ŋ','OW':'O','OY':'Y','P':'p','R':'ɹ','S':'s','SH':'ʃ','T':'t','TH':'θ','UH':'ʊ','UW':'u','V':'v','W':'w','Y':'j','Z':'z','ZH':'ʒ'}
isV=lambda p:p[-1].isdigit()
def cmu2k(ph):
    out=''
    for i,p in enumerate(ph):
        b=p.rstrip('012'); s=p[-1] if isV(p) else ''
        x={'AH':'ə','ER':'əɹ'}.get(b,M[b]) if s=='0' else M[b]
        if b=='T' and i>0 and i+1<len(ph) and (isV(ph[i-1]) or ph[i-1]=='R') and isV(ph[i+1]) and ph[i+1][-1]=='0' and not(i+2<len(ph) and ph[i+1]=='AH0' and ph[i+2]=='N'): x='T'
        out+={'1':'ˈ','2':'ˌ'}.get(s,'')+x
    return out
E2=[('ʔˌn̩','ʔn'),('n̩','ᵊn'),('ʔn','tᵊn'),('aɪɚ','Iəɹ'),('aɪə','Iə'),('aɪ','I'),('aʊ','W'),('eɪ','A'),('oʊ','O'),('ɔɪ','Y'),('dʒ','ʤ'),('tʃ','ʧ'),('ɜːɹ','ɜɹ'),('ɜː','ɜɹ'),('ɚɹ','əɹ'),('ɚ','əɹ'),('əl','ᵊl'),('ɾ','T'),('ɐ','ə'),('ᵻ','ɪ'),('iə','iə'),('r','ɹ'),('ː',''),('ʔ','t'),('x','k'),('o','ɔ'),('e','ɛ')]
def esp(t):
    s=bk.phonemize([t],strip=True)[0]; s=re.sub(r'\([a-z-]+\)','',s)
    for a,b in E2: s=s.replace(a,b)
    return s
def phon(t,over={}):
    k=t.lower()
    if k in over: return cmu2k(over[k])
    if k in CMU: return cmu2k(CMU[k][0])
    if '-' in k and all(x in CMU for x in k.split('-')) and len(k.split('-'))==2:
        a,b=[CMU[x][0] for x in k.split('-')]; return cmu2k(a)+' '+cmu2k([p.replace('1','2') for p in b])
    return esp(t)
def session(n=4):
    so=o.SessionOptions(); so.intra_op_num_threads=n; return o.InferenceSession('kok.onnx',so)
def synth(s,ph,speed=0.95):
    ids=[V[c] for c in ph if c in V][:508]
    a=s.run(None,{'input_ids':np.array([[0]+ids+[0]],dtype=np.int64),'style':style[min(len(ids),509)],'speed':np.array([speed],dtype=np.float32)})[0].reshape(-1)
    return a
def trim(a,thr=0.012):
    e=np.abs(a); w=240; m=np.array([e[i:i+w].max() for i in range(0,len(e)-w,w)])
    i=np.where(m>thr*max(1e-6,m.max())*1.0)[0]
    if not len(i): return a
    s=max(0,i[0]*w-960); f=min(len(a),i[-1]*w+w+2400); a=a[s:f].copy(); n=240
    a[:n]*=np.linspace(0,1,n); a[-1200:]*=np.linspace(1,0,1200); return a*(0.89/np.abs(a).max())
if __name__=='__main__':
    import soundfile as sf
    s=session(); T=time.time(); d=0
    for t in ['negotiate','itinerary','comply with','résumé','a series of','work','fault','complimentary','The manager carefully reviewed the quarterly report before Friday.']:
        p=phon(t); a=trim(synth(s,p)); d+=len(a)/24000; sf.write('wav/'+t[:20].replace(' ','_')+'.wav',a,24000); print(t,p,round(len(a)/24000,2))
    print('rtf',(time.time()-T)/d)
