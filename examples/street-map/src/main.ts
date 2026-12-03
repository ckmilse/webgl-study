import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import maplibregl, { type Map as MapLibreMap } from 'maplibre-gl'
import './style.css'

type Mode = 'procedural' | 'geojson' | 'maplibre'
const app = document.querySelector<HTMLDivElement>('#app')!
app.innerHTML = `<div class="shell"><aside class="panel"><div class="eyebrow">WEBGL STUDY / STREET MAP LAB</div><h1>街道地图<br>三种做法</h1><p class="intro">同一组道路数据，分别用纯 Three.js、GeoJSON 几何和 MapLibre 自定义图层实现。点击左侧切换。</p><div class="tabs"><button data-mode="procedural" class="active">01 · 程序化道路</button><button data-mode="geojson">02 · GeoJSON 道路</button><button data-mode="maplibre">03 · MapLibre + Three</button></div><p class="note">01 不依赖地图服务<br>02 适合自己的道路/轨迹数据<br>03 适合真实底图、缩放和定位<br><br>地图底图：OpenStreetMap</p></aside><section class="stage"><div id="map" class="hidden"></div><canvas id="scene"></canvas><div class="badge" id="badge">PURE THREE / PROCEDURAL</div></section></div>`

const canvas = document.querySelector<HTMLCanvasElement>('#scene')!
const stage = document.querySelector<HTMLElement>('.stage')!
const badge = document.querySelector<HTMLDivElement>('#badge')!
const scene = new THREE.Scene()
scene.background = new THREE.Color('#09100d')
const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 1000)
camera.position.set(7, 7, 8)
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
const controls = new OrbitControls(camera, canvas)
controls.enableDamping = true
controls.target.set(0, 0, 0)
scene.add(new THREE.HemisphereLight('#d8ffe4', '#14231a', 2.5))
const sun = new THREE.DirectionalLight('#ffffff', 4)
sun.position.set(4, 8, 5)
scene.add(sun)

const roadMaterial = new THREE.MeshStandardMaterial({ color: '#34453a', roughness: .92 })
const lineMaterial = new THREE.MeshBasicMaterial({ color: '#b7d8bd' })
const blockMaterial = new THREE.MeshStandardMaterial({ color: '#1c2c21', roughness: 1 })
const mapGroup = new THREE.Group()
scene.add(mapGroup)

const streets = [
  [[-6, -3], [-2, -1], [2, -1], [6, 2]],
  [[-5, 3], [-2, 1], [2, 2], [6, 4]],
  [[-4, -5], [-2, -1], [-2, 1], [-1, 5]],
  [[3, -4], [2, -1], [2, 2], [3, 5]],
] as [number, number][][]

function addRoad(points: [number, number][], width = .52) {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, y]) => new THREE.Vector3(x, 0.08, y)))
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 40, width, 6, false), roadMaterial)
  mapGroup.add(mesh)
  const center = new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(40)), lineMaterial)
  mapGroup.add(center)
}

function addBlocks() {
  for (let x = -5; x <= 5; x += 2) for (let y = -4; y <= 4; y += 2) {
    if ((x === -1 || x === 1) && y > -2) continue
    const h = .18 + ((Math.abs(x * 7 + y * 11) % 7) / 7) * .6
    const b = new THREE.Mesh(new THREE.BoxGeometry(1.1, h, 1.1), blockMaterial)
    b.position.set(x, h / 2, y)
    mapGroup.add(b)
  }
}

function geoJsonRoads() {
  return { type: 'FeatureCollection', features: streets.map((road) => ({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: road } })) }
}

function clearThreeMap() { while (mapGroup.children.length) { const child = mapGroup.children.pop()!; child.traverse((obj) => { if (obj instanceof THREE.Mesh || obj instanceof THREE.Line) { obj.geometry.dispose(); } }); } }
function renderThreeMode(mode: Exclude<Mode, 'maplibre'>) {
  clearThreeMap()
  addBlocks()
  const roads = mode === 'geojson' ? geoJsonRoads().features.map((feature) => feature.geometry.coordinates as [number, number][]) : streets
  roads.forEach((road) => addRoad(road, mode === 'geojson' ? .42 : .52))
  camera.position.set(7, 7, 8)
  controls.target.set(0, 0, 0)
  canvas.classList.remove('hidden')
}

let map: MapLibreMap | undefined
let mapThreeRenderer: THREE.WebGLRenderer | undefined
const mapThreeScene = new THREE.Scene()
const mapThreeCamera = new THREE.Camera()
function renderMapLibre() {
  canvas.classList.add('hidden')
  document.querySelector('#map')!.classList.remove('hidden')
  if (map) return
  map = new maplibregl.Map({
    container: 'map',
    center: [121.4737, 31.2304],
    zoom: 13,
    pitch: 48,
    bearing: -15,
    style: { version: 8, sources: { osm: { type: 'raster', tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'], tileSize: 256, attribution: '© OpenStreetMap contributors' } }, layers: [{ id: 'osm', type: 'raster', source: 'osm' }] },
  })
  map.addControl(new maplibregl.NavigationControl(), 'top-right')
  map.on('load', () => {
    map!.addSource('route', { type: 'geojson', data: { type: 'Feature', geometry: { type: 'LineString', coordinates: [[121.455, 31.225], [121.465, 31.228], [121.475, 31.232], [121.488, 31.238]] }, properties: {} } })
    map!.addLayer({ id: 'route', type: 'line', source: 'route', paint: { 'line-color': '#e96955', 'line-width': 6, 'line-opacity': .92 } })
    map!.addLayer({ id: 'route-casing', type: 'line', source: 'route', paint: { 'line-color': '#fff1d0', 'line-width': 10, 'line-opacity': .45 } }, 'route')
    map!.addLayer({
      id: 'three-route',
      type: 'custom',
      renderingMode: '3d',
      onAdd: (mapInstance, gl) => {
        mapThreeRenderer = new THREE.WebGLRenderer({ canvas: mapInstance.getCanvas(), context: gl })
        mapThreeRenderer.autoClear = false
        const route = [[121.455, 31.225], [121.465, 31.228], [121.475, 31.232], [121.488, 31.238]]
        const points = route.map(([lng, lat]) => {
          const coordinate = maplibregl.MercatorCoordinate.fromLngLat({ lng, lat }, 0)
          return new THREE.Vector3(coordinate.x, -coordinate.y, coordinate.meterInMercatorCoordinateUnits() * 18)
        })
        const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), new THREE.LineBasicMaterial({ color: '#ffce75' }))
        mapThreeScene.add(line)
        const end = points[points.length - 1]
        const marker = new THREE.Mesh(new THREE.CylinderGeometry(.00018, .00018, .002, 12), new THREE.MeshBasicMaterial({ color: '#ff755f' }))
        marker.position.copy(end)
        mapThreeScene.add(marker)
      },
      render: (_gl, renderInput) => {
        mapThreeCamera.projectionMatrix = new THREE.Matrix4().fromArray(renderInput.modelViewProjectionMatrix)
        mapThreeRenderer?.resetState()
        mapThreeRenderer?.render(mapThreeScene, mapThreeCamera)
        map!.triggerRepaint()
      },
    })
  })
}

function selectMode(mode: Mode) {
  document.querySelectorAll<HTMLButtonElement>('[data-mode]').forEach((button) => button.classList.toggle('active', button.dataset.mode === mode))
  document.querySelector('#map')!.classList.toggle('hidden', mode !== 'maplibre')
  badge.textContent = mode === 'procedural' ? 'PURE THREE / PROCEDURAL' : mode === 'geojson' ? 'PURE THREE / GEOJSON' : 'MAPLIBRE / CUSTOM DATA'
  if (mode === 'maplibre') renderMapLibre()
  else { renderThreeMode(mode); map?.remove(); map = undefined; mapThreeRenderer = undefined; mapThreeScene.clear() }
}
document.querySelectorAll<HTMLButtonElement>('[data-mode]').forEach((button) => button.addEventListener('click', () => selectMode(button.dataset.mode as Mode)))
selectMode('procedural')

function resize() { const rect = stage.getBoundingClientRect(); camera.aspect = rect.width / rect.height; camera.updateProjectionMatrix(); renderer.setSize(rect.width, rect.height, false) }
addEventListener('resize', resize); resize()
function animate() { controls.update(); renderer.render(scene, camera); requestAnimationFrame(animate) }
animate()
