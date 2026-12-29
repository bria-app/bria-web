"use client";

import { useEffect, useRef, type RefObject } from "react";
import type { OrbMood } from "./BriaOrb";

const VERTEX = "attribute vec2 at; void main() { gl_Position = vec4(at, 0.0, 1.0); }";

/**
 * Ribbons of light carried by the wind. Each one is a crest that sways; its light hangs upwards like
 * an aurora and dies quickly below, so the controls under it stay on a dark, legible ground.
 */
const FRAGMENT = `
precision highp float;
uniform vec2 size;
uniform float time, rise, level, ground;

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), f.x), f.y);
}

void main() {
  vec2 p = gl_FragCoord.xy / size;
  float x = (p.x - 0.5) * max(size.x / size.y, 0.9);
  // It is born in the middle and opens to the sides.
  float up = clamp(rise * 1.6 - abs(p.x - 0.5) * 1.2 * (1.0 - min(rise, 1.0)) - 0.6 * min(rise, 1.0), 0.0, 1.4);
  vec3 light = vec3(0.0);
  for (int n = 0; n < 5; n++) {
    float i = float(n);
    float sway = sin(x * (1.5 + i * 0.55) + time * (0.42 + i * 0.12) + i * 1.9) * 0.05
               + (noise(vec2(x * 1.7 - time * 0.16 + i * 7.0, time * 0.2 + i * 3.0)) - 0.5) * 0.19;
    sway *= 0.65 + level * 1.15;
    float crest = mix(-0.2, ground + (i - 1.5) * 0.026 + level * 0.07 + sway, up);
    float d = p.y - crest;
    float veil = d > 0.0 ? exp(-d * (10.0 - level * 4.0)) : exp(d * 34.0);
    float threads = 0.35 + 0.65 * noise(vec2(x * (7.0 + i * 2.0) + sway * 22.0 + i * 13.0, time * 0.35 + p.y * 1.5));
    vec3 tint = i < 1.0 ? vec3(0.95, 0.30, 0.10) : i < 2.0 ? vec3(1.0, 0.46, 0.12) : i < 3.0 ? vec3(0.96, 0.62, 0.16) : i < 4.0 ? vec3(0.96, 0.72, 0.24) : vec3(0.95, 0.40, 0.26);
    light += tint * veil * threads * (0.26 + level * 0.16);
    light += vec3(1.0, 0.86, 0.58) * (0.0016 / (abs(d) + 0.0016)) * (0.3 + 0.5 * threads) * (0.4 + level * 0.5);
  }
  // Dust lifted by the breeze.
  vec2 q = vec2(x * 17.0 + sin(p.y * 7.0 + time * 0.5) * 0.7, p.y * 17.0 - time * 0.9);
  vec2 cell = floor(q);
  float r = hash(cell);
  vec2 spot = fract(q) - vec2(0.25 + 0.5 * hash(cell + 3.1), 0.25 + 0.5 * hash(cell + 8.7));
  float reach = smoothstep(ground - 0.02, ground + 0.06, p.y) * exp(-max(p.y - ground, 0.0) * 4.5);
  light += vec3(1.0, 0.8, 0.45) * step(0.8, r) * smoothstep(0.09, 0.0, length(spot)) * (0.5 + 0.5 * sin(time * 2.0 + r * 60.0)) * reach * up;

  light *= smoothstep(0.0, 0.25, up);
  light = 1.0 - exp(-light * 1.25);
  light += (hash(gl_FragCoord.xy) - 0.5) / 255.0; // no bands in the soft parts
  float a = clamp(max(light.r, max(light.g, light.b)), 0.0, 1.0);
  gl_FragColor = vec4(clamp(light, 0.0, a), a);
}`;

function program(gl: WebGLRenderingContext) {
  const made = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(made, shader);
  }
  gl.linkProgram(made);
  return gl.getProgramParameter(made, gl.LINK_STATUS) ? made : null;
}

const calm = () => document.documentElement.dataset.motion === "reduced" || matchMedia("(prefers-reduced-motion: reduce)").matches;

interface BreezeProps {
  mood: OrbMood;
  leaving: boolean;
  /** Carries `--level`, how loud the voice is. */
  voice: RefObject<HTMLElement | null>;
  /** The breeze blows at the height of this element. */
  at: RefObject<HTMLElement | null>;
}

/** The breeze bria arrives with: it surges from the bottom edge, sways, and follows the voice. */
export function Breeze({ mood, leaving, voice, at }: BreezeProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const now = useRef({ mood, leaving });
  useEffect(() => {
    now.current = { mood, leaving };
  });

  useEffect(() => {
    const c = canvas.current;
    const gl = c?.getContext("webgl", { premultipliedAlpha: true, antialias: false, depth: false });
    const made = gl && program(gl);
    if (!c || !gl || !made) return; // the soft glow in globals.css stays
    c.dataset.live = "";
    gl.useProgram(made);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const corner = gl.getAttribLocation(made, "at");
    gl.enableVertexAttribArray(corner);
    gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
    const [size, time, rise, level, ground] = ["size", "time", "rise", "level", "ground"].map((name) => gl.getUniformLocation(made, name));

    const still = calm();
    let frame = 0;
    let before = performance.now();
    let clock = 20;
    let height = still ? 1 : 0;
    let speed = 0;
    let loud = 0;
    let floor = 0;
    const draw = (stamp: number) => {
      const dt = Math.min(0.05, Math.max(0, stamp - before) / 1000);
      before = stamp;
      const { mood: m, leaving: out } = now.current;
      // It is all soft light: a fraction of the pixels looks the same and any phone keeps up.
      const scale = Math.min(1, 900 / Math.max(c.clientWidth, c.clientHeight, 1));
      const w = Math.max(1, Math.round(c.clientWidth * scale));
      const h = Math.max(1, Math.round(c.clientHeight * scale));
      if (c.width !== w || c.height !== h) {
        c.width = w;
        c.height = h;
        gl.viewport(0, 0, w, h);
      }
      if (!still) {
        // A spring: it surges past its place and settles.
        speed += ((out ? -0.25 : 1) - height) * (out ? 70 : 34) * dt - speed * (out ? 13 : 6.5) * dt;
        height = Math.max(0, height + speed * dt);
        const s = stamp / 1000;
        const heard = Number(voice.current?.style.getPropertyValue("--level")) || 0;
        const wanted =
          m === "speaking" ? 0.3 + 0.24 * Math.sin(s * 9) * Math.sin(s * 3.7) + 0.1 * Math.sin(s * 15) : m === "thinking" ? 0.16 + 0.1 * Math.sin(s * 3) : m === "listening" ? 0.08 + heard : 0;
        loud += (wanted - loud) * Math.min(1, dt * 9);
        clock += dt * (m === "thinking" ? 3 : 1 + loud * 1.4 + Math.abs(speed) * 0.6);
      }
      const box = at.current;
      const target = box ? 1 - ((box.offsetParent as HTMLElement).offsetTop + box.offsetTop + box.offsetHeight / 2) / Math.max(1, c.clientHeight) : 0.3;
      floor = floor && !still ? floor + (target - floor) * Math.min(1, dt * 7) : target;
      gl.uniform2f(size, w, h);
      gl.uniform1f(time, clock);
      gl.uniform1f(rise, height);
      gl.uniform1f(level, Math.max(0, loud));
      gl.uniform1f(ground, floor);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [voice, at]);

  return <canvas ref={canvas} aria-hidden className="breeze" />;
}
