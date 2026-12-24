import json,re
from tts import CMU,bk
from gen import P
T=json.load(open('texts.json')); toks=set()
for t in [w for w,_ in T['W']]+T['X']+T['ex']: toks|=set(re.findall(r"[a-zé]+(?:'[a-z]+)*",t.lower().replace('’',"'")))
E=[('aɪɚ','AY ER'),('aɪə','AY AH'),('aɪ','AY'),('aʊ','AW'),('eɪ','EY'),('oʊ','OW'),('ɔɪ','OY'),('dʒ','JH'),('tʃ','CH'),('ɜː','ER'),('ɚ','ER'),('əl','AH L'),('n̩','AH N'),('ɑːɹ','AA R'),('ɔːɹ','AO R'),('ɪɹ','IH R'),('ɛɹ','EH R'),('ʊɹ','UH R'),('iː','IY'),('uː','UW'),('ɑː','AA'),('ɔː','AO'),('i','IY'),('u','UW'),('ɾ','T'),('ɐ','AH'),('ᵻ','IH'),('ə','AH'),('ʌ','AH'),('æ','AE'),('ɛ','EH'),('ɪ','IH'),('ɔ','AO'),('ʊ','UH'),('o','OW'),('b','B'),('d','D'),('ð','DH'),('f','F'),('ɡ','G'),('h','HH'),('j','Y'),('k','K'),('l','L'),('m','M'),('n','N'),('ŋ','NG'),('p','P'),('ɹ','R'),('r','R'),('s','S'),('ʃ','SH'),('t','T'),('θ','TH'),('v','V'),('w','W'),('z','Z'),('ʒ','ZH'),('ʔ','T'),('e','EH'),('a','AA')]
VW={'AA','AE','AH','AO','AW','AY','EH','ER','EY','IH','IY','OW','OY','UH','UW'}
def es(t):
    s=bk.phonemize([t],strip=True)[0]; s=re.sub(r'\([a-z-]+\)','',s).replace(' ',''); out=[];st='0';i=0
    while i<len(s):
        if s[i]=='ˈ': st='1';i+=1;continue
        if s[i]=='ˌ': st='2';i+=1;continue
        for a,b in E:
            if s.startswith(a,i):
                for k,x in enumerate(b.split()):
                    if x in VW: out.append(x+(st)); st='0'
                    else: out.append(x)
                i+=len(a);break
        else: i+=1
    return out
D={};miss=[]
fw={'to':'T UW1|T IH0|T AH0','a':'AH0|EY1','the':'DH AH0|DH IY0','of':'AH1 V|AH0 V','and':'AH0 N D|AE1 N D|AH0 N','for':'F AO1 R|F ER0','from':'F R AH1 M|F ER0 M','with':'W IH1 DH|W IH1 TH'}
for w in sorted(toks):
    if w in fw: D[w]=fw[w]; continue
    if w in CMU:
        vs=[P[w]]+[v for v in CMU[w] if v!=P[w]] if w in P else CMU[w]
        # 강세가 다른 변이형은 품사가 다른 경우라 소리도 함께 받아 준다
        seen=[];[seen.append(x) for x in (re.sub('2','2',' '.join(v)) for v in vs) if x not in seen]; D[w]='|'.join(seen[:4])
    else: D[w]=' '.join(es(w)); miss.append((w,D[w]))
json.dump(D,open('pron-dict.json','w'),separators=(',',':'),ensure_ascii=False)
import os,gzip;print(len(D),os.path.getsize('pron-dict.json'),len(gzip.compress(open('pron-dict.json','rb').read())));print(len(miss));print(miss)
