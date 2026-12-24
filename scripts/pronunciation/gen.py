import json,sys,os,subprocess,numpy as np,re
from tts import *

OV={k:v.split() for k,v in {'invalid':'IH0 N V AE1 L AH0 D','relay':'R IH0 L EY1','export':'EH0 K S P AO1 R T','overlook':'OW2 V ER0 L UH1 K','conversely':'K AH0 N V ER1 S L IY0','presenter':'P R IH0 Z EH1 N T ER0','subject':'S AH1 B JH EH0 K T','buffet':'B AH0 F EY1','detach':'D IH0 T AE1 CH','record':'R EH1 K ER0 D','recess':'R IY1 S EH0 S','converse':'K AH0 N V ER1 S','affix':'AH0 F IH1 K S','annotated':'AE1 N AH0 T EY2 T AH0 D','involuntarily':'IH0 N V AA2 L AH0 N T EH1 R AH0 L IY0','résumé':'R EH1 Z AH0 M EY2'}.items()}
P=json.load(open('pick.json')); P.update(OV)
def fnv(s):
    h=0x811c9dc5
    for b in s.encode(): h=((h^b)*0x01000193)&0xffffffff
    return '%08x'%h
def key(t): return re.sub(r'[.!?,;:\s]+$','',t).lower()
if __name__=='__main__':
    part,n=int(sys.argv[1]),int(sys.argv[2]); T=json.load(open('texts.json')); L=[w for w,_ in T['W']]+T['X']+(T['ex'] if len(sys.argv)>3 else [])
    s=session(1); log=open(f'gen{part}.jsonl','a'); os.makedirs('mp3',exist_ok=True)
    for i,t in enumerate(L):
        if i%n!=part: continue
        k=key(t); f=f'mp3/{fnv(k)}.mp3'
        if os.path.exists(f): continue
        p=phon(t,P); a=trim(synth(s,p))
        subprocess.run(['ffmpeg','-y','-loglevel','error','-f','f32le','-ar','24000','-ac','1','-i','-','-c:a','libmp3lame','-b:a','32k','-write_xing','0','-id3v2_version','0',f],input=a.astype(np.float32).tobytes(),check=True)
        log.write(json.dumps([t,p,round(len(a)/24000,2)],ensure_ascii=False)+'\n'); log.flush()
