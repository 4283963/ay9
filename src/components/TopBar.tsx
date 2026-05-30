import { useStore } from '@/store/useStore'
import { Wifi, WifiOff, Clock } from 'lucide-react'
import { useEffect, useState } from 'react'

export function TopBar() {
  const wsConnected = useStore((s) => s.wsConnected)
  const [time, setTime] = useState('')

  useEffect(() => {
    const update = () => {
      const now = new Date()
      setTime(
        now.toLocaleTimeString('zh-CN', { hour12: false }) +
        '.' +
        String(now.getMilliseconds()).padStart(3, '0').slice(0, 2)
      )
    }
    update()
    const id = setInterval(update, 100)
    return () => clearInterval(id)
  }, [])

  return (
    <div className="fixed top-0 left-0 right-0 z-30 h-12 flex items-center justify-between px-5 bg-[#0a0e17]/90 backdrop-blur-md border-b border-[#1a3050]/30">
      <div className="flex items-center gap-3">
        <div className="w-1.5 h-6 bg-[#00e5ff] rounded-full" />
        <div>
          <span className="text-sm font-semibold text-[#e0e0e0] tracking-wide">智慧仓储 AS/RS</span>
          <span className="ml-2 text-[10px] text-[#546e7a] tracking-widest uppercase">3D 数字孪生控制台</span>
        </div>
      </div>

      <div className="flex items-center gap-5">
        <div className="flex items-center gap-1.5">
          {wsConnected ? (
            <>
              <Wifi size={13} className="text-[#00e676]" />
              <span className="text-[10px] text-[#00e676] font-medium">已连接</span>
            </>
          ) : (
            <>
              <WifiOff size={13} className="text-[#ff1744] animate-pulse" />
              <span className="text-[10px] text-[#ff1744] font-medium">未连接</span>
            </>
          )}
        </div>

        <div className="flex items-center gap-1.5 text-[#546e7a]">
          <Clock size={12} />
          <span className="font-mono text-xs text-[#78909c]">{time}</span>
        </div>
      </div>
    </div>
  )
}
