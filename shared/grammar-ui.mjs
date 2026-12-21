// VocaBridge V8 Shared Module: Grammar tab UI (both apps)
// ---------------------------------------------------------------------------
// scripts/sync-shared.mjs injects this file (minus import/export) into
// tutor/index.html and student/index.html after the grammar-engine block.
// It uses the app globals state, esc, render, saveState and showToast.
// 학습 흐름: 학습 현황(진단) → 단원 개념 → 10문항 세트(보기 순서 섞음, 즉시 해설)
//           → 틀린 문제는 복습(FSRS) → 실전 Part 5 모의(30문항 10분, 유형별 결과)
// ---------------------------------------------------------------------------
import { GRAMMAR_GROUPS, GRAMMAR_UNITS, GRAMMAR_UNIT_MAP } from './grammar-engine.mjs';
import { VB_DONT_KNOW, vbIsDontKnow } from './vocab-forms.mjs';

const GRAMMAR_LEVEL_LABEL = { new: '시작 전', few: '기록 적음', weak: '약함', ok: '보통', strong: '탄탄함' };
const GRAMMAR_KIND_LABEL = { practice: '단원 연습', retry: '틀린 문제 다시 풀기', review: '문법 복습', mock: '실전 Part 5 모의' };
let grammarMockTimer = null;
const PART6_PASSAGES = [
  {
    "id": "p6-1",
    "tag": "이메일 · 사내 공지",
    "title": "사내 클라우드 저장소 이전 안내",
    "body": "To: All Staff\nFrom: IT Support\nSubject: Cloud Storage Migration\n\nStarting next Monday, our company will [131] its document storage to a faster cloud platform. All project folders currently saved on the local server will be transferred automatically over the weekend. [132], employees do not need to back up their shared drives manually. [133]. If you notice any missing files after Monday morning, please submit a [134] through the internal help desk.",
    "ko": "수신: 전 직원 / 발신: IT 지원팀 / 제목: 클라우드 저장소 이전\n다음 주 월요일부터 당사는 문서 저장소를 더 빠른 클라우드 플랫폼으로 이전합니다. 현재 로컬 서버에 저장된 모든 프로젝트 폴더는 주말 동안 자동으로 옮겨집니다. 따라서 직원들은 공유 드라이브를 수동으로 백업할 필요가 없습니다. 다만 개인 바탕화면에 저장된 파일은 별도로 업로드해야 합니다. 월요일 오전 이후 누락된 파일이 보이면 사내 헬프 데스크로 요청서를 제출해 주세요.",
    "questions": [
      {
        "num": 131,
        "opts": [
          "migrate",
          "migration",
          "migrating",
          "migrated"
        ],
        "ans": "migrate",
        "exp": "조동사 will 뒤이므로 동사원형 migrate가 와야 합니다."
      },
      {
        "num": 132,
        "opts": [
          "Therefore",
          "However",
          "Instead",
          "Otherwise"
        ],
        "ans": "Therefore",
        "exp": "주말에 자동 이전되므로 '따라서(Therefore)' 수동 백업이 필요 없다는 인과 관계입니다."
      },
      {
        "num": 133,
        "opts": [
          "However, files saved on your personal desktop must be uploaded separately.",
          "The cafeteria will offer a new breakfast menu starting in June.",
          "Our quarterly sales exceeded projections by twelve percent.",
          "Please return your visitor badge to the front lobby desk."
        ],
        "ans": "However, files saved on your personal desktop must be uploaded separately.",
        "exp": "[문장 삽입] 공유 드라이브는 자동 백업되지만 '개인 바탕화면 파일은 별도 업로드 필요'라는 예외 안내가 자연스럽게 이어집니다."
      },
      {
        "num": 134,
        "opts": [
          "request",
          "requested",
          "requesting",
          "requests"
        ],
        "ans": "request",
        "exp": "부정관사 a 뒤이므로 단수 가산명사 request가 정답입니다."
      }
    ]
  },
  {
    "id": "p6-2",
    "tag": "고객 안내 · 배송 지연",
    "title": "주문 상품 배송 지연 사과 및 보상",
    "body": "Dear Ms. Park,\n\nThank you for your recent order with Harbor Home Goods. Due to an unexpected port delay, your dining table set will arrive three days [135] than originally scheduled. We sincerely apologize for any [136] this may cause. [137]. To express our appreciation for your patience, we have applied a 15 percent credit [138] your next purchase.",
    "ko": "박 고객님께,\n하버 홈 굿즈에 주문해 주셔서 감사합니다. 예상치 못한 항만 지연으로 식탁 세트가 원래 예정보다 3일 늦게 도착할 예정입니다. 이로 인해 발생할 수 있는 불편에 진심으로 사과드립니다. 새 예상 배송일은 10월 14일 금요일입니다. 기다려 주신 감사 표시로 다음 구매에 사용하실 15% 적립금을 적용해 드렸습니다.",
    "questions": [
      {
        "num": 135,
        "opts": [
          "later",
          "late",
          "latest",
          "lately"
        ],
        "ans": "later",
        "exp": "뒤에 비교 대상 than이 있으므로 비교급 later가 정답입니다."
      },
      {
        "num": 136,
        "opts": [
          "inconvenience",
          "inconvenient",
          "inconveniently",
          "convenient"
        ],
        "ans": "inconvenience",
        "exp": "한정사 any 뒤 명사 자리이며, 사과 대상이므로 '불편(inconvenience)'이 맞습니다."
      },
      {
        "num": 137,
        "opts": [
          "Your new estimated delivery date is Friday, October 14.",
          "We no longer manufacture wooden outdoor chairs.",
          "Our downtown showroom opens at nine every morning.",
          "Please attach your résumé when applying online."
        ],
        "ans": "Your new estimated delivery date is Friday, October 14.",
        "exp": "[문장 삽입] 3일 지연 사과 뒤에 '새 예상 배송일 안내'가 흐름상 가장 적절합니다."
      },
      {
        "num": 138,
        "opts": [
          "toward",
          "between",
          "among",
          "during"
        ],
        "ans": "toward",
        "exp": "apply a credit toward(~에 크레딧/적립금을 적용하다)는 토익 단골 전치사 연어입니다."
      }
    ]
  },
  {
    "id": "p6-3",
    "tag": "보도자료 · 신제품",
    "title": "친환경 배터리 기술 출시 발표",
    "body": "SEOUL — GreenVolt Motors today unveiled a lightweight battery pack [139] to extend electric vehicle range by 25 percent. Engineers spent four years testing the new cells under extreme temperatures to [140] durability. [141]. Mass production will begin at the Ulsan plant next spring, [142] full commercial deliveries starting in August.",
    "ko": "서울 — 그린볼트 모터스는 전기차 주행거리를 25% 늘리도록 설계된 경량 배터리 팩을 오늘 공개했다. 엔지니어들은 내구성을 보장하기 위해 극한 온도에서 새 셀을 4년간 시험했다. 이 기술은 충전 시간도 거의 절반으로 단축한다. 내년 봄 울산 공장에서 양산이 시작되며, 8월부터 본격적인 상용 인도가 개시된다.",
    "questions": [
      {
        "num": 139,
        "opts": [
          "designed",
          "designing",
          "design",
          "designs"
        ],
        "ans": "designed",
        "exp": "앞의 명사 battery pack을 뒤에서 꾸미는 과거분사(설계된) designed가 맞습니다."
      },
      {
        "num": 140,
        "opts": [
          "ensure",
          "assure",
          "insist",
          "inform"
        ],
        "ans": "ensure",
        "exp": "뒤에 사물 목적어(durability)가 오므로 '~을 보장하다' ensure가 정답입니다(assure는 사람 목적어)."
      },
      {
        "num": 141,
        "opts": [
          "The technology also cuts charging time nearly in half.",
          "The CEO will retire after thirty years in hospitality.",
          "Local bus fares increased by ten percent last month.",
          "Tickets for the charity concert are sold out."
        ],
        "ans": "The technology also cuts charging time nearly in half.",
        "exp": "[문장 삽입] 주행거리 연장·내구성에 이어 신기술의 추가 장점(충전 시간 단축)을 덧붙이는 문장이 자연스럽습니다."
      },
      {
        "num": 142,
        "opts": [
          "with",
          "by",
          "from",
          "until"
        ],
        "ans": "with",
        "exp": "'with + 명사 + -ing(~가 …하면서)' 부대상황 구문으로 with가 정답입니다."
      }
    ]
  },
  {
    "id": "p6-4",
    "tag": "채용 공고 · 인사",
    "title": "마케팅 애널리스트 채용 안내",
    "body": "Apex Retail is seeking a detail-oriented Marketing Analyst to join our Seoul headquarters. The ideal candidate will have at least three years of experience [143] consumer sales data. Strong proficiency in SQL and spreadsheet modeling is [144] required. [145]. Interested applicants should send a résumé and cover letter [146] November 20.",
    "ko": "에이펙스 리테일은 서울 본사에 합류할 꼼꼼한 마케팅 애널리스트를 찾고 있습니다. 이상적인 지원자는 소비자 판매 데이터를 분석한 경력이 최소 3년 이상 있어야 합니다. SQL과 스프레드시트 모델링의 높은 숙련도가 엄격히 요구됩니다. 하이브리드 근무와 연간 교육비 지원이 복리후생 패키지에 포함됩니다. 관심 있는 지원자는 11월 20일까지 이력서와 자기소개서를 보내주세요.",
    "questions": [
      {
        "num": 143,
        "opts": [
          "analyzing",
          "analyze",
          "analyzed",
          "analysis"
        ],
        "ans": "analyzing",
        "exp": "experience (in) -ing(~하는 경험) 구조이며 뒤에 목적어(consumer sales data)가 있으므로 analyzing이 맞습니다."
      },
      {
        "num": 144,
        "opts": [
          "strictly",
          "strict",
          "strictness",
          "stricter"
        ],
        "ans": "strictly",
        "exp": "be동사(is)와 과거분사(required) 사이에서 동사를 수식하는 부사 strictly 자리입니다."
      },
      {
        "num": 145,
        "opts": [
          "Hybrid work and an annual training stipend are included in the benefits package.",
          "Our winter jacket collection is now discounted by 40 percent.",
          "The parking garage will be repaved this Saturday.",
          "All invoices must include the vendor tax number."
        ],
        "ans": "Hybrid work and an annual training stipend are included in the benefits package.",
        "exp": "[문장 삽입] 지원 자격 설명 뒤, 지원 방법 안내 전에 복리후생 조건을 소개하는 문장이 가장 자연스럽습니다."
      },
      {
        "num": 146,
        "opts": [
          "by",
          "until",
          "during",
          "among"
        ],
        "ans": "by",
        "exp": "서류 제출(send)은 완료 동작이므로 마감 기한 전치사 by가 정답입니다."
      }
    ]
  },
  {
    "id": "p6-5",
    "tag": "사내 공지 · 시설",
    "title": "본관 엘리베이터 정기 점검 안내",
    "body": "Notice to Building Tenants:\n\nTechnicians will perform routine [147] on the main passenger elevators this Thursday from 9:00 A.M. to 11:30 A.M. During this period, only the service elevator at the west corridor will remain [148]. [149]. Please allow extra travel time if you have scheduled meetings on upper floors. We thank you in advance for your [150].",
    "ko": "건물 입주자 안내:\n기술진이 이번 목요일 오전 9시부터 11시 30분까지 중앙 승객용 엘리베이터 정기 점검을 실시합니다. 이 시간 동안 서쪽 복도의 화물용 엘리베이터만 가동 상태를 유지합니다. 3층 이하로 이동하시는 분들은 계단을 이용해 주시기 바랍니다. 위층에 회의가 예정되어 있다면 여유 이동 시간을 확보해 주세요. 사전 협조에 감사드립니다.",
    "questions": [
      {
        "num": 147,
        "opts": [
          "maintenance",
          "maintain",
          "maintained",
          "maintaining"
        ],
        "ans": "maintenance",
        "exp": "형용사 routine 뒤, 타동사 perform의 목적어 자리이므로 명사 maintenance가 맞습니다."
      },
      {
        "num": 148,
        "opts": [
          "operational",
          "operate",
          "operationally",
          "operator"
        ],
        "ans": "operational",
        "exp": "remain + 형용사(~한 상태를 유지하다) 2형식 보어 자리이므로 operational이 정답입니다."
      },
      {
        "num": 149,
        "opts": [
          "Those traveling to the third floor or below are encouraged to use the stairs.",
          "The lobby café has added three new seasonal teas.",
          "Annual performance reviews will begin next month.",
          "New employee ID cards can be picked up at HR."
        ],
        "ans": "Those traveling to the third floor or below are encouraged to use the stairs.",
        "exp": "[문장 삽입] 엘리베이터 1대만 운행하므로 저층 이용객에게 계단 이용을 권유하는 문장이 자연스럽습니다."
      },
      {
        "num": 150,
        "opts": [
          "cooperation",
          "cooperate",
          "cooperative",
          "cooperatively"
        ],
        "ans": "cooperation",
        "exp": "소유격 your 뒤 명사 자리이므로 cooperation이 정답입니다."
      }
    ]
  },
  {
    "id": "p6-6",
    "tag": "초대장 · 행사",
    "title": "연례 파트너십 포럼 초청",
    "body": "You are cordially invited to attend the 12th Annual Global Logistics Forum on May 18 at the Grand Riverside Hotel. Industry leaders will discuss emerging trends in automated warehousing [151] cross-border shipping. [152], attendees will have the opportunity to network during a complimentary luncheon. [153]. Please confirm your attendance online no [154] than May 5.",
    "ko": "5월 18일 그랜드 리버사이드 호텔에서 열리는 제12회 연례 글로벌 물류 포럼에 정중히 초대합니다. 업계 리더들이 자동화 창고와 국경 간 배송의 최신 동향을 논의할 예정입니다. 또한 참석자들은 무료 오찬 자리에서 네트워킹 기회를 갖게 됩니다. 좌석이 선착순으로 배정되므로 조기 등록을 권장합니다. 5월 5일까지 온라인으로 참석 여부를 확정해 주세요.",
    "questions": [
      {
        "num": 151,
        "opts": [
          "and",
          "but",
          "nor",
          "yet"
        ],
        "ans": "and",
        "exp": "두 주제(automated warehousing과 cross-border shipping)를 대등하게 연결하는 and가 맞습니다."
      },
      {
        "num": 152,
        "opts": [
          "In addition",
          "Even though",
          "Because of",
          "Prior to"
        ],
        "ans": "In addition",
        "exp": "문장 맨 앞 콤마(,) 앞에서 추가 정보를 연결하는 접속부사 In addition이 정답입니다."
      },
      {
        "num": 153,
        "opts": [
          "Early registration is encouraged because seating is assigned on a first-come basis.",
          "The hotel swimming pool is closed for winter renovations.",
          "Shipping rates for oversized parcels have risen slightly.",
          "Please bring your receipt to claim a tax refund."
        ],
        "ans": "Early registration is encouraged because seating is assigned on a first-come basis.",
        "exp": "[문장 삽입] 행사 내용 소개 뒤, 5월 5일 참석 확정 요청 앞에 조기 등록을 권하는 문장이 딱 맞습니다."
      },
      {
        "num": 154,
        "opts": [
          "later",
          "late",
          "latest",
          "lately"
        ],
        "ans": "later",
        "exp": "no later than + 날짜(늦어도 ~까지)는 토익 필수 관용 표현입니다."
      }
    ]
  }
];


// ----- 상태 -----------------------------------------------------------------

// =========================================================================
// VocaBridge v9.8: Step 0 영어 기본기 마스터 (지식의 적층 · 연계 · 확산 8강)
// =========================================================================

// VocaBridge v9.9: compromise@14.14.0 실시간 품사 태거(정확 버전 고정 + SRI, 지연 로드 + 오프라인 폴백) & 입체 문장 도식
let vbCompromiseLoading = false;
function vbEnsureCompromise() {
  if (typeof window === 'undefined' || window.nlp || vbCompromiseLoading) return;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
  vbCompromiseLoading = true;
  try {
    const sc = document.createElement('script');
    sc.src = 'https://cdn.jsdelivr.net/npm/compromise@14.14.0/builds/compromise.js';
    // jsDelivr 동적 생성 파일이 아니라 npm 패키지에 포함된 원본 파일이며, 바이트가 npm tarball과 같음을 확인한 sha384 해시다.
    sc.integrity = 'sha384-WXe7Q1sfiARVSu89UwBodEW/gztCqhXR/KHwATVAnFWxHsk6NSIaWL3RTpMhsTvQ';
    sc.crossOrigin = 'anonymous';
    sc.async = true;
    sc.onload = () => { if (typeof render === 'function') render(); };
    document.head.appendChild(sc);
  } catch (e) {}
}

function vbTagSentencePos(sentence) {
  const s = String(sentence || '').trim();
  if (!s) return [];
  vbEnsureCompromise();
  if (typeof window !== 'undefined' && typeof window.nlp === 'function') {
    try {
      const terms = window.nlp(s).json()?.[0]?.terms || [];
      if (terms.length) {
        return terms.map((t) => {
          const tags = new Set(t.tags || []);
          let pos = 'other', label = '기타';
          if (tags.has('Conjunction')) { pos = 'conj'; label = '접속사'; }
          else if (tags.has('Preposition')) { pos = 'prep'; label = '전치사'; }
          else if (tags.has('Determiner') || tags.has('Article')) { pos = 'det'; label = '관사·한정'; }
          else if (tags.has('Pronoun')) { pos = 'pron'; label = '대명사'; }
          else if (tags.has('Modal') || tags.has('Auxiliary') || tags.has('Verb')) { pos = 'verb'; label = tags.has('Modal') ? '조동사' : '동사'; }
          else if (tags.has('Adverb')) { pos = 'adv'; label = '부사'; }
          else if (tags.has('Adjective')) { pos = 'adj'; label = '형용사'; }
          else if (tags.has('Noun') || tags.has('Value')) { pos = 'noun'; label = '명사'; }
          return { text: (t.pre || '') + (t.text || '') + (t.post || ''), clean: t.text || '', pos, label };
        });
      }
    } catch (e) {}
  }
  // 오프라인·로딩 중 즉시 동작하는 경량 영문 품사 휴리스틱 태거
  const DET = new Set(['a','an','the','this','that','these','those','my','our','your','his','her','its','their','all','any','every','each','some','many','several','both','no']);
  const PRON = new Set(['i','you','he','she','it','we','they','me','him','us','them','who','which','whose','where']);
  const PREP = new Set(['in','on','at','for','with','by','from','to','of','before','after','during','despite','within','through','across','over','under','between','without','since','until','into','about']);
  const CONJ = new Set(['and','but','or','so','although','because','while','whereas','unless','once','if','whether','however','therefore','moreover','furthermore']);
  const MOD = new Set(['will','would','shall','should','can','could','may','might','must','is','are','was','were','be','been','have','has','had','do','does','did']);
  const ADV = new Set(['very','more','most','still','now','then','soon','already','always','never','often','here','there','today','yesterday','tomorrow','not','also','only','well','fast']);
  const rawTokens = s.split(/\s+/).filter(Boolean);
  return rawTokens.map((tok, idx) => {
    const clean = tok.replace(/^[^A-Za-z0-9'-]+|[^A-Za-z0-9'-]+$/g, '');
    const low = clean.toLowerCase();
    let pos = 'noun', label = '명사';
    if (CONJ.has(low)) { pos = 'conj'; label = '접속사'; }
    else if (PREP.has(low)) { pos = 'prep'; label = '전치사'; }
    else if (DET.has(low)) { pos = 'det'; label = '관사·한정'; }
    else if (PRON.has(low)) { pos = 'pron'; label = '대명사'; }
    else if (MOD.has(low)) { pos = 'verb'; label = '동사·조동'; }
    else if (ADV.has(low) || (low.endsWith('ly') && !/^(friendly|timely|costly|daily|weekly|monthly|quarterly|early|likely)$/.test(low))) { pos = 'adv'; label = '부사'; }
    else if (/(?:ive|ous|al|ful|less|able|ible|ary|ory|ent|ant|ic)$/.test(low) || /^(new|old|good|safe|fast|high|low|long|short|full|direct|local|online|prompt|reliable|unexpected)$/.test(low)) { pos = 'adj'; label = '형용사'; }
    else if (/(?:ize|ise|ate|ify|ed|ing)$/.test(low) && idx > 0) { pos = 'verb'; label = '동사·분사'; }
    return { text: tok, clean, pos, label };
  });
}

function vbRenderPosDiagramHtml(sentence) {
  const toks = vbTagSentencePos(sentence);
  if (!toks.length) return '';
  const engineTag = (typeof window !== 'undefined' && typeof window.nlp === 'function') ? '정밀 품사 분석' : '기본 품사 분석';
  const styleMap = {
    noun: 'background:#17191E;color:#fff;',
    pron: 'background:#334155;color:#fff;',
    verb: 'background:#3258C4;color:#fff;',
    adj: 'background:#E0F2FE;color:#075985;border:1px solid #BAE6FD;',
    adv: 'background:#FEF3C7;color:#92400E;border:1px solid #FDE68A;',
    prep: 'background:#F1F5F9;color:#475569;border:1px solid #CBD5E1;',
    conj: 'background:#FFE4E6;color:#9F1239;border:1px solid #FECDD3;',
    det: 'background:#F8FAFC;color:#64748B;border:1px solid #E2E8F0;',
    other: 'background:#F8FAFC;color:#64748B;border:1px solid #E2E8F0;'
  };
  // 수식 화살표(형용사→명사, 부사→동사/형용사, 전치사+명사 괄호) 자동 도출
  const links = [];
  for (let i = 0; i < toks.length - 1; i++) {
    const a = toks[i], b = toks[i + 1];
    if (a.pos === 'adj' && (b.pos === 'noun' || b.pos === 'adj')) {
      const target = (b.pos === 'adj' && toks[i + 2] && toks[i + 2].pos === 'noun') ? toks[i + 2] : b;
      if (target.pos === 'noun') links.push(`형용사 [${a.clean}] → 명사 [${target.clean}] 수식`);
    } else if (a.pos === 'adv' && (b.pos === 'verb' || b.pos === 'adj')) {
      links.push(`부사 [${a.clean}] → ${b.label} [${b.clean}] 수식`);
    } else if (a.pos === 'prep') {
      const span = toks.slice(i, Math.min(toks.length, i + 4)).map((x) => x.clean).join(' ');
      links.push(`전치사구 (${span}…)`);
    }
  }
  return `
    <div class="vb-pos-diagram" style="padding:12px 14px;border-radius:14px;background:#F8FAFC;border:1px solid #E2E8F0;display:flex;flex-direction:column;gap:10px;">
      <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px;">
        <span style="font-size:11px;font-weight:800;color:#3258C4;">실시간 품사 분해 & 수식 도식</span>
        <span style="font-size:10px;font-weight:700;color:#64748B;">${engineTag}</span>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:flex-end;">
        ${toks.map((t) => `
          <span style="display:inline-flex;flex-direction:column;align-items:center;gap:2px;padding:4px 8px;border-radius:9px;${styleMap[t.pos] || styleMap.other}">
            <b style="font-size:12px;font-weight:800;line-height:1.2;">${esc(t.text)}</b>
            <i style="font-style:normal;font-size:9px;opacity:.85;line-height:1;">${esc(t.label)}</i>
          </span>
        `).join('')}
      </div>
      ${links.length ? `
        <div style="display:flex;flex-wrap:wrap;gap:5px;padding-top:4px;border-top:1px dashed #CBD5E1;">
          ${links.slice(0, 6).map((lk) => `<span style="font-size:11px;font-weight:700;color:#334155;background:#fff;border:1px solid #E2E8F0;padding:3px 8px;border-radius:999px;">${esc(lk)}</span>`).join('')}
        </div>
      ` : ''}
    </div>
  `;
}

const STEP0_GLOSSARY = [
  { term: '품사 (Part of Speech)', def: '단어 하나하나가 원래 타고난 성격(이름표)입니다. 명사·동사·형용사·부사·전치사·접속사 등이 있습니다.', ex: 'report(명사: 보고서) / review(동사: 검토하다)' },
  { term: '주어 (S · Subject)', def: '문장의 주인공으로, "~은/는/이/가"에 해당합니다. 반드시 명사(또는 명사 덩어리)만 올 수 있습니다.', ex: '[The manager] reviewed the file.' },
  { term: '동사 (V · Verb)', def: '주어가 하는 동작이나 상태("~하다/~이다")를 말하며, 문장의 전체 설계도를 결정합니다.', ex: 'The manager [approved] the plan.' },
  { term: '목적어 (O · Object)', def: '동사의 동작이 직접 향하는 대상("~을/를")입니다. 타동사 뒤에만 옵니다.', ex: 'We sent [the invoice].' },
  { term: '보어 (C · Complement)', def: '주어나 목적어가 어떤 상태인지 보충 설명하는 말입니다. 명사나 형용사가 옵니다.', ex: 'The report looks [accurate].' },
  { term: '자동사 vs 타동사', def: '자동사는 혼자서도 뜻이 완성(arrive, happen)되고, 타동사는 뒤에 대상(목적어)이 꼭 필요(discuss, attend)합니다.', ex: 'discuss the issue (O) / discuss about (X)' },
  { term: '수식어 (M · Modifier)', def: '문장 뼈대(S·V·O·C)에 살을 붙여 뜻을 구체화하는 꾸밈말입니다. 빼도 문장 뼈대는 성립합니다.', ex: 'The team met (in Seoul) (yesterday).' },
  { term: '전치사구 (Prep + N)', def: '전치사(in/on/at/for/with/before 등)와 명사가 한 덩어리로 묶여 수식어 역할을 합니다. 절대 주어가 될 수 없습니다.', ex: 'The list (of new clients) is ready.' },
  { term: '가산 vs 불가산 명사', def: '하나둘 셀 수 있으면 가산(a report / reports), 쪼개도 성질이 같거나 추상적이면 불가산(information, equipment)입니다.', ex: 'much information (O) / informations (X)' },
  { term: '수일치 (Agreement)', def: '주어가 1개(단수)면 동사에 -s(is/has/works), 여러 개(복수)면 원형(are/have/work)을 맞추는 약속입니다.', ex: 'The price of items [is] rising.' },
  { term: '완료 시제 (have + p.p.)', def: '과거의 일이 지금(현재)까지 영향을 미치거나 이어지고 있음을 보여주는 "시간의 다리"입니다.', ex: 'We [have worked] here since 2022.' },
  { term: '수동태 (be + p.p.)', def: '주어가 동작을 "하는" 것이 아니라 "당하거나 받음"을 표현할 때 씁니다. 목적어가 있던 타동사만 가능합니다.', ex: 'The email [was sent] at noon.' },
  { term: '준동사 (to V · V-ing · p.p.)', def: '한 문장에 진짜 동사는 1개뿐이므로, 추가 동사를 명사·형용사·부사로 변신시켜 쓰는 장치입니다.', ex: 'We plan [to expand] the office.' },
  { term: '구(Phrase) vs 절(Clause)', def: '단어가 2개 이상 모여도 주어+동사가 없으면 "구", 안에 주어+동사가 들어 있으면 "절"입니다.', ex: 'because of rain(구) vs because it rained(절)' },
  { term: '접속사 (Conjunction)', def: '문장(절)과 문장(절)을 연결하는 다리입니다. 뒤에는 반드시 [주어 + 동사]가 옵니다.', ex: '[Although] costs rose, sales grew.' },
  { term: '관계대명사 (who/which/that)', def: '앞에 나온 명사를 뒤에서 긴 문장(절)으로 생생하게 꾸며 주는 형용사절 연결고리입니다.', ex: 'the staff [who joined last month]' }
];

const STEP0_CHAPTERS = [
  {
    id: 's0-1', num: '01', title: '언어의 재료: 4대 핵심 품사', subtitle: '명사 · 동사 · 형용사 · 부사의 본질과 수식 화살표',
    prev: [], next: ['s0-2'], part5Links: ['g31', 'g18'],
    intuitionKo: '한국어는 단어 뒤에 "은/는/이/가, ~한, ~하게" 같은 꼬리표를 붙여 역할을 바꿉니다. 그래서 단어 자체의 성격을 덜 의식해도 말이 통합니다.',
    intuitionEn: '영어는 단어마다 타고난 역할(품사)이 엄격합니다. [명사=이름], [동사=움직임], [형용사=명사 꾸밈], [부사=명사 빼고 전부 꾸밈] 딱 4가지 축만 잡으면 문장의 80%가 보입니다.',
    layers: [
      { label: '1층 · 명사+동사', en: 'Managers review.', ko: '관리자들이 검토한다.', note: '이름(명사 Managers)과 동작(동사 review)만으로 최소 문장이 성립합니다.', chips: [['Managers', '명사(주어)', 's'], ['review', '동사', 'v']] },
      { label: '2층 · 대상 명사 추가', en: 'Managers review reports.', ko: '관리자들이 보고서들을 검토한다.', note: '무엇을 검토하는지 대상 명사(reports)를 동사 뒤에 붙였습니다.', chips: [['Managers', '명사(S)', 's'], ['review', '동사(V)', 'v'], ['reports', '명사(O)', 'o']] },
      { label: '3층 · 형용사로 명사 꾸미기', en: 'Regional managers review quarterly reports.', ko: '지역 관리자들이 분기 보고서들을 검토한다.', note: '형용사(Regional, quarterly)는 오직 명사 앞에서 명사만 꾸밉니다.', chips: [['Regional', '형용사→명사', 'm'], ['managers', '명사(S)', 's'], ['review', '동사(V)', 'v'], ['quarterly', '형용사→명사', 'm'], ['reports', '명사(O)', 'o']] },
      { label: '4층 · 부사로 동사 꾸미기', en: 'Regional managers carefully review quarterly reports.', ko: '지역 관리자들이 분기 보고서들을 신중하게 검토한다.', note: '부사(carefully)는 동사(review)의 방식을 꾸밉니다. 명사 자리에 들어가면 틀립니다.', chips: [['Regional managers', '형+명(S)', 's'], ['carefully', '부사→동사', 'c'], ['review', '동사(V)', 'v'], ['quarterly reports', '형+명(O)', 'o']] }
    ],
    rules: [
      { title: '형용사 vs 부사의 단 1가지 경계', body: '형용사는 오직 "명사"만 꾸미거나 보어 자리에 섭니다. 부사는 명사를 제외한 "동사 · 형용사 · 다른 부사 · 문장 전체"를 꾸밉니다.' },
      { title: '예외의 원리: -ly가 붙어도 형용사인 단어', body: '보통 형용사+ly는 부사(careful→carefully)지만, "명사+ly"는 형용사입니다. friend(명사)+ly=friendly(친절한), cost(명사)+ly=costly(비싼), time(명사)+ly=timely(시기적절한).' },
      { title: '예외의 원리: 한 단어가 두 품사를 겸할 때', body: '영어는 자주 쓰는 단어를 명사와 동사로 함께 씁니다(report 보고서/보고하다, schedule 일정/일정을 잡다). 그래서 단어 자체보다 "문장 속 자리"로 품사를 최종 확정합니다.' }
    ],
    checks: [
      { q: '다음 문장에서 부사(동사를 꾸미는 말)는? "The team quickly solved the problem."', opts: ['The team', 'quickly', 'solved', 'the problem'], ans: 1, why: 'quickly는 동사 solved(해결했다)가 어떤 방식으로 일어났는지 꾸며 주는 부사입니다.' },
      { q: '"a _____ delivery" (시기적절한 배송)에서 명사 delivery를 꾸미는 형용사는?', opts: ['timely', 'quickly', 'carefully', 'recently'], ans: 0, why: '명사 time에 -ly가 붙은 timely는 부사가 아니라 형용사("시기적절한")입니다.' },
      { q: '다음 중 "형용사"가 꾸밀 수 있는 대상은?', opts: ['명사', '동사', '부사', '접속사'], ans: 0, why: '형용사는 오직 명사의 성질·상태를 설명합니다. 동사·부사·문장 전체는 부사가 담당합니다.' }
    ]
  },
  {
    id: 's0-2', num: '02', title: '어순의 법칙: 문장의 5가지 뼈대', subtitle: '자리(어순)가 뜻을 결정하고, 동사가 설계도를 고른다',
    prev: ['s0-1'], next: ['s0-3', 's0-6'], part5Links: ['g1', 'g2'],
    intuitionKo: '한국어는 "팀장이 보고서를 승인했다"나 "보고서를 팀장이 승인했다"나 조사(이/를) 덕분에 뜻이 같습니다. 동사가 맨 끝에 옵니다.',
    intuitionEn: '영어는 조사가 없어서 [자리]가 곧 뜻입니다. 무조건 [누가(S) + 한다(V)]가 먼저 나오고, 그 뒤에 무엇이 올지는 "동사의 성격"이 5가지 설계도(1~5형식) 중 하나를 결정합니다.',
    layers: [
      { label: '1형식 · S + V (혼자 완성)', en: 'The train arrived.', ko: '기차가 도착했다.', note: 'arrive(도착하다)는 대상 없이도 뜻이 완성되는 자동사입니다.', chips: [['The train', '주어(S)', 's'], ['arrived', '자동사(V)', 'v']] },
      { label: '2형식 · S + V + C (상태 보충)', en: 'The proposal looks solid.', ko: '그 제안서는 탄탄해 보인다.', note: 'looks 뒤에는 주어(proposal)의 상태를 보충하는 형용사 보어(solid)가 옵니다.', chips: [['The proposal', '주어(S)', 's'], ['looks', '연결동사(V)', 'v'], ['solid', '주격보어(C)', 'o']] },
      { label: '3형식 · S + V + O (대상 필요)', en: 'The board approved the budget.', ko: '이사회가 예산을 승인했다.', note: 'approve(승인하다)는 "무엇을"에 해당하는 목적어(the budget)가 꼭 필요한 타동사입니다.', chips: [['The board', '주어(S)', 's'], ['approved', '타동사(V)', 'v'], ['the budget', '목적어(O)', 'o']] },
      { label: '5형식 · S + V + O + OC (대상의 상태)', en: 'The update made the app faster.', ko: '그 업데이트가 앱을 더 빠르게 만들었다.', note: '목적어(the app)가 어떤 상태(faster)가 되었는지 목적격보어까지 붙는 구조입니다.', chips: [['The update', '주어(S)', 's'], ['made', '동사(V)', 'v'], ['the app', '목적어(O)', 'o'], ['faster', '목적격보어(OC)', 'c']] }
    ],
    rules: [
      { title: '목적어(O) vs 보어(C) 1초 구별법', body: '주어와 "=" 관계가 성립하면 보어(The plan = solid), 주어가 행동을 가하는 별개의 대상이면 목적어(The board ≠ the budget)입니다.' },
      { title: '예외의 원리: 왜 "discuss about"은 틀리는가?', body: '한국어 "~에 대해 토론하다" 때문에 about을 붙이고 싶지만, discuss 자체가 이미 "~에 대해 토론하다"라는 타동사입니다. 전치사 없이 목적어를 바로 써야 합니다(discuss the issue, attend the meeting, reach the office).' },
      { title: '반대로 전치사가 꼭 필요한 자동사', body: 'comply(따르다), apologize(사과하다), participate(참여하다)는 자동사라 혼자 목적어를 못 받습니다. 그래서 전치사 다리가 필수입니다(comply with, participate in).' }
    ],
    checks: [
      { q: '다음 중 영어 어순상 올바른 문장은?', opts: ['We discussed about the schedule.', 'We discussed the schedule.', 'We arrived the station.', 'We complied the rules.'], ans: 1, why: 'discuss는 타동사라 전치사 about 없이 목적어를 바로 씁니다. arrive는 at, comply는 with가 필요합니다.' },
      { q: '"The new policy made work easier."에서 easier의 역할은?', opts: ['주어(S)', '동사(V)', '목적어(O)', '목적격보어(OC · work의 상태 설명)'], ans: 3, why: 'work가 어떤 상태(easier)가 되었는지 보충 설명하는 목적격보어입니다.' },
      { q: '"The report remains incomplete."에서 incomplete 자리에 부사(incompletely)가 못 오는 이유는?', opts: ['명사 앞이라서', '주어(report)의 상태를 설명하는 보어(형용사) 자리라서', '과거 시제라서', '주어가 복수라서'], ans: 1, why: 'remain/become/look/seem 같은 2형식 동사 뒤는 주어의 상태를 설명하는 형용사 보어 자리입니다.' }
    ]
  },
  {
    id: 's0-3', num: '03', title: '문장이 길어지는 원리: 수식어와 전치사구', subtitle: '3단어 뼈대가 15단어 토익 문장으로 자라는 비밀',
    prev: ['s0-1', 's0-2'], next: ['s0-4', 's0-8'], part5Links: ['g23', 'g30', 'g26'],
    intuitionKo: '영어 문장이 길어지면 머리가 하얘지는 이유는, 뼈대(주어·동사)와 꾸밈말(수식어)이 같은 크기의 글자로 섞여 보이기 때문입니다.',
    intuitionEn: '긴 토익 문장도 사실 [뼈대 3~4단어] + [전치사구 괄호 덩어리들]의 결합입니다. [전치사 + 명사]를 괄호 ( )로 묶어 걷어내는 순간 문장 전체가 한눈에 들어옵니다.',
    layers: [
      { label: '1층 · 3단어 뼈대', en: 'Managers must submit checklists.', ko: '관리자들은 점검표를 제출해야 한다.', note: '아무리 길어져도 이 문장의 심장은 단 4단어입니다.', chips: [['Managers', '주어(S)', 's'], ['must submit', '동사(V)', 'v'], ['checklists', '목적어(O)', 'o']] },
      { label: '2층 · 주어 뒤 전치사구', en: 'Managers (in all branches) must submit checklists.', ko: '(모든 지점의) 관리자들은 점검표를 제출해야 한다.', note: '(in all branches)가 주어 Managers 뒤에서 꾸며 줍니다. branches는 주어가 아닙니다!', chips: [['Managers', '진짜 주어(S)', 's'], ['(in all branches)', '전치사구(M)', 'm'], ['must submit', '동사(V)', 'v'], ['checklists', '목적어(O)', 'o']] },
      { label: '3층 · 수단 전치사구 추가', en: 'Managers (in all branches) must submit checklists (through the portal).', ko: '모든 지점의 관리자들은 (포털을 통해) 점검표를 제출해야 한다.', note: '수단·경로를 뜻하는 (through the portal)이 뒤에 붙었습니다.', chips: [['Managers', 'S', 's'], ['(in all branches)', 'M', 'm'], ['must submit checklists', 'V + O', 'v'], ['(through the portal)', '수단 M', 'm']] },
      { label: '4층 · 기한 전치사구 완성', en: 'Managers (in all branches) must submit checklists (through the portal) (by Friday).', ko: '모든 지점의 관리자들은 (금요일까지) (포털을 통해) 점검표를 제출해야 한다.', note: '13단어 토익 실전 문장 완성! 괄호 3개를 빼면 1층 뼈대와 똑같습니다.', chips: [['Managers', 'S', 's'], ['(in all branches)', '장소 M', 'm'], ['must submit checklists', 'V + O', 'v'], ['(through the portal)', '수단 M', 'm'], ['(by Friday)', '기한 M', 'm']] }
    ],
    rules: [
      { title: '전치사구의 철칙: 절대 주어·목적어가 못 된다', body: '전치사(of, in, on, at, for, with, by, during, despite) 바로 뒤의 명사는 전치사와 묶여 "수식어 거품"이 됩니다. 문장의 주어나 동사의 목적어가 될 수 없습니다.' },
      { title: '시간 전치사 3종 직관 (at / on / in)', body: 'at = 점(시각, at 5:00), on = 면(날짜·요일, on Monday), in = 공간(월·계절·연도, in June / in 2026). 점점 넓어지는 도형으로 기억하면 헷갈리지 않습니다.' },
      { title: '예외의 원리: by vs until (마감 vs 계속)', body: '둘 다 "~까지"지만 동작의 성격이 다릅니다. 한 번에 끝나는 마감(제출·도착)은 by Friday, 그 시점까지 쭉 계속되는 상태(영업·체류)는 until Friday입니다.' }
    ],
    checks: [
      { q: '"The list of approved vendors for the event is ready."에서 이 문장의 진짜 주어는?', opts: ['vendors', 'the event', 'The list', 'approved'], ans: 2, why: '(of approved vendors)와 (for the event)는 모두 전치사구 거품입니다. 걷어내면 진짜 주어는 The list(단수)입니다.' },
      { q: '빈칸에 알맞은 전치사는? "Please submit your expense report _____ Friday." (금요일까지 제출 마감)', opts: ['until', 'by', 'during', 'at'], ans: 1, why: '제출(submit)은 마감 시한 안에 완료해야 하는 동작이므로 by를 씁니다.' },
      { q: '전치사 뒤에 올 수 있는 형태는?', opts: ['명사 또는 동명사(V-ing)', '동사원형', '주어 + 동사(완전한 문장)', '형용사 단독'], ans: 0, why: '전치사는 명사(또는 명사화된 동명사 V-ing) 앞에 놓여 수식어 덩어리를 만듭니다.' }
    ]
  },
  {
    id: 's0-4', num: '04', title: '주어·동사의 약속: 수일치와 가산·불가산', subtitle: '영어의 개수 감각과 수식어 너머 진짜 주어 찾기',
    prev: ['s0-2', 's0-3'], next: ['s0-5'], part5Links: ['g10', 'g9'],
    intuitionKo: '한국어는 "정보들", "장비들", "사과 하나"를 상황에 따라 자유롭게 쓰고, 주어가 단수든 복수든 동사 모양이 바뀌지 않습니다.',
    intuitionEn: '영어는 명사가 [1개인지, 여러 개인지, 아예 못 세는지]를 반드시 표시하고, 현재시제 동사의 꼬리(-s 유무)를 주어의 개수에 정확히 맞춥니다.',
    layers: [
      { label: '1층 · 단수 주어 = 동사 -s', en: 'The report shows growth.', ko: '그 보고서는 성장을 보여 준다.', note: '주어(The report)가 1개(3인칭 단수)이므로 동사에 -s(shows)를 붙입니다.', chips: [['The report', '단수 주어(1개)', 's'], ['shows', '단수 동사(-s)', 'v'], ['growth', '목적어', 'o']] },
      { label: '2층 · 복수 주어 = 동사 원형', en: 'The reports show growth.', ko: '그 보고서들은 성장을 보여 준다.', note: '명사에 -s가 붙어 복수가 되면, 반대로 동사에서는 -s가 빠집니다(시소 원리!).', chips: [['The reports', '복수 주어(-s)', 's'], ['show', '복수 동사(원형)', 'v'], ['growth', '목적어', 'o']] },
      { label: '3층 · 수식어 함정 추가', en: 'The report (on regional sales) shows growth.', ko: '(지역 매출에 관한) 그 보고서는 성장을 보여 준다.', note: '동사 바로 앞에 복수 sales가 있지만 전치사구 거품! 진짜 주어 The report에 맞춰 shows입니다.', chips: [['The report', '진짜 단수 주어', 's'], ['(on regional sales)', '거품(무시)', 'm'], ['shows', '단수 동사', 'v'], ['growth', '목적어', 'o']] },
      { label: '4층 · 불가산 명사 주어', en: 'The equipment (in both labs) requires inspection.', ko: '(두 연구실의) 그 장비는 점검이 필요하다.', note: 'equipment(장비)는 불가산 명사라 항상 단수 취급! labs에 속지 않고 requires를 씁니다.', chips: [['The equipment', '불가산(단수)', 's'], ['(in both labs)', '거품(무시)', 'm'], ['requires', '단수 동사', 'v'], ['inspection', '목적어', 'o']] }
    ],
    rules: [
      { title: '불가산 명사를 구분하는 원리 (암기 X, 기준 O)', body: '가방·의자·책상처럼 모양이 정해진 개체는 가산, 이를 묶은 집합 개념(furniture 가구, equipment 장비, luggage 수하물)과 추상 개념(information 정보, advice 조언, access 접근권)은 불가산입니다. a/an과 복수 -s를 절대 못 붙입니다.' },
      { title: '예외의 원리: every / each는 뜻은 여럿이지만 문법은 단수', body: 'every employee(모든 직원)는 머릿속에 여러 명이 떠오르지만, 영어는 "한 명 한 명 개별적으로" 보기 때문에 항상 단수 명사 + 단수 동사(is/has)를 씁니다.' },
      { title: 'a number of vs the number of', body: 'a number of + 복수명사 = "많은 ~"(복수 동사). the number of + 복수명사 = "~의 숫자"(주어가 number 1개이므로 단수 동사).' }
    ],
    checks: [
      { q: '빈칸에 알맞은 동사는? "The schedule of upcoming training sessions _____ posted online."', opts: ['are', 'is', 'were', 'have'], ans: 1, why: '(of upcoming training sessions)를 걷어내면 진짜 주어는 단수 The schedule이므로 is가 맞습니다.' },
      { q: '다음 중 문법적으로 올바른 표현은?', opts: ['many informations', 'an equipment', 'useful information', 'several advices'], ans: 2, why: 'information, equipment, advice는 모두 불가산 명사이므로 a/an이나 복수 -s를 붙일 수 없습니다.' },
      { q: '"Every applicant _____ required to bring an ID."에 알맞은 동사는?', opts: ['is', 'are', 'were', 'be'], ans: 0, why: 'Every + 단수명사는 항상 단수 취급하므로 단수 동사 is를 씁니다.' }
    ]
  },
  {
    id: 's0-5', num: '05', title: '동사의 시간 지도: 단순 · 진행 · 완료 시제', subtitle: '과거·현재·미래의 직선축과 완료(have+p.p.)의 다리 원리',
    prev: ['s0-2', 's0-4'], next: ['s0-6'], part5Links: ['g15'],
    intuitionKo: '한국어에는 "현재완료"라는 시제가 따로 없어서 "어제 했다"와 "지금까지 해 왔다"를 모두 "~했다"로 말합니다. 그래서 have + p.p.가 가장 낯설게 느껴집니다.',
    intuitionEn: '영어의 과거(did)는 "과거에 끝난 점"이고, 현재완료(have done)는 "과거에서 출발해 지금(현재)까지 이어진 선(다리)"입니다. 점인지 선인지만 구분하면 시제가 명쾌해집니다.',
    layers: [
      { label: '1층 · 단순 현재 (습관·사실)', en: 'The firm delivers packages daily.', ko: '그 회사는 매일 소포를 배송한다.', note: '어제도 오늘도 내일도 반복되는 사실·규칙은 단순 현재를 씁니다.', chips: [['The firm', 'S', 's'], ['delivers', '단순 현재', 'v'], ['packages daily', '반복 사실', 'm']] },
      { label: '2층 · 단순 과거 (끝난 점)', en: 'The firm opened a branch last year.', ko: '그 회사는 작년에 지점을 열었다.', note: 'last year처럼 과거의 특정 시점이 딱 찍혀 있으면 무조건 단순 과거입니다.', chips: [['The firm', 'S', 's'], ['opened', '단순 과거(점)', 'v'], ['last year', '과거 시점', 'm']] },
      { label: '3층 · 현재완료 (과거→현재 선)', en: 'The firm has operated the branch since 2023.', ko: '그 회사는 2023년부터(지금까지) 그 지점을 운영해 왔다.', note: 'since 2023(2023년 이래로 지금까지)처럼 현재까지 이어지는 선에는 have/has + p.p.를 씁니다.', chips: [['The firm', 'S', 's'], ['has operated', '현재완료(선)', 'v'], ['since 2023', '과거→현재 연결', 'c']] },
      { label: '4층 · 미래완료 (특정 미래까지)', en: 'By December, the firm will have hired 50 staff.', ko: '12월이면 그 회사는 50명을 채용 완료했을 것이다.', note: 'By + 미래시점("그때쯤이면 완료")은 미래완료(will have + p.p.)와 짝을 이룹니다.', chips: [['By December,', '미래 기준점', 'm'], ['the firm', 'S', 's'], ['will have hired', '미래완료', 'v'], ['50 staff', 'O', 'o']] }
    ],
    rules: [
      { title: '과거 vs 현재완료 결정적 단서', body: 'yesterday, last week, ago, in 2020처럼 "과거 시점"이 명시되면 현재완료(have+p.p.)는 절대 못 씁니다. 반대로 since ~, for the past 3 years, so far가 나오면 현재완료가 자연스럽습니다.' },
      { title: '예외의 원리: 상태동사는 왜 진행형(-ing)이 안 되나?', body: '진행형(be+V-ing)은 "지금 시작해서 곧 멈출 수 있는 동작"에 씁니다. know(알다), own(소유하다), belong(속하다)은 껐다 켰다 하는 동작이 아니라 지속 상태이므로 진행형으로 쓰지 않습니다.' },
      { title: '예외의 원리: 시간·조건 부사절에서는 현재가 미래를 대신', body: '"내일 비가 오면(If it rains tomorrow)"처럼 if/when/once/before 절 안에서는 will을 빼고 현재시제를 씁니다. 이미 주절에 미래(will)가 있기 때문입니다.' }
    ],
    checks: [
      { q: '빈칸에 알맞은 시제는? "Ms. Kim _____ at this company since 2021."', opts: ['worked', 'has worked', 'works', 'will work'], ans: 1, why: 'since 2021(2021년부터 지금까지 계속)은 과거와 현재를 잇는 선이므로 현재완료 has worked를 씁니다.' },
      { q: '"We _____ the contract yesterday afternoon."에 have signed를 쓸 수 없는 이유는?', opts: ['주어가 복수라서', 'yesterday라는 명백한 과거 시점(점)이 있어서', 'contract가 불가산이라서', '수동태라서'], ans: 1, why: '명확한 과거 시점(yesterday, ago, last ~)은 현재와 단절된 점이므로 단순 과거(signed)만 씁니다.' },
      { q: '"Once the package _____, we will notify you."에 알맞은 동사는?', opts: ['will arrive', 'arrives', 'arrived', 'is arriving'], ans: 1, why: '시간·조건 부사절(once/if/when) 안에서는 미래 의미라도 현재시제(arrives)를 씁니다.' }
    ]
  },
  {
    id: 's0-6', num: '06', title: '시선의 전환: 능동태 vs 수동태', subtitle: '주어를 "하는 사람"에서 "받는 대상"으로 바꾸는 카메라 이동',
    prev: ['s0-2', 's0-5'], next: ['s0-7'], part5Links: ['g19'],
    intuitionKo: '한국어는 "누가 보냈는지" 몰라도 "이메일 보냈어요"처럼 능동으로 자연스럽게 말하지만, 영어는 주어가 동작을 못 하면 반드시 형태를 바꿔야 합니다.',
    intuitionEn: '수동태(be + p.p.)는 문법 장식이 아니라 "카메라 시선 이동"입니다. [누가 했는가]보다 [무엇이 처리되었는가]가 중요할 때 대상을 주어로 세우고 be + p.p.를 씁니다.',
    layers: [
      { label: '1층 · 능동태 (행위자 중심)', en: 'The IT team updated the server.', ko: 'IT팀이 서버를 업데이트했다.', note: '주어(IT team)가 직접 동작(updated)을 하고, 뒤에 목적어(the server)가 있습니다.', chips: [['The IT team', '행위자(S)', 's'], ['updated', '능동 동사', 'v'], ['the server', '목적어(O)', 'o']] },
      { label: '2층 · 수동태 (대상 중심 이동)', en: 'The server was updated.', ko: '그 서버가 업데이트되었다.', note: '목적어(The server)가 주어로 나오면서 동사가 [be + p.p.]로 바뀌고, 뒤에 목적어가 사라집니다!', chips: [['The server', '대상 주어(S)', 's'], ['was updated', '수동태(be+p.p.)', 'v']] },
      { label: '3층 · 조동사·완료 결합', en: 'The server will be updated tonight.', ko: '그 서버는 오늘 밤 업데이트될 것이다.', note: '조동사(will/must/can) 뒤에는 be 원형 + p.p.가 옵니다.', chips: [['The server', '대상 주어(S)', 's'], ['will be updated', '조동사+수동태', 'v'], ['tonight', '시간 M', 'm']] },
      { label: '4층 · 실전 토익 문장', en: 'All project files have been transferred (to the cloud) (by the IT team).', ko: '모든 프로젝트 파일이 (IT팀에 의해) (클라우드로) 이전되었다.', note: '현재완료(have been) + 수동태(transferred) 결합! 뒤에 목적어 없이 전치사구만 남습니다.', chips: [['All project files', '대상 주어(S)', 's'], ['have been transferred', '현재완료 수동태', 'v'], ['(to the cloud)', '전치사구 M', 'm']] }
    ],
    rules: [
      { title: '능동 vs 수동 2단계 원리 판단', body: '① 주어가 그 동작을 직접 할 수 있는가? (파일이 스스로 이전하나, 이전되나?) ② 동사 바로 뒤에 목적어(명사)가 남아 있는가? (목적어가 주어로 빠져나갔으므로 수동태 뒤에는 보통 전치사구나 부사가 옵니다.)' },
      { title: '예외의 원리: 자동사는 왜 수동태가 절대 불가능한가?', body: '수동태는 "목적어를 주어 자리로 옮겨" 만드는 구조입니다. happen(일어나다), occur(발생하다), arrive(도착하다), consist of(~로 구성되다)는 원래 목적어가 없는 자동사이므로 수동태(was happened X) 자체가 성립할 수 없습니다.' },
      { title: '감정 동사의 수동 감각', body: 'interest(흥미를 주다), satisfy(만족시키다)는 "~하게 만들다"라는 타동사입니다. 그래서 사람이 만족을 "느낄" 때는 수동(be satisfied with)을 씁니다.' }
    ],
    checks: [
      { q: '빈칸에 알맞은 형태는? "The new safety guidelines will _____ next Monday."', opts: ['implement', 'be implemented', 'implementing', 'implemented'], ans: 1, why: '주어(안전 지침)는 스스로 시행하는 게 아니라 "시행되는" 대상이고 뒤에 목적어도 없으므로 수동태 be implemented가 맞습니다.' },
      { q: '다음 중 문법적으로 틀린 문장은?', opts: ['The delay was caused by snow.', 'An unexpected error was occurred yesterday.', 'The report has been reviewed.', 'Customers were satisfied with the service.'], ans: 1, why: 'occur(발생하다)는 목적어가 없는 자동사이므로 수동태(was occurred)를 쓸 수 없습니다. occurred가 맞습니다.' },
      { q: '수동태(be + p.p.) 바로 뒤에 일반적으로 이어지는 것은?', opts: ['직접 목적어(명사)', '전치사구 · 부사 · 마침표', '동사원형', '주격 대명사'], ans: 1, why: '목적어가 주어 자리로 이동했기 때문에 3형식 수동태 뒤에는 보통 전치사구(by/in/at)나 부사가 옵니다.' }
    ]
  },
  {
    id: 's0-7', num: '07', title: '동사의 세 가지 변신: 준동사', subtitle: '한 문장 = 진짜 동사 1개 원칙에서 탄생한 to부정사 · 동명사 · 분사',
    prev: ['s0-1', 's0-2', 's0-6'], next: ['s0-8'], part5Links: ['g3', 'g4'],
    intuitionKo: '한국어는 "확장하기를 계획한다", "승인된 보고서"처럼 동사를 자연스럽게 변형해 쓰지만, 영어에서 왜 어떨 땐 to V, 어떨 땐 V-ing, 어떨 땐 V-ed인지 헷갈립니다.',
    intuitionEn: '영어의 대원칙은 [접속사 없이 한 문장에 진짜 동사는 딱 1개]입니다. 동사를 하나 더 쓰고 싶을 때 명사·형용사·부사로 변신시킨 것이 바로 준동사 3종입니다.',
    layers: [
      { label: '1층 · 진짜 동사는 1개', en: 'The firm plans an expansion.', ko: '그 회사는 확장을 계획한다.', note: 'plans가 진짜 동사입니다. 뒤에 명사(an expansion)가 왔습니다.', chips: [['The firm', 'S', 's'], ['plans', '진짜 동사(1개)', 'v'], ['an expansion', '명사(O)', 'o']] },
      { label: '2층 · to부정사 (미래지향 변신)', en: 'The firm plans to expand its network.', ko: '그 회사는 네트워크를 확장할 계획이다.', note: '동사 expand를 명사처럼 쓰기 위해 앞에 to를 붙였습니다. plan/decide/expect처럼 "앞으로 할 일"은 to V와 짝입니다.', chips: [['The firm', 'S', 's'], ['plans', '진짜 동사', 'v'], ['to expand its network', 'to부정사(명사 역할)', 'c']] },
      { label: '3층 · 동명사 (사실·경험·전치사 뒤)', en: 'The firm considered expanding its network.', ko: '그 회사는 네트워크 확장하는 것을 고려했다.', note: 'consider/enjoy/finish/avoid와 모든 전치사 뒤에는 동명사(V-ing)를 씁니다.', chips: [['The firm', 'S', 's'], ['considered', '진짜 동사', 'v'], ['expanding its network', '동명사(명사 역할)', 'c']] },
      { label: '4층 · 분사 (명사를 꾸미는 형용사 변신)', en: 'The growing firm reviewed the revised schedule.', ko: '성장하는 회사가 수정된 일정을 검토했다.', note: '스스로 성장하는(능동) 회사는 growing(-ing), 수정 당한(수동) 일정은 revised(-ed)로 꾸밉니다.', chips: [['The growing firm', '능동 분사(-ing)', 's'], ['reviewed', '진짜 동사', 'v'], ['the revised schedule', '수동 분사(-ed)', 'o']] }
    ],
    rules: [
      { title: 'to V vs V-ing 직관적 구분', body: 'to는 화살표(→)처럼 "앞으로 향하는 미래" 느낌입니다(want/plan/hope/decide/expect to V). 반면 V-ing는 "이미 해 보거나 머릿속에 그려지는 사실·행위" 느낌입니다(finish/avoid/consider/recommend V-ing).' },
      { title: '현재분사(-ing) vs 과거분사(-ed)의 원리', body: '6강 수동태 원리가 그대로 이어집니다! 꾸밈을 받는 명사가 동작을 "하면" -ing(a growing market 성장하는 시장), 동작을 "당하면" -ed(a revised policy 수정된 정책)입니다.' },
      { title: '예외의 원리: 전치사 to + V-ing', body: 'look forward to(고대하다), be committed to(헌신하다), contribute to(기여하다)의 to는 화살표 to부정사가 아니라 "전치사 to(~에)"입니다. 따라서 뒤에 반드시 명사나 V-ing가 옵니다(look forward to meeting you).' }
    ],
    checks: [
      { q: '"We look forward to _____ from you soon."에 알맞은 형태는?', opts: ['hear', 'hearing', 'heard', 'hears'], ans: 1, why: 'look forward to의 to는 전치사이므로 뒤에 동명사 hearing이 와야 합니다.' },
      { q: '"Please review the _____ contract before signing." (서명 전 "수정된" 계약서)', opts: ['revising', 'revised', 'revise', 'revises'], ans: 1, why: '계약서(contract)는 스스로 수정하는 게 아니라 수정되는(수동) 대상이므로 과거분사 revised가 맞습니다.' },
      { q: '한 문장에 접속사 없이 진짜 동사가 2개 들어가면 안 되는 것을 해결하는 장치는?', opts: ['관사(a/the)', '준동사(to V · V-ing · p.p.)', '감탄사', '인칭대명사'], ans: 1, why: '진짜 동사는 1개만 남기고, 추가 동작은 준동사(to V, V-ing, p.p.)로 변신시켜야 문장이 성립합니다.' }
    ]
  },
  {
    id: 's0-8', num: '08', title: '문장 연결의 완성: 접속사 · 관계사 · 전치사', subtitle: '구(단어) vs 절(문장)을 구분하고 긴 복문을 자유자재로 조립하기',
    prev: ['s0-3', 's0-7'], next: [], part5Links: ['g23', 'g30'],
    intuitionKo: '초보자가 가장 자주 틀리는 토익 문제는 "because vs because of", "although vs despite", "which vs where"입니다. 한국어 뜻이 똑같아 보이기 때문입니다.',
    intuitionEn: '뜻이 같아도 [뒤에 주어+동사(절)가 오면 접속사], [뒤에 명사 덩어리(구)만 오면 전치사]입니다. 이 기준 하나만 서면 문장 연결 구조 전체가 하나로 정리됩니다.',
    layers: [
      { label: '1층 · 단문 뼈대', en: 'Sales increased.', ko: '매출이 증가했다.', note: '주어+동사 1쌍으로 이루어진 단문입니다.', chips: [['Sales', 'S', 's'], ['increased', 'V', 'v']] },
      { label: '2층 · 전치사구(명사만 연결)', en: 'Despite higher costs, sales increased.', ko: '더 높은 비용에도 불구하고, 매출이 증가했다.', note: 'higher costs는 동사가 없는 명사 덩어리(구)이므로 전치사 Despite를 씁니다.', chips: [['Despite higher costs,', '전치사+명사(구)', 'm'], ['sales increased', '주절(S+V)', 's']] },
      { label: '3층 · 부사절 접속사(문장 연결)', en: 'Although costs rose, sales increased.', ko: '비용이 올랐음에도 불구하고, 매출이 증가했다.', note: 'costs rose는 [주어+동사(절)]이므로 접속사 Although가 필요합니다.', chips: [['Although costs rose,', '접속사+S+V(절)', 'c'], ['sales increased', '주절(S+V)', 's']] },
      { label: '4층 · 관계대명사절(명사 확장 완성)', en: 'Although costs rose, the team that launched the new app increased sales.', ko: '비용이 올랐음에도, 새 앱을 출시한 팀은 매출을 늘렸다.', note: '1~8강 모든 원리가 하나로 합쳐진 실전 복문! 이제 Part 5·6·7을 스스로 해부할 준비가 끝났습니다.', chips: [['Although costs rose,', '부사절', 'c'], ['the team', '주어(S)', 's'], ['that launched the new app', '관계절(명사 수식)', 'm'], ['increased sales', 'V + O', 'v']] }
    ],
    rules: [
      { title: '접속사(절) vs 전치사(구) 핵심 짝 3세트', body: '① 이유: because(절) vs because of / due to(구)  ② 양보: although / even though(절) vs despite / in spite of(구)  ③ 기간: while(절) vs during(구).' },
      { title: '관계대명사(who/which/that)의 정체', body: '앞 명사를 꾸미는 "형용사 역할의 문장(절)"입니다. 사람 뒤엔 who, 사물 뒤엔 which, 둘 다 되는 만능은 that입니다. 관계사 뒤 문장에는 주어 또는 목적어 1자리가 비어 있습니다.' },
      { title: 'Step 0 완주 후 뻗어가는 길', body: '이제 [품사 → 5형식 → 수식어 → 수일치 → 시제 → 수동태 → 준동사 → 문장 연결] 8개의 기둥이 모두 세워졌습니다. Part 5 실전 단원, Part 6 지문, 4단계 지문 독해실에서 이 8개 원리가 실제로 어떻게 작동하는지 직접 확인해 보세요!' }
    ],
    checks: [
      { q: '"_____ the heavy rain, the outdoor event was canceled."에 알맞은 것은?', opts: ['Because', 'Due to', 'Although', 'While'], ans: 1, why: 'the heavy rain은 동사가 없는 명사 덩어리(구)이므로 전치사 Due to(~때문에)가 맞습니다.' },
      { q: '"_____ the budget was limited, the team finished on time."에 알맞은 것은?', opts: ['Despite', 'In spite of', 'Although', 'During'], ans: 2, why: 'the budget(S) + was(V)라는 완전한 절이 이어지므로 접속사 Although가 필요합니다.' },
      { q: '"The engineer _____ designed this system won an award."에서 빈칸에 알맞은 관계사는?', opts: ['who', 'which', 'where', 'during'], ans: 0, why: '선행사 The engineer가 사람이고 뒤에 동사 designed의 주어 자리가 비어 있으므로 주격 관계대명사 who가 맞습니다.' }
    ]
  }
];

function renderStep0View() {
  const chIdx = Math.max(0, Math.min(STEP0_CHAPTERS.length - 1, Number(state.step0Idx) || 0));
  const ch = STEP0_CHAPTERS[chIdx];
  const layerIdx = Math.max(0, Math.min(ch.layers.length - 1, Number(state.step0LayerIdx) || 0));
  const layer = ch.layers[layerIdx];
  const s0Ans = (state.step0Answers && typeof state.step0Answers === 'object') ? state.step0Answers : {};
  const showGloss = Boolean(state.step0ShowGlossary);

  const isChapterDone = (c) => c.checks.every((_, qi) => Number(s0Ans[`${c.id}:${qi}`]) === c.checks[qi].ans);
  const doneCount = STEP0_CHAPTERS.filter(isChapterDone).length;
  const pct = Math.round((doneCount / STEP0_CHAPTERS.length) * 100);

  const chipStyle = (role) => {
    const map = {
      s: 'background:#17191E;color:#fff;',
      v: 'background:#3258C4;color:#fff;',
      o: 'background:#EEF2FB;color:#244293;border:1px solid #C9D6F5;',
      m: 'background:#F1F5F9;color:#334155;border:1px solid #CBD5E1;',
      c: 'background:#FFFBEB;color:#92400E;border:1px solid #FDE68A;'
    };
    return map[role] || map.m;
  };

  const prevLinks = ch.prev.map((id) => {
    const idx = STEP0_CHAPTERS.findIndex((x) => x.id === id);
    const c = STEP0_CHAPTERS[idx];
    return c ? `<button type="button" data-s0-idx="${idx}" class="vb-s0-link-chip">← ${c.num}강 ${esc(c.title.split(':')[0])}</button>` : '';
  }).join('');
  const nextLinks = ch.next.map((id) => {
    const idx = STEP0_CHAPTERS.findIndex((x) => x.id === id);
    const c = STEP0_CHAPTERS[idx];
    return c ? `<button type="button" data-s0-idx="${idx}" class="vb-s0-link-chip next">${c.num}강 ${esc(c.title.split(':')[0])} →</button>` : '';
  }).join('');
  const p5Links = (ch.part5Links || []).map((uid) => {
    const u = GRAMMAR_UNIT_MAP[uid];
    return u ? `<button type="button" data-select-grammar="${u.id}" class="vb-s0-link-chip p5">실전 ${u.code} ${esc(u.title)} →</button>` : '';
  }).join('');

  return `
    <div class="vb-s0-wrap" style="word-break:keep-all;">
      <!-- 상단 헤더 & 진도율 & 용어 사전 토글 -->
      <div class="vb-g-card vb-s0-hero">
        <div class="vb-s0-hero-top">
          <div>
            <div class="vb-g-eyebrow">STEP 0 · 원리 기반 영어 기본기 마스터 (${doneCount}/${STEP0_CHAPTERS.length}강 완료 · ${pct}%)</div>
            <h2 class="vb-g-title" style="margin-top:4px;">${ch.num}. ${esc(ch.title)}</h2>
            <p class="vb-s0-sub">${esc(ch.subtitle)}</p>
          </div>
          <button type="button" data-s0-toggle-gloss class="vb-g-btn ${showGloss ? 'is-on' : ''}">${showGloss ? '용어 사전 닫기' : '문법 용어 1초 사전'}</button>
        </div>
        <div class="vb-s0-prog"><div style="width:${pct}%"></div></div>
        <div class="vb-s0-nav-pills">
          ${STEP0_CHAPTERS.map((item, idx) => {
            const done = isChapterDone(item);
            return `<button type="button" data-s0-idx="${idx}" class="vb-s0-pill${idx === chIdx ? ' is-on' : ''}${done ? ' is-done' : ''}"><span>${item.num}</span><b>${esc(item.title.split(':')[0])}</b>${done ? '<i>✓</i>' : ''}</button>`;
          }).join('')}
        </div>
      </div>

      ${showGloss ? `
        <div class="vb-g-card vb-s0-gloss">
          <div class="vb-s0-sec-head">
            <h3>문법 용어 1초 원리 사전 (${STEP0_GLOSSARY.length}개 핵심 용어)</h3>
            <p>모르는 문법 용어가 나올 때마다 암기하지 말고 한 줄 원리와 짧은 예문으로 바로 확인하세요.</p>
          </div>
          <div class="vb-s0-gloss-grid">
            ${STEP0_GLOSSARY.map((g) => `
              <div class="vb-s0-gloss-item">
                <b>${esc(g.term)}</b>
                <p>${esc(g.def)}</p>
                <code>${esc(g.ex)}</code>
              </div>
            `).join('')}
          </div>
        </div>
      ` : ''}

      <!-- 지식 연계 지도 (이전 적층 → 지금 원리 → 뻗어가는 확장) -->
      <div class="vb-g-card vb-s0-map">
        <div class="vb-s0-map-col">
          <span class="vb-s0-map-lbl">이전 적층 (선수 원리)</span>
          <div class="vb-s0-map-chips">${prevLinks || '<span class="vb-s0-muted">첫 출발점 · 선수 지식 없음</span>'}</div>
        </div>
        <div class="vb-s0-map-col">
          <span class="vb-s0-map-lbl">뻗어가는 확장 (연계 단원)</span>
          <div class="vb-s0-map-chips">${nextLinks}${p5Links}</div>
        </div>
      </div>

      <!-- ① 한국어 vs 영어 핵심 직관 대비 -->
      <div class="vb-g-card">
        <div class="vb-s0-sec-head">
          <span class="vb-s0-badge">① 원리 이해</span>
          <h3>왜 영어가 불편하게 느껴졌을까? (한국어 vs 영어 사고방식)</h3>
        </div>
        <div class="vb-s0-compare">
          <div class="vb-s0-cmp-box ko">
            <div class="vb-s0-cmp-tag">한국어 감각 (익숙한 방식)</div>
            <p>${esc(ch.intuitionKo)}</p>
          </div>
          <div class="vb-s0-cmp-box en">
            <div class="vb-s0-cmp-tag">영어의 작동 원리 (핵심 전환)</div>
            <p>${esc(ch.intuitionEn)}</p>
          </div>
        </div>
      </div>

      <!-- ② 인터랙티브 4층 문장 적층기 -->
      <div class="vb-g-card">
        <div class="vb-s0-sec-head">
          <span class="vb-s0-badge">② 지식의 적층</span>
          <h3>문장이 1층에서 4층으로 자라는 과정을 직접 눌러 보세요</h3>
        </div>
        <div class="vb-s0-layer-tabs">
          ${ch.layers.map((ly, li) => `<button type="button" data-s0-layer="${li}" class="vb-s0-ltab${li === layerIdx ? ' is-on' : ''}">${esc(ly.label)}</button>`).join('')}
        </div>
        <div class="vb-s0-stage">
          <div class="vb-s0-stage-top">
            <div class="vb-s0-stage-en">${esc(layer.en)}</div>
            <div class="vb-s0-audio-row">
              <button type="button" data-speak-word="${esc(layer.en.replace(/[()]/g, ''))}" data-speak-lang="en-US" data-speak-marker="s0-us" class="vb-s0-abtn on">US</button>
              <button type="button" data-speak-word="${esc(layer.en.replace(/[()]/g, ''))}" data-speak-lang="en-GB" data-speak-marker="s0-uk" class="vb-s0-abtn">UK</button>
              <button type="button" data-speak-word="${esc(layer.en.replace(/[()]/g, ''))}" data-speak-lang="en-AU" data-speak-marker="s0-au" class="vb-s0-abtn">AU</button>
            </div>
          </div>
          <div class="vb-s0-stage-ko">${esc(layer.ko)}</div>
          <div class="vb-s0-chips">
            ${layer.chips.map(([txt, roleLbl, tone]) => `<span class="vb-s0-chip" style="${chipStyle(tone)}"><b>${esc(txt)}</b><i>${esc(roleLbl)}</i></span>`).join('')}
          </div>
          <div class="vb-s0-stage-note">${esc(layer.note)}</div>
          <div class="vb-s0-stage-nav">
            <button type="button" data-s0-layer="${Math.max(0, layerIdx - 1)}" ${layerIdx === 0 ? 'disabled' : ''} class="vb-g-btn">← 이전 층</button>
            <span class="vb-s0-muted">${layerIdx + 1} / ${ch.layers.length}층 적층 중</span>
            <button type="button" data-s0-layer="${Math.min(ch.layers.length - 1, layerIdx + 1)}" ${layerIdx === ch.layers.length - 1 ? 'disabled' : ''} class="vb-g-btn is-on">다음 층 쌓기 →</button>
          </div>
        </div>
      </div>

      <!-- ③ 규칙과 예외의 논리 -->
      <div class="vb-g-card">
        <div class="vb-s0-sec-head">
          <span class="vb-s0-badge">③ 규칙과 예외의 논리</span>
          <h3>무조건 외우지 말고 "왜 그런지" 원리로 납득하세요</h3>
        </div>
        <div class="vb-s0-rules">
          ${ch.rules.map((r, ri) => `
            <div class="vb-s0-rule">
              <div class="vb-s0-rule-num">0${ri + 1}</div>
              <div>
                <h4>${esc(r.title)}</h4>
                <p>${esc(r.body)}</p>
              </div>
            </div>
          `).join('')}
        </div>
      </div>

      <!-- ④ 원리 확인 체크 -->
      <div class="vb-g-card">
        <div class="vb-s0-sec-head">
          <span class="vb-s0-badge">④ 원리 확인 체크</span>
          <h3>요령이 아닌 구조 이해로 3문항을 확인해 보세요</h3>
        </div>
        <div class="vb-p6-qs">
          ${ch.checks.map((ck, qi) => {
            const key = `${ch.id}:${qi}`;
            const hasPicked = Object.prototype.hasOwnProperty.call(s0Ans, key);
            const picked = Number(s0Ans[key]);
            const ok = hasPicked && picked === ck.ans;
            return `
              <div class="vb-p6-q">
                <div class="vb-p6-qnum">확인 ${qi + 1}. ${esc(ck.q)}</div>
                <div class="vb-g-opts" style="margin-top:8px;">
                  ${ck.opts.map((opt, oi) => {
                    let cls = '';
                    if (hasPicked) cls = oi === ck.ans ? 'is-ans' : (oi === picked ? 'is-wrong' : 'is-dim');
                    return `<button type="button" class="vb-g-opt ${cls}" data-s0-ans="${key}" data-s0-opt="${oi}"><kbd>${oi + 1}</kbd><span>${esc(opt)}</span></button>`;
                  }).join('')}
                  ${grammarDontKnowBtn(`data-s0-ans="${key}" data-s0-opt="-1"`, ck.opts.length + 1, hasPicked ? (picked === -1 ? 'is-wrong' : 'is-dim') : '', false)}
                </div>
                ${hasPicked ? `
                  <div class="vb-g-fb ${ok ? 'ok' : 'bad'}" role="status" aria-live="polite" style="margin-top:10px;">
                    <strong>${ok ? '원리를 정확히 잡으셨습니다' : `${picked === -1 ? '모름 · ' : ''}오답 · 정답은 ${ck.ans + 1}번 (${esc(ck.opts[ck.ans])})`}</strong>
                    <p>${esc(ck.why)}</p>
                  </div>
                ` : ''}
              </div>
            `;
          }).join('')}
        </div>
        <div class="vb-s0-footer-nav">
          <button type="button" data-s0-idx="${Math.max(0, chIdx - 1)}" ${chIdx === 0 ? 'disabled' : ''} class="vb-g-btn">← 이전 강</button>
          ${chIdx < STEP0_CHAPTERS.length - 1
            ? `<button type="button" data-s0-idx="${chIdx + 1}" class="vb-g-btn is-on">다음 강 적층: ${STEP0_CHAPTERS[chIdx + 1].num}. ${esc(STEP0_CHAPTERS[chIdx + 1].title.split(':')[0])} →</button>`
            : `<button type="button" data-grammar-view="part6" class="vb-g-btn is-on">Step 0 완주! Part 6 실전 지문 도전 →</button>`}
        </div>
      </div>

      <!-- ⑤ 내 문장 직접 해부 실험실 (compromise 실시간 품사·도식) -->
      <div class="vb-g-card">
        <div class="vb-s0-sec-head">
          <span class="vb-s0-badge">⑤ 실전 적용 실험실</span>
          <h3>아무 영어 문장이나 넣어 품사·수식 구조를 바로 확인해 보세요</h3>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
          <input id="s0-sandbox-input" type="text" value="${esc(state.step0Sandbox || 'The regional manager carefully reviewed the quarterly report before Friday.')}" placeholder="영어 문장을 입력하세요..." style="flex:1;min-width:220px;padding:9px 12px;border-radius:10px;border:1px solid #CBD5E1;font-size:13px;" />
          <button type="button" data-s0-run-sandbox class="vb-g-btn is-on">문장 해부</button>
          <button type="button" data-speak-word="${esc(state.step0Sandbox || 'The regional manager carefully reviewed the quarterly report before Friday.')}" data-speak-lang="en-US" class="vb-g-btn">US 듣기</button>
        </div>
        ${vbRenderPosDiagramHtml(state.step0Sandbox || 'The regional manager carefully reviewed the quarterly report before Friday.')}
      </div>

      <!-- ⑥ 필수·토익·비즈니스 단계별 단어 학습 -->
      <div class="vb-g-card">
        <div class="vb-s0-sec-head">
          <span class="vb-s0-badge">⑥ 단계별 단어 연계</span>
          <h3>기본기 문법과 함께 필수·토익·비즈니스 단계별 단어를 쌓아 올리세요</h3>
          <p>기초 필수 → 토익 핵심 → 비즈니스 실무 순서로 단어장 학습을 바로 시작할 수 있습니다.</p>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:8px;">
          <button type="button" data-corpus-tier-study="ngsl" class="vb-g-btn is-on">기초 필수 (1,716단어) 학습 →</button>
          <button type="button" data-corpus-tier-study="tsl" class="vb-g-btn">토익 핵심 (718단어) →</button>
          <button type="button" data-corpus-tier-study="bsl" class="vb-g-btn">비즈니스 실무 (1,028단어) →</button>
        </div>
      </div>
    </div>
  `;
}


function grammarEnsureState() {
  if (!state.grammarStats || typeof state.grammarStats !== 'object' || Array.isArray(state.grammarStats)) {
    state.grammarStats = migrateGrammarDrillAnswers(state.grammarDrillAnswers, {});
  }
  state.grammarSrs = normalizeGrammarSrs(state.grammarSrs);
  if (!Array.isArray(state.grammarMocks)) state.grammarMocks = [];
  if (!GRAMMAR_UNIT_MAP[state.activeGrammarId]) state.activeGrammarId = GRAMMAR_GROUPS[0].units[0];
  if (!['home', 'step0', 'concept', 'practice', 'part6'].includes(state.grammarView)) state.grammarView = 'home';
  const ss = state.grammarSession;
  if (ss && (typeof ss !== 'object' || !Array.isArray(ss.keys) || !ss.keys.length || !ss.keys.every((k) => getGrammarItem(k)))) {
    state.grammarSession = null;
  } else if (ss) {
    if (!ss.answers || typeof ss.answers !== 'object') ss.answers = {};
    ss.pos = Math.min(Math.max(0, Number(ss.pos) || 0), ss.keys.length - 1);
    if (ss.kind === 'mock' && !ss.finishedAt && grammarMockLeftSec(ss) <= 0) grammarCloseMock(ss, Date.now());
  }
}

function grammarRetention() {
  return Number(state.fsrsRetention) || 0.9;
}

function grammarRecord(key, ok, nowMs = Date.now()) {
  state.grammarStats = recordGrammarAttempt(state.grammarStats, key, ok, nowMs);
  state.grammarSrs = recordGrammarAnswer(state.grammarSrs, key, ok, nowMs, { desiredRetention: grammarRetention() });
  state.dailyLog = bumpDailyLog(state.dailyLog, 'grammar', 1, nowMs);
}

function grammarCurriculum() {
  return GRAMMAR_GROUPS.flatMap((g) => g.units).map((id) => GRAMMAR_UNIT_MAP[id]).filter(Boolean);
}

/** 다음에 공부할 단원: 커리큘럼 순서에서 아직 80% 숙달 전인 첫 단원 */
function grammarNextUnit(stats) {
  const list = grammarCurriculum();
  return list.find((u) => grammarUnitMastery(u, stats).mastered < Math.ceil(u.drills.length * 0.8)) || list[0];
}

function grammarGroupLabel(unit) {
  const g = GRAMMAR_GROUPS.find((x) => x.id === unit.group);
  return g ? g.label : '';
}

function grammarPct(c, n) {
  return n ? Math.round((c / n) * 100) : 0;
}

function grammarFmtSec(sec) {
  const s = Math.max(0, Math.round(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function grammarFmtDate(ms) {
  const d = new Date(ms);
  return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

// ----- 세션 (단원 연습 · 다시 풀기 · 복습 · 실전 모의) ------------------------
function grammarStartSession(kind, opts = {}) {
  grammarEnsureState();
  const now = Date.now();
  const seed = `${kind}-${now.toString(36)}`;
  let keys = [];
  let unitId = null;
  let title = GRAMMAR_KIND_LABEL[kind] || '문법';
  if (kind === 'practice') {
    const unit = GRAMMAR_UNIT_MAP[opts.unitId] || GRAMMAR_UNIT_MAP[state.activeGrammarId] || GRAMMAR_UNITS[0];
    keys = pickGrammarPracticeSet(unit, state.grammarStats, { size: GRAMMAR_PRACTICE_SIZE, seed, wrongOnly: Boolean(opts.wrongOnly) });
    if (opts.wrongOnly) keys = keys.filter((k) => state.grammarStats[k] && !state.grammarStats[k].ok);
    unitId = unit.id;
    title = `${unit.code} ${unit.title}`;
    state.activeGrammarId = unit.id;
  } else if (kind === 'retry') {
    keys = (opts.keys || []).filter((k) => getGrammarItem(k));
    title = opts.title || title;
  } else if (kind === 'review') {
    keys = grammarReviewQueue(state.grammarSrs, now).slice(0, 20);
  } else if (kind === 'mock') {
    keys = buildGrammarMockSet(state.grammarStats, { size: opts.size || 30, seed, units: opts.units || null, nowMs: now });
  }
  if (!keys.length) {
    showToast(kind === 'review' ? '지금 복습할 문법 문제가 없어요.' : '풀 문제가 없어요.', 'info');
    return;
  }
  stopGrammarMockTimer();
  state.grammarSession = {
    kind, unitId, keys, seed, title, pos: 0, answers: {},
    startedAt: now, finishedAt: 0,
    limitSec: kind === 'mock' ? keys.length * GRAMMAR_MOCK_SEC_PER_ITEM : 0
  };
  if (state.role === 'tutor') state.tutorTab = 'grammar';
  else state.studentTab = 'grammar';
  saveState();
  render();
  window.scrollTo({ top: 0 });
}

function grammarMockLeftSec(ss, nowMs = Date.now()) {
  return ss.limitSec - (nowMs - ss.startedAt) / 1000;
}

/** 모의 채점: 답한 문항만 숙달·복습 기록에 반영하고, 결과를 모의 기록에 남긴다 */
function grammarCloseMock(ss, nowMs) {
  ss.finishedAt = nowMs;
  ss.keys.forEach((k, i) => {
    const it = getGrammarItem(k);
    if (it && ss.answers[i] != null) grammarRecord(k, ss.answers[i] === it.drill.ans, nowMs);
  });
  const g = gradeGrammarSession(ss.keys, ss.answers);
  const usedSec = Math.min(ss.limitSec, Math.round((nowMs - ss.startedAt) / 1000));
  state.grammarMocks = [{ at: nowMs, n: g.total, c: g.correct, sec: usedSec, by: g.byUnit.map((u) => [u.unitId, u.n, u.c]) }, ...(state.grammarMocks || [])].slice(0, 20);
}

function grammarFinishSession() {
  const ss = state.grammarSession;
  if (!ss || ss.finishedAt) return;
  stopGrammarMockTimer();
  if (ss.kind === 'mock') grammarCloseMock(ss, Date.now());
  else ss.finishedAt = Date.now();
  saveState();
  render();
  window.scrollTo({ top: 0 });
}

function grammarAnswer(i, opt) {
  const ss = state.grammarSession;
  if (!ss || ss.finishedAt || i !== ss.pos) return;
  const item = getGrammarItem(ss.keys[i]);
  if (!item || !(item.drill.opts.includes(opt) || vbIsDontKnow(opt))) return;
  if (ss.kind === 'mock') {
    ss.answers[i] = opt;
  } else {
    if (ss.answers[i] != null) return;
    ss.answers[i] = opt;
    grammarRecord(item.key, opt === item.drill.ans);
  }
  saveState();
  render();
  if (ss.kind !== 'mock' && typeof speakText === 'function') {
    try {
      if (typeof localStorage === 'undefined' || localStorage.getItem('vb_g_autospeak') !== '0') {
        const fullSent = String(item.drill.q || '').replace(/_{2,}/g, item.drill.ans);
        if (fullSent) speakText(fullSent, 'en-US', 0.95, 'g-sent');
      }
    } catch (e) {}
  }
}

function grammarMove(step) {
  const ss = state.grammarSession;
  if (!ss || ss.finishedAt) return;
  if (step > 0 && ss.kind !== 'mock' && ss.answers[ss.pos] == null) return;
  if (step > 0 && ss.pos + 1 >= ss.keys.length) { grammarFinishSession(); return; }
  ss.pos = Math.min(ss.keys.length - 1, Math.max(0, ss.pos + step));
  saveState();
  render();
}

function stopGrammarMockTimer() {
  if (grammarMockTimer) { clearInterval(grammarMockTimer); grammarMockTimer = null; }
}

function startGrammarMockTimer() {
  stopGrammarMockTimer();
  const ss = state.grammarSession;
  if (!ss || ss.kind !== 'mock' || ss.finishedAt) return;
  grammarMockTimer = setInterval(() => {
    const cur = state.grammarSession;
    if (!cur || cur !== ss || cur.finishedAt) { stopGrammarMockTimer(); return; }
    if (typeof document !== 'undefined' && document.getElementById('vb-exit')) {
      cur.startedAt += 1000;
      return;
    }
    const left = grammarMockLeftSec(cur);
    const el = document.getElementById('vb-g-timer');
    if (el) {
      el.textContent = grammarFmtSec(left);
      el.classList.toggle('low', left <= 60);
    }
    if (left <= 0) {
      showToast('시간이 끝나 자동으로 채점했어요.', 'info');
      grammarFinishSession();
    }
  }, 1000);
}

// ----- 공통 조각 --------------------------------------------------------------
function grammarSentenceHtml(q, fill) {
  const parts = String(q).split('______');
  const blank = `<span class="vb-g-blank${fill ? ' fill' : ''}">${fill ? esc(fill) : '&nbsp;'}</span>`;
  return parts.map(esc).join(blank);
}

function grammarLevelChip(level) {
  const cls = level === 'weak' ? ' weak' : (level === 'strong' ? ' good' : (level === 'ok' ? ' mid' : ''));
  return `<span class="vb-g-lv${cls}">${GRAMMAR_LEVEL_LABEL[level] || ''}</span>`;
}

function grammarBar(value, total, tone = '') {
  const pct = total ? Math.round((value / total) * 100) : 0;
  return `<span class="vb-g-bar${tone ? ` ${tone}` : ''}" aria-hidden="true"><i style="width:${pct}%"></i></span>`;
}

function grammarItemMap(unit, stats) {
  return `
    <div class="vb-g-map" aria-label="문항별 기록">
      ${unit.drills.map((d, i) => {
        const r = stats[grammarItemKey(unit.id, i)];
        const cls = !r ? '' : (r.ok ? ' ok' : ' bad');
        const tip = !r ? '아직 안 푼 문제' : (r.ok ? `맞힘 (${r.c}/${r.n})` : `틀림 (${r.c}/${r.n})`);
        return `<span class="c${cls}" title="${i + 1}번 · ${tip}">${i + 1}</span>`;
      }).join('')}
    </div>
    <p class="vb-g-legend"><span><i class="ok"></i>마지막에 맞힘</span><span><i class="bad"></i>마지막에 틀림</span><span><i></i>아직 안 품</span></p>
  `;
}

// ----- 문제 화면 -----------------------------------------------------------------
function renderGrammarSessionHead(ss) {
  const isMock = ss.kind === 'mock';
  const done = Boolean(ss.finishedAt);
  const left = isMock && !done ? grammarMockLeftSec(ss) : 0;
  return `
    <div class="vb-g-card vb-g-head">
      <div class="vb-g-headrow">
        <div>
          <div class="vb-g-eyebrow">${esc(GRAMMAR_KIND_LABEL[ss.kind] || '문법')}${isMock ? ` · ${ss.keys.length}문항 · ${Math.round(ss.limitSec / 60)}분` : ''}</div>
          <h2 class="vb-g-title">${esc(ss.kind === 'practice' || ss.kind === 'retry' ? ss.title : (GRAMMAR_KIND_LABEL[ss.kind] || ss.title))}</h2>
        </div>
        <div class="vb-g-headside">
          ${isMock && !done ? `<span class="vb-g-timer${left <= 60 ? ' low' : ''}" id="vb-g-timer" aria-label="남은 시간">${grammarFmtSec(left)}</span>` : ''}
          <button type="button" class="vb-g-btn" data-grammar-close>${isMock && !done ? '그만두기' : '닫기'}</button>
        </div>
      </div>
    </div>
  `;
}

// v10.6: 4지선다 뒤 5번째 선지 '모름' (오답 · 복습 등록). attrs = 기존 보기와 같은 data-* 속성
function grammarDontKnowBtn(attrs, n, cls, disabled) {
  return `<button type="button" class="vb-g-opt vb-g-opt-dk ${cls || ''}" ${attrs} ${disabled ? 'disabled' : ''} aria-label="${n}번 모름 (오답 · 복습 등록)"><kbd>${n}</kbd><span>모름</span><em>오답 · 복습 등록</em></button>`;
}

function renderGrammarSessionQuestion(ss) {
  const item = getGrammarItem(ss.keys[ss.pos]);
  const d = item.drill;
  const opts = grammarShuffledOptions(d, `${ss.seed}|${ss.pos}`);
  const isMock = ss.kind === 'mock';
  const chosen = ss.answers[ss.pos];
  const reveal = !isMock && chosen != null;
  const ok = reveal && chosen === d.ans;
  const answeredIdx = Object.keys(ss.answers).map(Number);
  const correct = answeredIdx.filter((i) => { const it = getGrammarItem(ss.keys[i]); return it && ss.answers[i] === it.drill.ans; }).length;
  const total = ss.keys.length;
  const last = ss.pos + 1 >= total;
  const side = isMock ? `답한 문제 ${answeredIdx.length} / ${total}` : `정답 ${correct} · 푼 문제 ${answeredIdx.length}`;
  return `
    <div class="vb-g-card vb-g-q">
      <div class="vb-g-qtop">
        <div class="vb-study-count"><strong>${ss.pos + 1}</strong><span>/ ${total}</span><span class="vb-study-cat">${esc(isMock ? 'Part 5' : `${item.unit.code} ${item.unit.title}`)}</span></div>
        <span class="vb-g-score">${side}</span>
      </div>
      <div class="vb-study-progress"><div style="width:${Math.round(((isMock ? answeredIdx.length : answeredIdx.length) / total) * 100)}%"></div></div>
      <p class="vb-g-sentence">${grammarSentenceHtml(d.q, reveal ? d.ans : (isMock && chosen != null && !vbIsDontKnow(chosen) ? chosen : ''))}</p>
      <div class="vb-g-opts">
        ${opts.map((opt, i) => {
          let cls = '';
          if (reveal) cls = opt === d.ans ? 'is-ans' : (opt === chosen ? 'is-wrong' : 'is-dim');
          else if (isMock && opt === chosen) cls = 'is-sel';
          return `<button type="button" class="vb-g-opt ${cls}" data-gs-opt="${ss.pos}" data-gopt="${esc(opt)}" ${reveal ? 'disabled' : ''}><kbd>${i + 1}</kbd><span>${esc(opt)}</span></button>`;
        }).join('')}
        ${grammarDontKnowBtn(`data-gs-opt="${ss.pos}" data-gopt="${VB_DONT_KNOW}"`, opts.length + 1, reveal ? (vbIsDontKnow(chosen) ? 'is-wrong' : 'is-dim') : (isMock && vbIsDontKnow(chosen) ? 'is-sel' : ''), reveal)}
      </div>
      ${reveal ? `
        <div class="vb-g-fb ${ok ? 'ok' : 'bad'}" role="status" aria-live="polite">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
            <strong>${ok ? '정답입니다' : `${vbIsDontKnow(chosen) ? '모름 · ' : ''}오답 · 정답은 ${esc(d.ans)}`}</strong>
            <div style="display:inline-flex;align-items:center;gap:6px;">
              <button type="button" class="vb-g-walk-speak" style="width:auto;padding:0 9px;gap:4px;font-size:11.5px;font-weight:700;" data-speak-word="${esc(String(d.q || '').replace(/_{2,}/g, d.ans))}" data-speak-lang="en-US" data-speak-rate="0.95" data-speak-marker="g-sent"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg><span>문장 듣기</span></button>
              <button type="button" class="vb-g-walk-speak" style="width:auto;padding:0 9px;font-size:11.5px;font-weight:700;" data-g-autospeak-toggle>${(typeof localStorage !== 'undefined' && localStorage.getItem('vb_g_autospeak') === '0') ? '자동낭독 OFF' : '자동낭독 ON'}</button>
            </div>
          </div>
          ${ok ? '' : `<div class="vb-g-coach-cmp"><span class="mine">내 선택: ${esc(chosen)}</span><span class="ans">정답: ${esc(d.ans)}</span></div>`}
          <p>${esc(d.exp)}</p>
          ${ok ? '' : `<div class="vb-g-coach-tip"><b>${esc(item.unit.code)} 핵심 원리</b>${esc(String(item.unit.formula || '').split(/\s+\/\s+/)[0])}</div><p class="vb-g-note">이 문제는 문법 복습 목록에 자동 저장했어요.</p>`}
        </div>
        <button type="button" class="vb-study-reveal vb-g-next" data-gs-next>${last ? '결과 보기' : '다음 문제'} <kbd>Enter</kbd></button>
      ` : isMock ? `
        <div class="vb-g-navrow">
          <button type="button" class="vb-g-btn" data-gs-prev ${ss.pos === 0 ? 'disabled' : ''}>이전</button>
          <button type="button" class="vb-study-reveal vb-g-next" data-gs-next>${last ? '제출하고 채점' : (chosen != null ? '다음 문제' : '건너뛰기')} <kbd>Enter</kbd></button>
        </div>
        <p class="vb-study-dock-hint">해설은 채점 후에 보여 드려요 · 숫자 키 1~5로 고르기 (5 = 모름 · 오답 및 복습 등록)</p>
      ` : '<p class="vb-study-dock-hint">숫자 키 1~5로도 고를 수 있어요 (5 = 모름 · 오답 및 복습 등록)</p>'}
    </div>
  `;
}

function renderGrammarSessionResult(ss) {
  const g = gradeGrammarSession(ss.keys, ss.answers);
  const isMock = ss.kind === 'mock';
  const acc = g.total ? g.correct / g.total : 0;
  const unit = ss.unitId ? GRAMMAR_UNIT_MAP[ss.unitId] : null;
  const mastery = unit ? grammarUnitMastery(unit, state.grammarStats) : null;
  const left = grammarReviewCounts(state.grammarSrs).total;
  let msg;
  if (isMock) {
    const usedSec = Math.min(ss.limitSec, Math.round((ss.finishedAt - ss.startedAt) / 1000));
    msg = `${grammarFmtSec(usedSec)} 사용 · 미응답 ${g.total - g.answered}문항. 정답률이 낮은 유형부터 10문항씩 연습하면 점수가 가장 빨리 오릅니다.`;
  } else if (ss.kind === 'review') {
    msg = left ? `아직 복습할 문제가 ${left}개 남았어요. 맞힌 문제는 기억 곡선에 맞춰 며칠 뒤 다시 나옵니다.` : '복습할 문제를 모두 정리했어요. 맞힌 문제는 기억 곡선에 맞춰 며칠 뒤 다시 나옵니다.';
  } else if (acc >= 0.9) {
    msg = '거의 완벽해요. 이 유형은 실전에서도 빠르게 풀 수 있습니다.';
  } else if (acc >= 0.7) {
    msg = '좋아요. 틀린 문제의 해설을 읽고 한 번 더 풀어 보세요.';
  } else {
    msg = '개념의 판별 순서를 다시 읽고, 틀린 문제를 다시 풀어 보세요.';
  }
  const byUnit = g.byUnit.map((u) => ({ ...u, unit: GRAMMAR_UNIT_MAP[u.unitId] })).filter((u) => u.unit)
    .sort((a, b) => (b.n - b.c) - (a.n - a.c) || (a.c / a.n) - (b.c / b.n));
  const weakUnits = byUnit.filter((u) => u.c < u.n);
  const byGroup = GRAMMAR_GROUPS.map((grp) => {
    const rows = byUnit.filter((u) => u.unit.group === grp.id);
    return { grp, n: rows.reduce((a, u) => a + u.n, 0), c: rows.reduce((a, u) => a + u.c, 0) };
  }).filter((x) => x.n > 0);
  return `
    <div class="vb-g-card vb-g-sum">
      <div class="vb-g-eyebrow">${esc(GRAMMAR_KIND_LABEL[ss.kind] || '')} 결과</div>
      <div class="vb-g-big">${g.correct}<span>/ ${g.total}</span>${isMock ? `<em>${g.score}점</em>` : ''}</div>
      <p class="vb-g-summary">${esc(msg)}</p>
      ${mastery ? `<p class="vb-g-mline">이 단원 숙달 <b>${mastery.mastered}</b> / ${mastery.total}문항 ${grammarBar(mastery.mastered, mastery.total, 'good')}</p>` : ''}
      ${isMock && byGroup.length ? `
        <h3 class="vb-g-h">영역별 결과</h3>
        <div class="vb-g-byunit">
          ${byGroup.map((x) => `
            <div class="vb-g-urow static">
              <span class="t">${esc(x.grp.label)}</span>
              ${grammarBar(x.c, x.n, x.c === x.n ? 'good' : (x.c / x.n < 0.5 ? 'bad' : ''))}
              <span class="s">${x.c}/${x.n}</span>
            </div>
          `).join('')}
        </div>
        ${weakUnits.length ? `
          <h3 class="vb-g-h">틀린 유형 · 누르면 단원으로</h3>
          <div class="vb-g-chips">
            ${weakUnits.map((u) => `<button type="button" class="vb-g-chip" data-select-grammar="${u.unitId}"><b>${esc(u.unit.code.slice(-2))}</b>${esc(u.unit.title)}<span>${u.n - u.c}</span></button>`).join('')}
          </div>
        ` : ''}
      ` : ''}
      ${g.wrongKeys.length ? `
        <h3 class="vb-g-h">틀린 문제 해설 ${g.wrongKeys.length}</h3>
        <div class="vb-g-wlist">
          ${ss.keys.map((k, i) => ({ k, i })).filter((x) => g.wrongKeys.includes(x.k)).map(({ k, i }) => {
            const it = getGrammarItem(k);
            const mine = ss.answers[i];
            return `
              <div class="vb-g-witem">
                <p class="q">${grammarSentenceHtml(it.drill.q, it.drill.ans)}</p>
                <p class="a">${mine != null ? `내 답 <b>${esc(mine)}</b> · ` : '<b>미응답</b> · '}정답 <b class="ok">${esc(it.drill.ans)}</b> · <span class="u">${esc(it.unit.code)} ${esc(it.unit.title)}</span></p>
                <p class="e">${esc(it.drill.exp)}</p>
              </div>
            `;
          }).join('')}
        </div>
      ` : ''}
      <div class="vb-g-actions">
        ${g.wrongKeys.length ? `<button type="button" class="vb-g-btn primary" data-grammar-retry>틀린 문제 다시 풀기 (${g.wrongKeys.length})</button>` : ''}
        ${ss.kind === 'practice' && unit ? `<button type="button" class="vb-g-btn${g.wrongKeys.length ? '' : ' primary'}" data-grammar-start="practice" data-unit="${unit.id}">새 10문항 풀기</button>` : ''}
        ${ss.kind === 'review' && left ? `<button type="button" class="vb-g-btn${g.wrongKeys.length ? '' : ' primary'}" data-grammar-start="review">이어서 복습 (${left})</button>` : ''}
        ${isMock && weakUnits.length ? `<button type="button" class="vb-g-btn" data-grammar-start="practice" data-unit="${weakUnits[0].unitId}">가장 약한 유형 연습: ${esc(weakUnits[0].unit.title)}</button>` : ''}
        ${isMock ? '<button type="button" class="vb-g-btn" data-grammar-start="mock">새 모의고사</button>' : ''}
        <button type="button" class="vb-g-btn" data-grammar-home>학습 현황</button>
      </div>
    </div>
  `;
}

// ----- 학습 현황 (진단) ----------------------------------------------------------
function renderGrammarHome() {
  const stats = state.grammarStats;
  const diag = grammarDiagnosis(stats);
  const totalItems = grammarTotalItems();
  const mastered = diag.units.reduce((a, u) => a + u.mastered, 0);
  const counts = grammarReviewCounts(state.grammarSrs);
  const next = grammarNextUnit(stats);
  const nextM = grammarUnitMastery(next, stats);
  const lastMock = (state.grammarMocks || [])[0];
  const isTutor = state.role === 'tutor';
  return `
    <div class="vb-g-card vb-g-head">
      <div class="vb-g-headrow">
        <div>
          <div class="vb-g-eyebrow">TOEIC Part 5 문법 · ${GRAMMAR_UNITS.length}단원 · ${totalItems}문항</div>
          <h2 class="vb-g-title">${isTutor ? '문법 단원과 시험 출제' : '문법 학습 현황'}</h2>
        </div>
        ${isTutor ? '<button type="button" class="vb-g-btn primary" data-grammar-assign="">문법 시험 출제</button>' : ''}
      </div>
      <div class="vb-g-stats">
        <div><span>숙달한 문항</span><b>${mastered}<small>/ ${totalItems}</small></b></div>
        <div><span>연습한 단원</span><b>${diag.attempted}<small>/ ${GRAMMAR_UNITS.length}</small></b></div>
        <div><span>최근 모의</span><b>${lastMock ? `${lastMock.c}<small>/ ${lastMock.n}</small>` : '<small>기록 없음</small>'}</b></div>
      </div>
    </div>

    <div class="vb-g-ctas">
      <div class="vb-g-card vb-g-cta-card">
        <span class="k">이어서 학습</span>
        <h3>${esc(next.code)} ${esc(next.title)}</h3>
        <p>숙달 ${nextM.mastered}/${nextM.total}문항 · 개념을 읽고 10문항씩 풀어요.</p>
        <div class="row">
          <button type="button" class="vb-g-btn primary" data-grammar-start="practice" data-unit="${next.id}">10문항 풀기</button>
          <button type="button" class="vb-g-btn" data-select-grammar="${next.id}">개념 보기</button>
        </div>
      </div>
      <div class="vb-g-card vb-g-cta-card">
        <span class="k">복습</span>
        <h3>${counts.total ? `${counts.total}문항` : '복습할 문제 없음'}</h3>
        <p>${counts.total ? `틀린 문제 ${counts.wrong} · 다시 볼 때가 된 문제 ${counts.due}` : '틀린 문제는 여기로 모이고, 기억 곡선(FSRS)에 맞춰 다시 나옵니다.'}</p>
        <div class="row"><button type="button" class="vb-g-btn${counts.total ? ' primary' : ''}" data-grammar-start="review" ${counts.total ? '' : 'disabled'}>복습 시작</button></div>
      </div>
      <div class="vb-g-card vb-g-cta-card">
        <span class="k">실전 Part 5 모의</span>
        <h3>30문항 · 10분</h3>
        <p>실제 출제 비중대로 유형을 섞고, 덜 푼 유형과 약한 유형을 조금 더 넣어요. 끝나면 유형별 정답률을 보여 드려요.</p>
        <div class="row"><button type="button" class="vb-g-btn" data-grammar-start="mock">모의고사 시작</button></div>
      </div>
    </div>

    <div class="vb-g-card">
      <h3 class="vb-g-h first">약한 유형</h3>
      ${diag.weakest.length ? `
        <div class="vb-g-byunit">
          ${diag.weakest.map((r) => `
            <div class="vb-g-urow static">
              <span class="n">${esc(r.code.slice(-2))}</span>
              <span class="t">${esc(r.title)}</span>
              <span class="s">정답률 ${grammarPct(r.correct, r.attempts)}% (${r.correct}/${r.attempts})</span>
              <button type="button" class="vb-g-btn sm" data-grammar-start="practice" data-unit="${r.unitId}">10문항</button>
            </div>
          `).join('')}
        </div>
      ` : `<p class="vb-g-muted">${diag.attempted ? '아직 정답률이 낮은 유형이 없어요. 새 단원을 이어서 풀어 보세요.' : '문제를 풀기 시작하면 정답률이 낮은 유형을 여기에서 알려 드려요.'}</p>`}
    </div>

    <div class="vb-g-card">
      <h3 class="vb-g-h first">단원별 숙달도</h3>
      ${GRAMMAR_GROUPS.map((g) => `
        <div class="vb-g-grp2">
          <p>${esc(g.label)}</p>
          ${g.units.map((id) => {
            const u = GRAMMAR_UNIT_MAP[id];
            const row = diag.units.find((x) => x.unitId === id);
            return `
              <button type="button" class="vb-g-urow" data-select-grammar="${id}">
                <span class="n">${esc(u.code.slice(-2))}</span>
                <span class="t">${esc(u.title)}</span>
                ${grammarBar(row.mastered, row.total, row.mastered === row.total ? 'good' : '')}
                <span class="s">${row.mastered}/${row.total}</span>
                ${grammarLevelChip(row.level)}
              </button>
            `;
          }).join('')}
        </div>
      `).join('')}
    </div>

    ${(state.grammarMocks || []).length ? `
      <div class="vb-g-card">
        <h3 class="vb-g-h first">모의고사 기록</h3>
        <div class="vb-g-mocks">
          ${state.grammarMocks.slice(0, 8).map((m) => `
            <div><span>${grammarFmtDate(m.at)}</span><b>${m.c}/${m.n}</b><span>${grammarPct(m.c, m.n)}점 · ${grammarFmtSec(m.sec)}</span></div>
          `).join('')}
        </div>
      </div>
    ` : ''}
  `;
}

// ----- 단원 화면 ---------------------------------------------------------------

function renderPart6View() {
  if (!state.part6Idx || state.part6Idx < 0 || state.part6Idx >= PART6_PASSAGES.length) state.part6Idx = 0;
  if (!state.part6Answers || typeof state.part6Answers !== 'object') state.part6Answers = {};
  const p = PART6_PASSAGES[state.part6Idx];
  const bodyHtml = esc(p.body).replace(/\[(\d+)\]/g, (m, num) => {
    const key = p.id + ':' + num;
    const ans = state.part6Answers[key];
    const q = p.questions.find((x) => String(x.num) === num);
    if (ans && q) {
      const ok = ans === q.ans;
      return `<mark class="vb-g-hl" style="${ok ? '' : 'background:rgba(185,28,28,.12);color:#B91C1C;'}">[${num}] ${esc(ans)}</mark>`;
    }
    return `<mark class="vb-g-hl">[${num}] ____</mark>`;
  }).replace(/\n/g, '<br>');

  return `
    <div class="vb-g-card vb-keep-all">
      <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:16px;">
        ${PART6_PASSAGES.map((item, idx) => `<button type="button" data-p6-idx="${idx}" class="vb-g-ltab ${idx === state.part6Idx ? 'is-on' : ''}" style="flex:none;padding:7px 11px;border-radius:10px;border:1px solid rgba(23,25,30,.08);">${idx + 1}. ${esc(item.tag.split('·')[0].trim())}</button>`).join('')}
      </div>
      <div class="vb-g-eyebrow">${esc(p.tag)} · Part 6 실전 지문 (${state.part6Idx + 1}/${PART6_PASSAGES.length})</div>
      <h3 class="vb-g-title" style="margin-bottom:14px;">${esc(p.title)}</h3>
      <div class="vb-p6-passage">${bodyHtml}</div>
      <div style="display:flex;gap:8px;margin:10px 0 18px;">
        <button type="button" class="vb-g-btn" data-p6-toggle-ko>${state.part6ShowKo ? '전체 해석 숨기기' : '전체 해석 보기'}</button>
        <button type="button" class="vb-g-btn" data-p6-reset="${p.id}">이 지문 다시 풀기</button>
        <button type="button" class="vb-g-btn" data-speak-word="${esc(p.body.replace(/\[\d+\]/g, 'blank'))}" data-speak-lang="en-US" data-speak-rate="0.92" data-speak-marker="p6-read">지문 듣기</button>
      </div>
      ${state.part6ShowKo ? `<div class="vb-g-coach-tip" style="margin-bottom:18px;"><b>전문 해석</b><br>${esc(p.ko).replace(/\n/g, '<br>')}</div>` : ''}
      <div class="vb-p6-qs">
        ${p.questions.map((q) => {
          const key = p.id + ':' + q.num;
          const picked = state.part6Answers[key];
          const ok = picked === q.ans;
          return `
            <div class="vb-p6-q">
              <div class="vb-p6-qnum">문제 ${q.num}</div>
              <div class="vb-g-opts" style="margin-top:8px;">
                ${q.opts.map((opt, oi) => {
                  let cls = '';
                  if (picked) cls = opt === q.ans ? 'is-ans' : (opt === picked ? 'is-wrong' : 'is-dim');
                  return `<button type="button" class="vb-g-opt ${cls}" data-p6-ans="${key}" data-p6-opt="${esc(opt)}" ${picked ? 'disabled' : ''}><kbd>${oi + 1}</kbd><span>${esc(opt)}</span></button>`;
                }).join('')}
                ${grammarDontKnowBtn(`data-p6-ans="${key}" data-p6-opt="${VB_DONT_KNOW}"`, q.opts.length + 1, picked ? (vbIsDontKnow(picked) ? 'is-wrong' : 'is-dim') : '', Boolean(picked))}
              </div>
              ${picked ? `
                <div class="vb-g-fb ${ok ? 'ok' : 'bad'}" role="status" aria-live="polite" style="margin-top:10px;">
                  <strong>${ok ? '정답입니다' : `${vbIsDontKnow(picked) ? '모름 · ' : ''}오답 · 정답은 ${esc(q.ans)}`}</strong>
                  <p>${esc(q.exp)}</p>
                </div>
              ` : ''}
            </div>
          `;
        }).join('')}
      </div>
    </div>
  `;
}

function vbSplitLectureLines(text) {
  const raw = String(text || '').trim();
  if (!raw) return { lead: '', lines: [] };
  const parts = raw.split(/(?<=[.!?])\s+/).map((s) => s.trim()).filter(Boolean);
  if (parts.length <= 1) return { lead: raw, lines: [] };
  return { lead: parts[0], lines: parts.slice(1) };
}

function vbFormatWalkthroughEn(raw) {
  let s = esc(String(raw || ''));
  s = s.replace(/\[([^\]]+)\]/g, '<mark class="vb-g-hl">$1</mark>');
  s = s.replace(/\(([^)]+)\)/g, '<span class="vb-g-mod">($1)</span>');
  return s;
}

function renderGrammarConcept(unit) {
  const byWordLower = new Map(state.words.map((w) => [w.word.toLowerCase(), w]));
  const linkedObjs = (unit.linkedWords || []).map((lw) => byWordLower.get(lw)).filter(Boolean);
  const ltab = (state && (state.grammarLessonTab === 'traps' || state.grammarLessonTab === 'summary')) ? state.grammarLessonTab : 'concept';
  const lec = vbSplitLectureLines(unit.teacherIntro || unit.summary);
  const trapCnt = (unit.traps || []).length;
  return `
    <div class="vb-g-card vb-keep-all">
      <div class="vb-g-ltabs" role="tablist" aria-label="문법 학습 단계">
        <button type="button" role="tab" aria-selected="${ltab === 'concept'}" class="vb-g-ltab ${ltab === 'concept' ? 'is-on' : ''}" data-g-ltab="concept">① 개념 · 예문</button>
        <button type="button" role="tab" aria-selected="${ltab === 'traps'}" class="vb-g-ltab ${ltab === 'traps' ? 'is-on' : ''}" data-g-ltab="traps">② 실수 O/X${trapCnt ? ` <em>${trapCnt}</em>` : ''}</button>
        <button type="button" role="tab" aria-selected="${ltab === 'summary'}" class="vb-g-ltab ${ltab === 'summary' ? 'is-on' : ''}" data-g-ltab="summary">③ 3초 공식표</button>
      </div>

      ${ltab === 'concept' ? `
        <div class="vb-g-lecture">
          <span class="vb-g-lecture-badge">선생님 개념 강의</span>
          <p class="vb-g-lecture-lead">${esc(lec.lead)}</p>
          ${lec.lines.length ? `<ul class="vb-g-lecture-lines">${lec.lines.map((ln) => `<li>${esc(ln)}</li>`).join('')}</ul>` : ''}
        </div>

        ${(unit.walkthrough || []).length ? `
          <h3 class="vb-g-h">실제 문장 뜯어보기 <small class="vb-g-legend"><mark class="vb-g-hl">핵심 뼈대</mark> <span class="vb-g-mod">(수식어)</span></small></h3>
          <div class="vb-g-walk">
            ${unit.walkthrough.map((wk, wi) => `
              <div class="vb-g-walk-item">
                <div class="vb-g-walk-top">
                  <p class="vb-g-walk-en">${vbFormatWalkthroughEn(wk.en)}</p>
                  <button type="button" class="vb-g-walk-speak" data-speak-word="${esc(String(wk.en || '').replace(/[\[\]()]/g, ''))}" data-speak-lang="en-US" data-speak-rate="0.92" data-speak-marker="gw-${unit.id}-${wi}" title="예문 듣기"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg></button>
                </div>
                <p class="vb-g-walk-ko">${esc(wk.ko)}</p>
                <p class="vb-g-walk-note"><b>포인트</b> ${esc(wk.note)}</p>
              </div>
            `).join('')}
          </div>
        ` : ''}

        ${(unit.deepTheory || []).length ? `
          <h3 class="vb-g-h">핵심 원리 차근차근</h3>
          <div class="vb-g-concepts">
            ${unit.deepTheory.map((th, i) => `
              <article class="vb-g-concept">
                <h4><b>${i + 1}</b><span>${esc(th.head)}</span></h4>
                <p>${esc(th.body)}</p>
              </article>
            `).join('')}
          </div>
        ` : ''}

        <button type="button" class="vb-g-step-next" data-g-ltab="traps">다음 단계 · 자주 하는 실수 O/X 보기 →</button>
      ` : ''}

      ${ltab === 'traps' ? `
        ${trapCnt ? `
          <h3 class="vb-g-h">자주 하는 실수 O/X · 왜 틀렸을까?</h3>
          <div class="vb-g-pairs">
            ${unit.traps.map((tr) => `
              <div class="vb-g-pair">
                <p class="ok"><i>O</i><span>${esc(tr.ok)}</span></p>
                <p class="bad"><i>X</i><span>${esc(tr.bad)}</span></p>
                ${tr.why ? `<p class="vb-g-pair-why"><b>왜 틀렸을까?</b> ${esc(tr.why)}</p>` : ''}
              </div>
            `).join('')}
          </div>
        ` : '<p class="vb-g-summary">이 단원의 O/X 함정 문장이 없습니다.</p>'}
        <button type="button" class="vb-g-step-next" data-g-ltab="summary">다음 단계 · 시험장 3초 공식표 보기 →</button>
      ` : ''}

      ${ltab === 'summary' ? `
        <h3 class="vb-g-h">시험장 3초 공식 · 판별 순서</h3>
        <div class="vb-g-formula"><span>핵심 공식</span>${String(unit.formula).split(/\s+\/\s+/).map((line) => `<p>${esc(line)}</p>`).join('')}</div>

        <ol class="vb-g-steps">
          ${(unit.decisionSteps || []).map((st, i) => `<li><b>${i + 1}</b><span>${esc(st)}</span></li>`).join('')}
        </ol>

        ${(unit.refTable || []).length ? `
          <h3 class="vb-g-h">한눈에 정리표</h3>
          <div class="vb-g-tablewrap">
            <table class="vb-g-table">
              <thead><tr><th>표현</th><th>의미 · 구조</th><th>시험 포인트</th></tr></thead>
              <tbody>
                ${unit.refTable.map((row) => `<tr><td>${esc(row[0])}</td><td>${esc(row[1])}</td><td>${esc(row[2])}</td></tr>`).join('')}
              </tbody>
            </table>
          </div>
        ` : ''}
      ` : ''}

      ${linkedObjs.length ? `
        <div class="vb-g-words">
          <span>이 원리가 쓰이는 단어</span>
          ${linkedObjs.map((w) => `<button type="button" class="vb-g-word" data-open-study="${w.id}">${esc(w.word)}<em>${esc(String(w.meaning || '').split(',')[0])}</em></button>`).join('')}
        </div>
      ` : ''}

      <div class="vb-g-cta">
        <button type="button" class="vb-study-reveal" data-grammar-start="practice" data-unit="${unit.id}">연습 문제 풀기 <span>10문항씩 · 총 ${unit.drills.length}문항</span></button>
        ${state.role === 'tutor' ? `<button type="button" class="vb-g-btn" data-grammar-assign="${unit.id}">이 단원으로 문법 시험 출제</button>` : ''}
        ${state.role === 'tutor' && linkedObjs.length ? `<button type="button" id="btn-grammar-assign-words" class="vb-g-btn">연계 단어 시험 출제 (${linkedObjs.length})</button>` : ''}
      </div>
    </div>
  `;
}

function renderGrammarPracticeStart(unit) {
  const stats = state.grammarStats;
  const m = grammarUnitMastery(unit, stats);
  const wrong = unit.drills.filter((d, i) => { const r = stats[grammarItemKey(unit.id, i)]; return r && !r.ok; }).length;
  return `
    <div class="vb-g-card">
      <div class="vb-g-stats tight">
        <div><span>숙달</span><b>${m.mastered}<small>/ ${m.total}</small></b></div>
        <div><span>푼 문제</span><b>${m.seen}<small>/ ${m.total}</small></b></div>
        <div><span>정답률</span><b>${m.attempts ? `${grammarPct(m.correct, m.attempts)}<small>%</small>` : '<small>기록 없음</small>'}</b></div>
      </div>
      ${grammarItemMap(unit, stats)}
      <p class="vb-g-muted">한 번에 10문항씩 풀어요. 처음 보는 문제와 틀렸던 문제가 먼저 나오고, 보기 순서는 풀 때마다 바뀝니다.</p>
      <div class="vb-g-actions">
        <button type="button" class="vb-g-btn primary" data-grammar-start="practice" data-unit="${unit.id}">10문항 풀기</button>
        ${wrong ? `<button type="button" class="vb-g-btn" data-grammar-start="practice" data-unit="${unit.id}" data-wrong-only="1">틀린 문제만 (${wrong})</button>` : ''}
        ${state.role === 'tutor' ? `<button type="button" class="vb-g-btn" data-grammar-assign="${unit.id}">이 단원으로 시험 출제</button>` : ''}
      </div>
    </div>
  `;
}

/** 학생 받은 시험 화면 등에 붙는 문법 복습 요약 */
function renderGrammarReviewPanel() {
  grammarEnsureState();
  const c = grammarReviewCounts(state.grammarSrs);
  return `
    <div class="vb-g-card vb-g-revpanel">
      <div>
        <h3>문법 복습</h3>
        <p>${c.total ? `틀린 문제 ${c.wrong}개 · 다시 볼 때가 된 문제 ${c.due}개` : '문법 연습에서 틀린 문제가 여기로 모이고, 기억 곡선(FSRS)에 맞춰 다시 나옵니다.'}</p>
      </div>
      <button type="button" class="vb-g-btn primary" data-grammar-start="review" ${c.total ? '' : 'disabled'}>${c.total ? `복습 시작 (${c.total})` : '복습할 문제 없음'}</button>
    </div>
  `;
}

function renderGrammarLab() {
  grammarEnsureState();
  const stats = state.grammarStats;
  const ss = state.grammarSession;
  const unit = GRAMMAR_UNIT_MAP[state.activeGrammarId] || GRAMMAR_UNITS[0];
  const counts = grammarReviewCounts(state.grammarSrs);
  const view = state.grammarView;
  const inSession = Boolean(ss);
  const totalItems = grammarTotalItems();

  const side = `
    <aside class="vb-g-side">
      <div class="vb-g-sidehead">
        <h2>문법</h2>
        <p>${GRAMMAR_UNITS.length}단원 · ${totalItems}문항</p>
      </div>
      <div class="vb-g-sidebtns">
        <button type="button" class="vb-g-sidebtn${!inSession && view === 'step0' ? ' on' : ''}" data-grammar-view="step0" style="${!inSession && view === 'step0' ? '' : 'border-color:#3258C4;color:#3258C4;'}">Step 0 · 기본기 8강</button>
        <button type="button" class="vb-g-sidebtn${!inSession && view === 'home' ? ' on' : ''}" data-grammar-home>학습 현황</button>
        <button type="button" class="vb-g-sidebtn" data-grammar-start="mock">실전 모의 30문항</button>
        <button type="button" class="vb-g-review" data-grammar-start="review" ${counts.total ? '' : 'disabled'}>
          <span>${counts.total ? '복습할 문제' : '복습할 문제 없음'}</span>${counts.total ? `<b>${counts.total}</b>` : ''}
        </button>
      </div>
      ${GRAMMAR_GROUPS.map((g) => `
        <div class="vb-g-grp">
          <p>${esc(g.label)}</p>
          ${g.units.map((id) => {
            const u = GRAMMAR_UNIT_MAP[id];
            const mm = grammarUnitMastery(u, stats);
            const on = !inSession && view !== 'home' && u.id === unit.id;
            const badge = mm.seen ? `<span class="s${mm.mastered === mm.total ? ' done' : ''}">${mm.mastered}/${mm.total}</span>` : '';
            return `<button type="button" class="vb-g-unit${on ? ' on' : ''}" data-select-grammar="${u.id}"><span class="n">${u.code.slice(-2)}</span><span class="t">${esc(u.title)}</span>${badge}</button>`;
          }).join('')}
        </div>
      `).join('')}
    </aside>
  `;

  const mobileBar = `
    <div class="vb-g-mbar">
      <select class="vb-g-select" id="grammar-unit-select" aria-label="문법 단원 선택">
        <option value="step0" ${!inSession && view === 'step0' ? 'selected' : ''}>Step 0 · 영어 기본기 마스터 (8강)</option>
        <option value="home" ${!inSession && view === 'home' ? 'selected' : ''}>학습 현황</option>
        ${GRAMMAR_GROUPS.map((g) => `<optgroup label="${esc(g.label)}">${g.units.map((id) => {
          const u = GRAMMAR_UNIT_MAP[id];
          const mm = grammarUnitMastery(u, stats);
          return `<option value="${u.id}" ${!inSession && view !== 'home' && u.id === unit.id ? 'selected' : ''}>${u.code.slice(-2)}  ${esc(u.title)}${mm.seen ? `  (${mm.mastered}/${mm.total})` : ''}</option>`;
        }).join('')}</optgroup>`).join('')}
      </select>
      <button type="button" class="vb-g-mrev" data-grammar-start="review" ${counts.total ? '' : 'disabled'}>복습 ${counts.total}</button>
    </div>
  `;

  let body;
  if (ss) {
    body = renderGrammarSessionHead(ss) + (ss.finishedAt ? renderGrammarSessionResult(ss) : renderGrammarSessionQuestion(ss));
  } else if (view === 'step0') {
    body = renderStep0View();
  } else if (view === 'home') {
    body = renderGrammarHome();
  } else {
    const m = grammarUnitMastery(unit, stats);
    body = `
      <div class="vb-g-card vb-g-head">
        <div class="vb-g-eyebrow">${unit.code} · ${esc(grammarGroupLabel(unit))} · ${esc(unit.tag)}</div>
        <h2 class="vb-g-title">${esc(unit.title)}</h2>
        <div class="vb-study-tabs vb-g-tabs" role="tablist">
          <button type="button" role="tab" data-grammar-view="concept" class="${view === 'concept' ? 'on' : ''}">개념</button>
          <button type="button" role="tab" data-grammar-view="practice" class="${view === 'practice' ? 'on' : ''}">연습 <span>${m.mastered}/${m.total}</span></button>
        </div>
      </div>
      ${view === 'part6' ? renderPart6View() : (view === 'concept' ? renderGrammarConcept(unit) : renderGrammarPracticeStart(unit))}
    `;
  }

  return `
    <div class="vb-g">
      ${side}
      <section class="vb-g-main">
        ${ss && !ss.finishedAt ? '' : mobileBar}
        ${body}
      </section>
    </div>
  `;
}

// ----- 선생님: 문법 시험 출제 ---------------------------------------------------
function closeGrammarAssignModal() {
  const el = document.getElementById('vb-g-assign');
  if (el) el.remove();
}

function openGrammarAssignModal(unitIds, opts = {}) {
  closeGrammarAssignModal();
  const preset = new Set((unitIds || []).filter((id) => GRAMMAR_UNIT_MAP[id]));
  const presetKeys = Array.isArray(opts.keys) ? opts.keys.filter((k) => getGrammarItem(k)) : [];
  const students = Array.isArray(state.students) ? state.students : [];
  const due = new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10);
  const wrap = document.createElement('div');
  wrap.id = 'vb-g-assign';
  wrap.className = 'vb-g-modal';
  wrap.setAttribute('role', 'dialog');
  wrap.setAttribute('aria-modal', 'true');
  wrap.setAttribute('aria-labelledby', 'vb-g-assign-title');
  wrap.innerHTML = `
    <form class="vb-g-mbox" id="vb-g-assign-form">
      <div class="vb-g-mhead">
        <h2 id="vb-g-assign-title">${presetKeys.length ? '틀린 문법 문제로 재시험' : '문법 시험 출제'}</h2>
        <button type="button" class="vb-g-x" data-ga-close aria-label="닫기">닫기</button>
      </div>
      <div class="vb-g-mbody">
        <label class="vb-g-field"><span>대상 학생</span>
          <select id="ga-student">${students.map((s) => `<option value="${esc(s.name)}" ${s.name === (opts.studentName || state.activeStudentName) ? 'selected' : ''}>${esc(s.name)}${s.target ? ` (${esc(s.target)})` : ''}</option>`).join('')}</select>
        </label>
        ${presetKeys.length ? `<p class="vb-g-muted">이전 시험에서 틀린 ${presetKeys.length}문항을 보기 순서를 바꿔 다시 냅니다.</p>` : `
          <div class="vb-g-field"><span>출제 범위 <em id="ga-unit-count"></em></span>
            <div class="vb-g-unitpick">
              ${GRAMMAR_GROUPS.map((g) => `
                <fieldset>
                  <legend><label><input type="checkbox" data-ga-group="${g.id}"> ${esc(g.label)}</label></legend>
                  ${g.units.map((id) => { const u = GRAMMAR_UNIT_MAP[id]; return `<label><input type="checkbox" name="ga-unit" value="${id}" ${preset.has(id) ? 'checked' : ''}> <b>${u.code.slice(-2)}</b> ${esc(u.title)}</label>`; }).join('')}
                </fieldset>
              `).join('')}
            </div>
          </div>
          <div class="vb-g-field"><span>문항 수</span>
            <div class="vb-g-seg3">${[10, 20, 30].map((n) => `<label><input type="radio" name="ga-size" value="${n}" ${n === (preset.size === 1 ? 10 : 20) ? 'checked' : ''}><span>${n}문항</span></label>`).join('')}</div>
          </div>
        `}
        <label class="vb-g-field"><span>시험지 제목</span><input id="ga-title" type="text" required maxlength="80"></label>
        <div class="vb-g-grid3">
          <label class="vb-g-field"><span>제한 시간 (분)</span><input id="ga-time" type="number" min="1" max="60"></label>
          <label class="vb-g-field"><span>합격 점수</span><input id="ga-pass" type="number" min="50" max="100" value="80"></label>
          <label class="vb-g-field"><span>마감일</span><input id="ga-due" type="date" value="${due}"></label>
        </div>
        <label class="vb-g-field"><span>선생님 메모</span><textarea id="ga-note" rows="2">문제당 20초 안에 푸는 연습을 하세요. 해설은 채점 후 결과 화면에서 볼 수 있어요.</textarea></label>
      </div>
      <div class="vb-g-mfoot">
        <span class="vb-g-muted" id="ga-summary"></span>
        <button type="button" class="vb-g-btn" data-ga-close>취소</button>
        <button type="submit" class="vb-g-btn primary">시험 보내기</button>
      </div>
    </form>
  `;
  document.body.appendChild(wrap);
  const form = wrap.querySelector('#vb-g-assign-form');
  const titleInp = wrap.querySelector('#ga-title');
  const timeInp = wrap.querySelector('#ga-time');
  let titleTouched = false;
  let timeTouched = false;
  titleInp.addEventListener('input', () => { titleTouched = true; });
  timeInp.addEventListener('input', () => { timeTouched = true; });
  const chosenUnits = () => Array.from(wrap.querySelectorAll('input[name="ga-unit"]:checked')).map((x) => x.value);
  const chosenSize = () => {
    if (presetKeys.length) return presetKeys.length;
    const r = wrap.querySelector('input[name="ga-size"]:checked');
    const n = r ? Number(r.value) : 20;
    const cap = chosenUnits().reduce((a, id) => a + GRAMMAR_UNIT_MAP[id].drills.length, 0);
    return Math.min(n, cap || n);
  };
  const refresh = () => {
    const units = chosenUnits();
    const size = chosenSize();
    const cnt = wrap.querySelector('#ga-unit-count');
    if (cnt) cnt.textContent = units.length ? `${units.length}단원 선택` : '단원을 골라 주세요';
    GRAMMAR_GROUPS.forEach((g) => {
      const box = wrap.querySelector(`[data-ga-group="${g.id}"]`);
      if (!box) return;
      const on = g.units.filter((id) => units.includes(id)).length;
      box.checked = on === g.units.length;
      box.indeterminate = on > 0 && on < g.units.length;
    });
    if (!timeTouched) timeInp.value = String(Math.max(1, Math.ceil((size * GRAMMAR_MOCK_SEC_PER_ITEM) / 60)));
    if (!titleTouched) {
      const names = units.map((id) => GRAMMAR_UNIT_MAP[id]);
      titleInp.value = presetKeys.length
        ? `[문법 재시험] ${opts.title || '틀린 문제'} (${size}문항)`
        : (names.length === 1 ? `[문법] ${names[0].code} ${names[0].title} (${size}문항)` : `[문법] Part 5 ${names.length ? `${names.length}단원` : ''} 종합 (${size}문항)`);
    }
    const sum = wrap.querySelector('#ga-summary');
    if (sum) sum.textContent = presetKeys.length ? `${size}문항` : (units.length ? `${size}문항 · 출제 비중대로 고르게 섞음` : '');
  };
  wrap.addEventListener('change', (e) => {
    const t = e.target;
    if (t && t.hasAttribute && t.hasAttribute('data-ga-group')) {
      const g = GRAMMAR_GROUPS.find((x) => x.id === t.getAttribute('data-ga-group'));
      g.units.forEach((id) => { const c = wrap.querySelector(`input[name="ga-unit"][value="${id}"]`); if (c) c.checked = t.checked; });
    }
    refresh();
  });
  wrap.querySelectorAll('[data-ga-close]').forEach((b) => b.addEventListener('click', closeGrammarAssignModal));
  wrap.addEventListener('click', (e) => { if (e.target === wrap) closeGrammarAssignModal(); });
  wrap.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeGrammarAssignModal(); });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const units = chosenUnits();
    if (!presetKeys.length && !units.length) { showToast('출제할 단원을 1개 이상 골라 주세요.', 'error'); return; }
    const size = chosenSize();
    const seed = `gx-${Date.now().toString(36)}`;
    const keys = presetKeys.length ? presetKeys.slice() : buildGrammarMockSet({}, { size, seed, units });
    const stuName = wrap.querySelector('#ga-student').value;
    const stu = students.find((s) => s.name === stuName);
    const assignment = {
      id: 'test-' + Date.now(),
      title: titleInp.value.trim() || `[문법] ${size}문항`,
      studentName: stuName,
      studentCloudId: (stu && stu.cloudId) || null,
      wordIds: [],
      grammarKeys: keys,
      grammarSeed: seed,
      mode: 'grammar',
      timeLimitMin: Math.min(60, Math.max(1, parseInt(timeInp.value, 10) || 10)),
      passScore: Math.min(100, Math.max(50, parseInt(wrap.querySelector('#ga-pass').value, 10) || 80)),
      note: wrap.querySelector('#ga-note').value.trim(),
      dueDate: wrap.querySelector('#ga-due').value || '',
      createdAt: nowLabel(),
      status: 'pending',
      shareCode: ''
    };
    assignment.examItemsSnapshot = buildGrammarExamItems(keys, seed);
    assignment.shareCode = encodeTestCode(assignment, state.words);
    state.assignments.unshift(assignment);
    saveState();
    if (typeof autoPushAssignment === 'function') autoPushAssignment(assignment);
    closeGrammarAssignModal();
    state.tutorTab = 'requests';
    const local = typeof getDeliveryChannel === 'function' && getDeliveryChannel() === 'local';
    showToast(local ? `문법 시험을 만들었어요. ${assignment.studentName}${vbJosaWa(assignment.studentName)} 연결되어 있지 않으니 '시험 요청 코드 복사'로 보내 주세요.` : `${assignment.studentName}에게 문법 시험을 보냈어요.`, local ? 'info' : 'success');
    render();
  });
  refresh();
  const first = wrap.querySelector('select, input');
  if (first) first.focus();
}

// ----- 시험 · 리포트 연결 (두 앱 공통) -------------------------------------------
function assignmentSizeLabel(a) {
  if (a && a.mode === 'grammar') {
    const n = Array.isArray(a.grammarKeys) && a.grammarKeys.length ? a.grammarKeys.length : (Array.isArray(a.examItemsSnapshot) ? a.examItemsSnapshot.length : 0);
    return `문법 ${n}문항`;
  }
  return `${(a && Array.isArray(a.wordIds) ? a.wordIds.length : 0)}단어`;
}

function assignmentFirstUnit(a) {
  const k = (Array.isArray(a.grammarKeys) && a.grammarKeys[0]) || (Array.isArray(a.examItemsSnapshot) && a.examItemsSnapshot[0] && a.examItemsSnapshot[0].wordId) || '';
  const it = getGrammarItem(k);
  return it ? it.unit.id : GRAMMAR_GROUPS[0].units[0];
}

/** 시험 결과의 문법 문항 한 줄 (문장 + 내 답/정답 + 해설 + 단원 바로가기) */
function renderGrammarResultRow(d) {
  const it = getGrammarItem(d.wordId);
  const exp = d.exp || (it ? it.drill.exp : '');
  const unit = it ? it.unit : null;
  const wrong = !d.isCorrect;
  return `
    <li class="flex items-start gap-3 py-3.5 px-1 border-b border-slate-100 last:border-0 list-none">
      <span class="w-9 h-9 shrink-0 rounded-xl flex items-center justify-center text-sm font-black ${wrong ? 'bg-rose-50 text-rose-600' : 'bg-emerald-50 text-emerald-600'}" aria-label="${wrong ? '오답' : '정답'}">${wrong ? '✕' : '✓'}</span>
      <div class="min-w-0 flex-1">
        <p class="text-[15px] font-bold text-slate-900 leading-relaxed">${grammarSentenceHtml(d.word, d.correctAnswer)}</p>
        <p class="text-sm text-slate-500 mt-1">${wrong ? `${vbIsDontKnow(String(d.userAns || '').trim()) ? '모름 선택 · 정답 ' : (d.userAns && d.userAns !== '(미응답)' ? `<s class="text-rose-500">${esc(d.userAns)}</s> → ` : '미응답 · 정답 ')}<strong class="text-slate-900">${esc(d.correctAnswer)}</strong>` : esc(unit ? `${unit.code} ${unit.title}` : '')}</p>
        ${wrong && exp ? `<p class="text-sm text-slate-600 mt-1 leading-relaxed">${esc(exp)}</p>` : ''}
        ${wrong && unit ? `<p class="text-xs text-slate-400 mt-1">${esc(unit.code)} ${esc(unit.title)}</p>` : ''}
      </div>
      ${unit ? `<button type="button" data-jump-grammar="${unit.id}" class="w-8 h-8 shrink-0 rounded-lg text-slate-400 hover:bg-slate-100 text-lg" aria-label="${esc(unit.title)} 단원 보기">›</button>` : ''}
    </li>`;
}

/** 틀린 문법 문항에서 가장 많이 틀린 단원 안내 문장 */
function grammarWeakestFromDetails(wrongDetails) {
  const cnt = {};
  (wrongDetails || []).forEach((d) => { const it = getGrammarItem(d.wordId); if (it) cnt[it.unit.id] = (cnt[it.unit.id] || 0) + 1; });
  const top = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0];
  if (!top) return '';
  const u = GRAMMAR_UNIT_MAP[top];
  return cnt[top] > 1 ? `${u.code} ${u.title}에서 ${cnt[top]}문항을 틀렸어요. 이 단원의 판별 순서를 다시 읽어 보세요.` : '틀린 문제의 해설을 읽고 해당 단원을 10문항 더 풀어 보세요.';
}

/** 시험 결과에 붙여 선생님께 보내는 학습 요약 */
function buildStudentReport() {
  grammarEnsureState();
  const fsrs = state.fsrs && typeof state.fsrs === 'object' ? state.fsrs : {};
  return buildLearningReport({
    fsrsMap: fsrs,
    wordIds: state.words.map((w) => w.id),
    grammar: grammarProgressSummary(state.grammarStats, state.grammarSrs),
    log: state.dailyLog
  });
}

// ----- 이벤트 -----------------------------------------------------------------------
function bindGrammarEvents() {
  const goUnit = (uid) => {
    state.grammarLessonTab = 'concept';
    if (uid === 'home') { state.grammarSession = null; state.grammarView = 'home'; render(); window.scrollTo({ top: 0 }); return; }
    if (!GRAMMAR_UNIT_MAP[uid]) return;
    stopGrammarMockTimer();
    state.activeGrammarId = uid;
    state.grammarView = 'concept';
    state.grammarSession = null;
    if (state.role === 'tutor') state.tutorTab = 'grammar';
    else state.studentTab = 'grammar';
    saveState();
    render();
    window.scrollTo({ top: 0 });
  };
  document.querySelectorAll('[data-select-grammar]').forEach((btn) => {
    btn.addEventListener('click', () => goUnit(btn.getAttribute('data-select-grammar')));
  });
  const gSelect = document.getElementById('grammar-unit-select');
  if (gSelect) gSelect.addEventListener('change', () => {
    if (gSelect.value === 'step0') { state.grammarView = 'step0'; state.grammarSession = null; render(); return; }
    goUnit(gSelect.value);
  });
  document.querySelectorAll('[data-grammar-home]').forEach((btn) => {
    btn.addEventListener('click', () => goUnit('home'));
  });
  document.querySelectorAll('[data-grammar-view]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const gv = btn.getAttribute('data-grammar-view');
      state.grammarView = (gv === 'practice' || gv === 'part6' || gv === 'step0') ? gv : 'concept';
      state.grammarSession = null;
      render();
    });
  });
  document.querySelectorAll('[data-g-ltab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.grammarLessonTab = btn.getAttribute('data-g-ltab') || 'concept';
      render();
    });
  });

  document.querySelectorAll('[data-s0-idx]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.step0Idx = parseInt(btn.getAttribute('data-s0-idx'), 10) || 0;
      state.step0LayerIdx = 0;
      state.grammarView = 'step0';
      state.grammarSession = null;
      saveState();
      render();
    });
  });
  document.querySelectorAll('[data-s0-layer]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.step0LayerIdx = parseInt(btn.getAttribute('data-s0-layer'), 10) || 0;
      render();
    });
  });
  document.querySelectorAll('[data-s0-run-sandbox]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const inp = document.getElementById('s0-sandbox-input');
      if (inp && inp.value.trim()) { state.step0Sandbox = inp.value.trim(); render(); }
    });
  });
  document.querySelectorAll('[data-s0-toggle-gloss]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.step0ShowGlossary = !state.step0ShowGlossary;
      render();
    });
  });
  document.querySelectorAll('[data-s0-ans]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!state.step0Answers || typeof state.step0Answers !== 'object') state.step0Answers = {};
      state.step0Answers[btn.getAttribute('data-s0-ans')] = parseInt(btn.getAttribute('data-s0-opt'), 10);
      saveState();
      render();
    });
  });
  document.querySelectorAll('[data-p6-idx]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.part6Idx = parseInt(btn.getAttribute('data-p6-idx'), 10) || 0;
      state.part6ShowKo = false;
      saveState();
      render();
    });
  });
  document.querySelectorAll('[data-p6-toggle-ko]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.part6ShowKo = !state.part6ShowKo;
      render();
    });
  });
  document.querySelectorAll('[data-p6-ans]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!state.part6Answers || typeof state.part6Answers !== 'object') state.part6Answers = {};
      state.part6Answers[btn.getAttribute('data-p6-ans')] = btn.getAttribute('data-p6-opt');
      saveState();
      render();
    });
  });
  document.querySelectorAll('[data-p6-reset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const pid = btn.getAttribute('data-p6-reset');
      if (state.part6Answers && pid) {
        Object.keys(state.part6Answers).forEach((k) => { if (k.startsWith(pid + ':')) delete state.part6Answers[k]; });
        saveState();
        render();
      }
    });
  });
  document.querySelectorAll('[data-g-autospeak-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const cur = localStorage.getItem('vb_g_autospeak') !== '0';
      localStorage.setItem('vb_g_autospeak', cur ? '0' : '1');
      if (typeof showToast === 'function') showToast(cur ? '정답 문장 자동 낭독을 껐습니다.' : '정답 문장 자동 낭독을 켰습니다.', 'info');
      render();
    });
  });
  document.querySelectorAll('[data-grammar-start]').forEach((btn) => {
    btn.addEventListener('click', () => {
      grammarStartSession(btn.getAttribute('data-grammar-start'), {
        unitId: btn.getAttribute('data-unit') || null,
        wrongOnly: btn.getAttribute('data-wrong-only') === '1'
      });
    });
  });
  document.querySelectorAll('[data-gs-opt]').forEach((btn) => {
    btn.addEventListener('click', () => grammarAnswer(parseInt(btn.getAttribute('data-gs-opt'), 10), btn.getAttribute('data-gopt')));
  });
  document.querySelectorAll('[data-gs-next]').forEach((btn) => btn.addEventListener('click', () => grammarMove(1)));
  document.querySelectorAll('[data-gs-prev]').forEach((btn) => btn.addEventListener('click', () => grammarMove(-1)));
  document.querySelectorAll('[data-grammar-close]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const ss = state.grammarSession;
      stopGrammarMockTimer();
      if (ss && ss.kind === 'mock' && !ss.finishedAt) showToast('모의고사를 그만뒀어요. 기록은 남기지 않았어요.', 'info');
      state.grammarSession = null;
      saveState();
      render();
    });
  });
  document.querySelectorAll('[data-grammar-retry]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const ss = state.grammarSession;
      if (!ss) return;
      const g = gradeGrammarSession(ss.keys, ss.answers);
      grammarStartSession('retry', { keys: g.wrongKeys, title: `${ss.title} · 틀린 문제` });
    });
  });
  document.querySelectorAll('[data-grammar-retry-keys]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const keys = String(btn.getAttribute('data-grammar-retry-keys') || '').split(',').filter((k) => getGrammarItem(k));
      state.activeExam = null;
      grammarStartSession('retry', { keys, title: '시험에서 틀린 문법 문제' });
    });
  });
  document.querySelectorAll('[data-grammar-assign]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const uid = btn.getAttribute('data-grammar-assign');
      openGrammarAssignModal(uid ? [uid] : []);
    });
  });
  const ss = state.grammarSession;
  if (ss && ss.kind === 'mock' && !ss.finishedAt && document.getElementById('vb-g-timer')) startGrammarMockTimer();
  else stopGrammarMockTimer();
}
