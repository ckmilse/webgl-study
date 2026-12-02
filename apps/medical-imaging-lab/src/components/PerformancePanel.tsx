import { useEffect, useState } from 'react'
import type { DicomSeries, VolumeMetrics } from '../types/imaging'

/** 仅展示真实测得或可解释估算的性能数据，不伪造 GPU 显存读数。 */
export function PerformancePanel({ series, metrics }: { series?: DicomSeries; metrics: VolumeMetrics }) {
  const [perf, setPerf] = useState({ fps: 0, frame: 0 })
  useEffect(() => {
    // requestAnimationFrame 的采样窗口用于近似 UI 帧率，并非 GPU profiler。
    let count = 0, last = performance.now(), raf = 0
    const tick = (now: number) => {
      count += 1
      if (now - last >= 600) {
        setPerf({ fps: Math.round(count * 1000 / (now - last)), frame: (now - last) / count })
        count = 0; last = now
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])
  return <details className="perf-panel"><summary>性能监控 <span>{perf.fps} FPS</span></summary><div>
    <p><span>Frame time · 实测</span><b>{perf.frame.toFixed(1)} ms</b></p>
    <p><span>DICOM size · 实测</span><b>{series ? `${(series.totalBytes / 1048576).toFixed(1)} MiB` : '—'}</b></p>
    <p><span>Header parse · 实测</span><b>{series ? `${series.parseTimeMs.toFixed(0)} ms` : '—'}</b></p>
    <p><span>Volume build · 实测</span><b>{metrics.buildTimeMs ? `${metrics.buildTimeMs.toFixed(0)} ms` : '—'}</b></p>
    <p><span>GPU memory</span><b>仅理论估算</b></p>
  </div></details>
}
