import { Scene } from '@/components/Scene'
import { TopBar } from '@/components/TopBar'
import { InfoPanel } from '@/components/InfoPanel'
import { AlarmToast } from '@/components/AlarmToast'
import { ViewControls } from '@/components/ViewControls'
import { SearchPanel } from '@/components/SearchPanel'
import { useWebSocket } from '@/hooks/useWebSocket'

export default function Home() {
  useWebSocket()

  return (
    <div className="w-screen h-screen bg-[#070c14] overflow-hidden">
      <TopBar />
      <div className="w-full h-full pt-12">
        <Scene />
      </div>
      <InfoPanel />
      <SearchPanel />
      <AlarmToast />
      <ViewControls />
    </div>
  )
}
