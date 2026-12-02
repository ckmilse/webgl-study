import { useEffect, useRef } from 'react'
import type { RenderingEngine, Types } from '@cornerstonejs/core'
import { createStackViewer, destroyViewer } from '../imaging/rendering/cornerstone'
import type { WindowLevel } from '../types/imaging'

/** React 生命周期包装的 Cornerstone Stack 视口。 */
export function ImagingViewport({ imageIds, wl, onReady }: { imageIds: string[]; wl: WindowLevel; onReady: (viewport?: Types.IStackViewport) => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const engine = useRef<RenderingEngine | undefined>(undefined)
  const groupId = useRef<string | undefined>(undefined)
  const viewport = useRef<Types.IStackViewport | undefined>(undefined)
  // imageIds 变化时销毁旧引擎并创建新视口；避免 WebGL/事件监听泄漏。
  useEffect(() => {
    if (!ref.current || !imageIds.length) return
    let disposed = false
    createStackViewer(ref.current, imageIds, wl).then((result) => {
      if (disposed) { destroyViewer(result.engine, result.groupId); return }
      engine.current = result.engine; groupId.current = result.groupId; viewport.current = result.viewport; onReady(result.viewport)
    }).catch(console.error)
    return () => { disposed = true; onReady(undefined); destroyViewer(engine.current, groupId.current) }
  }, [imageIds])
  // Slider 变化只更新 VOI，不重新解码像素或重新创建 Volume。
  useEffect(() => {
    viewport.current?.setProperties({ voiRange: { lower: wl.center - wl.width / 2, upper: wl.center + wl.width / 2 } })
    viewport.current?.render()
  }, [wl])
  return <div ref={ref} className="viewport-element" onContextMenu={(e) => e.preventDefault()} />
}
