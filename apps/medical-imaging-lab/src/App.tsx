import { useCallback, useEffect, useRef, useState } from 'react'
import type { Types } from '@cornerstonejs/core'
import { ImagingViewport } from './components/ImagingViewport'
import { MprViewport } from './components/MprViewport'
import { VolumeViewport } from './components/VolumeViewport'
import { MetadataPanel } from './components/MetadataPanel'
import { WindowLevelPanel } from './components/WindowLevelPanel'
import { PerformancePanel } from './components/PerformancePanel'
import { loadLocalDicomSeries } from './imaging/loaders/localDicom'
import { createVolume, releaseLocalData } from './imaging/rendering/cornerstone'
import type { DicomSeries, LabMode, VolumeMetrics, WindowLevel } from './types/imaging'

const modes: { id: LabMode; index: string; title: string; subtitle: string }[] = [
  { id: 'stack', index: '01–02', title: 'DICOM 与窗宽窗位', subtitle: 'Stack viewport' },
  { id: 'mpr', index: '03', title: 'MPR 多平面重建', subtitle: 'Patient-space volume' },
  { id: 'volume', index: '04', title: '三维体渲染', subtitle: 'GPU ray casting' },
]

/** 工作站顶层组件：协调文件导入、共享 Volume、实验切换和状态展示。 */
export function App() {
  // 影像状态集中在顶层，切换 Stack/MPR/3D 时不会重复读取用户文件。
  const [mode, setMode] = useState<LabMode>('stack')
  const [series, setSeries] = useState<DicomSeries>()
  const [volumeId, setVolumeId] = useState<string>()
  const [metrics, setMetrics] = useState<VolumeMetrics>({})
  const [wl, setWl] = useState<WindowLevel>({ width: 400, center: 40 })
  const [preset, setPreset] = useState('CT-Bone')
  const [status, setStatus] = useState('等待导入本地 DICOM 序列')
  const [progress, setProgress] = useState(0)
  const [error, setError] = useState<string>()
  const [stackViewport, setStackViewport] = useState<Types.IStackViewport>()
  const inputRef = useRef<HTMLInputElement>(null)
  // 保持回调引用稳定，避免 ImagingViewport 因父组件状态更新而反复销毁重建。
  const handleViewportReady = useCallback((viewport?: Types.IStackViewport) => setStackViewport(viewport), [])
  const handleViewportError = useCallback((message: string) => {
    setError(message)
    setStatus('二维视口渲染失败')
  }, [])

  /** 完成本地 Header 解析、空间排序、Worker 像素解码和 Volume 构建。 */
  async function importFiles(files: File[]) {
    setError(undefined); setProgress(0); setStatus('解析 DICOM headers…')
    try {
      const next = await loadLocalDicomSeries(files, (done, total) => setProgress(done / total * 45))
      setSeries(next)
      setVolumeId(undefined)
      setMetrics({})
      setWl({ width: next.metadata.windowWidth ?? 400, center: next.metadata.windowCenter ?? 40 })

      // 单张文件足以完成二维 DICOM 实验；MPR 和体渲染才要求多切片 Volume。
      if (next.imageIds.length === 1) {
        setProgress(100)
        setStatus('已加载单张 DICOM · MPR/三维体渲染需要导入完整序列')
        return
      }

      setStatus(`解码 ${next.imageIds.length} 个切片并构建 Volume…`); setProgress(50)
      // 第一阶段的 MPR 与体渲染共享这一份缓存 Volume。
      const built = await createVolume(next.imageIds)
      setVolumeId(built.volumeId); setMetrics(built.metrics); setProgress(100)
      setStatus(`已加载 ${next.imageIds.length} 个切片 · 所有数据仅保留在浏览器内`)
    } catch (reason) {
      const message = reason instanceof Error ? reason.message : '无法加载所选文件。'
      setError(message); setStatus('加载失败'); setProgress(0)
    }
  }

  /** Stack 视口重置；MPR/3D 视口会在创建时自行执行初始相机定位。 */
  function resetView() {
    stackViewport?.resetCamera()
    stackViewport?.render()
  }

  // 页面卸载时断开对本地 File/Blob 的引用，帮助浏览器回收内存。
  useEffect(() => () => releaseLocalData(), [])

  return <div className="app-shell">
    <header className="topbar"><div className="logo-mark">MI</div><div><h1>Medical Imaging Lab</h1><p>WebGL 2.0 · Cornerstone3D · Local only</p></div><span className="research-badge">RESEARCH / NOT FOR DIAGNOSIS</span></header>
    <div className="workspace">
      <aside className="left-panel">
        <div className="panel-label">PHASE 01 · EXPERIMENTS</div>
        <nav>{modes.map((item) => <button className={mode === item.id ? 'active' : ''} key={item.id} disabled={item.id !== 'stack' && !volumeId} onClick={() => setMode(item.id)}><i>{item.index}</i><span>{item.title}<small>{item.subtitle}</small></span></button>)}</nav>
        <section className="import-card"><h2>本地影像序列</h2><p>DICOM P10 · 支持多选<br />不上传任何文件</p><input ref={inputRef} hidden type="file" multiple accept=".dcm,application/dicom" onChange={(e) => importFiles(Array.from(e.target.files ?? []))} /><button className="import-button" onClick={() => inputRef.current?.click()}>＋ 选择 DICOM 文件</button>{series && <div className="series-item"><span>CT</span><div><strong>{series.metadata.seriesDescription || 'Local CT Series'}</strong><small>{series.imageIds.length} slices · {(series.totalBytes / 1048576).toFixed(1)} MiB</small></div></div>}</section>
        {mode === 'stack' && <WindowLevelPanel value={wl} onChange={setWl} />}
        {mode === 'volume' && <section className="preset-panel"><h2>体渲染预设</h2><button className={preset === 'CT-Bone' ? 'active' : ''} onClick={() => setPreset('CT-Bone')}>骨骼</button><button className={preset === 'CT-Soft-Tissue' ? 'active' : ''} onClick={() => setPreset('CT-Soft-Tissue')}>软组织</button></section>}
      </aside>
      <main className="stage">
        <div className="stage-toolbar"><div><b>{modes.find((item) => item.id === mode)?.title}</b><span>{mode === 'stack' ? '左键窗宽窗位 · 中键平移 · 右键缩放 · 滚轮切片' : mode === 'mpr' ? '左键十字定位 · 滚轮切片 · 患者坐标联动' : '左键旋转 · 中键平移 · 右键缩放'}</span></div><button onClick={resetView}>↺ 重置视图</button></div>
        <div className="stage-body">
          {!series && <div className="empty-state"><div className="scan-icon"><i /><i /><i /></div><h2>导入真实 DICOM 序列</h2><p>请选择同一 CT Series 的多个切片。系统将读取空间方向与位置，排序后在本地完成 Worker 解码和 GPU 渲染。</p><button onClick={() => inputRef.current?.click()}>选择本地文件</button><small>隐私：文件不会离开此浏览器</small></div>}
          {series && mode === 'stack' && <ImagingViewport imageIds={series.imageIds} wl={wl} onReady={handleViewportReady} onError={handleViewportError} />}
          {volumeId && mode === 'mpr' && <MprViewport volumeId={volumeId} />}
          {volumeId && mode === 'volume' && <VolumeViewport volumeId={volumeId} preset={preset} />}
          {error && <div className="error-banner">{error}</div>}
          <PerformancePanel series={series} metrics={metrics} />
        </div>
      </main>
      <MetadataPanel metadata={series?.metadata} metrics={metrics} wl={wl} />
    </div>
    <footer className="statusbar"><span className={error ? 'error-dot' : series ? 'ready-dot' : ''} /> <b>{status}</b><progress max="100" value={progress} /><span>WEBGL 2.0</span><span>{metrics.dimensions ? metrics.dimensions.join(' × ') : 'NO VOLUME'}</span><span>LPS PATIENT SPACE</span></footer>
  </div>
}
