import { useState, useRef, useCallback } from 'react'

interface LogEntry {
  id: string
  requestTime: string
  responseTime: string
  latencyMs: number
}

function parseLog(lines: string[]): LogEntry[] {
  const requestMap: Record<string, string> = {}
  const entries: LogEntry[] = []

  for (const line of lines) {
    const idMatch = line.match(/id=([\w-]+)/)
    const timestampMatch = line.match(/timestamp=([\d\-T:.]+)/)
    const statusMatch = line.match(/status=(REQUEST|RESPONSE)/)

    if (!idMatch || !timestampMatch || !statusMatch) continue

    const id = idMatch[1]
    const timestamp = timestampMatch[1]
    const status = statusMatch[1]

    if (status === 'REQUEST') {
      requestMap[id] = timestamp
    } else if (status === 'RESPONSE' && requestMap[id]) {
      const reqTime = new Date(requestMap[id]).getTime()
      const resTime = new Date(timestamp).getTime()
      const latencyMs = resTime - reqTime
      if (latencyMs <= 0) {
        delete requestMap[id]
        continue
      }
      entries.push({
        id,
        requestTime: requestMap[id],
        responseTime: timestamp,
        latencyMs,
      })
      delete requestMap[id]
    }
  }

  entries.sort((a, b) => new Date(a.requestTime).getTime() - new Date(b.requestTime).getTime())
  return entries
}

interface TooltipState {
  visible: boolean
  x: number
  y: number
  id: string
  latencyMs: number
  index: number
}

interface LatencyChartProps {
  entries: LogEntry[]
  minMs: number
  maxMs: number
}

function LatencyChart({ entries, minMs, maxMs }: LatencyChartProps) {
  const [tooltip, setTooltip] = useState<TooltipState>({
    visible: false, x: 0, y: 0, id: '', latencyMs: 0, index: 0,
  })
  const svgRef = useRef<SVGSVGElement>(null)

  const W = 900
  const H = 300
  const PAD_LEFT = 70
  const PAD_RIGHT = 30
  const PAD_TOP = 24
  const PAD_BOTTOM = 48

  const chartW = W - PAD_LEFT - PAD_RIGHT
  const chartH = H - PAD_TOP - PAD_BOTTOM

  const n = entries.length
  const range = maxMs - minMs || 1

  function xOf(i: number) {
    return PAD_LEFT + (i / Math.max(n - 1, 1)) * chartW
  }

  function yOf(ms: number) {
    return PAD_TOP + chartH - ((ms - minMs) / range) * chartH
  }

  const points = entries.map((e, i) => ({ x: xOf(i), y: yOf(e.latencyMs), entry: e, index: i }))

  const polyline = points.map((p) => `${p.x},${p.y}`).join(' ')

  const Y_TICKS = 5
  const yTicks = Array.from({ length: Y_TICKS + 1 }, (_, i) => {
    const ms = minMs + (range / Y_TICKS) * i
    return { ms, y: yOf(ms) }
  })

  const X_TICK_MAX = 10
  const xTickStep = Math.max(1, Math.floor(n / X_TICK_MAX))
  const xTicks: { i: number; x: number }[] = []
  for (let i = 0; i < n; i += xTickStep) {
    xTicks.push({ i: i + 1, x: xOf(i) })
  }
  if (n > 1 && (n - 1) % xTickStep !== 0) {
    xTicks.push({ i: n, x: xOf(n - 1) })
  }

  function formatMs(ms: number) {
    if (ms >= 1000) return (ms / 1000).toFixed(2) + ' s'
    return Math.round(ms) + ' ms'
  }

  const handleMouseMove = useCallback((e: React.MouseEvent<SVGSVGElement>) => {
    const svg = svgRef.current
    if (!svg) return
    const rect = svg.getBoundingClientRect()
    // viewBox → 화면 비율 (SVG 좌표를 뷰포트 화면 좌표로 변환)
    const viewToScreenX = rect.width / W
    const viewToScreenY = rect.height / H
    const svgX = (e.clientX - rect.left) / viewToScreenX

    if (n === 0) return
    let closest = 0
    let closestDist = Infinity
    for (let i = 0; i < points.length; i++) {
      const d = Math.abs(points[i].x - svgX)
      if (d < closestDist) { closestDist = d; closest = i }
    }

    const p = points[closest]
    // SVG viewBox 좌표 → 뷰포트 화면 좌표 역산 (position: fixed 툴팁이므로 뷰포트 기준)
    const screenX = p.x * viewToScreenX + rect.left
    const screenY = p.y * viewToScreenY + rect.top

    setTooltip({
      visible: true,
      x: screenX,
      y: screenY,
      id: entries[closest].id,
      latencyMs: entries[closest].latencyMs,
      index: closest + 1,
    })
  }, [points, entries, n])

  const handleMouseLeave = useCallback(() => {
    setTooltip((prev) => ({ ...prev, visible: false }))
  }, [])

  return (
    <div style={{ position: 'relative', width: '100%' }}>
      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        style={{ width: '100%', height: 'auto', display: 'block' }}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
      >
        {/* 배경 */}
        <rect x={0} y={0} width={W} height={H} fill="#0f172a" rx={8} />

        {/* Y축 그리드 + 라벨 */}
        {yTicks.map((t, i) => (
          <g key={i}>
            <line
              x1={PAD_LEFT} y1={t.y}
              x2={PAD_LEFT + chartW} y2={t.y}
              stroke="#1e3a5f" strokeWidth={1}
            />
            <text
              x={PAD_LEFT - 8} y={t.y + 4}
              textAnchor="end"
              fill="#64748b"
              fontSize={11}
            >
              {formatMs(t.ms)}
            </text>
          </g>
        ))}

        {/* X축 그리드 + 라벨 */}
        {xTicks.map((t) => (
          <g key={t.i}>
            <line
              x1={t.x} y1={PAD_TOP}
              x2={t.x} y2={PAD_TOP + chartH}
              stroke="#1e3a5f" strokeWidth={1}
            />
            <text
              x={t.x} y={PAD_TOP + chartH + 18}
              textAnchor="middle"
              fill="#64748b"
              fontSize={11}
            >
              {t.i}
            </text>
          </g>
        ))}

        {/* 축 테두리 */}
        <line x1={PAD_LEFT} y1={PAD_TOP} x2={PAD_LEFT} y2={PAD_TOP + chartH} stroke="#334155" strokeWidth={1.5} />
        <line x1={PAD_LEFT} y1={PAD_TOP + chartH} x2={PAD_LEFT + chartW} y2={PAD_TOP + chartH} stroke="#334155" strokeWidth={1.5} />

        {/* 축 이름 */}
        <text x={PAD_LEFT + chartW / 2} y={H - 4} textAnchor="middle" fill="#475569" fontSize={12}>
          요청 순서
        </text>
        <text
          x={14}
          y={PAD_TOP + chartH / 2}
          textAnchor="middle"
          fill="#475569"
          fontSize={12}
          transform={`rotate(-90, 14, ${PAD_TOP + chartH / 2})`}
        >
          Latency
        </text>

        {/* 꺾은선 */}
        {n > 1 && (
          <polyline
            points={polyline}
            fill="none"
            stroke="#3b82f6"
            strokeWidth={2}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        )}

        {/* 데이터 포인트 */}
        {(() => {
          // 최솟값/최댓값 포인트를 인덱스 기반으로 단일 특정
          let minIdx = 0
          let maxIdx = 0
          for (let i = 1; i < entries.length; i++) {
            if (entries[i].latencyMs < entries[minIdx].latencyMs) minIdx = i
            if (entries[i].latencyMs > entries[maxIdx].latencyMs) maxIdx = i
          }
          return points.map((p, i) => {
            const isMin = i === minIdx
            const isMax = i === maxIdx
            const color = isMax ? '#ef4444' : isMin ? '#22c55e' : '#60a5fa'
            const r = (isMin || isMax) ? 7 : 4
            return (
              <circle
                key={i}
                cx={p.x}
                cy={p.y}
                r={r}
                fill={color}
                stroke={isMin || isMax ? '#0f172a' : 'none'}
                strokeWidth={isMin || isMax ? 2 : 0}
              />
            )
          })
        })()}

        {/* 마우스 오버 교차선 (visible일 때) */}
        {tooltip.visible && (() => {
          const closest = tooltip.index - 1
          const p = points[closest]
          return p ? (
            <line
              x1={p.x} y1={PAD_TOP}
              x2={p.x} y2={PAD_TOP + chartH}
              stroke="#475569"
              strokeWidth={1}
              strokeDasharray="4 3"
            />
          ) : null
        })()}
      </svg>

      {/* 툴팁 */}
      {tooltip.visible && (
        <div
          style={{
            position: 'fixed',
            left: tooltip.x + 14,
            top: tooltip.y - 40,
            backgroundColor: '#1e293b',
            border: '1px solid #3b82f6',
            borderRadius: '6px',
            padding: '8px 12px',
            fontSize: '13px',
            color: '#e2e8f0',
            pointerEvents: 'none',
            zIndex: 1000,
            whiteSpace: 'nowrap',
            boxShadow: '0 4px 12px rgba(0,0,0,0.5)',
          }}
        >
          <div style={{ color: '#93c5fd', fontWeight: 'bold', marginBottom: '2px' }}>
            #{tooltip.index} {tooltip.id}
          </div>
          <div>
            Latency:{' '}
            <span style={{ color: '#4ade80', fontWeight: 'bold' }}>
              {formatMs(tooltip.latencyMs)}
            </span>
          </div>
        </div>
      )}
    </div>
  )
}

const PAGE_SIZE = 30

export default function App() {
  const [url, setUrl] = useState('')
  const [loading, setLoading] = useState(false)
  const [preview, setPreview] = useState<string[]>([])
  const [error, setError] = useState('')
  const [logEntries, setLogEntries] = useState<LogEntry[]>([])
  const [isDownloaded, setIsDownloaded] = useState(false)
  const [showRaw, setShowRaw] = useState(false)
  const [showAnalysis, setShowAnalysis] = useState(false)
  const [page, setPage] = useState(1)

  async function handleDownload() {
    setError('')
    setPreview([])
    setLogEntries([])
    setIsDownloaded(false)
    setShowRaw(false)
    setShowAnalysis(false)
    setPage(1)

    if (!url.trim()) {
      setError('URL을 입력해 주세요.')
      return
    }

    setLoading(true)
    try {
      const response = await fetch(url.trim())
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: 파일을 불러올 수 없습니다.`)
      }
      const text = await response.text()
      const lines = text.split('\n').filter((line) => line.trim() !== '')
      setPreview(lines.slice(0, 3))
      const entries = parseLog(lines)
      setLogEntries(entries)
      setIsDownloaded(true)
    } catch (e: unknown) {
      if (e instanceof TypeError) {
        setError('잘못된 URL이거나 네트워크 오류입니다.')
      } else if (e instanceof Error) {
        setError(e.message)
      } else {
        setError('알 수 없는 오류가 발생했습니다.')
      }
    } finally {
      setLoading(false)
    }
  }

  const isReady = isDownloaded

  const totalPages = Math.ceil(logEntries.length / PAGE_SIZE)
  const pagedEntries = logEntries.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  // 통계 계산 (parseLog에서 latencyMs <= 0 항목이 이미 제거되므로 별도 필터 불필요)
  const validEntries = isReady ? logEntries : []

  const stats = isReady && validEntries.length > 0
    ? (() => {
        const latencies = validEntries.map((e) => e.latencyMs)
        const avg = latencies.reduce((a, b) => a + b, 0) / latencies.length
        const min = latencies.reduce((a, b) => Math.min(a, b), latencies[0])
        const max = latencies.reduce((a, b) => Math.max(a, b), latencies[0])
        const count = latencies.length
        return { avg, min, max, count }
      })()
    : null

  function formatLatency(ms: number): string {
    if (ms >= 1000) return (ms / 1000).toFixed(2) + ' s'
    return Math.round(ms) + ' ms'
  }

  function handleRawToggle() {
    setShowRaw((prev) => !prev)
    setPage(1)
  }

  function handleAnalysisToggle() {
    setShowAnalysis((prev) => !prev)
  }

  return (
    <div style={{
      minHeight: '100vh',
      backgroundColor: '#0f172a',
      color: '#e2e8f0',
      fontFamily: 'sans-serif',
      padding: '24px',
    }}>
      {/* 헤더 */}
      <h1 style={{
        fontSize: '24px',
        fontWeight: 'bold',
        marginBottom: '24px',
        color: '#f1f5f9',
      }}>
        API Log Analyzer
      </h1>

      {/* URL 입력창 + 다운로드 버튼 */}
      <div style={{
        display: 'flex',
        gap: '8px',
        marginBottom: '8px',
      }}>
        <input
          type="text"
          placeholder="로그 파일 URL을 입력하세요"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          style={{
            flex: 1,
            padding: '10px 14px',
            backgroundColor: '#1e293b',
            border: '1px solid #334155',
            borderRadius: '6px',
            color: '#e2e8f0',
            fontSize: '14px',
            outline: 'none',
          }}
        />
        <button
          onClick={handleDownload}
          disabled={loading}
          style={{
            padding: '10px 20px',
            backgroundColor: loading ? '#1e40af' : '#3b82f6',
            color: '#ffffff',
            border: 'none',
            borderRadius: '6px',
            fontSize: '14px',
            cursor: loading ? 'not-allowed' : 'pointer',
          }}
        >
          {loading ? '다운로드 중...' : '다운로드'}
        </button>
      </div>

      {/* 오류 문구 */}
      {error && (
        <div style={{
          marginBottom: '8px',
          padding: '10px 14px',
          backgroundColor: '#450a0a',
          border: '1px solid #7f1d1d',
          borderRadius: '6px',
          color: '#fca5a5',
          fontSize: '14px',
        }}>
          {error}
        </div>
      )}

      {/* 로그 미리보기 (첫 3줄) */}
      {preview.length > 0 && (
        <div style={{
          marginBottom: '16px',
          padding: '14px',
          backgroundColor: '#0f2940',
          border: '1px solid #1d4ed8',
          borderRadius: '6px',
        }}>
          <div style={{
            fontSize: '12px',
            color: '#93c5fd',
            marginBottom: '8px',
            fontWeight: 'bold',
          }}>
            미리보기 (처음 3줄)
          </div>
          {preview.map((line, i) => (
            <div key={i} style={{
              fontFamily: 'monospace',
              fontSize: '13px',
              color: '#bfdbfe',
              lineHeight: '1.6',
              whiteSpace: 'pre-wrap',
              wordBreak: 'break-all',
            }}>
              {line}
            </div>
          ))}
        </div>
      )}

      {/* Raw 데이터 보기 / 분석하기 버튼 */}
      <div style={{
        display: 'flex',
        gap: '8px',
        marginBottom: '32px',
      }}>
        <button
          disabled={!isReady}
          onClick={handleRawToggle}
          style={{
            padding: '10px 20px',
            backgroundColor: isReady ? (showRaw ? '#1d4ed8' : '#3b82f6') : '#334155',
            color: isReady ? '#ffffff' : '#64748b',
            border: 'none',
            borderRadius: '6px',
            fontSize: '14px',
            cursor: isReady ? 'pointer' : 'not-allowed',
          }}
        >
          Raw 데이터 보기
        </button>
        <button
          disabled={!isReady}
          onClick={handleAnalysisToggle}
          style={{
            padding: '10px 20px',
            backgroundColor: isReady ? (showAnalysis ? '#1d4ed8' : '#3b82f6') : '#334155',
            color: isReady ? '#ffffff' : '#64748b',
            border: 'none',
            borderRadius: '6px',
            fontSize: '14px',
            cursor: isReady ? 'pointer' : 'not-allowed',
          }}
        >
          분석하기
        </button>
      </div>

      {/* 분석 결과 영역 (분석하기 클릭 시 표시) */}
      {showAnalysis && !stats && (
        <div style={{
          marginBottom: '32px',
          padding: '16px',
          backgroundColor: '#1e293b',
          border: '1px solid #334155',
          borderRadius: '8px',
          color: '#94a3b8',
          fontSize: '14px',
          textAlign: 'center',
        }}>
          유효한 REQUEST/RESPONSE 쌍이 없어 분석할 수 없습니다.
        </div>
      )}
      {showAnalysis && stats && (
        <>
          {/* 꺾은선 차트 */}
          <div style={{
            backgroundColor: '#1e293b',
            border: '1px solid #334155',
            borderRadius: '8px',
            padding: '20px',
            marginBottom: '16px',
          }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '12px',
            }}>
              <span style={{ fontSize: '14px', color: '#94a3b8', fontWeight: 'bold' }}>
                Latency 분석 차트
              </span>
              <div style={{ display: 'flex', gap: '16px', fontSize: '12px' }}>
                <span style={{ color: '#22c55e' }}>● 최솟값</span>
                <span style={{ color: '#ef4444' }}>● 최댓값</span>
                <span style={{ color: '#60a5fa' }}>● 일반</span>
              </div>
            </div>
            <LatencyChart
              entries={validEntries}
              minMs={stats.min}
              maxMs={stats.max}
            />
          </div>

          {/* 통계 카드 4개 */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(4, 1fr)',
            gap: '16px',
            marginBottom: '32px',
          }}>
            {/* 평균 */}
            <div style={{
              backgroundColor: '#1e293b',
              border: '1px solid #334155',
              borderRadius: '8px',
              padding: '20px',
              minHeight: '100px',
            }}>
              <div style={{ fontSize: '12px', color: '#94a3b8', marginBottom: '8px' }}>평균</div>
              <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#60a5fa' }}>
                {formatLatency(stats.avg)}
              </div>
            </div>

            {/* 최솟값 */}
            <div style={{
              backgroundColor: '#1e293b',
              border: '1px solid #334155',
              borderRadius: '8px',
              padding: '20px',
              minHeight: '100px',
            }}>
              <div style={{ fontSize: '12px', color: '#94a3b8', marginBottom: '8px' }}>최솟값</div>
              <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#4ade80' }}>
                {formatLatency(stats.min)}
              </div>
            </div>

            {/* 최댓값 */}
            <div style={{
              backgroundColor: '#1e293b',
              border: '1px solid #334155',
              borderRadius: '8px',
              padding: '20px',
              minHeight: '100px',
            }}>
              <div style={{ fontSize: '12px', color: '#94a3b8', marginBottom: '8px' }}>최댓값</div>
              <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#f87171' }}>
                {formatLatency(stats.max)}
              </div>
            </div>

            {/* 총 건수 */}
            <div style={{
              backgroundColor: '#1e293b',
              border: '1px solid #334155',
              borderRadius: '8px',
              padding: '20px',
              minHeight: '100px',
            }}>
              <div style={{ fontSize: '12px', color: '#94a3b8', marginBottom: '8px' }}>총 건수</div>
              <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#e2e8f0' }}>
                {stats.count.toLocaleString()} 건
              </div>
            </div>
          </div>
        </>
      )}

      {/* Raw 데이터 표 영역 */}
      {showRaw ? (
        <div style={{
          backgroundColor: '#1e293b',
          border: '1px solid #334155',
          borderRadius: '8px',
          padding: '20px',
        }}>
          {/* 헤더: 총 건수 */}
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '16px',
          }}>
            <span style={{ fontSize: '14px', color: '#94a3b8', fontWeight: 'bold' }}>
              Raw 데이터
            </span>
            <span style={{ fontSize: '13px', color: '#64748b' }}>
              총 {validEntries.length.toLocaleString()}건
            </span>
          </div>

          {/* 테이블 */}
          <div style={{ overflowX: 'auto' }}>
            <table style={{
              width: '100%',
              borderCollapse: 'collapse',
              fontSize: '13px',
            }}>
              <thead>
                <tr style={{ backgroundColor: '#0f172a' }}>
                  {['API ID', '요청 시각 (Request)', '응답 시각 (Response)', 'Latency (ms)'].map((col) => (
                    <th
                      key={col}
                      style={{
                        padding: '10px 14px',
                        textAlign: 'left',
                        color: '#93c5fd',
                        fontWeight: 'bold',
                        borderBottom: '1px solid #334155',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {pagedEntries.map((entry, i) => (
                  <tr
                    key={(page - 1) * PAGE_SIZE + i}
                    style={{
                      backgroundColor: i % 2 === 0 ? 'transparent' : '#162032',
                    }}
                  >
                    <td style={{
                      padding: '9px 14px',
                      color: '#bfdbfe',
                      fontFamily: 'monospace',
                      borderBottom: '1px solid #1e293b',
                      whiteSpace: 'nowrap',
                    }}>
                      {entry.id}
                    </td>
                    <td style={{
                      padding: '9px 14px',
                      color: '#e2e8f0',
                      fontFamily: 'monospace',
                      borderBottom: '1px solid #1e293b',
                      whiteSpace: 'nowrap',
                    }}>
                      {entry.requestTime}
                    </td>
                    <td style={{
                      padding: '9px 14px',
                      color: '#e2e8f0',
                      fontFamily: 'monospace',
                      borderBottom: '1px solid #1e293b',
                      whiteSpace: 'nowrap',
                    }}>
                      {entry.responseTime}
                    </td>
                    <td style={{
                      padding: '9px 14px',
                      color: '#4ade80',
                      fontFamily: 'monospace',
                      fontWeight: 'bold',
                      borderBottom: '1px solid #1e293b',
                      whiteSpace: 'nowrap',
                    }}>
                      {entry.latencyMs.toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* 페이지네이션 */}
          {totalPages > 1 && (
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '16px',
              marginTop: '20px',
            }}>
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                style={{
                  padding: '8px 16px',
                  backgroundColor: page === 1 ? '#334155' : '#3b82f6',
                  color: page === 1 ? '#64748b' : '#ffffff',
                  border: 'none',
                  borderRadius: '6px',
                  fontSize: '13px',
                  cursor: page === 1 ? 'not-allowed' : 'pointer',
                }}
              >
                이전
              </button>
              <span style={{ fontSize: '13px', color: '#94a3b8' }}>
                {page} / {totalPages}
              </span>
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                style={{
                  padding: '8px 16px',
                  backgroundColor: page === totalPages ? '#334155' : '#3b82f6',
                  color: page === totalPages ? '#64748b' : '#ffffff',
                  border: 'none',
                  borderRadius: '6px',
                  fontSize: '13px',
                  cursor: page === totalPages ? 'not-allowed' : 'pointer',
                }}
              >
                다음
              </button>
            </div>
          )}
        </div>
      ) : (
        <div style={{
          backgroundColor: '#1e293b',
          border: '1px solid #334155',
          borderRadius: '8px',
          padding: '20px',
          minHeight: '200px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}>
          <span style={{ color: '#475569', fontSize: '14px' }}>Raw 데이터 표 영역</span>
        </div>
      )}
    </div>
  )
}
