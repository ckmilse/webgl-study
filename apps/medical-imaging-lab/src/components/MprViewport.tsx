import { useEffect, useRef } from 'react'
import type { RenderingEngine } from '@cornerstonejs/core'
import { createMprViewer, destroyViewer } from '../imaging/rendering/cornerstone'

/** 三个 DOM 容器共享一个 RenderingEngine 和一个患者空间 Volume。 */
export function MprViewport({ volumeId }: { volumeId: string }) {
  const refs = { axial: useRef<HTMLDivElement>(null), coronal: useRef<HTMLDivElement>(null), sagittal: useRef<HTMLDivElement>(null) }
  useEffect(() => {
    if (!refs.axial.current || !refs.coronal.current || !refs.sagittal.current) return
    let engine: RenderingEngine | undefined, groupId: string | undefined, disposed = false
    createMprViewer({ axial: refs.axial.current, coronal: refs.coronal.current, sagittal: refs.sagittal.current }, volumeId).then((result) => {
      if (disposed) destroyViewer(result.engine, result.groupId); else ({ engine, groupId } = result)
    }).catch(console.error)
    // 异步创建尚未结束时也能安全取消，防止卸载后残留引擎。
    return () => { disposed = true; destroyViewer(engine, groupId) }
  }, [volumeId])
  return <div className="mpr-grid">{(['axial', 'coronal', 'sagittal'] as const).map((name) => <div className="mpr-cell" key={name}><span>{name}</span><div ref={refs[name]} className="viewport-element" onContextMenu={(e) => e.preventDefault()} /></div>)}</div>
}
