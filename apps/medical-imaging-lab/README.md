# Medical Imaging Lab

浏览器本地运行的医学影像学习实验台。第一阶段使用 Cornerstone3D 5.24.0 完成真实 DICOM P10 文件的解析、二维渲染、窗宽窗位、MPR 与 CT 体渲染。

> 仅用于技术学习，不用于临床诊断。影像始终在浏览器本地处理，不会上传到服务器。

## 运行

在 monorepo 根目录执行：

```bash
pnpm install
pnpm dev:medical
```

生产构建：

```bash
pnpm --filter @webgl-study/medical-imaging-lab build
```

需要支持 WebGL 2.0 的现代桌面浏览器。推荐 Chrome 或 Edge。

## 数据

点击“选择 DICOM 文件”，一次多选同一 CT Series 的 DICOM P10 切片。文件不会上传。请勿在截图、日志或代码仓库中放入含患者身份信息的数据。

本仓库不附带大型 DICOM 数据。可自行从许可明确的公开数据集获取匿名化数据，例如 The Cancer Imaging Archive；下载与使用前应核对具体 Collection 的 Data Usage Policy。

## 已实现（第一阶段）

- 本地多文件 DICOM P10 导入与错误提示
- Header 元数据解析；依据 Image Position Patient 和 Image Orientation Patient 排序
- Cornerstone Worker 解码与真实像素渲染
- Stack 滚轮切片、平移、缩放、重置和鼠标窗宽窗位
- 肺窗、骨窗、软组织预设和 Slider 调整
- 同一 Volume 的 Axial / Coronal / Sagittal MPR 与十字定位
- 基于真实 CT Volume 的 GPU 体渲染、旋转、平移、缩放及预设
- 实测加载/构建时间、FPS，以及明确标注的 GPU 理论内存估算

## 已知限制

- 当前按一次选择视作一个 Series，尚未按 SeriesInstanceUID 自动拆组。
- 多帧 DICOM、非 CT 模态和极端倾斜采集尚未专项验证。
- GPU 显存使用量无法通过标准 Web API 可靠读取，只展示按体素格式计算的理论值。
- 体渲染使用 Cornerstone/VTK 内置 CT Transfer Function 预设，尚未提供自定义控制点编辑器。
- 当前未捆绑公开测试数据，因此必须由使用者本地选择合法、匿名化的 DICOM 数据做功能验收。
- 第二阶段原生 WebGL 实验按任务要求尚未开始。

## 文档

- [架构](docs/architecture.md)
- [DICOM](docs/dicom.md)
- [WebGL](docs/webgl.md)
- [体渲染](docs/volume-rendering.md)
- [性能](docs/performance.md)
- [面试知识](docs/interview.md)
