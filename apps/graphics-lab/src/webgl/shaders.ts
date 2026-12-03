// Demo 01：attribute 从 GPU Buffer 读取二维坐标；gl_Position 决定位置，
// gl_PointSize 决定光栅化后的点精灵大小。
export const pointVertex = `attribute vec2 a_position;
uniform float u_pointSize;
void main() {
  gl_Position = vec4(a_position, 0.0, 1.0);
  gl_PointSize = u_pointSize;
}`
// Demo 01：片元着色器为每一个点片元写入最终颜色。
export const pointFragment = `precision mediump float;
uniform vec4 u_color;
void main() { gl_FragColor = u_color; }`

// Demo 02/03：v_color 会在光栅化阶段按重心坐标插值。
export const triangleVertex = `attribute vec2 a_position;
attribute vec3 a_color;
varying vec3 v_color;
void main() { gl_Position = vec4(a_position, 0.0, 1.0); v_color = a_color; }`
// 纯色模式使用 uniform；顶点颜色模式使用插值后的 varying。
export const triangleFragment = `precision mediump float;
uniform vec4 u_color;
uniform bool u_useVertexColor;
varying vec3 v_color;
void main() { gl_FragColor = u_useVertexColor ? vec4(v_color, 1.0) : u_color; }`

// Demo 04：u_mvp 把模型坐标送到裁剪空间；u_model 只用于变换法线。
export const cubeVertex = `attribute vec3 a_position;
attribute vec3 a_color;
attribute vec3 a_normal;
uniform mat4 u_mvp;
uniform mat4 u_model;
varying vec3 v_color;
varying vec3 v_normal;
void main() { gl_Position = u_mvp * vec4(a_position, 1.0); v_color = a_color; v_normal = mat3(u_model) * a_normal; }`
// Lambert 光照是教学版：环境光 + max(dot(N, L), 0) 的漫反射项。
export const cubeFragment = `precision mediump float;
uniform bool u_lit;
uniform vec3 u_lightDirection;
varying vec3 v_color;
varying vec3 v_normal;
void main() { float light = 0.35 + 0.65 * max(dot(normalize(v_normal), normalize(u_lightDirection)), 0.0); gl_FragColor = vec4(u_lit ? v_color * light : v_color, 1.0); }`

// 辅助网格也由 WebGL 绘制，不使用 CSS/SVG 冒充光栅化。
export const gridVertex = `attribute vec2 a_position;
void main() { gl_Position = vec4(a_position, 0.0, 1.0); }`
export const gridFragment = `precision mediump float;
uniform vec4 u_color;
void main() { gl_FragColor = u_color; }`
