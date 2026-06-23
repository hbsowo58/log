# App 개요

## 목적
API 별 Request, Response의 Timestamp가 적힌 로그파일을 다운로드 후,
raw data도 볼 수 있고, 통계 및 차트를 통해 Latency를 분석할 수 있는 App

## 기술 스택
- TypeScript
- React
- Vite
- Web App

## 로그파일 예시
- 예시 1: https://raw.githubusercontent.com/uoio8090/api_log/main/api_signal1.log
- 예시 2: https://raw.githubusercontent.com/uoio8090/api_log/main/api_signal2.log

## 문서
- [docs/PRD.md](docs/PRD.md) — 요구사항 정의서
- [docs/DETAIL_SPEC.md](docs/DETAIL_SPEC.md) — 상세 설계 문서
- [docs/PHASES/PHASE1.md](docs/PHASES/PHASE1.md) — UI 기본 화면 구성
- [docs/PHASES/PHASE2.md](docs/PHASES/PHASE2.md) — 로그 파일 다운로드 및 미리보기
- [docs/PHASES/PHASE3.md](docs/PHASES/PHASE3.md) — Raw 데이터 표 출력
- [docs/PHASES/PHASE4.md](docs/PHASES/PHASE4.md) — Latency 통계 출력
- [docs/PHASES/PHASE5.md](docs/PHASES/PHASE5.md) — Latency 분석 차트 시각화
- [docs/compound-log.md](docs/compound-log.md) — 에이전트 실행 결과 누적 로그 (반복 실수 방지용, compound 에이전트가 기록)

## 가이드라인
- [karpathy-guidelines.md](karpathy-guidelines.md) 의 모든 항목을 반드시 준수한다

## 규칙
- 사용자가 지시한 것 외에는 아무것도 하지 않는다
- 개발 완료 후 App을 자동으로 실행하지 않는다 (사용자가 직접 실행)
- 사용자는 비개발자이므로 지시가 모호하더라도 의도를 스스로 파악하여 질문 없이 진행한다
