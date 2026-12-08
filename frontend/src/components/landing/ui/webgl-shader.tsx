"use client";
import { useEffect, useRef } from "react";
import { animateWhileVisible } from "./visible-animation";

export function WebGLShader() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext("webgl", {
      alpha: true,
      antialias: true,
      desynchronized: true,
      powerPreference: "low-power",
      preserveDrawingBuffer: false,
    });
    if (!gl) return;

    const vertexShaderSource = `
      attribute vec2 position;
      void main() {
        gl_Position = vec4(position, 0.0, 1.0);
      }
    `;

    const fragmentShaderSource = `
      precision highp float;
      uniform vec2 resolution;
      uniform float time;
      uniform float xScale;
      uniform float yScale;
      uniform float distortion;

      void main() {
        vec2 p = (gl_FragCoord.xy * 2.0 - resolution) / min(resolution.x, resolution.y);
        float d = length(p) * distortion;
        float rx = p.x * (1.0 + d);
        float gx = p.x;
        float bx = p.x * (1.0 - d);
        float r = 0.04 / abs(p.y + sin((rx + time) * xScale) * yScale);
        float g = 0.04 / abs(p.y + sin((gx + time) * xScale) * yScale);
        float b = 0.04 / abs(p.y + sin((bx + time) * xScale) * yScale);
        vec3 colR = vec3(0.537, 0.866, 1.0) * r;
        vec3 colG = vec3(0.549, 1.0, 0.215) * g;
        vec3 colB = vec3(0.282, 0.784, 0.937) * b;
        vec3 baseColor = vec3(0.011, 0.023, 0.039);
        gl_FragColor = vec4(baseColor + colR + colG + colB, 1.0);
      }
    `;

    function createShader(type: number, source: string) {
      const shader = gl!.createShader(type)!;
      gl!.shaderSource(shader, source);
      gl!.compileShader(shader);
      return shader;
    }

    const vertShader = createShader(gl.VERTEX_SHADER, vertexShaderSource);
    const fragShader = createShader(gl.FRAGMENT_SHADER, fragmentShaderSource);

    const program = gl.createProgram()!;
    gl.attachShader(program, vertShader);
    gl.attachShader(program, fragShader);
    gl.linkProgram(program);
    gl.useProgram(program);

    const vertices = new Float32Array([-1, -1, 1, -1, -1, 1, 1, -1, -1, 1, 1, 1]);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);

    const posLoc = gl.getAttribLocation(program, "position");
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    const uResolution = gl.getUniformLocation(program, "resolution");
    const uTime = gl.getUniformLocation(program, "time");
    const uXScale = gl.getUniformLocation(program, "xScale");
    const uYScale = gl.getUniformLocation(program, "yScale");
    const uDistortion = gl.getUniformLocation(program, "distortion");

    gl.uniform1f(uXScale, 1.2);
    gl.uniform1f(uYScale, 0.35);
    gl.uniform1f(uDistortion, 0.06);

    let timeValue = 0;
    let lastWidth = 0;
    let lastHeight = 0;

    function handleResize() {
      if (!canvas) return;
      const width = canvas.clientWidth || window.innerWidth;
      const height = canvas.clientHeight || 400;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const nextWidth = Math.floor(width * dpr);
      const nextHeight = Math.floor(height * dpr);
      if (nextWidth === lastWidth && nextHeight === lastHeight) return;
      lastWidth = canvas.width = nextWidth;
      lastHeight = canvas.height = nextHeight;
      gl!.viewport(0, 0, canvas.width, canvas.height);
      gl!.uniform2f(uResolution, canvas.width, canvas.height);
    }

    function animate() {
      timeValue += 0.016;
      gl!.uniform1f(uTime, timeValue);
      gl!.drawArrays(gl!.TRIANGLES, 0, 6);
    }

    handleResize();
    const parent = canvas.parentElement;
    const stop = animateWhileVisible(parent ?? canvas, animate, 30);

    const resizeObserver = new ResizeObserver(() => handleResize());
    if (parent) resizeObserver.observe(parent);

    return () => {
      stop();
      resizeObserver.disconnect();
      gl.deleteProgram(program);
      gl.deleteShader(vertShader);
      gl.deleteShader(fragShader);
      gl.deleteBuffer(buffer);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full block pointer-events-none"
    />
  );
}


