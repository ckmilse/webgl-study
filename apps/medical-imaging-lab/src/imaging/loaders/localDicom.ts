import dicomParser, { type DataSet } from 'dicom-parser'
import { wadouri } from '@cornerstonejs/dicom-image-loader'
import type { DicomMetadata, DicomSeries } from '../../types/imaging'

interface ParsedFile {
  file: File
  dataSet: DataSet
  position: number
}

/** 把 DICOM 的多值字符串（用反斜杠分隔）转换为有限数字数组。 */
const numbers = (value?: string) =>
  value?.split('\\').map(Number).filter(Number.isFinite)

const firstNumber = (dataSet: DataSet, tag: string) => {
  const value = Number(dataSet.string(tag)?.split('\\')[0])
  return Number.isFinite(value) ? value : undefined
}

/** 三维向量叉积：row × column 得到切片平面的法向量。 */
function cross(a: number[], b: number[]) {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ]
}

/**
 * 计算切片在患者坐标系中的一维位置。
 *
 * 不能使用文件名排序。DICOM 的 ImageOrientationPatient 给出行、列方向余弦，
 * ImagePositionPatient 给出首个体素的 LPS 世界坐标。位置向法向量投影后，
 * 才能正确排序轴向、斜位或文件名无序的序列。
 */
function spatialPosition(dataSet: DataSet) {
  const orientation = numbers(dataSet.string('x00200037'))
  const position = numbers(dataSet.string('x00200032'))
  if (orientation?.length === 6 && position?.length === 3) {
    const normal = cross(orientation.slice(0, 3), orientation.slice(3, 6))
    return position.reduce((sum, value, index) => sum + value * normal[index], 0)
  }
  // 缺失空间标签时才回退到 SliceLocation / InstanceNumber。
  return firstNumber(dataSet, 'x00201041') ?? firstNumber(dataSet, 'x00200013') ?? 0
}

/** 从首张切片提取当前 UI 需要展示的非患者身份元数据。 */
function metadataFrom(dataSet: DataSet): DicomMetadata {
  return {
    rows: dataSet.uint16('x00280010'),
    columns: dataSet.uint16('x00280011'),
    bitsAllocated: dataSet.uint16('x00280100'),
    bitsStored: dataSet.uint16('x00280101'),
    pixelSpacing: numbers(dataSet.string('x00280030')),
    sliceThickness: firstNumber(dataSet, 'x00180050'),
    imagePositionPatient: numbers(dataSet.string('x00200032')),
    imageOrientationPatient: numbers(dataSet.string('x00200037')),
    rescaleSlope: firstNumber(dataSet, 'x00281053') ?? 1,
    rescaleIntercept: firstNumber(dataSet, 'x00281052') ?? 0,
    windowWidth: firstNumber(dataSet, 'x00281051'),
    windowCenter: firstNumber(dataSet, 'x00281050'),
    modality: dataSet.string('x00080060'),
    seriesDescription: dataSet.string('x0008103e'),
  }
}

/**
 * 解析并注册一组本地 DICOM P10 文件。
 * Header 解析在 Pixel Data 标签前停止；真正的像素解码随后交给 Cornerstone Worker。
 */
export async function loadLocalDicomSeries(
  files: File[],
  onProgress: (done: number, total: number) => void,
): Promise<DicomSeries> {
  if (!files.length) throw new Error('请选择至少一个 DICOM 文件。')
  const started = performance.now()
  const parsed: ParsedFile[] = []

  // 逐文件处理可持续上报进度，并在具体文件损坏时给出可定位的错误。
  for (let index = 0; index < files.length; index += 1) {
    const file = files[index]
    try {
      const bytes = new Uint8Array(await file.arrayBuffer())
      // x7fe00010 是 Pixel Data；这里只读 Header，避免在主线程解码大像素块。
      const dataSet = dicomParser.parseDicom(bytes, { untilTag: 'x7fe00010' })
      parsed.push({ file, dataSet, position: spatialPosition(dataSet) })
    } catch (error) {
      throw new Error(`${file.name} 不是可解析的 DICOM P10 文件：${error instanceof Error ? error.message : '未知错误'}`)
    }
    onProgress(index + 1, files.length)
  }

  // 先按患者空间排序，再注册 fileManager，确保 imageIds 顺序就是体数据 Z 顺序。
  parsed.sort((a, b) => a.position - b.position)
  // 清理上一次导入留下的 Blob 引用，避免多次导入导致内存持续增长。
  wadouri.fileManager.purge()
  const imageIds = parsed.map(({ file }) => wadouri.fileManager.add(file))

  return {
    imageIds,
    metadata: metadataFrom(parsed[0].dataSet),
    files: parsed.map(({ file }) => file),
    totalBytes: parsed.reduce((sum, { file }) => sum + file.size, 0),
    parseTimeMs: performance.now() - started,
  }
}
