interface RadialProgressProps {
  value: number
  label: string
  colorClass?: string
  size?: number
  strokeWidth?: number
}

export default function RadialProgress({
  value,
  label,
  colorClass = 'stroke-brand-500',
  size = 120,
  strokeWidth = 8
}: RadialProgressProps) {
  const radius = (size - strokeWidth) / 2
  const circumference = radius * 2 * Math.PI
  const offsetValue = Math.min(100, Math.max(0, value))
  const strokeDashoffset = circumference - (offsetValue / 100) * circumference

  return (
    <div className="flex flex-col items-center justify-center">
      <div className="relative" style={{ width: size, height: size }}>
        <svg className="w-full h-full transform -rotate-90" viewBox={`0 0 ${size} ${size}`}>
          {/* Track ring */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            className="stroke-slate-900"
            strokeWidth={strokeWidth}
            fill="transparent"
          />
          {/* Active progress indicator ring */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            className={`transition-all duration-300 ease-out ${colorClass}`}
            strokeWidth={strokeWidth}
            fill="transparent"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
          />
        </svg>
        
        {/* Core text display */}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-xl font-extrabold tracking-tight text-white">{value}%</span>
          <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">{label}</span>
        </div>
      </div>
    </div>
  )
}
