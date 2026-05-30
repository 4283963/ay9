import { useState, useRef, useEffect } from 'react'
import { Search, X, MapPin } from 'lucide-react'
import { useStore } from '@/store/useStore'

export function SearchPanel() {
  const [query, setQuery] = useState('')
  const [isOpen, setIsOpen] = useState(false)
  const slots = useStore((s) => s.slots)
  const focusedSlotId = useStore((s) => s.focusedSlotId)
  const setFocusedSlotId = useStore((s) => s.setFocusedSlotId)
  const inputRef = useRef<HTMLInputElement>(null)

  const occupiedSlots = Object.values(slots).filter((s) => s.status === 'OCCUPIED')

  const filtered = query.trim()
    ? occupiedSlots.filter((s) =>
        s.slotId.toLowerCase().includes(query.trim().toLowerCase())
      )
    : []

  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus()
    }
  }, [isOpen])

  const handleSelect = (slotId: string) => {
    setFocusedSlotId(slotId)
    setQuery('')
    setIsOpen(false)
  }

  const handleClear = () => {
    setFocusedSlotId(null)
    setQuery('')
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && filtered.length > 0) {
      handleSelect(filtered[0].slotId)
    } else if (e.key === 'Escape') {
      setIsOpen(false)
      setQuery('')
    }
  }

  return (
    <div className="fixed right-4 top-16 z-25">
      {focusedSlotId && (
        <div className="mb-2 bg-[#1a1500]/90 backdrop-blur-xl border border-[#ffab00]/40 rounded-lg px-3 py-2 flex items-center gap-2 animate-slide-down">
          <MapPin size={13} className="text-[#ffab00]" />
          <span className="text-xs text-[#ffab00] font-mono font-semibold">{focusedSlotId}</span>
          <span className="text-[10px] text-[#546e7a]">已聚焦</span>
          <button
            onClick={handleClear}
            className="ml-auto text-[#546e7a] hover:text-[#ff1744] transition-colors"
          >
            <X size={14} />
          </button>
        </div>
      )}

      <div className="relative">
        <div
          className={`flex items-center bg-[#0d1825]/90 backdrop-blur-xl border rounded-lg overflow-hidden transition-all duration-300 ${
            isOpen ? 'border-[#00e5ff]/40 w-64' : 'border-[#1a3050]/50 w-9'
          }`}
        >
          <button
            onClick={() => {
              setIsOpen(!isOpen)
              if (focusedSlotId) handleClear()
            }}
            className="flex-shrink-0 w-9 h-9 flex items-center justify-center text-[#546e7a] hover:text-[#00e5ff] transition-colors"
          >
            <Search size={15} />
          </button>

          {isOpen && (
            <>
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="输入货位号 (如 B-03-02)"
                className="flex-1 bg-transparent text-xs text-[#e0e0e0] placeholder-[#37474f] outline-none pr-2 font-mono"
              />
              {query && (
                <button
                  onClick={() => setQuery('')}
                  className="flex-shrink-0 pr-2 text-[#37474f] hover:text-[#546e7a] transition-colors"
                >
                  <X size={12} />
                </button>
              )}
            </>
          )}
        </div>

        {isOpen && filtered.length > 0 && (
          <div className="absolute top-full mt-1 left-0 right-0 bg-[#0d1825]/95 backdrop-blur-xl border border-[#1a3050]/50 rounded-lg overflow-hidden max-h-48 overflow-y-auto scrollbar-thin">
            {filtered.map((slot) => (
              <button
                key={slot.slotId}
                onClick={() => handleSelect(slot.slotId)}
                className="w-full flex items-center gap-2 px-3 py-2 text-xs text-[#e0e0e0] hover:bg-[#00e5ff]/10 transition-colors"
              >
                <MapPin size={11} className="text-[#ffab00]" />
                <span className="font-mono font-semibold">{slot.slotId}</span>
                <span className="ml-auto text-[10px] text-[#00e676]">有货</span>
              </button>
            ))}
          </div>
        )}

        {isOpen && query.trim() && filtered.length === 0 && (
          <div className="absolute top-full mt-1 left-0 right-0 bg-[#0d1825]/95 backdrop-blur-xl border border-[#1a3050]/50 rounded-lg px-3 py-3 text-xs text-[#546e7a] text-center">
            未找到匹配货位
          </div>
        )}
      </div>
    </div>
  )
}
