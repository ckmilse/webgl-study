import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import './style.css'

// WebGLRenderer 会把场景绘制到这个 canvas；其余页面内容仍由普通 HTML/CSS 管理。
const canvas = document.querySelector<HTMLCanvasElement>('#scene')!

// Scene 是所有 3D 对象、灯光的根容器；背景色会在每帧绘制前清屏。
const scene = new THREE.Scene()
scene.background = new THREE.Color('#080b09')

// 透视相机模拟近大远小：45° 垂直视角，宽高比随窗口变化。
const camera = new THREE.PerspectiveCamera(45, innerWidth / innerHeight, 0.1, 100)
camera.position.set(3, 2, 5)

// antialias 开启多重采样抗锯齿；像素比上限 2 可控制高分屏 GPU 开销。
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
renderer.setSize(innerWidth, innerHeight)

// BoxGeometry 保存顶点/索引数据，MeshStandardMaterial 使用基于物理的光照模型。
const geometry = new THREE.BoxGeometry(1.8, 1.8, 1.8, 8, 8, 8)
const material = new THREE.MeshStandardMaterial({ color: '#64ef98', roughness: 0.25, metalness: 0.15 })
const cube = new THREE.Mesh(geometry, material)
scene.add(cube)

// EdgesGeometry 提取立方体边线；作为 cube 子节点后会自动继承它的变换。
const wireframe = new THREE.LineSegments(
  new THREE.EdgesGeometry(geometry),
  new THREE.LineBasicMaterial({ color: '#d8ffe6', transparent: true, opacity: 0.45 }),
)
cube.add(wireframe)

// 半球光提供柔和环境照明，方向光负责产生明显的明暗方向。
scene.add(new THREE.HemisphereLight('#d9ffe5', '#123420', 2.2))
const light = new THREE.DirectionalLight('#ffffff', 4)
light.position.set(3, 4, 5)
scene.add(light)

// OrbitControls 把鼠标拖拽/滚轮转换为相机环绕、缩放和平移。
const controls = new OrbitControls(camera, canvas)
controls.enableDamping = true
controls.autoRotate = true
controls.autoRotateSpeed = 1.2

// Clock 提供与刷新率无关的秒数，避免动画速度依赖显示器帧率。
const clock = new THREE.Clock()
function animate() {
  const elapsed = clock.getElapsedTime()
  // 正弦函数让立方体沿 Y 轴平滑上下漂浮。
  cube.position.y = Math.sin(elapsed * 1.2) * 0.12
  // 开启 damping/autoRotate 时，每帧必须调用 controls.update()。
  controls.update()
  renderer.render(scene, camera)
  // requestAnimationFrame 在浏览器下一次绘制前继续渲染循环。
  requestAnimationFrame(animate)
}
animate()

// 尺寸变化后同步更新相机宽高比和 WebGL drawing buffer，避免画面拉伸。
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight
  camera.updateProjectionMatrix()
  renderer.setSize(innerWidth, innerHeight)
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
})
