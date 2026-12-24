import sys,json,numpy as np,soundfile as sf,re,onnxruntime as o
from scipy.signal import resample_poly
s=o.InferenceSession('hub_q4.onnx'); V={v:k for k,v in json.load(open('hubert-base-phoneme-en/vocab.json')).items()}
def rec(a,sr):
    x=resample_poly(a,2,3) if sr==24000 else a; x=np.concatenate([np.zeros(3200),x,np.zeros(3200)]); x=(x-x.mean())/(x.std()+1e-7); i=s.run(None,{'input_values':x[None].astype(np.float32)})[0][0].argmax(-1); out=[];p=-1
    for k in i:
        if k!=p and k in V and k not in(39,40): out.append(V[k])
        p=k
    return out
if __name__=='__main__':
    for f in sys.argv[1:]: a,sr=sf.read(f); print(f,' '.join(rec(a,sr)))
