# VocaBridge V2 개인정보 · 운영 · 법률 사전 검토 체크리스트

> 주의: 이 문서는 정식 유료 출시 전 법률 전문가·운영자가 확인해야 할 항목 목록이며, 법률적 적법성 판정이 아닙니다.

- [ ] 개인정보 처리방침 및 서비스 이용약관 제정·게시
- [ ] 만 14세 미만 과외생 이용 시 법정대리인(보호자) 동의 절차 구현
- [ ] 개인정보 보관 기간 및 회원 탈퇴 시 즉시 파기(cascade delete) 검증
- [ ] 외부 위탁/국외 이전 고지(Supabase, Vercel/Netlify, Google Cloud TTS 등)
- [ ] PG사 계약 및 현금영수증·세금계산서·환불 정책 반영
- [ ] 오픈소스·데이터 출처 고지(`THIRD_PARTY_NOTICES.md`: ts-fsrs MIT, CMUdict BSD, ipa-dict MIT, Pretendard OFL 등)를 앱 안 정보 화면에도 둘지 결정, 교재 OCR 업로드 시 저작권 안내 문구 표시
- [ ] v8 학습 리포트 고지: 학생이 시험을 제출하면 학습량 요약(학습한 단어 수, 복습 대기 수, 문법 단원 코드별 정답 수 등 숫자만)이 선생님에게 함께 전달되고 `exam_results.progress_report`에 저장됨을 처리방침에 적기
