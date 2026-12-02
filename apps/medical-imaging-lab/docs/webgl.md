# WebGL 与显示管线

Cornerstone3D 在可用时通过 WebGL 2.0 渲染。CPU 负责解析元数据、安排解码与准备 TypedArray；GPU 使用纹理、着色器和颜色映射生成画面。

二维窗宽窗位把 HU 区间 `[level-width/2, level+width/2]` 映射到显示灰度 `[0,1]`，区间外截断。Cornerstone 将 VOI Range 传入渲染属性，在 shader/transfer function 阶段完成强度到颜色的映射，而不是修改原始体素。

患者坐标通常采用 DICOM LPS：+X 指向患者左侧、+Y 指向后侧、+Z 指向头侧；不能把数组索引直接当作普通世界坐标。
