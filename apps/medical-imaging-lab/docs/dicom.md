# DICOM 解析

DICOM P10 文件包含 128 字节前导、`DICM` 标记、File Meta Information、Data Set 和 Pixel Data。当前实现用 dicom-parser 只解析到 `(7FE0,0010) Pixel Data` 前，提取 Rows、Columns、位深、间距、方向、位置、Rescale 与 VOI 标签。像素由 Cornerstone loader 解码。

切片排序不使用文件名。方向余弦的前 3 个值为 row，后 3 个值为 column，法向量 `n = row × column`，切片标量位置为 `dot(ImagePositionPatient, n)`。

CT HU：`HU = storedValue × RescaleSlope + RescaleIntercept`。匿名化不等于删除所有 metadata；应用不会主动显示或记录患者姓名与 ID。
