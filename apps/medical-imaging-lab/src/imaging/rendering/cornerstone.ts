import {
  RenderingEngine,
  Enums as CoreEnums,
  imageLoader,
  init as initCore,
  volumeLoader,
  setVolumesForViewports,
  type Types,
} from '@cornerstonejs/core'
import { init as initDicomLoader, wadouri } from '@cornerstonejs/dicom-image-loader'
import {
  addTool,
  init as initTools,
  ToolGroupManager,
  WindowLevelTool,
  PanTool,
  ZoomTool,
  StackScrollTool,
  CrosshairsTool,
  TrackballRotateTool,
  Enums as ToolEnums,
} from '@cornerstonejs/tools'
import type { VolumeMetrics, WindowLevel } from '../../types/imaging'

let initialization: Promise<void> | undefined
const toolClasses = [WindowLevelTool, PanTool, ZoomTool, StackScrollTool, CrosshairsTool, TrackballRotateTool]

/**
 * 全局只初始化一次 Cornerstone Core、DICOM Loader 和交互工具。
 * 缓存 Promise 可以同时防止 React StrictMode 重挂载和并发初始化。
 */
export function initializeCornerstone() {
  if (!initialization) {
    initialization = (async () => {
      await initCore()
      // 使用一半逻辑核心，避免解码任务完全占满浏览器和系统 UI 线程。
      await initDicomLoader({ maxWebWorkers: Math.max(1, Math.floor((navigator.hardwareConcurrency || 2) / 2)) })
      initTools()
      toolClasses.forEach((tool) => {
        try { addTool(tool) } catch { /* React dev remount: already registered. */ }
      })
    })()
  }
  return initialization
}

/** 给一个或多个视口配置统一的鼠标操作：主键工具、中键平移、右键缩放、滚轮切片。 */
function addCommonTools(groupId: string, viewportIds: string[], engineId: string, primary: string) {
  ToolGroupManager.destroyToolGroup(groupId)
  const group = ToolGroupManager.createToolGroup(groupId)!
  ;[primary, PanTool.toolName, ZoomTool.toolName, StackScrollTool.toolName].forEach((name) => group.addTool(name))
  group.setToolActive(primary, { bindings: [{ mouseButton: ToolEnums.MouseBindings.Primary }] })
  group.setToolActive(PanTool.toolName, { bindings: [{ mouseButton: ToolEnums.MouseBindings.Auxiliary }] })
  group.setToolActive(ZoomTool.toolName, { bindings: [{ mouseButton: ToolEnums.MouseBindings.Secondary }] })
  group.setToolActive(StackScrollTool.toolName, { bindings: [{ mouseButton: ToolEnums.MouseBindings.Wheel }] })
  viewportIds.forEach((id) => group.addViewport(id, engineId))
  return group
}

/** 创建二维 Stack 视口；像素由 DICOM loader 解码并交给 Cornerstone 显示。 */
export async function createStackViewer(element: HTMLDivElement, imageIds: string[], wl: WindowLevel) {
  await initializeCornerstone()
  const engineId = `stack-engine-${crypto.randomUUID()}`
  const viewportId = 'stack-viewport'
  const engine = new RenderingEngine(engineId)
  engine.enableElement({ viewportId, element, type: CoreEnums.ViewportType.STACK, defaultOptions: { background: [0, 0, 0] } })
  const viewport = engine.getViewport(viewportId) as Types.IStackViewport
  // 默认打开序列中间层：首尾切片经常只包含少量人体组织，看起来会接近全黑。
  await viewport.setStack(imageIds, Math.floor(imageIds.length / 2))
  // React 刚挂载容器时 Cornerstone 可能仍保留初始画布尺寸；同步布局后再适配相机。
  engine.resize(true, true)
  viewport.resetCamera()
  // Cornerstone 使用 VOI lower/upper；UI 使用医学领域常见的 width/center。
  viewport.setProperties({ voiRange: { lower: wl.center - wl.width / 2, upper: wl.center + wl.width / 2 } })
  viewport.render()
  const groupId = `stack-tools-${engineId}`
  addCommonTools(groupId, [viewportId], engineId, WindowLevelTool.toolName)
  return { engine, viewport, groupId }
}

/**
 * 从排序后的 imageIds 构造 Image Volume。
 * Volume 的 origin、spacing、direction 来自 DICOM 元数据，而不是普通数组索引。
 */
export async function createVolume(imageIds: string[]) {
  await initializeCornerstone()
  const started = performance.now()
  const volumeId = `cornerstoneStreamingImageVolume:local-${crypto.randomUUID()}`

  // dicom-image-loader 5.x 会在首次读取每张 dicomfile 时，才把自然化后的
  // imagePixelModule / imagePlaneModule 元数据注册到 Cornerstone。若直接创建
  // Volume，Core 会在这些元数据尚不存在时读取 pixelRepresentation 并报错。
  // 这里分批预加载并缓存真实切片：既完成解码和元数据注册，也限制瞬时并发量。
  const decodeBatchSize = 6
  for (let start = 0; start < imageIds.length; start += decodeBatchSize) {
    const batch = imageIds.slice(start, start + decodeBatchSize)
    await Promise.all(batch.map((imageId) => imageLoader.loadAndCacheImage(imageId)))
  }

  // 所有切片都已在图像缓存中，直接从缓存构造共享 Volume，避免再次解码和复制。
  const volume = await volumeLoader.createAndCacheVolumeFromImages(volumeId, imageIds)
  // GPU 数值只能按体素类型估算；浏览器没有可靠的实际显存查询 API。
  const bits = volume.dataType?.includes('16') ? 2 : volume.dataType?.includes('32') ? 4 : 1
  const metrics: VolumeMetrics = {
    dimensions: [...volume.dimensions] as [number, number, number],
    spacing: [...volume.spacing] as [number, number, number],
    voxelCount: volume.numVoxels,
    cpuBytes: volume.sizeInBytes,
    theoreticalGpuBytes: volume.numVoxels * bits,
    buildTimeMs: performance.now() - started,
  }
  return { volume, volumeId, metrics }
}

/** 创建三个共享同一 Volume 的正交视口，并用 Crosshairs 在患者坐标中联动。 */
export async function createMprViewer(elements: Record<'axial' | 'coronal' | 'sagittal', HTMLDivElement>, volumeId: string) {
  const engineId = `mpr-engine-${crypto.randomUUID()}`
  const engine = new RenderingEngine(engineId)
  const definitions = [
    ['axial', CoreEnums.OrientationAxis.AXIAL],
    ['coronal', CoreEnums.OrientationAxis.CORONAL],
    ['sagittal', CoreEnums.OrientationAxis.SAGITTAL],
  ] as const
  engine.setViewports(definitions.map(([id, orientation]) => ({
    viewportId: id,
    element: elements[id],
    type: CoreEnums.ViewportType.ORTHOGRAPHIC,
    defaultOptions: { orientation, background: [0, 0, 0] as Types.Point3 },
  })))
  // 三视口只引用一次缓存 Volume，避免复制整份 CT 体素数组。
  await setVolumesForViewports(engine, [{ volumeId }], definitions.map(([id]) => id))
  const groupId = `mpr-tools-${engineId}`
  ToolGroupManager.destroyToolGroup(groupId)
  const group = ToolGroupManager.createToolGroup(groupId)!
  ;[CrosshairsTool, PanTool, ZoomTool, StackScrollTool].forEach((tool) => group.addTool(tool.toolName))
  group.setToolActive(CrosshairsTool.toolName, { bindings: [{ mouseButton: ToolEnums.MouseBindings.Primary }] })
  group.setToolActive(PanTool.toolName, { bindings: [{ mouseButton: ToolEnums.MouseBindings.Auxiliary }] })
  group.setToolActive(ZoomTool.toolName, { bindings: [{ mouseButton: ToolEnums.MouseBindings.Secondary }] })
  group.setToolActive(StackScrollTool.toolName, { bindings: [{ mouseButton: ToolEnums.MouseBindings.Wheel }] })
  definitions.forEach(([id]) => group.addViewport(id, engineId))
  engine.renderViewports(definitions.map(([id]) => id))
  return { engine, groupId }
}

/** 创建使用 GPU ray casting 的三维 Volume 视口。 */
export async function createVolumeViewer(element: HTMLDivElement, volumeId: string, preset: string) {
  const engineId = `volume-engine-${crypto.randomUUID()}`
  const viewportId = 'volume-3d'
  const engine = new RenderingEngine(engineId)
  engine.enableElement({ viewportId, element, type: CoreEnums.ViewportType.VOLUME_3D, defaultOptions: { background: [0, 0, 0] } })
  await setVolumesForViewports(engine, [{ volumeId }], [viewportId])
  const viewport = engine.getViewport(viewportId) as Types.IVolumeViewport
  // preset 内含颜色与透明度 Transfer Function，例如 CT-Bone。
  viewport.setProperties({ preset })
  viewport.resetCamera()
  viewport.render()
  const groupId = `volume-tools-${engineId}`
  addCommonTools(groupId, [viewportId], engineId, TrackballRotateTool.toolName)
  return { engine, viewport, groupId }
}

/** React 组件卸载时同步释放 ToolGroup、WebGL 上下文相关资源和事件监听。 */
export function destroyViewer(engine?: RenderingEngine, groupId?: string) {
  if (groupId) ToolGroupManager.destroyToolGroup(groupId)
  engine?.destroy()
}

/** 释放本地 Blob 引用；不会对用户磁盘上的原文件做任何修改。 */
export function releaseLocalData() {
  wadouri.fileManager.purge()
}
