import { useState } from 'react'
import { Eye, RotateCcw, Box, Layers, Maximize2 } from 'lucide-react'

type ViewPreset = 'free' | 'top' | 'front' | 'side'

const PRESETS: { id: ViewPreset; label: string; icon: typeof Eye }[] = [
  { id: 'free', label: '自由', icon: Maximize2 },
  { id: 'top', label: '俯视', icon: Layers },
  { id: 'front', label: '正视', icon: Box },
  { id: 'side', label: '侧视', icon: RotateCcw },
]

export function ViewControls() {
  const [active, setActive] = useState<ViewPreset>('free')

  const handlePreset = (preset: ViewPreset) => {
    setActive(preset)
    const event = new CustomEvent('camera-preset', { detail: preset })
    window.dispatchEvent(event)
  }

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1 bg-[#0d1825]/85 backdrop-blur-xl border border-[#1a3050]/50 rounded-xl px-2 py-1.5">
      {PRESETS.map(({ id, label, icon: Icon }) => (
        <button
          key={id}
          onClick={() => handlePreset(id)}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs transition-all ${
            active === id
              ? 'bg-[#00e5ff]/15 text-[#00e5ff] border border-[#00e5ff]/30'
              : 'text-[#546e7a] hover:text-[#78909c] hover:bg-[#0a1420]/50 border border-transparent'
          }`}
        >
          <Icon size={12} />
          <span>{label}</span>
        </button>
      ))}
    </div>
  )
}
