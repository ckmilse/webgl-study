# 技术架构

应用分为 React 工作站 UI、DICOM loader、Cornerstone 渲染适配层和性能指标层。UI 不直接解析像素；`localDicom.ts` 读取 P10 Header 并完成患者空间排序，Cornerstone DICOM Image Loader 在 Worker 中解码像素。一个 Streaming Image Volume 被 MPR 和三维视口共享，避免为每个视口复制体数据。

数据流：`File[] → Header parse/sort → wadouri imageIds → Stack / Streaming Volume → MPR + Volume3D`。

卸载时销毁 RenderingEngine 和 ToolGroup；重新导入前清理 fileManager。影像不经过网络接口。
