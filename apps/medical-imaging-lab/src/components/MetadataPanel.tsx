import type { DicomMetadata, VolumeMetrics, WindowLevel } from '../types/imaging'

const format = (value: unknown): string => Array.isArray(value)
  ? value.map((n) => Number(n).toFixed(3)).join(' \\ ')
  : value == null ? '—' : String(value)

/** 展示允许公开的影像空间/像素元数据以及 Volume 内存信息。 */
export function MetadataPanel({ metadata, metrics, wl }: { metadata?: DicomMetadata; metrics: VolumeMetrics; wl: WindowLevel }) {
  const fields: [string, unknown][] = [
    ['Rows / Columns', metadata ? `${metadata.rows ?? '—'} × ${metadata.columns ?? '—'}` : '—'],
    ['Bits Allocated', metadata?.bitsAllocated], ['Bits Stored', metadata?.bitsStored],
    ['Pixel Spacing', metadata?.pixelSpacing], ['Slice Thickness', metadata?.sliceThickness],
    ['Image Position Patient', metadata?.imagePositionPatient], ['Image Orientation Patient', metadata?.imageOrientationPatient],
    ['Rescale Slope', metadata?.rescaleSlope], ['Rescale Intercept', metadata?.rescaleIntercept],
    ['Window Width', Math.round(wl.width)], ['Window Center', Math.round(wl.center)],
  ]
  return <aside className="right-panel">
    <section><h2>影像元数据</h2><div className="meta-list">{fields.map(([label, value]) => <div key={label}><span>{label}</span><strong>{format(value)}</strong></div>)}</div></section>
    <section><h2>Volume</h2><div className="meta-list compact">
      <div><span>Dimensions</span><strong>{metrics.dimensions?.join(' × ') ?? '—'}</strong></div>
      <div><span>Voxel spacing</span><strong>{format(metrics.spacing)}</strong></div>
      <div><span>Voxel count</span><strong>{metrics.voxelCount?.toLocaleString() ?? '—'}</strong></div>
      <div><span>CPU memory · 实测</span><strong>{metrics.cpuBytes ? `${(metrics.cpuBytes / 1048576).toFixed(1)} MiB` : '—'}</strong></div>
      <div><span>GPU texture · 理论</span><strong>{metrics.theoreticalGpuBytes ? `${(metrics.theoreticalGpuBytes / 1048576).toFixed(1)} MiB` : '—'}</strong></div>
    </div></section>
  </aside>
}
