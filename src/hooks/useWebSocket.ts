import { useEffect, useRef, useCallback } from 'react'
import { useStore } from '@/store/useStore'
import type { CraneData, SlotData, AlarmData } from '@/store/useStore'

type WsMessage =
  | { channel: 'asrs:crane:position'; data: CraneData }
  | { channel: 'asrs:slot:status'; data: SlotData }
  | { channel: 'asrs:alarm'; data: AlarmData }

export function useWebSocket() {
  const wsRef = useRef<WebSocket | null>(null)
  const updateCrane = useStore((s) => s.updateCrane)
  const updateSlot = useStore((s) => s.updateSlot)
  const addAlarm = useStore((s) => s.addAlarm)
  const setWsConnected = useStore((s) => s.setWsConnected)
  const loadSnapshot = useStore((s) => s.loadSnapshot)

  const connect = useCallback(() => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
    const wsUrl = `${protocol}//${window.location.hostname}:3001/ws`

    const ws = new WebSocket(wsUrl)
    wsRef.current = ws

    ws.onopen = () => {
      setWsConnected(true)
      console.log('[WS] Connected to server')
      fetch('http://localhost:3001/api/status')
        .then((res) => res.json())
        .then((json) => {
          if (json.success && json.data) {
            loadSnapshot(json.data)
          }
        })
        .catch(() => {})
    }

    ws.onmessage = (event) => {
      try {
        const msg: WsMessage = JSON.parse(event.data)
        if (msg.channel === 'asrs:crane:position') {
          updateCrane(msg.data)
        } else if (msg.channel === 'asrs:slot:status') {
          updateSlot(msg.data)
        } else if (msg.channel === 'asrs:alarm') {
          addAlarm(msg.data)
        }
      } catch {}
    }

    ws.onclose = () => {
      setWsConnected(false)
      console.log('[WS] Disconnected, reconnecting in 3s...')
      setTimeout(connect, 3000)
    }

    ws.onerror = () => {
      ws.close()
    }
  }, [updateCrane, updateSlot, addAlarm, setWsConnected, loadSnapshot])

  useEffect(() => {
    connect()
    return () => {
      wsRef.current?.close()
    }
  }, [connect])
}
