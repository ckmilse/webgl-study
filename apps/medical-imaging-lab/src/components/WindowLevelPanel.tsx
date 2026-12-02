import type { WindowLevel } from '../types/imaging'

const presets = [
  { label: '肺窗', width: 1500, center: -600 },
  { label: '骨窗', width: 2000, center: 300 },
  { label: '软组织', width: 400, center: 40 },
]

/** CT 窗宽窗位预设、滑块和线性灰度映射示意。 */
export function WindowLevelPanel({ value, onChange }: { value: WindowLevel; onChange: (next: WindowLevel) => void }) {
  // 显示区间为 [center - width/2, center + width/2]，区间外分别截断为黑/白。
  const low = value.center - value.width / 2
  const high = value.center + value.width / 2
  return <section className="wl-panel">
    <div className="preset-row">{presets.map((preset) => <button key={preset.label} onClick={() => onChange(preset)}>{preset.label}</button>)}</div>
    <label><span>Window Width <b>{Math.round(value.width)}</b></span><input type="range" min="1" max="4000" value={value.width} onChange={(e) => onChange({ ...value, width: Number(e.target.value) })} /></label>
    <label><span>Window Level <b>{Math.round(value.center)}</b></span><input type="range" min="-1200" max="1800" value={value.center} onChange={(e) => onChange({ ...value, center: Number(e.target.value) })} /></label>
    <div className="curve" aria-label="窗宽窗位灰度映射曲线">
      <svg viewBox="0 0 240 72" preserveAspectRatio="none"><path d={`M0,68 L${Math.max(0, Math.min(240, ((low + 1200) / 3000) * 240))},68 L${Math.max(0, Math.min(240, ((high + 1200) / 3000) * 240))},4 L240,4`} /></svg>
      <span>{Math.round(low)} HU</span><span>{Math.round(high)} HU</span>
    </div>
    <p className="formula">HU = stored pixel × {value ? 'Rescale Slope' : 'slope'} + Rescale Intercept</p>
  </section>
}
