import { useEffect, useRef } from 'react'
import type { RenderingEngine, Types } from '@cornerstonejs/core'
import { createVolumeViewer, destroyViewer } from '../imaging/rendering/cornerstone'

/** 使用 Cornerstone Volume3D/VTK 管线显示真实 CT 体数据。 */
export function VolumeViewport({ volumeId, preset }: { volumeId: string; preset: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const viewport = useRef<Types.IVolumeViewport | undefined>(undefined)
  useEffect(() => {
    if (!ref.current) return
    let engine: RenderingEngine | undefined, groupId: string | undefined, disposed = false
    createVolumeViewer(ref.current, volumeId, preset).then((result) => {
      if (disposed) destroyViewer(result.engine, result.groupId); else { engine = result.engine; groupId = result.groupId; viewport.current = result.viewport }
    }).catch(console.error)
    return () => { disposed = true; destroyViewer(engine, groupId) }
  }, [volumeId])
  // 切换骨骼/软组织只替换 Transfer Function，不重新上传 Volume。
  useEffect(() => { viewport.current?.setProperties({ preset }); viewport.current?.render() }, [preset])
  return <div ref={ref} className="viewport-element" onContextMenu={(e) => e.preventDefault()} />
}
