# 듣기 탭 (토익 LC Part 1~4)

## 구성
| 파일 | 하는 일 |
|---|---|
| `shared/listen.mjs`, `.css` | 듣기 탭 화면과 채점. 학생 앱에만 들어간다. 버튼과 카드는 단어 탭의 것(`vb-wh`, `vb-wl`)을 쓴다 |
| `shared/lc-pack.json` | 문항 자료. `npm run sync`가 `student/data/`로 복사한다 |
| `media/audio/v1/*.mp3` | 문장마다 하나씩 미리 만든 음성. 단어 음성과 같은 폴더, 같은 목록(`list.json`)을 쓴다 |
| `media/lc/*.jpg` | Part 1 사진. 출처는 문항의 `credit` |
| `scripts/listening/gen.py` | 음성을 만들고 목록과 발음 사전을 채운다 |
| `scripts/listening/check.py` | 만든 음성을 받아쓰기 모델로 다시 들어 글과 다른 문장을 찾는다 |

## 학습 순서
1. 듣고 고르기: Part 1·2는 글자 없이 A, B, C만 보인다. Part 3·4는 시험지처럼 문항을 먼저 보여 준다. '모름'은 놓친 것으로 본다.
2. 빈칸 받아쓰기: 자료에서 `[대괄호]`로 표시한 말만 비운다. Part 3·4는 핵심 문장에만 표시한다(문제마다 1~3문장).
3. 따라 말하기: 발음 채점기(`pron-ui`)를 그대로 쓴다. 건너뛸 수 있다.

답이 틀렸거나 받아쓰기에서 놓친 문제는 '다시 듣기'에 모이고, 다시 할 때 모두 맞으면 빠진다. 철자만 틀린 것은 들은 것으로 본다.

## 자료 규칙
- 보기의 첫째가 늘 정답이다. 화면에서는 풀 때마다 순서를 섞는다. 그래서 해설에 A, B 같은 글자를 쓰지 않는다.
- Part 1·2의 오답에는 틀린 까닭(`why`)을, Part 3·4는 문항에 근거(`why`)를 적는다.
- `words`에는 앱에 있는 단어만 적는다. 숫자는 영어 낱말로 쓴다(발음 채점이 숫자를 읽지 못한다).
- 목소리: `af_heart`, `am_michael`은 미국식, `bf_emma`, `bm_george`는 영국식.

## 문항을 더할 때
`shared/lc-pack.json`을 고친 뒤 `gen.py` → `check.py` → `npm run sync` → `npm test`. `tests/unit/listen.test.mjs`가 음성, 발음 사전, 단어, 정답 구성을 검사한다. 이미 배포한 문장을 다시 녹음할 때는 `vbLcClip`과 `gen.py`의 `lc1`을 올려 새 이름으로 만든다(음성 파일은 기기에 1년 저장된다).
