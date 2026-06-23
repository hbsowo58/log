# Compound Log — 에이전트 실행 결과 누적 기록

---
date: 2026-06-23
tags: [review]
category: [pattern]
count: 1
---
### disabled 버튼에 cursor:not-allowed 인라인 스타일 적용 시 브라우저 무효화 위험
- **발생 위치**: `src/App.tsx:61-88`
- **내용**: `disabled` 속성이 붙은 `<button>`에 인라인 스타일로 `cursor: 'not-allowed'`를 직접 지정하고 있으나, 브라우저는 disabled 요소에 `pointer-events: none`을 적용하여 cursor 스타일이 실제로 반영되지 않을 수 있다.
- **원인**: disabled 상태의 버튼에 커서 스타일을 주는 관용 패턴을 그대로 사용했으나 브라우저 동작 차이를 고려하지 않음.
- **대응**: 래퍼 `div`나 `span`에 `cursor: not-allowed`를 적용하고 내부 버튼에는 `pointer-events: none`만 유지하는 패턴을 사용한다.

---
date: 2026-06-23
tags: [review]
category: [pattern]
count: 1
---
### uncontrolled input 방치 — 이후 Phase에서 controlled 전환 부채 발생
- **발생 위치**: `src/App.tsx:40-52`
- **내용**: URL 입력창이 `value`/`onChange` 없이 uncontrolled input으로 방치되어 있다. Phase 1 기준은 충족하나 Phase 2에서 핸들러를 추가할 때 controlled input 전환이 강제됨.
- **원인**: Phase 1 범위 내 동작만 충족하면 된다는 판단으로 상태 관리 초기화를 미룸.
- **대응**: 초기 구현 시점에 `useState`로 input 값을 controlled 상태로 선언해 두고 시작한다. 빈 핸들러라도 연결해 놓으면 다음 Phase 비용이 줄어든다.

---
date: 2026-06-23
tags: [review]
category: [pattern]
count: 1
---
### 통계 카드 그리드 고정 4열 — 반응형 미대응
- **발생 위치**: `src/App.tsx:107-140`
- **내용**: `gridTemplateColumns: 'repeat(4, 1fr)'` 고정 4열로 인해 좁은 뷰포트(모바일/태블릿)에서 카드가 넘쳐흐르거나 매우 좁게 표시될 수 있다.
- **원인**: Phase 1 범위에서는 반응형 요구사항이 명시되지 않아 단순 고정 열로 구현.
- **대응**: 반응형이 필요한 그리드는 초기부터 `repeat(auto-fit, minmax(160px, 1fr))` 패턴을 사용하거나, 추후 Phase에서 미디어 쿼리 추가를 일정에 포함시킨다.

---
date: 2026-06-23
tags: [review]
category: [pattern]
count: 1
---
### Non-null assertion(!) 사용 — index.html 변경 시 런타임 충돌 위험
- **발생 위치**: `src/main.tsx:5`
- **내용**: `document.getElementById('root')!`에서 non-null assertion을 사용. `index.html`이 실수로 변경될 경우 null 체크 없이 런타임 충돌 발생.
- **원인**: Vite 기본 템플릿 코드를 그대로 사용.
- **대응**: `const root = document.getElementById('root'); if (!root) throw new Error('root element not found');` 형태로 명시적 null 체크를 추가한다.

---
date: 2026-06-23
tags: [review]
category: [pattern]
count: 2
---
### localeCompare로 ISO 8601 문자열 정렬 — 로케일 환경 의존성
- **발생 위치**: `src/App.tsx:41` (Phase 2, Phase 3 모두 동일 패턴 반복)
- **내용**: `entries.sort((a, b) => a.requestTime.localeCompare(b.requestTime))`를 사용해 타임스탬프 문자열을 정렬하고 있다. ISO 8601 형식은 사전순과 시간순이 일치하므로 현재는 동작하지만 `localeCompare`는 로케일 환경에 따라 결과가 달라질 수 있다.
- **원인**: 문자열 비교 메서드를 문자열 정렬 목적으로 선택할 때 로케일 독립성을 고려하지 않음. Phase가 바뀌어도 동일 파일의 동일 패턴이 수정되지 않은 채 유지됨.
- **대응**: ISO 8601 타임스탬프 정렬에는 `new Date(a.requestTime).getTime() - new Date(b.requestTime).getTime()` 숫자 비교를 사용한다. 이전 Phase 리뷰에서 지적된 사항은 다음 Phase 코딩 전에 반드시 선수 수정한다.

---
date: 2026-06-23
tags: [review]
category: [pattern]
count: 2
---
### React key에 id+requestTime 조합 사용 — id 재사용 시 key 충돌 위험
- **발생 위치**: `src/App.tsx:405` (Phase 2), `src/App.tsx:672` (Phase 3)
- **내용**: `key={entry.id + entry.requestTime}`를 사용하고 있다. 로그 파일에서 id(`api-0118` 등)가 재사용되는 패턴이 존재하며 requestTime이 같은 경우 key가 충돌하여 React 렌더링 경고 및 DOM 불일치가 발생할 수 있다. Phase 3에서도 동일 패턴이 반복됨.
- **원인**: 로그 엔트리에 고유 식별자가 없어 기존 필드를 조합하여 key를 생성하는 방식을 선택. 이전 리뷰 지적 사항이 다음 Phase에서도 수정되지 않고 전달됨.
- **대응**: 파싱 시점에 배열 인덱스를 `uid` 필드로 부여하거나, 렌더 시점에 절대 인덱스 `(page-1)*PAGE_SIZE + i`를 key로 사용한다. 이전 Phase 리뷰에서 지적된 항목은 다음 Phase 코딩 착수 전 반드시 수정한다.

---
date: 2026-06-23
tags: [review]
category: [pattern]
count: 1
---
### CORS 오류와 잘못된 URL을 동일 오류 메시지로 처리
- **발생 위치**: `src/App.tsx:81-88`
- **내용**: `TypeError`(네트워크/CORS 오류)와 일반 HTTP 오류를 모두 "잘못된 URL이거나 네트워크 오류입니다."로 표시한다. CORS 차단 상황에서 사용자가 URL이 잘못된 것으로 오해할 수 있다.
- **원인**: catch 블록에서 오류 유형을 구분하지 않고 단일 메시지를 사용.
- **대응**: `if (err instanceof TypeError)` 분기로 CORS/네트워크 오류와 HTTP 상태 오류를 구분하여 각각 다른 안내 메시지를 표시한다.

---
date: 2026-06-23
tags: [review]
category: [pattern]
count: 1
---
### 페이지네이션 totalPages > 1 조건부 렌더 — 데이터 정확히 30건일 때 페이지 번호 숨김
- **발생 위치**: `src/App.tsx:721`
- **내용**: `{totalPages > 1 && (...)}` 조건으로 페이지네이션 전체를 숨기므로, 데이터가 정확히 30건(PAGE_SIZE)이면 "1 / 1" 페이지 번호도 렌더되지 않는다. 이전/다음 버튼은 불필요하더라도 현재 페이지 표시는 일관성을 위해 항상 보여야 한다.
- **원인**: 단일 페이지일 때 네비게이션 자체가 불필요하다는 판단으로 블록 전체를 조건부 처리.
- **대응**: 페이지 번호 표시(`X / Y`)는 `logEntries.length > 0`이면 항상 렌더하고, 이전/다음 버튼만 `totalPages > 1`일 때 표시하도록 분리한다.

---
date: 2026-06-23
tags: [review]
category: [logic-error]
count: 1
---
### SVG 툴팁 좌표 역산 로직이 X/Y 비대칭 구조 — 가독성·유지보수 저하
- **발생 위치**: `src/App.tsx:128-131`
- **내용**: 툴팁 화면 좌표 계산 시 X축에는 `scaleX`로 나눈 후 `rect.left`를 더하고, Y축에는 `scaleY`로 나눠 SVG 내 좌표를 얻는 방식이 비대칭이다. 동작은 맞으나 X와 Y 로직이 다른 패턴으로 혼동을 유발한다.
- **원인**: SVG viewBox 좌표 → 화면 픽셀 좌표 변환을 인라인으로 처리하면서 X/Y 각각 다른 변환 단계를 적용.
- **대응**: `svgToScreen(x, y, rect, viewBox)` 헬퍼 함수로 분리하여 X/Y를 동일 변환 식으로 처리한다.

---
date: 2026-06-23
tags: [review]
category: [pattern]
count: 1
---
### 정규식 [\w-]+ 으로 id 파싱 — 로그 포맷 변경 시 묵시적 파싱 실패
- **발생 위치**: `src/App.tsx:15`
- **내용**: `/id=([\w-]+)/` 정규식은 `[A-Za-z0-9_-]` 문자만 매칭한다. id에 점(`.`), 슬래시(`/`), 공백 등이 포함된 로그 포맷이 들어오면 id가 잘려서 파싱되거나 매칭 실패해도 오류 없이 조용히 무시된다.
- **원인**: 현재 예시 로그(`api-0092` 형식)에만 맞춰 정규식을 설계하고 예외 케이스를 고려하지 않음.
- **대응**: 파싱 실패 행을 별도 카운터로 집계하고, 일정 비율 이상 실패 시 경고 메시지를 표시한다. 정규식은 `id=(\S+)` 처럼 공백 이외 문자를 허용하는 더 넓은 패턴을 우선 적용하고 포맷 문서로 제약한다.

---
date: 2026-06-23
tags: [review]
category: [pattern]
count: 1
---
### isReady를 logEntries.length > 0으로 판단 — 파싱 결과 0건 정상 파일에서 버튼 영구 비활성화
- **발생 위치**: `src/App.tsx:94`
- **내용**: `isReady`가 `logEntries.length > 0`으로 정의되어, REQUEST만 있고 RESPONSE가 없는 파일처럼 파싱 결과가 0건인 정상 파일을 다운로드해도 Raw 데이터/분석 버튼이 영구 비활성화 상태로 남는다.
- **원인**: 파일 다운로드 성공 여부와 파싱 결과 유무를 단일 조건으로 묶음.
- **대응**: 파일 다운로드 성공 여부를 별도 `isDownloaded` 상태로 관리하고 `isReady`는 `isDownloaded`를 기준으로 하거나, 파싱 결과가 0건일 때 별도 안내 메시지를 표시한다.

---
date: 2026-06-23
tags: [review]
category: [logic-error]
count: 1
---
### 파싱 단계와 통계 단계에 중복 필터 존재 — 책임 레이어 불명확으로 수정 시 동작 분리 위험
- **발생 위치**: `C:/Users/SSAFY/Desktop/새 폴더 (3)/src/App.tsx:31` (파싱), `App.tsx` stats 계산부 (validEntries)
- **내용**: `parseLog`에서 `latencyMs <= 0`으로 이미 제외한 항목을 stats 계산에서 다시 `e.latencyMs > 0`으로 재필터링한다. 현재 결과는 동일하나 두 필터 중 하나만 수정하면 동작이 분리되어 버그 추적이 어려워진다.
- **원인**: 리뷰 지적 사항을 반영해 유효성 검증 레이어를 추가했으나 기존 필터를 제거하지 않고 양쪽 모두 유지하여 중복 발생.
- **대응**: 필터링 책임을 파싱 단계 또는 통계 단계 중 하나로 단일화한다. 파싱 단계에서 유효한 엔트리만 반환하도록 결정했다면 stats 계산에서의 재필터링을 제거한다.

---
date: 2026-06-23
tags: [review]
category: [missing-impl]
count: 1
---
### stats === null 상태에서 showAnalysis true일 때 침묵 실패 — 사용자 피드백 없음
- **발생 위치**: `C:/Users/SSAFY/Desktop/새 폴더 (3)/src/App.tsx:541`
- **내용**: `showAnalysis && stats` 조건으로 분석 영역을 렌더하므로, 유효한 REQUEST/RESPONSE 쌍이 없는 파일에서 "분석하기" 버튼을 눌러도 아무것도 표시되지 않고 사용자 안내 메시지가 없다. 기능이 침묵 실패(silent failure)한다.
- **원인**: 정상 케이스(stats non-null)만 고려하여 구현하고 예외 케이스(stats null) 시 UI 피드백을 추가하지 않음.
- **대응**: `showAnalysis && !stats` 조건에서 "분석 가능한 데이터가 없습니다" 안내 메시지를 렌더한다.

---
date: 2026-06-23
tags: [review]
category: [logic-error]
count: 1
---
### Raw 표 헤더 총 건수와 통계 카드 총 건수 기준 불일치 — 동일 레이블에 다른 값 표시
- **발생 위치**: `C:/Users/SSAFY/Desktop/새 폴더 (3)/src/App.tsx:658` (Raw 표), `App.tsx:630-633` (통계 카드)
- **내용**: Raw 표 헤더는 `logEntries.length`(파싱 전체 건수), 통계 카드는 `validEntries.length`(음수/NaN 제거 후 건수)를 사용한다. 두 값이 다를 경우 동일 레이블 "총 건수"에 서로 다른 숫자가 표시되어 사용자 혼란을 유발한다.
- **원인**: 두 건수의 의미 차이(전체 파싱 vs 유효 필터링)를 레이블로 구분하지 않고 모두 "총 건수"로 표기.
- **대응**: Raw 표에는 "전체 파싱 건수", 통계 카드에는 "유효 분석 건수" 등 의미를 구분하는 레이블을 사용하거나, 필터링 기준을 통일하여 동일한 값이 표시되도록 한다.

---
date: 2026-06-23
tags: [review]
category: [pattern]
count: 2
---
### disabled 버튼에 HTML disabled 속성 없이 cursor:not-allowed 인라인 스타일만 적용 — 클릭 차단 미작동
- **발생 위치**: `C:/Users/SSAFY/Desktop/새 폴더 (3)/src/App.tsx:449-451` (Phase 4), `src/App.tsx:61-88` (Phase 1, 기존 기록)
- **내용**: `loading` 상태에서 버튼에 `cursor: 'not-allowed'` 인라인 스타일만 설정하고 HTML `disabled` 속성이 없어 실제 클릭이 차단되지 않는다. `handleDownload` 핸들러에 `loading` 중 조기 반환 가드도 없어 로딩 중 중복 fetch 요청이 병렬 실행될 수 있다.
- **원인**: Phase 1에서 지적된 동일 패턴이 Phase 4에서도 반복됨. 이전 리뷰 지적 사항이 코딩 착수 전에 선수 수정되지 않음.
- **대응**: `loading` 상태일 때 버튼에 `disabled` 속성을 부여하거나 핸들러 최상단에 `if (loading) return;` 가드를 추가한다. 이전 Phase 리뷰에서 지적된 항목은 다음 Phase 코딩 착수 전 반드시 수정한다.

---
date: 2026-06-23
tags: [review]
category: [pattern]
count: 2
---
### Non-null assertion(!) 미수정 — Phase 간 누적 지적 사항 미반영
- **발생 위치**: `C:/Users/SSAFY/Desktop/새 폴더 (3)/src/main.tsx:5` (Phase 1 최초 지적, Phase 4 기준 미수정)
- **내용**: `document.getElementById('root')!` non-null assertion이 Phase 1 리뷰에서 지적되었으나 Phase 4 리뷰 시점에도 수정되지 않은 상태로 유지됨.
- **원인**: 이전 Phase 리뷰 지적 사항이 다음 Phase 코딩 착수 전 선수 수정 목록으로 관리되지 않아 누락됨.
- **대응**: Phase 전환 시점에 compound-log의 미수정 BLOCKING·NIT 항목을 점검하고 선수 수정한 뒤 신규 Phase 구현을 시작하는 체크리스트를 도입한다.

---
date: 2026-06-23
tags: [review]
category: [pattern]
count: 1
---
### 툴팁 Latency 표시에 formatMs 미적용 — 카드/Y축과 단위 불일치
- **발생 위치**: `C:/Users/SSAFY/Desktop/새 폴더 (3)/src/App.tsx:300-303`
- **내용**: 차트 툴팁에서 Latency를 `{tooltip.latencyMs.toLocaleString()} ms`로 항상 ms 단위로만 표시한다. 통계 카드와 Y축 눈금은 1000ms 이상이면 `s` 단위로 전환하는 `formatMs`/`formatLatency`를 사용하므로 동일 값이 툴팁에서는 "4999 ms", 카드에서는 "5.00 s"로 다르게 표시된다.
- **원인**: 툴팁 구현 시 단위 변환 함수 적용을 누락함.
- **대응**: 툴팁 Latency 표시에도 `formatMs(tooltip.latencyMs)`를 적용하여 카드·Y축과 단위 표기를 통일한다.

---
date: 2026-06-23
tags: [review, verify]
category: [pattern]
count: 1
---
### 리뷰 BLOCKING 3개 존재 상태에서 verify PASS 판정 — 리뷰·검증 기준 불일치
- **발생 위치**: Phase 4 실행 (review 에이전트, verify 에이전트)
- **내용**: 리뷰 에이전트가 BLOCKING 3개(중복 필터, 침묵 실패, 건수 불일치)를 지적하며 FAIL 판정을 내렸으나, verify 에이전트는 PHASE4.md 완료 기준 7항목을 기능 동작 관점에서 모두 O로 체크하여 PASS 판정을 내렸다. Phase 최종 결과는 FAIL임에도 검증이 PASS로 기록되어 두 에이전트의 판정 기준이 충돌한다.
- **원인**: verify 에이전트가 코드 품질(리뷰 BLOCKING) 항목은 검증 대상에서 제외하고 사용자 가시 기능 동작만 확인하는 범위로 실행되었다. 리뷰 BLOCKING이 verify 기준에 명시적으로 포함되지 않음.
- **대응**: verify 에이전트 실행 전 리뷰 BLOCKING이 0인지 선행 확인하는 단계를 추가하거나, verify 체크리스트에 "리뷰 BLOCKING 0건" 항목을 포함시켜 리뷰 실패 상태에서 PASS 판정이 나오지 않도록 한다.

---
date: 2026-06-23
tags: [review]
category: [pattern]
count: 3
---
### Non-null assertion(!) 미수정 — Phase 간 누적 지적 사항 미반영 (Phase 5 기준 3회 연속)
- **발생 위치**: `C:/Users/SSAFY/Desktop/새 폴더 (3)/src/main.tsx:5` (Phase 1 최초 지적, Phase 4, Phase 5 기준 연속 미수정)
- **내용**: `document.getElementById('root')!` non-null assertion이 Phase 1 리뷰에서 최초 지적된 이후 Phase 4, Phase 5 리뷰 시점에도 동일하게 수정되지 않은 상태로 유지됨. 3회 연속 미수정.
- **원인**: Phase 전환 체크리스트가 부재하여 이전 Phase 리뷰 NIT·BLOCKING 지적 사항이 다음 Phase 착수 전 선수 수정 목록에 포함되지 않음.
- **대응**: 다음 Phase 착수 전 compound-log의 미수정 반복 항목을 반드시 먼저 수정한다. `const root = document.getElementById('root'); if (!root) throw new Error('root element not found');` 형태로 교체한다.

---
date: 2026-06-23
tags: [review]
category: [pattern]
count: 2
---
### disabled 버튼 cursor:not-allowed 패턴 — Phase 5에서도 미수정 상태 잔존
- **발생 위치**: `C:/Users/SSAFY/Desktop/새 폴더 (3)/src/App.tsx:506-535`
- **내용**: Phase 1에서 최초 지적된 `disabled` 버튼에 `cursor: 'not-allowed'` 인라인 스타일을 적용할 때 HTML `disabled` 속성이 있는 요소에 브라우저가 `pointer-events: none`을 적용해 커서 스타일이 무시될 수 있는 문제가 Phase 5에서도 수정되지 않고 잔존함.
- **원인**: Phase 전환 시 누적 NIT 항목을 선수 수정하는 절차 없이 신규 기능 구현만 진행.
- **대응**: 래퍼 `div`에 `cursor: not-allowed`를 적용하고 내부 버튼에는 `pointer-events: none`을 유지하는 패턴으로 교체한다. 반복 지적 항목은 다음 Phase 착수 전에 먼저 수정한다.

---
date: 2026-06-23
tags: [review]
category: [logic-error]
count: 1
---
### useCallback 의존성에 렌더마다 새 참조인 배열 포함 — 메모이제이션 완전 무효화
- **발생 위치**: `C:/Users/SSAFY/Desktop/새 폴더 (3)/src/App.tsx:116-146`
- **내용**: `LatencyChart` 내부 `handleMouseMove`의 `useCallback` 의존성 배열에 `points`가 포함되어 있다. `points`는 렌더 함수 스코프에서 매 렌더마다 새로 생성되는 배열 참조이므로 `useCallback`이 매 렌더마다 새 함수를 반환하여 메모이제이션 효과가 완전히 소멸된다.
- **원인**: `useCallback` 의존성 배열 작성 시 참조 안정성(stable reference)을 고려하지 않고 사용 변수를 그대로 나열함.
- **대응**: `points`를 `useMemo`로 감싸 참조를 안정화하거나, `handleMouseMove` 내에서 `points`를 직접 참조하는 대신 `entries`, `n` 등 원시값·안정 참조만 의존성에 포함하여 계산한다.

---
date: 2026-06-23
tags: [review]
category: [logic-error]
count: 1
---
### minIdx === maxIdx 엣지 케이스 — 단일 데이터 포인트가 최솟값인데 최댓값 색(빨간)으로 표시
- **발생 위치**: `C:/Users/SSAFY/Desktop/새 폴더 (3)/src/App.tsx:238-241`
- **내용**: 데이터가 1건이거나 전체 latency가 동일한 경우 `minIdx === maxIdx`가 되어 해당 포인트에 `isMin=true`, `isMax=true`가 동시에 설정된다. 색상 조건이 `isMax ? red : isMin ? green`으로 `isMax`가 우선하여 최솟값 포인트가 빨간색(최댓값 색)으로 표시된다. 실제 테스트 파일(500건)에서는 재현되지 않으나 엣지 케이스 버그로 잠재한다.
- **원인**: 단일 데이터 케이스 또는 min=max 케이스를 설계 시 고려하지 않고 `isMax`를 조건 우선순위에서 앞에 배치.
- **대응**: `minIdx === maxIdx`인 경우를 별도 분기로 처리하거나, isMin 우선 조건으로 순서를 변경(`isMin ? green : isMax ? red : blue`)하고 단일 데이터 케이스는 중립 색(파란)으로 표시하는 것을 명확히 결정한다.

---
date: 2026-06-23
tags: [review]
category: [pattern]
count: 1
---
### validEntries가 logEntries의 단순 별칭 — 계약 불명확으로 필터 제거 시 취약
- **발생 위치**: `C:/Users/SSAFY/Desktop/새 폴더 (3)/src/App.tsx:369`
- **내용**: `validEntries`가 `logEntries`의 별칭으로만 존재하여 이름이 "유효성 검증 후 엔트리"임을 암시하지만 실제 별도 필터링은 없다. `parseLog` 내부 필터가 제거되거나 변경될 경우 `validEntries`를 신뢰하고 stats를 계산하는 코드에 유효하지 않은 엔트리가 유입될 수 있다.
- **원인**: 중복 필터 제거(Phase 5 수정 항목 3)로 별칭이 실질 의미를 잃었으나 코드 내 계약 관계를 주석으로 명시하지 않음.
- **대응**: 주석으로 `parseLog`가 유효 엔트리만 반환함을 명시하거나, `validEntries` 별칭을 제거하고 `logEntries`를 직접 사용하여 불필요한 간접 참조를 없앤다.

---
date: 2026-06-23
tags: [coding, review, verify]
category: [pattern]
count: 1
---
### Phase 5 — 3회 시도 끝에 PASS, 리뷰 NIT 5개 잔존
- **발생 위치**: Phase 5 전체 실행 (coding/test/review/verify 에이전트)
- **내용**: Phase 5는 총 3회 시도 후 최종 PASS. 코딩 에이전트가 4개 BLOCKING 항목(툴팁 단위, stats null 침묵 실패, 중복 필터, Raw 헤더 건수 기준)을 정확히 수정했고 테스트·검증 모두 7~8항목 전원 O 통과. 리뷰 에이전트는 BLOCKING 0, NIT 5개로 PASS 판정. NIT 중 main.tsx non-null assertion과 disabled 버튼 커서 패턴은 Phase 1 이후 반복 지적 항목이며 미수정.
- **원인**: 신규 기능 구현에 집중하고 이전 Phase 누적 NIT 선수 수정 단계가 없음.
- **대응**: Phase 전환 시 compound-log의 반복 지적 항목(count >= 2)을 먼저 수정한 뒤 신규 Phase를 착수한다.
