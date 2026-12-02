/** 第一阶段的三个可视化工作区。 */
export type LabMode = 'stack' | 'mpr' | 'volume'

/** 只包含渲染和教学需要的 DICOM 标签，不保存患者身份字段。 */
export interface DicomMetadata {
  rows?: number
  columns?: number
  bitsAllocated?: number
  bitsStored?: number
  pixelSpacing?: number[]
  sliceThickness?: number
  imagePositionPatient?: number[]
  imageOrientationPatient?: number[]
  rescaleSlope: number
  rescaleIntercept: number
  windowWidth?: number
  windowCenter?: number
  modality?: string
  seriesDescription?: string
}

/** 一次本地导入并按患者空间排序后的序列描述。 */
export interface DicomSeries {
  imageIds: string[]
  metadata: DicomMetadata
  files: File[]
  totalBytes: number
  parseTimeMs: number
}

/** 实测与理论估算的体数据性能指标；UI 会明确区分两者。 */
export interface VolumeMetrics {
  dimensions?: [number, number, number]
  spacing?: [number, number, number]
  voxelCount?: number
  cpuBytes?: number
  theoreticalGpuBytes?: number
  buildTimeMs?: number
}

/** 医学窗宽/窗位：width 控制灰度范围，center 控制范围中心。 */
export interface WindowLevel {
  width: number
  center: number
}
