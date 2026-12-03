// 所有矩阵都使用 WebGL 常见的 column-major（列主序）Float32Array，
// 可以直接传给 gl.uniformMatrix4fv，不需要额外转置。
export type Mat4 = Float32Array

// 单位矩阵不改变坐标，常用作 View Matrix 的教学起点。
export function mat4Identity(): Mat4 { return new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]) }
// 矩阵乘法的顺序很重要：MVP = Projection × View × Model。
export function mat4Multiply(a: Mat4, b: Mat4): Mat4 {
  const out = new Float32Array(16)
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) out[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]
  return out
}
// 透视投影让远处物体显得更小；near/far 是裁剪平面的距离。
export function mat4Perspective(fov: number, aspect: number, near: number, far: number): Mat4 {
  const f = 1 / Math.tan(fov / 2), nf = 1 / (near - far)
  return new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0])
}
// 正交投影不产生远近缩放，适合 CAD、医学影像和几何教学。
export function mat4Ortho(left: number, right: number, bottom: number, top: number, near: number, far: number): Mat4 {
  return new Float32Array([2 / (right - left), 0, 0, 0, 0, 2 / (top - bottom), 0, 0, 0, 0, -2 / (far - near), 0, -(right + left) / (right - left), -(top + bottom) / (top - bottom), -(far + near) / (far - near), 1])
}
// Model Matrix 的基础操作：平移、缩放和绕 X/Y/Z 轴旋转。
export function mat4Translate(x: number, y: number, z: number): Mat4 { const m = mat4Identity(); m[12] = x; m[13] = y; m[14] = z; return m }
export function mat4Scale(s: number): Mat4 { const m = mat4Identity(); m[0] = m[5] = m[10] = s; return m }
export function mat4RotateX(r: number): Mat4 { const c = Math.cos(r), s = Math.sin(r); return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]) }
export function mat4RotateY(r: number): Mat4 { const c = Math.cos(r), s = Math.sin(r); return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]) }
export function mat4RotateZ(r: number): Mat4 { const c = Math.cos(r), s = Math.sin(r); return new Float32Array([c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]) }
// 仅供教学面板复算坐标；真实顶点变换仍由 GPU Vertex Shader 执行。
export function transformPoint(m: Mat4, p: [number, number, number]): [number, number, number, number] { return [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14], m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15]] }
