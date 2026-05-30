import { useStore, CRANE_STATUS_COLORS, type CraneTaskStatus } from '@/store/useStore'
import { ChevronRight, ChevronLeft, Crosshair, Activity, Gauge } from 'lucide-react'

const STATUS_LABELS: Record<CraneTaskStatus, string> = {
  IDLE: '待机',
  MOVING: '移动中',
  LOADING: '装货中',
  UNLOADING: '卸货中',
  ERROR: '故障',
}

export function InfoPanel() {
  const cranes = useStore((s) => s.cranes)
  const slots = useStore((s) => s.slots)
  const selectedCraneId = useStore((s) => s.selectedCraneId)
  const panelCollapsed = useStore((s) => s.panelCollapsed)
  const setSelectedCraneId = useStore((s) => s.setSelectedCraneId)
  const setPanelCollapsed = useStore((s) => s.setPanelCollapsed)

  const craneList = Object.values(cranes)
  const selectedCrane = selectedCraneId ? cranes[selectedCraneId] : craneList[0]

  const slotValues = Object.values(slots)
  const totalSlots = slotValues.length
  const occupied = slotValues.filter((s) => s.status === 'OCCUPIED').length
  const empty = slotValues.filter((s) => s.status === 'EMPTY').length
  const errSlots = slotValues.filter((s) => s.status === 'ERROR').length
  const utilization = totalSlots > 0 ? ((occupied / totalSlots) * 100).toFixed(1) : '0'

  if (panelCollapsed) {
    return (
      <button
        onClick={() => setPanelCollapsed(false)}
        className="fixed right-0 top-1/2 -translate-y-1/2 z-20 bg-[#0d1825]/80 backdrop-blur-md border border-[#1a3050]/50 border-r-0 rounded-l-lg px-1.5 py-4 text-[#00e5ff] hover:bg-[#0d1825] transition-colors"
      >
        <ChevronLeft size={16} />
      </button>
    )
  }

  return (
    <div className="fixed right-4 top-16 bottom-4 w-72 z-20 flex flex-col gap-3 overflow-y-auto scrollbar-thin">
      <div className="bg-[#0d1825]/85 backdrop-blur-xl border border-[#1a3050]/50 rounded-xl overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-[#1a3050]/30">
          <div className="flex items-center gap-2">
            <Crosshair size={14} className="text-[#00e5ff]" />
            <span className="text-xs font-semibold text-[#e0e0e0] tracking-wider uppercase">堆垛机状态</span>
          </div>
          <button
            onClick={() => setPanelCollapsed(true)}
            className="text-[#546e7a] hover:text-[#00e5ff] transition-colors"
          >
            <ChevronRight size={16} />
          </button>
        </div>

        <div className="p-3 flex gap-1.5">
          {craneList.map((crane) => (
            <button
              key={crane.craneId}
              onClick={() => setSelectedCraneId(crane.craneId)}
              className={`flex-1 py-1.5 text-xs font-mono rounded-md border transition-all ${
                (selectedCrane?.craneId === crane.craneId)
                  ? 'bg-[#00e5ff]/15 border-[#00e5ff]/40 text-[#00e5ff]'
                  : 'bg-[#0a1420]/50 border-[#1a3050]/30 text-[#78909c] hover:border-[#00e5ff]/20'
              }`}
            >
              {crane.craneId}
            </button>
          ))}
        </div>

        {selectedCrane && (
          <div className="px-4 pb-4 space-y-3">
            <div className="flex items-center gap-2">
              <div
                className="w-2.5 h-2.5 rounded-full animate-pulse"
                style={{ backgroundColor: CRANE_STATUS_COLORS[selectedCrane.taskStatus] }}
              />
              <span className="text-sm font-medium text-[#e0e0e0]">
                {STATUS_LABELS[selectedCrane.taskStatus]}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <CoordCard label="X" value={selectedCrane.x.toFixed(2)} />
              <CoordCard label="Y" value={selectedCrane.y.toFixed(2)} />
              <CoordCard label="Z" value={selectedCrane.z.toFixed(2)} />
            </div>

            <div className="flex items-center gap-2 bg-[#0a1420]/50 rounded-lg px-3 py-2">
              <Gauge size={14} className="text-[#00e5ff]" />
              <span className="text-xs text-[#78909c]">速度</span>
              <span className="ml-auto font-mono text-sm text-[#e0e0e0]">{selectedCrane.speed.toFixed(1)}</span>
              <span className="text-[10px] text-[#546e7a]">m/s</span>
            </div>
          </div>
        )}
      </div>

      <div className="bg-[#0d1825]/85 backdrop-blur-xl border border-[#1a3050]/50 rounded-xl overflow-hidden">
        <div className="flex items-center gap-2 px-4 py-3 border-b border-[#1a3050]/30">
          <Activity size={14} className="text-[#00e676]" />
          <span className="text-xs font-semibold text-[#e0e0e0] tracking-wider uppercase">货位统计</span>
        </div>
        <div className="p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs text-[#78909c]">利用率</span>
            <span className="font-mono text-lg font-bold text-[#00e676]">{utilization}%</span>
          </div>

          <div className="w-full h-2 bg-[#0a1420] rounded-full overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#00e676] to-[#00e5ff] transition-all duration-500"
              style={{ width: `${utilization}%` }}
            />
          </div>

          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="bg-[#0a1420]/50 rounded-lg py-2">
              <div className="font-mono text-sm text-[#00e676]">{occupied}</div>
              <div className="text-[10px] text-[#546e7a] mt-0.5">存货</div>
            </div>
            <div className="bg-[#0a1420]/50 rounded-lg py-2">
              <div className="font-mono text-sm text-[#78909c]">{empty}</div>
              <div className="text-[10px] text-[#546e7a] mt-0.5">空位</div>
            </div>
            <div className="bg-[#0a1420]/50 rounded-lg py-2">
              <div className="font-mono text-sm text-[#ff1744]">{errSlots}</div>
              <div className="text-[10px] text-[#546e7a] mt-0.5">异常</div>
            </div>
          </div>

          <div className="text-[10px] text-[#546e7a] text-right">
            总货位: {totalSlots}
          </div>
        </div>
      </div>
    </div>
  )
}

function CoordCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-[#0a1420]/50 rounded-lg py-2 px-2 text-center">
      <div className="text-[10px] text-[#546e7a] mb-0.5">{label}</div>
      <div className="font-mono text-sm text-[#00e5ff]">{value}</div>
    </div>
  )
}
