# 三维体渲染

体数据由 dimensions、spacing、origin、direction 和标量体素共同定义。GPU 中通常以 3D texture 表示。对每个屏幕像素，从相机射线进入体包围盒的位置开始逐步采样（ray marching），Transfer Function 将 CT 强度映射为颜色和透明度，再按前向或后向 alpha compositing 合成。

骨窗预设让高 HU 体素具有较高不透明度；软组织预设强调较窄的中低 HU 范围。累积不透明度足够高时可 early ray termination，透明区域可通过更大步长或空域跳跃降低成本。

当前实现采用 Cornerstone3D/VTK 的 Volume3D 渲染管线和内置 CT 预设，输入是真实 DICOM Volume，不使用三维模型替代。
