# Third-Party Notices

## ts-fsrs (FSRS-6 알고리즘 및 기본 파라미터)
- 출처: https://github.com/open-spaced-repetition/ts-fsrs
- 라이선스: MIT License — Copyright (c) 2022 Open Spaced Repetition
- 사용 위치: `shared/fsrs-engine.mjs` (tutor/student `index.html`의 `@vb-shared:fsrs-engine` 구간에 동일 코드 주입)
- 사용 범위: 망각 곡선, 안정도/난이도 갱신식, 단기(당일) 안정도식, 21개 기본 파라미터를 JavaScript로 재작성.

MIT License 전문:

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

## CMU Pronouncing Dictionary (발음기호 생성용 데이터)
- 출처: https://github.com/cmusphinx/cmudict
- 라이선스: BSD 2-Clause 형식 — Copyright (C) 1993-2015 Carnegie Mellon University
- 사용 위치: v8에서 예문을 새로 쓴 단어 1,006개의 발음기호. CMUdict의 ARPAbet 발음을 미국식 학습자용 IPA로 바꿔 `tutor/index.html`, `student/index.html`의 단어 데이터(`EXTRA_VOCAB_COMPACT`)에 넣었습니다. v11.8.4부터는 앱에 나오는 낱말의 발음을 뽑아 `media/pron/dict-v1.json`에 넣어 배포합니다. 사전에 없는 낱말의 발음은 eSpeak NG(GPL-3.0, 제작 도구로만 사용하고 배포하지 않음)로 만들었습니다.

라이선스 전문:

```text
Copyright (C) 1993-2015 Carnegie Mellon University. All rights reserved.

Redistribution and use in source and binary forms, with or without
modification, are permitted provided that the following conditions
are met:

1. Redistributions of source code must retain the above copyright
   notice, this list of conditions and the following disclaimer.
   The contents of this file are deemed to be source code.

2. Redistributions in binary form must reproduce the above copyright
   notice, this list of conditions and the following disclaimer in
   the documentation and/or other materials provided with the
   distribution.

This work was supported in part by funding from the Defense Advanced
Research Projects Agency, the Office of Naval Research and the National
Science Foundation of the United States of America, and by member
companies of the Carnegie Mellon Sphinx Speech Consortium. We acknowledge
the contributions of many volunteers to the expansion and improvement of
this dictionary.

THIS SOFTWARE IS PROVIDED BY CARNEGIE MELLON UNIVERSITY ``AS IS'' AND
ANY EXPRESSED OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO,
THE IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR
PURPOSE ARE DISCLAIMED.  IN NO EVENT SHALL CARNEGIE MELLON UNIVERSITY
NOR ITS EMPLOYEES BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL,
SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT
LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES; LOSS OF USE,
DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON ANY
THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT
(INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
```

## ipa-dict (기존 단어 발음기호 일부)
- 출처: https://github.com/open-dict-data/ipa-dict
- 라이선스: MIT License — Copyright (c) 2016 dohliam
- 사용 위치: v7.2까지의 단어 데이터에 들어 있던 발음기호 중 일부가 이 사전의 en_US 항목과 같습니다. v8에서 그대로 유지한 단어의 발음기호에 남아 있어 고지합니다.

라이선스 전문:

```text
The MIT License (MIT)

Copyright (c) 2016 dohliam

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## words/stemmer & words/metaphone (파생어 어간 추출 및 발음 유사 혼동 어휘 탐지)
- 출처: https://github.com/words/stemmer , https://github.com/words/metaphone
- 라이선스: MIT License — Copyright (c) 2014 Titus Wormer <tituswormer@gmail.com>
- 사용 위치: `shared/vocab-forms.mjs` (`vbPorterStem`, `vbMetaphone`, tutor/student `index.html`의 `@vb-shared:vocab-forms` 구간에 동일 코드 주입)
- 사용 범위: 토익 Part 5 품사별 파생어 대조표(`vbGroupWordFamilyByPos`) 및 LC/RC 발음·철자 혼동 어휘 탐지(`vbFindSmartConfusables`).

MIT License 전문:

```text
(The MIT License)

Copyright (c) 2014 Titus Wormer <tituswormer@gmail.com>

Permission is hereby granted, free of charge, to any person obtaining
a copy of this software and associated documentation files (the
'Software'), to deal in the Software without restriction, including
without limitation the rights to use, copy, modify, merge, publish,
distribute, sublicense, and/or sell copies of the Software, and to
permit persons to whom the Software is furnished to do so, subject to
the following conditions:

The above copyright notice and this permission notice shall be
included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED 'AS IS', WITHOUT WARRANTY OF ANY KIND,
EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT.
IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY
CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT,
TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE
SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
```

## 발음 채점과 음성 (v11.8.4)
Apache License 2.0 전문은 `media/pron/LICENSE-Apache-2.0.txt`에 있습니다.

| 이름 | 라이선스 | 쓰는 방식 |
|---|---|---|
| HuBERT-base 영어 음소 인식 (`Peacockery/hubert-base-phoneme-en`, Hugging Face) | Apache-2.0 | `media/pron/model-v1.part*`. **변경함**: ONNX로 바꾸고 4비트·8비트로 줄여 나눠 담음 |
| ONNX Runtime Web 1.31.1 | MIT (Copyright Microsoft Corporation) | `media/pron/ort.js`, `ort-wasm-simd-threaded.wasm` |
| Kokoro-82M (`hexgrad/Kokoro-82M`), 목소리 af_heart | Apache-2.0 | 이 모델로 만든 음성 파일을 `media/audio/v1/`에 배포. 모델은 배포하지 않음 |
| speechocean762 | CC BY 4.0 | 채점 정확도 검증에만 사용. 배포하지 않음 |

## 듣기 탭
- **listening-trainer** (https://github.com/lmfresneda/listening-trainer), MIT License, Copyright (c) 2026 Luis Miguel. `lib.js`의 낱말 다듬기, 줄임말 풀기, 글자 차이 계산을 고쳐 `shared/listen.mjs`의 받아쓰기 채점(`vbLcNorm`, `vbLcWords`, `vbLcGap`, `vbLcGrade`)에 썼습니다. MIT License 전문은 이 문서 맨 위 ts-fsrs 항목과 같습니다.
- **Kokoro-82M** (Apache-2.0), 목소리 af_heart, am_michael, bf_emma, bm_george. 이 모델로 만든 음성 파일을 `media/audio/v1/`에 배포합니다. 모델은 배포하지 않습니다.
- 음성 제작과 검사에만 쓰고 배포하지 않는 도구: kokoro-onnx(MIT), sherpa-onnx(Apache-2.0), Whisper small.en(MIT).
- **Part 1 사진** (`media/lc/`): 위키미디어 공용의 자유 이용 사진입니다. 2026-12-26에 각 파일 페이지에서 라이선스를 읽어 확인했고, 크기를 줄이고 가장자리만 잘랐습니다.

| 파일 | 원본 | 찍은 이 | 라이선스 |
|---|---|---|---|
| `p1-01.jpg` | [Large meeting room (Unsplash)](https://commons.wikimedia.org/wiki/File:Large_meeting_room_%28Unsplash%29.jpg) | Breather | CC0 1.0 |
| `p1-02.jpg` | [Discussing business strategy (Unsplash)](https://commons.wikimedia.org/wiki/File:Discussing_business_strategy_%28Unsplash%29.jpg) | rawpixel.com | CC0 1.0 |
| `p1-03.jpg` | [Backpacker waiting for the train (Unsplash)](https://commons.wikimedia.org/wiki/File:Backpacker_waiting_for_the_train_%28Unsplash%29.jpg) | Clem Onojeghuo | CC0 1.0 |
| `p1-04.jpg` | [FEMA - 37931 - Meals Ready to Eat being moved by fork lift in a Texas warehouse](https://commons.wikimedia.org/wiki/File:FEMA_-_37931_-_Meals_Ready_to_Eat_being_moved_by_fork_lift_in_a_Texas_warehouse.jpg) | Patsy Lynch / FEMA | 공공 영역(미국 연방정부 저작물) |
| `p1-05.jpg` | [Barista pouring coffee (Unsplash)](https://commons.wikimedia.org/wiki/File:Barista_pouring_coffee_%28Unsplash%29.jpg) | James Sutton | CC0 1.0 |
| `p1-06.jpg` | [Array of Bikes (Unsplash)](https://commons.wikimedia.org/wiki/File:Array_of_Bikes_%28Unsplash%29.jpg) | Natthakit Khamso | CC0 1.0 |

- 문항, 해석, 해설은 VocaBridge용으로 새로 썼습니다. 토익 기출이나 시판 교재의 문장, 사진, 음성을 옮기지 않았습니다.

## 빌드 도구 · 외부 라이브러리
| 이름 | 라이선스 | 쓰는 방식 |
|---|---|---|
| Tailwind CSS 3.4.17 | MIT | `npm run build` 때 CSS로 컴파일해 HTML에 넣음. 컴파일된 CSS 첫 줄에 라이선스 표기(`/*! tailwindcss v3.4.17 \| MIT License */`)가 남음 |
| Pretendard 1.3.9 | SIL Open Font License 1.1 | jsDelivr CDN에서 웹폰트로 불러옴 (글꼴 파일 재배포 없음) |
| Lucide 0.460.0 | ISC | unpkg CDN에서 아이콘 스크립트로 불러옴 |
| PeerJS 1.5.4 | MIT | unpkg CDN (실시간 방 연결) |
| Chart.js 4.4.1 | MIT | jsDelivr CDN (선생님 앱 그래프) |
| Tesseract.js 5.1.1 | Apache-2.0 | jsDelivr CDN (선생님 앱 교재 사진 OCR, 사용할 때만 불러옴) |

## v8 콘텐츠
- v8에서 추가한 문법 문항·해설(326문항)과 새로 쓴 단어 예문·해석·짝꿍 표현(1,006단어)은 VocaBridge용으로 직접 작성했습니다. 토익 기출 문항이나 시판 교재 문장을 옮기지 않았습니다.

## 아이디어만 참고 (코드 미사용)
| 프로젝트 | 라이선스 | 참고한 아이디어 |
|---|---|---|
| RealKai42/qwerty-learner | GPL-3.0 | 글자 단위 실시간 타이핑 피드백 → 자체 구현한 받아쓰기 트레이너 |
| ankitects/anki | AGPL-3.0 등 | 평가 버튼 위 다음 간격 표시, 1~4 단축키, leech(반복 망각) 개념 |
| designfuchen/word-atlas | MIT | 어휘 앱에 FSRS 복습을 결합하는 구성 |
| zsh-eng/spaced | 미확인 (코드 미사용) | v6: 잘못 누른 평가를 되돌리는 undo(일정까지 원복) |
| ScreensDesign "Flashcard answer reveal & self-grading UX" 글 | 웹 문서 | v6: 뜻 확인과 평가를 분리, 평가 버튼 위치 고정, 간격 표시, 건너뛰기는 평가로 기록하지 않음 |

GPL/AGPL 프로젝트의 코드는 복사하지 않았습니다(라이선스 전염 방지).
