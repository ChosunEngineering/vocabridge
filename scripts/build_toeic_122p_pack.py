#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
VocaBridge v11.8.0 — 『토익 영단어』 122쪽 PDF 전수 추출 → shared/toeic-122p-pack.json

사용:
  python3 scripts/build_toeic_122p_pack.py --pdf "attachments/2026-12-21/토익 영단어-....pdf" --out shared/toeic-122p-pack.json
  python3 scripts/build_toeic_122p_pack.py --verify --out shared/toeic-122p-pack.json

의존성: PyMuPDF (pymupdf / fitz)
"""
import argparse, glob, hashlib, json, os, re, sys
from collections import Counter, defaultdict, OrderedDict
import fitz


# ---------- text helpers ----------
def clean_text(s):
    if not s: return ''
    s=s.replace('\u00a0',' ').replace('\u200b','')
    s=re.sub(r'[ \t]+',' ',s)
    s=s.strip()
    if s in ('ㅡ','-','—','–','//'): return ''
    return s

def is_hangul(ch):
    return '\uac00' <= ch <= '\ud7a3' or '\u3131' <= ch <= '\u318e'

def clean_join(parts):
    parts=[p for p in (parts or []) if p and p.strip()]
    if not parts: return ''
    out=parts[0]
    for t in parts[1:]:
        a=out; b=t
        prev_ns=a.rstrip()[-1:] or ''
        next_ns=b.lstrip()[:1] or ''
        needs_space=False
        if a.endswith(' ') or b.startswith(' '):
            needs_space=True
        elif (is_hangul(prev_ns) and next_ns.isascii() and next_ns.isalnum()) or \
             (prev_ns.isascii() and prev_ns.isalnum() and is_hangul(next_ns)):
            needs_space=True
        elif prev_ns.isascii() and prev_ns.isalnum() and next_ns.isascii() and next_ns.isalnum():
            needs_space=True
        elif prev_ns.isascii() and prev_ns.isalnum() and next_ns in '($#@':
            needs_space=True
        elif is_hangul(prev_ns) and prev_ns in '다요' and is_hangul(next_ns):
            needs_space=True
        elif prev_ns in ',)]}' and (next_ns.isalnum() or is_hangul(next_ns)):
            needs_space=True
        elif prev_ns in '.,?!;:"\')]}' and (next_ns.isalnum() or is_hangul(next_ns)):
            needs_space=True
        elif next_ns in '=→+' :
            needs_space=True
        elif re.match(r'^(\d+\)|[①②③④⑤⑥⑦⑧⑨⑩]|[-•·▶※]|n\)|v\)|a\)|ad\)|prep\)|conj\)|\(|전치사|접속사|명사|동사|형용사|부사)', b.lstrip()):
            needs_space=True
        if needs_space:
            out=a.rstrip()+' '+b.lstrip()
        else:
            out=a+b
    out=re.sub(r'[ \t]+',' ',out).strip()
    return out

def split_example(raw):
    """Return (exampleEn, exampleKo) from a mixed cell string."""
    s=clean_text(raw)
    if not s: return '',''
    # drop leading markers
    s=re.sub(r'^→\s*','',s)
    # find first Hangul
    idx=None
    for i,ch in enumerate(s):
        if is_hangul(ch):
            idx=i; break
    if idx is None:
        # no Korean: check if starts with Korean punctuation etc.
        return s,''
    en=s[:idx].strip(' :;,.-')
    ko=s[idx:].strip()
    # if Hangul appears at start -> all Korean
    if idx==0 or not re.search(r'[A-Za-z]', en):
        return '', s
    ko=re.sub(r'^[:;\-]\s*','',ko)
    return en.strip(), ko.strip()

# ---------- PDF structural parsing ----------
class PdfParser:
    def __init__(self, pdf_path):
        self.doc=fitz.open(pdf_path)

    def raw_lines(self, p):
        d=p.get_text("rawdict"); out=[]
        for b in d["blocks"]:
            if b["type"]!=0: continue
            for l in b["lines"]:
                chars=[c for s in l["spans"] for c in s["chars"]]
                if not chars: continue
                if not "".join(c["c"] for c in chars).strip(): continue
                out.append(dict(chars=chars, y0=l["bbox"][1], y1=l["bbox"][3], x0=l["bbox"][0], x1=l["bbox"][2]))
        return out

    def split_line_smart(self, line, col_starts, force_boundaries=None):
        """Split a PDF line into per-column segments. col_starts: list of column left x0."""
        bounds=[s-1.5 for s in col_starts[1:]]
        force=set(force_boundaries or [])
        chars=line['chars']
        x_first=chars[0]['bbox'][0]
        cur_col=0
        for i,s in enumerate(col_starts):
            if x_first >= s-1.5: cur_col=i
        runs=[]; cur=[chars[0]]; prev=chars[0]
        prev_ns_x1 = chars[0]['bbox'][2] if chars[0]['c'].strip() else None
        prev_ns_c = chars[0]['c'] if chars[0]['c'].strip() else ''
        for c in chars[1:]:
            x0=c['bbox'][0]
            split_here=False
            steps=0
            while cur_col+steps < len(bounds) and x0 >= bounds[cur_col+steps]:
                base = prev_ns_x1 if prev_ns_x1 is not None else prev['bbox'][2]
                gap = x0 - base
                pc = prev_ns_c if prev_ns_c else prev['c']; nc = c['c']
                ok=False
                if (cur_col+steps) in force:
                    ok=True
                elif gap >= 1.2:
                    ok=True
                elif pc.isdigit() and nc.isalpha() and gap >= 0.5:
                    ok=True
                elif is_hangul(pc) != is_hangul(nc) and (is_hangul(pc) or is_hangul(nc)):
                    if (pc.isalnum() or nc.isalnum() or is_hangul(pc) or is_hangul(nc)) and not (pc in '()[]{}' or nc in '()[]{}'):
                        ok=True
                elif nc in '~=' and (pc.isascii() and pc.isalnum()):
                    ok=True
                if ok:
                    split_here=True
                    break
                steps+=1
            if split_here:
                runs.append((cur_col, cur))
                cur_col=cur_col+steps+1
                cur=[c]
            else:
                cur.append(c)
            if c['c'].strip():
                prev_ns_x1 = c['bbox'][2]; prev_ns_c = c['c']
            prev=c
        runs.append((cur_col, cur))
        segs={}
        for ci,cs in runs:
            t="".join(c['c'] for c in cs)
            if t.strip():
                segs[ci]=segs.get(ci,'')+t
        return segs

    def split_line_force_day(self, line, day_no_bound):
        """Group B: force split at day/No boundary (day col overflows into No col)."""
        left=[]; right=[]
        for c in line['chars']:
            if c['bbox'][0] >= day_no_bound: right.append(c)
            else: left.append(c)
        return "".join(c['c'] for c in left), "".join(c['c'] for c in right)

    def row_groups(self, p, ymin):
        d=p.get_text("rawdict")
        bl=[]
        for b in d["blocks"]:
            if b["type"]!=0: continue
            x0,y0,x1,y1=b["bbox"]
            if y1 < ymin: continue
            if y0 > 782: continue
            bl.append(b)
        bl.sort(key=lambda b:(b["bbox"][1], b["bbox"][0]))
        groups=[]
        for b in bl:
            x0,y0,x1,y1=b["bbox"]
            hit=None
            for g in groups:
                gy0,gy1=g["bbox"][1],g["bbox"][3]
                ov=min(y1,gy1)-max(y0,gy0)
                if ov>0.6 or (y0>=gy0-1.0 and y1<=gy1+1.0) or (gy0>=y0-1.0 and gy1<=y1+1.0):
                    hit=g; break
            if hit:
                hit["blocks"].append(b); hb=hit["bbox"]
                hit["bbox"]=(min(hb[0],x0),min(hb[1],y0),max(hb[2],x1),max(hb[3],y1))
            else:
                groups.append(dict(blocks=[b], bbox=(x0,y0,x1,y1)))
        groups.sort(key=lambda g:g["bbox"][1])
        return groups


    def parse_page_B(self, pg, ymin=58.5):
        """Special parser for Group B (day21~23): day/No forced split; other columns assigned by line x0 (handles overflow)."""
        starts=[51.5, 88.4, 104.5, 185.6, 275.9, 380.7, 441.7]
        bounds=[s-1.5 for s in starts[1:]]  # 86.9,103.0,184.1,274.4,379.2,440.2
        p=self.doc[pg]
        groups=self.row_groups(p, ymin)
        rows=[]
        for g in groups:
            colparts=defaultdict(list)
            for b in g["blocks"]:
                for l in b["lines"]:
                    cs=[c for s in l["spans"] for c in s["chars"]]
                    if not cs: continue
                    txt="".join(c['c'] for c in cs)
                    if not txt.strip(): continue
                    # split day / No at 86.9
                    left=[]; right=[]
                    for c in cs:
                        if c['bbox'][0] >= bounds[0]: right.append(c)
                        else: left.append(c)
                    if left:
                        colparts[0].append((l['bbox'][1], "".join(c['c'] for c in left)))
                    if right:
                        rx0=right[0]['bbox'][0]
                        # determine column among 1..6 by rx0
                        ci=1
                        for k in range(1,7):
                            if rx0 >= starts[k]-1.5: ci=k
                        colparts[ci].append((l['bbox'][1], "".join(c['c'] for c in right)))
            row={}
            for ci, items in colparts.items():
                items.sort(key=lambda x:x[0])
                row[ci]=clean_join([t for _,t in items])
            row['_bbox']=g['bbox']
            rows.append(row)
        return rows

    def parse_page(self, pg, col_starts, ymin=58.5, split_rows_by_col=None, row_thr=5.5, force_day=False, force_boundaries=None):
        """Return list of rows; each row is dict col_idx -> cleaned text + '_bbox'"""
        p=self.doc[pg]
        groups=self.row_groups(p, ymin)
        rows=[]
        for g in groups:
            lines=[]
            for b in g["blocks"]:
                for l in b["lines"]:
                    cs=[c for s in l["spans"] for c in s["chars"]]
                    if not cs: continue
                    if not "".join(c['c'] for c in cs).strip(): continue
                    lines.append(dict(chars=cs, y0=l["bbox"][1], y1=l["bbox"][3]))
            if not lines: continue
            # optional split of merged row group by anchor column clusters
            subrows=[lines]
            if split_rows_by_col is not None:
                acol=split_rows_by_col
                acol_start=col_starts[acol]
                nxt = col_starts[acol+1]-1.5 if acol+1<len(col_starts) else 1e9
                anchor_lines=sorted([ln for ln in lines if acol_start-2 <= ln['chars'][0]['bbox'][0] < nxt-1.0], key=lambda l:l['y0'])
                clusters=[]
                for ln in anchor_lines:
                    if not clusters or ln['y0']-clusters[-1]['last']>row_thr:
                        clusters.append(dict(lines=[ln], last=ln['y0']))
                    else:
                        clusters[-1]['lines'].append(ln); clusters[-1]['last']=ln['y0']
                if len(clusters)>1:
                    centers=[(min(l['y0'] for l in c['lines'])+max(l['y1'] for l in c['lines']))/2 for c in clusters]
                    subrows=[[] for _ in clusters]
                    for ln in lines:
                        cy=(ln['y0']+ln['y1'])/2
                        k=min(range(len(centers)), key=lambda i:abs(centers[i]-cy))
                        subrows[k].append(ln)
            for slines in subrows:
                colparts=defaultdict(list)
                for ln in slines:
                    if force_day:
                        left,right=self.split_line_force_day(ln, col_starts[1]-1.5)
                        # left may contain chars from other columns? day col only; right starts with No then rest? split right smart for remaining cols
                        # days texts end before 86.9 normally in non-overflow rows; if right empty then day full
                        if left.strip(): colparts[0].append((ln['y0'], left))
                        if right.strip():
                            # split right into col1.. using virtual line of chars >= boundary via smart with cols starting at col1
                            segs=self.split_line_smart(dict(chars=[c for c in ln['chars'] if c['bbox'][0]>=col_starts[1]-1.5]), col_starts[1:])
                            for ci,t in segs.items(): colparts[ci+1].append((ln['y0'], t))
                    else:
                        segs=self.split_line_smart(ln, col_starts, force_boundaries)
                        for ci,t in segs.items(): colparts[ci].append((ln['y0'], t))
                row={}
                for ci, items in colparts.items():
                    items.sort(key=lambda x:x[0])
                    row[ci]=clean_join([t for _,t in items])
                # bbox
                y0=min(l['y0'] for l in slines); y1=max(l['y1'] for l in slines)
                x0=min(l['chars'][0]['bbox'][0] for l in slines); x1=max(l['chars'][-1]['bbox'][2] for l in slines)
                row['_bbox']=(x0,y0,x1,y1)
                rows.append(row)
        return rows


TOEIC122_CATEGORY = '토익 영단어 122p'

# Column layouts
COL_A  = [51.3, 61.7, 86.4, 128.8, 180.5, 273.9, 324.6, 372.6]
COL_B  = [51.5, 88.4, 104.5, 185.6, 275.9, 380.7, 441.7]
COL_C  = [52.4, 85.4, 111.2, 208.3, 301.4]
COL_D1 = [52.6, 58.1, 67.5, 71.3, 95.5, 125.8]
COL_D2 = [51.7, 60.2, 73.4, 96.0, 131.5]
COL_D3 = [50.9, 60.9, 78.3, 81.1, 116.8, 148.0]
COL_D3B= [50.9, 60.9, 77.8, 116.8, 148.0]
COL_E  = [51.4, 79.1, 139.6, 205.2]

MANUAL_MEANINGS = {
    'lawn': '잔디밭',
    'leisure': '여가, 여유',
    'librarian': '사서',
    'artifact': '유물, 인공물',
    'auditorium': '강당, 대강당',
    'cheerful': '쾌활한, 기운찬',
}


MANUAL_MEANINGS_B = {
    'welcome (2)': '1) 환영하다 2) 반가운, 환영받는',
    'a welcome addition to': '~에 반가운 추가 사항(인재)',
    'be welcome to do': '기꺼이 ~해도 좋다',
    'functional': '기능적인, 작동하는',
    'functionality': '기능성, 기능',
    'reimbursement': '상환, 변제',
    'treatment': '대우, 치료',
    'treat': '대하다, 치료하다',
    'honor (2)': '1) 영광, 명예 2) ~을 예우하다',
    'in honor of': '~을 기념하여, ~을 위해',
    'entry': '입장, 기재 사항',
    'entrance': '입구, 입장',
    "don't have the nerve to do": '~할 엄두(용기)가 나지 않다',
    "it's no use -ing": '~하는 것은 소용없다',
    "know A like the back of one's hand": 'A를 훤히 알다',
    'miserable': '비참한, 불행한',
    'pity': '유감, 동정',
    'safety drill': '안전 훈련',
    'terrific': '훌륭한, 대단한',
    'credit A with B': 'A에게 B의 공을 돌리다',
    'credit B to A': 'B를 A의 공으로 돌리다',
    'featured speaker': '주 연사',
    'overtime allowance': '초과근무 수당',
    'overtime rate': '초과근무 요율(시급)',
    'pension': '연금',
    'regional allowance': '지역 수당',
    'sheltered housing': '보호 주거 시설',
    'knock off': '(일을) 중단하다, 그만두다',
    'maternity leave': '출산 휴가',
    'nursery': '보육원, 육아실',
    'nursing': '간호, 육아',
    'chronological': '연대순의, 시간순의',
    'exhibitor': '전시자, 참가 업체',
    'flatter': '아첨하다',
    'give in': '양보하다, 굴복하다',
    'second': '두 번째의, 추가의',
    'citation': '인용, 표창',
    'commemorate': '기념하다',
    'conjunction': '접속사, 결합',
    'discriminate': '차별하다, 구별하다',
    'distort': '왜곡하다',
    'off-peak': '비수기의, 한가한 시간의',
    'sabotage': '방해하다, 파괴하다',
    'severance pay': '퇴직금',
    'spry': '민첩한, 활기찬',
    'straightforward': '솔직한, 간단한',
    'yearn': '갈망하다, 그리워하다',
}

POS_PREFIX_MAP = {
    'n': '명사 (n.)', 'v': '동사 (v.)', 'a': '형용사 (adj.)', 'ad': '부사 (adv.)',
    '전치사': '전치사/접속사', '접속사': '전치사/접속사', '접속부사': '전치사/접속사',
    'prep': '전치사/접속사', 'conj': '전치사/접속사',
}

def norm_topic_cat(s):
    s = clean_text(s)
    s = re.sub(r'\s+', ' ', s)
    # e.g. '20. 회계20. 회계' -> take first match
    m = re.match(r'^(\d{1,2})\.\s*([가-힣A-Za-z/,\s]+)', s)
    if not m: return s
    no = int(m.group(1)); name = m.group(2).strip()
    # cut doubled repeats or trailing junk
    name = re.sub(r'\s*\d{1,2}\.\s.*$', '', name).strip()
    return f'{no:02d}. {name}'

def norm_day_cat(s):
    s = clean_text(s)
    m = re.match(r'^(day\d+)\s+(\S+)', s)
    if m: return f'{m.group(1)} {m.group(2)}'
    return s

def norm_date_cat(s):
    s = clean_text(s)
    s = re.sub(r'\s+', ' ', s)
    s = s.replace('파트5', '파트 5')
    return s

def norm_extra_cat(s):
    s = clean_text(s)
    if s in ('구동사&동의어', '구동사 (+동의어)', '구동사', '구동사 & 동의어'): return '구동사·동의어'
    if s in ('Collocation(연어)', 'Collocation (연어)'): return 'Collocation(연어)'
    return s

def strip_star(s):
    s = clean_text(s)
    starred = '★' in s
    s = s.replace('★','').strip()
    s = re.sub(r'\s+',' ',s)
    return s, starred

def parse_pos_from_meaning(meaning):
    m = re.match(r'^\(?(n|v|a|ad|prep|conj|전치사|접속사|접속부사)\)\s*', meaning)
    if not m: return None, meaning
    key = m.group(1)
    rest = meaning[m.end():].strip()
    # '전치사) ~후에' -> pattern has ')' after key; our regex handles optional close paren
    return POS_PREFIX_MAP.get(key, '기타'), rest

def assign_pos(kind, section, meaning, subCategory=''):
    if kind == 'idiom': return '관용표현'
    m = re.match(r'^\(?(n|v|a|ad|prep|conj|전치사|접속사|접속부사)\)\s*', meaning)
    if m:
        return POS_PREFIX_MAP.get(m.group(1), '기타')
    if section == 'extra': return '관용표현'
    return '기타'

class PackBuilder:
    def __init__(self, pdf_path):
        self.pdf = PdfParser(pdf_path)
        self.items = []
        self.vcount = 0
        self.icount = 0
        self.warnings = []

    def add_item(self, *, kind, word, meaning, section, subCategory, topicCategory='', example='', idiom='', idiomMeaning='', idiomExample='',
                 starred=False, meta=None, pos=None):
        word = clean_text(word)
        meaning = clean_text(meaning).replace('★','').strip()
        meaning = re.sub(r'^★\s*','',meaning)
        if not word:
            return None
        if kind == 'idiom':
            self.icount += 1
            iid = f'tp-i{self.icount:04d}'
            pos = '관용표현'
        else:
            self.vcount += 1
            iid = f'tp-v{self.vcount:04d}'
            pos = pos or assign_pos('vocab', section, meaning, subCategory)
        ex_en, ex_ko = split_example(example)
        item = OrderedDict(
            id=iid,
            word=word,
            meaning=meaning,
            pos=pos,
            kind=kind,
            category=TOEIC122_CATEGORY,
            section=section,
            subCategory=subCategory,
            topicCategory=topicCategory,
            example=clean_text(example),
            exampleEn=ex_en,
            exampleKo=ex_ko,
            idiom=clean_text(idiom),
            idiomMeaning=clean_text(idiomMeaning),
            idiomExample=clean_text(idiomExample),
            starred=bool(starred),
            difficulty='필수',
            origin='toeic-122p',
        )
        for dk in ('pdfPage','rowNo','date','round','pageNo','part','topicNo'):
            item.setdefault(dk, '')
        if meta:
            for k,v in meta.items():
                if v not in (None, ''): item[k]=v
        self.items.append(item)
        return item

    # ---------------- Group A: topic list p1-26 ----------------
    def build_A(self):
        rows=[]
        for pg in range(0,26):
            rows += self.pdf.parse_page(pg, COL_A, ymin=58.5, split_rows_by_col=2)
        # forward fill category across all rows (including marker rows)
        last_cat=''
        for r in rows:
            rawb = clean_text(r.get(1,''))
            if rawb:
                c = norm_topic_cat(rawb)
                if re.match(r'^\d{2}\.', c):
                    last_cat = c
            r['_cat'] = last_cat
            r['_pg'] = None
        # need page numbers per row: parse_page loses page. Recompute with page tag
        rows=[]
        last_cat=''
        for pg in range(0,26):
            prs=self.pdf.parse_page(pg, COL_A, ymin=58.5, split_rows_by_col=2)
            for r in prs:
                rawb = clean_text(r.get(1,''))
                if rawb:
                    c = norm_topic_cat(rawb)
                    if re.match(r'^\d{2}\.', c):
                        last_cat = c
                r['_cat']=last_cat
                r['_pg']=pg+1
            rows += prs
        n_vocab=0; n_idiom=0
        divider_re = re.compile(r'^\d{1,2}\.\s*[가-힣]')
        for r in rows:
            word = clean_text(r.get(2,''))
            mean = clean_text(r.get(3,''))
            note = clean_text(r.get(4,''))
            idiom = clean_text(r.get(5,''))
            idiom_mean = clean_text(r.get(6,''))
            idiom_ex = clean_text(r.get(7,''))
            rowno = clean_text(r.get(0,''))
            if word in ('단어(구)','단어') or (idiom=='관용표현' and not idiom_mean):
                continue
            # divider row: no word, F looks like "2. 규칙/법률" with no G
            if not word and divider_re.match(idiom) and not idiom_mean:
                continue
            if not word and not idiom and not idiom_mean:
                continue  # blank/spacer/marker row
            cat = r['_cat']
            if not word and idiom and not idiom_mean:
                continue
            if word:
                w, starred = strip_star(word)
                if not mean:
                    if w.lower() in MANUAL_MEANINGS:
                        mean = MANUAL_MEANINGS[w.lower()]
                        self.warnings.append(f'A p{r["_pg"]} row {rowno}: blank meaning filled for {w!r}')
                # strip single POS prefix from meaning
                pos_from_prefix, mean_clean = parse_pos_from_meaning(mean)
                meaning_final = mean_clean if pos_from_prefix and mean_clean else mean
                self.add_item(kind='vocab', word=w, meaning=meaning_final, section='topic', subCategory=cat,
                    topicCategory=cat, example=note, pos=pos_from_prefix or None, idiom=strip_star(idiom)[0] if idiom else '',
                    idiomMeaning=strip_star(idiom_mean)[0] if idiom_mean else '',
                    idiomExample=strip_star(idiom_ex)[0] if idiom_ex else '',
                    starred=starred, meta=dict(pdfPage=r['_pg'], rowNo=rowno))
                n_vocab+=1
            if idiom:
                iw, istar = strip_star(idiom)
                im = strip_star(idiom_mean)[0]
                ie = strip_star(idiom_ex)[0]
                if im:
                    self.add_item(kind='idiom', word=iw, meaning=im, section='idioms', subCategory='관용표현',
                        topicCategory=cat, example=ie, starred=istar, meta=dict(pdfPage=r['_pg'], rowNo=rowno, topicNo=cat.split('.')[0]))
                    n_idiom+=1
                else:
                    self.warnings.append(f'A p{r["_pg"]} idiom without meaning: {iw!r}')
        return n_vocab, n_idiom

    # ---------------- Group B: day21-23 p56-63 ----------------
    def build_B(self):
        nv=ni=0
        for pg in range(55,63):
            rows=self.pdf.parse_page_B(pg, ymin=58.5)
            cur_day=''
            for r in rows:
                day = norm_day_cat(r.get(0,''))
                if day and day!='day': cur_day=day
                word = clean_text(r.get(2,''))
                mean = clean_text(r.get(3,''))
                note = clean_text(r.get(4,''))
                idiom = clean_text(r.get(5,''))
                idiom_mean = clean_text(r.get(6,''))
                no = clean_text(r.get(1,''))
                if day=='day' and 'No.' in no: continue
                if not word and not idiom and not idiom_mean and not mean: continue
                sub = cur_day
                if word:
                    w, starred = strip_star(word)
                    mean_fix = mean
                    # split merged word+meaning (word cell with Hangul tail)
                    if not mean_fix and re.search(r'[가-힣]', w):
                        mi=re.search(r'[가-힣]', w).start()
                        cut=mi
                        if cut>=1 and w[cut-1] in 'ABCDEFGHIJKLMNOPQRSTUVWXYZ' and (cut==1 or not w[cut-2].isalpha() or w[cut-2].isupper()):
                            cut=cut-1
                        we=w[:cut].strip(); wk=w[cut:].strip()
                        if we and wk:
                            w=we; mean_fix=wk
                    w=w.replace('host + a display / a lecture / a celebrat','host + a display / a lecture / a celebration')
                    w=w.replace('nersery','nursery')
                    if w=='sheltered housingknock off' or w=='sheltered ousingknock off':
                        w='sheltered housing'
                        if not mean_fix: mean_fix=MANUAL_MEANINGS_B['sheltered housing']
                        self.add_item(kind='vocab', word='knock off', meaning=MANUAL_MEANINGS_B['knock off'], section='day', subCategory=sub,
                            topicCategory=sub, example='', meta=dict(pdfPage=pg+1, rowNo=no))
                        nv+=1
                    pfx, mc = parse_pos_from_meaning(mean_fix)
                    meaning_final = mc if pfx and mc else mean_fix
                    if not meaning_final and w in MANUAL_MEANINGS_B:
                        meaning_final = MANUAL_MEANINGS_B[w]
                        self.warnings.append(f'B p{pg+1} row {no}: blank meaning filled for {w!r}')
                    self.add_item(kind='vocab', word=w, meaning=meaning_final, section='day', subCategory=sub,
                        topicCategory=sub, example=note, pos=pfx or None, idiom=strip_star(idiom)[0] if idiom else '',
                        idiomMeaning=strip_star(idiom_mean)[0] if idiom_mean else '',
                        starred=starred, meta=dict(pdfPage=pg+1, rowNo=no))
                    nv+=1
                if idiom:
                    iw, istar = strip_star(idiom)
                    im = strip_star(idiom_mean)[0]
                    if not im and re.search(r'[가-힣]', iw):
                        mi=re.search(r'[가-힣]', iw).start()
                        cut=mi
                        if cut>=1 and iw[cut-1] in 'ABCDEFGHIJKLMNOPQRSTUVWXYZ' and (cut==1 or not iw[cut-2].isalpha() or iw[cut-2].isupper()):
                            cut=cut-1
                        iw_en=iw[:cut].strip(); iw_ko=iw[cut:].strip()
                        if iw_en and iw_ko:
                            iw=iw_en; im=iw_ko
                    if im:
                        self.add_item(kind='idiom', word=iw, meaning=im, section='idioms', subCategory='관용표현',
                            topicCategory=sub, example='', starred=istar, meta=dict(pdfPage=pg+1, rowNo=no))
                        ni+=1
                    else:
                        self.warnings.append(f'B p{pg+1} {iw!r} no idiom meaning')
        return nv, ni

    # ---------------- Group C: date-based p68-75 ----------------
    def build_C(self):
        nv=0
        for pg in range(67,75):
            rows=self.pdf.parse_page(pg, COL_C, ymin=58.5, split_rows_by_col=2)
            for r in rows:
                date=clean_text(r.get(0,'')); cat=norm_date_cat(r.get(1,'')); word=clean_text(r.get(2,'')); mean=clean_text(r.get(3,'')); note=clean_text(r.get(4,''))
                if date in ('날짜','') or cat=='분류': continue
                if not word: continue
                w, starred = strip_star(word)
                pfx, mc = parse_pos_from_meaning(mean)
                meaning_final = mc if pfx and mc else mean
                self.add_item(kind='vocab', word=w, meaning=meaning_final, section='date', subCategory=cat, topicCategory=cat,
                    example=note, starred=starred, pos=pfx or None, meta=dict(pdfPage=pg+1, date=date))
                nv+=1
        return nv

    # ---------------- Group D1: S기출 5권 RC review p90-91 ----------------
    def build_D1(self):
        nv=0; cur_round=''
        for pg in [89,90]:
            rows=self.pdf.parse_page(pg, COL_D1, ymin=60.3)
            for r in rows:
                rnd=clean_text(r.get(1,''))
                m=re.match(r'(\d+회차)', rnd)
                if m: cur_round=m.group(1)
                word=clean_text(r.get(3,'')); mean=clean_text(r.get(4,'')); ex=clean_text(r.get(5,''))
                if not word: continue
                sub = f'S기출 5권 RC · {cur_round}' if cur_round else 'S기출 5권 RC'
                w, starred = strip_star(word)
                pfx, mc = parse_pos_from_meaning(mean)
                meaning_final = mc if pfx and mc else mean
                self.add_item(kind='vocab', word=w, meaning=meaning_final, section='review', subCategory=sub, topicCategory=sub,
                    example=ex, starred=starred, pos=pfx or None, meta=dict(pdfPage=pg+1, round=cur_round, pageNo=clean_text(r.get(2,'')), rowNo=clean_text(r.get(0,''))))
                nv+=1
        return nv

    # ---------------- Group D2: 출 4권 LC review p97 ----------------
    def build_D2(self):
        nv=0
        rows=self.pdf.parse_page(96, COL_D2, ymin=59.0)
        cur_round='9회차'; cur_part=''
        for r in rows:
            # determine if this row is a section marker with '파트 2' and possibly 1회차
            c0=clean_text(r.get(0,'')); c1=clean_text(r.get(1,'')); word=clean_text(r.get(2,'')); mean=clean_text(r.get(3,'')); ex2=clean_text(r.get(4,''))
            # bottom section: block contains 1회차 | 파트 2 | turn out | ...
            line_all=' '.join(clean_text(r.get(i,'')) for i in range(5))
            if '1회차' in line_all and '파트 2' in line_all:
                cur_round='1회차'; cur_part='파트 2'
            if not word:
                continue
            sub = f'출 4권 LC · {cur_round}' + (f' {cur_part}' if cur_part else '')
            # split '->' phrases when meaning empty
            w, starred = strip_star(word)
            mean2 = mean
            if mean2=='' and '->' in w:
                left,right=w.split('->',1)
                w=left.strip(); mean2=right.strip(); starred = '★' in word
            if not mean2 and re.search(r'[가-힣]', w):
                mi=re.search(r'[가-힣]', w).start()
                word_en=w[:mi].strip(); word_ko=w[mi:].strip()
                if word_en and word_ko:
                    w=word_en; mean2=word_ko
            if not mean2:
                self.warnings.append(f'D2 p97 row missing meaning: {word!r}')
            pfx, mc = parse_pos_from_meaning(mean2)
            meaning_final = mc if pfx and mc else mean2
            self.add_item(kind='vocab', word=w, meaning=meaning_final, section='review', subCategory=sub, topicCategory=sub,
                example=ex2, starred=starred, pos=pfx or None, meta=dict(pdfPage=97, round=cur_round, part=cur_part, rowNo=clean_text(r.get(1,''))))
            nv+=1
        return nv

    # ---------------- Group D3: p99-100 phrasal/collocation ----------------
    def build_D3(self):
        nv=0
        # p99
        rows=self.pdf.parse_page(98, COL_D3, ymin=58.0, force_boundaries=[1])
        cur_cat=''; cur_date=''
        for r in rows:
            date=clean_text(r.get(0,'')); cat=norm_extra_cat(r.get(1,'')); no=clean_text(r.get(2,'')); word=clean_text(r.get(3,'')); mean=clean_text(r.get(4,'')); note=clean_text(r.get(5,''))
            if date: cur_date=date
            if cat: cur_cat=cat
            if not word: continue
            w, starred = strip_star(word)
            # split synonym line out of meaning for readability? keep meaning
            self.add_item(kind='vocab', word=w, meaning=mean, section='extra', subCategory=cur_cat or '구동사·동의어', topicCategory=cur_cat,
                example=note, starred=starred, meta=dict(pdfPage=99, date=cur_date, rowNo=no))
            nv+=1
        # p100 collocation
        rows=self.pdf.parse_page(99, COL_D3B, ymin=53.5)
        cur_cat=''; cur_date=''
        for r in rows:
            date=clean_text(r.get(0,'')); cat=norm_extra_cat(r.get(1,'')); numword=clean_text(r.get(2,'')); mean=clean_text(r.get(3,'')); note=clean_text(r.get(4,''))
            if date: cur_date=date
            if cat: cur_cat=cat
            if not numword: continue
            if numword in ('단어','뜻','참고'): continue
            m=re.match(r'^(\d+)\s+(.+)$', numword)
            no=''; w=numword
            if m: no=m.group(1); w=m.group(2)
            w, starred = strip_star(w)
            pfx, mc = parse_pos_from_meaning(mean)
            self.add_item(kind='vocab', word=w, meaning=mean, section='extra', subCategory=cur_cat or 'Collocation(연어)', topicCategory=cur_cat,
                example=note, starred=starred, meta=dict(pdfPage=100, date=cur_date, rowNo=no))
            nv+=1
        return nv

    # ---------------- Group E: p105-107 preposition idioms ----------------
    def build_E(self):
        nv=0
        for pg in range(104,107):
            rows=self.pdf.parse_page(pg, COL_E, ymin=58.5)
            cur_cat=''
            for r in rows:
                cat=norm_extra_cat(r.get(0,'')); word=clean_text(r.get(1,'')); mean=clean_text(r.get(2,'')); note=clean_text(r.get(3,''))
                if cat: cur_cat=cat
                if not word: continue
                if word in ('단어','뜻','참고','//'): continue
                if not mean and word=='//': continue
                w, starred = strip_star(word)
                self.add_item(kind='vocab', word=w, meaning=mean, section='extra', subCategory=cur_cat or '전치사 숙어', topicCategory=cur_cat,
                    example=note, starred=starred, meta=dict(pdfPage=pg+1))
                nv+=1
        return nv

    def build(self):
        a_v,a_i=self.build_A(); b_v,b_i=self.build_B(); c_v=self.build_C()
        d1=self.build_D1(); d2=self.build_D2(); d3=self.build_D3(); e=self.build_E()
        return dict(A=(a_v,a_i), B=(b_v,b_i), C=c_v, D1=d1, D2=d2, D3=d3, E=e)


# ============================================================================
# Main: build pack + verification report
# ============================================================================
SECTION_LABELS = OrderedDict([
    ('topic', '주제별 01~20'),
    ('idioms', '관용표현'),
    ('day', 'DAY별 주제 21~23'),
    ('date', '기출 날짜별'),
    ('review', '기출 리뷰'),
    ('extra', '실전 정리'),
])
SECTION_ORDER = ['topic', 'idioms', 'day', 'date', 'review', 'extra']
EXPECTED_TOPICS = [
    '01. 채용', '02. 규칙/법률', '03. 사무', '04. 사무', '05. 사무',
    '06. 여가,공동체', '07. 마케팅', '08. 마케팅', '09. 경제', '10. 쇼핑',
    '11. 제품개발', '12. 생산', '13. 고객서비스', '14. 여행,공항', '15. 계약',
    '16. 상거래', '17. 무역,배송', '18. 숙박,식당', '19. 수익', '20. 회계',
]
EXPECTED_SUBCATS = {
    'day': ['day21 회사동향', 'day22 미팅', 'day23 사원복지'],
    'date': ['보카', '파트 1', '파트 2', '파트 5', 'LC', 'RC'],
    'review': ['S기출 5권 RC · 1회차', 'S기출 5권 RC · 2회차', 'S기출 5권 RC · 4회차', 'S기출 5권 RC · 6회차', '출 4권 LC · 9회차', '출 4권 LC · 1회차 파트 2'],
    'extra': ['구동사·동의어', 'Collocation(연어)', '혼동어휘', '전치사 숙어', '전치사(2) 숙어', '형용사+전치사', '명사+전치사', '동사+전치사'],
}

def build_meta(items, warnings):
    # counts
    counts = dict(
        vocab=sum(1 for x in items if x['kind'] == 'vocab'),
        idioms=sum(1 for x in items if x['kind'] == 'idiom'),
        total=len(items),
    )
    # per topic counts (vocab in topic + idioms whose topicCategory is the topic)
    topic_vocab = Counter(x['subCategory'] for x in items if x['section'] == 'topic')
    topic_idioms = Counter(x['topicCategory'] for x in items if x['kind'] == 'idiom')
    topics = []
    for cat in EXPECTED_TOPICS:
        no, name = cat.split('. ', 1)
        v = date = None
        topics.append(OrderedDict(
            no=no, name=name, category=cat,
            vocab=topic_vocab.get(cat, 0), idioms=topic_idioms.get(cat, 0),
            total=topic_vocab.get(cat, 0) + topic_idioms.get(cat, 0),
        ))
    # sections/subcategories in display order
    sections = []
    for sec in SECTION_ORDER:
        sub_counts = Counter((x['subCategory']) for x in items if x['section'] == sec)
        if sec == 'topic':
            keys = EXPECTED_TOPICS
        elif sec == 'idioms':
            keys = ['관용표현']
        else:
            keys = EXPECTED_SUBCATS[sec]
        sub_items = []
        for k in keys:
            if sec == 'topic':
                sub_items.append(OrderedDict(key=k, label=k, vocab=topic_vocab.get(k, 0), idioms=topic_idioms.get(k, 0), total=topic_vocab.get(k, 0) + topic_idioms.get(k, 0), kind='topic'))
            elif sec == 'idioms':
                sub_items.append(OrderedDict(key='관용표현', label='관용표현', vocab=0, idioms=counts['idioms'], total=counts['idioms'], kind='idiom'))
            else:
                n = sub_counts.get(k, 0)
                sub_items.append(OrderedDict(key=k, label=k, vocab=n, idioms=0, total=n, kind='vocab'))
        sections.append(OrderedDict(id=sec, label=SECTION_LABELS[sec], items=sub_items,
                                    total=sum(x['total'] for x in sub_items)))
    meta = OrderedDict(
        title='토익 영단어 122쪽 PDF 추출 팩',
        category='토익 영단어 122p',
        version='11.8.0',
        source=dict(pdf='토익 영단어 (122쪽 PDF)', pages=122, tabSections=6),
        counts=counts,
        topics=topics,
        sections=sections,
        categories=OrderedDict([
            ('topic', EXPECTED_TOPICS),
            ('idioms', ['관용표현']),
            ('day', EXPECTED_SUBCATS['day']),
            ('date', EXPECTED_SUBCATS['date']),
            ('review', EXPECTED_SUBCATS['review']),
            ('extra', EXPECTED_SUBCATS['extra']),
        ]),
        filledMeanings=len(warnings),
        warnings=warnings,
    )
    return meta

OPTIONAL_EMPTY_KEYS = ('topicCategory','example','exampleEn','exampleKo','idiom','idiomMeaning','idiomExample','date','round','pageNo','part','topicNo')

def trim_items(items):
    out=[]
    for x in items:
        y=OrderedDict()
        for k,v in x.items():
            if k in OPTIONAL_EMPTY_KEYS and (v is None or v == ''):
                continue
            if k == 'starred' and not v:
                continue
            y[k]=v
        out.append(y)
    return out

def verify_pack(pack):
    items = pack['words']; meta = pack['meta']
    errors = []
    ids = set()
    for x in items:
        if x['id'] in ids: errors.append('duplicate id ' + x['id'])
        ids.add(x['id'])
        if not str(x.get('word','')).strip(): errors.append('empty word ' + x['id'])
        if not str(x.get('meaning','')).strip(): errors.append('empty meaning ' + x['id'])
        if x.get('category') != '토익 영단어 122p': errors.append('bad category ' + x['id'])
        if x.get('kind') not in ('vocab','idiom'): errors.append('bad kind ' + x['id'])
    counts = Counter(x['kind'] for x in items)
    if counts['vocab'] != meta['counts']['vocab']: errors.append('vocab count mismatch')
    if counts['idiom'] != meta['counts']['idioms']: errors.append('idiom count mismatch')
    if len(items) != meta['counts']['total']: errors.append('total count mismatch')
    for sec in meta['sections']:
        for it in sec['items']:
            if it['total'] <= 0: errors.append(f"empty subcategory {sec['id']}::{it['key']}")
    # category list completeness
    sec_map = {s['id']: s for s in meta['sections']}
    if len(sec_map['topic']['items']) != 20: errors.append('topic count != 20')
    return errors

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--pdf', default=None)
    ap.add_argument('--out', default='shared/toeic-122p-pack.json')
    ap.add_argument('--report', default=None)
    ap.add_argument('--verify', action='store_true')
    args = ap.parse_args()
    if args.verify:
        pack = json.load(open(args.out, encoding='utf-8'))
        errs = verify_pack(pack)
        print(json.dumps(dict(ok=not errs, errors=errs, counts=pack['meta']['counts']), ensure_ascii=False, indent=2))
        if errs: sys.exit(1)
        return
    pdf = args.pdf
    if not pdf:
        cands = glob.glob('/workspace/attachments/*/토익 영단어*.pdf') + glob.glob('attachments/*/토익 영단어*.pdf')
        pdf = cands[0] if cands else None
    if not pdf or not os.path.exists(pdf):
        print('PDF 경로를 --pdf 로 지정하세요.', file=sys.stderr); sys.exit(2)
    pb = PackBuilder(pdf)
    built = pb.build()
    meta = build_meta(pb.items, pb.warnings)
    meta['extraction'] = OrderedDict(built=built, pdfPages=122, parsedItems=len(pb.items))
    try:
        meta['source']['sha256'] = hashlib.sha256(open(pdf,'rb').read()).hexdigest()[:16]
    except Exception:
        pass
    items = trim_items(pb.items)
    pack = OrderedDict(meta=meta, words=items)
    errs = verify_pack(pack)
    if errs:
        print('VERIFY FAILED:', errs[:10], file=sys.stderr); sys.exit(1)
    os.makedirs(os.path.dirname(args.out) or '.', exist_ok=True)
    with open(args.out, 'w', encoding='utf-8') as f:
        json.dump(pack, f, ensure_ascii=False, separators=(',', ':'))
    print(f"written {args.out} ({os.path.getsize(args.out):,} bytes) — {len(pb.items)} items (vocab {pb.vcount}, idioms {pb.icount})")
    # summary table
    print('\n[카테고리별 집계]')
    for sec in meta['sections']:
        print(f"  [{sec['label']}] {sec['total']}개")
        for it in sec['items']:
            if sec['id'] == 'topic':
                print(f"    - {it['key']:<16s} 어휘 {it['vocab']:3d} · 관용 {it['idioms']:3d} · 합 {it['total']:3d}")
            else:
                print(f"    - {it['key']:<22s} {it['total']:3d}")

if __name__ == '__main__':
    main()
