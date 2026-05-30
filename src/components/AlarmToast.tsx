import { useStore, type AlarmLevel } from '@/store/useStore'
import { AlertTriangle, X, Info, AlertOctagon } from 'lucide-react'
import { useState, useEffect } from 'react'

const LEVEL_STYLES: Record<AlarmLevel, { bg: string; border: string; icon: typeof Info; iconColor: string }> = {
  INFO: { bg: 'bg-[#0d2233]', border: 'border-[#00e5ff]/30', icon: Info, iconColor: 'text-[#00e5ff]' },
  WARNING: { bg: 'bg-[#1a1500]', border: 'border-[#ff9100]/30', icon: AlertTriangle, iconColor: 'text-[#ff9100]' },
  CRITICAL: { bg: 'bg-[#1a0000]', border: 'border-[#ff1744]/30', icon: AlertOctagon, iconColor: 'text-[#ff1744]' },
}

export function AlarmToast() {
  const alarms = useStore((s) => s.alarms)
  const [visibleAlarms, setVisibleAlarms] = useState<typeof alarms>([])
  const [dismissed, setDismissed] = useState<Set<string>>(new Set())

  useEffect(() => {
    const latest = alarms.slice(0, 3).filter((a) => !dismissed.has(a.alarmId))
    setVisibleAlarms(latest)
  }, [alarms, dismissed])

  const dismiss = (id: string) => {
    setDismissed((prev) => new Set(prev).add(id))
  }

  if (visibleAlarms.length === 0) return null

  return (
    <div className="fixed top-14 left-1/2 -translate-x-1/2 z-40 flex flex-col gap-2 w-96">
      {visibleAlarms.map((alarm) => {
        const style = LEVEL_STYLES[alarm.level]
        const Icon = style.icon
        return (
          <div
            key={alarm.alarmId}
            className={`${style.bg} ${style.border} border backdrop-blur-md rounded-lg px-4 py-2.5 flex items-center gap-3 animate-slide-down`}
          >
            <Icon size={16} className={style.iconColor} />
            <span className="text-xs text-[#e0e0e0] flex-1">{alarm.message}</span>
            <span className="text-[10px] text-[#546e7a] font-mono">
              {new Date(alarm.timestamp).toLocaleTimeString('zh-CN', { hour12: false })}
            </span>
            <button onClick={() => dismiss(alarm.alarmId)} className="text-[#546e7a] hover:text-[#e0e0e0] transition-colors">
              <X size={14} />
            </button>
          </div>
        )
      })}
    </div>
  )
}
