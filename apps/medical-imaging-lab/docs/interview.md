# 面试知识点

## 为什么不能按文件名排序切片？

文件名不属于 DICOM 空间模型。应从 Image Orientation Patient 计算平面法向量，再把 Image Position Patient 投影到法向量排序。

## Stored value、Modality value 和 Display value 有何区别？

Stored value 是文件内像素；CT 通过 slope/intercept 转为 HU；VOI/window 再把 HU 映射到显示灰度。改变窗宽窗位不应改变原始像素。

## MPR 为什么要使用 spacing 和 direction？

数组索引只表示体素序号。正确的物理位置还取决于各轴间距、原点和方向矩阵，否则冠状/矢状比例与定位都会错误。

## 体渲染和表面渲染有什么区别？

体渲染沿射线采样整个标量场，并通过 Transfer Function 合成；表面渲染先提取等值面再光栅化三角形。前者保留内部密度信息，成本通常更高。

## 如何控制大体数据的内存峰值？

Worker 解码时转移 ArrayBuffer、共享同一 Volume、避免中间数组复制、渐进加载、按需缓存、及时销毁纹理和 loader cache，并用真实峰值测量验证优化。
