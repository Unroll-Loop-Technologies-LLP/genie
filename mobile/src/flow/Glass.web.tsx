import { useLayoutEffect, useRef, useState } from 'react';
import { VectorGlass, type GlassProps } from './VectorGlass';
import { VS, FS } from './shaders';

// Only the glass is painted by WebGL. Native press targets remain accessible.
function init(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: false, preserveDrawingBuffer: true });
  if (!gl) return;
  const program = gl.createProgram()!;
  const buffer = gl.createBuffer();
  const shaders = [VS, FS].map((source, i) => {
    const shader = gl.createShader(i ? gl.FRAGMENT_SHADER : gl.VERTEX_SHADER)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    return shader;
  });
  gl.linkProgram(program);
  function dispose() {
    gl!.deleteBuffer(buffer);
    shaders.forEach((s) => gl!.deleteShader(s));
    gl!.deleteProgram(program);
  }
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    dispose();
    return;
  }
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const pos = gl.getAttribLocation(program, 'a');
  gl.enableVertexAttribArray(pos);
  gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0);
  const u = (name: string) => gl.getUniformLocation(program, name);
  const slots = ['uRes', 'uDpr', 'uView', 'uB', 'uAcc', 'uTap', 'uSw'].map(u);
  return {
    dispose,
    draw({ scale, frame: f }: GlassProps) {
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      const w = Math.round(880 * scale * ratio),
        h = Math.round(224 * scale * ratio);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, w, h);
      gl.uniform2f(slots[0], w, h);
      gl.uniform1f(slots[1], ratio);
      gl.uniform3f(slots[2], 440 * scale, 80 * scale, scale);
      gl.uniform3f(slots[3], f.x, f.rise, f.sx);
      gl.uniform3fv(slots[4], f.acc);
      gl.uniform3f(slots[5], ...f.tap, 0);
      gl.uniform1f(slots[6], f.sw);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}
export function Glass(props: GlassProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const renderer = useRef<ReturnType<typeof init>>(undefined);
  const [fallback, setFallback] = useState(false);
  useLayoutEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const lost = () => setFallback(true);
    el.addEventListener('webglcontextlost', lost);
    renderer.current = init(el);
    if (!renderer.current) lost();
    return () => {
      el.removeEventListener('webglcontextlost', lost);
      renderer.current?.dispose();
      renderer.current = undefined;
    };
  }, [fallback]);
  useLayoutEffect(() => renderer.current?.draw(props), [props]);
  return fallback ? (
    <VectorGlass {...props} />
  ) : (
    <canvas
      aria-hidden
      ref={canvas}
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
      }}
    />
  );
}
