# 性能与资源

面板中的文件大小、Header 解析时间、Volume 构建时间、FPS 和 frame time 来自浏览器实测。GPU texture memory 是 `voxelCount × bytesPerVoxel` 的理论下限估算，不等于驱动实际显存占用；浏览器没有可靠的通用显存查询 API。

已采用：Worker 解码、Streaming Volume、多视口共享 Volume、React 卸载时销毁引擎/工具组、限制 worker 数量。

后续方向：记录逐切片解码事件、交互时调整 sample distance、按需 render、Transferable ArrayBuffer 验证、纹理复用统计、`webglcontextlost/restored` 恢复策略，以及避免重复导入时的 ArrayBuffer 峰值。
