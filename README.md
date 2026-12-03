# WebGL Study

一个用于学习 WebGL 与 Three.js 的 pnpm monorepo。

## 开始使用

```bash
pnpm install
pnpm dev
```

打开终端显示的地址即可浏览学习文档。

单独启动 Three.js 示例：

```bash
pnpm dev:demo
```

启动街道地图方案对比：

```bash
pnpm dev:street
```

该示例包含程序化道路、GeoJSON 道路，以及 MapLibre + Three.js/地图底图三种方案。

启动医学影像实验台：

```bash
pnpm dev:medical
```

启动 WebGL / WebGPU 图形学实验室（当前阶段 Demo 01–04）：

```bash
pnpm dev:graphics
```

构建全部项目：

```bash
pnpm build
```

## 目录

```text
apps/docs/             WebGL 中文学习文档
apps/medical-imaging-lab/ 医学影像实验台
examples/three-basic/  Three.js 入门示例
```
