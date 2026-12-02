import './style.css'

// 文档首页的数据驱动章节列表；新增章节只需追加一项。
const chapters = [
  ['01', '渲染管线', '理解顶点如何经过着色器、图元装配与光栅化，最终成为屏幕上的像素。'],
  ['02', '坐标与矩阵', '掌握模型、观察、投影矩阵，以及局部空间到裁剪空间的完整变换。'],
  ['03', 'Buffer 与属性', '学习如何把顶点位置、颜色、法线和纹理坐标送入 GPU。'],
  ['04', '纹理与光照', '从纹理采样开始，逐步实现环境光、漫反射和高光。'],
  ['05', 'Three.js 入门', '用 Scene、Camera、Mesh 和 Renderer 快速搭建第一个 3D 场景。'],
  ['06', '动画与交互', '建立渲染循环，处理时间、窗口缩放、鼠标和相机控制。'],
]

// 当前文档站是轻量静态页面，直接生成语义化 HTML，无运行时框架依赖。
document.querySelector<HTMLDivElement>('#app')!.innerHTML = `
  <header class="nav">
    <a class="brand" href="#">WEBGL<span>.STUDY</span></a>
    <nav><a href="#roadmap">路线</a><a href="#concepts">概念</a><a href="#start">开始</a></nav>
  </header>
  <main>
    <section class="hero">
      <div class="eyebrow">LEARN · BUILD · RENDER</div>
      <h1>从一个像素开始，<br><em>理解实时图形。</em></h1>
      <p>一份由浅入深的 WebGL 中文学习手册。先看懂 GPU 如何工作，再用 Three.js 把想法变成可以交互的 3D 世界。</p>
      <div class="actions"><a class="primary" href="#roadmap">查看学习路线 →</a><a href="#start">运行示例</a></div>
      <div class="orb" aria-hidden="true"><div></div></div>
    </section>

    <section id="concepts" class="concepts">
      <div><strong>CPU</strong><span>准备数据与指令</span></div><b>→</b>
      <div><strong>VERTEX</strong><span>处理顶点位置</span></div><b>→</b>
      <div><strong>RASTER</strong><span>生成像素片段</span></div><b>→</b>
      <div><strong>FRAGMENT</strong><span>计算最终颜色</span></div>
    </section>

    <section id="roadmap" class="roadmap">
      <div class="section-head"><span>LEARNING PATH</span><h2>循序渐进的学习路线</h2></div>
      <div class="grid">${chapters.map(([n, title, text]) => `
        <article><span>${n}</span><h3>${title}</h3><p>${text}</p><a href="#start">阅读笔记 ↗</a></article>
      `).join('')}</div>
    </section>

    <section id="start" class="start">
      <div><span>FIRST PROJECT</span><h2>运行第一个 Three.js 场景</h2><p>仓库已经包含一个旋转立方体示例，支持轨道控制、响应式画布和高分屏渲染。</p></div>
      <pre><code><i># 安装全部 workspace 依赖</i>\npnpm install\n\n<i># 启动 Three.js 示例</i>\npnpm dev:demo</code></pre>
    </section>
  </main>
  <footer>WEBGL.STUDY <span>让图形编程变得可以理解。</span></footer>
`
