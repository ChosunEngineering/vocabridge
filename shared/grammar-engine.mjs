// VocaBridge V8 Shared Module: Grammar units + practice sets + Part 5 mock + review (FSRS)
// ---------------------------------------------------------------------------
// Single source of truth for the grammar tab. scripts/sync-shared.mjs injects
// it (minus import/export) into tutor/index.html and student/index.html, right
// after the fsrs-engine block so scheduleNextCard is in scope.
// Content is original (written for VocaBridge); no third-party text.
// Drill keys are `<unitId>:<index>`; drills are append-only so saved review
// cards and stats keep pointing at the same item.
// ---------------------------------------------------------------------------
import { scheduleNextCard } from './fsrs-engine.mjs';

export const GRAMMAR_GROUPS = [
  {
    "id": "core",
    "label": "문장의 뼈대",
    "units": [
      "g31",
      "g18",
      "g28",
      "g10",
      "g9",
      "g15",
      "g19"
    ]
  },
  {
    "id": "verb",
    "label": "동사 · 형용사 짝",
    "units": [
      "g1",
      "g2",
      "g3",
      "g4"
    ]
  },
  {
    "id": "prep",
    "label": "전치사",
    "units": [
      "g23",
      "g30",
      "g26"
    ]
  },
  {
    "id": "verbal",
    "label": "준동사",
    "units": [
      "g6",
      "g21",
      "g8",
      "g24"
    ]
  },
  {
    "id": "clause",
    "label": "절과 연결",
    "units": [
      "g7",
      "g25",
      "g11",
      "g20",
      "g16"
    ]
  },
  {
    "id": "special",
    "label": "특수 구문",
    "units": [
      "g12",
      "g5",
      "g13",
      "g14",
      "g22",
      "g17"
    ]
  },
  {
    "id": "word",
    "label": "헷갈리는 어휘",
    "units": [
      "g27",
      "g29"
    ]
  }
];

export const GRAMMAR_UNITS = [
  {
    "id": "g31",
    "code": "UNIT 01",
    "group": "core",
    "title": "동사 자리 vs 준동사 자리",
    "tag": "TOEIC Part 5 첫 번째 판단",
    "summary": "빈칸이 문장의 동사 자리인지 먼저 봅니다. 문장에 동사가 없으면 동사, 이미 있으면 준동사(to V, -ing, p.p.)입니다.",
    "formula": "절 하나 = 동사 하나  /  동사 없음 → 빈칸은 동사 (수 · 시제 · 태 확인)  /  동사 있음 + 접속사 없음 → 빈칸은 to V · -ing · p.p.  /  Please · 명령문 → 동사원형",
    "deepTheory": [
      {
        "head": "동사 개수 = 접속사 개수 + 1",
        "body": "접속사나 관계사가 없으면 한 문장에 동사는 하나뿐입니다. 이미 동사가 있다면 빈칸에 -s, 과거형, will V 같은 동사 형태가 들어갈 수 없습니다."
      },
      {
        "head": "동사 자리면 세 가지 확인",
        "body": "빈칸이 동사 자리면 주어와 수 일치, 시간 단서에 맞는 시제, 목적어 유무에 따른 능동·수동을 차례로 확인합니다. to V와 -ing는 혼자서 동사 자리에 올 수 없습니다."
      },
      {
        "head": "명령문과 요청",
        "body": "주어 없이 Please로 시작하거나 문장 맨 앞이 동사면 명령문이라 동사원형을 씁니다. Please submit ~ / Remember to ~"
      }
    ],
    "decisionSteps": [
      "문장 안의 동사와 접속사(관계사) 개수를 센다.",
      "동사가 없으면 동사 형태를, 이미 있으면 to V · -ing · p.p.를 고른다.",
      "동사 자리라면 수 일치 → 시제 → 능동·수동 순으로 확인한다."
    ],
    "refTable": [
      [
        "동사 없음",
        "빈칸 = 동사",
        "수 · 시제 · 태 확인"
      ],
      [
        "동사 있음 + 접속사 없음",
        "빈칸 = 준동사",
        "to V / -ing / p.p."
      ],
      [
        "Please + ___",
        "동사원형",
        "Please contact ~"
      ],
      [
        "to V / -ing 단독",
        "동사 자리 불가",
        "The manager approving ✕"
      ],
      [
        "접속사 · 관계사 + 절",
        "절마다 동사 하나",
        "which opened in 1980"
      ]
    ],
    "traps": [
      {
        "ok": "The manager approved the budget.",
        "bad": "The manager approving the budget.",
        "why": "문장에 동사가 하나도 없어요. approving(-ing)은 혼자서 동사 역할을 못 하므로 과거동사 approved가 와야 합니다."
      },
      {
        "ok": "Please call us for details.",
        "bad": "Please calling us for details.",
        "why": "Please로 시작하는 부탁·명령문은 주어 없이 동사원형으로 시작해야 해요. calling은 명령문이 될 수 없습니다."
      },
      {
        "ok": "The team plans to launch a new app.",
        "bad": "The team plans launches a new app.",
        "why": "이미 plans라는 동사가 있는데 접속사 없이 launches를 또 쓰면 동사가 2개가 되어 충돌해요. to launch로 바꿔야 합니다."
      }
    ],
    "linkedWords": [],
    "drills": [
      {
        "q": "The board ______ the proposal at yesterday's meeting.",
        "opts": [
          "approved",
          "approving",
          "to approve",
          "approval"
        ],
        "ans": "approved",
        "exp": "문장에 동사가 없으므로 동사 자리이고, yesterday라 과거형입니다."
      },
      {
        "q": "Please ______ the front desk if you need assistance.",
        "opts": [
          "contact",
          "contacting",
          "contacted",
          "contacts"
        ],
        "ans": "contact",
        "exp": "Please로 시작하는 명령문이라 동사원형입니다."
      },
      {
        "q": "The company plans ______ a new branch in Daejeon.",
        "opts": [
          "to open",
          "opens",
          "opened",
          "opening"
        ],
        "ans": "to open",
        "exp": "동사 plans가 이미 있으므로 준동사 자리이고, plan은 to V를 목적어로 받습니다."
      },
      {
        "q": "Mr. Kim ______ responsible for the project since January.",
        "opts": [
          "has been",
          "being",
          "to be",
          "been"
        ],
        "ans": "has been",
        "exp": "동사가 없으므로 동사 자리이고, since January라 현재완료입니다."
      },
      {
        "q": "Applicants ______ the interview will be notified by email.",
        "opts": [
          "passing",
          "pass",
          "passes",
          "passed"
        ],
        "ans": "passing",
        "exp": "본동사 will be notified가 있으므로 명사를 꾸미는 분사 자리이고, 뒤에 목적어가 있어 능동 -ing입니다."
      },
      {
        "q": "Our new website ______ customers to track their orders.",
        "opts": [
          "allows",
          "allowing",
          "to allow",
          "allowance"
        ],
        "ans": "allows",
        "exp": "동사가 없으므로 동사 자리, 주어 website가 단수라 allows입니다."
      },
      {
        "q": "The report ______ by the finance team every month.",
        "opts": [
          "is prepared",
          "preparing",
          "to prepare",
          "prepares"
        ],
        "ans": "is prepared",
        "exp": "동사 자리이고 목적어 없이 by가 이어지므로 수동태입니다."
      },
      {
        "q": "The technician ______ the copier this morning, so it works now.",
        "opts": [
          "repaired",
          "repairing",
          "to repair",
          "repairs"
        ],
        "ans": "repaired",
        "exp": "앞 절에 동사가 없으므로 동사 자리, this morning이라 과거형입니다."
      },
      {
        "q": "To ______ the deadline, the team worked over the weekend.",
        "opts": [
          "meet",
          "meeting",
          "met",
          "meets"
        ],
        "ans": "meet",
        "exp": "to 뒤 동사원형으로 \"~하기 위해\"를 나타냅니다."
      },
      {
        "q": "The museum, which ______ in 1980, attracts many tourists.",
        "opts": [
          "opened",
          "opening",
          "to open",
          "opens"
        ],
        "ans": "opened",
        "exp": "관계사 which가 이끄는 절에도 동사가 필요하고, in 1980이라 과거형입니다."
      },
      {
        "q": "Mr. Shin ______ the quarterly sales figures to the board next Monday.",
        "opts": [
          "will present",
          "presenting",
          "to present",
          "presentation"
        ],
        "ans": "will present",
        "exp": "문장에 동사가 없으므로 동사 자리이고, next Monday라 미래입니다."
      },
      {
        "q": "The department needs ______ two additional staff members by June.",
        "opts": [
          "to hire",
          "hiring",
          "hire",
          "hired"
        ],
        "ans": "to hire",
        "exp": "본동사 needs가 이미 있으므로 준동사 자리이고, need는 to V를 목적어로 받습니다."
      },
      {
        "q": "Employees ______ in the new parking program must register by Friday.",
        "opts": [
          "participating",
          "participate",
          "participates",
          "participated"
        ],
        "ans": "participating",
        "exp": "본동사 must register가 있으므로 주어를 꾸미는 분사 자리입니다. participate는 자동사라 p.p.로 명사를 꾸밀 수 없어 -ing를 씁니다."
      },
      {
        "q": "The new software ______ the time needed to process each order.",
        "opts": [
          "reduces",
          "reducing",
          "to reduce",
          "reduction"
        ],
        "ans": "reduces",
        "exp": "문장에 동사가 없으므로 동사 자리이고, 주어 software가 단수라 reduces입니다."
      },
      {
        "q": "______ the event on schedule, the organizers hired extra staff.",
        "opts": [
          "To keep",
          "Keep",
          "Kept",
          "Keeps"
        ],
        "ans": "To keep",
        "exp": "콤마 뒤에 주절의 동사 hired가 있으므로 빈칸은 준동사 자리이고, '~하기 위해'는 to V입니다."
      },
      {
        "q": "Ms. Yoon ______ to the Seoul office after she completes her training.",
        "opts": [
          "will transfer",
          "transferring",
          "to transfer",
          "transferred"
        ],
        "ans": "will transfer",
        "exp": "주절에 동사가 없으므로 동사 자리입니다. after 절의 현재형(completes)은 미래를 나타내므로 주절은 will transfer입니다."
      },
      {
        "q": "The manager asked us ______ the conference room before noon.",
        "opts": [
          "to clean",
          "clean",
          "cleaning",
          "cleaned"
        ],
        "ans": "to clean",
        "exp": "본동사 asked가 이미 있으므로 준동사 자리이고, ask + 목적어 + to V 구조입니다."
      },
      {
        "q": "Every application ______ by a committee of three senior staff.",
        "opts": [
          "is reviewed",
          "reviewing",
          "to review",
          "review"
        ],
        "ans": "is reviewed",
        "exp": "동사가 없으므로 동사 자리이고, 지원서는 '검토되는' 대상이며 뒤에 by가 이어지므로 수동태입니다."
      },
      {
        "q": "Please ______ that all windows are closed before leaving the office.",
        "opts": [
          "ensure",
          "ensuring",
          "to ensure",
          "ensured"
        ],
        "ans": "ensure",
        "exp": "Please로 시작하는 명령문이라 동사원형입니다."
      },
      {
        "q": "The firm's new headquarters, ______ last year, houses 500 employees.",
        "opts": [
          "completed",
          "completes",
          "complete",
          "to complete"
        ],
        "ans": "completed",
        "exp": "본동사 houses가 있으므로 콤마 사이는 분사 자리입니다. 건물은 '완공된' 것이라 p.p.입니다."
      }
    ],
    "teacherIntro": "영어 문장은 기차와 같아요. 기차 한 대에 엔진(동사)이 딱 하나 있어야 출발할 수 있거든요. 엔진이 아예 없으면 문장이 굴러가지 않고, 반대로 접속사도 없는데 엔진이 두 개 들어가면 충돌이 나요. 그래서 이미 동사가 있는 문장에 동작을 하나 더 넣고 싶을 때, 동사 역할을 내려놓고 모양만 바꾼 게 바로 '준동사(to V · -ing · p.p.)'예요.",
    "walkthrough": [
      {
        "en": "[The manager] [approved] the budget yesterday.",
        "ko": "매니저가 어제 예산을 승인했다.",
        "note": "문장에 다른 동사가 없으므로 빈칸이 엔진(동사) 자리예요. approving 같은 준동사는 혼자 엔진이 될 수 없어요."
      },
      {
        "en": "[The team] [plans] (to launch a new app).",
        "ko": "그 팀은 새 앱을 출시할 계획이다.",
        "note": "이미 plans라는 동사가 있으니, 뒤에 오는 '출시하다'는 동사 launches가 아니라 준동사 to launch로 바꿔야 해요."
      }
    ]
  },
  {
    "id": "g18",
    "code": "UNIT 02",
    "group": "core",
    "title": "품사 자리: 명사 · 형용사 · 부사",
    "tag": "TOEIC Part 5 최다 유형",
    "summary": "보기가 같은 어근의 다른 품사로만 이루어져 있으면 해석하지 말고 빈칸의 자리만 봅니다. 빈칸 바로 앞뒤 한 단어가 답을 정합니다.",
    "formula": "관사·소유격·형용사 + [명사]  /  [형용사] + 명사, be·become·remain + [형용사]  /  완전한 문장 + [부사], be·have와 p.p. 사이 [부사]",
    "deepTheory": [
      {
        "head": "명사 자리",
        "body": "a/the/소유격/형용사 뒤, 전치사 뒤, 주어·목적어 자리는 명사입니다. -tion, -ment, -ance, -ity, -ness가 대표 명사 어미입니다."
      },
      {
        "head": "형용사 자리",
        "body": "명사 바로 앞, be동사·become·remain·seem 뒤 보어 자리, 그리고 find it difficult처럼 목적격 보어 자리는 형용사입니다. -ful, -ous, -ive, -able, -al이 흔한 어미입니다."
      },
      {
        "head": "부사 자리",
        "body": "빈칸을 빼도 문장이 완전하면 부사입니다. be와 p.p./-ing 사이, have와 p.p. 사이, 문장 끝 동사 뒤가 대표적인 부사 자리입니다."
      }
    ],
    "decisionSteps": [
      "보기가 같은 어근의 품사 변형인지 확인한다. 그렇다면 해석하지 않는다.",
      "빈칸 앞뒤 한 단어를 본다. 관사·전치사 뒤면 명사, 명사 앞·be 뒤면 형용사.",
      "빈칸을 빼도 문장이 완전하면 부사를 고른다."
    ],
    "refTable": [
      [
        "a / the / 소유격 / 형용사 + ___",
        "명사",
        "-tion, -ment, -ance, -ity"
      ],
      [
        "___ + 명사, be / become / remain + ___",
        "형용사",
        "-ful, -ous, -ive, -able"
      ],
      [
        "be ___ p.p. / have ___ p.p.",
        "부사",
        "is carefully reviewed"
      ],
      [
        "완전한 문장 + ___",
        "부사",
        "finished the task quickly"
      ],
      [
        "전치사 + ___ (+ 목적어)",
        "명사 / 동명사",
        "뒤에 목적어가 있으면 -ing"
      ]
    ],
    "traps": [
      {
        "ok": "We made a careful decision.",
        "bad": "We made a carefully decision.",
        "why": "명사 decision 바로 앞은 형용사 자리예요. 부사(carefully)는 명사를 직접 꾸며줄 수 없습니다."
      },
      {
        "ok": "The report was carefully reviewed.",
        "bad": "The report was careful reviewed.",
        "why": "was reviewed(검토되었다)라는 동사를 꾸며 '꼼꼼하게'라고 말해야 하므로 형용사 careful이 아니라 부사 carefully가 맞아요."
      },
      {
        "ok": "Thank you for your cooperation.",
        "bad": "Thank you for your cooperate.",
        "why": "소유격 your 뒤에는 반드시 명사가 와야 해요. cooperate는 동사이므로 명사형 cooperation으로 써야 합니다."
      }
    ],
    "linkedWords": [],
    "drills": [
      {
        "q": "Please read the instructions ______ before using the device.",
        "opts": [
          "carefully",
          "careful",
          "care",
          "cared"
        ],
        "ans": "carefully",
        "exp": "read the instructions로 문장이 완전하므로 동사를 꾸미는 부사입니다."
      },
      {
        "q": "The ______ of the new branch was announced yesterday.",
        "opts": [
          "opening",
          "opened",
          "opens",
          "open"
        ],
        "ans": "opening",
        "exp": "The 뒤, of 앞은 명사 자리입니다."
      },
      {
        "q": "The training session was very ______ for new employees.",
        "opts": [
          "informative",
          "inform",
          "information",
          "informatively"
        ],
        "ans": "informative",
        "exp": "be동사 뒤 보어이고 very의 꾸밈을 받으므로 형용사입니다."
      },
      {
        "q": "We appreciate your ______ in this matter.",
        "opts": [
          "cooperation",
          "cooperate",
          "cooperative",
          "cooperatively"
        ],
        "ans": "cooperation",
        "exp": "소유격 your 뒤는 명사 자리입니다."
      },
      {
        "q": "The new system has ______ reduced processing time.",
        "opts": [
          "significantly",
          "significant",
          "significance",
          "signify"
        ],
        "ans": "significantly",
        "exp": "has와 p.p. 사이는 부사 자리입니다."
      },
      {
        "q": "Ms. Baek is known for her ______ approach to problem-solving.",
        "opts": [
          "creative",
          "creatively",
          "creativity",
          "create"
        ],
        "ans": "creative",
        "exp": "소유격과 명사(approach) 사이는 명사를 꾸미는 형용사 자리입니다."
      },
      {
        "q": "All employees must follow the safety ______.",
        "opts": [
          "regulations",
          "regulate",
          "regulatory",
          "regulated"
        ],
        "ans": "regulations",
        "exp": "follow의 목적어이고 the safety 뒤이므로 명사입니다."
      },
      {
        "q": "The software update makes the program more ______.",
        "opts": [
          "reliable",
          "reliably",
          "reliability",
          "rely"
        ],
        "ans": "reliable",
        "exp": "make + 목적어 + 보어(형용사) 구조입니다."
      },
      {
        "q": "The shipment arrived ______ despite the bad weather.",
        "opts": [
          "promptly",
          "prompt",
          "promptness",
          "prompted"
        ],
        "ans": "promptly",
        "exp": "arrived는 자동사라 문장이 이미 완전합니다. 동사를 꾸미는 부사입니다."
      },
      {
        "q": "The company achieved ______ growth last year.",
        "opts": [
          "remarkable",
          "remarkably",
          "remark",
          "remarked"
        ],
        "ans": "remarkable",
        "exp": "명사 growth 앞은 형용사 자리입니다."
      },
      {
        "q": "The marketing team ______ revised the campaign schedule.",
        "opts": [
          "recently",
          "recent",
          "recency",
          "more recent"
        ],
        "ans": "recently",
        "exp": "주어와 동사 사이는 동사를 꾸미는 부사 자리입니다."
      },
      {
        "q": "Please make sure the documents are ______ organized before the audit.",
        "opts": [
          "properly",
          "proper",
          "property",
          "propriety"
        ],
        "ans": "properly",
        "exp": "be동사와 p.p.(organized) 사이는 부사 자리입니다."
      },
      {
        "q": "Mr. Davis gave a detailed ______ of the new procedure.",
        "opts": [
          "explanation",
          "explain",
          "explanatory",
          "explained"
        ],
        "ans": "explanation",
        "exp": "관사 a와 형용사 detailed 뒤, of 앞은 명사 자리입니다."
      },
      {
        "q": "The new break room is spacious and ______.",
        "opts": [
          "comfortable",
          "comfortably",
          "comfort",
          "comforts"
        ],
        "ans": "comfortable",
        "exp": "be동사의 보어이고 and로 형용사 spacious와 연결되므로 형용사입니다."
      },
      {
        "q": "Our sales grew ______ during the holiday season.",
        "opts": [
          "considerably",
          "considerable",
          "consideration",
          "considerate"
        ],
        "ans": "considerably",
        "exp": "grew는 자동사라 문장이 이미 완전합니다. 동사를 꾸미는 부사가 필요합니다."
      },
      {
        "q": "The company offers ______ benefits to all full-time employees.",
        "opts": [
          "competitive",
          "competitively",
          "competition",
          "compete"
        ],
        "ans": "competitive",
        "exp": "명사 benefits 앞은 명사를 꾸미는 형용사 자리입니다."
      },
      {
        "q": "Ms. Hong's ______ to detail impressed the clients.",
        "opts": [
          "attention",
          "attentive",
          "attentively",
          "attend"
        ],
        "ans": "attention",
        "exp": "소유격 Ms. Hong's 뒤는 명사 자리이고, attention to detail(꼼꼼함)은 자주 쓰는 표현입니다."
      },
      {
        "q": "Tickets for the concert sold out ______ after they went on sale.",
        "opts": [
          "quickly",
          "quick",
          "quickness",
          "quicken"
        ],
        "ans": "quickly",
        "exp": "sold out으로 문장이 완전하므로 동사를 꾸미는 부사 자리입니다."
      },
      {
        "q": "The hotel staff were extremely ______ to our requests.",
        "opts": [
          "responsive",
          "response",
          "responsively",
          "respond"
        ],
        "ans": "responsive",
        "exp": "be동사 뒤 보어 자리이고 부사 extremely의 꾸밈을 받으므로 형용사입니다. be responsive to(~에 빠르게 응하는)."
      },
      {
        "q": "Despite its small size, the device is ______ powerful.",
        "opts": [
          "surprisingly",
          "surprising",
          "surprise",
          "surprised"
        ],
        "ans": "surprisingly",
        "exp": "형용사 powerful을 꾸미는 것은 부사입니다."
      }
    ],
    "teacherIntro": "품사 자리는 '옷장 칸'이라고 생각하면 쉬워요. 양말 칸에는 양말만, 셔츠 칸에는 셔츠만 들어가듯 영어 문장도 자리에 따라 들어갈 수 있는 품사가 정해져 있어요. 관사(a/the)나 소유격 뒤는 이름표(명사) 칸, 명사 앞은 꾸며주는(형용사) 칸, 문장이 이미 완성된 뒤 덧붙이는 말은 양념(부사) 칸이에요.",
    "walkthrough": [
      {
        "en": "We made a [careful] (decision).",
        "ko": "우리는 신중한 결정을 내렸다.",
        "note": "관사 a와 명사 decision 사이에 낀 자리는 명사를 꾸며주는 형용사(careful) 칸이에요."
      },
      {
        "en": "The report was [carefully] reviewed.",
        "ko": "그 보고서는 꼼꼼하게 검토되었다.",
        "note": "The report was reviewed만으로도 문장이 완전하죠? be동사와 p.p. 사이에서 '어떻게'를 더해주는 부사 자리예요."
      }
    ]
  },
  {
    "id": "g28",
    "code": "UNIT 03",
    "group": "core",
    "title": "명사 고르기: 사람 · 사물 · 복합명사",
    "tag": "TOEIC Part 5",
    "summary": "명사 자리인 것을 알아도 같은 어근의 명사가 둘 이상이면 하나를 더 골라야 합니다. 사람인지 사물인지, 셀 수 있는지, 복합명사인지를 봅니다.",
    "formula": "사람 명사(-ant, -ee, -er, -or, -ist) vs 사물·추상 명사(-tion, -ment, -ance)  /  a(n) + 단수 가산명사, 관사 없는 단수 → 불가산명사  /  명사 + 명사 = 복합명사",
    "deepTheory": [
      {
        "head": "사람인가 일인가",
        "body": "applicant(지원자) / application(지원서), attendee(참석자) / attendance(참석), supervisor(감독자) / supervision(감독). 함께 쓰인 동사(interview, hire는 사람 / submit은 서류)로 판단합니다."
      },
      {
        "head": "관사가 단서",
        "body": "빈칸 앞에 a / an이 있으면 단수 가산명사입니다. 관사 없이 단수 형태가 들어가면 불가산명사(advice, equipment, access, permission)여야 합니다. 사람 명사는 관사 없이 단수로 쓸 수 없습니다."
      },
      {
        "head": "복합명사",
        "body": "safety regulations, customer satisfaction, sales representative, job openings처럼 굳은 복합명사가 자주 나옵니다. 앞 명사를 형용사로 바꾸지 않습니다."
      }
    ],
    "decisionSteps": [
      "명사 자리인지 확인한다.",
      "보기의 사람 명사와 사물 명사를 나누고, 동사와 문맥으로 고른다.",
      "관사와 동사 수 일치로 단수 / 복수, 가산 / 불가산을 맞춘다."
    ],
    "refTable": [
      [
        "applicant / application",
        "지원자 / 지원(서)",
        "interview는 사람, submit은 서류"
      ],
      [
        "attendee / attendance",
        "참석자 / 참석(률)",
        "Attendance is required."
      ],
      [
        "supervisor / supervision",
        "감독자 / 감독",
        "under supervision"
      ],
      [
        "access / permission / advice",
        "불가산명사",
        "a나 -s를 붙이지 않음"
      ],
      [
        "customer satisfaction / sales representative",
        "복합명사",
        "앞 명사는 그대로"
      ]
    ],
    "traps": [
      {
        "ok": "We interviewed three applicants.",
        "bad": "We interviewed three applications.",
        "why": "면접을 보는 대상은 서류(applications)가 아니라 사람(applicants)이므로 사람 명사를 골라야 해요."
      },
      {
        "ok": "Attendance at the meeting is required.",
        "bad": "Attendee at the meeting is required.",
        "why": "회의에 '필수로 요구되는 것'은 참석자(Attendee)가 아니라 '참석(Attendance)'이라는 추상 개념이에요."
      },
      {
        "ok": "Customer satisfaction is our goal.",
        "bad": "Customer satisfied is our goal.",
        "why": "동사 is 앞의 주어 자리는 명사가 와야 합니다. satisfied는 형용사라 주어가 될 수 없어요."
      }
    ],
    "linkedWords": [],
    "drills": [
      {
        "q": "The company will interview five ______ for the position.",
        "opts": [
          "applicants",
          "applications",
          "applies",
          "applying"
        ],
        "ans": "applicants",
        "exp": "면접을 보는 대상은 사람이므로 applicants입니다."
      },
      {
        "q": "Please submit your ______ by June 30.",
        "opts": [
          "application",
          "applicant",
          "apply",
          "applicable"
        ],
        "ans": "application",
        "exp": "제출하는 것은 서류이므로 application입니다."
      },
      {
        "q": "______ at the safety training is mandatory for all staff.",
        "opts": [
          "Attendance",
          "Attendee",
          "Attend",
          "Attendant"
        ],
        "ans": "Attendance",
        "exp": "\"참석\"이라는 행위가 의무이므로 Attendance입니다. Attendee는 관사 없이 단수로 쓸 수 없습니다."
      },
      {
        "q": "The conference attracted over 3,000 ______.",
        "opts": [
          "attendees",
          "attendance",
          "attends",
          "attended"
        ],
        "ans": "attendees",
        "exp": "숫자 3,000이 세는 대상은 사람인 attendees입니다."
      },
      {
        "q": "Ms. Ryu is the ______ of the night shift.",
        "opts": [
          "supervisor",
          "supervision",
          "supervise",
          "supervisory"
        ],
        "ans": "supervisor",
        "exp": "주어 Ms. Ryu와 같은 사람을 가리키므로 supervisor입니다."
      },
      {
        "q": "Employees need ______ to enter the server room.",
        "opts": [
          "permission",
          "permit",
          "permitted",
          "permissive"
        ],
        "ans": "permission",
        "exp": "관사 없이 쓰는 불가산명사 permission입니다. permit은 명사로 쓰면 a permit이 필요합니다."
      },
      {
        "q": "Customer ______ is our top priority.",
        "opts": [
          "satisfaction",
          "satisfied",
          "satisfying",
          "satisfy"
        ],
        "ans": "satisfaction",
        "exp": "customer satisfaction은 복합명사입니다."
      },
      {
        "q": "The store is looking for a sales ______ to work on weekends.",
        "opts": [
          "representative",
          "representation",
          "represent",
          "represented"
        ],
        "ans": "representative",
        "exp": "주말에 일할 \"사람\"이므로 sales representative입니다."
      },
      {
        "q": "Our ______ with local suppliers has lasted for decades.",
        "opts": [
          "relationship",
          "relative",
          "relate",
          "relating"
        ],
        "ans": "relationship",
        "exp": "소유격 뒤 명사 자리이고 \"관계\"라는 뜻이 필요합니다. relative는 \"친척\"입니다."
      },
      {
        "q": "Thank you for your ______ to our charity.",
        "opts": [
          "contribution",
          "contributor",
          "contribute",
          "contributing"
        ],
        "ans": "contribution",
        "exp": "감사의 대상은 \"기부(행위)\"이므로 contribution입니다."
      },
      {
        "q": "All ______ must wear protective glasses in the laboratory.",
        "opts": [
          "technicians",
          "techniques",
          "technical",
          "technically"
        ],
        "ans": "technicians",
        "exp": "보호 안경을 쓰는 주체는 사람이므로 technicians입니다. techniques는 '기술, 기법'입니다."
      },
      {
        "q": "The museum offers free ______ to students on weekdays.",
        "opts": [
          "admission",
          "admit",
          "admitted",
          "admissible"
        ],
        "ans": "admission",
        "exp": "offers의 목적어인 명사 자리이고, '입장(료)'이라는 뜻의 admission입니다."
      },
      {
        "q": "Ms. Kwon is a well-known ______ in the field of renewable energy.",
        "opts": [
          "consultant",
          "consultation",
          "consult",
          "consulting"
        ],
        "ans": "consultant",
        "exp": "주어 Ms. Kwon과 같은 사람을 가리키므로 사람 명사 consultant입니다."
      },
      {
        "q": "Please schedule a ______ with our financial advisor.",
        "opts": [
          "consultation",
          "consultant",
          "consult",
          "consultative"
        ],
        "ans": "consultation",
        "exp": "예약하는 대상은 사람이 아니라 '상담'이므로 consultation입니다."
      },
      {
        "q": "The ______ of the new plant will create 300 jobs.",
        "opts": [
          "construction",
          "constructor",
          "construct",
          "constructive"
        ],
        "ans": "construction",
        "exp": "The와 of 사이 명사 자리이고, 일자리를 만드는 것은 공장 '건설'입니다."
      },
      {
        "q": "Our company values honesty and ______.",
        "opts": [
          "reliability",
          "reliable",
          "reliably",
          "rely"
        ],
        "ans": "reliability",
        "exp": "and로 명사 honesty와 나란히 values의 목적어가 되므로 명사입니다."
      },
      {
        "q": "The ______ agreed to deliver the materials by Thursday.",
        "opts": [
          "supplier",
          "supply",
          "supplies",
          "supplied"
        ],
        "ans": "supplier",
        "exp": "배송에 동의하는 주체는 사람·업체이므로 supplier입니다."
      },
      {
        "q": "Visitors must obtain a parking ______ from the front desk.",
        "opts": [
          "permit",
          "permission",
          "permitted",
          "permissive"
        ],
        "ans": "permit",
        "exp": "관사 a가 있으므로 가산명사 permit(허가증)입니다. permission은 셀 수 없는 명사라 a와 쓰지 않습니다."
      },
      {
        "q": "We are pleased to announce the ______ of Ms. Park as head of sales.",
        "opts": [
          "appointment",
          "appoint",
          "appointed",
          "appointee"
        ],
        "ans": "appointment",
        "exp": "the ~ of 사이 명사 자리이고, '~를 임명함'이라는 행위이므로 appointment입니다. appointee는 '임명된 사람'입니다."
      },
      {
        "q": "The company's ______ increased by 15% after the merger.",
        "opts": [
          "productivity",
          "productive",
          "productively",
          "to produce"
        ],
        "ans": "productivity",
        "exp": "소유격 뒤 명사 자리이고, '생산성'이 늘어난 것이므로 productivity입니다."
      }
    ],
    "teacherIntro": "빈칸이 명사 자리라는 걸 알았는데 보기에 명사가 두 개 이상 있으면 학생분들이 가장 많이 멈칫해요. 이때는 두 가지만 물어보면 돼요. ① '행동하는 사람'이 필요한가, '일·사물'이 필요한가? ② 셀 수 있는 명사(가산)라면 앞에 a/an이 있거나 뒤에 -s가 붙었는가? 명사 두 개가 나란히 붙는 복합명사(customer satisfaction)도 한 덩어리로 익혀두면 편해요.",
    "walkthrough": [
      {
        "en": "We interviewed three [applicants].",
        "ko": "우리는 지원자 세 명을 면접 보았다.",
        "note": "면접(interview)의 대상은 '지원서(application)'가 아니라 사람인 '지원자(applicant)'예요."
      },
      {
        "en": "[Customer satisfaction] is our main goal.",
        "ko": "고객 만족이 우리의 주요 목표다.",
        "note": "명사+명사(고객+만족)가 하나의 개념을 이루는 복합명사예요. 형용사 satisfied는 주어 자리에 올 수 없어요."
      }
    ]
  },
  {
    "id": "g10",
    "code": "UNIT 04",
    "group": "core",
    "title": "주어와 동사의 수일치",
    "tag": "TOEIC Part 5",
    "summary": "동사의 수는 바로 앞 명사가 아니라 진짜 주어가 정합니다. 주어와 동사 사이의 수식어를 괄호로 묶고 판단합니다.",
    "formula": "[주어] + (전치사구 · 분사구 · 관계절) + 동사  →  동사는 [주어]에 맞춘다",
    "deepTheory": [
      {
        "head": "수식어는 괄호로 묶는다",
        "body": "of ~, with ~, 분사구, 관계절은 주어를 꾸밀 뿐 수에 영향을 주지 않습니다. The list (of approved vendors) is updated monthly."
      },
      {
        "head": "수를 정해 주는 표현",
        "body": "each / every + 단수명사는 단수, the number of는 단수(수 자체가 주어), a number of는 복수(= many)입니다. along with, as well as로 붙은 말도 수에 영향을 주지 않습니다."
      },
      {
        "head": "부분 표현과 관계절",
        "body": "most / some / half / all of + 명사는 of 뒤 명사가 수를 정합니다. 주격 관계대명사 뒤 동사는 선행사에 맞춥니다."
      }
    ],
    "decisionSteps": [
      "문장의 진짜 주어를 찾는다. 전치사구·분사구·관계절은 괄호 처리.",
      "each, the number of, most of 같은 수를 정하는 표현이 있는지 본다.",
      "단수면 -s · is · was · has, 복수면 원형 · are · were · have를 고른다."
    ],
    "refTable": [
      [
        "each / every + 단수명사",
        "단수 동사",
        "Each of the rooms has ..."
      ],
      [
        "the number of + 복수명사",
        "단수 동사",
        "수 자체가 주어"
      ],
      [
        "a number of + 복수명사",
        "복수 동사",
        "= many"
      ],
      [
        "most / some / half of + 명사",
        "of 뒤 명사에 일치",
        "most of the water is / the boxes are"
      ],
      [
        "주격 관계대명사 + 동사",
        "선행사에 일치",
        "customers who order"
      ]
    ],
    "traps": [
      {
        "ok": "The list of approved vendors is updated monthly.",
        "bad": "The list of approved vendors are updated monthly.",
        "why": "of approved vendors는 꾸밈말이고 진짜 주어는 단수 The list이므로 단수 동사 is가 와야 해요."
      },
      {
        "ok": "A number of guests were late.",
        "bad": "A number of guests was late.",
        "why": "a number of는 '많은(many)'이라는 뜻이라 복수 동사(were)를 씁니다. (반면 the number of는 '~의 수'라 단수!)"
      },
      {
        "ok": "Each of the rooms has a balcony.",
        "bad": "Each of the rooms have a balcony.",
        "why": "Each는 언제나 단수 취급하므로 rooms에 속지 말고 단수 동사 has를 써야 합니다."
      }
    ],
    "linkedWords": [],
    "drills": [
      {
        "q": "The quality of the products ______ improved significantly this year.",
        "opts": [
          "has",
          "have",
          "are",
          "were"
        ],
        "ans": "has",
        "exp": "주어는 The quality(단수)입니다. of the products는 수식어입니다."
      },
      {
        "q": "Each participant ______ a name tag at the entrance.",
        "opts": [
          "receives",
          "receive",
          "are receiving",
          "have received"
        ],
        "ans": "receives",
        "exp": "each + 단수명사는 단수 동사를 씁니다."
      },
      {
        "q": "A number of employees ______ requested flexible hours.",
        "opts": [
          "have",
          "has",
          "is",
          "was"
        ],
        "ans": "have",
        "exp": "a number of는 \"많은\"이라는 뜻이라 복수 동사입니다."
      },
      {
        "q": "The number of applicants ______ doubled since last year.",
        "opts": [
          "has",
          "have",
          "are",
          "were"
        ],
        "ans": "has",
        "exp": "the number of는 \"~의 수\"로 수 자체가 주어라 단수입니다."
      },
      {
        "q": "Most of the furniture in the lobby ______ replaced last month.",
        "opts": [
          "was",
          "were",
          "are",
          "have been"
        ],
        "ans": "was",
        "exp": "most of 뒤 furniture는 셀 수 없는 명사라 단수 동사입니다."
      },
      {
        "q": "Most of the chairs in the lobby ______ replaced last month.",
        "opts": [
          "were",
          "was",
          "is",
          "has been"
        ],
        "ans": "were",
        "exp": "most of 뒤 chairs가 복수라 복수 동사입니다."
      },
      {
        "q": "Customers who ______ online receive a 10% discount.",
        "opts": [
          "order",
          "orders",
          "has ordered",
          "is ordering"
        ],
        "ans": "order",
        "exp": "주격 관계대명사 뒤 동사는 선행사 Customers(복수)에 맞춥니다."
      },
      {
        "q": "The manager, along with her assistants, ______ attending the fair.",
        "opts": [
          "is",
          "are",
          "were",
          "have been"
        ],
        "ans": "is",
        "exp": "along with ~는 수식어라 주어는 The manager(단수)입니다."
      },
      {
        "q": "There ______ several reasons for the delay.",
        "opts": [
          "are",
          "is",
          "was",
          "has been"
        ],
        "ans": "are",
        "exp": "There + be 구문은 뒤의 명사(several reasons)가 주어입니다."
      },
      {
        "q": "Reading online reviews ______ customers make better choices.",
        "opts": [
          "helps",
          "help",
          "are helping",
          "have helped"
        ],
        "ans": "helps",
        "exp": "동명사 주어는 단수 취급합니다."
      },
      {
        "q": "The list of approved vendors ______ updated every quarter.",
        "opts": [
          "is",
          "are",
          "were",
          "have been"
        ],
        "ans": "is",
        "exp": "주어는 The list(단수)이고 of approved vendors는 수식어입니다."
      },
      {
        "q": "Every employee and manager ______ required to attend the workshop.",
        "opts": [
          "is",
          "are",
          "were",
          "have been"
        ],
        "ans": "is",
        "exp": "every A and B는 각각을 가리키므로 단수 동사를 씁니다."
      },
      {
        "q": "The instructions for assembling the desk ______ easy to follow.",
        "opts": [
          "are",
          "is",
          "was",
          "has been"
        ],
        "ans": "are",
        "exp": "주어는 The instructions(복수)입니다. for assembling the desk는 수식어입니다."
      },
      {
        "q": "One of our branch managers ______ been promoted to vice president.",
        "opts": [
          "has",
          "have",
          "are",
          "were"
        ],
        "ans": "has",
        "exp": "one of + 복수명사가 주어이면 one에 맞춰 단수 동사를 씁니다."
      },
      {
        "q": "The employees who work in the warehouse ______ a safety bonus.",
        "opts": [
          "receive",
          "receives",
          "has received",
          "is receiving"
        ],
        "ans": "receive",
        "exp": "관계절 who work in the warehouse는 수식어이고, 주어 employees가 복수입니다."
      },
      {
        "q": "Ten dollars ______ a reasonable price for this service.",
        "opts": [
          "is",
          "are",
          "were",
          "have been"
        ],
        "ans": "is",
        "exp": "금액·시간·거리는 하나의 덩어리로 보아 단수 동사를 씁니다."
      },
      {
        "q": "Both the hotel and the restaurant ______ excellent reviews.",
        "opts": [
          "have received",
          "has received",
          "receives",
          "is receiving"
        ],
        "ans": "have received",
        "exp": "both A and B는 복수 주어입니다."
      },
      {
        "q": "The information in these files ______ confidential.",
        "opts": [
          "is",
          "are",
          "were",
          "have been"
        ],
        "ans": "is",
        "exp": "information은 셀 수 없는 명사라 단수 동사를 씁니다. in these files는 수식어입니다."
      },
      {
        "q": "Some of the equipment ______ to be repaired.",
        "opts": [
          "needs",
          "need",
          "are needing",
          "have needed"
        ],
        "ans": "needs",
        "exp": "some of 뒤 명사에 맞춥니다. equipment는 셀 수 없는 명사라 단수입니다."
      },
      {
        "q": "Whoever completes the survey ______ a coupon.",
        "opts": [
          "receives",
          "receive",
          "are receiving",
          "have received"
        ],
        "ans": "receives",
        "exp": "whoever가 이끄는 명사절 주어는 단수 취급합니다."
      }
    ],
    "teacherIntro": "수일치 문제에서 학생분들이 틀리는 이유는 딱 하나예요. 진짜 주어와 동사 사이에 긴 수식어(전치사구·관계사절)를 끼워 넣어 시선을 빼앗기 때문이죠. 'of ~ / in ~ / for ~' 같은 전치사 덩어리를 손으로 가려버리면 진짜 주어가 바로 눈앞에 드러납니다.",
    "walkthrough": [
      {
        "en": "[The list] (of approved vendors) [is] updated monthly.",
        "ko": "승인된 공급업체 목록은 매달 갱신된다.",
        "note": "of approved vendors를 괄호로 지우면 진짜 주어는 단수 명사 The list! 그래서 are가 아니라 is예요."
      },
      {
        "en": "[Each] (of the rooms) [has] a balcony.",
        "ko": "각 방에는 발코니가 있다.",
        "note": "Each는 '하나하나 각각'을 뜻해 늘 단수 취급해요. 뒤에 복수 rooms가 보여도 동사는 단수 has입니다."
      }
    ]
  },
  {
    "id": "g9",
    "code": "UNIT 05",
    "group": "core",
    "title": "시제: 시간 단서로 고르기",
    "tag": "TOEIC Part 5",
    "summary": "시제 문제는 해석보다 시간 단서로 풉니다. 빈칸 주변의 시간 부사(구)가 어느 시점을 가리키는지 먼저 찾으세요.",
    "formula": "ago · last · yesterday → 과거  /  since · for · so far · over the past → 현재완료  /  by the time + 현재 → 미래완료  /  when · if · once 부사절 안 → 현재가 미래 대신",
    "deepTheory": [
      {
        "head": "현재완료는 과거와 지금을 잇는다",
        "body": "과거에 시작한 일이 지금까지 이어지거나 결과가 남아 있을 때 have p.p.를 씁니다. 그래서 yesterday, two years ago처럼 끝난 과거 시점과는 함께 쓸 수 없습니다."
      },
      {
        "head": "시간·조건 부사절은 미래 대신 현재",
        "body": "when, before, after, as soon as, once, until, if, unless가 이끄는 부사절은 미래 의미여도 현재(또는 현재완료)를 씁니다. 단, know when he will come 같은 명사절에서는 will을 씁니다."
      },
      {
        "head": "완료 시제는 기준 시점이 있다",
        "body": "by the time + 과거 → 과거완료(had p.p.), by the time + 현재 / by next ~ → 미래완료(will have p.p.)입니다."
      }
    ],
    "decisionSteps": [
      "빈칸 주변에서 시간 부사(구)를 찾는다: ago · last, since · for, by the time, next.",
      "when · if · once · as soon as 부사절 안이면 미래 의미여도 현재형을 고른다.",
      "주어의 수와 능동·수동까지 확인해 남은 보기를 지운다."
    ],
    "refTable": [
      [
        "yesterday, ~ ago, last ~, in + 과거 연도",
        "과거",
        "현재완료와 함께 쓰지 않음"
      ],
      [
        "since + 과거 시점, for + 기간, so far, over the past",
        "현재완료",
        "have / has p.p."
      ],
      [
        "by the time + 현재, by next ~",
        "미래완료",
        "will have p.p."
      ],
      [
        "by the time + 과거",
        "과거완료",
        "had p.p."
      ],
      [
        "when, if, once, as soon as + 절",
        "현재 (미래 대신)",
        "명사절이면 will 가능"
      ]
    ],
    "traps": [
      {
        "ok": "We have worked here since 2020.",
        "bad": "We work here since 2020.",
        "why": "since 2020은 과거부터 현재까지의 기간을 나타내므로 단순 현재(work)가 아니라 현재완료(have worked)를 써야 해요."
      },
      {
        "ok": "I met him two years ago.",
        "bad": "I have met him two years ago.",
        "why": "two years ago는 이미 끝난 명백한 과거 시점이므로 현재완료(have met)와 함께 쓸 수 없고 과거시제 met을 써야 합니다."
      },
      {
        "ok": "Call me when you arrive.",
        "bad": "Call me when you will arrive.",
        "why": "when(시간 부사절) 안에서는 미래를 나타낼 때도 will을 쓰지 않고 현재시제 arrive를 씁니다."
      }
    ],
    "linkedWords": [],
    "drills": [
      {
        "q": "Mr. Kang ______ at the Busan branch since last March.",
        "opts": [
          "has worked",
          "worked",
          "works",
          "will work"
        ],
        "ans": "has worked",
        "exp": "since + 과거 시점은 현재완료의 단서입니다."
      },
      {
        "q": "The company ______ its new logo two weeks ago.",
        "opts": [
          "introduced",
          "has introduced",
          "introduces",
          "will have introduced"
        ],
        "ans": "introduced",
        "exp": "~ ago는 끝난 과거 시점이라 단순 과거입니다."
      },
      {
        "q": "Please call the front desk as soon as the package ______.",
        "opts": [
          "arrives",
          "will arrive",
          "arrived",
          "has been arriving"
        ],
        "ans": "arrives",
        "exp": "as soon as 부사절 안에서는 미래 대신 현재를 씁니다."
      },
      {
        "q": "By the time the CEO arrives, the staff ______ the meeting room.",
        "opts": [
          "will have prepared",
          "had prepared",
          "have prepared",
          "prepare"
        ],
        "ans": "will have prepared",
        "exp": "by the time + 현재(미래 의미)는 미래완료와 짝입니다."
      },
      {
        "q": "By the time the firefighters arrived, the fire ______ to the second floor.",
        "opts": [
          "had spread",
          "has spread",
          "spreads",
          "will spread"
        ],
        "ans": "had spread",
        "exp": "by the time + 과거는 그보다 앞선 일을 과거완료로 씁니다."
      },
      {
        "q": "Sales ______ steadily over the past three years.",
        "opts": [
          "have increased",
          "increased",
          "increase",
          "will increase"
        ],
        "ans": "have increased",
        "exp": "over the past + 기간은 현재완료의 대표 단서입니다."
      },
      {
        "q": "The new branch ______ next month if the permit is approved.",
        "opts": [
          "will open",
          "opened",
          "has opened",
          "had opened"
        ],
        "ans": "will open",
        "exp": "주절은 next month에 맞춰 미래, if절은 현재(is approved)입니다."
      },
      {
        "q": "If it ______ tomorrow, the picnic will be held indoors.",
        "opts": [
          "rains",
          "will rain",
          "rained",
          "has rained"
        ],
        "ans": "rains",
        "exp": "조건 부사절에서는 tomorrow가 있어도 현재형입니다."
      },
      {
        "q": "I'm not sure when the director ______ back from Tokyo.",
        "opts": [
          "will come",
          "come",
          "coming",
          "to come"
        ],
        "ans": "will come",
        "exp": "when 절이 sure의 내용을 나타내는 명사절이라 미래는 will을 씁니다."
      },
      {
        "q": "Ms. Ito ______ the report when her manager called her.",
        "opts": [
          "was writing",
          "writes",
          "has written",
          "is writing"
        ],
        "ans": "was writing",
        "exp": "과거의 한 시점(전화가 온 순간)에 진행 중이던 일은 과거진행입니다."
      },
      {
        "q": "Ms. Lee ______ for the company for ten years by the end of this year.",
        "opts": [
          "will have worked",
          "has worked",
          "worked",
          "works"
        ],
        "ans": "will have worked",
        "exp": "by the end of this year(미래의 기준 시점)까지 이어지는 기간(for ten years)은 미래완료입니다."
      },
      {
        "q": "The shipment ______ yesterday, but it has not been unpacked yet.",
        "opts": [
          "arrived",
          "has arrived",
          "arrives",
          "will arrive"
        ],
        "ans": "arrived",
        "exp": "yesterday는 끝난 과거 시점이라 단순 과거입니다."
      },
      {
        "q": "We ______ the results of the survey next week.",
        "opts": [
          "will announce",
          "announced",
          "have announced",
          "had announced"
        ],
        "ans": "will announce",
        "exp": "next week는 미래 단서입니다."
      },
      {
        "q": "Since the new manager joined, productivity ______ steadily.",
        "opts": [
          "has improved",
          "improved",
          "improves",
          "will improve"
        ],
        "ans": "has improved",
        "exp": "since + 과거 시점(절)은 현재완료의 단서입니다."
      },
      {
        "q": "Mr. Ford usually ______ to work by subway.",
        "opts": [
          "commutes",
          "commuted",
          "is commuting",
          "has commuted"
        ],
        "ans": "commutes",
        "exp": "usually는 반복되는 습관을 나타내므로 단순 현재입니다."
      },
      {
        "q": "Once the contract ______ signed, construction will begin.",
        "opts": [
          "is",
          "will be",
          "was",
          "would be"
        ],
        "ans": "is",
        "exp": "once가 이끄는 시간 부사절에서는 미래 대신 현재를 씁니다."
      },
      {
        "q": "Our office ______ closed last Monday for a national holiday.",
        "opts": [
          "was",
          "is",
          "will be",
          "has been"
        ],
        "ans": "was",
        "exp": "last Monday는 과거 시점이라 과거형입니다."
      },
      {
        "q": "For the past six months, Ms. Cho ______ as the acting director.",
        "opts": [
          "has served",
          "served",
          "serves",
          "will serve"
        ],
        "ans": "has served",
        "exp": "for the past + 기간은 지금까지 이어진 일을 나타내는 현재완료의 단서입니다."
      },
      {
        "q": "The client ______ the contract before we noticed the error.",
        "opts": [
          "had signed",
          "has signed",
          "signs",
          "will sign"
        ],
        "ans": "had signed",
        "exp": "과거(noticed)보다 먼저 끝난 일은 과거완료로 씁니다."
      },
      {
        "q": "Mr. Choi ______ the Tokyo branch at the moment, so he can't attend.",
        "opts": [
          "is visiting",
          "visits",
          "visited",
          "has visited"
        ],
        "ans": "is visiting",
        "exp": "at the moment(지금)는 현재진행의 단서입니다."
      }
    ],
    "teacherIntro": "시제는 감으로 찍는 게 아니라 문장 속에 숨겨진 '시간 힌트(부사)'를 찾아 맞추는 퍼즐이에요. 특히 한국어엔 없는 '현재완료(have p.p.)'는 과거의 한 점이 아니라 '과거부터 지금까지 쭉 이어진 선'이라고 기억하세요. 그래서 어제·작년 같은 과거 시점(ago, yesterday)과는 절대 같이 못 써요.",
    "walkthrough": [
      {
        "en": "We [have worked] here (since 2020).",
        "ko": "우리는 2020년부터 이곳에서 일해 오고 있다.",
        "note": "since 2020은 '2020년부터 지금까지 쭉'이라는 선의 개념이라 현재완료 have worked와 짝꿍이에요."
      },
      {
        "en": "Call me (when you [arrive]).",
        "ko": "도착하면 나에게 전화해 줘.",
        "note": "시간·조건 부사절(when, if, before 등) 안에서는 미래 일이라도 will을 빼고 현재시제(arrive)를 써요."
      }
    ]
  },
  {
    "id": "g15",
    "code": "UNIT 06",
    "group": "core",
    "title": "능동태 vs 수동태",
    "tag": "TOEIC Part 5",
    "summary": "능동과 수동은 빈칸 뒤에 목적어가 있는지로 가릅니다. 타동사 뒤에 목적어가 있으면 능동, 없으면 수동이 기본입니다.",
    "formula": "능동: S + V + O  →  수동: O + be + p.p. (+ by 행위자)  /  진행 수동 be being p.p.  /  완료 수동 have been p.p.",
    "deepTheory": [
      {
        "head": "목적어 유무가 첫 단서",
        "body": "타동사인데 뒤에 목적어(명사)가 없으면, 그 목적어가 주어 자리로 옮겨 간 수동태입니다."
      },
      {
        "head": "4·5형식 수동은 뒤에 말이 남는다",
        "body": "be given a chance, be considered important, be asked to V처럼 수동태 뒤에도 명사·형용사·to부정사가 남습니다. 뒤에 명사가 있다고 무조건 능동은 아닙니다."
      },
      {
        "head": "수동이 안 되는 동사",
        "body": "occur, happen, arise, arrive, remain, consist of 같은 자동사와 resemble, have 같은 상태동사는 수동태로 쓰지 않습니다."
      }
    ],
    "decisionSteps": [
      "빈칸 동사가 자동사인지 본다. 자동사면 능동만 가능하다.",
      "빈칸 뒤에 목적어가 있으면 능동, 없으면 수동 (4·5형식 예외 확인).",
      "시제·진행·완료 형태(be being p.p. / have been p.p.)를 맞춘다."
    ],
    "refTable": [
      [
        "be + p.p.",
        "기본 수동",
        "is reviewed"
      ],
      [
        "be being + p.p.",
        "진행 수동",
        "is being repaired"
      ],
      [
        "have been + p.p.",
        "완료 수동",
        "has been approved"
      ],
      [
        "be given / offered + 명사",
        "4형식 수동",
        "뒤에 명사가 남음"
      ],
      [
        "be asked / required / expected to V",
        "5형식 수동",
        "to부정사가 남음"
      ]
    ],
    "traps": [
      {
        "ok": "The meeting was held in Room 3.",
        "bad": "The meeting held in Room 3.",
        "why": "hold는 '~을 개최하다'라는 타동사예요. 회의가 개최 '된' 것이므로 수동태 was held를 써야 합니다."
      },
      {
        "ok": "The accident occurred at noon.",
        "bad": "The accident was occurred at noon.",
        "why": "occur(발생하다)는 자동사라 수동태(be + p.p.) 형태 자체가 문법적으로 불가능해요."
      },
      {
        "ok": "The road is being repaired.",
        "bad": "The road is repairing.",
        "why": "도로가 스스로 수리하는 게 아니라 '수리되고 있는 중'이므로 진행 수동태 is being repaired가 맞습니다."
      }
    ],
    "linkedWords": [],
    "drills": [
      {
        "q": "The new policy ______ by the board last week.",
        "opts": [
          "was approved",
          "approved",
          "has approved",
          "approves"
        ],
        "ans": "was approved",
        "exp": "목적어 없이 by the board가 이어지므로 수동태, last week라 과거입니다."
      },
      {
        "q": "The elevator is ______ repaired, so please use the stairs.",
        "opts": [
          "being",
          "been",
          "be",
          "to be"
        ],
        "ans": "being",
        "exp": "지금 수리되는 중이라는 진행 수동 is being p.p.입니다."
      },
      {
        "q": "All visitors are required ______ a visitor badge.",
        "opts": [
          "to wear",
          "wearing",
          "wear",
          "worn"
        ],
        "ans": "to wear",
        "exp": "require A to V의 수동형 be required to V입니다."
      },
      {
        "q": "The delay ______ because of a power outage.",
        "opts": [
          "occurred",
          "was occurred",
          "is occurred",
          "has been occurred"
        ],
        "ans": "occurred",
        "exp": "occur는 자동사라 수동태가 될 수 없습니다."
      },
      {
        "q": "The contract has ______ signed by both parties.",
        "opts": [
          "been",
          "being",
          "be",
          "was"
        ],
        "ans": "been",
        "exp": "완료 수동 has been p.p.입니다."
      },
      {
        "q": "Ms. Ahn ______ the employee of the year award last Friday.",
        "opts": [
          "was given",
          "gave",
          "has given",
          "giving"
        ],
        "ans": "was given",
        "exp": "give A B의 수동형입니다. 상을 \"받은\" 것이라 수동이고 뒤에 명사가 남습니다."
      },
      {
        "q": "The manager ______ all expense reports before payment.",
        "opts": [
          "reviews",
          "is reviewed",
          "are reviewed",
          "reviewing"
        ],
        "ans": "reviews",
        "exp": "뒤에 목적어(all expense reports)가 있으므로 능동입니다."
      },
      {
        "q": "Customers will ______ of any changes by email.",
        "opts": [
          "be notified",
          "notify",
          "notified",
          "have notify"
        ],
        "ans": "be notified",
        "exp": "고객이 통보를 \"받는\" 것이고 목적어가 없으므로 수동입니다."
      },
      {
        "q": "The museum's collection ______ of more than 5,000 artworks.",
        "opts": [
          "consists",
          "is consisted",
          "consisting",
          "are consisted"
        ],
        "ans": "consists",
        "exp": "consist of는 자동사 표현이라 수동태가 없습니다."
      },
      {
        "q": "The results ______ considered highly reliable by experts.",
        "opts": [
          "are",
          "have",
          "do",
          "being"
        ],
        "ans": "are",
        "exp": "consider A reliable의 수동형 be considered + 형용사입니다."
      },
      {
        "q": "The annual awards ceremony ______ at the Grand Hotel next Friday.",
        "opts": [
          "will be held",
          "will hold",
          "holds",
          "is holding"
        ],
        "ans": "will be held",
        "exp": "행사는 '열리는' 대상이고 목적어가 없으므로 수동태, next Friday라 미래입니다."
      },
      {
        "q": "Ms. Kim ______ the new marketing strategy at the meeting.",
        "opts": [
          "presented",
          "was presented",
          "is presented",
          "has been presented"
        ],
        "ans": "presented",
        "exp": "뒤에 목적어(the new marketing strategy)가 있으므로 능동태입니다."
      },
      {
        "q": "All complaints ______ to the customer service manager.",
        "opts": [
          "are forwarded",
          "forward",
          "are forwarding",
          "forwarding"
        ],
        "ans": "are forwarded",
        "exp": "불만 사항은 '전달되는' 대상이고 목적어가 없으므로 수동태입니다."
      },
      {
        "q": "The new product line ______ to customers last month.",
        "opts": [
          "was introduced",
          "introduced",
          "has introduced",
          "introduces"
        ],
        "ans": "was introduced",
        "exp": "목적어 없이 to customers가 이어지므로 수동태이고, last month라 과거입니다."
      },
      {
        "q": "The road ______ since last week because of repairs.",
        "opts": [
          "has been closed",
          "has closed",
          "closed",
          "is closing"
        ],
        "ans": "has been closed",
        "exp": "도로는 '폐쇄된' 상태이므로 수동이고, since last week라 현재완료입니다."
      },
      {
        "q": "Participants will ______ a certificate upon completion of the course.",
        "opts": [
          "be given",
          "give",
          "be giving",
          "have given"
        ],
        "ans": "be given",
        "exp": "참가자가 수료증을 '받는' 것이므로 give A B의 수동형이고, 뒤에 명사(a certificate)가 남습니다."
      },
      {
        "q": "The results of the study ______ in next month's journal.",
        "opts": [
          "will be published",
          "will publish",
          "publish",
          "are publishing"
        ],
        "ans": "will be published",
        "exp": "연구 결과는 '게재되는' 대상이고 목적어가 없으므로 수동태입니다."
      },
      {
        "q": "The proposal ______ carefully before the final decision is made.",
        "opts": [
          "should be reviewed",
          "should review",
          "reviewing",
          "to review"
        ],
        "ans": "should be reviewed",
        "exp": "제안서는 '검토되는' 대상이고 목적어가 없으므로 수동태입니다."
      },
      {
        "q": "The software automatically ______ all files every hour.",
        "opts": [
          "backs up",
          "is backed up",
          "are backed up",
          "backing up"
        ],
        "ans": "backs up",
        "exp": "뒤에 목적어(all files)가 있으므로 능동태입니다."
      },
      {
        "q": "Mr. Han was ______ to the position of chief engineer.",
        "opts": [
          "promoted",
          "promoting",
          "promote",
          "promotion"
        ],
        "ans": "promoted",
        "exp": "was 뒤에서 '승진된' 것을 나타내므로 수동의 p.p.입니다."
      }
    ],
    "teacherIntro": "능동태와 수동태는 '주어가 직접 하는가, 당하는가'를 보는 거예요. 쉽게 확인하는 실전 팁이 있어요: 빈칸 뒤에 목적어(명사)가 있으면 주어가 그 대상을 '~하다(능동)', 목적어가 없이 전치사나 마침표가 바로 나오면 '~되다(수동)'일 확률이 아주 높아요. 단, occur·happen 같은 자동사는 애초에 목적어가 없어서 수동태(be occurred) 자체를 만들 수 없어요!",
    "walkthrough": [
      {
        "en": "[The meeting] [was held] (in Room 3).",
        "ko": "회의는 3번 회의실에서 열렸다.",
        "note": "회의가 스스로 무언가를 여는 게 아니라 '열리는' 대상이고, 뒤에 목적어 없이 전치사 in이 왔으니 수동태 was held예요."
      },
      {
        "en": "[The accident] [occurred] at noon.",
        "ko": "그 사고는 정오에 발생했다.",
        "note": "한국어로는 '발생되었다' 같지만 occur는 목적어를 안 받는 자동사라 절대 was occurred라고 쓰지 않아요."
      }
    ]
  },
  {
    "id": "g19",
    "code": "UNIT 07",
    "group": "core",
    "title": "조동사와 조동사 + have p.p.",
    "tag": "TOEIC Part 5",
    "summary": "조동사 뒤에는 항상 동사원형이 옵니다. 과거 일에 대한 후회나 추측은 조동사 + have p.p.로 나타냅니다.",
    "formula": "조동사 + 동사원형  /  should have p.p. (~했어야 했는데)  /  must have p.p. (~했음이 틀림없다)  /  cannot have p.p. (~했을 리 없다)  /  used to V (~하곤 했다) vs be used to -ing (~에 익숙하다)",
    "deepTheory": [
      {
        "head": "조동사 뒤는 원형",
        "body": "can, will, must, should, may 뒤에는 수와 시제에 관계없이 동사원형이 옵니다. 조동사는 두 개를 연달아 쓰지 않으므로 will can 대신 will be able to를 씁니다."
      },
      {
        "head": "과거를 돌아보는 조동사 + have p.p.",
        "body": "should have p.p.는 하지 않은 일에 대한 후회, must have p.p.는 과거에 대한 강한 추측, cannot have p.p.는 강한 부정 추측, may have p.p.는 약한 추측입니다."
      },
      {
        "head": "모양이 비슷한 세 표현",
        "body": "used to V(과거 습관), be used to -ing(~에 익숙하다), be used to V(~하는 데 쓰이다). be가 있는지, to 뒤가 원형인지 -ing인지로 구분합니다."
      }
    ],
    "decisionSteps": [
      "조동사 뒤라면 먼저 동사원형인지 본다.",
      "과거 시점(yesterday, last ~)에 대한 후회·추측이면 조동사 + have p.p.를 고른다.",
      "used to 계열은 be의 유무와 to 뒤 형태(V / -ing)로 구분한다."
    ],
    "refTable": [
      [
        "should have p.p.",
        "~했어야 했는데 (후회)",
        "과거에 하지 않은 일"
      ],
      [
        "must have p.p.",
        "~했음이 틀림없다",
        "과거에 대한 강한 추측"
      ],
      [
        "cannot have p.p.",
        "~했을 리가 없다",
        "강한 부정 추측"
      ],
      [
        "used to V",
        "~하곤 했다",
        "과거 습관"
      ],
      [
        "be used to -ing",
        "~에 익숙하다",
        "to는 전치사"
      ],
      [
        "had better V / would rather A than B",
        "~하는 게 낫다 / B보다 A하겠다",
        "뒤에 동사원형"
      ]
    ],
    "traps": [
      {
        "ok": "She can speak three languages.",
        "bad": "She can speaks three languages.",
        "why": "조동사 can 뒤에는 주어가 She여도 반드시 동사원형(speak)을 써야 해요. -s를 붙이면 틀립니다."
      },
      {
        "ok": "I should have called you yesterday.",
        "bad": "I should call you yesterday.",
        "why": "yesterday는 과거 시점이므로 '어제 전화했어야 했다'는 과거 후회 표현인 should have called가 맞아요."
      },
      {
        "ok": "He is used to working at night.",
        "bad": "He is used to work at night.",
        "why": "be used to + -ing는 '~하는 데 익숙하다'예요. 여기서 to는 전치사라서 동사원형이 아닌 working이 와야 합니다."
      }
    ],
    "linkedWords": [],
    "drills": [
      {
        "q": "Visitors must ______ their badges at all times.",
        "opts": [
          "wear",
          "wears",
          "wearing",
          "to wear"
        ],
        "ans": "wear",
        "exp": "조동사 must 뒤에는 동사원형이 옵니다."
      },
      {
        "q": "You should have ______ the report before the meeting yesterday.",
        "opts": [
          "sent",
          "send",
          "sending",
          "to send"
        ],
        "ans": "sent",
        "exp": "어제 하지 않은 일에 대한 후회는 should have p.p.입니다."
      },
      {
        "q": "The lights are off, so they must have ______ home already.",
        "opts": [
          "gone",
          "go",
          "went",
          "going"
        ],
        "ans": "gone",
        "exp": "과거에 대한 강한 추측 must have p.p.입니다."
      },
      {
        "q": "Mr. Park cannot ______ the email; he was on a flight all day.",
        "opts": [
          "have read",
          "read",
          "be reading",
          "reads"
        ],
        "ans": "have read",
        "exp": "과거 일(was on a flight)에 대한 강한 부정 추측은 cannot have p.p.입니다."
      },
      {
        "q": "I ______ jog every morning, but now I go swimming instead.",
        "opts": [
          "used to",
          "am used to",
          "use to",
          "was used to"
        ],
        "ans": "used to",
        "exp": "지금은 하지 않는 과거 습관은 used to + 동사원형입니다."
      },
      {
        "q": "After five years in Seoul, she is used to ______ the subway.",
        "opts": [
          "taking",
          "take",
          "took",
          "be taken"
        ],
        "ans": "taking",
        "exp": "be used to(~에 익숙하다)의 to는 전치사라 동명사가 옵니다."
      },
      {
        "q": "You had better ______ an umbrella; it looks like rain.",
        "opts": [
          "take",
          "to take",
          "taking",
          "took"
        ],
        "ans": "take",
        "exp": "had better 뒤에는 동사원형이 옵니다."
      },
      {
        "q": "The new system will ______ handle twice as many orders.",
        "opts": [
          "be able to",
          "can",
          "could",
          "be able"
        ],
        "ans": "be able to",
        "exp": "조동사 will 뒤에 can을 쓸 수 없어 be able to를 씁니다."
      },
      {
        "q": "I would rather walk ______ wait for the bus in this cold.",
        "opts": [
          "than",
          "to",
          "from",
          "rather"
        ],
        "ans": "than",
        "exp": "would rather A than B 구문입니다."
      },
      {
        "q": "The tool is used to ______ small screws.",
        "opts": [
          "tighten",
          "tightening",
          "tightened",
          "be tightened"
        ],
        "ans": "tighten",
        "exp": "be used to V는 \"~하는 데 쓰이다\"로 to 뒤에 동사원형이 옵니다."
      },
      {
        "q": "Employees may ______ the company gym free of charge.",
        "opts": [
          "use",
          "used",
          "using",
          "to use"
        ],
        "ans": "use",
        "exp": "조동사 may 뒤에는 동사원형이 옵니다."
      },
      {
        "q": "The flight should ______ by now; let me check the arrival board.",
        "opts": [
          "have landed",
          "land",
          "landing",
          "landed"
        ],
        "ans": "have landed",
        "exp": "by now(지금쯤)와 함께 '이미 ~했을 것이다'라는 기대는 should have p.p.입니다."
      },
      {
        "q": "You ______ have told me about the delay; I could have helped.",
        "opts": [
          "should",
          "must",
          "can",
          "will"
        ],
        "ans": "should",
        "exp": "하지 않은 일에 대한 아쉬움은 should have p.p.(~했어야 했는데)입니다."
      },
      {
        "q": "Ms. Grant ______ be in her office; her light is on.",
        "opts": [
          "must",
          "should have",
          "would rather",
          "had better"
        ],
        "ans": "must",
        "exp": "불이 켜져 있다는 근거로 현재 상황을 강하게 추측하므로 must + 동사원형입니다."
      },
      {
        "q": "Visitors ______ not park in the spaces reserved for staff.",
        "opts": [
          "may",
          "are",
          "have",
          "will be"
        ],
        "ans": "may",
        "exp": "may not + 동사원형은 '~하면 안 된다'는 금지입니다. are·have·will be 뒤에는 동사원형이 올 수 없습니다."
      },
      {
        "q": "The meeting ______ have started without you; it was postponed.",
        "opts": [
          "cannot",
          "must",
          "should",
          "ought to"
        ],
        "ans": "cannot",
        "exp": "회의가 연기되었으므로 '시작했을 리 없다'는 cannot have p.p.입니다."
      },
      {
        "q": "We ______ to receive the parts by Friday, or production will stop.",
        "opts": [
          "need",
          "must",
          "should",
          "had better"
        ],
        "ans": "need",
        "exp": "빈칸 뒤에 to V가 있으므로 need to입니다. must·should·had better 뒤에는 동사원형이 바로 옵니다."
      },
      {
        "q": "Ms. Park ______ work at our Daegu branch before she moved here.",
        "opts": [
          "used to",
          "is used to",
          "was used to",
          "uses to"
        ],
        "ans": "used to",
        "exp": "지금은 하지 않는 과거의 일은 used to + 동사원형입니다. be used to 뒤에는 -ing가 옵니다."
      },
      {
        "q": "Applicants ought ______ their documents before the deadline.",
        "opts": [
          "to submit",
          "submit",
          "submitting",
          "submitted"
        ],
        "ans": "to submit",
        "exp": "ought to + 동사원형(~해야 한다)입니다."
      },
      {
        "q": "You ______ better arrive early to get a good seat.",
        "opts": [
          "had",
          "would",
          "should",
          "have"
        ],
        "ans": "had",
        "exp": "'~하는 게 좋겠다'는 had better + 동사원형입니다."
      }
    ],
    "teacherIntro": "조동사(can, will, must, should 등)는 동사 앞에서 느낌(능력·의무·추측)을 살짝 얹어주는 도우미예요. 도우미가 이미 시제·인칭 역할을 대신해 주기 때문에, 뒤에 따라오는 본동사는 무조건 군더더기 없는 '동사원형'만 와야 해요. 그리고 '과거에 ~했어야 했는데(아쉬움)'처럼 지나간 일을 말할 땐 조동사 뒤에 have p.p.를 붙여 과거 느낌을 살려줍니다.",
    "walkthrough": [
      {
        "en": "She [can speak] three languages.",
        "ko": "그녀는 3개 국어를 말할 수 있다.",
        "note": "주어가 3인칭 단수(She)여도 조동사 can 뒤에는 -s를 붙이지 않고 동사원형 speak를 써요."
      },
      {
        "en": "I [should have called] you yesterday.",
        "ko": "어제 너에게 전화했어야 했는데.",
        "note": "yesterday(어제)에 대한 후회이므로 should + 동사원형이 아니라 should have p.p.를 써야 과거 의미가 됩니다."
      }
    ]
  },
  {
    "id": "g1",
    "code": "UNIT 08",
    "group": "verb",
    "title": "자동사 + 전치사",
    "tag": "TOEIC Part 5",
    "summary": "동사가 목적어를 직접 받을 수 있는지(타동성)는 한국어 해석이 아니라 영어 동사 고유의 문형으로 결정됩니다. 자동사는 목적어를 직접 취할 수 없으므로 반드시 \"전치사\"라는 다리를 놓아야 합니다.",
    "formula": "주어(S) + 자동사(vi.) + [필수 전치사] + 목적어(O)  /  수동태: S + be + p.p. + [전치사 유지]",
    "deepTheory": [
      {
        "head": "1. 왜 전치사가 반드시 필요한가? (문장 성분 원리)",
        "body": "자동사(vi.)는 주어의 동작이나 상태만으로 문장이 완결되는 동사입니다. 따라서 뒤에 명사(목적어)를 붙이려면 그 명사를 수식어구(전치사+명사)로 바꿔 주어야 문법적으로 성립합니다. 전치사를 빼면 명사가 문장 성분 없이 붕 뜨게 되어 비문(오답)이 됩니다."
      },
      {
        "head": "2. 수동태에서도 전치사는 절대 사라지지 않는다",
        "body": "자동사+전치사 구문(comply with, account for, deal with)은 하나의 타동사 덩어리처럼 취급되어 수동태가 가능하지만, 반드시 전치사를 뒤에 남겨 두어야 합니다. 예: The rule must be complied with. (with 생략 불가)"
      },
      {
        "head": "3. 자동사는 목적어가 없으므로 수동(p.p.) 단독 수식 불가",
        "body": "목적어가 원래 없는 순수 자동사(pertain, occur, happen, consist, exist, remain)는 수동태(be pertained ✕)나 과거분사 단독 수식이 불가능합니다. 시험에서 \"inquiries pertaining to ~\"처럼 항상 능동(-ing) 형태를 고르는 결정적 근거가 됩니다."
      }
    ],
    "decisionSteps": [
      "빈칸 앞 동사가 자동사(comply, conform, pertain, respond, object, account 등)인지 확인한다.",
      "빈칸 뒤에 명사(구)가 바로 이어진다면 반드시 해당 동사의 고유 전치사가 필요하다.",
      "수동태(be p.p.) 문장이라면 p.p. 뒤에 원래 짝꿍 전치사가 남아 있는지 최종 확인한다."
    ],
    "refTable": [
      [
        "comply with",
        "~을 준수하다",
        "규정·법률·요구사항 (regulations, policy)"
      ],
      [
        "conform to",
        "~에 순응하다·일치하다",
        "규범·기준 (norms, standards) ※ confirm과 구분"
      ],
      [
        "pertain to",
        "~와 관련이 있다",
        "분사형 pertaining to (~에 관한) 최빈출"
      ],
      [
        "account for",
        "① 설명하다 ② (비율을) 차지하다",
        "원인 설명 및 도표 비율 서술"
      ],
      [
        "respond to / object to",
        "~에 응답하다 / ~에 반대하다",
        "to는 전치사이므로 뒤에 명사/동명사(-ing) 결합"
      ]
    ],
    "traps": [
      {
        "ok": "All staff must comply with the safety policy.",
        "bad": "All staff must comply the safety policy. (✕ with 누락)",
        "why": "comply는 자동사라서 목적어(the safety policy) 앞에 전치사 with가 반드시 필요합니다."
      },
      {
        "ok": "Adolescents tend to conform to peer norms.",
        "bad": "Adolescents tend to conform peer norms. (✕ to 누락)",
        "why": "conform(~에 순응하다/따르다)도 자동사이므로 전치사 to 없이 명사를 바로 붙일 수 없어요."
      },
      {
        "ok": "Direct inquiries pertaining to billing.",
        "bad": "Direct inquiries pertained to billing. (✕ 자동사 p.p. 불가)",
        "why": "pertain은 자동사라 수동(p.p.) 형태인 pertained로 명사를 꾸밀 수 없고, pertaining to로 써야 합니다."
      }
    ],
    "linkedWords": [
      "comply",
      "conform",
      "pertain",
      "fluctuate",
      "assemble"
    ],
    "drills": [
      {
        "q": "All contractors must comply ______ the updated safety guidelines.",
        "opts": [
          "with",
          "to",
          "for",
          "(전치사 불필요)"
        ],
        "ans": "with",
        "exp": "comply는 자동사이므로 뒤에 명사구(the updated safety guidelines)를 받기 위해 반드시 전치사 with가 필요합니다."
      },
      {
        "q": "New employees are expected to conform ______ company ethics.",
        "opts": [
          "with",
          "to",
          "of",
          "from"
        ],
        "ans": "to",
        "exp": "conform(순응하다)은 방향·기준을 뜻하는 전치사 to와 결합합니다. confirm (확인하다)은 타동사입니다."
      },
      {
        "q": "Hotel room rates in the area fluctuate ______ the peak and off-peak seasons.",
        "opts": [
          "between",
          "into",
          "for",
          "of"
        ],
        "ans": "between",
        "exp": "fluctuate는 자동사입니다. 두 시점·두 값 사이의 변동은 fluctuate between A and B로 씁니다."
      },
      {
        "q": "The committee will respond ______ all inquiries within two business days.",
        "opts": [
          "to",
          "for",
          "at",
          "on"
        ],
        "ans": "to",
        "exp": "respond는 자동사라서 목적어 앞에 to가 필요합니다."
      },
      {
        "q": "Rising fuel costs account ______ nearly half of the airline's expenses.",
        "opts": [
          "for",
          "to",
          "with",
          "of"
        ],
        "ans": "for",
        "exp": "account for는 \"(비율을) 차지하다\"입니다. 도표·비율 문장에서 자주 나옵니다."
      },
      {
        "q": "Several residents objected ______ the construction of the new highway.",
        "opts": [
          "to",
          "at",
          "for",
          "with"
        ],
        "ans": "to",
        "exp": "object는 자동사로 \"~에 반대하다\"는 object to입니다. 타동사 oppose와 구분하세요."
      },
      {
        "q": "Inquiries ______ to the refund policy should be sent to customer service.",
        "opts": [
          "pertaining",
          "pertained",
          "pertain",
          "are pertaining"
        ],
        "ans": "pertaining",
        "exp": "본동사 should be sent가 있으므로 분사 자리입니다. pertain은 자동사라 p.p.가 안 되고 -ing만 씁니다."
      },
      {
        "q": "The new parking rules must be complied ______ by all staff.",
        "opts": [
          "with",
          "to",
          "by",
          "for"
        ],
        "ans": "with",
        "exp": "자동사+전치사가 수동태가 되어도 전치사는 남습니다. be complied with."
      },
      {
        "q": "Please refer ______ the attached document for more details.",
        "opts": [
          "to",
          "at",
          "on",
          "for"
        ],
        "ans": "to",
        "exp": "refer는 자동사로 '~을 참조하다'는 refer to입니다."
      },
      {
        "q": "The success of the project depends ______ the support of all departments.",
        "opts": [
          "on",
          "to",
          "of",
          "with"
        ],
        "ans": "on",
        "exp": "depend는 자동사로 '~에 달려 있다'는 depend on입니다."
      },
      {
        "q": "All participants must register ______ the workshop by Friday.",
        "opts": [
          "for",
          "to",
          "at",
          "with"
        ],
        "ans": "for",
        "exp": "'~에 등록하다'는 register for입니다."
      },
      {
        "q": "Ms. Ahn specializes ______ international trade law.",
        "opts": [
          "in",
          "at",
          "on",
          "for"
        ],
        "ans": "in",
        "exp": "'~을 전문으로 하다'는 specialize in입니다."
      },
      {
        "q": "Several employees have complained ______ the noise from the construction site.",
        "opts": [
          "about",
          "to",
          "at",
          "for"
        ],
        "ans": "about",
        "exp": "불만의 내용은 complain about, 불만을 듣는 사람은 complain to입니다."
      },
      {
        "q": "The company is planning to expand ______ the Southeast Asian market.",
        "opts": [
          "into",
          "at",
          "of",
          "with"
        ],
        "ans": "into",
        "exp": "새 시장에 '진출하다'는 expand into입니다."
      },
      {
        "q": "Our team will deal ______ the customer's complaint immediately.",
        "opts": [
          "with",
          "about",
          "on",
          "at"
        ],
        "ans": "with",
        "exp": "'~을 처리하다'는 deal with입니다."
      },
      {
        "q": "Interested candidates should apply ______ the position online.",
        "opts": [
          "for",
          "of",
          "at",
          "with"
        ],
        "ans": "for",
        "exp": "직책·자리에 '지원하다'는 apply for입니다."
      },
      {
        "q": "The committee consists ______ eight members from different departments.",
        "opts": [
          "of",
          "in",
          "with",
          "to"
        ],
        "ans": "of",
        "exp": "'~로 구성되다'는 consist of이며 수동태로 쓰지 않습니다."
      },
      {
        "q": "Mr. Gomez will participate ______ the trade fair in Frankfurt.",
        "opts": [
          "in",
          "at",
          "to",
          "for"
        ],
        "ans": "in",
        "exp": "participate는 자동사로 '~에 참가하다'는 participate in입니다."
      },
      {
        "q": "We apologize ______ any inconvenience the delay may cause.",
        "opts": [
          "for",
          "to",
          "about",
          "of"
        ],
        "ans": "for",
        "exp": "사과하는 이유는 apologize for, 사과받는 사람은 apologize to입니다."
      },
      {
        "q": "The decline in sales resulted ______ increased competition.",
        "opts": [
          "from",
          "in",
          "to",
          "with"
        ],
        "ans": "from",
        "exp": "경쟁 심화가 원인이므로 result from(~에서 비롯되다)입니다. result in은 뒤에 '결과'가 옵니다."
      }
    ],
    "teacherIntro": "영어 동사는 크게 두 성격이 있어요. 혼자서도 뜻이 완성되는 '자동사'와, 뒤에 대상(목적어)을 꼭 데려와야 하는 '타동사'예요. comply(준수하다), conform(따르다) 같은 자동사는 명사를 바로 못 붙이고, 중간에 전치사(with, to 등)라는 다리를 꼭 놓아줘야 해요. 한국어 뜻만 보면 타동사 같아 보여서 토익이 아주 좋아하는 단골 함정입니다.",
    "walkthrough": [
      {
        "en": "All staff must [comply with] the safety policy.",
        "ko": "모든 직원은 안전 규정을 준수해야 한다.",
        "note": "comply는 자동사라 바로 뒤에 policy를 못 쓰고 with라는 다리를 연결해 comply with로 외워야 해요."
      },
      {
        "en": "Direct inquiries [pertaining to] billing to finance.",
        "ko": "청구 관련 문의는 재무팀으로 보내세요.",
        "note": "pertain to(~에 관련되다)도 자동사라 수동 분사(pertained)가 안 되고 항상 능동형 pertaining to만 써요."
      }
    ]
  },
  {
    "id": "g2",
    "code": "UNIT 09",
    "group": "verb",
    "title": "전치사 없이 쓰는 타동사",
    "tag": "TOEIC Part 5",
    "summary": "우리말로 \"~에 대해, ~을 위해, ~에 들어가다\"로 해석되어 전치사를 넣고 싶지만, 영어 동사 자체 의미 안에 이미 그 전치사 뜻이 포함되어 있어 전치사를 쓰면 중복 오류가 되는 완전타동사군입니다.",
    "formula": "주어(S) + 완전타동사(vt.) + 목적어(O)  [중간에 about / for / to / into 삽입 금지!]",
    "deepTheory": [
      {
        "head": "1. 왜 전치사를 넣으면 틀리는가? (의미 내포 원리)",
        "body": "예를 들어 discuss는 이미 \"~에 대해 논의하다\"라는 뜻에 \"에 대해\"를 포함하고 있습니다. 여기에 about을 붙이면 \"~에 대해에 대해 논의하다\"라는 중복 오류가 됩니다. accommodate(~을 수용하다), enter(~에 들어가다), reach(~에 도착하다) 모두 같은 원리입니다."
      },
      {
        "head": "2. 타동사 vs 자동사 짝꿍 치환 구조",
        "body": "동일한 뜻이라도 자동사는 전치사가 필요하고 타동사는 필요 없습니다. (예: discuss O = talk about O / reach O = arrive at O / attend O = participate in O / await O = wait for O). 빈칸 뒤에 전치사가 있는지 없는지만 보면 감 없이 1초 만에 정답이 갈립니다."
      },
      {
        "head": "3. 동사가 명사형으로 바뀔 때는 전치사가 다시 살아난다",
        "body": "동사 discuss는 about을 못 쓰지만, 명사형 discussion은 \"a discussion about/on ~\"처럼 전치사가 반드시 필요합니다. 동사 자리인지 명사 자리인지 품사부터 확정하는 것이 핵심 기본기입니다."
      }
    ],
    "decisionSteps": [
      "빈칸 바로 뒤에 전치사 없이 명사(목적어)가 곧바로 오는지 확인한다.",
      "명사가 바로 온다면 반드시 타동사(discuss, accommodate, implement, reach, attend)를 선택한다.",
      "반대로 빈칸 뒤에 전치사(about, in, at, for)가 이미 있다면 타동사를 소거하고 자동사를 선택한다."
    ],
    "refTable": [
      [
        "accommodate + O",
        "~을 수용하다·맞추다",
        "accommodate for (✕) → 바로 목적어"
      ],
      [
        "discuss / mention + O",
        "~에 대해 논의/언급하다",
        "discuss about (✕) / talk about (○)"
      ],
      [
        "reach / approach + O",
        "~에 도달/접근하다",
        "reach to/at (✕) / arrive at (○)"
      ],
      [
        "attend / enter + O",
        "~에 참석/입장하다",
        "attend to는 \"~에 주의를 기울이다\"로 뜻이 달라짐"
      ],
      [
        "implement / streamline + O",
        "~을 시행/효율화하다",
        "policy, operations, workflow 등 직접 목적어"
      ]
    ],
    "traps": [
      {
        "ok": "The hall can accommodate up to 500 guests.",
        "bad": "The hall can accommodate for 500 guests. (✕ for 불필요)",
        "why": "accommodate(~을 수용하다)는 타동사라 전치사 for 없이 바로 대상을 받습니다. (up to는 '최대'라는 부사 표현)"
      },
      {
        "ok": "We will discuss the budget tomorrow.",
        "bad": "We will discuss about the budget tomorrow. (✕ about 금지)",
        "why": "discuss 안에 이미 '~에 대해'라는 뜻이 들어 있어 about을 쓰면 틀려요."
      },
      {
        "ok": "Please attend the orientation session.",
        "bad": "Please attend at the orientation session. (✕ at 금지)",
        "why": "attend(~에 참석하다)는 타동사이므로 전치사 at 없이 the orientation session을 바로 연결해야 합니다."
      }
    ],
    "linkedWords": [
      "accommodate",
      "implement",
      "streamline",
      "overlook",
      "deplete"
    ],
    "drills": [
      {
        "q": "The renovated conference room can accommodate ______ 400 attendees.",
        "opts": [
          "up to",
          "for up to",
          "with",
          "to"
        ],
        "ans": "up to",
        "exp": "accommodate는 완전타동사이므로 for/with 없이 바로 목적어(up to 400 attendees, 여기서 up to는 \"최대\"를 뜻하는 부사적 수식)를 취합니다."
      },
      {
        "q": "The new ERP system will streamline ______ across all departments.",
        "opts": [
          "operations",
          "with operations",
          "to operations",
          "for operations"
        ],
        "ans": "operations",
        "exp": "streamline(효율화하다)은 완전타동사이므로 전치사 없이 명사 목적어가 바로 옵니다."
      },
      {
        "q": "The unexpected repairs have nearly depleted ______ for this year.",
        "opts": [
          "the maintenance budget",
          "of the maintenance budget",
          "from the maintenance budget",
          "with the maintenance budget"
        ],
        "ans": "the maintenance budget",
        "exp": "deplete(고갈시키다)는 타동사라 전치사 없이 목적어를 바로 받습니다."
      },
      {
        "q": "The board will ______ the proposed budget at Friday's meeting.",
        "opts": [
          "discuss",
          "discuss about",
          "talk",
          "speak"
        ],
        "ans": "discuss",
        "exp": "discuss는 타동사라 about 없이 목적어를 바로 받습니다. talk·speak는 about이 필요합니다."
      },
      {
        "q": "Ms. Lee will ______ the client to confirm the delivery date.",
        "opts": [
          "contact",
          "contact with",
          "reply",
          "respond"
        ],
        "ans": "contact",
        "exp": "contact는 타동사입니다. contact with는 틀린 형태이고, reply·respond는 to가 필요합니다."
      },
      {
        "q": "Visitors must ______ the building through the east gate.",
        "opts": [
          "enter",
          "enter into",
          "arrive",
          "go"
        ],
        "ans": "enter",
        "exp": "\"건물에 들어가다\"는 enter + 장소입니다. enter into는 \"(계약·논의를) 시작하다\"라는 다른 뜻입니다."
      },
      {
        "q": "The new manager closely ______ her predecessor in leadership style.",
        "opts": [
          "resembles",
          "resembles with",
          "is resembled",
          "resembles to"
        ],
        "ans": "resembles",
        "exp": "resemble은 전치사 없이 목적어를 받고, 상태동사라 수동태도 쓰지 않습니다."
      },
      {
        "q": "Several employees ______ the proposal to extend working hours.",
        "opts": [
          "opposed",
          "objected",
          "opposed to",
          "disagreed"
        ],
        "ans": "opposed",
        "exp": "목적어가 바로 오므로 타동사 oppose가 맞습니다. object·disagree는 to·with가 필요합니다."
      },
      {
        "q": "The CEO will ______ the employees at the year-end party.",
        "opts": [
          "address",
          "address to",
          "speak",
          "talk"
        ],
        "ans": "address",
        "exp": "address(연설하다)는 타동사라 전치사 없이 목적어를 받습니다. speak·talk는 to가 필요합니다."
      },
      {
        "q": "Mr. Choi ______ the meeting because of a scheduling conflict.",
        "opts": [
          "missed",
          "missed out",
          "absent",
          "was absent"
        ],
        "ans": "missed",
        "exp": "miss(놓치다, 빠지다)는 타동사라 목적어를 바로 받습니다. be absent는 from이 필요합니다."
      },
      {
        "q": "Our new branch will ______ the needs of local residents.",
        "opts": [
          "meet",
          "meet with",
          "satisfy to",
          "respond"
        ],
        "ans": "meet",
        "exp": "'요구를 충족하다'는 meet the needs입니다. respond는 to가 필요합니다."
      },
      {
        "q": "The museum guide ______ the visitors that photography is not allowed.",
        "opts": [
          "informed",
          "said",
          "explained",
          "told to"
        ],
        "ans": "informed",
        "exp": "inform + 사람 + that절입니다. say·explain은 사람 목적어 앞에 to가 필요하고, tell은 to 없이 사람을 받습니다."
      },
      {
        "q": "Two new members will ______ the board next month.",
        "opts": [
          "join",
          "join with",
          "participate",
          "attend to"
        ],
        "ans": "join",
        "exp": "join은 타동사라 전치사 없이 목적어를 받습니다. participate는 in이 필요합니다."
      },
      {
        "q": "Please ______ the reception desk when you arrive.",
        "opts": [
          "call",
          "call to",
          "phone to",
          "reply"
        ],
        "ans": "call",
        "exp": "call(전화하다)은 타동사입니다. reply는 to가 필요합니다."
      },
      {
        "q": "The tour group will ______ the city hall at 2 p.m.",
        "opts": [
          "reach",
          "reach at",
          "arrive",
          "get"
        ],
        "ans": "reach",
        "exp": "reach는 타동사로 장소를 바로 받습니다. arrive는 at·in, get은 to가 필요합니다."
      },
      {
        "q": "All staff should ______ the new dress code starting Monday.",
        "opts": [
          "follow",
          "follow to",
          "obey to",
          "comply"
        ],
        "ans": "follow",
        "exp": "follow는 타동사입니다. comply는 with가 필요합니다."
      },
      {
        "q": "The manager ______ the team that the deadline had been extended.",
        "opts": [
          "assured",
          "assured to",
          "explained",
          "announced"
        ],
        "ans": "assured",
        "exp": "assure + 사람 + that절입니다. explain·announce는 사람 목적어를 바로 받지 못합니다."
      },
      {
        "q": "We need to ______ the possibility of opening a second store.",
        "opts": [
          "consider",
          "consider about",
          "think",
          "think of about"
        ],
        "ans": "consider",
        "exp": "consider는 타동사라 about 없이 목적어를 받습니다."
      },
      {
        "q": "The new policy will ______ all employees, including part-timers.",
        "opts": [
          "affect",
          "affect on",
          "have effect",
          "influence on"
        ],
        "ans": "affect",
        "exp": "동사 affect는 타동사입니다. on은 명사 effect·influence 뒤에 씁니다(have an effect on)."
      },
      {
        "q": "Mr. Lim will ______ Ms. Song as head of the design team.",
        "opts": [
          "replace",
          "replace with",
          "take place of",
          "succeed to"
        ],
        "ans": "replace",
        "exp": "replace는 타동사로 '~의 후임이 되다'입니다. take the place of에서는 the가 필요합니다."
      }
    ],
    "teacherIntro": "앞 단원과 정반대 함정이에요! 한국어로 해석하면 '~에 대해 토론하다(discuss about)', '~에 참석하다(attend at)'처럼 전치사가 붙을 것 같지만, 영어에서는 이미 동사 뜻 안에 그 전치사가 녹아 있어서 전치사를 쓰면 중복 오류가 되는 '완전 타동사'들이에요. 동사 바로 뒤에 명사를 딱 붙여 쓰는 게 핵심입니다.",
    "walkthrough": [
      {
        "en": "We will [discuss] the budget tomorrow.",
        "ko": "우리는 내일 예산에 대해 논의할 것이다.",
        "note": "discuss 자체가 '~에 대해 논의하다'라는 뜻이라 about을 넣으면 의미가 겹쳐 틀려요."
      },
      {
        "en": "Please [attend] the orientation session.",
        "ko": "오리엔테이션 세션에 참석해 주세요.",
        "note": "attend는 '~에 참석하다'라는 타동사라 전치사 at/to 없이 바로 명사를 받아요."
      }
    ]
  },
  {
    "id": "g3",
    "code": "UNIT 10",
    "group": "verb",
    "title": "동사 + A + 전치사 + B",
    "tag": "통보 · 상환 · 박탈 · 방해",
    "summary": "수여동사(4형식: give A B)와 달리, 정보 전달·박탈·보상·차단·인과를 나타내는 핵심 동사들은 목적어를 1개(A)만 받고 두 번째 대상(B)은 반드시 고유 전치사 뒤에 배치하는 3형식 구조를 취합니다.",
    "formula": "V + A(대상) + [of / for / from / to] + B   |   수동태: A + be + p.p. + [전치사] + B",
    "deepTheory": [
      {
        "head": "1. 왜 4형식(동사 + 사람 + 사물)이 불가능한가?",
        "body": "영어에서 4형식(give, send, offer 등)은 \"사물이 사람에게 물리적으로 건네지는\" 동사에만 허용됩니다. notify(알리다), deprive(빼앗다), reimburse(상환하다)는 그런 수여 구조가 아니므로 반드시 \"사람(A) + 전치사 + 내용/대상(B)\"의 3형식을 씁니다."
      },
      {
        "head": "2. 전치사별 핵심 의미론으로 암기 부담 80% 줄이기",
        "body": "① of(관련·분리): 정보 통보(notify/inform A of B) 및 박탈(deprive/rob/strip A of B). ② for(대가·보상): 비용 상환·보상(reimburse/compensate A for B). ③ from(차단·분리): 방해(prevent/prohibit/hinder A from -ing) 및 구별(distinguish A from B). ④ to(귀속·방향): 인과 귀속(attribute/ascribe A to B)."
      },
      {
        "head": "3. 수동태 변형 시 빈칸 패턴 완벽 대비",
        "body": "능동태의 목적어 A가 주어로 나가면 \"A be p.p. + [전치사] + B\"가 됩니다. 예: \"Applicants will be notified [of] the results.\" 수동태 뒤에 명사(B)가 남아 있다면 100% 고유 전치사를 묻는 문제입니다."
      }
    ],
    "decisionSteps": [
      "문장의 핵심 동사가 통보·상환·박탈·방해·인과·구별 동사인지 확인한다.",
      "능동태라면 \"동사 + A + [빈칸] + B\", 수동태라면 \"be p.p. + [빈칸] + B\" 구조를 찾는다.",
      "동사 의미군에 따라 of(통보·박탈) / for(보상) / from(방해·구별) / to(귀속)를 논리적으로 확정한다."
    ],
    "refTable": [
      [
        "notify / inform / remind A of B",
        "A에게 B를 알리다/상기시키다",
        "수동: be notified of B (that절일 땐 of 생략)"
      ],
      [
        "reimburse / compensate A for B",
        "A에게 B(비용/손해)를 상환/보상하다",
        "reimburse employees for travel expenses"
      ],
      [
        "deprive / rob / strip A of B",
        "A에게서 B를 빼앗다·박탈하다",
        "수동: be deprived of B"
      ],
      [
        "prevent / prohibit / hinder A from -ing",
        "A가 ~하는 것을 막다",
        "keep / stop A from -ing 동일 구조"
      ],
      [
        "attribute / ascribe A to B",
        "A(결과)를 B(원인) 덕분/탓으로 돌리다",
        "수동: A is attributed to B (인과 핵심)"
      ],
      [
        "distinguish / differentiate A from B",
        "A와 B를 구별하다",
        "tell A from B 동일"
      ]
    ],
    "traps": [
      {
        "ok": "Applicants will be notified of the result.",
        "bad": "Applicants will be notified the result. (✕ of 누락)",
        "why": "notify A of B 구조이므로 수동태(be notified) 뒤에도 전치사 of가 빠지면 안 됩니다."
      },
      {
        "ok": "The firm reimburses staff for travel costs.",
        "bad": "The firm reimburses staff with travel costs. (✕ 보상=for)",
        "why": "reimburse A for B(A에게 B 비용을 환급하다)는 보상 대상 앞에 with가 아니라 for를 써요."
      },
      {
        "ok": "Filters prevent users from accessing files.",
        "bad": "Filters prevent users to access files. (✕ from -ing 필수)",
        "why": "prevent A from -ing가 고정 구문이에요. to access가 아니라 from accessing이 맞습니다."
      }
    ],
    "linkedWords": [
      "notify",
      "reimburse",
      "deprive",
      "prevent",
      "attribute",
      "distinguish"
    ],
    "drills": [
      {
        "q": "Successful candidates will be notified ______ their start date by email.",
        "opts": [
          "of",
          "to",
          "for",
          "from"
        ],
        "ans": "of",
        "exp": "notify A of B의 수동태(be notified of B) 구조입니다. 뒤에 명사(their start date)가 왔으므로 of가 필수입니다."
      },
      {
        "q": "The accounting department will reimburse employees ______ business meal expenses.",
        "opts": [
          "for",
          "of",
          "from",
          "to"
        ],
        "ans": "for",
        "exp": "대가·비용 상환 동사(reimburse A for B)는 전치사 for와 결합합니다."
      },
      {
        "q": "The month-long road closure deprived local shops ______ much of their weekend business.",
        "opts": [
          "of",
          "from",
          "with",
          "for"
        ],
        "ans": "of",
        "exp": "박탈 동사 deprive A of B입니다. rob, strip도 of와 짝을 이룹니다."
      },
      {
        "q": "The CEO attributed the record profits ______ strong overseas sales.",
        "opts": [
          "to",
          "of",
          "for",
          "from"
        ],
        "ans": "to",
        "exp": "attribute A to B는 \"A를 B의 덕분(탓)으로 보다\"로, 결과(A)를 원인(B)에 연결할 때 to를 씁니다."
      },
      {
        "q": "Heavy snow prevented the crew ______ repairing the power line.",
        "opts": [
          "from",
          "of",
          "to",
          "with"
        ],
        "ans": "from",
        "exp": "방해 동사 prevent A from -ing 구조입니다. stop, keep, prohibit도 같은 짝입니다."
      },
      {
        "q": "The security guard reminded visitors ______ the new sign-in procedure.",
        "opts": [
          "of",
          "from",
          "for",
          "with"
        ],
        "ans": "of",
        "exp": "통보·상기 동사 remind A of B입니다. inform, notify도 of를 씁니다."
      },
      {
        "q": "The firm will provide all participants ______ printed materials.",
        "opts": [
          "with",
          "to",
          "for",
          "of"
        ],
        "ans": "with",
        "exp": "공급 동사 provide A with B입니다. 순서를 바꾸면 provide B to/for A가 됩니다."
      },
      {
        "q": "Many people find it hard to distinguish fact ______ opinion online.",
        "opts": [
          "from",
          "of",
          "with",
          "to"
        ],
        "ans": "from",
        "exp": "구별 동사 distinguish A from B입니다. tell A from B도 같은 구조입니다."
      },
      {
        "q": "Please inform the front desk ______ any change in your arrival time.",
        "opts": [
          "of",
          "to",
          "with",
          "for"
        ],
        "ans": "of",
        "exp": "inform A of B(A에게 B를 알리다)입니다."
      },
      {
        "q": "The manager congratulated Ms. Yoo ______ her promotion.",
        "opts": [
          "on",
          "for",
          "of",
          "to"
        ],
        "ans": "on",
        "exp": "congratulate A on B(A의 B를 축하하다)입니다."
      },
      {
        "q": "The company will supply the hospital ______ medical equipment.",
        "opts": [
          "with",
          "to",
          "for",
          "of"
        ],
        "ans": "with",
        "exp": "supply A with B(A에게 B를 공급하다)입니다. 순서를 바꾸면 supply B to A입니다."
      },
      {
        "q": "The new security system protects our data ______ unauthorized access.",
        "opts": [
          "from",
          "of",
          "with",
          "to"
        ],
        "ans": "from",
        "exp": "protect A from B(B로부터 A를 보호하다)입니다."
      },
      {
        "q": "We would like to thank you ______ your continued support.",
        "opts": [
          "for",
          "of",
          "to",
          "with"
        ],
        "ans": "for",
        "exp": "thank A for B(B에 대해 A에게 감사하다)입니다."
      },
      {
        "q": "The board blamed the delay ______ poor planning.",
        "opts": [
          "on",
          "for",
          "of",
          "to"
        ],
        "ans": "on",
        "exp": "blame 결과 on 원인 / blame 원인 for 결과입니다. 여기서는 the delay(결과)가 목적어라 on입니다."
      },
      {
        "q": "Mr. Kang has been assigned ______ the Busan project.",
        "opts": [
          "to",
          "for",
          "with",
          "of"
        ],
        "ans": "to",
        "exp": "assign A to B의 수동태 be assigned to B입니다."
      },
      {
        "q": "Please remind Mr. Ortiz ______ submit his travel receipts.",
        "opts": [
          "to",
          "of",
          "for",
          "about"
        ],
        "ans": "to",
        "exp": "뒤가 동사원형(submit)이므로 remind A to V입니다. 명사가 오면 remind A of B입니다."
      },
      {
        "q": "The company replaced the old printers ______ new laser models.",
        "opts": [
          "with",
          "for",
          "to",
          "of"
        ],
        "ans": "with",
        "exp": "replace A with B(A를 B로 교체하다)입니다."
      },
      {
        "q": "The manager prohibited employees ______ using personal devices on the factory floor.",
        "opts": [
          "from",
          "of",
          "to",
          "with"
        ],
        "ans": "from",
        "exp": "금지·방해 동사 prohibit A from -ing입니다."
      },
      {
        "q": "The coupon entitles customers ______ a 20% discount.",
        "opts": [
          "to",
          "for",
          "with",
          "of"
        ],
        "ans": "to",
        "exp": "entitle A to B(A에게 B의 자격을 주다)입니다."
      },
      {
        "q": "Our consultants can help you turn your ideas ______ a successful business.",
        "opts": [
          "into",
          "to",
          "for",
          "with"
        ],
        "ans": "into",
        "exp": "turn A into B(A를 B로 바꾸다)입니다."
      }
    ],
    "teacherIntro": "비즈니스 영어에서 'A에게 B를 알려주다/보상하다/막아주다'처럼 사람과 사물을 둘 다 말해야 할 때 쓰는 고정 틀이에요. 특히 토익에서는 이 문장이 수동태(be notified of ~, be reimbursed for ~)로 바뀌어 나올 때 빈칸에 맞는 전치사를 고르는 문제가 단골로 출제돼요. 동사와 전치사를 한 세트로 입에 붙여두세요.",
    "walkthrough": [
      {
        "en": "Applicants will be [notified of] the result.",
        "ko": "지원자들은 결과를 통보받게 될 것이다.",
        "note": "notify A of B(A에게 B를 알리다)가 수동태가 되어도 of는 그대로 남아 be notified of로 이어져요."
      },
      {
        "en": "Filters [prevent] users [from accessing] files.",
        "ko": "필터는 사용자가 파일에 접근하는 것을 막는다.",
        "note": "prevent A from -ing는 'A가 ~하지 못하게 막다'라는 고정 패턴이에요. to부정사가 아니라 from -ing!"
      }
    ]
  },
  {
    "id": "g4",
    "code": "UNIT 11",
    "group": "verb",
    "title": "형용사 + 전치사 / to부정사",
    "tag": "TOEIC Part 5",
    "summary": "형용사는 명사를 직접 목적어로 받을 수 없습니다. 따라서 형용사 뒤에 보충 설명이 이어질 때는 뒤 요소의 품사(명사 vs 동사원형)에 따라 전치사 또는 to부정사를 정확히 연결해야 합니다.",
    "formula": "be + 형용사 + [전치사 + 명사/동명사]   vs   be + 형용사 + [to + 동사원형]",
    "deepTheory": [
      {
        "head": "1. 뒤에 명사가 오느냐, 동사원형이 오느냐가 첫 번째 기준",
        "body": "대표 빈출 형용사 eligible은 뒤에 혜택·직책 등 명사가 오면 \"be eligible for + 명사\", 행위(동사원형)가 오면 \"be eligible to + V\"를 씁니다. 빈칸 뒤 단어의 품사만 확인해도 오답을 절반 이상 제거할 수 있습니다."
      },
      {
        "head": "2. 형용사 후치수식 구조 (명사 + 형용사 + 전치사 + 명사)",
        "body": "토익 Part 6에서는 \"risks inherent in the system\"처럼 형용사가 전치사구와 함께 길어지면 명사 뒤에서 수식합니다(주격관계대명사+be 생략). 이때 형용사 고유의 전치사(inherent in, adjacent to, resilient to)가 그대로 유지됩니다."
      },
      {
        "head": "3. 전치사 to vs to부정사의 to 구별법",
        "body": "adjacent to, resilient to, subsequent to, dedicated to, subject to에서 to는 모두 \"전치사\"입니다. 따라서 뒤에 동사가 올 경우 동사원형이 아니라 반드시 동명사(-ing)나 명사가 와야 합니다."
      }
    ],
    "decisionSteps": [
      "빈칸 앞 형용사(eligible, adjacent, inherent, resilient, indispensable, subsequent)를 확인한다.",
      "빈칸 뒤가 명사(구)인지, 동사원형인지 품사를 판별한다.",
      "명사라면 형용사 고유 전치사(for/to/in)를, 동사원형이라면 to부정사(eligible to V)를 선택한다."
    ],
    "refTable": [
      [
        "be eligible for + N / to + V",
        "~할 자격이 있는",
        "for the discount / to apply"
      ],
      [
        "adjacent to + 장소",
        "~에 인접한, 바로 옆의",
        "Part 1·5 최빈출 (next to 동의어)"
      ],
      [
        "inherent in + N",
        "~에 내재된, 고유한",
        "risks inherent in the plan"
      ],
      [
        "resilient to + N",
        "~에 회복력이 강한",
        "resilient to climate shifts"
      ],
      [
        "indispensable to / for + N",
        "~에 필수 불가결한",
        "부정 접두사 in-이지만 \"필수\" 뜻"
      ],
      [
        "subsequent to + N",
        "~에 이어서, ~후에",
        "전치사구 역할 (명사만 결합)"
      ]
    ],
    "traps": [
      {
        "ok": "Full-time staff are eligible for the bonus.",
        "bad": "Full-time staff are eligible to the bonus. (✕ 명사 앞은 for)",
        "why": "eligible 뒤에 명사(the bonus)가 올 때는 to가 아니라 for를 씁니다. (to는 뒤에 동사원형이 올 때만!)"
      },
      {
        "ok": "The garage is adjacent to the terminal.",
        "bad": "The garage is adjacent with the terminal. (✕ to 필수)",
        "why": "adjacent는 with가 아니라 전치사 to와 고정 결합하는 형용사예요."
      },
      {
        "ok": "There is a risk inherent in the system.",
        "bad": "There is a risk inherent of the system. (✕ in 필수)",
        "why": "inherent(~에 내재된)는 '안에 들어있다'는 느낌으로 전치사 in과 짝을 이룹니다."
      }
    ],
    "linkedWords": [
      "eligible",
      "adjacent",
      "inherent",
      "resilient",
      "indispensable",
      "subsequent"
    ],
    "drills": [
      {
        "q": "Employees with over one year of service are eligible ______ paid leave.",
        "opts": [
          "for",
          "to",
          "in",
          "with"
        ],
        "ans": "for",
        "exp": "빈칸 뒤에 명사구(paid leave)가 왔으므로 be eligible for가 정답입니다."
      },
      {
        "q": "The new cafeteria is located adjacent ______ the main lobby.",
        "opts": [
          "to",
          "with",
          "for",
          "at"
        ],
        "ans": "to",
        "exp": "adjacent(인접한)는 반드시 방향·접촉의 전치사 to와 결합합니다."
      },
      {
        "q": "The new outdoor furniture is highly resistant ______ moisture and heat.",
        "opts": [
          "to",
          "of",
          "from",
          "by"
        ],
        "ans": "to",
        "exp": "be resistant to \"~에 강하다, ~을 견디다\"입니다. 제품 설명에 자주 나옵니다."
      },
      {
        "q": "All staff are responsible ______ securing their personal belongings.",
        "opts": [
          "for",
          "to",
          "of",
          "with"
        ],
        "ans": "for",
        "exp": "be responsible for + 명사/-ing \"~을 책임지다\"입니다."
      },
      {
        "q": "The new software is compatible ______ most operating systems.",
        "opts": [
          "with",
          "to",
          "for",
          "of"
        ],
        "ans": "with",
        "exp": "be compatible with \"~와 호환되다\"입니다."
      },
      {
        "q": "Applicants must be familiar ______ basic accounting principles.",
        "opts": [
          "with",
          "to",
          "for",
          "of"
        ],
        "ans": "with",
        "exp": "사람이 주어로 \"~을 잘 알다\"는 be familiar with입니다. be familiar to는 \"~에게 익숙하다\"입니다."
      },
      {
        "q": "Only full-time staff are eligible ______ apply for the program.",
        "opts": [
          "to",
          "for",
          "of",
          "with"
        ],
        "ans": "to",
        "exp": "빈칸 뒤가 동사원형 apply이므로 be eligible to V입니다. 명사가 오면 for."
      },
      {
        "q": "The final decision is subject ______ approval by the board.",
        "opts": [
          "to",
          "for",
          "of",
          "with"
        ],
        "ans": "to",
        "exp": "be subject to + 명사 \"~을 받아야 한다, ~의 대상이다\"입니다. 여기서 to는 전치사입니다."
      },
      {
        "q": "The museum is famous ______ its collection of modern art.",
        "opts": [
          "for",
          "of",
          "with",
          "to"
        ],
        "ans": "for",
        "exp": "be famous for(~로 유명하다)입니다."
      },
      {
        "q": "Ms. Hwang is capable ______ managing several projects at once.",
        "opts": [
          "of",
          "to",
          "for",
          "with"
        ],
        "ans": "of",
        "exp": "be capable of + 명사/-ing입니다."
      },
      {
        "q": "The hotel is conveniently close ______ the subway station.",
        "opts": [
          "to",
          "with",
          "at",
          "for"
        ],
        "ans": "to",
        "exp": "close to(~에 가까운)입니다."
      },
      {
        "q": "Our team is committed ______ providing excellent service.",
        "opts": [
          "to",
          "for",
          "with",
          "on"
        ],
        "ans": "to",
        "exp": "be committed to + 명사/-ing입니다. 여기서 to는 전치사입니다."
      },
      {
        "q": "The contract is valid ______ one year from the date of signing.",
        "opts": [
          "for",
          "to",
          "of",
          "with"
        ],
        "ans": "for",
        "exp": "valid for + 기간(~ 동안 유효한)입니다."
      },
      {
        "q": "Mr. Shin is aware ______ the risks involved in the investment.",
        "opts": [
          "of",
          "to",
          "for",
          "with"
        ],
        "ans": "of",
        "exp": "be aware of(~을 알고 있다)입니다."
      },
      {
        "q": "Sales are likely ______ next quarter.",
        "opts": [
          "to increase",
          "increasing",
          "for increasing",
          "increase"
        ],
        "ans": "to increase",
        "exp": "be likely to V(~할 것 같다)입니다."
      },
      {
        "q": "The new rules are similar ______ those used at our overseas branches.",
        "opts": [
          "to",
          "with",
          "as",
          "for"
        ],
        "ans": "to",
        "exp": "similar to(~와 비슷한)입니다."
      },
      {
        "q": "Staff members are reluctant ______ work on weekends.",
        "opts": [
          "to",
          "for",
          "of",
          "with"
        ],
        "ans": "to",
        "exp": "be reluctant to V(~하기를 꺼리다)입니다."
      },
      {
        "q": "This product is suitable ______ both indoor and outdoor use.",
        "opts": [
          "for",
          "to",
          "with",
          "of"
        ],
        "ans": "for",
        "exp": "suitable for(~에 적합한)입니다."
      },
      {
        "q": "The director was pleased ______ the results of the survey.",
        "opts": [
          "with",
          "of",
          "to",
          "on"
        ],
        "ans": "with",
        "exp": "be pleased with(~에 만족하다)입니다."
      },
      {
        "q": "Ms. Ito is fully qualified ______ the position of senior analyst.",
        "opts": [
          "for",
          "to",
          "with",
          "of"
        ],
        "ans": "for",
        "exp": "be qualified for + 직책(~에 자격을 갖춘)입니다."
      }
    ],
    "teacherIntro": "형용사도 동사처럼 자기와 찰떡궁합인 전치사를 정해 두고 써요. 'be eligible for(~할 자격이 있다)', 'be adjacent to(~에 인접하다)'처럼요. 이걸 따로따로 외우지 말고 'be + 형용사 + 전치사' 세 단어를 하나의 단어처럼 소리 내어 읽으며 익히면 시험장에서 해석 없이도 1초 만에 손이 갑니다.",
    "walkthrough": [
      {
        "en": "Full-time staff are [eligible for] the bonus.",
        "ko": "정규직 직원은 보너스를 받을 자격이 있다.",
        "note": "뒤에 명사(the bonus)가 오면 eligible for, 동사가 오면 eligible to V로 갈라져요."
      },
      {
        "en": "The garage is [adjacent to] the terminal.",
        "ko": "주차장은 터미널 바로 옆에 있다.",
        "note": "adjacent(~에 인접한)는 방향·접촉을 나타내는 전치사 to와 항상 짝을 이뤄요."
      }
    ]
  },
  {
    "id": "g23",
    "code": "UNIT 12",
    "group": "prep",
    "title": "시간 전치사: by · until · for · during",
    "tag": "TOEIC Part 5 최빈출",
    "summary": "시간 전치사는 뜻이 비슷해 헷갈리지만 기준은 분명합니다. 마감인지 계속인지, 숫자 기간인지 사건 이름인지를 봅니다.",
    "formula": "by + 시점 (그때까지 완료)  /  until + 시점 (그때까지 계속)  /  for + 숫자 기간  /  during + 사건·기간 이름  /  within + 기간 (~ 이내)  /  in 월·연도 · on 요일·날짜 · at 시각",
    "deepTheory": [
      {
        "head": "by와 until",
        "body": "by는 그때까지 한 번 끝내면 되는 마감(submit, finish, return)에, until은 그때까지 계속되는 상태(stay, wait, remain, be open)에 씁니다."
      },
      {
        "head": "for와 during",
        "body": "for 뒤에는 숫자가 들어간 기간(for three hours), during 뒤에는 행사·기간의 이름(during the meeting, during the holidays)이 옵니다."
      },
      {
        "head": "in, on, at, within, since",
        "body": "in + 월·연도·계절, on + 요일·날짜, at + 시각입니다. within은 \"~ 이내에\", since는 현재완료와 짝입니다. until과 since는 접속사로도 쓰여 뒤에 절이 올 수 있습니다."
      }
    ],
    "decisionSteps": [
      "빈칸 뒤가 시점인지 기간인지 본다.",
      "시점이면 동사가 한 번 끝나는 일(by)인지 계속되는 상태(until)인지 본다.",
      "기간이면 숫자(for)인지 이름(during)인지 본다."
    ],
    "refTable": [
      [
        "by + 시점",
        "~까지 (완료)",
        "submit, finish, return"
      ],
      [
        "until + 시점",
        "~까지 (계속)",
        "stay, wait, remain, be open"
      ],
      [
        "for + 숫자 기간",
        "~ 동안",
        "for two weeks"
      ],
      [
        "during + 사건·기간 이름",
        "~ 중에",
        "during the meeting"
      ],
      [
        "within + 기간",
        "~ 이내에",
        "within 24 hours"
      ],
      [
        "in / on / at",
        "월·연도 / 요일·날짜 / 시각",
        "on May 5, at 3 p.m."
      ]
    ],
    "traps": [
      {
        "ok": "Submit the form by Friday.",
        "bad": "Submit the form until Friday.",
        "why": "제출은 한 번에 끝나는 완료 동작이므로 '계속 유지'를 뜻하는 until 대신 마감 시점 by를 써야 해요."
      },
      {
        "ok": "He stayed for two weeks.",
        "bad": "He stayed during two weeks.",
        "why": "two weeks는 숫자 기간이므로 during(특정 행사/기간명)이 아니라 for와 결합합니다."
      },
      {
        "ok": "The meeting is on Monday at 10 a.m.",
        "bad": "The meeting is in Monday at 10 a.m.",
        "why": "특정 요일(Monday) 앞에는 in이 아니라 on을, 정확한 시각(10 a.m.) 앞에는 at을 씁니다."
      }
    ],
    "linkedWords": [],
    "drills": [
      {
        "q": "Please return the signed contract ______ Friday.",
        "opts": [
          "by",
          "until",
          "during",
          "for"
        ],
        "ans": "by",
        "exp": "돌려주는 것은 한 번 끝나는 일이라 마감의 by입니다."
      },
      {
        "q": "The store will remain open ______ 10 p.m. tonight.",
        "opts": [
          "until",
          "by",
          "within",
          "during"
        ],
        "ans": "until",
        "exp": "remain open은 계속되는 상태라 until입니다."
      },
      {
        "q": "Ms. Choi worked in Tokyo ______ three years.",
        "opts": [
          "for",
          "during",
          "while",
          "since"
        ],
        "ans": "for",
        "exp": "숫자 기간 앞에는 for입니다."
      },
      {
        "q": "Phones must be turned off ______ the performance.",
        "opts": [
          "during",
          "for",
          "while",
          "within"
        ],
        "ans": "during",
        "exp": "행사 이름(the performance) 앞에는 during입니다. while은 절이 필요합니다."
      },
      {
        "q": "Refunds will be processed ______ seven business days.",
        "opts": [
          "within",
          "during",
          "until",
          "since"
        ],
        "ans": "within",
        "exp": "\"~ 이내에\"는 within입니다."
      },
      {
        "q": "The conference will be held ______ May 12.",
        "opts": [
          "on",
          "in",
          "at",
          "by"
        ],
        "ans": "on",
        "exp": "날짜 앞에는 on입니다."
      },
      {
        "q": "The shuttle bus leaves ______ 8:30 a.m.",
        "opts": [
          "at",
          "on",
          "in",
          "for"
        ],
        "ans": "at",
        "exp": "시각 앞에는 at입니다."
      },
      {
        "q": "Construction will be completed ______ 2027.",
        "opts": [
          "in",
          "on",
          "at",
          "for"
        ],
        "ans": "in",
        "exp": "연도 앞에는 in입니다."
      },
      {
        "q": "Please wait here ______ your name is called.",
        "opts": [
          "until",
          "by",
          "during",
          "within"
        ],
        "ans": "until",
        "exp": "뒤에 절이 오고 기다림이 계속되므로 접속사 until입니다."
      },
      {
        "q": "He has lived in Busan ______ 2015.",
        "opts": [
          "since",
          "for",
          "from",
          "during"
        ],
        "ans": "since",
        "exp": "현재완료 + since + 과거 시점입니다."
      },
      {
        "q": "The new manager will start work ______ Monday morning.",
        "opts": [
          "on",
          "in",
          "at",
          "by"
        ],
        "ans": "on",
        "exp": "요일(+ morning·afternoon) 앞에는 on을 씁니다."
      },
      {
        "q": "The store will be closed ______ two weeks for renovation.",
        "opts": [
          "for",
          "during",
          "since",
          "by"
        ],
        "ans": "for",
        "exp": "숫자로 된 기간(two weeks) 앞에는 for를 씁니다. during 뒤에는 행사·기간 명사가 옵니다."
      },
      {
        "q": "Mr. Choi has been out of the office ______ last Thursday.",
        "opts": [
          "since",
          "for",
          "from",
          "during"
        ],
        "ans": "since",
        "exp": "현재완료와 함께 시작 시점(last Thursday)을 나타내는 since입니다."
      },
      {
        "q": "Applications must be received ______ 5 p.m. on June 10.",
        "opts": [
          "by",
          "until",
          "within",
          "during"
        ],
        "ans": "by",
        "exp": "마감 시점까지 '완료'되어야 하므로 by입니다. until은 상태가 '계속'될 때 씁니다."
      },
      {
        "q": "The workshop runs ______ 9 a.m. to 4 p.m.",
        "opts": [
          "from",
          "since",
          "between",
          "at"
        ],
        "ans": "from",
        "exp": "from A to B입니다. between은 and와 짝을 이룹니다."
      },
      {
        "q": "The parking lot will remain closed ______ further notice.",
        "opts": [
          "until",
          "by",
          "for",
          "within"
        ],
        "ans": "until",
        "exp": "닫힌 상태가 '계속'되므로 until(추후 공지가 있을 때까지)입니다."
      },
      {
        "q": "Please submit your report ______ three days of the event.",
        "opts": [
          "within",
          "during",
          "for",
          "by"
        ],
        "ans": "within",
        "exp": "within + 기간 (of ~)은 '~ 이내에'입니다."
      },
      {
        "q": "Sales usually rise ______ the holiday season.",
        "opts": [
          "during",
          "while",
          "since",
          "within"
        ],
        "ans": "during",
        "exp": "명사(the holiday season) 앞 '~ 동안'은 전치사 during입니다. while은 접속사라 절이 옵니다."
      },
      {
        "q": "The project was finished two weeks ______ schedule.",
        "opts": [
          "ahead of",
          "prior",
          "before of",
          "earlier"
        ],
        "ans": "ahead of",
        "exp": "ahead of schedule(예정보다 앞서)입니다."
      },
      {
        "q": "The new policy will take effect ______ January 1.",
        "opts": [
          "on",
          "in",
          "at",
          "for"
        ],
        "ans": "on",
        "exp": "특정 날짜 앞에는 on을 씁니다."
      }
    ],
    "teacherIntro": "시간 전치사는 한국어로 옮기면 다 '~까지', '~동안'으로 비슷해 보여서 헷갈리기 쉬워요. 그림으로 구분하면 평생 안 잊어버려요! by는 마감선 '딱 한 번 찍고 끝(제출·완료)', until은 그 시점까지 '쭉 계속 유지(체류·영업)', for 뒤엔 '숫자 길이(two weeks)', during 뒤엔 '특정 기간 이름(the meeting)'이 옵니다.",
    "walkthrough": [
      {
        "en": "Submit the form [by Friday].",
        "ko": "금요일까지 양식을 제출하세요.",
        "note": "제출(Submit)은 한 번 내면 끝나는 동작이라 마감 기한을 뜻하는 by를 써요."
      },
      {
        "en": "He stayed [for two weeks].",
        "ko": "그는 2주 동안 머물렀다.",
        "note": "two weeks처럼 숫자가 들어간 시간의 길이 앞에는 during이 아니라 for를 씁니다."
      }
    ]
  },
  {
    "id": "g30",
    "code": "UNIT 13",
    "group": "prep",
    "title": "장소 · 기타 전치사",
    "tag": "TOEIC Part 5",
    "summary": "장소·방향과 범위를 나타내는 전치사도 Part 5 단골입니다. 둘인지 셋 이상인지, 표면인지 내부인지, 범위 안인지 밖인지로 고릅니다.",
    "formula": "between (둘 사이) · among (셋 이상 무리 속)  /  across (가로질러, 건너편) · through (안을 통과) · along (~을 따라) · throughout (~ 전체에 걸쳐)  /  within · beyond · except · as for",
    "deepTheory": [
      {
        "head": "between과 among",
        "body": "between은 둘(또는 하나하나 구분되는 대상) 사이, among은 셋 이상 무리 속입니다. between A and B 짝도 함께 기억하세요."
      },
      {
        "head": "움직임의 방향",
        "body": "across는 표면을 가로질러(길 건너편), through는 터널·숲처럼 안을 통과, along은 길·강을 따라, throughout은 장소나 기간 전체에 걸쳐 쓰입니다."
      },
      {
        "head": "범위와 예외",
        "body": "within은 범위 안(within budget, within walking distance), beyond는 범위를 넘어(beyond repair), except (for)는 \"~을 제외하고\", besides는 \"~ 외에도\"입니다. as for는 \"~에 관해서는\"입니다."
      }
    ],
    "decisionSteps": [
      "빈칸 뒤 명사가 몇 개인지, 어떤 장소인지 본다.",
      "움직임이면 표면(across) · 내부(through) · 선(along) · 전체(throughout) 중 고른다.",
      "범위 · 예외의 뜻이면 within / beyond / except를 고른다."
    ],
    "refTable": [
      [
        "between A and B / among + 복수",
        "둘 사이 / 셋 이상 사이",
        "among younger employees"
      ],
      [
        "across / through / along",
        "가로질러 / 통과해 / 따라",
        "across the street"
      ],
      [
        "throughout + 장소 · 기간",
        "~ 전체에 걸쳐",
        "throughout the year"
      ],
      [
        "within / beyond",
        "~ 이내 / ~을 넘어",
        "beyond repair"
      ],
      [
        "except (for) / besides",
        "~을 제외하고 / ~ 외에도",
        "뜻이 반대"
      ]
    ],
    "traps": [
      {
        "ok": "The bank is across the street.",
        "bad": "The bank is through the street.",
        "why": "through는 터널이나 숲 내부를 '뚫고 지나감'을 뜻해요. 길 건너편 위치는 across가 맞습니다."
      },
      {
        "ok": "The café is between the bank and the bakery.",
        "bad": "The café is among the bank and the bakery.",
        "why": "은행과 빵집 '둘 사이'이므로 셋 이상에 쓰는 among이 아니라 between을 써야 해요."
      },
      {
        "ok": "The museum is open throughout the year.",
        "bad": "The museum is open among the year.",
        "why": "among은 셋 이상의 대상 사이에 쓰고, '일 년 내내'라는 기간 전체는 throughout을 씁니다."
      }
    ],
    "linkedWords": [],
    "drills": [
      {
        "q": "The café is located ______ the bank and the post office.",
        "opts": [
          "between",
          "among",
          "across",
          "through"
        ],
        "ans": "between",
        "exp": "between A and B \"A와 B 사이\"입니다."
      },
      {
        "q": "The new policy is popular ______ younger employees.",
        "opts": [
          "among",
          "between",
          "across",
          "through"
        ],
        "ans": "among",
        "exp": "셋 이상 무리(younger employees) 속이므로 among입니다."
      },
      {
        "q": "The train passes ______ a long tunnel under the mountain.",
        "opts": [
          "through",
          "across",
          "along",
          "among"
        ],
        "ans": "through",
        "exp": "터널 안을 통과하므로 through입니다."
      },
      {
        "q": "There are many restaurants ______ the river.",
        "opts": [
          "along",
          "through",
          "among",
          "between"
        ],
        "ans": "along",
        "exp": "강을 따라 늘어선 것이므로 along입니다."
      },
      {
        "q": "The festival attracts visitors ______ the year.",
        "opts": [
          "throughout",
          "among",
          "between",
          "beside"
        ],
        "ans": "throughout",
        "exp": "\"일 년 내내\"는 throughout the year입니다."
      },
      {
        "q": "The hotel is ______ walking distance of the convention center.",
        "opts": [
          "within",
          "beyond",
          "among",
          "along"
        ],
        "ans": "within",
        "exp": "\"걸어갈 수 있는 거리 이내\"는 within walking distance입니다."
      },
      {
        "q": "The old printer is damaged ______ repair.",
        "opts": [
          "beyond",
          "within",
          "among",
          "through"
        ],
        "ans": "beyond",
        "exp": "\"수리할 수 없을 만큼\"은 beyond repair입니다."
      },
      {
        "q": "All the rooms ______ the kitchen have been cleaned.",
        "opts": [
          "except",
          "besides",
          "among",
          "along"
        ],
        "ans": "except",
        "exp": "\"부엌을 제외한\" 모든 방이므로 except입니다."
      },
      {
        "q": "The pharmacy is right ______ the street from the hospital.",
        "opts": [
          "across",
          "through",
          "along",
          "among"
        ],
        "ans": "across",
        "exp": "\"길 건너편\"은 across the street입니다."
      },
      {
        "q": "______ the budget, Mr. Han will give an update next week.",
        "opts": [
          "As for",
          "Except",
          "Among",
          "Beyond"
        ],
        "ans": "As for",
        "exp": "\"예산에 관해서는\"이므로 As for입니다."
      },
      {
        "q": "The meeting room is located ______ the third floor.",
        "opts": [
          "on",
          "in",
          "at",
          "by"
        ],
        "ans": "on",
        "exp": "건물의 층 앞에는 on을 씁니다."
      },
      {
        "q": "Please leave the package ______ the front door.",
        "opts": [
          "at",
          "in",
          "on",
          "into"
        ],
        "ans": "at",
        "exp": "문 앞 같은 한 지점에는 at을 씁니다."
      },
      {
        "q": "The company has offices ______ Asia and Europe.",
        "opts": [
          "in",
          "at",
          "on",
          "to"
        ],
        "ans": "in",
        "exp": "나라·대륙 같은 넓은 공간 앞에는 in을 씁니다."
      },
      {
        "q": "Shoppers can find the restrooms ______ the elevators.",
        "opts": [
          "next to",
          "along",
          "among",
          "through"
        ],
        "ans": "next to",
        "exp": "'~ 옆에'는 next to입니다."
      },
      {
        "q": "Delivery is free for orders ______ $50.",
        "opts": [
          "over",
          "above of",
          "beyond of",
          "within"
        ],
        "ans": "over",
        "exp": "금액·수치를 '넘는'은 over입니다. above·beyond 뒤에는 of를 쓰지 않습니다."
      },
      {
        "q": "The bus was heading ______ the city center when it broke down.",
        "opts": [
          "toward",
          "among",
          "between",
          "onto"
        ],
        "ans": "toward",
        "exp": "방향 '~ 쪽으로'는 toward입니다."
      },
      {
        "q": "Employees ______ the age of 25 can join the mentoring program.",
        "opts": [
          "under",
          "below of",
          "beneath of",
          "within"
        ],
        "ans": "under",
        "exp": "나이·금액 '~ 미만'은 under입니다."
      },
      {
        "q": "Prices have risen ______ an average of 5%.",
        "opts": [
          "by",
          "from",
          "with",
          "on"
        ],
        "ans": "by",
        "exp": "증가·감소의 '폭'은 by로 나타냅니다."
      },
      {
        "q": "Please place the boxes ______ the shelf above the sink.",
        "opts": [
          "on",
          "in",
          "at",
          "into"
        ],
        "ans": "on",
        "exp": "선반 '위에' 올려놓으므로 on입니다."
      },
      {
        "q": "The documents were sent ______ express mail.",
        "opts": [
          "by",
          "with",
          "at",
          "in"
        ],
        "ans": "by",
        "exp": "전달 수단은 by + 관사 없는 명사(by mail, by express mail)입니다."
      }
    ],
    "teacherIntro": "장소·공간 전치사도 그림으로 이미지화하면 쉬워요. across는 길이나 강 표면을 '가로질러 건너편에', through는 터널·숲 같은 공간 '속을 통과해서', between은 '둘 사이', among은 '셋 이상 사이', throughout은 공간·시간 '구석구석 내내'를 그려보세요.",
    "walkthrough": [
      {
        "en": "The bank is [across the street].",
        "ko": "은행은 길 건너편에 있다.",
        "note": "도로 표면을 건너 맞은편 위치를 말할 땐 through가 아니라 across를 써요."
      },
      {
        "en": "The museum is open [throughout the year].",
        "ko": "박물관은 일 년 내내 문을 연다.",
        "note": "1월~12월 전체 기간 내내를 뜻할 때는 throughout이 가장 자연스러워요."
      }
    ]
  },
  {
    "id": "g26",
    "code": "UNIT 14",
    "group": "prep",
    "title": "구전치사: according to · prior to",
    "tag": "TOEIC Part 5 빈출 표현",
    "summary": "두세 단어가 한 덩어리로 전치사 역할을 하는 표현입니다. 뒤에 명사(구)가 오고, 뜻으로 고릅니다.",
    "formula": "according to · prior to · in addition to · regarding · on behalf of · instead of · due to · as of · in charge of · in response to + 명사(구)",
    "deepTheory": [
      {
        "head": "덩어리째 외운다",
        "body": "구전치사는 단어를 쪼개 해석하면 틀리기 쉽습니다. prior to = before, regarding = about, as of = ~부(날짜), on behalf of = ~을 대신해·대표해."
      },
      {
        "head": "뒤에는 명사 또는 동명사",
        "body": "in addition to, prior to의 to는 전치사라 뒤에 동사원형이 아니라 명사나 동명사가 옵니다. In addition to offering ~"
      },
      {
        "head": "절이 오면 접속사로",
        "body": "뒤에 주어 + 동사가 있으면 due to 대신 because, in spite of 대신 although를 씁니다."
      }
    ],
    "decisionSteps": [
      "빈칸 뒤가 명사(구)인지 절인지 본다.",
      "명사(구)면 앞뒤 의미에 맞는 구전치사를 고른다.",
      "to로 끝나는 구전치사 뒤 형태(명사 · 동명사)를 확인한다."
    ],
    "refTable": [
      [
        "according to",
        "~에 따르면",
        "according to the report"
      ],
      [
        "prior to",
        "~ 전에",
        "prior to departure"
      ],
      [
        "in addition to",
        "~ 외에도",
        "뒤에 명사 · 동명사"
      ],
      [
        "regarding / concerning",
        "~에 관해",
        "= about"
      ],
      [
        "on behalf of",
        "~을 대신해, 대표해",
        "on behalf of the team"
      ],
      [
        "as of",
        "~부로, ~부터",
        "as of May 1"
      ],
      [
        "in charge of / in response to",
        "~을 담당하는 / ~에 응하여",
        "뒤에 명사"
      ]
    ],
    "traps": [
      {
        "ok": "Prior to the meeting, please read the agenda.",
        "bad": "Prior the meeting, please read the agenda.",
        "why": "prior는 반드시 to와 함께 prior to로 써야 '~전에'라는 전치사가 됩니다."
      },
      {
        "ok": "In addition to offering discounts, we ship for free.",
        "bad": "In addition to offer discounts, we ship for free.",
        "why": "in addition to의 to는 전치사이므로 동사원형 offer가 아니라 동명사 offering이 와야 해요."
      },
      {
        "ok": "Due to the storm, flights were canceled.",
        "bad": "Due to it stormed, flights were canceled.",
        "why": "due to는 전치사라 뒤에 명사(the storm)만 올 수 있어요. 주어+동사(it stormed)가 오면 because를 써야 합니다."
      }
    ],
    "linkedWords": [],
    "drills": [
      {
        "q": "______ the latest report, sales grew by 8% last quarter.",
        "opts": [
          "According to",
          "Prior to",
          "Instead of",
          "On behalf of"
        ],
        "ans": "According to",
        "exp": "\"보고서에 따르면\"이므로 According to입니다."
      },
      {
        "q": "All guests must check in ______ 3 p.m.",
        "opts": [
          "prior to",
          "according to",
          "regarding",
          "in addition to"
        ],
        "ans": "prior to",
        "exp": "\"오후 3시 전에\"이므로 prior to(= before)입니다."
      },
      {
        "q": "______ offering free Wi-Fi, the café also provides charging stations.",
        "opts": [
          "In addition to",
          "Instead of",
          "Due to",
          "According to"
        ],
        "ans": "In addition to",
        "exp": "also가 있으므로 \"~ 외에도\"의 In addition to이고 뒤에 동명사가 옵니다."
      },
      {
        "q": "Ms. Ahn accepted the award ______ the entire team.",
        "opts": [
          "on behalf of",
          "according to",
          "prior to",
          "in spite of"
        ],
        "ans": "on behalf of",
        "exp": "\"팀을 대표해\" 상을 받았으므로 on behalf of입니다."
      },
      {
        "q": "Please contact Mr. Lee with any questions ______ the new schedule.",
        "opts": [
          "regarding",
          "instead of",
          "due to",
          "prior to"
        ],
        "ans": "regarding",
        "exp": "\"새 일정에 관한\" 질문이므로 regarding입니다."
      },
      {
        "q": "______ May 1, all employees must use the new ID cards.",
        "opts": [
          "As of",
          "According to",
          "In charge of",
          "Instead of"
        ],
        "ans": "As of",
        "exp": "날짜와 함께 \"~부로\"는 As of입니다."
      },
      {
        "q": "Mr. Cho is ______ the marketing budget this year.",
        "opts": [
          "in charge of",
          "on behalf of",
          "as of",
          "due to"
        ],
        "ans": "in charge of",
        "exp": "\"예산을 담당하다\"는 be in charge of입니다."
      },
      {
        "q": "The game was postponed ______ the heavy rain.",
        "opts": [
          "due to",
          "because",
          "instead of",
          "regarding"
        ],
        "ans": "due to",
        "exp": "뒤에 명사구가 오고 이유이므로 due to입니다. because는 절이 필요합니다."
      },
      {
        "q": "We decided to take the train ______ driving to the conference.",
        "opts": [
          "instead of",
          "in addition to",
          "prior to",
          "as of"
        ],
        "ans": "instead of",
        "exp": "운전 \"대신\" 기차를 탔으므로 instead of입니다."
      },
      {
        "q": "______ customer feedback, the company extended its opening hours.",
        "opts": [
          "In response to",
          "On behalf of",
          "As of",
          "Instead of"
        ],
        "ans": "In response to",
        "exp": "\"고객 의견에 응하여\"이므로 In response to입니다."
      },
      {
        "q": "______ the CEO, Mr. Ryu chaired the meeting.",
        "opts": [
          "In the absence of",
          "In spite of",
          "In addition to",
          "In case of"
        ],
        "ans": "In the absence of",
        "exp": "'CEO가 없어서 대신' 회의를 주재했으므로 in the absence of(~이 없을 때)입니다."
      },
      {
        "q": "The event was a great success ______ the efforts of our volunteers.",
        "opts": [
          "thanks to",
          "in spite of",
          "regardless of",
          "instead of"
        ],
        "ans": "thanks to",
        "exp": "성공의 원인을 나타내는 thanks to(~ 덕분에)입니다."
      },
      {
        "q": "All employees must wear ID badges ______ their position.",
        "opts": [
          "regardless of",
          "thanks to",
          "because of",
          "on account of"
        ],
        "ans": "regardless of",
        "exp": "'직급과 관계없이'이므로 regardless of입니다."
      },
      {
        "q": "______ fire, please use the stairs, not the elevators.",
        "opts": [
          "In case of",
          "In case",
          "In spite of",
          "In charge of"
        ],
        "ans": "In case of",
        "exp": "명사 앞에는 in case of(~의 경우에), 절 앞에는 in case입니다."
      },
      {
        "q": "Breakfast is included in the room rate, ______ the weekend packages.",
        "opts": [
          "except for",
          "instead of",
          "in addition",
          "as of"
        ],
        "ans": "except for",
        "exp": "주말 패키지는 '제외'되므로 except for입니다. in addition은 to가 있어야 명사를 받습니다."
      },
      {
        "q": "______ the merger, both companies will keep their brand names.",
        "opts": [
          "Following",
          "Despite of",
          "Because",
          "In order to"
        ],
        "ans": "Following",
        "exp": "following은 전치사로 '~ 이후에'입니다. despite 뒤에는 of를 쓰지 않고, because는 절이 와야 합니다."
      },
      {
        "q": "Ms. Han was hired ______ her extensive experience in sales.",
        "opts": [
          "on the basis of",
          "in spite of",
          "on behalf of",
          "in charge of"
        ],
        "ans": "on the basis of",
        "exp": "채용의 근거이므로 on the basis of(~을 근거로)입니다."
      },
      {
        "q": "The flight was canceled ______ the severe weather.",
        "opts": [
          "owing to",
          "because",
          "so that",
          "although"
        ],
        "ans": "owing to",
        "exp": "명사(the severe weather) 앞의 원인 표현은 owing to입니다. because·although는 절이 옵니다."
      },
      {
        "q": "Please read the manual ______ operating the machine.",
        "opts": [
          "prior to",
          "prior",
          "ahead",
          "before of"
        ],
        "ans": "prior to",
        "exp": "prior to + 명사/-ing(~ 전에)입니다. prior만으로는 전치사가 되지 않습니다."
      },
      {
        "q": "We chose this supplier ______ its competitive prices.",
        "opts": [
          "because of",
          "because",
          "in case",
          "unless"
        ],
        "ans": "because of",
        "exp": "명사구(its competitive prices) 앞에는 전치사 because of를 씁니다."
      },
      {
        "q": "It is my honor to ______ this award to Larry for his outstanding leadership.",
        "opts": [
          "present",
          "accept",
          "deliver",
          "obtain"
        ],
        "ans": "present",
        "exp": "present an award to A(A에게 상을 수여하다)가 문맥상 자연스럽습니다. accept는 '받다'입니다."
      },
      {
        "q": "To ______ the leakage problem, call the Maintenance Department right away.",
        "opts": [
          "address",
          "deal",
          "consult",
          "cope"
        ],
        "ans": "address",
        "exp": "address the problem은 전치사 없이 목적어를 바로 취합니다. deal/cope는 with가 필요합니다."
      },
      {
        "q": "Green Earth has been working to ______ awareness of environmental issues.",
        "opts": [
          "promote",
          "be",
          "make",
          "give"
        ],
        "ans": "promote",
        "exp": "promote / raise awareness(인식을 높이다)는 TOEIC Part 5 단골 동사+명사 연어입니다."
      },
      {
        "q": "They ______ a contract to build an apartment complex in downtown Los Angeles.",
        "opts": [
          "won",
          "gave",
          "took",
          "did"
        ],
        "ans": "won",
        "exp": "win / secure / sign a contract(계약을 따내다/체결하다)가 고정 연어입니다."
      },
      {
        "q": "Mr. Park ______ his authority to his secretary while he was away on business.",
        "opts": [
          "delegated",
          "assumed",
          "complied",
          "emerged"
        ],
        "ans": "delegated",
        "exp": "delegate one's authority to A(A에게 권한을 위임하다)가 문맥에 맞습니다."
      },
      {
        "q": "Simon Windsor will officially ______ the role of director next Monday.",
        "opts": [
          "assume",
          "become",
          "extend",
          "pose"
        ],
        "ans": "assume",
        "exp": "assume a role / position(직책을 맡다)는 빈출 토익 연어입니다."
      },
      {
        "q": "Only authorized personnel have ______ to the confidential server room.",
        "opts": [
          "access",
          "accessed",
          "accessible",
          "accessing"
        ],
        "ans": "access",
        "exp": "have / gain access to(접근 권한을 갖다)에서 access는 명사로 쓰입니다."
      },
      {
        "q": "There is clear evidence that this regulation has ______ a risk to small businesses.",
        "opts": [
          "posed",
          "emerged",
          "referred",
          "lifted"
        ],
        "ans": "posed",
        "exp": "pose a risk / threat to(~에 위험을 초래하다)가 토익 필수 연어입니다."
      },
      {
        "q": "The vice president had reservations ______ merging with Sonia Technology.",
        "opts": [
          "about",
          "for",
          "with",
          "into"
        ],
        "ans": "about",
        "exp": "have reservations about(~에 대해 의구심/우려를 갖다)는 전치사 about과 결합합니다."
      },
      {
        "q": "The project is on ______ for a May completion thanks to the extra staff.",
        "opts": [
          "track",
          "agenda",
          "session",
          "schedule"
        ],
        "ans": "track",
        "exp": "be on track for(~을 향해 순조롭게 진행 중이다)가 관용 표현입니다."
      }
    ],
    "teacherIntro": "구전치사는 단어 두세 개가 뭉쳐서 '전치사 한 개'처럼 행동하는 표현이에요. prior to(= before), due to(= because of), regarding(= about)처럼 뜻이 통째로 하나라서 쪼개 해석하면 안 돼요. 특히 to로 끝나는 prior to, in addition to 뒤에는 동사원형이 아니라 꼭 명사나 동명사(-ing)가 온다는 점이 토익 최빈출 포인트예요!",
    "walkthrough": [
      {
        "en": "[Prior to] (the meeting), please read the agenda.",
        "ko": "회의 전에 안건을 읽어 주세요.",
        "note": "prior 단독으로는 전치사가 못 되고 반드시 prior to가 한 덩어리로 움직여요."
      },
      {
        "en": "[In addition to] (offering discounts), we ship for free.",
        "ko": "할인을 제공하는 것 외에도 우리는 무료 배송을 한다.",
        "note": "여기서 to는 to부정사가 아니라 전치사라서 뒤에 동명사 offering이 왔어요."
      }
    ]
  },
  {
    "id": "g6",
    "code": "UNIT 15",
    "group": "verbal",
    "title": "동명사 vs to부정사",
    "tag": "TOEIC 준동사",
    "summary": "타동사 뒤에 또 다른 동작을 목적어로 취할 때 to부정사를 쓸지 동명사(-ing)를 쓸지는 감이 아니라 동사가 가진 \"시간 지향성(미래 의도 vs 진행·회피·지연)\"으로 결정됩니다.",
    "formula": "미래·의도 동사 + to V   vs   지연·회피·고려·중단 동사(MEGAFEPS) + V-ing",
    "deepTheory": [
      {
        "head": "1. 왜 postpone / avoid / finish는 -ing만 취하는가?",
        "body": "to부정사의 to는 원래 \"앞으로 나아가는 방향(미래·목표)\"을 뜻합니다(want, decide, plan, expect, promise). 반면 동명사(-ing)는 \"이미 진행 중이거나 기존에 예정된 행위 자체\"를 명사화합니다. 그래서 미루거나(postpone), 피하거나(avoid), 중단(discontinue/quit)하는 동사들은 모두 -ing만 취합니다."
      },
      {
        "head": "2. 시험장 필수 암기 코드: MEGAFEPS + C/D",
        "body": "Mind(꺼리다), Enjoy(즐기다), Give up(포기하다), Avoid(피하다), Finish(끝내다), Escape(피하다), Postpone/Put off(연기하다), Suggest(제안하다) + Consider(고려하다), Discontinue(중단하다)는 뒤에 무조건 V-ing입니다."
      },
      {
        "head": "3. 동명사의 의미상 주어와 수동형",
        "body": "동명사의 행위 주체가 주절 주어와 다르면 바로 앞에 소유격/목적격을 둡니다(postpone our launching). 행위를 당하는 의미라면 being + p.p.를 씁니다."
      }
    ],
    "decisionSteps": [
      "빈칸 앞 동사가 목적어 자리에 준동사(to V / V-ing)를 요구하는지 확인한다.",
      "동사가 \"지연·회피·고려·중단·제안(MEGAFEPS+CD)\"에 속하면 즉시 V-ing를 고른다.",
      "\"희망·결정·계획·동의·거절(want, decide, plan, agree, refuse, fail)\"에 속하면 to V를 고른다."
    ],
    "refTable": [
      [
        "V-ing 전용 (지연·중단)",
        "postpone, defer, delay, discontinue, quit, finish",
        "postpone launching the product"
      ],
      [
        "V-ing 전용 (고려·제안·회피)",
        "consider, suggest, recommend, avoid, mind",
        "consider opening a branch"
      ],
      [
        "to V 전용 (미래·결정)",
        "decide, plan, expect, promise, refuse, fail, afford",
        "decide to implement a policy"
      ],
      [
        "뜻이 달라지는 동사",
        "remember / forget / regret + to V(미래) vs -ing(과거)",
        "remember to send(보낼 것) vs sending(보낸 것)"
      ]
    ],
    "traps": [
      {
        "ok": "We postponed launching the product until May.",
        "bad": "We postponed to launch the product. (✕ to부정사 불가)",
        "why": "postpone(연기하다)은 to부정사를 목적어로 받지 않고 반드시 동명사(launching)를 써야 하는 동사예요."
      },
      {
        "ok": "Management considered relocating the office.",
        "bad": "Management considered to relocate the office. (✕ -ing 필수)",
        "why": "consider(고려하다) 역시 동명사 전용 동사이므로 to relocate가 아니라 relocating이 맞습니다."
      }
    ],
    "linkedWords": [
      "postpone"
    ],
    "drills": [
      {
        "q": "Due to supply delays, the firm postponed ______ the new smartphone.",
        "opts": [
          "releasing",
          "to release",
          "release",
          "released"
        ],
        "ans": "releasing",
        "exp": "postpone(연기하다)은 기존 예정 행위를 미루는 동사로 목적어 자리에 동명사(-ing)만 취합니다."
      },
      {
        "q": "Management is considering ______ a regional branch in Busan.",
        "opts": [
          "opening",
          "to open",
          "open",
          "opened"
        ],
        "ans": "opening",
        "exp": "consider 역시 동명사(-ing)만을 목적어로 취하는 핵심 토익 동사입니다."
      },
      {
        "q": "The company decided ______ its headquarters to Seoul.",
        "opts": [
          "to move",
          "moving",
          "move",
          "moved"
        ],
        "ans": "to move",
        "exp": "decide는 앞으로 할 일을 정하므로 to부정사를 목적어로 씁니다."
      },
      {
        "q": "Please avoid ______ personal phones during the training.",
        "opts": [
          "using",
          "to use",
          "use",
          "used"
        ],
        "ans": "using",
        "exp": "avoid는 동명사만 목적어로 받습니다."
      },
      {
        "q": "Ms. Park finished ______ the quarterly report late last night.",
        "opts": [
          "writing",
          "to write",
          "write",
          "written"
        ],
        "ans": "writing",
        "exp": "finish는 동명사를 목적어로 받습니다."
      },
      {
        "q": "The tenants refused ______ the higher rent.",
        "opts": [
          "to pay",
          "paying",
          "pay",
          "paid"
        ],
        "ans": "to pay",
        "exp": "refuse는 to부정사를 목적어로 받습니다."
      },
      {
        "q": "We look forward to ______ you at the conference.",
        "opts": [
          "seeing",
          "see",
          "seen",
          "have seen"
        ],
        "ans": "seeing",
        "exp": "look forward to의 to는 전치사라서 뒤에 동명사가 옵니다."
      },
      {
        "q": "I remember ______ the door, but now it is open.",
        "opts": [
          "locking",
          "to lock",
          "lock",
          "locked"
        ],
        "ans": "locking",
        "exp": "remember -ing는 \"(과거에) ~한 것을 기억하다\", remember to V는 \"(앞으로) ~할 것을 기억하다\"입니다."
      },
      {
        "q": "The manager agreed ______ the deadline by one week.",
        "opts": [
          "to extend",
          "extending",
          "extend",
          "extended"
        ],
        "ans": "to extend",
        "exp": "agree는 to V를 목적어로 받습니다."
      },
      {
        "q": "Would you mind ______ the window?",
        "opts": [
          "opening",
          "to open",
          "open",
          "opened"
        ],
        "ans": "opening",
        "exp": "mind는 동명사(-ing)를 목적어로 받습니다."
      },
      {
        "q": "The company hopes ______ its sales by 20% next year.",
        "opts": [
          "to increase",
          "increasing",
          "increase",
          "increased"
        ],
        "ans": "to increase",
        "exp": "hope는 to V를 목적어로 받습니다."
      },
      {
        "q": "Ms. Kim suggested ______ the meeting to Thursday.",
        "opts": [
          "moving",
          "to move",
          "move",
          "moved"
        ],
        "ans": "moving",
        "exp": "suggest는 동명사를 목적어로 받습니다."
      },
      {
        "q": "Please remember ______ the lights before you leave.",
        "opts": [
          "to turn off",
          "turning off",
          "turn off",
          "turned off"
        ],
        "ans": "to turn off",
        "exp": "앞으로 할 일을 '잊지 말고 하라'는 remember to V입니다. remember -ing는 과거에 한 일을 기억하는 것입니다."
      },
      {
        "q": "Several residents objected to ______ a parking fee.",
        "opts": [
          "paying",
          "pay",
          "paid",
          "be paid"
        ],
        "ans": "paying",
        "exp": "object to의 to는 전치사라 동명사가 옵니다."
      },
      {
        "q": "The engineers kept ______ the system until it worked.",
        "opts": [
          "testing",
          "to test",
          "test",
          "tested"
        ],
        "ans": "testing",
        "exp": "keep -ing(계속 ~하다)입니다."
      },
      {
        "q": "The consultant recommended ______ the website before the launch.",
        "opts": [
          "updating",
          "to update",
          "update",
          "updated"
        ],
        "ans": "updating",
        "exp": "recommend는 목적어 없이 바로 쓸 때 동명사를 받습니다."
      },
      {
        "q": "Our goal is ______ customer response times by half.",
        "opts": [
          "to reduce",
          "reduce",
          "reduced",
          "be reducing"
        ],
        "ans": "to reduce",
        "exp": "be동사 뒤 보어 자리에 '줄이는 것'이 오므로 to V입니다."
      },
      {
        "q": "Mr. Lee stopped ______ coffee because it kept him awake at night.",
        "opts": [
          "drinking",
          "to drink",
          "drink",
          "drunk"
        ],
        "ans": "drinking",
        "exp": "'~하는 것을 그만두다'는 stop -ing입니다. stop to V는 '~하려고 멈추다'입니다."
      },
      {
        "q": "The firm failed ______ its sales target this quarter.",
        "opts": [
          "to meet",
          "meeting",
          "meet",
          "met"
        ],
        "ans": "to meet",
        "exp": "fail은 to V를 목적어로 받습니다."
      },
      {
        "q": "Customers appreciate ______ their orders on time.",
        "opts": [
          "receiving",
          "to receive",
          "receive",
          "received"
        ],
        "ans": "receiving",
        "exp": "appreciate는 동명사를 목적어로 받습니다."
      }
    ],
    "teacherIntro": "동사를 명사처럼 쓰고 싶을 때 쓰는 두 가지 방법이 동명사(-ing)와 to부정사(to V)예요. 둘 다 '~하는 것'인데, 앞의 동사 성격에 따라 짝이 갈려요. 보통 '앞으로 할 일(미래 지향: plan, decide, hope, want)'은 to V를 좋아하고, '이미 하던 걸 멈추거나 미루거나 즐기는 것(현재·과거·반복: finish, postpone, enjoy, consider)'은 -ing를 좋아한다고 기억하면 훨씬 잘 외워져요!",
    "walkthrough": [
      {
        "en": "We [postponed launching] the product until May.",
        "ko": "우리는 제품 출시를 5월까지 연기했다.",
        "note": "postpone(미루다)은 진행·예정된 일을 뒤로 미루는 동사로 항상 동명사(-ing)만 목적어로 취해요."
      },
      {
        "en": "Management [considered relocating] the office.",
        "ko": "경영진은 사무실 이전을 검토했다.",
        "note": "consider(~을 고려하다)는 토익이 가장 사랑하는 동명사 전용 동사예요. to relocate는 절대 불가!"
      }
    ]
  },
  {
    "id": "g21",
    "code": "UNIT 16",
    "group": "verbal",
    "title": "to부정사 용법과 사역·지각동사",
    "tag": "TOEIC Part 5",
    "summary": "to부정사는 명사·형용사·부사처럼 쓰입니다. 사역동사(make, have, let)와 지각동사(see, hear) 뒤에는 to 없이 동사원형이 옵니다.",
    "formula": "in order to V (~하기 위해)  /  명사 + to V (~할)  /  too + 형 + to V, 형 + enough + to V  /  make · have · let + O + 동사원형  /  ask · allow · encourage + O + to V",
    "deepTheory": [
      {
        "head": "목적과 명사 수식",
        "body": "\"~하기 위해\"는 to V 또는 in order to V입니다. a chance to win, the ability to adapt처럼 명사 뒤 to V는 명사를 꾸밉니다."
      },
      {
        "head": "enough의 위치와 too ~ to",
        "body": "enough는 형용사·부사 뒤(old enough), 명사 앞(enough time)에 놓입니다. too ~ to V는 \"너무 ~해서 …할 수 없다\"입니다."
      },
      {
        "head": "to를 쓰는 동사와 안 쓰는 동사",
        "body": "ask, want, allow, encourage, require, enable + 목적어 + to V. make, have, let + 목적어 + 동사원형. help는 둘 다 가능합니다. 사역 make가 수동태가 되면 be made to V로 to가 살아납니다."
      }
    ],
    "decisionSteps": [
      "빈칸 앞 동사가 사역·지각동사인지, to V를 받는 동사인지 본다.",
      "\"~하기 위해\"면 to V / in order to V, 명사 뒤면 명사를 꾸미는 to V를 떠올린다.",
      "enough 어순(형용사 + enough)과 too ~ to 구조를 확인한다."
    ],
    "refTable": [
      [
        "make / have / let + O + V",
        "사역 (동사원형)",
        "수동태: be made to V"
      ],
      [
        "see / hear / watch + O + V(-ing)",
        "지각",
        "진행 중이면 -ing"
      ],
      [
        "ask / allow / encourage / enable + O + to V",
        "to부정사 보어",
        "수동: be asked to V"
      ],
      [
        "help + O + (to) V",
        "둘 다 가능",
        "help (to) V"
      ],
      [
        "형용사 + enough + to V",
        "충분히 ~해서 …하다",
        "enough 위치 주의"
      ],
      [
        "in order to V / so as to V",
        "~하기 위해",
        "부정: in order not to V"
      ]
    ],
    "traps": [
      {
        "ok": "The manager made us rewrite the report.",
        "bad": "The manager made us to rewrite the report.",
        "why": "make는 사역동사이므로 목적어(us) 뒤에 to 없이 동사원형 rewrite가 와야 합니다."
      },
      {
        "ok": "She is old enough to drive.",
        "bad": "She is enough old to drive.",
        "why": "enough가 형용사/부사를 꾸밀 때는 반드시 '형용사 + enough + to V' 순서(old enough to)로 써야 해요."
      },
      {
        "ok": "They allowed us to leave early.",
        "bad": "They allowed us leave early.",
        "why": "allow는 사역동사가 아닌 일반 5형식 동사라 목적격 보어 자리에 to부정사(to leave)가 필요합니다."
      }
    ],
    "linkedWords": [],
    "drills": [
      {
        "q": "The manager made everyone ______ the safety video.",
        "opts": [
          "watch",
          "to watch",
          "watching",
          "watched"
        ],
        "ans": "watch",
        "exp": "사역동사 make + 목적어 + 동사원형입니다."
      },
      {
        "q": "Our director encouraged the staff ______ new ideas.",
        "opts": [
          "to share",
          "share",
          "sharing",
          "shared"
        ],
        "ans": "to share",
        "exp": "encourage + 목적어 + to V입니다."
      },
      {
        "q": "She arrived early ______ get a good seat.",
        "opts": [
          "in order to",
          "so that",
          "because",
          "for"
        ],
        "ans": "in order to",
        "exp": "뒤에 동사원형이 오므로 목적의 in order to입니다. so that, because는 절이 필요합니다."
      },
      {
        "q": "The box was too heavy ______ alone.",
        "opts": [
          "to lift",
          "lifting",
          "lift",
          "for lifting"
        ],
        "ans": "to lift",
        "exp": "too ~ to V \"너무 ~해서 …할 수 없다\"입니다."
      },
      {
        "q": "The room is ______ to hold 200 people.",
        "opts": [
          "large enough",
          "enough large",
          "too large",
          "so large"
        ],
        "ans": "large enough",
        "exp": "enough는 형용사 뒤에 옵니다. too large to는 반대 뜻입니다."
      },
      {
        "q": "Please let me ______ if you have any questions.",
        "opts": [
          "know",
          "to know",
          "knowing",
          "known"
        ],
        "ans": "know",
        "exp": "사역동사 let + 목적어 + 동사원형입니다."
      },
      {
        "q": "We need a place ______ the extra equipment.",
        "opts": [
          "to store",
          "storing",
          "store",
          "stored"
        ],
        "ans": "to store",
        "exp": "명사 a place를 꾸미는 to부정사입니다."
      },
      {
        "q": "The new app enables users ______ payments instantly.",
        "opts": [
          "to make",
          "make",
          "making",
          "made"
        ],
        "ans": "to make",
        "exp": "enable + 목적어 + to V입니다."
      },
      {
        "q": "I heard someone ______ my name in the hallway.",
        "opts": [
          "call",
          "to call",
          "called",
          "calls"
        ],
        "ans": "call",
        "exp": "지각동사 hear + 목적어 + 동사원형(또는 -ing)입니다."
      },
      {
        "q": "The workers were made ______ overtime.",
        "opts": [
          "to work",
          "work",
          "working",
          "worked"
        ],
        "ans": "to work",
        "exp": "사역 make가 수동태가 되면 be made to V로 to가 붙습니다."
      },
      {
        "q": "The manager had his assistant ______ the reservations.",
        "opts": [
          "make",
          "to make",
          "making",
          "made"
        ],
        "ans": "make",
        "exp": "사역동사 have + 사람 + 동사원형입니다."
      },
      {
        "q": "Please have the documents ______ by Friday.",
        "opts": [
          "signed",
          "sign",
          "signing",
          "to sign"
        ],
        "ans": "signed",
        "exp": "have + 사물 + p.p.는 '~이 ~되게 하다'입니다. 서류는 '서명되는' 대상입니다."
      },
      {
        "q": "Ms. Song got the technician ______ the printer.",
        "opts": [
          "to fix",
          "fix",
          "fixing",
          "fixed"
        ],
        "ans": "to fix",
        "exp": "get + 사람 + to V(~가 ~하게 하다)입니다."
      },
      {
        "q": "We watched the workers ______ the new sign.",
        "opts": [
          "install",
          "to install",
          "installed",
          "installs"
        ],
        "ans": "install",
        "exp": "지각동사 watch + 목적어 + 동사원형(또는 -ing)입니다."
      },
      {
        "q": "The new policy allows employees ______ from home twice a week.",
        "opts": [
          "to work",
          "work",
          "working",
          "worked"
        ],
        "ans": "to work",
        "exp": "allow + 목적어 + to V입니다."
      },
      {
        "q": "It is important ______ all safety procedures.",
        "opts": [
          "to follow",
          "following",
          "follow",
          "followed"
        ],
        "ans": "to follow",
        "exp": "가주어 it의 진주어 자리로 to V가 옵니다."
      },
      {
        "q": "Ms. Park was the first employee ______ the new award.",
        "opts": [
          "to receive",
          "receiving",
          "received",
          "receives"
        ],
        "ans": "to receive",
        "exp": "the first(마지막·유일한) + 명사 뒤에는 to V가 와서 명사를 꾸밉니다."
      },
      {
        "q": "The new software helps users ______ their expenses.",
        "opts": [
          "track",
          "tracking",
          "tracked",
          "tracks"
        ],
        "ans": "track",
        "exp": "help + 목적어 + (to) 동사원형입니다."
      },
      {
        "q": "The supervisor let the interns ______ early on Friday.",
        "opts": [
          "leave",
          "to leave",
          "leaving",
          "left"
        ],
        "ans": "leave",
        "exp": "사역동사 let + 목적어 + 동사원형입니다."
      },
      {
        "q": "The machine was seen ______ smoke shortly before it stopped.",
        "opts": [
          "to give off",
          "give off",
          "given off",
          "gives off"
        ],
        "ans": "to give off",
        "exp": "지각동사가 수동태가 되면 동사원형이 to V로 바뀝니다(be seen to V)."
      }
    ],
    "teacherIntro": "to부정사는 문장에서 명사·형용사·부사 역할을 다 해내는 만능 도구예요. 특히 '목적어에게 ~하라고 시키다/허락하다'라는 5형식 문장에서 대부분은 to V(allow A to V, ask A to V)를 쓰지만, 강하게 시키는 사역동사(make, have, let)와 보고 듣는 지각동사(see, hear)는 급하고 직접적인 느낌이라 'to를 떼고 동사원형'만 바로 붙인다고 이해하면 헷갈리지 않아요.",
    "walkthrough": [
      {
        "en": "The manager [made] us [rewrite] the report.",
        "ko": "매니저가 우리에게 보고서를 다시 쓰게 했다.",
        "note": "사역동사 make + 목적어(us) + 동사원형(rewrite)! to를 넣으면 틀려요."
      },
      {
        "en": "They [allowed] us [to leave] early.",
        "ko": "그들은 우리가 일찍 퇴근하도록 허락했다.",
        "note": "allow는 일반 5형식 동사라서 목적어 뒤에 반드시 to leave처럼 to를 붙여야 해요."
      }
    ]
  },
  {
    "id": "g8",
    "code": "UNIT 17",
    "group": "verbal",
    "title": "분사: 능동 -ing vs 수동 p.p.",
    "tag": "TOEIC Part 5",
    "summary": "분사는 \"동사를 형용사로 바꾼 것\"입니다. 감으로 해석하지 않고 ① 자동사 여부, ② 수식 대상과의 능동/수동 관계, ③ 타동사 뒤 목적어 유무의 3단계 공식으로 100% 정확하게 판별할 수 있습니다.",
    "formula": "자동사 분사 → 항상 V-ing   |   타동사 분사 → 목적어 있음(V-ing) vs 목적어 없음(p.p.)",
    "deepTheory": [
      {
        "head": "1. 문장에 이미 정동사가 있는지부터 확인 (동사 vs 분사)",
        "body": "토익 Part 5의 단골 함정입니다. 문장에 이미 주절 동사가 있는데 접속사 없이 또 동사를 넣으면 오답이 되며, 명사를 수식하는 분사(-ing/p.p.) 자리를 선택해야 합니다."
      },
      {
        "head": "2. 타동사의 목적어 유무 판별법 (가장 강력한 기계적 공식)",
        "body": "타동사가 분사로 쓰일 때 뒤에 목적어(명사)가 남아 있으면 능동(-ing), 목적어가 없고 바로 전치사구/부사/마침표가 나오면 수동(p.p.)일 확률이 압도적으로 높습니다. (단, 4·5형식 동사는 수동태 뒤에도 명사가 1개 남을 수 있음에 유의)"
      },
      {
        "head": "3. 상태 수동태(Part 1)와 감정분사 원리",
        "body": "Part 1에서 사물이 놓여 있거나 쌓여 있는 정지 상태는 \"be stacked / be displayed\"처럼 수동태로 묘사합니다. 감정동사(satisfy, disappoint, confuse)는 감정을 유발하는 원인(사물)이면 -ing, 감정을 느끼는 대상(사람)이면 p.p.를 씁니다."
      }
    ],
    "decisionSteps": [
      "문장 전체에서 정동사(본동사)가 이미 존재하는지 확인해 분사 자리임을 확정한다.",
      "분사의 원래 동사가 자동사(pertain, exist, remain)라면 고민 없이 현재분사(-ing)를 고른다.",
      "타동사라면 수식받는 명사와의 관계 및 뒤쪽 목적어 유무(목적어 있으면 -ing, 없으면 p.p.)로 확정한다."
    ],
    "refTable": [
      [
        "자동사 후치수식 (-ing 고정)",
        "pertaining to, remaining, existing, resulting from",
        "inquiries pertaining to billing"
      ],
      [
        "타동사 수동 후치수식 (p.p.)",
        "attached, enclosed, submitted, stacked, renovated",
        "the document attached to the email"
      ],
      [
        "감정 유발 (사물 = -ing)",
        "confusing, disappointing, satisfying, surprising",
        "a confusing instruction"
      ],
      [
        "감정 경험 (사람 = p.p.)",
        "confused, disappointed, satisfied, surprised",
        "satisfied customers"
      ]
    ],
    "traps": [
      {
        "ok": "Inquiries pertaining to billing go to finance.",
        "bad": "Inquiries pertained to billing go to finance. (✕ 자동사 pertain은 p.p. 불가)",
        "why": "pertain은 목적어를 갖지 않는 자동사라서 수동 과거분사(pertained)를 만들 수 없어요."
      },
      {
        "ok": "Wooden boxes are stacked against the wall.",
        "bad": "Wooden boxes are stacking against the wall. (✕ 사물 주어는 수동 상태)",
        "why": "나무 상자는 스스로 쌓는 주체가 아니라 쌓여 있는 대상이므로 stacking이 아니라 stacked가 맞습니다."
      }
    ],
    "linkedWords": [
      "pertain",
      "stack",
      "assemble",
      "overlook"
    ],
    "drills": [
      {
        "q": "Please forward all documents ______ to the audit directly to Ms. Kim.",
        "opts": [
          "pertaining",
          "pertained",
          "pertain",
          "pertains"
        ],
        "ans": "pertaining",
        "exp": "명령문 본동사 forward가 이미 있으므로 분사 자리이며, 자동사 pertain은 수동분사가 불가능해 pertaining이 정답입니다."
      },
      {
        "q": "Several plastic crates are neatly ______ near the loading dock.",
        "opts": [
          "stacked",
          "stacking",
          "stack",
          "to stack"
        ],
        "ans": "stacked",
        "exp": "주어(plastic crates)가 쌓여 있는 상태이며 뒤에 목적어가 없으므로 수동태 과거분사 stacked가 정답입니다."
      },
      {
        "q": "The documents ______ by the client must be returned by Friday.",
        "opts": [
          "submitted",
          "submitting",
          "submit",
          "to submitting"
        ],
        "ans": "submitted",
        "exp": "서류는 고객에 의해 제출\"된\" 것이고 뒤에 목적어 없이 by가 오므로 과거분사입니다."
      },
      {
        "q": "Employees ______ in the workshop should register online.",
        "opts": [
          "interested",
          "interesting",
          "interest",
          "are interested"
        ],
        "ans": "interested",
        "exp": "감정은 사람이 느끼면 p.p.(interested), 원인이 되는 사물은 -ing입니다."
      },
      {
        "q": "The results of the survey were very ______ to the marketing team.",
        "opts": [
          "surprising",
          "surprised",
          "surprise",
          "surprisingly"
        ],
        "ans": "surprising",
        "exp": "결과가 놀라움을 \"주는\" 쪽이므로 -ing입니다."
      },
      {
        "q": "Anyone ______ to attend the seminar must sign up by Monday.",
        "opts": [
          "wishing",
          "wished",
          "wishes",
          "wish"
        ],
        "ans": "wishing",
        "exp": "본동사 must sign up이 있으므로 분사 자리이고, 사람이 바라는 능동이라 wishing입니다."
      },
      {
        "q": "______ by the excellent reviews, Ms. Choi booked the hotel immediately.",
        "opts": [
          "Impressed",
          "Impressing",
          "Impress",
          "To impress"
        ],
        "ans": "Impressed",
        "exp": "분사구문의 주어 Ms. Choi가 감명을 \"받은\" 것이므로 과거분사입니다."
      },
      {
        "q": "The man ______ next to the window is our new director.",
        "opts": [
          "sitting",
          "sits",
          "is sitting",
          "sit"
        ],
        "ans": "sitting",
        "exp": "본동사 is가 따로 있으므로 명사를 꾸미는 분사 sitting입니다."
      },
      {
        "q": "The ______ report will be sent to all shareholders.",
        "opts": [
          "revised",
          "revising",
          "revise",
          "revision"
        ],
        "ans": "revised",
        "exp": "보고서는 '수정된' 것이므로 p.p.가 명사를 꾸밉니다."
      },
      {
        "q": "Please read the ______ instructions carefully.",
        "opts": [
          "enclosed",
          "enclosing",
          "enclose",
          "encloses"
        ],
        "ans": "enclosed",
        "exp": "설명서는 '동봉된' 것이므로 p.p.입니다."
      },
      {
        "q": "The new shopping mall has a ______ number of stores.",
        "opts": [
          "growing",
          "grown",
          "grow",
          "grows"
        ],
        "ans": "growing",
        "exp": "수가 '늘어나는' 중이므로 -ing입니다. grow는 '증가하다'라는 자동사라 p.p.로 꾸밀 수 없습니다."
      },
      {
        "q": "We received many ______ comments about the new menu.",
        "opts": [
          "encouraging",
          "encouraged",
          "encourage",
          "encouragement"
        ],
        "ans": "encouraging",
        "exp": "의견이 사람을 '고무시키는' 것이므로 -ing입니다."
      },
      {
        "q": "The ______ customers received a full refund.",
        "opts": [
          "disappointed",
          "disappointing",
          "disappoint",
          "disappointment"
        ],
        "ans": "disappointed",
        "exp": "고객(사람)이 '실망한' 것이므로 p.p.입니다."
      },
      {
        "q": "Items ______ during the sale cannot be returned.",
        "opts": [
          "purchased",
          "purchasing",
          "purchase",
          "to purchase"
        ],
        "ans": "purchased",
        "exp": "상품은 '구매된' 것이므로 p.p.가 뒤에서 꾸밉니다."
      },
      {
        "q": "Passengers ______ to Busan should proceed to Gate 7.",
        "opts": [
          "traveling",
          "traveled",
          "travel",
          "travels"
        ],
        "ans": "traveling",
        "exp": "본동사 should proceed가 있으므로 분사 자리이고, 승객이 '이동하는' 능동이라 -ing입니다."
      },
      {
        "q": "The figures ______ in the report are from last year.",
        "opts": [
          "included",
          "including",
          "include",
          "includes"
        ],
        "ans": "included",
        "exp": "수치는 보고서에 '포함된' 것이므로 p.p.입니다."
      },
      {
        "q": "The movie was so ______ that I watched it twice.",
        "opts": [
          "exciting",
          "excited",
          "excite",
          "excitement"
        ],
        "ans": "exciting",
        "exp": "영화가 흥미를 '일으키는' 것이므로 -ing입니다."
      },
      {
        "q": "There is a ______ demand for skilled engineers.",
        "opts": [
          "rising",
          "risen",
          "rise",
          "rose"
        ],
        "ans": "rising",
        "exp": "수요가 '증가하는' 중이므로 -ing입니다. rise는 자동사입니다."
      },
      {
        "q": "Ms. Lee sent an email ______ the details of the trip.",
        "opts": [
          "outlining",
          "outlined",
          "outline",
          "outlines"
        ],
        "ans": "outlining",
        "exp": "이메일이 세부 내용을 '설명하는' 능동이고 뒤에 목적어가 있으므로 -ing입니다."
      },
      {
        "q": "All ______ employees must attend the orientation.",
        "opts": [
          "newly hired",
          "newly hiring",
          "new hire",
          "newly hire"
        ],
        "ans": "newly hired",
        "exp": "직원은 '새로 고용된' 사람이므로 부사 + p.p.(newly hired)입니다."
      }
    ],
    "teacherIntro": "분사는 '동사가 형용사 옷을 입고 명사를 꾸며주는 말'이에요. -ing(현재분사)와 p.p.(과거분사) 중에 뭘 고를지 고민될 땐, 꾸밈을 받는 명사에게 직접 물어보세요! 그 명사가 동작을 '직접 하면 -ing(능동)', 동작을 '당하면 p.p.(수동)'예요. 예를 들어 상자는 스스로 쌓는 게 아니라 '쌓여진' 거니까 stacked(p.p.)가 맞죠.",
    "walkthrough": [
      {
        "en": "[Inquiries] (pertaining to billing) go to finance.",
        "ko": "청구에 관련된 문의들은 재무팀으로 간다.",
        "note": "pertain은 자동사라 수동 개념이 없어요. 그래서 늘 능동 분사 pertaining to로 명사를 꾸밉니다."
      },
      {
        "en": "[Wooden boxes] are [stacked] against the wall.",
        "ko": "나무 상자들이 벽에 기대어 쌓여 있다.",
        "note": "상자(사물)가 직접 쌓는 게 아니라 사람에 의해 '쌓여진 상태'이므로 수동 분사 stacked가 맞아요."
      }
    ]
  },
  {
    "id": "g24",
    "code": "UNIT 18",
    "group": "verbal",
    "title": "분사구문",
    "tag": "TOEIC Part 5 · 6",
    "summary": "부사절의 접속사와 주어를 줄여 분사로 시작하는 구문입니다. 주절 주어가 그 동작을 하면 -ing, 받으면 p.p.입니다.",
    "formula": "(접속사) + -ing ~, 주어 + 동사  /  (접속사) + p.p. ~, 주어 + 동사  /  Having p.p. ~ (주절보다 먼저 일어난 일)  /  When · Before · After · Once · If + -ing / p.p.",
    "deepTheory": [
      {
        "head": "분사의 주어는 주절 주어",
        "body": "Walking to work, I saw ~에서 걷는 사람은 I입니다. 주절 주어가 동작을 하면 -ing, 받으면 p.p.입니다. 분사 뒤에 목적어가 있으면 -ing일 가능성이 큽니다."
      },
      {
        "head": "접속사를 남기는 분사구문",
        "body": "before, after, when, while, once, if, unless는 분사 앞에 남겨 뜻을 분명히 합니다. 시험은 이 접속사 뒤 빈칸에서 -ing와 p.p.를 고르게 합니다. Once approved, ~ / Before leaving, ~"
      },
      {
        "head": "Having p.p.와 굳은 표현",
        "body": "주절보다 먼저 끝난 일은 Having p.p.로 씁니다. Given ~(~을 고려하면), Considering ~ 같은 굳은 표현도 자주 나옵니다."
      }
    ],
    "decisionSteps": [
      "콤마 앞 구문에 주어와 동사가 없는지 본다 (분사구문 자리).",
      "주절 주어가 그 동작을 하는지(-ing) 받는지(p.p.) 판단한다. 뒤에 목적어가 있으면 -ing.",
      "주절보다 먼저 끝난 일이면 Having p.p.를 고른다."
    ],
    "refTable": [
      [
        "-ing ~, S + V",
        "능동",
        "Reviewing the data, she found ~"
      ],
      [
        "p.p. ~, S + V",
        "수동",
        "Located downtown, the hotel ~"
      ],
      [
        "접속사 + -ing / p.p.",
        "뜻을 분명히",
        "Before leaving, / Once approved,"
      ],
      [
        "Having p.p. ~",
        "먼저 일어난 일",
        "Having finished, he left."
      ],
      [
        "Given ~ / Considering ~",
        "~을 고려하면",
        "굳은 표현"
      ]
    ],
    "traps": [
      {
        "ok": "Located near the station, the hotel is popular.",
        "bad": "Locating near the station, the hotel is popular.",
        "why": "콤마 뒤 주어(the hotel)는 역 근처에 '위치된' 대상이므로 능동 Locating이 아니라 수동 Located가 맞아요."
      },
      {
        "ok": "Before leaving, please lock the door.",
        "bad": "Before leave, please lock the door.",
        "why": "접속사 Before 뒤에 주어 없이 동사만 남길 때는 분사구문 규칙상 -ing(leaving)로 바꿔야 합니다."
      },
      {
        "ok": "Having finished the report, she went home.",
        "bad": "Finished the report, she went home.",
        "why": "뒤에 목적어(the report)가 있고 주어(she)가 직접 끝낸 능동 동작이므로 수동 Finished는 틀립니다."
      }
    ],
    "linkedWords": [],
    "drills": [
      {
        "q": "______ near the airport, the hotel is popular with business travelers.",
        "opts": [
          "Located",
          "Locating",
          "Locate",
          "To locate"
        ],
        "ans": "Located",
        "exp": "호텔은 위치\"해 있는\"(be located) 것이라 p.p.입니다."
      },
      {
        "q": "______ the survey results, the team decided to change the design.",
        "opts": [
          "Reviewing",
          "Reviewed",
          "Review",
          "Reviews"
        ],
        "ans": "Reviewing",
        "exp": "팀이 결과를 검토하는 능동이고 뒤에 목적어가 있어 -ing입니다."
      },
      {
        "q": "Before ______ the building, visitors must return their badges.",
        "opts": [
          "leaving",
          "leave",
          "left",
          "to leave"
        ],
        "ans": "leaving",
        "exp": "접속사(전치사) before 뒤 분사구문, 방문객이 떠나는 능동이라 leaving입니다."
      },
      {
        "q": "Once ______, the new policy will apply to all branches.",
        "opts": [
          "approved",
          "approving",
          "approve",
          "approves"
        ],
        "ans": "approved",
        "exp": "정책은 승인\"되는\" 것이라 p.p.입니다."
      },
      {
        "q": "______ all the paperwork, Ms. Lim submitted her application.",
        "opts": [
          "Having completed",
          "Completed",
          "Having been completed",
          "Complete"
        ],
        "ans": "Having completed",
        "exp": "서류를 먼저 끝낸 뒤 제출했으므로 Having p.p., 목적어가 있어 능동입니다."
      },
      {
        "q": "When ______ abroad, employees should keep all receipts.",
        "opts": [
          "traveling",
          "traveled",
          "travel",
          "travels"
        ],
        "ans": "traveling",
        "exp": "직원이 여행하는 능동이라 -ing입니다."
      },
      {
        "q": "If ______ properly, the machine can last for twenty years.",
        "opts": [
          "maintained",
          "maintaining",
          "maintain",
          "maintains"
        ],
        "ans": "maintained",
        "exp": "기계는 관리\"되는\" 것이라 p.p.입니다."
      },
      {
        "q": "______ in 1990, the company now has offices in ten countries.",
        "opts": [
          "Founded",
          "Founding",
          "Having founded",
          "Found"
        ],
        "ans": "Founded",
        "exp": "회사는 설립\"된\" 것이라 p.p. Founded입니다."
      },
      {
        "q": "The report, ______ last week, contains several errors.",
        "opts": [
          "published",
          "publishing",
          "publishes",
          "to publish"
        ],
        "ans": "published",
        "exp": "보고서는 발행\"된\" 것이고 본동사 contains가 따로 있습니다."
      },
      {
        "q": "______ the heavy traffic, we should leave an hour early.",
        "opts": [
          "Given",
          "Giving",
          "Give",
          "Gives"
        ],
        "ans": "Given",
        "exp": "Given + 명사는 \"~을 고려하면\"이라는 굳은 표현입니다."
      },
      {
        "q": "______ by the high cost, the team chose a cheaper venue.",
        "opts": [
          "Discouraged",
          "Discouraging",
          "Discourage",
          "To discourage"
        ],
        "ans": "Discouraged",
        "exp": "주어 the team이 비용 때문에 '낙담한' 것이므로 p.p.로 시작하는 분사구문입니다."
      },
      {
        "q": "______ his presentation, Mr. Cho answered questions from the audience.",
        "opts": [
          "After finishing",
          "After finished",
          "Finished",
          "After finish"
        ],
        "ans": "After finishing",
        "exp": "after 뒤에 능동의 -ing가 옵니다. 주어가 발표를 '끝낸' 것이고 목적어가 있습니다."
      },
      {
        "q": "______ with the results, the manager approved the budget.",
        "opts": [
          "Satisfied",
          "Satisfying",
          "Satisfy",
          "To satisfy"
        ],
        "ans": "Satisfied",
        "exp": "관리자가 결과에 '만족한' 것이므로 p.p.입니다."
      },
      {
        "q": "______ the instructions, the new employee set up the computer by herself.",
        "opts": [
          "Following",
          "Followed",
          "Follow",
          "To following"
        ],
        "ans": "Following",
        "exp": "주어가 지시를 '따르는' 능동이고 뒤에 목적어가 있으므로 -ing입니다."
      },
      {
        "q": "While ______ in Paris, Ms. Kim visited several suppliers.",
        "opts": [
          "staying",
          "stayed",
          "stay",
          "to stay"
        ],
        "ans": "staying",
        "exp": "while 뒤에서 주어가 '머무는' 능동이므로 -ing입니다(While she was staying)."
      },
      {
        "q": "______ no other questions, the meeting was adjourned.",
        "opts": [
          "There being",
          "There was",
          "Being",
          "Having"
        ],
        "ans": "There being",
        "exp": "분사구문의 의미상 주어가 주절과 다를 때 그대로 남깁니다(There were no questions → There being no questions)."
      },
      {
        "q": "______ the new model, customers can save up to 30% on energy.",
        "opts": [
          "Using",
          "Used",
          "Use",
          "Uses"
        ],
        "ans": "Using",
        "exp": "고객이 새 모델을 '사용하는' 능동이고 목적어가 있으므로 -ing입니다."
      },
      {
        "q": "Unless ______ otherwise, all employees must attend.",
        "opts": [
          "instructed",
          "instructing",
          "instruct",
          "to instruct"
        ],
        "ans": "instructed",
        "exp": "직원이 '지시받는' 것이므로 unless (they are) instructed입니다."
      },
      {
        "q": "______ as the best employee of the year, Ms. Jin received a bonus.",
        "opts": [
          "Selected",
          "Selecting",
          "Select",
          "To select"
        ],
        "ans": "Selected",
        "exp": "Ms. Jin이 '선정된' 것이므로 p.p.입니다."
      },
      {
        "q": "When ______ a complaint, please include your order number.",
        "opts": [
          "submitting",
          "submitted",
          "submit",
          "submits"
        ],
        "ans": "submitting",
        "exp": "불만 사항을 '제출하는' 능동이고 목적어가 있으므로 when + -ing입니다."
      }
    ],
    "teacherIntro": "분사구문은 문장을 짧고 세련되게 줄이는 기술이에요. 'Because the hotel is located near the station, the hotel is popular.'처럼 주어가 두 번 겹치는 문장에서 접속사와 중복 주어를 빼고, 동사를 -ing나 p.p.로 줄인 거죠. 빈칸이 문장 맨 앞에 있고 콤마(,) 뒤에 주어가 나오면, 그 '콤마 뒤 주어'가 동작을 하는지 당하는지만 따지면 끝나요!",
    "walkthrough": [
      {
        "en": "[Located near the station], (the hotel) is popular.",
        "ko": "역 근처에 위치해 있어서, 그 호텔은 인기가 많다.",
        "note": "콤마 뒤 주어인 the hotel은 위치 '되어지는(be located)' 대상이므로 과거분사 Located로 시작해요."
      },
      {
        "en": "[Having finished the report], (she) went home.",
        "ko": "보고서를 다 끝낸 뒤, 그녀는 집에 갔다.",
        "note": "그녀(she)가 보고서를 직접 '끝낸(목적어 the report 있음)' 능동 동작이므로 과거분사 Finished가 아니라 Having finished예요."
      }
    ]
  },
  {
    "id": "g7",
    "code": "UNIT 19",
    "group": "clause",
    "title": "접속사 · 전치사 · 접속부사",
    "tag": "TOEIC Part 5·6",
    "summary": "한국어 뜻이 똑같이 \"그럼에도 불구하고 / ~동안에 / ~때문에\"라도, 영어에서는 뒤에 절(S+V)이 오는지 명사구만 오는지, 그리고 문장 두 개를 연결할 수 있는지에 따라 품사가 엄격히 갈립니다.",
    "formula": "접속사 + [S + V]   |   전치사 + [명사구]   |   문장1; [접속부사], 문장2",
    "deepTheory": [
      {
        "head": "1. 절(Clause)과 구(Phrase)의 경계: 동사의 개수를 세라",
        "body": "문장에 진짜 동사(정동사)가 2개라면 반드시 \"접속사(또는 관계사)\"가 1개 있어야 합니다. 접속사 없이 콤마(,)만으로 두 절을 이으면 콤마 스플라이스(Comma Splice) 오류가 됩니다. 반대로 뒤에 정동사가 없고 명사 덩어리만 있다면 접속사를 쓸 수 없고 \"전치사\"를 써야 합니다."
      },
      {
        "head": "2. 접속부사(nevertheless, however, therefore)는 접속사가 아니다!",
        "body": "가장 많이 속는 함정입니다. nevertheless, however, therefore, moreover, subsequently는 이름만 접속부사일 뿐 문법적 품사는 \"부사\"입니다. 따라서 두 절을 연결하는 힘이 없으며, 반드시 마침표(.)나 세미콜론(;) 뒤에서 문장 간의 논리 흐름만 표시합니다."
      },
      {
        "head": "3. 전치사구 역할 표현 주의 (subsequent to, due to, in spite of)",
        "body": "단어가 두 개 이상이어도 끝이 전치사로 끝나면 품사는 전치사입니다. Subsequent to the merger(○)는 가능하지만 Subsequent to the firm merged(✕)는 불가능합니다."
      }
    ],
    "decisionSteps": [
      "빈칸 뒤를 보고 [주어 + 정동사]가 있는 절인지, [명사구]인지 먼저 판별한다.",
      "명사구만 있다면 전치사(despite, during, because of, subsequent to)를 선택한다.",
      "절(S+V)이 왔을 때, 앞 문장과 콤마(,)로만 이어지면 접속사(although, while), 마침표(.)/세미콜론(;) 뒤이고 콤마로 끊기면 접속부사(nevertheless, however)를 선택한다."
    ],
    "refTable": [
      [
        "양보 (비록 ~지만)",
        "접속사: although, even though",
        "전치사: despite, in spite of / 부사: nevertheless, however"
      ],
      [
        "시간 (~동안 / ~후에)",
        "접속사: while, after",
        "전치사: during, subsequent to / 부사: meanwhile, subsequently"
      ],
      [
        "인과 (~때문에)",
        "접속사: because, since",
        "전치사: because of, due to / 부사: therefore, consequently"
      ],
      [
        "조건 (~라면)",
        "접속사: if, unless, provided that",
        "전치사: in case of, without / 부사: otherwise"
      ]
    ],
    "traps": [
      {
        "ok": "The test faced setbacks; nevertheless, it succeeded.",
        "bad": "The test faced setbacks, nevertheless it succeeded. (✕ 콤마만으로 절 연결 불가)",
        "why": "nevertheless는 접속사가 아니라 부사예요. 콤마(,)만으로 두 문장을 연결하면 문장 접속 오류가 납니다."
      },
      {
        "ok": "Subsequent to the merger, sales rose.",
        "bad": "Subsequent to the firm merged, sales rose. (✕ 명사구만 결합)",
        "why": "subsequent to는 전치사구이므로 뒤에 주어+동사(the firm merged)가 올 수 없고 명사(the merger)가 와야 해요."
      }
    ],
    "linkedWords": [
      "nevertheless",
      "subsequent",
      "paradoxical"
    ],
    "drills": [
      {
        "q": "The budget was cut by 20%; ______, the team met every deadline.",
        "opts": [
          "nevertheless",
          "although",
          "despite",
          "while"
        ],
        "ans": "nevertheless",
        "exp": "앞 절과 세미콜론(;)으로 분리되었고 뒤에 콤마(,)가 있으므로 문장 연결 기능이 없는 접속부사 nevertheless가 정답입니다."
      },
      {
        "q": "______ the merger, the company expanded into European markets.",
        "opts": [
          "Subsequent to",
          "Subsequently",
          "Although",
          "Nevertheless"
        ],
        "ans": "Subsequent to",
        "exp": "빈칸 뒤에 정동사 없이 명사구(the merger)만 왔으므로 전치사구 역할을 하는 Subsequent to가 정답입니다."
      },
      {
        "q": "______ the heavy rain, the outdoor concert went ahead as planned.",
        "opts": [
          "Despite",
          "Although",
          "However",
          "Even though"
        ],
        "ans": "Despite",
        "exp": "빈칸 뒤가 명사구(the heavy rain)이므로 전치사 Despite입니다."
      },
      {
        "q": "______ the road was icy, the bus arrived on time.",
        "opts": [
          "Although",
          "Despite",
          "In spite of",
          "Nevertheless"
        ],
        "ans": "Although",
        "exp": "빈칸 뒤가 주어+동사를 갖춘 절이므로 접속사 Although입니다."
      },
      {
        "q": "Sales rose sharply last quarter. ______, profits remained flat.",
        "opts": [
          "However",
          "Although",
          "Despite",
          "Whereas"
        ],
        "ans": "However",
        "exp": "마침표 뒤 콤마로 두 문장을 잇는 자리는 접속부사입니다."
      },
      {
        "q": "Please keep your receipt ______ you need to exchange the item.",
        "opts": [
          "in case",
          "in case of",
          "because of",
          "due to"
        ],
        "ans": "in case",
        "exp": "뒤에 절이 오므로 접속사 in case입니다. in case of는 명사를 받습니다."
      },
      {
        "q": "The flight was delayed ______ mechanical problems.",
        "opts": [
          "because of",
          "because",
          "since",
          "as"
        ],
        "ans": "because of",
        "exp": "뒤에 명사구만 있으므로 전치사 because of입니다."
      },
      {
        "q": "Ms. Grant will lead the session ______ Mr. Diaz is on leave.",
        "opts": [
          "while",
          "during",
          "meanwhile",
          "for"
        ],
        "ans": "while",
        "exp": "뒤에 절이 오므로 접속사 while입니다. during은 명사, meanwhile은 접속부사입니다."
      },
      {
        "q": "______ the project was over budget, it was completed on time.",
        "opts": [
          "Even though",
          "Despite",
          "In spite of",
          "However"
        ],
        "ans": "Even though",
        "exp": "빈칸 뒤가 절(주어 + 동사)이므로 접속사 even though입니다."
      },
      {
        "q": "The store will close early today ______ a power outage.",
        "opts": [
          "due to",
          "because",
          "since",
          "so"
        ],
        "ans": "due to",
        "exp": "빈칸 뒤가 명사구이므로 전치사 due to입니다."
      },
      {
        "q": "Please arrive early; ______, you may not get a seat.",
        "opts": [
          "otherwise",
          "unless",
          "although",
          "instead of"
        ],
        "ans": "otherwise",
        "exp": "세미콜론 뒤 '그렇지 않으면'은 접속부사 otherwise입니다."
      },
      {
        "q": "______ the training session, please turn off your phones.",
        "opts": [
          "During",
          "While",
          "Meanwhile",
          "When"
        ],
        "ans": "During",
        "exp": "명사구 앞이므로 전치사 during입니다. while·when은 절이 옵니다."
      },
      {
        "q": "The company cut costs; ______, it was able to increase profits.",
        "opts": [
          "as a result",
          "because of",
          "so that",
          "although"
        ],
        "ans": "as a result",
        "exp": "앞 문장의 결과를 잇는 접속부사 as a result입니다."
      },
      {
        "q": "______ she joined the company, Ms. Oh has led three major projects.",
        "opts": [
          "Since",
          "During",
          "From",
          "For"
        ],
        "ans": "Since",
        "exp": "빈칸 뒤가 절이고 현재완료와 함께 쓰이므로 접속사 since입니다."
      },
      {
        "q": "Mr. Park will not attend the meeting ______ he is feeling sick.",
        "opts": [
          "because",
          "because of",
          "due to",
          "owing to"
        ],
        "ans": "because",
        "exp": "빈칸 뒤가 절이므로 접속사 because입니다."
      },
      {
        "q": "The office will be renovated next month. ______, employees will work from home.",
        "opts": [
          "In the meantime",
          "While",
          "During",
          "Although"
        ],
        "ans": "In the meantime",
        "exp": "문장 앞에서 '그동안'을 뜻하는 접속부사 in the meantime입니다."
      },
      {
        "q": "______ his lack of experience, Mr. Ha was hired for the job.",
        "opts": [
          "Despite",
          "Although",
          "Even though",
          "However"
        ],
        "ans": "Despite",
        "exp": "명사구 앞이므로 전치사 despite입니다."
      },
      {
        "q": "We will review your application ______ we receive all the required documents.",
        "opts": [
          "once",
          "during",
          "upon",
          "despite"
        ],
        "ans": "once",
        "exp": "빈칸 뒤가 절이므로 접속사 once(~하자마자, 일단 ~하면)입니다."
      },
      {
        "q": "______ sales were down, the company still paid bonuses.",
        "opts": [
          "While",
          "During",
          "Despite",
          "Owing to"
        ],
        "ans": "While",
        "exp": "빈칸 뒤가 절이고 '~이지만'이라는 양보이므로 접속사 while입니다."
      },
      {
        "q": "Please read the terms carefully ______ signing the contract.",
        "opts": [
          "before",
          "prior",
          "until",
          "by the time"
        ],
        "ans": "before",
        "exp": "before는 전치사로 -ing를 받을 수 있습니다. by the time은 절이 와야 합니다."
      }
    ],
    "teacherIntro": "토익 Part 5에서 학생들이 가장 자주 틀리는 '연결어 3총사'예요. 셋 다 뜻은 비슷한데 문장 속 '권한'이 달라요! ① 전치사(despite, during)는 명사만 데려옴, ② 접속사(although, while)는 주어+동사(절) 두 개를 이어줌, ③ 접속부사(however, nevertheless)는 연결 권한이 아예 없는 부사라서 마침표(.)나 세미콜론(;) 뒤에서만 혼자 쓰여요.",
    "walkthrough": [
      {
        "en": "The test faced setbacks; [nevertheless], it succeeded.",
        "ko": "그 시험은 난관에 부딪혔다; 그럼에도 성공했다.",
        "note": "nevertheless는 접속부사라 문장 두 개를 콤마(,)만으로는 못 잇고 세미콜론(;)이 꼭 필요해요."
      },
      {
        "en": "[Subsequent to] (the merger), sales rose.",
        "ko": "합병 이후에 매출이 올랐다.",
        "note": "subsequent to는 전치사라서 뒤에 명사(the merger)만 와요. 주어+동사가 오면 after 같은 접속사를 써야 해요."
      }
    ]
  },
  {
    "id": "g25",
    "code": "UNIT 20",
    "group": "clause",
    "title": "부사절 접속사: 조건 · 양보 · 목적",
    "tag": "TOEIC Part 5 · 6",
    "summary": "부사절 접속사는 뒤에 주어 + 동사를 갖춘 절을 받습니다. 앞뒤가 어떤 관계(조건 · 양보 · 이유 · 목적)인지로 고릅니다.",
    "formula": "조건: if · unless · as long as · provided (that) · once · in case  /  양보·대조: although · even though · even if · whereas  /  이유: because · since · now that  /  목적·결과: so that · so ~ that · such ~ that",
    "deepTheory": [
      {
        "head": "unless = if ~ not",
        "body": "unless 뒤에는 부정어를 또 쓰지 않습니다. Unless you hurry, you will miss it. 조건 접속사 뒤에서는 미래 대신 현재를 씁니다."
      },
      {
        "head": "양보와 대조",
        "body": "although / even though는 \"~이지만\", even if는 \"설령 ~하더라도\", whereas / while은 \"반면에\"입니다. 앞뒤 내용이 반대되면 양보·대조를 고릅니다."
      },
      {
        "head": "so that과 so ~ that",
        "body": "so that S can V는 \"~하기 위해서\", so + 형용사·부사 + that은 \"너무 ~해서 …하다\"입니다. such + (a) + 형용사 + 명사 + that도 같은 뜻입니다. now that은 \"이제 ~이니까\"입니다."
      }
    ],
    "decisionSteps": [
      "빈칸 뒤에 주어 + 동사가 있는지 본다. 있으면 접속사, 없으면 전치사.",
      "앞뒤 절의 관계(조건 · 양보 · 이유 · 목적)를 판단한다.",
      "unless 뒤 부정어 중복, so와 such 뒤 형태를 확인한다."
    ],
    "refTable": [
      [
        "unless / as long as / provided that",
        "~하지 않으면 / ~하는 한 / ~라면",
        "조건, 뒤에 현재 시제"
      ],
      [
        "although / even though / even if",
        "~이지만 / ~이긴 하지만 / 설령 ~라도",
        "양보"
      ],
      [
        "whereas / while",
        "~하는 반면",
        "대조"
      ],
      [
        "because / since / now that",
        "~ 때문에 / 이제 ~이니까",
        "이유"
      ],
      [
        "so that S can V",
        "~하기 위해",
        "목적"
      ],
      [
        "so + 형용사 + that / such + 명사 + that",
        "너무 ~해서 …하다",
        "결과"
      ]
    ],
    "traps": [
      {
        "ok": "Unless it rains, we will go.",
        "bad": "Unless it doesn't rain, we will go.",
        "why": "unless 안에 이미 부정(not)이 포함되어 있어 doesn't를 또 쓰면 이중 부정이 됩니다."
      },
      {
        "ok": "It was such a good idea that we used it.",
        "bad": "It was so a good idea that we used it.",
        "why": "관사+형용사+명사(a good idea) 앞에는 so가 아니라 such를 써야 해요. (so는 형용사/부사만 단독 수식)"
      },
      {
        "ok": "Speak clearly so that everyone can hear.",
        "bad": "Speak clearly so as everyone can hear.",
        "why": "'~하도록'이라는 목적을 나타내는 접속사는 so as가 아니라 so that + 주어 + 동사입니다."
      }
    ],
    "linkedWords": [],
    "drills": [
      {
        "q": "You cannot enter the lab ______ you have a security pass.",
        "opts": [
          "unless",
          "if",
          "as long as",
          "because"
        ],
        "ans": "unless",
        "exp": "\"출입증이 없으면 들어갈 수 없다\"이므로 unless(= if ~ not)입니다."
      },
      {
        "q": "Employees may work from home ______ they finish their tasks on time.",
        "opts": [
          "as long as",
          "unless",
          "although",
          "so that"
        ],
        "ans": "as long as",
        "exp": "\"제때 끝내는 한\" 재택이 가능하다는 조건이라 as long as입니다."
      },
      {
        "q": "______ the product is expensive, it sells very well.",
        "opts": [
          "Although",
          "Because",
          "Unless",
          "Once"
        ],
        "ans": "Although",
        "exp": "비싼데도 잘 팔린다는 양보 관계입니다."
      },
      {
        "q": "Please speak into the microphone ______ everyone can hear you.",
        "opts": [
          "so that",
          "such that",
          "even if",
          "unless"
        ],
        "ans": "so that",
        "exp": "\"모두가 들을 수 있도록\"이라는 목적이라 so that입니다."
      },
      {
        "q": "______ the renovation is complete, we can move back into the office.",
        "opts": [
          "Now that",
          "Even if",
          "Unless",
          "Whereas"
        ],
        "ans": "Now that",
        "exp": "\"이제 공사가 끝났으니\"라는 이유라 Now that입니다."
      },
      {
        "q": "The presentation was ______ long that some people left early.",
        "opts": [
          "so",
          "such",
          "too",
          "very"
        ],
        "ans": "so",
        "exp": "형용사 long + that 결과 구문은 so ~ that입니다."
      },
      {
        "q": "It was ______ a popular event that tickets sold out in an hour.",
        "opts": [
          "such",
          "so",
          "too",
          "very"
        ],
        "ans": "such",
        "exp": "a + 형용사 + 명사 앞에는 such를 씁니다."
      },
      {
        "q": "Sales rose in Asia, ______ they fell in Europe.",
        "opts": [
          "whereas",
          "because",
          "unless",
          "so that"
        ],
        "ans": "whereas",
        "exp": "아시아와 유럽의 대조이므로 whereas입니다."
      },
      {
        "q": "We will hold the event outdoors ______ it rains.",
        "opts": [
          "unless",
          "if",
          "once",
          "since"
        ],
        "ans": "unless",
        "exp": "\"비가 오지 않으면\" 야외에서 연다는 뜻이라 unless입니다."
      },
      {
        "q": "The discount applies ______ you order before Friday.",
        "opts": [
          "provided that",
          "unless",
          "although",
          "whereas"
        ],
        "ans": "provided that",
        "exp": "\"금요일 전에 주문한다면\"이라는 조건이라 provided that입니다."
      },
      {
        "q": "______ you have any questions, please contact our support team.",
        "opts": [
          "If",
          "Unless",
          "Although",
          "Whereas"
        ],
        "ans": "If",
        "exp": "'질문이 있으면'이라는 조건이므로 if입니다."
      },
      {
        "q": "The event will take place ______ the weather is bad.",
        "opts": [
          "even if",
          "unless",
          "so that",
          "because"
        ],
        "ans": "even if",
        "exp": "'날씨가 나쁘더라도' 열리므로 양보의 even if입니다."
      },
      {
        "q": "______ the contract is signed, we will begin production.",
        "opts": [
          "As soon as",
          "Whereas",
          "Even though",
          "So that"
        ],
        "ans": "As soon as",
        "exp": "'계약하자마자' 생산을 시작하므로 as soon as입니다."
      },
      {
        "q": "Please lock the door ______ you leave the office.",
        "opts": [
          "whenever",
          "whether",
          "wherever",
          "however"
        ],
        "ans": "whenever",
        "exp": "'나갈 때마다'이므로 whenever입니다."
      },
      {
        "q": "The project failed ______ the team worked very hard.",
        "opts": [
          "although",
          "because",
          "so that",
          "unless"
        ],
        "ans": "although",
        "exp": "열심히 했'지만' 실패했으므로 양보의 although입니다."
      },
      {
        "q": "Make a backup copy ______ the original file gets damaged.",
        "opts": [
          "in case",
          "so that",
          "unless",
          "even if"
        ],
        "ans": "in case",
        "exp": "'손상될 경우에 대비해'는 in case입니다."
      },
      {
        "q": "______ the meeting room is being cleaned, we will meet in the cafeteria.",
        "opts": [
          "As",
          "Unless",
          "Even if",
          "So that"
        ],
        "ans": "As",
        "exp": "'청소 중이라서'라는 이유이므로 as입니다."
      },
      {
        "q": "Some employees prefer working early, ______ others prefer working late.",
        "opts": [
          "while",
          "unless",
          "so that",
          "because"
        ],
        "ans": "while",
        "exp": "두 내용을 대조하는 while(반면에)입니다."
      },
      {
        "q": "______ busy she is, Ms. Han always answers her emails promptly.",
        "opts": [
          "However",
          "Whatever",
          "Although",
          "Even"
        ],
        "ans": "However",
        "exp": "however + 형용사 + 주어 + 동사는 '아무리 ~해도'입니다."
      },
      {
        "q": "Please send your RSVP ______ you plan to attend or not.",
        "opts": [
          "whether",
          "if",
          "unless",
          "either"
        ],
        "ans": "whether",
        "exp": "'참석하든 안 하든'은 whether A or not입니다."
      }
    ],
    "teacherIntro": "부사절 접속사는 두 문장 사이에 '조건(만약 ~라면)', '양보(비록 ~일지라도)', '목적(~하기 위해서)' 같은 논리 관계를 붙여주는 연결고리예요. 특히 unless는 그 안에 이미 not(만약 ~하지 않으면)이 들어 있어서 뒤에 부정어를 또 쓰면 뜻이 꼬여버려요. 또 '너무 ~해서 …하다'의 so+형/부+that과 such+명사+that의 차이도 꼭 챙기세요.",
    "walkthrough": [
      {
        "en": "[Unless] it rains, we will go.",
        "ko": "비가 오지 않는다면, 우리는 갈 것이다.",
        "note": "unless 자체가 'if ~ not'이므로 뒤에 doesn't를 또 넣지 않고 긍정문(it rains)을 써요."
      },
      {
        "en": "It was [such a good idea] [that] we used it.",
        "ko": "그것은 너무 좋은 아이디어여서 우리가 채택했다.",
        "note": "뒤에 명사(a good idea)가 살아 있으므로 so가 아니라 명사를 감싸는 such를 써야 해요."
      }
    ]
  },
  {
    "id": "g11",
    "code": "UNIT 21",
    "group": "clause",
    "title": "관계사: 뒤 문장이 완전한가",
    "tag": "TOEIC Part 5",
    "summary": "관계사는 뒤 문장이 완전한지로 고릅니다. 주어나 목적어가 빠져 있으면 관계대명사, 다 갖춰져 있으면 관계부사나 전치사 + 관계대명사입니다.",
    "formula": "선행사 + who · which · that + [주어나 목적어가 빠진 절]  /  선행사 + where · when · why + [완전한 절]  /  what = 선행사 포함 (the thing which)",
    "deepTheory": [
      {
        "head": "불완전 vs 완전",
        "body": "who / which / that 뒤는 주어나 목적어가 비어 있습니다. where / when / why와 \"전치사 + which\" 뒤는 문장이 다 갖춰져 있습니다."
      },
      {
        "head": "whose는 소유",
        "body": "whose 뒤에는 관사 없는 명사가 바로 오고, 그 명사를 포함해 완전한 절이 이어집니다. Applicants whose resumes are incomplete ..."
      },
      {
        "head": "what과 that",
        "body": "what은 앞에 선행사가 없고 뒤 절이 불완전합니다. 관계대명사 that은 콤마 뒤나 전치사 뒤에 쓸 수 없습니다."
      }
    ],
    "decisionSteps": [
      "빈칸 앞에 선행사(명사)가 있는지 본다. 없으면 what.",
      "빈칸 뒤 절이 완전한지 본다. 불완전하면 who / which / that, 완전하면 where / when / whose + 명사.",
      "선행사가 사람인지 사물인지, 콤마·전치사 뒤인지(that 불가) 확인한다."
    ],
    "refTable": [
      [
        "who / whom",
        "사람 (주격 / 목적격)",
        "뒤 절 불완전"
      ],
      [
        "which",
        "사물 · 동물",
        "콤마 · 전치사 뒤 가능"
      ],
      [
        "that",
        "사람 · 사물",
        "콤마 · 전치사 뒤 불가"
      ],
      [
        "whose + 명사",
        "소유",
        "명사 포함 완전한 절"
      ],
      [
        "where / when / why",
        "장소 / 시간 / 이유",
        "뒤 절 완전 (= 전치사 + which)"
      ],
      [
        "what",
        "선행사 포함",
        "명사절, 뒤 절 불완전"
      ]
    ],
    "traps": [
      {
        "ok": "This is the office where I worked last year.",
        "bad": "This is the office which I worked last year.",
        "why": "I worked last year가 완전한 문장이므로 관계대명사 which가 아니라 관계부사 where(또는 in which)가 와야 해요."
      },
      {
        "ok": "What she said was true.",
        "bad": "That she said was true.",
        "why": "she said 뒤에 목적어가 빠져 있는 불완전한 절이므로, 완전한 절을 이끄는 접속사 That이 아니라 What이 맞습니다."
      },
      {
        "ok": "The bag, which was red, was lost.",
        "bad": "The bag, that was red, was lost.",
        "why": "콤마(,) 뒤 계속적 용법에서는 관계대명사 that을 쓸 수 없고 which나 who를 써야 해요."
      }
    ],
    "linkedWords": [],
    "drills": [
      {
        "q": "Applicants ______ resumes are incomplete will not be considered.",
        "opts": [
          "whose",
          "who",
          "which",
          "what"
        ],
        "ans": "whose",
        "exp": "빈칸 뒤 명사 resumes가 바로 오고 \"지원자의 이력서\"라는 소유 관계입니다."
      },
      {
        "q": "The hotel ______ we stayed offered free breakfast.",
        "opts": [
          "where",
          "which",
          "what",
          "who"
        ],
        "ans": "where",
        "exp": "we stayed는 완전한 절이므로 관계부사 where입니다."
      },
      {
        "q": "Ms. Diaz is the consultant ______ helped us redesign the website.",
        "opts": [
          "who",
          "whom",
          "whose",
          "which"
        ],
        "ans": "who",
        "exp": "선행사가 사람이고 뒤에 주어가 빠져 있으므로 주격 who입니다."
      },
      {
        "q": "______ the customers want most is faster delivery.",
        "opts": [
          "What",
          "That",
          "Which",
          "It"
        ],
        "ans": "What",
        "exp": "선행사가 없고 want의 목적어가 빠져 있으므로 what입니다."
      },
      {
        "q": "The printer, ______ was purchased last year, already needs repair.",
        "opts": [
          "which",
          "that",
          "what",
          "where"
        ],
        "ans": "which",
        "exp": "콤마 뒤 계속적 용법에는 that을 쓸 수 없습니다."
      },
      {
        "q": "This is the reason ______ the project was delayed.",
        "opts": [
          "why",
          "which",
          "what",
          "how"
        ],
        "ans": "why",
        "exp": "선행사 the reason, 뒤 절이 완전하므로 관계부사 why입니다."
      },
      {
        "q": "The warehouse in ______ the goods are stored is climate-controlled.",
        "opts": [
          "which",
          "that",
          "where",
          "what"
        ],
        "ans": "which",
        "exp": "전치사 in 뒤에는 which만 올 수 있습니다."
      },
      {
        "q": "The candidate ______ we interviewed yesterday has accepted the offer.",
        "opts": [
          "whom",
          "whose",
          "where",
          "what"
        ],
        "ans": "whom",
        "exp": "interviewed의 목적어가 빠져 있고 선행사가 사람이므로 목적격 whom입니다."
      },
      {
        "q": "I still remember the day ______ we launched our first product.",
        "opts": [
          "when",
          "which",
          "what",
          "who"
        ],
        "ans": "when",
        "exp": "시간 선행사 the day + 완전한 절이므로 when입니다."
      },
      {
        "q": "The supplier ______ products we use the most has raised its prices.",
        "opts": [
          "whose",
          "which",
          "that",
          "who"
        ],
        "ans": "whose",
        "exp": "뒤에 관사 없는 명사 products가 바로 오는 소유 관계입니다."
      },
      {
        "q": "The employee ______ won the award has worked here for 20 years.",
        "opts": [
          "who",
          "which",
          "whose",
          "whom"
        ],
        "ans": "who",
        "exp": "선행사가 사람이고 뒤 절에 주어가 없으므로 주격 who입니다."
      },
      {
        "q": "This is the office ______ I worked for five years.",
        "opts": [
          "where",
          "which",
          "what",
          "who"
        ],
        "ans": "where",
        "exp": "뒤 절(I worked for five years)이 완전하고 선행사가 장소이므로 관계부사 where입니다."
      },
      {
        "q": "The product ______ we launched last month is selling well.",
        "opts": [
          "that",
          "what",
          "where",
          "whose"
        ],
        "ans": "that",
        "exp": "선행사가 있고 뒤 절에 목적어가 없으므로 목적격 관계대명사 that입니다. what은 선행사를 포함합니다."
      },
      {
        "q": "Please return the form, ______ you can find on our website.",
        "opts": [
          "which",
          "that",
          "what",
          "where"
        ],
        "ans": "which",
        "exp": "콤마 뒤 계속적 용법에는 that을 쓸 수 없으므로 which입니다."
      },
      {
        "q": "Ms. Patel, ______ team handles overseas sales, will visit next week.",
        "opts": [
          "whose",
          "who",
          "which",
          "whom"
        ],
        "ans": "whose",
        "exp": "뒤의 명사 team과 '그녀의 팀'이라는 소유 관계이므로 whose입니다."
      },
      {
        "q": "The conference room, ______ seats 50 people, is available on Friday.",
        "opts": [
          "which",
          "where",
          "what",
          "who"
        ],
        "ans": "which",
        "exp": "뒤 절에 주어가 없으므로 관계대명사 which입니다. where는 완전한 절 앞에 씁니다."
      },
      {
        "q": "We will hire ______ is best qualified for the job.",
        "opts": [
          "whoever",
          "whomever",
          "whichever",
          "who"
        ],
        "ans": "whoever",
        "exp": "hire의 목적어가 되는 명사절이면서 그 안에서 주어 역할이므로 whoever(~하는 누구든)입니다."
      },
      {
        "q": "The city ______ the company was founded is now its largest market.",
        "opts": [
          "in which",
          "which",
          "that",
          "what"
        ],
        "ans": "in which",
        "exp": "뒤 절이 완전하므로 전치사 + 관계대명사(in which = where)입니다."
      },
      {
        "q": "All of the candidates, most of ______ have master's degrees, were impressive.",
        "opts": [
          "whom",
          "who",
          "them",
          "which"
        ],
        "ans": "whom",
        "exp": "전치사 of 뒤 사람을 받는 관계대명사는 목적격 whom입니다. them을 쓰면 접속사가 없어 문장이 틀립니다."
      },
      {
        "q": "This is exactly ______ we need for the new office.",
        "opts": [
          "what",
          "that",
          "which",
          "where"
        ],
        "ans": "what",
        "exp": "선행사가 없고 need의 목적어가 빠져 있으므로 what(~하는 것)입니다."
      }
    ],
    "teacherIntro": "관계사는 앞의 명사(선행사)를 뒤에서 길게 설명해 주는 접착제예요. which를 쓸지 where를 쓸지 헷갈릴 땐 딱 하나만 보세요: '빈칸 뒷문장이 완전한가, 빠져 있는 자리가 있는가?' 주어·목적어 중 하나가 비어 있으면 그 빈자리를 채우는 관계대명사(who/which), 뒷문장이 완벽하면 장소·시간만 덧붙이는 관계부사(where/when)가 정답이에요!",
    "walkthrough": [
      {
        "en": "This is the office [where] (I worked last year).",
        "ko": "여기가 내가 작년에 일했던 사무실이다.",
        "note": "I worked last year는 빠진 성분 없이 완전한 문장이에요. 그래서 which가 아니라 관계부사 where가 와요."
      },
      {
        "en": "[What she said] was true.",
        "ko": "그녀가 말한 것은 사실이었다.",
        "note": "선행사가 없고 뒷문장(she said ___)에 목적어가 비어 있죠? 이럴 땐 선행사를 품은 what이 정답이에요."
      }
    ]
  },
  {
    "id": "g20",
    "code": "UNIT 22",
    "group": "clause",
    "title": "명사절: that · whether · what",
    "tag": "TOEIC Part 5",
    "summary": "문장 안에서 주어·목적어·보어 역할을 하는 절이 명사절입니다. 확실한 내용이면 that, \"~인지\"면 whether, 빠진 성분이 있으면 what을 씁니다.",
    "formula": "that + 완전한 절 (확실한 내용)  /  whether(if) + 완전한 절 (~인지)  /  what + 불완전한 절  /  의문사 + 주어 + 동사 (간접의문문 어순)",
    "deepTheory": [
      {
        "head": "that과 what은 뒤 절로 가른다",
        "body": "that 뒤는 완전한 절, what 뒤는 주어나 목적어가 빠진 절입니다. I know that he left. / I know what he wants."
      },
      {
        "head": "whether와 if",
        "body": "둘 다 \"~인지\"지만 if는 주어 자리, 전치사 뒤, to부정사 앞, or not 바로 앞에 쓸 수 없습니다. 이런 자리에는 whether만 씁니다."
      },
      {
        "head": "간접의문문은 평서문 어순",
        "body": "문장 속 의문사절은 의문사 + 주어 + 동사 순서입니다. Do you know where he lives? (where does he live ✕)"
      }
    ],
    "decisionSteps": [
      "빈칸 뒤 절이 완전한지 본다. 불완전하면 what.",
      "완전하다면 확실한 내용은 that, \"~인지\"는 whether / if.",
      "주어 자리·전치사 뒤면 whether만 가능, 의문사절은 주어 + 동사 어순인지 확인한다."
    ],
    "refTable": [
      [
        "that + 완전한 절",
        "~라는 것",
        "확실한 내용"
      ],
      [
        "whether / if + 완전한 절",
        "~인지 (아닌지)",
        "if는 주어·전치사 뒤 불가"
      ],
      [
        "what + 불완전한 절",
        "~하는 것",
        "선행사 포함"
      ],
      [
        "의문사 + S + V",
        "간접의문문",
        "Do you know where he lives?"
      ],
      [
        "the fact / news / idea that",
        "동격 that",
        "뒤 절 완전"
      ]
    ],
    "traps": [
      {
        "ok": "Do you know where she lives?",
        "bad": "Do you know where does she live?",
        "why": "다른 문장 안에 들어간 간접의문문은 '의문사 + 주어 + 동사(where she lives)' 어순을 써야 해요."
      },
      {
        "ok": "Whether he comes is unclear.",
        "bad": "If he comes is unclear.",
        "why": "if는 '~인지 아닌지' 뜻으로 문장 맨 앞 주어 자리에 올 수 없고, whether만 주어 자리에 쓸 수 있습니다."
      },
      {
        "ok": "I believe that he is honest.",
        "bad": "I believe what he is honest.",
        "why": "he is honest는 빠진 성분이 없는 완전한 문장이므로 what이 아니라 접속사 that으로 이어야 해요."
      }
    ],
    "linkedWords": [],
    "drills": [
      {
        "q": "The manager announced ______ the office will close early on Friday.",
        "opts": [
          "that",
          "what",
          "whether",
          "which"
        ],
        "ans": "that",
        "exp": "뒤 절이 완전하고 확정된 내용이라 that입니다."
      },
      {
        "q": "______ the project will be approved is still unclear.",
        "opts": [
          "Whether",
          "If",
          "What",
          "Which"
        ],
        "ans": "Whether",
        "exp": "\"~인지\"이고 주어 자리라 if는 안 되고 Whether를 씁니다."
      },
      {
        "q": "Please tell me ______ you need for the presentation.",
        "opts": [
          "what",
          "that",
          "whether",
          "if"
        ],
        "ans": "what",
        "exp": "need의 목적어가 빠진 절이라 what입니다."
      },
      {
        "q": "Could you tell me where ______?",
        "opts": [
          "the station is",
          "is the station",
          "the station",
          "does the station be"
        ],
        "ans": "the station is",
        "exp": "간접의문문은 의문사 + 주어 + 동사 순서입니다."
      },
      {
        "q": "We are not sure ______ or not the shipment has arrived.",
        "opts": [
          "whether",
          "if",
          "that",
          "what"
        ],
        "ans": "whether",
        "exp": "or not이 바로 뒤에 붙으면 whether만 씁니다."
      },
      {
        "q": "The fact ______ sales doubled surprised everyone.",
        "opts": [
          "that",
          "what",
          "which",
          "whether"
        ],
        "ans": "that",
        "exp": "the fact와 같은 내용을 말하는 동격 that입니다. 뒤 절이 완전합니다."
      },
      {
        "q": "I wonder ______ the meeting will start on time.",
        "opts": [
          "whether",
          "what",
          "that",
          "which"
        ],
        "ans": "whether",
        "exp": "wonder는 \"~인지 궁금하다\"라 whether를 씁니다."
      },
      {
        "q": "There is a question about ______ we should hire more staff.",
        "opts": [
          "whether",
          "if",
          "that",
          "what"
        ],
        "ans": "whether",
        "exp": "전치사 about 뒤에는 if를 쓸 수 없어 whether입니다."
      },
      {
        "q": "______ surprised me most was the low price.",
        "opts": [
          "What",
          "That",
          "Whether",
          "Which"
        ],
        "ans": "What",
        "exp": "주어가 빠진 절이고 선행사가 없으므로 What입니다."
      },
      {
        "q": "Do you know when ______?",
        "opts": [
          "the store opens",
          "does the store open",
          "opens the store",
          "the store does open"
        ],
        "ans": "the store opens",
        "exp": "간접의문문은 의문사 + 주어 + 동사 순서입니다."
      },
      {
        "q": "It is clear ______ we need to hire more staff.",
        "opts": [
          "that",
          "what",
          "whether",
          "which"
        ],
        "ans": "that",
        "exp": "가주어 it의 진주어로 완전한 절을 이끄는 that입니다."
      },
      {
        "q": "The survey asked customers ______ they were satisfied with the service.",
        "opts": [
          "whether",
          "that",
          "what",
          "which"
        ],
        "ans": "whether",
        "exp": "'만족하는지 아닌지'를 물었으므로 whether입니다."
      },
      {
        "q": "Nobody knows ______ the new manager will be.",
        "opts": [
          "who",
          "whom",
          "whose",
          "which"
        ],
        "ans": "who",
        "exp": "be동사의 보어가 빠진 의문사절이고 사람이므로 who입니다."
      },
      {
        "q": "We need to decide ______ to hold the next workshop.",
        "opts": [
          "where",
          "that",
          "what",
          "if"
        ],
        "ans": "where",
        "exp": "의문사 + to V로 '어디에서 열지'입니다. if는 to V와 쓰지 않습니다."
      },
      {
        "q": "Please let us know ______ time works best for you.",
        "opts": [
          "what",
          "that",
          "whether",
          "where"
        ],
        "ans": "what",
        "exp": "명사 time 앞에서 '어떤'을 뜻하는 의문형용사 what입니다."
      },
      {
        "q": "The problem is ______ we don't have enough space.",
        "opts": [
          "that",
          "what",
          "which",
          "whether"
        ],
        "ans": "that",
        "exp": "be동사 뒤 보어로 완전한 절을 이끄는 that입니다."
      },
      {
        "q": "I can't remember ______ I put the keys.",
        "opts": [
          "where",
          "that",
          "what",
          "whether"
        ],
        "ans": "where",
        "exp": "뒤 절이 완전하고 '어디에'를 묻는 의문사절이므로 where입니다."
      },
      {
        "q": "The manager will decide ______ gets the promotion.",
        "opts": [
          "who",
          "whom",
          "whose",
          "which"
        ],
        "ans": "who",
        "exp": "명사절 안에서 주어 역할을 하므로 who입니다."
      },
      {
        "q": "Ms. Yoon asked me ______ I had finished the report.",
        "opts": [
          "if",
          "that",
          "what",
          "which"
        ],
        "ans": "if",
        "exp": "ask + 사람 + if(~인지)입니다."
      },
      {
        "q": "Do you know how long ______?",
        "opts": [
          "the meeting will last",
          "will the meeting last",
          "the meeting last",
          "lasts the meeting"
        ],
        "ans": "the meeting will last",
        "exp": "간접의문문은 의문사 + 주어 + 동사 어순입니다."
      }
    ],
    "teacherIntro": "명사절은 '주어+동사' 문장 하나를 통째로 묶어 명사(주어·목적어·보어) 자리에 쏙 넣는 거예요. 이때 가장 중요한 규칙 3가지: ① 문장 속에 들어간 의문문은 질문 어순(does she live)이 아니라 평서문 어순(she lives)으로 얌전하게 쓰기! ② '~인지 아닌지'가 주어 자리에 올 땐 if 말고 whether만 쓰기! ③ that 뒤는 완전한 문장, what 뒤는 불완전한 문장!",
    "walkthrough": [
      {
        "en": "Do you know [where she lives]?",
        "ko": "그녀가 어디 사는지 아세요?",
        "note": "know의 목적어 자리에 들어간 간접의문문이므로 '의문사 + 주어 + 동사' 어순을 지켜야 해요."
      },
      {
        "en": "[Whether he comes] is unclear.",
        "ko": "그가 올지 안 올지는 불확실하다.",
        "note": "문장 맨 앞 주어 자리에서 '~인지 아닌지'를 말할 때는 if를 못 쓰고 whether만 가능해요."
      }
    ]
  },
  {
    "id": "g16",
    "code": "UNIT 23",
    "group": "clause",
    "title": "병렬 구조와 상관접속사",
    "tag": "TOEIC Part 5",
    "summary": "and, or, but과 상관접속사는 앞뒤에 같은 모양을 요구합니다. 짝이 되는 쪽의 형태를 보고 빈칸을 맞춥니다.",
    "formula": "A and / or / but B (A·B 같은 품사·형태)  /  both A and B · either A or B · neither A nor B · not only A but (also) B",
    "deepTheory": [
      {
        "head": "모양을 맞춘다",
        "body": "명사 and 명사, to V and (to) V, -ing and -ing, 형용사 and 형용사. 동사끼리 이어지면 시제와 수도 같아야 합니다."
      },
      {
        "head": "상관접속사 짝",
        "body": "both – and, either – or, neither – nor, not only – but also, between – and. 짝이 틀리면 바로 오답입니다."
      },
      {
        "head": "수 일치는 가까운 쪽",
        "body": "either A or B, neither A nor B, not only A but also B가 주어면 동사는 B에 맞춥니다. both A and B는 복수입니다."
      }
    ],
    "decisionSteps": [
      "빈칸 근처의 and / or / but / nor 또는 상관접속사 짝을 찾는다.",
      "반대편에 있는 말의 품사와 형태를 확인한다.",
      "같은 형태를 고르고, 주어 자리라면 B 기준 수 일치까지 확인한다."
    ],
    "refTable": [
      [
        "both A and B",
        "A와 B 둘 다",
        "복수 동사"
      ],
      [
        "either A or B",
        "A나 B 중 하나",
        "동사는 B에 일치"
      ],
      [
        "neither A nor B",
        "A도 B도 아닌",
        "동사는 B에 일치"
      ],
      [
        "not only A but also B",
        "A뿐 아니라 B도",
        "= B as well as A"
      ],
      [
        "A as well as B",
        "B뿐 아니라 A도",
        "동사는 A에 일치"
      ]
    ],
    "traps": [
      {
        "ok": "She likes reading, writing, and drawing.",
        "bad": "She likes reading, writing, and to draw.",
        "why": "앞의 reading, writing과 모양을 맞춰야 하므로 to draw가 아니라 동명사 drawing이 와야 해요."
      },
      {
        "ok": "Either Tom or his staff are coming.",
        "bad": "Either Tom nor his staff are coming.",
        "why": "Either의 정해진 짝은 nor가 아니라 or입니다. (nor는 Neither와 짝꿍!)"
      },
      {
        "ok": "The task is simple and quick.",
        "bad": "The task is simple and quickly.",
        "why": "be동사(is) 뒤 보어 자리에서 simple(형용사)과 나란히 연결되므로 부사 quickly가 아니라 형용사 quick이 맞아요."
      }
    ],
    "linkedWords": [],
    "drills": [
      {
        "q": "The new design is both modern and ______.",
        "opts": [
          "practical",
          "practically",
          "practice",
          "practicality"
        ],
        "ans": "practical",
        "exp": "modern(형용사)과 병렬이므로 형용사입니다."
      },
      {
        "q": "Applicants may submit forms either online ______ by mail.",
        "opts": [
          "or",
          "and",
          "nor",
          "but"
        ],
        "ans": "or",
        "exp": "either는 or와 짝입니다."
      },
      {
        "q": "Neither the manager ______ the staff knew about the change.",
        "opts": [
          "nor",
          "or",
          "and",
          "but"
        ],
        "ans": "nor",
        "exp": "neither는 nor와 짝입니다."
      },
      {
        "q": "The training covers writing reports, giving presentations, and ______ meetings.",
        "opts": [
          "leading",
          "lead",
          "to lead",
          "led"
        ],
        "ans": "leading",
        "exp": "앞의 writing, giving과 같은 -ing 형태로 맞춥니다."
      },
      {
        "q": "Not only the price but also the quality ______ improved.",
        "opts": [
          "has",
          "have",
          "are",
          "were"
        ],
        "ans": "has",
        "exp": "not only A but also B는 B(the quality, 단수)에 수를 맞춥니다."
      },
      {
        "q": "Ms. Ryu reviewed the budget carefully and ______ several errors.",
        "opts": [
          "found",
          "finds",
          "finding",
          "to find"
        ],
        "ans": "found",
        "exp": "앞 동사 reviewed(과거)와 병렬이라 found입니다."
      },
      {
        "q": "Our goal is to reduce costs and ______ customer satisfaction.",
        "opts": [
          "increase",
          "increasing",
          "increased",
          "increases"
        ],
        "ans": "increase",
        "exp": "to reduce and (to) increase로 to부정사가 병렬됩니다."
      },
      {
        "q": "The workshop was informative as well as ______.",
        "opts": [
          "enjoyable",
          "enjoy",
          "enjoyably",
          "enjoyment"
        ],
        "ans": "enjoyable",
        "exp": "informative(형용사)와 병렬이라 형용사입니다."
      },
      {
        "q": "Either the director or her assistants ______ going to attend.",
        "opts": [
          "are",
          "is",
          "was",
          "has"
        ],
        "ans": "are",
        "exp": "either A or B는 B(her assistants, 복수)에 맞춥니다."
      },
      {
        "q": "He spoke clearly and ______ during the interview.",
        "opts": [
          "confidently",
          "confident",
          "confidence",
          "confide"
        ],
        "ans": "confidently",
        "exp": "clearly(부사)와 병렬이라 부사입니다."
      },
      {
        "q": "The new policy is designed to save time and ______ costs.",
        "opts": [
          "reduce",
          "reducing",
          "reduced",
          "reduction"
        ],
        "ans": "reduce",
        "exp": "and로 to save와 (to) reduce가 나란히 이어집니다."
      },
      {
        "q": "Both the price ______ the quality of the product are important.",
        "opts": [
          "and",
          "or",
          "nor",
          "but"
        ],
        "ans": "and",
        "exp": "both A and B입니다."
      },
      {
        "q": "The job requires creativity, patience, and ______.",
        "opts": [
          "flexibility",
          "flexible",
          "flexibly",
          "flex"
        ],
        "ans": "flexibility",
        "exp": "명사 creativity, patience와 나란히 오므로 명사입니다."
      },
      {
        "q": "Ms. Kang not only manages the team ______ trains new staff.",
        "opts": [
          "but also",
          "and also",
          "as well",
          "but or"
        ],
        "ans": "but also",
        "exp": "not only A but also B입니다."
      },
      {
        "q": "You can pay by credit card ______ in cash.",
        "opts": [
          "or",
          "nor",
          "and",
          "but also"
        ],
        "ans": "or",
        "exp": "두 결제 방법 중 하나를 고르므로 or입니다."
      },
      {
        "q": "The hotel's rooms are clean, quiet, and ______ priced.",
        "opts": [
          "reasonably",
          "reasonable",
          "reason",
          "reasoning"
        ],
        "ans": "reasonably",
        "exp": "p.p. priced를 꾸미는 부사입니다(reasonably priced: 가격이 적당한)."
      },
      {
        "q": "The speaker was neither prepared ______ confident.",
        "opts": [
          "nor",
          "or",
          "and",
          "but"
        ],
        "ans": "nor",
        "exp": "neither A nor B입니다."
      },
      {
        "q": "We are looking for someone who is organized and ______ well under pressure.",
        "opts": [
          "works",
          "working",
          "work",
          "to work"
        ],
        "ans": "works",
        "exp": "and로 관계절의 동사 is와 works가 나란히 이어지며, 선행사 someone이 단수입니다."
      },
      {
        "q": "Whether you choose the standard plan ______ the premium plan, installation is free.",
        "opts": [
          "or",
          "and",
          "nor",
          "but"
        ],
        "ans": "or",
        "exp": "whether A or B(A이든 B이든)입니다."
      },
      {
        "q": "The training was both useful ______ enjoyable.",
        "opts": [
          "and",
          "or",
          "but also",
          "as well"
        ],
        "ans": "and",
        "exp": "both A and B입니다."
      }
    ],
    "teacherIntro": "병렬 구조는 시소 양쪽의 무게를 맞추는 것과 같아요. and, or, but 같은 접속사 앞뒤에는 반드시 '같은 모양(명사-명사, 형용사-형용사, -ing--ing)'이 올라가야 균형이 맞아요. 그리고 상관접속사(both A and B, either A or B, neither A nor B, not only A but also B)는 정해진 짝꿍을 절대 바꾸면 안 돼요!",
    "walkthrough": [
      {
        "en": "She likes [reading], [writing], and [drawing].",
        "ko": "그녀는 독서, 글쓰기, 그리고 그림 그리기를 좋아한다.",
        "note": "앞에 reading, writing이 -ing로 나란히 왔으니 마지막도 to draw가 아니라 drawing으로 모양을 맞춰요."
      },
      {
        "en": "[Either] Tom [or] his staff are coming.",
        "ko": "톰이나 그의 직원들이 올 것이다.",
        "note": "Either의 짝은 언제나 or예요(nor는 Neither의 짝). 동사 수는 or 뒤(his staff)에 맞춥니다."
      }
    ]
  },
  {
    "id": "g12",
    "code": "UNIT 24",
    "group": "special",
    "title": "가정법: 시제를 한 칸 뒤로",
    "tag": "TOEIC Part 5",
    "summary": "가정법은 실제와 반대를 말할 때 시제를 한 칸 과거로 미룹니다. if절과 주절의 시제 짝만 정확히 알면 기계적으로 풀립니다.",
    "formula": "현재 반대: If + 과거, would + V  /  과거 반대: If + had p.p., would have p.p.  /  if 생략: Were S ~ / Had S p.p. ~ / Should S V ~",
    "deepTheory": [
      {
        "head": "한 칸 뒤로 미는 이유",
        "body": "현재 사실과 반대면 과거형, 과거 사실과 반대면 과거완료를 써서 \"현실과 거리가 있다\"는 표시를 합니다. be동사는 주어와 관계없이 were가 원칙입니다."
      },
      {
        "head": "혼합 가정법",
        "body": "과거에 하지 않은 일이 지금에 영향을 줄 때 If + had p.p., would + V (now)를 씁니다. now, today가 단서입니다."
      },
      {
        "head": "if가 빠지면 도치",
        "body": "If I had known → Had I known, If you should need → Should you need. 빈칸이 문장 맨 앞이고 if가 없을 때 Had / Should / Were를 고릅니다."
      }
    ],
    "decisionSteps": [
      "if절 동사 형태를 확인한다 (과거 / had p.p. / should).",
      "짝이 되는 주절 형태를 고른다 (would V / would have p.p.).",
      "문장 첫머리가 Had · Were · Should이고 if가 없으면 생략 도치로 본다."
    ],
    "refTable": [
      [
        "If + 과거, would + V",
        "현재 사실 반대",
        "be동사는 were"
      ],
      [
        "If + had p.p., would have p.p.",
        "과거 사실 반대",
        "주절 have 빠뜨리기 함정"
      ],
      [
        "If + had p.p., would + V (now)",
        "혼합 가정",
        "now · today가 단서"
      ],
      [
        "Had S p.p. / Were S / Should S V",
        "if 생략 도치",
        "문장 맨 앞 빈칸"
      ],
      [
        "I wish / as if + 과거 · had p.p.",
        "현재 / 과거 소망·가정",
        "시제 규칙 동일"
      ]
    ],
    "traps": [
      {
        "ok": "If I were you, I would accept the offer.",
        "bad": "If I am you, I would accept the offer.",
        "why": "현실과 반대되는 가정(내가 너라면)이므로 직설법 am 대신 가정법 과거 were를 써야 해요."
      },
      {
        "ok": "If we had left earlier, we would have caught the train.",
        "bad": "If we had left earlier, we would catch the train yesterday.",
        "why": "yesterday(과거 사실의 반대)이므로 주절도 would catch가 아니라 과거 완료형 would have caught가 맞습니다."
      },
      {
        "ok": "Had I known, I would have called.",
        "bad": "Had I knew, I would have called.",
        "why": "Had I known은 If I had known의 도치이므로 과거형 knew가 아니라 과거분사 known이 와야 해요."
      }
    ],
    "linkedWords": [],
    "drills": [
      {
        "q": "If the store ______ open on Sundays, it would attract more customers.",
        "opts": [
          "were",
          "is",
          "has been",
          "will be"
        ],
        "ans": "were",
        "exp": "주절 would attract → 현재 사실 반대이므로 if절은 과거(were)입니다."
      },
      {
        "q": "If we had booked earlier, we ______ better seats.",
        "opts": [
          "would have gotten",
          "would get",
          "will get",
          "had gotten"
        ],
        "ans": "would have gotten",
        "exp": "if절 had p.p.는 주절 would have p.p.와 짝입니다."
      },
      {
        "q": "______ I known about the traffic, I would have left earlier.",
        "opts": [
          "Had",
          "If",
          "Have",
          "Did"
        ],
        "ans": "Had",
        "exp": "If I had known에서 if를 생략하면 Had I known이 됩니다."
      },
      {
        "q": "______ you need further assistance, please contact our help desk.",
        "opts": [
          "Should",
          "Would",
          "Had",
          "Were"
        ],
        "ans": "Should",
        "exp": "If you should need에서 if를 생략하고 도치한 형태입니다."
      },
      {
        "q": "If Ms. Han had accepted the job offer, she ______ in London now.",
        "opts": [
          "would be living",
          "would have lived",
          "will live",
          "had lived"
        ],
        "ans": "would be living",
        "exp": "now가 있으므로 혼합 가정법, 주절은 would + V입니다."
      },
      {
        "q": "I wish I ______ more time to finish the report yesterday.",
        "opts": [
          "had had",
          "have",
          "had",
          "would have"
        ],
        "ans": "had had",
        "exp": "yesterday, 즉 과거 사실에 대한 아쉬움은 I wish + had p.p.입니다."
      },
      {
        "q": "He talks as if he ______ the owner of the company.",
        "opts": [
          "were",
          "is being",
          "has been",
          "will be"
        ],
        "ans": "were",
        "exp": "사실이 아닌 현재 상황을 가정하는 as if + 과거(were)입니다."
      },
      {
        "q": "______ the generous donation, the shelter would have closed last year.",
        "opts": [
          "Without",
          "Unless",
          "If",
          "Except"
        ],
        "ans": "Without",
        "exp": "뒤에 명사만 있으므로 \"~이 없었다면\"의 Without입니다. Unless와 If는 절이 필요합니다."
      },
      {
        "q": "If the shipment arrived today, we ______ it to customers tomorrow.",
        "opts": [
          "could deliver",
          "could have delivered",
          "can deliver",
          "delivered"
        ],
        "ans": "could deliver",
        "exp": "if절이 과거형이므로 주절은 could + V입니다."
      },
      {
        "q": "If it had not rained, the event ______ outdoors.",
        "opts": [
          "would have been held",
          "would be held",
          "will be held",
          "was held"
        ],
        "ans": "would have been held",
        "exp": "과거 사실 반대이고 행사는 \"열리는\" 것이라 would have been p.p.입니다."
      },
      {
        "q": "If I ______ you, I would accept the offer.",
        "opts": [
          "were",
          "am",
          "had been",
          "will be"
        ],
        "ans": "were",
        "exp": "현재 사실과 반대되는 가정은 if + 과거형이며, be동사는 were를 씁니다."
      },
      {
        "q": "If the meeting had started on time, we ______ by now.",
        "opts": [
          "would have finished",
          "would finish",
          "will finish",
          "had finished"
        ],
        "ans": "would have finished",
        "exp": "if절이 had p.p.(과거 사실의 반대)이고 '지금쯤 끝났을 것'이므로 would have p.p.입니다."
      },
      {
        "q": "______ the weather been better, the event would have been held outside.",
        "opts": [
          "Had",
          "Has",
          "Were",
          "Should"
        ],
        "ans": "Had",
        "exp": "If the weather had been better에서 if를 생략하고 had를 앞으로 보낸 도치입니다."
      },
      {
        "q": "If the company ______ more staff, it would be able to handle more orders.",
        "opts": [
          "hired",
          "hires",
          "had hired",
          "will hire"
        ],
        "ans": "hired",
        "exp": "주절이 would + 동사원형이므로 현재 사실의 반대이고, if절은 과거형입니다."
      },
      {
        "q": "I wish the store ______ open on Sundays.",
        "opts": [
          "were",
          "is",
          "will be",
          "has been"
        ],
        "ans": "were",
        "exp": "I wish + 과거형(were)은 현재 이루기 어려운 소망입니다."
      },
      {
        "q": "But for the support of our sponsors, the festival ______ possible.",
        "opts": [
          "would not be",
          "will not be",
          "is not",
          "has not been"
        ],
        "ans": "would not be",
        "exp": "but for(~이 없다면)는 가정법 표현이라 주절에 would + 동사원형을 씁니다."
      },
      {
        "q": "Were the price lower, more customers ______ the product.",
        "opts": [
          "would buy",
          "will buy",
          "bought",
          "have bought"
        ],
        "ans": "would buy",
        "exp": "If the price were lower의 도치이므로 주절은 would + 동사원형입니다."
      },
      {
        "q": "If you ______ the manager, please give her this message.",
        "opts": [
          "see",
          "saw",
          "had seen",
          "would see"
        ],
        "ans": "see",
        "exp": "실제로 일어날 수 있는 조건이므로 가정법이 아닌 현재형입니다."
      },
      {
        "q": "It's time we ______ a decision on the budget.",
        "opts": [
          "made",
          "make",
          "will make",
          "have made"
        ],
        "ans": "made",
        "exp": "It's time + 주어 + 과거형은 '이제 ~해야 할 때다'라는 표현입니다."
      },
      {
        "q": "If Mr. Kim ______ the email yesterday, he would know about the change.",
        "opts": [
          "had read",
          "read",
          "has read",
          "reads"
        ],
        "ans": "had read",
        "exp": "어제(과거)의 일을 반대로 가정하고 결과는 지금(would know)인 혼합 가정법입니다."
      }
    ],
    "teacherIntro": "가정법은 '현실과 반대되는 상상'을 말할 때 쓰는 문법이에요. 영어에서는 '이건 진짜가 아니라 상상이야!'라는 티를 내기 위해 일부러 시제를 한 칸 과거로 밀어서 써요. 지금 사실을 반대로 상상하면 과거시제(If I were ~, would V), 지나간 과거 일을 반대로 상상하면 과거완료(If I had p.p. ~, would have p.p.)! If를 생략하면 Were/Had가 맨 앞으로 튀어나오는 도치도 토익 단골이에요.",
    "walkthrough": [
      {
        "en": "If I [were] you, I [would accept] the offer.",
        "ko": "내가 너라면 그 제안을 수락할 텐데.",
        "note": "지금 내가 네가 될 수 없는 상상(가정법 과거)이므로 am이 아니라 were, 뒤엔 would + 동사원형을 써요."
      },
      {
        "en": "[Had I known], I [would have called].",
        "ko": "내가 알았더라면 전화했을 텐데.",
        "note": "If I had known에서 If를 빼고 Had를 앞으로 보낸 도치 구문이에요. Had 뒤엔 꼭 과거분사 known!"
      }
    ]
  },
  {
    "id": "g5",
    "code": "UNIT 25",
    "group": "special",
    "title": "요구·주장의 that절 (동사원형)",
    "tag": "TOEIC 고득점",
    "summary": "요구·명령·제안·의무의 의미를 가진 동사나 형용사 뒤에 오는 that절이 \"~해야 한다(당위)\"를 뜻할 때, 조동사 should가 생략되어 주어의 인칭·시제와 상관없이 동사원형이 옵니다.",
    "formula": "It is mandatory / essential / vital that + S + (should) + 동사원형(V)",
    "deepTheory": [
      {
        "head": "1. 왜 3인칭 단수 주어 뒤에 -s를 붙이지 않는가?",
        "body": "실제로는 \"every applicant [should] submit\"에서 조동사 should가 생략된 구조(미국 영어의 Mandative Subjunctive)이기 때문입니다. 조동사 뒤에는 언제나 동사원형이 오므로 submits(✕), submitted(✕), is(✕)가 아니라 submit / be가 됩니다."
      },
      {
        "head": "2. 핵심 함정: \"당위(~해야 한다)\" vs \"사실 진술(~했다)\" 구분!",
        "body": "insist(주장하다)나 suggest(시사하다)가 나오더라도 문맥이 \"~해야 한다\"가 아니라 과거의 \"객관적 사실\"을 말하면 동사원형을 쓰지 않고 일반 시제 일치를 적용합니다. 예: Evidence suggests that the ice [melted] (시사하다 → 과거 사실 → 일반 시제)."
      },
      {
        "head": "3. 수동태와 부정형 형태까지 완벽 숙지",
        "body": "수동태는 \"(should) be + p.p.\"가 되며(is/are 불가), 부정형은 don’t/doesn’t가 아니라 동사원형 바로 앞에 \"not\"만 붙입니다. 예: It is essential that he [not miss] the deadline."
      }
    ],
    "decisionSteps": [
      "주절에 의무·요구·제안 표현(mandatory, essential, require, demand, recommend, insist)이 있는지 확인한다.",
      "that절의 내용이 \"~해야 한다\"는 미래 당위인지, 이미 일어난 객관적 사실인지 해석으로 판별한다.",
      "당위라면 주어가 3인칭 단수이거나 주절이 과거라도 무조건 동사원형(수동은 be p.p.)을 선택한다."
    ],
    "refTable": [
      [
        "당위 형용사",
        "mandatory, essential, vital, necessary, imperative",
        "It is mandatory that S + V원형"
      ],
      [
        "요구·명령 동사",
        "require, demand, request, order, insist",
        "Management requires that staff be punctual."
      ],
      [
        "제안·권고 동사",
        "recommend, suggest, propose, advise",
        "We recommend that she attend."
      ],
      [
        "사실 진술 예외",
        "suggest(시사하다), insist(사실을 우기다)",
        "Data suggests that sales rose (일반 시제)"
      ]
    ],
    "traps": [
      {
        "ok": "It is mandatory that every employee attend the briefing.",
        "bad": "It is mandatory that every employee attends the briefing. (✕ 3인칭 -s 불가)",
        "why": "mandatory(의무) 뒤 that절에는 should가 생략되어 주어가 단수여도 3인칭 -s 없이 동사원형 attend를 써요."
      },
      {
        "ok": "Policy requires that all data be encrypted.",
        "bad": "Policy requires that all data is encrypted. (✕ 동사원형 be 필수)",
        "why": "require(요구하다) 뒤 that절 역시 동사원형이 필수이므로 is가 아니라 be encrypted가 맞습니다."
      }
    ],
    "linkedWords": [
      "mandatory",
      "indispensable",
      "comply"
    ],
    "drills": [
      {
        "q": "It is mandatory that every applicant ______ a valid photo ID.",
        "opts": [
          "submit",
          "submits",
          "submitted",
          "submitting"
        ],
        "ans": "submit",
        "exp": "당위성 형용사 mandatory 뒤의 that절이므로 3인칭 단수 주어라도 (should) 생략된 동사원형 submit을 씁니다."
      },
      {
        "q": "Safety rules demand that all equipment ______ inspected weekly.",
        "opts": [
          "be",
          "is",
          "are",
          "was"
        ],
        "ans": "be",
        "exp": "수동태 당위성 that절은 (should) be + p.p. 구조이므로 동사원형 be가 정답입니다."
      },
      {
        "q": "The manager insisted that the report ______ submitted by noon.",
        "opts": [
          "be",
          "is",
          "was",
          "being"
        ],
        "ans": "be",
        "exp": "\"~해야 한다\"는 요구의 insist 뒤 that절은 (should) + 동사원형입니다."
      },
      {
        "q": "It is essential that every passenger ______ a seat belt.",
        "opts": [
          "wear",
          "wears",
          "wore",
          "wearing"
        ],
        "ans": "wear",
        "exp": "essential, vital, imperative 같은 필수 형용사 뒤 that절은 동사원형을 씁니다."
      },
      {
        "q": "The doctor recommended that he ______ more water each day.",
        "opts": [
          "drink",
          "drinks",
          "drank",
          "drinking"
        ],
        "ans": "drink",
        "exp": "recommend that 뒤는 주어가 3인칭 단수여도 동사원형입니다."
      },
      {
        "q": "The customer insisted that he ______ the payment two weeks earlier.",
        "opts": [
          "had made",
          "make",
          "be made",
          "making"
        ],
        "ans": "had made",
        "exp": "여기서 insist는 \"사실이라고 주장하다\"라는 뜻이라 당위가 아닙니다. 과거보다 앞선 사실이므로 직설법 had made를 씁니다."
      },
      {
        "q": "The committee proposed that the meeting ______ until next week.",
        "opts": [
          "be postponed",
          "postpones",
          "is postponing",
          "postpone"
        ],
        "ans": "be postponed",
        "exp": "제안 동사 뒤라 동사원형이고, 회의는 연기\"되는\" 것이므로 be postponed입니다."
      },
      {
        "q": "It is vital that the data ______ backed up daily.",
        "opts": [
          "be",
          "is",
          "are",
          "been"
        ],
        "ans": "be",
        "exp": "vital that 뒤 동사원형 be + p.p. 수동입니다."
      },
      {
        "q": "The manager requested that all reports ______ by Friday.",
        "opts": [
          "be submitted",
          "are submitted",
          "were submitted",
          "submitting"
        ],
        "ans": "be submitted",
        "exp": "request 뒤 that절에는 (should) + 동사원형을 쓰고, 보고서는 '제출되는' 대상이라 be p.p.입니다."
      },
      {
        "q": "It is necessary that each employee ______ the training.",
        "opts": [
          "complete",
          "completes",
          "completed",
          "completing"
        ],
        "ans": "complete",
        "exp": "It is necessary that 뒤에는 주어의 수와 관계없이 동사원형을 씁니다."
      },
      {
        "q": "The customer asked that the order ______ to a different address.",
        "opts": [
          "be sent",
          "is sent",
          "was sent",
          "sending"
        ],
        "ans": "be sent",
        "exp": "ask(요청하다) that절에는 동사원형을 쓰고, 주문품은 '보내지는' 대상이라 be sent입니다."
      },
      {
        "q": "The consultant advised that the company ______ its prices.",
        "opts": [
          "lower",
          "lowers",
          "lowered",
          "lowering"
        ],
        "ans": "lower",
        "exp": "advise(권고하다) that절에는 동사원형을 씁니다."
      },
      {
        "q": "It is important that the client ______ informed of any changes.",
        "opts": [
          "be",
          "is",
          "was",
          "being"
        ],
        "ans": "be",
        "exp": "It is important that 뒤에는 동사원형 be를 씁니다."
      },
      {
        "q": "The board recommended that Ms. Choi ______ the new director.",
        "opts": [
          "become",
          "becomes",
          "became",
          "becoming"
        ],
        "ans": "become",
        "exp": "recommend that절에는 동사원형을 씁니다."
      },
      {
        "q": "Our policy requires that visitors ______ at the front desk.",
        "opts": [
          "sign in",
          "signs in",
          "signed in",
          "signing in"
        ],
        "ans": "sign in",
        "exp": "require that절에는 동사원형을 씁니다."
      },
      {
        "q": "It is crucial that the equipment ______ checked before use.",
        "opts": [
          "be",
          "is",
          "was",
          "to be"
        ],
        "ans": "be",
        "exp": "It is crucial that 뒤에는 동사원형 be를 씁니다."
      },
      {
        "q": "The supervisor suggested that we ______ a short break.",
        "opts": [
          "take",
          "takes",
          "took",
          "taking"
        ],
        "ans": "take",
        "exp": "suggest(제안하다) that절에는 동사원형을 씁니다."
      },
      {
        "q": "The report suggests that sales ______ increased by 10% last year.",
        "opts": [
          "have",
          "be",
          "having",
          "to have"
        ],
        "ans": "have",
        "exp": "여기서 suggest는 '제안하다'가 아니라 '보여 주다'라는 뜻이라 that절에 일반 시제를 씁니다."
      },
      {
        "q": "The landlord demanded that the rent ______ paid on the first of each month.",
        "opts": [
          "be",
          "is",
          "was",
          "been"
        ],
        "ans": "be",
        "exp": "demand that절에는 동사원형을 쓰고, 월세는 '지불되는' 대상이라 be paid입니다."
      },
      {
        "q": "It is essential that no one ______ the building during the drill.",
        "opts": [
          "leave",
          "leaves",
          "left",
          "leaving"
        ],
        "ans": "leave",
        "exp": "It is essential that 뒤에는 주어가 no one이어도 동사원형을 씁니다."
      }
    ],
    "teacherIntro": "'~해야 한다고 요구/제안/명령하다'라는 문장에서는 that절 안에 사실상 'should(해야 한다)'가 숨어 있어요. 미국식·비즈니스 영어에서는 이 should를 생략해 버리기 때문에, 주어가 3인칭 단수(every employee)여도 -s를 안 붙이고, 시제가 과거여도 무조건 '동사원형(attend, be)'이 남게 됩니다. 처음 보면 어색하지만 원리를 알면 1초 컷 문제예요!",
    "walkthrough": [
      {
        "en": "It is [mandatory] that every employee [(should) attend] the briefing.",
        "ko": "모든 직원이 브리핑에 참석하는 것이 의무이다.",
        "note": "mandatory(의무적인)가 '해야 한다'는 당위성을 나타내므로 should가 생략되어 동사원형 attend가 남아요."
      },
      {
        "en": "Policy [requires] that all data [(should) be] encrypted.",
        "ko": "정책은 모든 데이터가 암호화될 것을 요구한다.",
        "note": "수동태라도 is가 아니라 동사원형 be + p.p.(be encrypted)가 그대로 옵니다."
      }
    ]
  },
  {
    "id": "g13",
    "code": "UNIT 26",
    "group": "special",
    "title": "비교 구문: 짝을 찾아라",
    "tag": "TOEIC Part 5",
    "summary": "비교 문제는 짝 찾기입니다. than이 보이면 비교급, as ~ as면 원급, 범위(in / of)가 있으면 최상급. 비교급을 꾸미는 부사도 따로 정해져 있습니다.",
    "formula": "as + 원급 + as  /  비교급 + than  /  the + 최상급 + in · of · that절  /  비교급 강조: much · even · far · still (very ✕)",
    "deepTheory": [
      {
        "head": "짝 단서가 답을 정한다",
        "body": "than → 비교급, as ~ as → 원급, the ~ in / of / ever → 최상급. 빈칸 뒤를 먼저 보는 습관을 들이세요."
      },
      {
        "head": "very는 비교급을 꾸밀 수 없다",
        "body": "very는 원급만 강조합니다. 비교급은 much, even, far, still, a lot, 최상급은 by far, the very가 꾸밉니다."
      },
      {
        "head": "the 비교급, the 비교급",
        "body": "\"~할수록 더 ~하다\"는 두 절 모두 the + 비교급이 앞으로 나옵니다. The sooner you apply, the better your chances are."
      }
    ],
    "decisionSteps": [
      "빈칸 뒤에 than / as / in · of 범위가 있는지 본다.",
      "짝에 맞는 형태(원급 · 비교급 · 최상급)를 고른다.",
      "비교급 앞 강조어는 much · even · far · still이고 very는 제외한다."
    ],
    "refTable": [
      [
        "as ~ as",
        "원급",
        "as quickly as possible"
      ],
      [
        "비교급 + than",
        "비교급",
        "more efficient than"
      ],
      [
        "the + 최상급 + in / of / that S have ever p.p.",
        "최상급",
        "the largest in the region"
      ],
      [
        "much / even / far / still + 비교급",
        "비교급 강조",
        "very better ✕"
      ],
      [
        "The 비교급 ~, the 비교급 ~",
        "~할수록 더",
        "The more, the better"
      ]
    ],
    "traps": [
      {
        "ok": "This model is much lighter than the old one.",
        "bad": "This model is very lighter than the old one.",
        "why": "very는 원급(light)만 꾸밀 수 있어요. 비교급(lighter)을 강조할 때는 much/far/even/still을 써야 합니다."
      },
      {
        "ok": "It is as large as ours.",
        "bad": "It is as larger as ours.",
        "why": "as ~ as 사이에는 비교급(larger)이 아니라 원래 형태인 원급(large)을 넣어야 해요."
      },
      {
        "ok": "The sooner, the better.",
        "bad": "The soon, the better.",
        "why": "'~할수록 더 …하다'는 'The 비교급, the 비교급'이므로 soon을 sooner로 바꿔야 합니다."
      }
    ],
    "linkedWords": [],
    "drills": [
      {
        "q": "The new laptop is ______ than the previous model.",
        "opts": [
          "lighter",
          "lightest",
          "light",
          "more light"
        ],
        "ans": "lighter",
        "exp": "than이 있으므로 비교급, 1음절 형용사는 -er입니다."
      },
      {
        "q": "Please respond as ______ as possible.",
        "opts": [
          "quickly",
          "quicker",
          "more quickly",
          "quickest"
        ],
        "ans": "quickly",
        "exp": "as ~ as 사이에는 원급, 동사 respond를 꾸미므로 부사입니다."
      },
      {
        "q": "This year's profits were ______ higher than expected.",
        "opts": [
          "much",
          "very",
          "more",
          "most"
        ],
        "ans": "much",
        "exp": "비교급 higher를 강조하는 부사는 much입니다. very는 안 됩니다."
      },
      {
        "q": "Ms. Moon is the ______ experienced engineer in our department.",
        "opts": [
          "most",
          "more",
          "much",
          "very"
        ],
        "ans": "most",
        "exp": "the + 범위(in our department)는 최상급 단서입니다."
      },
      {
        "q": "The ______ you practice, the more confident you will become.",
        "opts": [
          "more",
          "most",
          "much",
          "many"
        ],
        "ans": "more",
        "exp": "the 비교급, the 비교급 구문입니다."
      },
      {
        "q": "Our new office is ______ larger than the old one.",
        "opts": [
          "even",
          "very",
          "so",
          "too"
        ],
        "ans": "even",
        "exp": "비교급 강조 부사 even입니다."
      },
      {
        "q": "This is the ______ product we have ever launched.",
        "opts": [
          "most successful",
          "more successful",
          "successfuller",
          "success"
        ],
        "ans": "most successful",
        "exp": "the + 최상급 + that S have ever p.p. 구문입니다."
      },
      {
        "q": "The second proposal is ______ expensive than the first.",
        "opts": [
          "less",
          "least",
          "few",
          "little"
        ],
        "ans": "less",
        "exp": "than이 있으므로 열등 비교 less + 원급입니다."
      },
      {
        "q": "Train tickets are ______ cheaper when booked a month in advance.",
        "opts": [
          "far",
          "very",
          "such",
          "most"
        ],
        "ans": "far",
        "exp": "far는 비교급을 강조할 수 있습니다."
      },
      {
        "q": "Of the three candidates, Mr. Yoon is the ______.",
        "opts": [
          "most qualified",
          "more qualified",
          "qualified",
          "qualifying"
        ],
        "ans": "most qualified",
        "exp": "셋 이상 중 하나이므로 최상급입니다."
      },
      {
        "q": "This year's conference was ______ than last year's.",
        "opts": [
          "more successful",
          "most successful",
          "successfully",
          "success"
        ],
        "ans": "more successful",
        "exp": "than이 있으므로 비교급입니다."
      },
      {
        "q": "The new printer works twice as ______ as the old one.",
        "opts": [
          "fast",
          "faster",
          "fastest",
          "more fast"
        ],
        "ans": "fast",
        "exp": "배수 + as 원급 as입니다."
      },
      {
        "q": "Of all our branches, the Seoul branch is the ______.",
        "opts": [
          "busiest",
          "busier",
          "busy",
          "most busy"
        ],
        "ans": "busiest",
        "exp": "of all ~(전체 중에서)와 the가 있으므로 최상급입니다."
      },
      {
        "q": "The second hotel was ______ cheaper than the first one.",
        "opts": [
          "considerably",
          "very",
          "more",
          "most"
        ],
        "ans": "considerably",
        "exp": "비교급(cheaper)을 강조하는 부사는 considerably·much·even·far입니다. very는 비교급을 꾸미지 못합니다."
      },
      {
        "q": "Mr. Han is the ______ of the two candidates.",
        "opts": [
          "stronger",
          "strongest",
          "strong",
          "more strong"
        ],
        "ans": "stronger",
        "exp": "둘 중에서 비교할 때는 the + 비교급 + of the two를 씁니다."
      },
      {
        "q": "The more carefully you check the data, the ______ errors you will find.",
        "opts": [
          "fewer",
          "less",
          "few",
          "little"
        ],
        "ans": "fewer",
        "exp": "the 비교급 ~, the 비교급 구문이고, errors는 셀 수 있는 명사라 fewer입니다."
      },
      {
        "q": "Our prices are the lowest ______ the region.",
        "opts": [
          "in",
          "of",
          "than",
          "at"
        ],
        "ans": "in",
        "exp": "최상급 뒤 장소·범위는 in, 비교 대상 무리는 of를 씁니다."
      },
      {
        "q": "This model is not as expensive ______ the one we saw yesterday.",
        "opts": [
          "as",
          "than",
          "so",
          "that"
        ],
        "ans": "as",
        "exp": "not as 원급 as입니다."
      },
      {
        "q": "Sales were ______ higher in June than in May.",
        "opts": [
          "slightly",
          "very",
          "most",
          "so"
        ],
        "ans": "slightly",
        "exp": "비교급 higher를 꾸밀 수 있는 부사는 slightly(약간)입니다."
      },
      {
        "q": "Ms. Seo is one of the most experienced ______ in the company.",
        "opts": [
          "designers",
          "designer",
          "design",
          "designing"
        ],
        "ans": "designers",
        "exp": "one of the + 최상급 + 복수명사입니다."
      }
    ],
    "teacherIntro": "비교 구문은 '짝꿍 맞추기'예요. 원급은 as + 원급 + as, 비교급은 -er/more + than, '더 ~할수록 더 …하다'는 The 비교급, the 비교급! 여기서 학생분들이 제일 많이 걸리는 함정이 '비교급 강조'예요. 훨씬 더 크다고 할 때 very bigger는 틀리고, much / even / far / still / a lot만 비교급을 강조할 수 있어요.",
    "walkthrough": [
      {
        "en": "This model is [much lighter than] the old one.",
        "ko": "이 모델은 구형보다 훨씬 더 가볍다.",
        "note": "비교급 lighter를 '훨씬'이라고 강조할 땐 very 대신 much(또는 far/even/still)를 써요."
      },
      {
        "en": "[The sooner], [the better].",
        "ko": "빠를수록 더 좋다.",
        "note": "'The 비교급, the 비교급' 구문이므로 양쪽 모두 원급(soon)이 아닌 비교급(sooner, better)으로 맞춰요."
      }
    ]
  },
  {
    "id": "g14",
    "code": "UNIT 27",
    "group": "special",
    "title": "대명사: 무엇을 가리키나",
    "tag": "TOEIC Part 5",
    "summary": "대명사는 무엇을 가리키는지로 풉니다. 가리키는 명사의 수, 그리고 주어와 같은 대상인지가 핵심입니다.",
    "formula": "단수명사 → it · its  /  복수명사 → they · their · them  /  주어 = 목적어 → -self  /  앞 명사 반복 → that of (단수) · those of (복수)",
    "deepTheory": [
      {
        "head": "가리키는 명사를 찾아 수를 맞춘다",
        "body": "The company announced its plan. 회사·팀·위원회 같은 집합명사도 시험에서는 단수 its로 받습니다."
      },
      {
        "head": "재귀대명사는 주어 자신일 때",
        "body": "주어와 목적어가 같은 대상이면 -self를 씁니다. 강조 용법은 빼도 문장이 성립하고, by oneself는 \"혼자서\"입니다."
      },
      {
        "head": "that / those 반복과 those who",
        "body": "비교 문장에서 앞 명사를 다시 받을 때 that of / those of를 씁니다. those who + 복수 동사는 \"~하는 사람들\"입니다."
      }
    ],
    "decisionSteps": [
      "빈칸이 가리키는 명사를 찾는다.",
      "단수 / 복수, 사람 / 사물을 확인한다.",
      "자리(주어 · 목적어 · 소유격)와 주어와의 동일 여부(-self)를 확인한다."
    ],
    "refTable": [
      [
        "it / its",
        "단수 사물 (주격·목적격 / 소유격)",
        "company, team도 단수"
      ],
      [
        "they / their / them",
        "복수",
        "employees, products"
      ],
      [
        "-self / -selves",
        "재귀 · 강조",
        "by oneself = 혼자"
      ],
      [
        "that of / those of",
        "앞 명사 반복",
        "비교 문장"
      ],
      [
        "those who + V",
        "~하는 사람들",
        "동사는 복수"
      ]
    ],
    "traps": [
      {
        "ok": "The firm updated its policy.",
        "bad": "The firm updated it's policy.",
        "why": "it's는 'it is'의 줄임말이에요. '그것의'라는 소유격은 아포스트로피 없는 its가 맞습니다."
      },
      {
        "ok": "She introduced herself.",
        "bad": "She introduced her.",
        "why": "주어(She)가 자기 자신을 소개한 것이므로 목적격 her(다른 여자)가 아니라 재귀대명사 herself를 써요."
      },
      {
        "ok": "Our prices are lower than those of our rivals.",
        "bad": "Our prices are lower than that of our rivals.",
        "why": "비교 대상이 복수 명사(prices)이므로 단수 대명사 that이 아니라 복수 대명사 those로 받아야 합니다."
      }
    ],
    "linkedWords": [],
    "drills": [
      {
        "q": "The company will hold ______ annual meeting in May.",
        "opts": [
          "its",
          "their",
          "it",
          "it's"
        ],
        "ans": "its",
        "exp": "단수명사 company를 받는 소유격 its입니다. it's는 it is입니다."
      },
      {
        "q": "Employees should bring ______ ID cards to the training.",
        "opts": [
          "their",
          "its",
          "them",
          "theirs"
        ],
        "ans": "their",
        "exp": "복수 Employees를 받는 소유격입니다."
      },
      {
        "q": "Mr. Lim prepared the presentation by ______.",
        "opts": [
          "himself",
          "him",
          "his",
          "he"
        ],
        "ans": "himself",
        "exp": "by oneself는 \"혼자서\"입니다."
      },
      {
        "q": "The climate here is milder than ______ of Seoul.",
        "opts": [
          "that",
          "those",
          "it",
          "this"
        ],
        "ans": "that",
        "exp": "단수 the climate를 반복하는 that of입니다."
      },
      {
        "q": "Sales figures this year are higher than ______ of last year.",
        "opts": [
          "those",
          "that",
          "them",
          "it"
        ],
        "ans": "those",
        "exp": "복수 sales figures를 반복하는 those of입니다."
      },
      {
        "q": "______ who register early will receive a free gift.",
        "opts": [
          "Those",
          "They",
          "Them",
          "That"
        ],
        "ans": "Those",
        "exp": "\"~하는 사람들\"은 those who입니다."
      },
      {
        "q": "Ms. Song asked ______ assistant to reschedule the meeting.",
        "opts": [
          "her",
          "hers",
          "herself",
          "she"
        ],
        "ans": "her",
        "exp": "명사 assistant 앞은 소유격 자리입니다."
      },
      {
        "q": "If you lose your badge, please report ______ to security.",
        "opts": [
          "it",
          "them",
          "its",
          "itself"
        ],
        "ans": "it",
        "exp": "단수 your badge를 받는 목적격 it입니다."
      },
      {
        "q": "The laptop is mine, but the charger is ______.",
        "opts": [
          "yours",
          "your",
          "you",
          "yourself"
        ],
        "ans": "yours",
        "exp": "뒤에 명사가 없으므로 소유대명사 yours(= your charger)입니다."
      },
      {
        "q": "Please keep ______ informed of any changes to the schedule.",
        "opts": [
          "us",
          "our",
          "ours",
          "we"
        ],
        "ans": "us",
        "exp": "keep + 목적어 + 보어 구조라 목적격입니다."
      },
      {
        "q": "Ms. Lee and I will present the plan ______.",
        "opts": [
          "ourselves",
          "myself",
          "us",
          "our"
        ],
        "ans": "ourselves",
        "exp": "주어 Ms. Lee and I(우리)를 강조하는 재귀대명사 ourselves입니다."
      },
      {
        "q": "The new design is better than the old ______.",
        "opts": [
          "one",
          "it",
          "them",
          "ones"
        ],
        "ans": "one",
        "exp": "앞에 나온 단수 명사(design)를 대신하는 one입니다."
      },
      {
        "q": "Each of the managers must submit ______ budget plan by Friday.",
        "opts": [
          "his or her",
          "its",
          "them",
          "those"
        ],
        "ans": "his or her",
        "exp": "each of + 사람은 단수이므로 소유격 his or her를 씁니다."
      },
      {
        "q": "Some customers prefer to pay online, while ______ prefer to pay in person.",
        "opts": [
          "others",
          "another",
          "the other",
          "other"
        ],
        "ans": "others",
        "exp": "some ~, others ~(어떤 사람들은 ~, 다른 사람들은 ~)입니다."
      },
      {
        "q": "The company thanked ______ employees for their hard work.",
        "opts": [
          "its",
          "their",
          "it's",
          "theirs"
        ],
        "ans": "its",
        "exp": "단수 명사 company를 가리키는 소유격 its입니다. it's는 it is의 줄임말입니다."
      },
      {
        "q": "Please help ______ to free coffee in the lobby.",
        "opts": [
          "yourselves",
          "you",
          "your",
          "yours"
        ],
        "ans": "yourselves",
        "exp": "help oneself to(~을 마음껏 먹다)입니다."
      },
      {
        "q": "Neither of the two printers is working, so we need to replace ______.",
        "opts": [
          "both",
          "either",
          "each",
          "one another"
        ],
        "ans": "both",
        "exp": "두 대 모두 고장이므로 둘 다를 가리키는 both입니다."
      },
      {
        "q": "The manager gave ______ a copy of the new schedule.",
        "opts": [
          "everyone",
          "each other",
          "all",
          "whoever"
        ],
        "ans": "everyone",
        "exp": "간접목적어로 '모든 사람'을 가리키는 everyone입니다."
      },
      {
        "q": "One of the two meeting rooms is available, but ______ is booked.",
        "opts": [
          "the other",
          "another",
          "others",
          "other"
        ],
        "ans": "the other",
        "exp": "둘 중 하나는 one, 나머지 하나는 the other입니다."
      },
      {
        "q": "This seat is ______; yours is next to the window.",
        "opts": [
          "mine",
          "my",
          "me",
          "myself"
        ],
        "ans": "mine",
        "exp": "'나의 것'이라는 소유대명사 mine입니다."
      }
    ],
    "teacherIntro": "대명사 문제는 '이 대명사가 문장 속 누구를 가리키는지' 손가락으로 짚어보는 게 핵심이에요. ① 주어와 목적어가 같은 사람이면 -self(재귀대명사: She introduced herself), ② 비교 대상의 명사가 반복될 때 단수면 that of, 복수면 those of로 대신 받아요. ③ its(그것의)와 it's(it is의 줄임말) 혼동도 절대 조심하세요!",
    "walkthrough": [
      {
        "en": "The firm updated [its] policy.",
        "ko": "그 회사는 자사의 정책을 개정했다.",
        "note": "명사 policy 앞에서 '그것의'를 뜻하는 소유격은 아포스트로피가 없는 its예요."
      },
      {
        "en": "Our [prices] are lower than [those] of our rivals.",
        "ko": "우리 가격은 경쟁사들의 가격보다 낮다.",
        "note": "앞의 복수 명사 prices를 대신 받으므로 단수 that이 아니라 복수 those를 써요."
      }
    ]
  },
  {
    "id": "g22",
    "code": "UNIT 28",
    "group": "special",
    "title": "수량 표현: many · much · few · little",
    "tag": "TOEIC Part 5",
    "summary": "수량 표현은 뒤에 오는 명사가 셀 수 있는지, 단수인지 복수인지로 결정됩니다.",
    "formula": "many · a few · few · a number of + 복수명사  /  much · a little · little · an amount of + 셀 수 없는 명사  /  each · every · another + 단수명사  /  other · several · both + 복수명사",
    "deepTheory": [
      {
        "head": "셀 수 있는지가 먼저",
        "body": "information, equipment, furniture, advice, luggage는 셀 수 없는 명사라 many, a few, -s를 쓸 수 없습니다. much, a little, a great deal of를 씁니다."
      },
      {
        "head": "a few와 few",
        "body": "a few / a little은 \"조금 있는\"(긍정), few / little은 \"거의 없는\"(부정)입니다. 문맥이 긍정인지 부정인지로 고릅니다."
      },
      {
        "head": "another, other, most, almost",
        "body": "another + 단수명사(또 하나), other + 복수명사(다른). almost는 부사라 almost all employees처럼 all을 거쳐 명사를 꾸밉니다. most는 바로 명사를 꾸밀 수 있습니다."
      }
    ],
    "decisionSteps": [
      "빈칸 뒤 명사가 셀 수 있는지, 단수인지 복수인지 본다.",
      "셀 수 없는 명사면 much / little 계열, 복수면 many / few 계열을 고른다.",
      "긍정이면 a few / a little, 부정이면 few / little을 고른다."
    ],
    "refTable": [
      [
        "many / a few / few + 복수명사",
        "많은 / 조금 있는 / 거의 없는",
        "셀 수 있는 명사"
      ],
      [
        "much / a little / little + 셀 수 없는 명사",
        "많은 / 조금 있는 / 거의 없는",
        "information, equipment"
      ],
      [
        "each / every / another + 단수명사",
        "각각 / 모든 / 또 하나",
        "단수 동사"
      ],
      [
        "other / several / both + 복수명사",
        "다른 / 몇몇 / 둘 다",
        "other people"
      ],
      [
        "most + 명사 / almost all + 명사",
        "대부분의",
        "almost + 명사 ✕"
      ]
    ],
    "traps": [
      {
        "ok": "We need more information.",
        "bad": "We need more informations.",
        "why": "information은 셀 수 없는 불가산 명사라 복수형 -s를 붙일 수 없습니다."
      },
      {
        "ok": "Almost all employees agreed.",
        "bad": "Almost employees agreed.",
        "why": "almost는 부사라서 명사를 직접 수식할 수 없고, almost all / almost every 형태로 써야 해요."
      },
      {
        "ok": "Every room has a desk.",
        "bad": "Every rooms have a desk.",
        "why": "every는 '모든'이라는 뜻이지만 문법적으로는 단수 취급이라 뒤에 단수 명사(room)와 단수 동사(has)가 옵니다."
      }
    ],
    "linkedWords": [],
    "drills": [
      {
        "q": "We received ______ complaints about the new design.",
        "opts": [
          "many",
          "much",
          "a little",
          "an amount of"
        ],
        "ans": "many",
        "exp": "complaints는 셀 수 있는 복수명사라 many입니다."
      },
      {
        "q": "There is not ______ time left before the deadline.",
        "opts": [
          "much",
          "many",
          "a few",
          "several"
        ],
        "ans": "much",
        "exp": "time은 셀 수 없는 명사라 much입니다."
      },
      {
        "q": "Only ______ people attended, so the room felt empty.",
        "opts": [
          "a few",
          "a little",
          "much",
          "little"
        ],
        "ans": "a few",
        "exp": "people은 복수명사라 a few, only a few는 \"겨우 몇 명\"입니다."
      },
      {
        "q": "The store had very ______ stock, so it closed early.",
        "opts": [
          "little",
          "few",
          "many",
          "a few"
        ],
        "ans": "little",
        "exp": "stock(재고)은 셀 수 없고 \"거의 없는\"이라 little입니다."
      },
      {
        "q": "Please bring ______ chair from the next room.",
        "opts": [
          "another",
          "other",
          "others",
          "the others"
        ],
        "ans": "another",
        "exp": "단수명사 chair 앞 \"하나 더\"는 another입니다."
      },
      {
        "q": "______ employees received a bonus this year.",
        "opts": [
          "Most",
          "Almost",
          "Much",
          "Every"
        ],
        "ans": "Most",
        "exp": "복수명사를 바로 꾸밀 수 있는 것은 Most입니다. Almost는 부사, Every는 단수명사와 씁니다."
      },
      {
        "q": "The office needs new ______.",
        "opts": [
          "equipment",
          "equipments",
          "an equipment",
          "many equipment"
        ],
        "ans": "equipment",
        "exp": "equipment는 셀 수 없는 명사라 -s나 an을 붙이지 않습니다."
      },
      {
        "q": "Each ______ must wear a safety helmet.",
        "opts": [
          "worker",
          "workers",
          "of worker",
          "the workers"
        ],
        "ans": "worker",
        "exp": "each 바로 뒤에는 단수명사가 옵니다."
      },
      {
        "q": "Several ______ have applied for the position.",
        "opts": [
          "candidates",
          "candidate",
          "a candidate",
          "candidacy"
        ],
        "ans": "candidates",
        "exp": "several 뒤에는 복수명사가 옵니다."
      },
      {
        "q": "Fortunately, we still have ______ money left for the trip.",
        "opts": [
          "a little",
          "a few",
          "few",
          "many"
        ],
        "ans": "a little",
        "exp": "money는 셀 수 없고 Fortunately로 보아 긍정이라 a little입니다."
      },
      {
        "q": "There are ______ chairs in the conference room for everyone.",
        "opts": [
          "enough",
          "much",
          "little",
          "a little"
        ],
        "ans": "enough",
        "exp": "복수 명사 chairs 앞에서 '충분한'은 enough입니다. much·little은 셀 수 없는 명사와 씁니다."
      },
      {
        "q": "______ of the information in the report is outdated.",
        "opts": [
          "Much",
          "Many",
          "A few",
          "Several"
        ],
        "ans": "Much",
        "exp": "information은 셀 수 없는 명사이므로 much of입니다."
      },
      {
        "q": "Ms. Lim has visited ______ countries for business.",
        "opts": [
          "numerous",
          "much",
          "a great deal of",
          "little"
        ],
        "ans": "numerous",
        "exp": "셀 수 있는 복수 명사 countries 앞에는 numerous(수많은)입니다."
      },
      {
        "q": "The company spent a large ______ of money on advertising.",
        "opts": [
          "amount",
          "number",
          "many",
          "few"
        ],
        "ans": "amount",
        "exp": "셀 수 없는 명사 money의 양은 a large amount of입니다."
      },
      {
        "q": "A large ______ of applicants applied for the internship.",
        "opts": [
          "number",
          "amount",
          "deal",
          "much"
        ],
        "ans": "number",
        "exp": "셀 수 있는 명사 applicants의 수는 a large number of입니다."
      },
      {
        "q": "The new system requires very ______ maintenance.",
        "opts": [
          "little",
          "few",
          "many",
          "a few"
        ],
        "ans": "little",
        "exp": "maintenance는 셀 수 없는 명사이고, '거의 필요 없다'는 very little입니다."
      },
      {
        "q": "We have ______ supplies left, so please order more.",
        "opts": [
          "few",
          "little",
          "much",
          "a little"
        ],
        "ans": "few",
        "exp": "supplies는 셀 수 있는 복수 명사이고 '거의 없다'는 few입니다."
      },
      {
        "q": "______ the students passed the exam.",
        "opts": [
          "All of",
          "Every",
          "Each",
          "Almost"
        ],
        "ans": "All of",
        "exp": "all of + the + 복수명사입니다. every·each 뒤에는 the 없이 단수 명사가 옵니다."
      },
      {
        "q": "The museum receives ______ visitors on weekends than on weekdays.",
        "opts": [
          "more",
          "much",
          "many",
          "most"
        ],
        "ans": "more",
        "exp": "than이 있으므로 비교급 more입니다."
      },
      {
        "q": "Please take ______ brochure as you leave.",
        "opts": [
          "a",
          "some",
          "few",
          "many"
        ],
        "ans": "a",
        "exp": "brochure는 셀 수 있는 단수 명사라 a가 필요합니다."
      }
    ],
    "teacherIntro": "수량 표현은 뒤에 오는 명사가 '하나둘 셀 수 있는가(가산)', '물·정보처럼 못 세는가(불가산)'를 나누는 게임이에요. 특히 토익에서 information, equipment, furniture, advice는 한국어로 셀 수 있을 것 같지만 영어에선 절대 -s를 못 붙이는 대표 불가산 명사예요! 또 every/each 뒤에는 무조건 단수 명사가 옵니다.",
    "walkthrough": [
      {
        "en": "We need more [information].",
        "ko": "우리는 더 많은 정보가 필요하다.",
        "note": "information은 불가산 명사라 복수형 -s(informations)나 부정관사 a를 절대 붙이지 않아요."
      },
      {
        "en": "[Almost all] employees agreed.",
        "ko": "거의 모든 직원이 동의했다.",
        "note": "almost는 부사라서 명사(employees)를 바로 못 꾸미고 all, every 같은 한정사 앞에 붙어 almost all로 써요."
      }
    ]
  },
  {
    "id": "g17",
    "code": "UNIT 29",
    "group": "special",
    "title": "도치와 강조 구문",
    "tag": "TOEIC 고득점",
    "summary": "부정어나 only가 문장 맨 앞으로 나오면 주어와 동사 순서가 바뀝니다. 의문문 어순(조동사 + 주어 + 동사)을 떠올리면 됩니다.",
    "formula": "Never · Rarely · Seldom · Hardly · Not until · Only + 부사구 + 조동사 + S + V  /  So · Neither + 조동사 + S  /  It is [강조어] that ~",
    "deepTheory": [
      {
        "head": "의문문 어순이 된다",
        "body": "Never have I seen ~, Rarely does he ~, Only then did we ~. 일반동사는 do / does / did를 빌려 오고 뒤 동사는 원형이 됩니다."
      },
      {
        "head": "So / Neither 맞장구",
        "body": "긍정 뒤에는 So + 조동사 + S, 부정 뒤에는 Neither / Nor + 조동사 + S. 앞 문장 동사의 종류(be · do · have)와 시제에 맞춥니다."
      },
      {
        "head": "It is ~ that 강조와 보어 도치",
        "body": "강조할 말을 It is와 that 사이에 넣습니다. 사람이면 who도 됩니다. 또 Attached is ~, Enclosed are ~처럼 보어가 앞으로 나오면 동사는 뒤의 주어에 맞춥니다."
      }
    ],
    "decisionSteps": [
      "문장 맨 앞에 부정어 · Only · So · Neither 또는 p.p. 보어가 있는지 본다.",
      "있으면 조동사(do / does / did, have, be, can)를 주어 앞에 둔다.",
      "조동사 뒤 본동사 형태와 주어 수 일치를 맞춘다."
    ],
    "refTable": [
      [
        "Never / Rarely / Seldom + 조동사 + S",
        "부정어 도치",
        "Rarely does she ~"
      ],
      [
        "Not until A + 조동사 + S",
        "A가 되어서야 비로소",
        "Not until ~ did I ~"
      ],
      [
        "Only + 부사구 + 조동사 + S",
        "only 도치",
        "Only then can we ~"
      ],
      [
        "So / Neither + 조동사 + S",
        "~도 그렇다 / 아니다",
        "So do I / Neither does he"
      ],
      [
        "Attached / Enclosed + be + S",
        "보어 도치",
        "동사는 뒤 주어에 일치"
      ]
    ],
    "traps": [
      {
        "ok": "Never have I seen such a crowd.",
        "bad": "Never I have seen such a crowd.",
        "why": "부정어 Never가 문장 맨 앞으로 나오면 주어와 조동사를 뒤집어 have I seen으로 도치해야 합니다."
      },
      {
        "ok": "Rarely does he miss a deadline.",
        "bad": "Rarely he misses a deadline.",
        "why": "부정어 Rarely 뒤 일반동사 문장은 의문문처럼 조동사 does를 주어 앞에 두어 does he miss로 써야 해요."
      },
      {
        "ok": "I don't like it, and neither does she.",
        "bad": "I don't like it, and neither she does.",
        "why": "'~도 역시 아니다'는 'neither + 동사/조동사 + 주어' 어순이므로 neither does she가 맞습니다."
      }
    ],
    "linkedWords": [],
    "drills": [
      {
        "q": "Never ______ such strong sales in a single month.",
        "opts": [
          "have we seen",
          "we have seen",
          "we saw",
          "saw we"
        ],
        "ans": "have we seen",
        "exp": "부정어 Never가 문두에 오면 조동사 + 주어 순서로 도치됩니다."
      },
      {
        "q": "Rarely ______ Mr. Choi leave the office before 7 p.m.",
        "opts": [
          "does",
          "do",
          "is",
          "has"
        ],
        "ans": "does",
        "exp": "일반동사 leave는 does를 빌려 도치하고, 주어가 3인칭 단수입니다."
      },
      {
        "q": "Only after the inspection ______ the factory resume operations.",
        "opts": [
          "can",
          "it can",
          "will it",
          "does it"
        ],
        "ans": "can",
        "exp": "Only + 부사구가 문두에 오면 조동사 can이 주어 앞으로 갑니다."
      },
      {
        "q": "Not until the next morning ______ the error.",
        "opts": [
          "did they notice",
          "they noticed",
          "they did notice",
          "noticed they"
        ],
        "ans": "did they notice",
        "exp": "Not until ~ 뒤는 did + 주어 + 동사원형으로 도치합니다."
      },
      {
        "q": "Ms. Jung enjoys traveling, and so ______ her husband.",
        "opts": [
          "does",
          "is",
          "has",
          "do"
        ],
        "ans": "does",
        "exp": "앞 동사 enjoys(일반동사, 3인칭 단수)를 받아 so does입니다."
      },
      {
        "q": "I haven't received the file, and neither ______ my team.",
        "opts": [
          "has",
          "does",
          "is",
          "have"
        ],
        "ans": "has",
        "exp": "앞 문장이 현재완료(haven't)이고 my team은 단수라 neither has입니다."
      },
      {
        "q": "Hardly ______ the meeting started when the fire alarm rang.",
        "opts": [
          "had",
          "has",
          "did",
          "was"
        ],
        "ans": "had",
        "exp": "Hardly had S p.p. when ~ \"~하자마자 ~했다\" 구문입니다."
      },
      {
        "q": "It was Ms. Lee ______ suggested the new marketing plan.",
        "opts": [
          "who",
          "which",
          "what",
          "whom"
        ],
        "ans": "who",
        "exp": "It was ~ that 강조 구문에서 사람을 강조하면 who도 쓸 수 있고, 뒤에 주어가 빠져 있습니다."
      },
      {
        "q": "Seldom ______ customers complain about our service.",
        "opts": [
          "do",
          "does",
          "are",
          "have"
        ],
        "ans": "do",
        "exp": "주어 customers가 복수이고 일반동사 complain이므로 do입니다."
      },
      {
        "q": "Attached ______ the revised schedule for next week.",
        "opts": [
          "is",
          "are",
          "be",
          "being"
        ],
        "ans": "is",
        "exp": "보어 Attached가 앞으로 나온 도치이며, 주어 the revised schedule이 단수입니다."
      },
      {
        "q": "Not only ______ the project on time, but she also stayed under budget.",
        "opts": [
          "did she finish",
          "she finished",
          "she did finish",
          "finished she"
        ],
        "ans": "did she finish",
        "exp": "부정어 not only가 문장 앞에 오면 조동사 + 주어 + 동사 어순으로 도치됩니다."
      },
      {
        "q": "Under no circumstances ______ employees share their passwords.",
        "opts": [
          "should",
          "they should",
          "have",
          "are"
        ],
        "ans": "should",
        "exp": "부정어구 under no circumstances가 앞에 오면 조동사 should가 주어 앞으로 갑니다."
      },
      {
        "q": "Only then ______ the importance of the decision.",
        "opts": [
          "did I realize",
          "I realized",
          "I did realize",
          "realized I"
        ],
        "ans": "did I realize",
        "exp": "only then이 문장 앞에 오면 조동사 + 주어 + 동사 어순입니다."
      },
      {
        "q": "So successful ______ the event that it will be held again next year.",
        "opts": [
          "was",
          "it was",
          "were",
          "has"
        ],
        "ans": "was",
        "exp": "so + 형용사가 앞으로 나오면 be동사 + 주어로 도치되고, 주어 the event가 단수입니다."
      },
      {
        "q": "It was the marketing team ______ came up with the slogan.",
        "opts": [
          "that",
          "what",
          "whom",
          "whose"
        ],
        "ans": "that",
        "exp": "It was ~ that 강조 구문입니다."
      },
      {
        "q": "Included in the price ______ breakfast and parking.",
        "opts": [
          "are",
          "is",
          "be",
          "being"
        ],
        "ans": "are",
        "exp": "보어(included in the price)가 앞으로 나온 도치이고, 주어 breakfast and parking이 복수입니다."
      },
      {
        "q": "Little ______ that the project would become so successful.",
        "opts": [
          "did we expect",
          "we expected",
          "we did expect",
          "expected we"
        ],
        "ans": "did we expect",
        "exp": "부정어 little이 문장 앞에 오면 조동사 + 주어 + 동사 어순입니다."
      },
      {
        "q": "Ms. Song likes the new design, and so ______ I.",
        "opts": [
          "do",
          "am",
          "have",
          "does"
        ],
        "ans": "do",
        "exp": "앞 절의 일반동사(likes)를 받아 so + do + 주어(나도 그렇다)입니다."
      },
      {
        "q": "Mr. Yoo isn't attending the dinner, and ______ is his assistant.",
        "opts": [
          "neither",
          "either",
          "so",
          "nor does"
        ],
        "ans": "neither",
        "exp": "부정문 뒤 '~도 그렇지 않다'는 neither + 동사 + 주어입니다."
      },
      {
        "q": "No sooner had the meeting begun ______ the power went out.",
        "opts": [
          "than",
          "when",
          "then",
          "before"
        ],
        "ans": "than",
        "exp": "no sooner A than B(A하자마자 B하다)입니다."
      }
    ],
    "teacherIntro": "도치는 '강조하고 싶은 말을 문장 맨 앞으로 확 끌어냈을 때' 일어나는 현상이에요. 특히 Never, Rarely, Seldom 같은 부정어가 맨 앞에 나오면, 문장이 깜짝 놀라서 뒤의 주어와 동사 자리가 의문문처럼 뒤집혀요(조동사 + 주어 + 동사). '나도 그래 / 나도 아니야(so do I / neither does she)'도 똑같이 뒤집힌 어순을 씁니다.",
    "walkthrough": [
      {
        "en": "[Never] [have I seen] such a crowd.",
        "ko": "나는 이렇게 많은 인파를 본 적이 결코 없다.",
        "note": "부정어 Never가 맨 앞에 오면서 I have seen이 의문문 어순(have I seen)으로 뒤집혔어요."
      },
      {
        "en": "[Rarely] [does he miss] a deadline.",
        "ko": "그는 마감일을 놓치는 일이 거의 없다.",
        "note": "일반동사 miss를 도치할 땐 의문문처럼 조동사 does를 꺼내 'does + 주어 + 동사원형'으로 써요."
      }
    ]
  },
  {
    "id": "g27",
    "code": "UNIT 30",
    "group": "word",
    "title": "헷갈리는 부사: yet · still · hardly",
    "tag": "TOEIC Part 5",
    "summary": "뜻은 비슷하지만 쓰임이 다른 부사 짝이 반복해서 나옵니다. 문장이 긍정인지 부정인지, -ly가 붙으며 뜻이 바뀌는지로 구분합니다.",
    "formula": "already (긍정, 이미) · yet (부정·의문, 아직) · still (여전히)  /  hardly · barely (거의 ~않다, not과 함께 ✕)  /  hard / hardly · late / lately · near / nearly  /  too (긍정 끝) vs either (부정 끝)",
    "deepTheory": [
      {
        "head": "already, yet, still",
        "body": "already는 긍정문에서 \"이미\", yet은 부정문·의문문에서 \"아직\", still은 \"여전히\"입니다. have not p.p. yet, still haven't p.p.가 대표 형태입니다."
      },
      {
        "head": "hardly는 그 자체로 부정",
        "body": "hardly, barely, rarely, seldom은 이미 부정 의미라 not과 함께 쓰지 않습니다. hard(열심히) / hardly(거의 ~않다), late(늦게) / lately(최근에), near(가까이) / nearly(거의)처럼 -ly가 붙으면 뜻이 바뀝니다."
      },
      {
        "head": "almost와 most, too와 either",
        "body": "almost는 부사라 almost all처럼 all · every · 숫자를 거쳐 명사를 꾸밉니다. \"~도\"는 긍정문 끝에 too, 부정문 끝에 either를 씁니다."
      }
    ],
    "decisionSteps": [
      "빈칸 뒤 형태(형용사 / all · 숫자 / 동사)를 본다.",
      "문장이 긍정인지 부정인지 확인한다 (already ↔ yet, too ↔ either).",
      "-ly가 붙어 뜻이 바뀌는 부사(hardly, lately, nearly)인지 확인한다."
    ],
    "refTable": [
      [
        "already / yet / still",
        "이미 / 아직 / 여전히",
        "yet은 부정 · 의문"
      ],
      [
        "hardly / barely / rarely",
        "거의 ~않다",
        "not과 함께 쓰지 않음"
      ],
      [
        "hard / hardly",
        "열심히 / 거의 ~않다",
        "-ly로 뜻 변화"
      ],
      [
        "late / lately",
        "늦게 / 최근에",
        "lately는 현재완료와 자주"
      ],
      [
        "near / nearly, almost",
        "가까이 / 거의",
        "nearly 200 hours"
      ],
      [
        "too / either",
        "~도 (긍정) / ~도 (부정)",
        "문장 끝"
      ]
    ],
    "traps": [
      {
        "ok": "The report has not been finished yet.",
        "bad": "The report has not been finished already.",
        "why": "부정문에서 '아직 ~않다'를 나타낼 때는 already가 아니라 yet을 씁니다."
      },
      {
        "ok": "I can hardly hear you.",
        "bad": "I can't hardly hear you.",
        "why": "hardly 자체가 '거의 ~않다'라는 부정어이므로 can't와 함께 쓰면 이중 부정이 되어 틀려요."
      },
      {
        "ok": "He works hard every day.",
        "bad": "He works hardly every day.",
        "why": "hardly는 '거의 ~않다'라는 뜻이에요. '열심히'는 -ly가 없는 hard가 부사 형태입니다."
      }
    ],
    "linkedWords": [],
    "drills": [
      {
        "q": "The shipment has not arrived ______.",
        "opts": [
          "yet",
          "already",
          "still",
          "ever"
        ],
        "ans": "yet",
        "exp": "부정문 끝 \"아직\"은 yet입니다."
      },
      {
        "q": "Ms. Park has ______ finished the report, so you can review it now.",
        "opts": [
          "already",
          "yet",
          "still",
          "ever"
        ],
        "ans": "already",
        "exp": "긍정문 \"이미\"는 already입니다."
      },
      {
        "q": "The old printer is ______ working after ten years.",
        "opts": [
          "still",
          "yet",
          "already",
          "ever"
        ],
        "ans": "still",
        "exp": "\"여전히\" 작동한다는 뜻이라 still입니다."
      },
      {
        "q": "There was ______ anyone in the office on the holiday.",
        "opts": [
          "hardly",
          "hard",
          "almost",
          "nearly"
        ],
        "ans": "hardly",
        "exp": "\"거의 아무도 없었다\"는 hardly anyone입니다."
      },
      {
        "q": "The project took ______ 200 hours to complete.",
        "opts": [
          "nearly",
          "near",
          "nearest",
          "nearby"
        ],
        "ans": "nearly",
        "exp": "숫자 앞 \"거의\"는 nearly입니다. near는 \"가까이\"입니다."
      },
      {
        "q": "The new manager has been very busy ______.",
        "opts": [
          "lately",
          "late",
          "latest",
          "later"
        ],
        "ans": "lately",
        "exp": "현재완료와 어울리는 \"최근에\"는 lately입니다."
      },
      {
        "q": "Our team worked ______ to meet the deadline.",
        "opts": [
          "hard",
          "hardly",
          "harder than",
          "hardest"
        ],
        "ans": "hard",
        "exp": "\"열심히\"는 hard입니다. hardly는 \"거의 ~않다\"입니다."
      },
      {
        "q": "I don't like spicy food, and my sister doesn't ______.",
        "opts": [
          "either",
          "too",
          "neither",
          "also"
        ],
        "ans": "either",
        "exp": "부정문 끝 \"~도\"는 either입니다."
      },
      {
        "q": "______ all the seats were taken by 9 a.m.",
        "opts": [
          "Almost",
          "Most",
          "Much",
          "Mostly"
        ],
        "ans": "Almost",
        "exp": "all 앞에서 \"거의\"는 Almost입니다. Most는 all과 함께 쓰지 않습니다."
      },
      {
        "q": "The new model is ______ light that it fits in a pocket.",
        "opts": [
          "so",
          "such",
          "too",
          "very"
        ],
        "ans": "so",
        "exp": "형용사 + that 결과 구문이라 so입니다."
      },
      {
        "q": "Have you ______ been to the new branch office?",
        "opts": [
          "ever",
          "yet",
          "still",
          "already"
        ],
        "ans": "ever",
        "exp": "경험을 묻는 의문문에는 ever(지금까지 한 번이라도)를 씁니다."
      },
      {
        "q": "The order has ______ been shipped; it should arrive tomorrow.",
        "opts": [
          "already",
          "yet",
          "ever",
          "still"
        ],
        "ans": "already",
        "exp": "긍정문에서 '벌써, 이미'는 already입니다."
      },
      {
        "q": "The bus was ______ late this morning.",
        "opts": [
          "extremely",
          "lately",
          "latest",
          "lateness"
        ],
        "ans": "extremely",
        "exp": "형용사 late를 꾸미는 부사 extremely입니다. lately는 '최근에'라는 뜻입니다."
      },
      {
        "q": "The sales team has ______ reached its monthly target.",
        "opts": [
          "almost",
          "most",
          "much",
          "at most"
        ],
        "ans": "almost",
        "exp": "동사를 꾸며 '거의'를 뜻하는 부사 almost입니다."
      },
      {
        "q": "Mr. Lee is ______ in his office; he hasn't left yet.",
        "opts": [
          "still",
          "yet",
          "already",
          "ever"
        ],
        "ans": "still",
        "exp": "'아직도 (계속)'는 still입니다."
      },
      {
        "q": "The new rules apply ______ to full-time employees.",
        "opts": [
          "only",
          "alone",
          "lonely",
          "single"
        ],
        "ans": "only",
        "exp": "'~에만'을 뜻하는 부사 only입니다."
      },
      {
        "q": "We ______ ever receive complaints about our delivery service.",
        "opts": [
          "hardly",
          "hard",
          "harder",
          "hardest"
        ],
        "ans": "hardly",
        "exp": "hardly ever는 '거의 ~ 않다'입니다. hard는 '열심히'입니다."
      },
      {
        "q": "Ms. Choi speaks French, and she speaks German ______.",
        "opts": [
          "too",
          "either",
          "neither",
          "so"
        ],
        "ans": "too",
        "exp": "긍정문 끝의 '~도'는 too입니다. either는 부정문에 씁니다."
      },
      {
        "q": "We have ______ finished the first draft.",
        "opts": [
          "just",
          "yet",
          "ever",
          "still"
        ],
        "ans": "just",
        "exp": "현재완료와 함께 '방금'은 just입니다."
      },
      {
        "q": "The hotel is ______ expensive for our budget.",
        "opts": [
          "too",
          "so",
          "such",
          "very much"
        ],
        "ans": "too",
        "exp": "'예산에 비해 너무 비싼'은 too + 형용사 + for입니다."
      }
    ],
    "teacherIntro": "뜻이 비슷하거나 생긴 게 닮아서 한국인이 가장 자주 헷갈리는 부사들이에요. ① already(긍정문: 이미) vs yet(부정문·의문문: 아직), ② hard(열심히·단단히) vs hardly(거의 ~않다, 부정어!), 특히 hardly는 그 자체로 부정 뜻이라 not/can't와 같이 쓰면 이중 부정이 되어 틀려요.",
    "walkthrough": [
      {
        "en": "The report has [not] been finished [yet].",
        "ko": "그 보고서는 아직 끝나지 않았다.",
        "note": "부정문(not) 끝에서 '아직'이라고 말할 때는 already가 아니라 yet이 짝꿍이에요."
      },
      {
        "en": "He works [hard] every day.",
        "ko": "그는 매일 열심히 일한다.",
        "note": "hard 자체가 '열심히'라는 부사예요. hardly를 쓰면 '일을 거의 안 한다'로 정반대 뜻이 돼요!"
      }
    ]
  },
  {
    "id": "g29",
    "code": "UNIT 31",
    "group": "word",
    "title": "헷갈리는 형용사 짝",
    "tag": "TOEIC Part 5 어휘형 문법",
    "summary": "어근은 같지만 뜻이 다른 형용사 짝이 Part 5에 자주 나옵니다. 품사가 같으므로 꾸밈을 받는 명사와 뜻으로 골라야 합니다.",
    "formula": "considerable (상당한) / considerate (사려 깊은)  /  reliable (믿을 만한) / reliant (의존하는)  /  economic (경제의) / economical (절약되는)  /  successful (성공적인) / successive (연속적인)  /  respective (각각의) / respectful (공손한)",
    "deepTheory": [
      {
        "head": "사람의 태도인가, 양과 정도인가",
        "body": "considerate, respectful은 주로 사람의 태도를, considerable은 양이나 정도(a considerable amount)를 꾸밉니다."
      },
      {
        "head": "-ic와 -ical",
        "body": "economic은 \"경제의\"(economic growth), economical은 \"돈이 덜 드는\"(an economical car)입니다. historic(역사적으로 중요한) / historical(역사의)도 같은 짝입니다."
      },
      {
        "head": "-ive, -ible, -ful",
        "body": "successive는 \"연속된\", successful은 \"성공한\"입니다. sensitive(민감한) / sensible(분별 있는), comprehensive(포괄적인) / comprehensible(이해할 수 있는)도 단골입니다."
      }
    ],
    "decisionSteps": [
      "보기가 같은 어근의 형용사들인지 본다.",
      "꾸밈을 받는 명사가 사람인지, 양·정도인지, 사물인지 확인한다.",
      "짝의 뜻 차이를 떠올려 문맥에 맞는 쪽을 고른다."
    ],
    "refTable": [
      [
        "considerable / considerate",
        "상당한 / 사려 깊은",
        "a considerable amount"
      ],
      [
        "reliable / reliant",
        "믿을 만한 / 의존하는 (on)",
        "reliant on tourism"
      ],
      [
        "economic / economical",
        "경제의 / 절약되는",
        "economic growth"
      ],
      [
        "successful / successive",
        "성공적인 / 연속적인",
        "three successive years"
      ],
      [
        "respective / respectful",
        "각각의 / 공손한",
        "their respective offices"
      ],
      [
        "sensitive / sensible",
        "민감한 / 분별 있는",
        "sensitive information"
      ]
    ],
    "traps": [
      {
        "ok": "Sales rose for three successive years.",
        "bad": "Sales rose for three successful years.",
        "why": "three years(3년 연속)를 꾸밀 때는 '성공적인(successful)'이 아니라 '연속적인(successive)'이 맞아요."
      },
      {
        "ok": "This is an economical car.",
        "bad": "This is an economic car.",
        "why": "economic은 '경제의(경제학/정책)', economical은 '경제적인(가성비 좋고 절약되는)'이라는 뜻이에요."
      },
      {
        "ok": "It cost a considerable amount.",
        "bad": "It cost a considerate amount.",
        "why": "considerate는 '배려심 있는'이고, 금액·양이 '상당한'이라는 뜻은 considerable입니다."
      }
    ],
    "linkedWords": [],
    "drills": [
      {
        "q": "The renovation required a ______ amount of money.",
        "opts": [
          "considerable",
          "considerate",
          "considering",
          "consider"
        ],
        "ans": "considerable",
        "exp": "양(amount)을 꾸미는 \"상당한\"은 considerable입니다."
      },
      {
        "q": "Thank you for being so ______ of our needs.",
        "opts": [
          "considerate",
          "considerable",
          "consideration",
          "considered"
        ],
        "ans": "considerate",
        "exp": "사람의 태도 \"사려 깊은\"은 considerate입니다."
      },
      {
        "q": "We need a ______ supplier who always delivers on time.",
        "opts": [
          "reliable",
          "reliant",
          "reliance",
          "relying"
        ],
        "ans": "reliable",
        "exp": "\"믿을 만한\" 공급업체는 reliable입니다."
      },
      {
        "q": "The region is heavily ______ on tourism.",
        "opts": [
          "reliant",
          "reliable",
          "reliably",
          "rely"
        ],
        "ans": "reliant",
        "exp": "\"~에 의존하는\"은 be reliant on입니다."
      },
      {
        "q": "The government announced new ______ policies to boost growth.",
        "opts": [
          "economic",
          "economical",
          "economically",
          "economy"
        ],
        "ans": "economic",
        "exp": "\"경제\" 정책은 economic입니다."
      },
      {
        "q": "This compact car is very ______ to run.",
        "opts": [
          "economical",
          "economic",
          "economy",
          "economist"
        ],
        "ans": "economical",
        "exp": "\"유지비가 적게 드는\"은 economical입니다."
      },
      {
        "q": "The team won the championship for three ______ years.",
        "opts": [
          "successive",
          "successful",
          "success",
          "succeed"
        ],
        "ans": "successive",
        "exp": "\"3년 연속\"은 three successive years입니다."
      },
      {
        "q": "The candidates returned to their ______ offices after the meeting.",
        "opts": [
          "respective",
          "respectful",
          "respectable",
          "respecting"
        ],
        "ans": "respective",
        "exp": "\"각자의\" 사무실은 respective입니다."
      },
      {
        "q": "Please handle this ______ information with care.",
        "opts": [
          "sensitive",
          "sensible",
          "sense",
          "sensibly"
        ],
        "ans": "sensitive",
        "exp": "\"민감한\" 정보는 sensitive입니다."
      },
      {
        "q": "The manual is clear and ______ even for beginners.",
        "opts": [
          "comprehensible",
          "comprehensive",
          "comprehension",
          "comprehend"
        ],
        "ans": "comprehensible",
        "exp": "초보자도 \"이해할 수 있는\"이므로 comprehensible입니다."
      },
      {
        "q": "Our business is ______ on overseas suppliers.",
        "opts": [
          "dependent",
          "dependable",
          "depending",
          "dependence"
        ],
        "ans": "dependent",
        "exp": "be dependent on(~에 의존하는)입니다. dependable은 '믿을 수 있는'입니다."
      },
      {
        "q": "Please keep this information ______.",
        "opts": [
          "confidential",
          "confident",
          "confidence",
          "confidentially"
        ],
        "ans": "confidential",
        "exp": "'기밀의'는 confidential입니다. confident는 '자신 있는'입니다."
      },
      {
        "q": "Customers should be kept ______ about delays.",
        "opts": [
          "informed",
          "informative",
          "information",
          "inform"
        ],
        "ans": "informed",
        "exp": "keep + 사람 + informed(소식을 계속 알리다)입니다. informative는 '유익한'입니다."
      },
      {
        "q": "The new product received ______ reviews from critics.",
        "opts": [
          "favorable",
          "favorite",
          "favor",
          "favorably"
        ],
        "ans": "favorable",
        "exp": "'호의적인'은 favorable입니다. favorite는 '가장 좋아하는'입니다."
      },
      {
        "q": "The two candidates have ______ experience.",
        "opts": [
          "comparable",
          "comparative",
          "comparison",
          "compare"
        ],
        "ans": "comparable",
        "exp": "'비슷한, 견줄 만한'은 comparable입니다. comparative는 '비교의, 상대적인'입니다."
      },
      {
        "q": "The factory is located in an ______ area.",
        "opts": [
          "industrial",
          "industrious",
          "industry",
          "industrially"
        ],
        "ans": "industrial",
        "exp": "'산업의'는 industrial입니다. industrious는 '근면한'입니다."
      },
      {
        "q": "Regular exercise is ______ to your health.",
        "opts": [
          "beneficial",
          "beneficiary",
          "benefit",
          "beneficially"
        ],
        "ans": "beneficial",
        "exp": "'유익한'은 beneficial입니다. beneficiary는 '수혜자'라는 명사입니다."
      },
      {
        "q": "The results of the inspection were ______.",
        "opts": [
          "satisfactory",
          "satisfied",
          "satisfaction",
          "satisfy"
        ],
        "ans": "satisfactory",
        "exp": "결과가 '만족스러운'은 satisfactory입니다. satisfied는 사람이 '만족한'입니다."
      },
      {
        "q": "The new manager is ______ for hiring decisions.",
        "opts": [
          "responsible",
          "responsive",
          "responsibility",
          "responsibly"
        ],
        "ans": "responsible",
        "exp": "be responsible for(~을 책임지다)입니다. responsive는 '빠르게 반응하는'입니다."
      },
      {
        "q": "Please be ______ when handling the glass.",
        "opts": [
          "careful",
          "caring",
          "care",
          "carefully"
        ],
        "ans": "careful",
        "exp": "be동사 뒤 '조심하는'은 careful입니다. caring은 '배려하는'입니다."
      }
    ],
    "teacherIntro": "어근은 같은데 뒤에 붙는 어미(-ful/-ive, -ic/-ical, -able/-ate)에 따라 뜻이 완전히 달라지는 '쌍둥이 혼동 형용사'들이에요. 토익 Part 5 어휘 문제에서 매력적인 오답 보기로 매달 나오기 때문에, 헷갈리는 짝끼리 한국어 뉘앙스 차이를 정확히 비교해서 외워 두는 게 최고의 전략입니다.",
    "walkthrough": [
      {
        "en": "Sales rose for three [successive] years.",
        "ko": "매출이 3년 연속으로 상승했다.",
        "note": "successful은 '성공적인', successive는 '연속적인'! 3년 연속을 말할 땐 successive가 맞아요."
      },
      {
        "en": "It cost a [considerable] amount.",
        "ko": "그것은 상당한 비용이 들었다.",
        "note": "considerate는 '사려 깊은(사람 성격)', considerable은 '상당한(양·금액)'이에요."
      }
    ]
  }
];

export const GRAMMAR_UNIT_MAP = Object.fromEntries(GRAMMAR_UNITS.map((u) => [u.id, u]));

// TOEIC Part 5 출제 빈도를 반영한 단원별 가중치 (실전 모의 문항 뽑기용, 공개 기출 분석을 바탕으로 한 추정치)
export const GRAMMAR_UNIT_WEIGHTS = {
  g18: 6, g31: 3, g28: 2, g10: 2, g9: 2, g15: 2, g19: 1,
  g1: 1, g2: 1, g3: 1, g4: 1,
  g23: 2, g30: 1, g26: 2,
  g6: 1, g21: 1, g8: 2, g24: 1,
  g7: 2, g25: 2, g11: 2, g20: 1, g16: 1,
  g12: 1, g5: 1, g13: 1, g14: 2, g22: 1, g17: 1,
  g27: 1, g29: 2
};
export const GRAMMAR_PRACTICE_SIZE = 10;
export const GRAMMAR_MOCK_SEC_PER_ITEM = 20; // Part 5 권장 풀이 속도: 30문항 10분

export function grammarItemKey(unitId, idx) {
  return `${unitId}:${idx}`;
}

export function getGrammarItem(key) {
  const m = /^(g\d+):(\d+)$/.exec(String(key || ''));
  if (!m) return null;
  const unit = GRAMMAR_UNIT_MAP[m[1]];
  const idx = Number(m[2]);
  if (!unit || !unit.drills[idx]) return null;
  return { key: m[0], unit, idx, drill: unit.drills[idx] };
}

export function grammarTotalItems() {
  return GRAMMAR_UNITS.reduce((a, u) => a + u.drills.length, 0);
}

// ---------------------------------------------------------------------------
// 결정적 난수: 같은 시드면 같은 순서 (세트·보기 섞기를 새로고침해도 유지)
// ---------------------------------------------------------------------------
export function grammarSeedRandom(seedStr) {
  let h = 2166136261;
  const s = String(seedStr || 'vb');
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  let x = h >>> 0;
  return () => {
    x = (x + 0x6D2B79F5) >>> 0;
    let t = x;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function seededShuffle(arr, seedStr) {
  const rnd = grammarSeedRandom(seedStr);
  const out = arr.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** 보기 순서를 시드로 섞는다. 정답 위치를 외우지 못하게 세트마다 바뀐다. */
export function grammarShuffledOptions(drill, seedStr) {
  if (!drill || !Array.isArray(drill.opts)) return [];
  return seededShuffle(drill.opts, `${seedStr}|${drill.q}`);
}

// ---------------------------------------------------------------------------
// 문항별 풀이 기록: { [key]: { n: 시도, c: 정답, last: 마지막 풀이 ms, ok: 마지막 정답 여부 } }
// ---------------------------------------------------------------------------
export function normalizeGrammarStats(stats) {
  const out = {};
  if (!stats || typeof stats !== 'object') return out;
  Object.keys(stats).forEach((k) => {
    const v = stats[k];
    if (!getGrammarItem(k) || !v || typeof v !== 'object') return;
    const n = Math.max(0, Math.floor(Number(v.n) || 0));
    const c = Math.min(n, Math.max(0, Math.floor(Number(v.c) || 0)));
    if (!n) return;
    out[k] = { n, c, last: Number(v.last) > 0 ? Number(v.last) : 0, ok: Boolean(v.ok) };
  });
  return out;
}

export function recordGrammarAttempt(stats, key, isCorrect, nowMs = Date.now()) {
  const s = normalizeGrammarStats(stats);
  if (!getGrammarItem(key)) return s;
  const prev = s[key] || { n: 0, c: 0, last: 0, ok: false };
  s[key] = { n: prev.n + 1, c: prev.c + (isCorrect ? 1 : 0), last: nowMs, ok: Boolean(isCorrect) };
  return s;
}

/** v7 연습 기록(grammarDrillAnswers: {unitId: {idx: 고른 보기}})을 v8 문항 기록으로 옮긴다. */
export function migrateGrammarDrillAnswers(drillAnswers, stats) {
  const s = normalizeGrammarStats(stats);
  if (!drillAnswers || typeof drillAnswers !== 'object') return s;
  Object.keys(drillAnswers).forEach((uid) => {
    const unit = GRAMMAR_UNIT_MAP[uid];
    const ans = drillAnswers[uid];
    if (!unit || !ans || typeof ans !== 'object') return;
    Object.keys(ans).forEach((i) => {
      const key = grammarItemKey(uid, Number(i));
      const item = getGrammarItem(key);
      if (!item || s[key] || ans[i] == null) return;
      const ok = ans[i] === item.drill.ans;
      s[key] = { n: 1, c: ok ? 1 : 0, last: 0, ok };
    });
  });
  return s;
}

/** 단원 숙달도: 푼 문항, 마지막에 맞힌 문항(숙달), 전체 정답률 */
export function grammarUnitMastery(unit, stats) {
  const s = stats || {};
  let seen = 0, mastered = 0, n = 0, c = 0;
  unit.drills.forEach((d, i) => {
    const r = s[grammarItemKey(unit.id, i)];
    if (!r || !r.n) return;
    seen += 1;
    if (r.ok) mastered += 1;
    n += r.n;
    c += r.c;
  });
  const total = unit.drills.length;
  return { seen, mastered, total, attempts: n, correct: c, accuracy: n ? c / n : null, done: seen === total };
}

/** 단원별 진행 현황 (v7 호환): 푼 문항 / 맞힌 문항 / 전체 */
export function grammarUnitStats(unit, answers) {
  const a = answers || {};
  let answered = 0;
  let correct = 0;
  unit.drills.forEach((d, i) => {
    if (a[i] == null) return;
    answered += 1;
    if (a[i] === d.ans) correct += 1;
  });
  return { answered, correct, total: unit.drills.length, done: answered === unit.drills.length };
}

/**
 * 단원 연습 세트(기본 10문항): 처음 보는 문항 → 지난번에 틀린 문항 → 오래전에 푼 문항 순.
 * 같은 순위 안에서는 시드로 섞는다.
 */
export function pickGrammarPracticeSet(unit, stats, { size = GRAMMAR_PRACTICE_SIZE, seed = 'set', wrongOnly = false } = {}) {
  const s = stats || {};
  const rnd = grammarSeedRandom(`${unit.id}|${seed}`);
  const rows = unit.drills.map((d, i) => {
    const key = grammarItemKey(unit.id, i);
    const r = s[key];
    const tier = !r ? 0 : (!r.ok ? 1 : 2);
    return { key, tier, last: r ? r.last : 0, jitter: rnd() };
  }).filter((x) => !wrongOnly || x.tier === 1);
  rows.sort((a, b) => a.tier - b.tier || (a.tier === 2 ? a.last - b.last : 0) || a.jitter - b.jitter);
  return rows.slice(0, Math.max(1, size)).map((x) => x.key);
}

/** 단원별 진단: 정답률(최근 풀이 가중) + 숙달도 → 약한 단원부터 */
export function grammarDiagnosis(stats, { minAttempts = 3 } = {}) {
  const s = stats || {};
  const rows = GRAMMAR_UNITS.map((u) => {
    const m = grammarUnitMastery(u, s);
    const acc = m.accuracy;
    let level = 'new';
    if (m.attempts >= minAttempts) level = acc < 0.6 ? 'weak' : (acc < 0.85 ? 'ok' : 'strong');
    else if (m.attempts > 0) level = 'few';
    return { unitId: u.id, code: u.code, title: u.title, group: u.group, ...m, level };
  });
  const scored = rows.filter((r) => r.attempts >= minAttempts).sort((a, b) => a.accuracy - b.accuracy || b.attempts - a.attempts);
  return { units: rows, weakest: scored.filter((r) => r.level !== 'strong').slice(0, 3), attempted: rows.filter((r) => r.attempts > 0).length };
}

/**
 * 실전 Part 5 모의 세트: 토익 출제 비중(가중치) × 약점 보정으로 단원별 문항 수를 나누고
 * (최대 나머지 방식), 단원 안에서는 최근에 안 푼 문항 → 처음 보는 문항 → 틀린 문항 → 맞힌 문항 순으로 고른다.
 */
export function buildGrammarMockSet(stats, { size = 30, seed = 'mock', units = null, nowMs = Date.now() } = {}) {
  const s = stats || {};
  const pool = (Array.isArray(units) && units.length ? units : GRAMMAR_UNITS.map((u) => u.id)).filter((id) => GRAMMAR_UNIT_MAP[id]);
  if (!pool.length) return [];
  const rnd = grammarSeedRandom(`mock|${seed}`);
  const cap = (id) => GRAMMAR_UNIT_MAP[id].drills.length;
  const target = Math.min(Math.max(1, size), pool.reduce((a, id) => a + cap(id), 0));
  const weightOf = (uid) => {
    const m = grammarUnitMastery(GRAMMAR_UNIT_MAP[uid], s);
    const base = GRAMMAR_UNIT_WEIGHTS[uid] || 1;
    const weak = m.attempts >= 3 ? 1 + (1 - m.accuracy) : 1.2; // 덜 푼 단원·약한 단원을 조금 더
    return base * weak;
  };
  const w = Object.fromEntries(pool.map((id) => [id, weightOf(id)]));
  const quota = Object.fromEntries(pool.map((id) => [id, 0]));
  let left = target;
  // 상한(단원 문항 수)에 걸리면 남은 몫을 다른 단원에 다시 나눈다
  for (let guard = 0; left > 0 && guard < 10; guard++) {
    const open = pool.filter((id) => quota[id] < cap(id));
    if (!open.length) break;
    const W = open.reduce((a, id) => a + w[id], 0);
    const share = open.map((id) => {
      const exact = (left * w[id]) / W;
      return { id, floor: Math.min(Math.floor(exact), cap(id) - quota[id]), rem: exact - Math.floor(exact), tie: rnd() };
    });
    let given = 0;
    share.forEach((x) => { quota[x.id] += x.floor; given += x.floor; });
    left -= given;
    share.filter((x) => quota[x.id] < cap(x.id))
      .sort((a, b) => b.rem - a.rem || a.tie - b.tie)
      .slice(0, left)
      .forEach((x) => { quota[x.id] += 1; left -= 1; });
  }
  const keys = [];
  const recent = (k) => (s[k] && nowMs - s[k].last < 86400000 ? 1 : 0);
  const tier = (k) => (!s[k] ? 0 : (!s[k].ok ? 1 : 2));
  pool.forEach((uid) => {
    if (!quota[uid]) return;
    const cands = GRAMMAR_UNIT_MAP[uid].drills.map((d, i) => ({ k: grammarItemKey(uid, i), j: rnd() }));
    cands.sort((a, b) => recent(a.k) - recent(b.k) || tier(a.k) - tier(b.k) || a.j - b.j);
    cands.slice(0, quota[uid]).forEach((x) => keys.push(x.k));
  });
  return seededShuffle(keys, `order|${seed}`);
}

/** 세션 채점: 단원별 정답 수와 틀린 문항 */
export function gradeGrammarSession(keys, answers) {
  const a = answers || {};
  const byUnit = {};
  const wrongKeys = [];
  let correct = 0;
  let answered = 0;
  (keys || []).forEach((k, i) => {
    const it = getGrammarItem(k);
    if (!it) return;
    const u = byUnit[it.unit.id] || (byUnit[it.unit.id] = { unitId: it.unit.id, n: 0, c: 0 });
    u.n += 1;
    const chosen = a[i];
    if (chosen != null) answered += 1;
    if (chosen != null && chosen === it.drill.ans) { correct += 1; u.c += 1; }
    else wrongKeys.push(k);
  });
  const total = (keys || []).filter((k) => getGrammarItem(k)).length;
  return { total, answered, correct, score: total ? Math.round((correct / total) * 100) : 0, byUnit: Object.values(byUnit), wrongKeys };
}

/** 선생님 시험용 문항 스냅샷 (단어 시험과 같은 형식: itemId / wordId / qType / options / acceptableAnswers) */
export function buildGrammarExamItems(keys, seed = 'exam') {
  return (keys || []).map((k, idx) => {
    const it = getGrammarItem(k);
    if (!it) return null;
    return {
      itemId: `g-${idx + 1}-${it.key}`,
      wordId: it.key,
      qType: 'grammar',
      options: grammarShuffledOptions(it.drill, `${seed}|${idx}`),
      acceptableAnswers: [it.drill.ans],
      word: it.drill.q,
      meaning: `${it.unit.code} ${it.unit.title}`,
      unitId: it.unit.id,
      exp: it.drill.exp
    };
  }).filter(Boolean);
}

/** 선생님께 보내는 문법 학습 요약 (용량을 줄인 형태) */
export function grammarProgressSummary(stats, srs, nowMs = Date.now()) {
  const s = stats || {};
  const units = GRAMMAR_UNITS.map((u) => {
    const m = grammarUnitMastery(u, s);
    return m.attempts ? { u: u.id, n: m.attempts, c: m.correct, m: m.mastered, s: m.seen, t: m.total } : null;
  }).filter(Boolean);
  const counts = grammarReviewCounts(srs, nowMs);
  return { units, wrong: counts.wrong, due: counts.due, at: nowMs };
}

export function normalizeGrammarSrs(srs) {
  const s = srs && typeof srs === 'object' ? srs : {};
  return {
    cards: s.cards && typeof s.cards === 'object' ? s.cards : {},
    wrong: Array.isArray(s.wrong) ? s.wrong.filter((k) => getGrammarItem(k)) : []
  };
}

/**
 * 문법 문항 채점 결과를 FSRS 카드와 오답 목록에 반영한다.
 * 오답 → 등급 1(다시) + 오답 목록 추가, 정답 → 등급 3(앎) + 오답 목록에서 제거.
 */
export function recordGrammarAnswer(srs, key, isCorrect, nowMs = Date.now(), opts = {}) {
  const s = normalizeGrammarSrs(srs);
  if (!getGrammarItem(key)) return s;
  s.cards[key] = scheduleNextCard(s.cards[key], isCorrect ? 3 : 1, nowMs, opts);
  const at = s.wrong.indexOf(key);
  if (isCorrect && at >= 0) s.wrong.splice(at, 1);
  if (!isCorrect && at < 0) s.wrong.push(key);
  return s;
}

/** 복습 대기열: 아직 못 맞힌 오답 + FSRS 복습 시점이 된 문항 (중복 제거, 오답 먼저) */
export function grammarReviewQueue(srs, nowMs = Date.now()) {
  const s = normalizeGrammarSrs(srs);
  const out = [];
  const seen = new Set();
  const push = (k) => { if (!seen.has(k) && getGrammarItem(k)) { seen.add(k); out.push(k); } };
  s.wrong.forEach(push);
  Object.keys(s.cards)
    .filter((k) => Number.isFinite(s.cards[k] && s.cards[k].dueAt) && s.cards[k].dueAt <= nowMs)
    .sort((a, b) => s.cards[a].dueAt - s.cards[b].dueAt)
    .forEach(push);
  return out;
}

export function grammarReviewCounts(srs, nowMs = Date.now()) {
  const s = normalizeGrammarSrs(srs);
  const queue = grammarReviewQueue(s, nowMs);
  return { total: queue.length, wrong: s.wrong.length, due: queue.length - s.wrong.length };
}
