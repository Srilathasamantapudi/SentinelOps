interface AreaChartProps {
  data: number[]
  maxVal?: number
  strokeColor?: string
  fillColorId?: string
  gradientStart?: string
  gradientStop?: string
}

export default function AreaChart({
  data,
  maxVal = 100,
  strokeColor = '#0e8ce9',
  fillColorId = 'chart-grad',
  gradientStart = 'rgba(14, 140, 233, 0.25)',
  gradientStop = 'rgba(14, 140, 233, 0)'
}: AreaChartProps) {
  const width = 500
  const height = 150
  const padding = 10

  const pointsCount = data.length
  if (pointsCount === 0) {
    return (
      <div className="h-[150px] w-full flex items-center justify-center bg-slate-900/10 animate-pulse rounded-lg border border-slate-900">
        <span className="text-xs text-slate-500">Awaiting telemetry...</span>
      </div>
    )
  }

  // Calculate scaling coordinates mapping array to viewBox bounds
  const scaleX = (width - padding * 2) / Math.max(1, pointsCount - 1)
  const maxDataVal = Math.max(...data, maxVal)
  const scaleY = (height - padding * 2) / (maxDataVal || 1)

  const coordinates = data.map((val, idx) => {
    const x = padding + idx * scaleX
    const y = height - padding - val * scaleY
    return { x, y }
  })

  // Format line command string M x y L x y
  const linePath = coordinates.reduce((path, p, idx) => {
    return path + (idx === 0 ? `M ${p.x} ${p.y}` : ` L ${p.x} ${p.y}`)
  }, '')

  // Close area coordinates for gradient fill
  const areaPath = linePath
    ? `${linePath} L ${coordinates[coordinates.length - 1].x} ${height - padding} L ${coordinates[0].x} ${height - padding} Z`
    : ''

  return (
    <div className="relative w-full h-[150px]">
      <svg className="w-full h-full" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none">
        <defs>
          <linearGradient id={fillColorId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={gradientStart} />
            <stop offset="100%" stopColor={gradientStop} />
          </linearGradient>
        </defs>

        {/* Telemetry baseline grid dividers */}
        {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
          const y = padding + (height - padding * 2) * ratio
          return (
            <line
              key={ratio}
              x1={padding}
              y1={y}
              x2={width - padding}
              y2={y}
              stroke="rgba(255,255,255,0.03)"
              strokeWidth="1"
            />
          )
        })}

        {/* Fill Area */}
        {areaPath && <path d={areaPath} fill={`url(#${fillColorId})`} />}

        {/* Line Stroke */}
        {linePath && (
          <path
            d={linePath}
            fill="none"
            stroke={strokeColor}
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="transition-all duration-300 ease-out"
          />
        )}

        {/* Pulse pointer on active tail metric */}
        {coordinates.length > 0 && (
          <circle
            cx={coordinates[coordinates.length - 1].x}
            cy={coordinates[coordinates.length - 1].y}
            r="4.5"
            fill={strokeColor}
            className="animate-pulse"
          />
        )}
      </svg>
    </div>
  )
}
