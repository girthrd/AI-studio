import React, { useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { SH, SW } from "../gpu/cinematic/theme";
import { StudioLights, ThreeStage, type Cam } from "../gpu/cinematic/three";
import { CinemaEnv } from "../lithography/shorts/ShortsShots";
import { ArcTube, Beam, Dust, GlowOrb, PulseRing, Stream, usePbr, type SceneProps } from "./common";

/* ------------------------------------------------------------------ */
/* EP.31 · WORLD MODELS                                                */
/* 一个可被 AI 推演的世界：token → 观察 → 潜空间 → 分支未来 → 动作 → 长时误差 */
/* 设计参考：framer（黑底 / 蓝紫强调 / 渐变聚光卡片 / 海报式字距）        */
/* ------------------------------------------------------------------ */

const W = SW;
const H = SH;
const BG = "#06070B";
const SIZE = { width: W, height: H };

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const ease = (x: number) => {
  const t = clamp01(x);
  return t * t * (3 - 2 * t);
};
const seg = (p: number, a: number, b: number) => ease((p - a) / (b - a));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const arc3 = (a: [number, number, number], b: [number, number, number], t: number, lift: number): [number, number, number] => [
  lerp(a[0], b[0], t),
  lerp(a[1], b[1], t) + Math.sin(t * Math.PI) * lift,
  lerp(a[2], b[2], t),
];
const eventT = (p: number, start: number, span: number): number | null => {
  const t = (p - start) / span;
  return t > 0 && t < 1 ? t : null;
};

const STEP_CUBE = new RoundedBoxGeometry(0.22, 0.22, 0.22, 3, 0.045);
const TOKEN_CUBE = new RoundedBoxGeometry(0.26, 0.26, 0.26, 3, 0.055);
const BASE_GEOM = new RoundedBoxGeometry(2.8, 0.16, 2.8, 4, 0.06);
const CAGE_GEOM = new THREE.BoxGeometry(1.96, 1.34, 1.96);
const FLOOR_GEOM = new THREE.PlaneGeometry(44, 44);

/* ---------------------------- 相机 ---------------------------- */

const worldCam = (v: number, p: number): Cam => {
  const k = ease(p);
  switch (v) {
    case 0: {
      // 建立镜头：从高处缓慢推近 token 队列，再滑向显形的小世界
      return {
        pos: [Math.sin(-0.42 + k * 0.3) * (10.9 - k * 1.9), 3.7 - k * 0.55, Math.cos(-0.42 + k * 0.3) * (10.9 - k * 1.9)],
        look: [0, 0.56 + k * 0.12, 0.05],
        fov: 40,
      };
    }
    case 1: {
      // 三段式 pipeline：观察 → latent → 预测
      const a = -0.06 + k * 0.12;
      return {
        pos: [Math.sin(a) * (9.8 - k * 1.2), 1.72 - k * 0.12, Math.cos(a) * (9.8 - k * 1.2)],
        look: [0, 1.02, 0.08],
        fov: 44,
      };
    }
    case 2: {
      // 微距：贴着潜空间晶格环绕
      const a = 0.54 + k * 0.6;
      return {
        pos: [Math.sin(a) * (9.0 - k * 0.4), 2.15 - k * 0.1, Math.cos(a) * (9.0 - k * 0.4)],
        look: [0, 0.98, 0],
        fov: 38,
      };
    }
    case 3: {
      // 俯视：看见一个现在如何分叉成多个未来
      const a = -0.32 + k * 0.24;
      return {
        pos: [Math.sin(a) * (10.9 - k * 0.8), 5.5 - k * 0.7, Math.cos(a) * (10.9 - k * 0.8)],
        look: [0, 0.54, -0.56],
        fov: 44,
      };
    }
    case 4: {
      // 斜俯视：同时看见两条候选路径与真正的动作
      const a = -0.26 + k * 0.22;
      return {
        pos: [Math.sin(a) * (9.7 - k * 0.7), 4.5 - k * 0.35, Math.cos(a) * (9.7 - k * 0.7)],
        look: [-0.06, 0.24, -0.02],
        fov: 44,
      };
    }
    default: {
      // 长焦向远处拉开：让长程误差在轨道尽头显形
      const a = 0.08 + k * 0.1;
      return {
        pos: [Math.sin(a) * (6.1 + k * 1.1), 2.1 + k * 0.75, Math.cos(a) * (6.1 + k * 1.1)],
        look: [0, 0.56, -1.8],
        fov: 42,
      };
    }
  }
};

/* ---------------------------- 2D→3D 画面贴图 ---------------------------- */

const rgba = (hex: string, a: number) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};

/** 程序化生成一帧“小世界”的画面，作为观察的输入与预测的画面 */
const makeWorldFrame = (accent: string, accent2: string, variant: number, future: boolean): THREE.CanvasTexture => {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 320;
  const g = canvas.getContext("2d");
  if (!g) return new THREE.CanvasTexture(canvas);

  g.fillStyle = "#06080D";
  g.fillRect(0, 0, 512, 320);

  // 地平线光
  const sky = g.createLinearGradient(0, 90, 0, 230);
  sky.addColorStop(0, rgba(accent, 0.12));
  sky.addColorStop(0.55, "rgba(8,12,20,0.12)");
  sky.addColorStop(1, "rgba(5,7,12,0)");
  g.fillStyle = sky;
  g.fillRect(0, 70, 512, 200);

  const halo = g.createRadialGradient(256, 150, 4, 256, 150, 190);
  halo.addColorStop(0, rgba(future ? accent2 : accent, 0.46));
  halo.addColorStop(0.35, rgba(future ? accent2 : accent, 0.16));
  halo.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = halo;
  g.fillRect(0, 0, 512, 320);

  // 透视网格地面
  g.lineWidth = 1;
  for (let i = -10; i <= 10; i += 1) {
    g.strokeStyle = rgba(i === 0 ? accent : "#B8C4DA", i === 0 ? 0.45 : 0.14);
    g.beginPath();
    g.moveTo(256 + i * 17, 160);
    g.lineTo(256 + i * 61, 320);
    g.stroke();
  }
  for (let r = 0; r < 8; r += 1) {
    const y = 160 + Math.pow(r, 1.55) * 5.1;
    g.strokeStyle = rgba("#B8C4DA", 0.1 + r * 0.008);
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(512, y);
    g.stroke();
  }

  // 低多边形山脊 / 建筑剪影
  g.fillStyle = "rgba(12,18,28,0.92)";
  g.beginPath();
  g.moveTo(0, 190);
  for (let i = 0; i <= 18; i += 1) {
    const x = i * 30;
    const h = 160 - (((i * 37 + variant * 53) % 47) + (i % 3) * 9);
    g.lineTo(x, h);
  }
  g.lineTo(512, 206);
  g.lineTo(512, 220);
  g.lineTo(0, 220);
  g.closePath();
  g.fill();

  // 一个移动状态的信号点：future 版本把它移到了新位置
  const px = future ? 324 + variant * 9 : 212 + variant * 7;
  const py = future ? 134 - variant * 2 : 158;
  g.fillStyle = accent;
  g.beginPath();
  g.arc(px, py, 7, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = rgba(accent, 0.55);
  g.lineWidth = 2;
  g.beginPath();
  g.arc(px, py, 16 + (variant % 3) * 4, 0, Math.PI * 2);
  g.stroke();

  // 水平扫描线，让它一眼是“摄像机看到的画面”
  g.fillStyle = "rgba(255,255,255,0.045)";
  for (let y = 0; y < 320; y += 4) g.fillRect(0, y, 512, 1);

  // 四角取景框
  g.strokeStyle = rgba("#E7ECFA", 0.46);
  g.lineWidth = 2;
  const m = 18;
  const arm = 22;
  for (const [x, y] of [[m, m], [512 - m, m], [m, 320 - m], [512 - m, 320 - m]] as [number, number][]) {
    g.beginPath();
    g.moveTo(x, y + (y < 160 ? arm : -arm));
    g.lineTo(x, y);
    g.lineTo(x + (x < 256 ? arm : -arm), y);
    g.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
};

/** Framer 式的渐变聚光背景：把黑底抬起一点，给深色 3D 一个蓝→紫的空气层 */
const makeAuraTexture = (accent: string, accent2: string): THREE.CanvasTexture => {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const g = canvas.getContext("2d");
  if (g) {
    g.fillStyle = "#05060B";
    g.fillRect(0, 0, 512, 512);
    const a = g.createRadialGradient(250, 190, 8, 250, 190, 300);
    a.addColorStop(0, rgba(accent, 0.42));
    a.addColorStop(0.42, rgba(accent, 0.13));
    a.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = a;
    g.fillRect(0, 0, 512, 512);
    const b = g.createRadialGradient(390, 330, 6, 390, 330, 280);
    b.addColorStop(0, rgba(accent2, 0.3));
    b.addColorStop(0.5, rgba(accent2, 0.08));
    b.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = b;
    g.fillRect(0, 0, 512, 512);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
};

const AuraBackdrop: React.FC<{ accent: string; accent2: string }> = ({ accent, accent2 }) => {
  const tex = useMemo(() => makeAuraTexture(accent, accent2), [accent, accent2]);
  return (
    <mesh position={[0, 4, -19]} renderOrder={-10}>
      <planeGeometry args={[30, 38]} />
      <meshBasicMaterial map={tex} transparent depthWrite={false} fog={false} />
    </mesh>
  );
};

/** 一张“未来的画面”：Framer 式蓝→紫渐变聚光卡片，用于分支末端 */
const makeFutureCard = (accent: string, accent2: string, index: number): THREE.CanvasTexture => {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 320;
  const g = canvas.getContext("2d");
  if (g) {
    const bg = g.createLinearGradient(0, 0, 512, 320);
    bg.addColorStop(0, rgba(accent, 0.8));
    bg.addColorStop(0.42, "#0A1024");
    bg.addColorStop(0.72, "#141027");
    bg.addColorStop(1, rgba(accent2, 0.82));
    g.fillStyle = bg;
    g.fillRect(0, 0, 512, 320);

    const glow = g.createRadialGradient(360 - index * 18, 120, 10, 360 - index * 18, 120, 220);
    glow.addColorStop(0, "rgba(255,255,255,0.42)");
    glow.addColorStop(0.2, rgba(accent, 0.3));
    glow.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = glow;
    g.fillRect(0, 0, 512, 320);

    // 远处山脊
    g.fillStyle = "rgba(4,7,14,0.78)";
    g.beginPath();
    g.moveTo(0, 206);
    for (let i = 0; i <= 20; i += 1) {
      const x = i * 26;
      const y = 168 - ((i * 31 + index * 47) % 42) - (i % 4) * 4;
      g.lineTo(x, y);
    }
    g.lineTo(512, 224);
    g.lineTo(512, 240);
    g.lineTo(0, 240);
    g.closePath();
    g.fill();

    // 地面网格
    for (let i = -9; i <= 9; i += 1) {
      g.strokeStyle = rgba("#FFFFFF", 0.1);
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(256 + i * 22, 224);
      g.lineTo(256 + i * 70, 320);
      g.stroke();
    }
    for (const y of [232, 248, 268, 294]) {
      g.strokeStyle = rgba("#FFFFFF", 0.1);
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(512, y);
      g.stroke();
    }

    // 一个发光的“结果”球
    const cx = 140 + index * 58;
    const cy = 232 - (index % 2) * 30;
    const rr = 30;
    const orb = g.createRadialGradient(cx, cy, 2, cx, cy, rr);
    orb.addColorStop(0, "#FFFFFF");
    orb.addColorStop(0.4, rgba(accent, 0.95));
    orb.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = orb;
    g.beginPath();
    g.arc(cx, cy, rr, 0, Math.PI * 2);
    g.fill();

    // 画框
    g.strokeStyle = rgba("#FFFFFF", 0.55);
    g.lineWidth = 4;
    g.strokeRect(2, 2, 508, 316);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
};

/* ---------------------------- 共用小件 ---------------------------- */

/** 带画框的画面：用于观察 / 预测的“世界帧” */
const FramePanel: React.FC<{
  texture: THREE.Texture;
  position: [number, number, number];
  rotationY?: number;
  opacity?: number;
  color?: string;
  scale?: number;
}> = ({ texture, position, rotationY = 0, opacity = 1, color = "#A9B4CB", scale = 1 }) => {
  const w = 0.96;
  const h = 0.6;
  const bar = 0.024;
  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={scale}>
      <mesh>
        <planeGeometry args={[w, h]} />
        <meshBasicMaterial map={texture} transparent opacity={opacity} toneMapped={false} />
      </mesh>
      <mesh position={[0, h / 2 + bar, 0]}>
        <boxGeometry args={[w + bar * 2, bar, 0.04]} />
        <meshBasicMaterial color={color} transparent opacity={opacity * 0.78} />
      </mesh>
      <mesh position={[0, -h / 2 - bar, 0]}>
        <boxGeometry args={[w + bar * 2, bar, 0.04]} />
        <meshBasicMaterial color={color} transparent opacity={opacity * 0.78} />
      </mesh>
      <mesh position={[w / 2 + bar, 0, 0]}>
        <boxGeometry args={[bar, h, 0.04]} />
        <meshBasicMaterial color={color} transparent opacity={opacity * 0.78} />
      </mesh>
      <mesh position={[-w / 2 - bar, 0, 0]}>
        <boxGeometry args={[bar, h, 0.04]} />
        <meshBasicMaterial color={color} transparent opacity={opacity * 0.78} />
      </mesh>
    </group>
  );
};

/** 一块微型世界：7×7 的体素地形 + 一个亮着的状态点 */
const WorldDiorama: React.FC<{ accent: string; accentHot: string; accent2: string; scale?: number }> = ({
  accent,
  accentHot,
  accent2,
  scale = 1,
}) => {
  const pbr = usePbr();
  const cells = useMemo(
    () =>
      Array.from({ length: 49 }, (_, idx) => {
        const i = Math.floor(idx / 7) - 3;
        const j = (idx % 7) - 3;
        const h = 0.13 + 0.31 * (0.5 + 0.5 * Math.sin(i * 0.93 + j * 0.47 + 0.6) * Math.cos(j * 0.71 - i * 0.27));
        const hot = Math.abs(Math.sin(i * 1.3 + j * 2.1 + 1.9)) > 0.88;
        return { x: i * 0.35, z: j * 0.35, h, hot };
      }),
    [],
  );
  return (
    <group scale={scale}>
      <mesh geometry={BASE_GEOM} position={[0, 0.08, 0]} castShadow receiveShadow>
        <meshPhysicalMaterial
          color="#101625"
          metalness={0.86}
          roughness={0.32}
          normalMap={pbr.brushedN}
          normalScale={new THREE.Vector2(0.28, 0.28)}
          clearcoat={0.4}
          envMapIntensity={1.6}
        />
      </mesh>
      {cells.map((c, i) => (
        <mesh key={i} position={[c.x, 0.16 + c.h / 2, c.z]} castShadow receiveShadow>
          <boxGeometry args={[0.29, c.h, 0.29]} />
          <meshStandardMaterial
            color={c.hot ? "#2F3852" : "#232A3D"}
            metalness={0.72}
            roughness={0.36}
            emissive={c.hot ? accent2 : accent}
            emissiveIntensity={c.hot ? 0.4 : 0.07}
          />
        </mesh>
      ))}
      <GlowOrb position={[0.35, 0.78, 0.35]} radius={0.075} color={accent} hot={accentHot} />
      <Dust frame={0} count={22} radius={1.2} yTop={1.5} yBottom={0.3} color={accent2} opacity={0.32} size={0.018} />
    </group>
  );
};

/** 一串 token：最后一个会被压缩成状态 */
const TokenRow: React.FC<{ p: number; accent: string; accentHot: string; accent2: string }> = ({
  p,
  accent,
  accentHot,
  accent2,
}) => {
  const starts = useMemo(
    () =>
      Array.from({ length: 10 }, (_, i) => ({
        pos: [-2.25 + i * 0.5, 0.48 + Math.sin(i * 0.7) * 0.1, 0.16 + Math.sin(i * 0.46) * 0.52] as [number, number, number],
      })),
    [],
  );
  const center: [number, number, number] = [0, 0.76, 0];
  return (
    <>
      {starts.map((s, i) => {
        const t = seg(p, 0.5 + i * 0.012, 0.7 + i * 0.012);
        if (t >= 1) return null;
        const pos = arc3(s.pos, center, t, 0.34);
        const on = seg(p, 0.04 + i * 0.035, 0.13 + i * 0.035);
        const pulse = eventT(p, 0.06 + i * 0.035, 0.16);
        const bright = on * (1 - t) * (0.55 + 1.15 * Math.max(0, 1 - Math.abs((pulse ?? 1) * 2 - 1)));
        return (
          <mesh key={i} geometry={TOKEN_CUBE} position={pos} rotation={[0.1 * i, 0.35 + i * 0.12 + t * 2, 0]} scale={1 - t * 0.82} castShadow>
            <meshStandardMaterial
              color="#1A1E29"
              metalness={0.78}
              roughness={0.28}
              emissive={i === 9 ? accent2 : accent}
              emissiveIntensity={0.12 + bright * 1.7}
            />
          </mesh>
        );
      })}
      <Stream frame={p * 260} from={starts[0].pos} to={starts[9].pos} count={26} color={accentHot} size={0.022} speed={0.007} spread={0.18} arc={0.16} opacity={0.55} />
      <PulseRing position={center} rotation={[Math.PI / 2, 0, 0]} radius={0.8} t={eventT(p, 0.72, 0.2) ?? 0} color={accent} />
    </>
  );
};

/* ---------------------------- 背景 ---------------------------- */

const WorldFloor: React.FC = () => (
  <>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow>
      <primitive object={FLOOR_GEOM} attach="geometry" />
      <meshStandardMaterial color="#0A0D16" metalness={0.6} roughness={0.44} />
    </mesh>
    <gridHelper args={[44, 44, "#2A3043", "#171C29"]} position={[0, 0.001, 0]} />
  </>
);

/* ---------------------------- v1 的 latent core ---------------------------- */

const LatentCore: React.FC<{ glow: number; accent: string; accentHot: string }> = ({ glow, accent, accentHot }) => {
  const cells = useMemo(() => {
    const out: { pos: [number, number, number]; i: number }[] = [];
    for (let x = -1; x <= 1; x += 1) {
      for (let y = -1; y <= 1; y += 1) {
        for (let z = -1; z <= 1; z += 1) {
          out.push({ pos: [x * 0.16, y * 0.16, z * 0.16], i: Math.abs(x) + Math.abs(y) + Math.abs(z) });
        }
      }
    }
    return out;
  }, []);
  return (
    <group>
      <mesh>
        <boxGeometry args={[0.62, 0.62, 0.62]} />
        <meshBasicMaterial color={accent} wireframe transparent opacity={0.22 + glow * 0.3} />
      </mesh>
      <GlowOrb position={[0, 0, 0]} radius={0.105 + glow * 0.035} color={accent} hot={accentHot} pulse={glow * 0.6} />
      {cells.map((c, i) => (
        <mesh key={i} geometry={STEP_CUBE} position={c.pos} scale={0.25 + glow * 0.14}>
          <meshBasicMaterial color={i % 2 === 0 ? accent : accentHot} transparent opacity={0.06 + glow * (c.i === 1 ? 0.42 : 0.16)} />
        </mesh>
      ))}
    </group>
  );
};

/* ---------------------------- v1 ─────────────────────────────── */

const PipelineScene: React.FC<{ p: number; accent: string; accentHot: string; accent2: string }> = ({
  p,
  accent,
  accentHot,
  accent2,
}) => {
  const leftTex = useMemo(() => makeWorldFrame(accent, accent2, 1, false), [accent, accent2]);
  const rightTex = useMemo(() => makeWorldFrame(accent, accent2, 2, true), [accent, accent2]);
  const appearL = seg(p, 0.02, 0.17);
  const appearR = seg(p, 0.66, 0.82);
  const core = seg(p, 0.2, 0.45);
  const pulse = Math.max(0, 1 - Math.abs((eventT(p, 0.38, 0.3) ?? 1) * 2 - 1));
  const leftPos: [number, number, number] = [-1.28, 1.15, 0.22];
  const rightPos: [number, number, number] = [1.28, 1.15, 0.22];
  const mid: [number, number, number] = [0, 1.15, 0.1];
  return (
    <>
      <FramePanel texture={leftTex} position={leftPos} rotationY={0.18} opacity={0.25 + appearL * 0.75} color={accent} scale={0.7 + appearL * 0.3} />
      <FramePanel texture={rightTex} position={rightPos} rotationY={-0.18} opacity={0.25 + appearR * 0.75} color={appearR > 0.3 ? accent2 : accent} scale={0.7 + appearR * 0.3} />
      <group position={mid} scale={0.75 + core * 0.25}>
        <LatentCore glow={core * (0.75 + pulse * 0.6)} accent={accent} accentHot={accentHot} />
      </group>
      {/* 观察 → 状态 */}
      {p < 0.55 ? (
        <Stream frame={p * 380} from={[-0.78, 1.15, 0.22]} to={[-0.2, 1.14, 0.1]} count={28} color={accent} size={0.024} speed={0.02} spread={0.14} arc={0.1} opacity={0.55 * appearL * (1 - seg(p, 0.4, 0.55))} />
      ) : null}
      {/* 状态 → 预测 */}
      {p > 0.44 ? (
        <Stream frame={p * 380} from={[0.2, 1.14, 0.1]} to={[0.78, 1.15, 0.22]} count={28} color={accentHot} size={0.024} speed={0.02} spread={0.14} arc={0.1} opacity={0.55 * appearR} />
      ) : null}
      <PulseRing position={mid} rotation={[Math.PI / 2, 0, 0]} radius={0.42} t={eventT(p, 0.42, 0.28) ?? 0} color={accentHot} tube={0.01} />
      <PulseRing position={rightPos} rotation={[Math.PI / 2, 0, 0]} radius={0.5} t={eventT(p, 0.7, 0.2) ?? 0} color={accent2} tube={0.01} />
    </>
  );
};

/* ---------------------------- v2 潜空间晶格 ---------------------------- */

const LatentLattice: React.FC<{ p: number; accent: string; accentHot: string; accent2: string }> = ({
  p,
  accent,
  accentHot,
  accent2,
}) => {
  const cells = useMemo(() => {
    const out: { i: number; j: number; k: number; x: number; y: number; z: number }[] = [];
    for (let i = 0; i < 5; i += 1) {
      for (let j = 0; j < 4; j += 1) {
        for (let k = 0; k < 5; k += 1) {
          out.push({ i, j, k, x: (i - 2) * 0.34, y: 0.55 + j * 0.33, z: (k - 2) * 0.34 });
        }
      }
    }
    return out;
  }, []);
  const phase = 0.02 + p * 1.05;
  return (
    <group>
      {cells.map((c) => {
        const d = (c.i / 4) * 0.42 + (c.k / 4) * 0.42 + (c.j / 3) * 0.14;
        const wave = Math.exp(-Math.pow((d - phase) / 0.13, 2));
        const active = 0.08 + wave * 1.45;
        return (
          <mesh key={`${c.i}-${c.j}-${c.k}`} geometry={STEP_CUBE} position={[c.x, c.y, c.z]} scale={0.84 + wave * 0.32} castShadow>
            <meshPhysicalMaterial
              color="#1A2133"
              metalness={0.78}
              roughness={0.28}
              clearcoat={0.35}
              emissive={c.i === 2 && c.k === 2 ? accent2 : accent}
              emissiveIntensity={active}
              envMapIntensity={1.3}
            />
          </mesh>
        );
      })}
      <lineSegments>
        <edgesGeometry args={[CAGE_GEOM]} />
        <lineBasicMaterial color={accent} transparent opacity={0.22} />
      </lineSegments>
      <Dust frame={p * 240} count={70} radius={1.6} yTop={2.1} yBottom={0.1} color={accentHot} opacity={0.35} size={0.018} />
      <PulseRing position={[0, 0.55, 0]} radius={1.03} t={eventT(p, 0.08, 0.24) ?? 0} color={accent} tube={0.01} />
    </group>
  );
};

/* ---------------------------- v3 分支未来 ---------------------------- */

const BRANCH_ENDS: [number, number, number][] = [
  [-1.88, 1.14, -1.05],
  [-1.02, 1.16, -2.15],
  [0.02, 1.2, -2.72],
  [1.05, 1.16, -2.05],
  [1.88, 1.14, -0.92],
];

const BranchingFutures: React.FC<{ p: number; accent: string; accentHot: string; accent2: string }> = ({
  p,
  accent,
  accentHot,
  accent2,
}) => {
  const start: [number, number, number] = [0, 1.05, 0.7];
  const textures = useMemo(
    () => [0, 1, 2, 3, 4].map((i) => makeFutureCard(accent, accent2, i)),
    [accent, accent2],
  );
  const curves = useMemo(
    () =>
      BRANCH_ENDS.map((end, i) =>
        new THREE.QuadraticBezierCurve3(
          new THREE.Vector3(start[0], start[1], start[2]),
          new THREE.Vector3(end[0] * 0.64 + (i - 2) * 0.12, 2.1 + Math.abs(i - 2) * 0.12, -0.28),
          new THREE.Vector3(end[0], end[1], end[2]),
        ),
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  return (
    <>
      <GlowOrb position={start} radius={0.16} color={accent} hot={accentHot} pulse={0.4 + 0.4 * Math.sin(p * Math.PI * 6)} />
      {curves.map((curve, i) => {
        const appear = seg(p, 0.1 + i * 0.05, 0.3 + i * 0.05);
        const chosen = i === 2;
        const pulseT = ((p * 1.25 + i * 0.13) % 1 + 1) % 1;
        const pt = curve.getPointAt(ease(pulseT));
        return (
          <React.Fragment key={i}>
            <ArcTube curve={curve} color={chosen ? accentHot : accent} opacity={0.06 + appear * (chosen ? 0.56 : 0.34)} radius={chosen ? 0.018 : 0.011} />
            {appear > 0.02 ? (
              <mesh position={[pt.x, pt.y, pt.z]} scale={0.6 + appear * 0.7}>
                <sphereGeometry args={[chosen ? 0.07 : 0.048, 12, 10]} />
                <meshBasicMaterial color={chosen ? accentHot : accent} transparent opacity={0.55 + appear * 0.35} />
              </mesh>
            ) : null}
            <sprite position={[BRANCH_ENDS[i][0], BRANCH_ENDS[i][1] + 0.2, BRANCH_ENDS[i][2]]} scale={[0.98 * appear, 0.61 * appear, 1]}>
              <spriteMaterial map={textures[i]} transparent opacity={0.22 + appear * 0.78} depthWrite={false} />
            </sprite>
            {chosen ? (
              <sprite position={[BRANCH_ENDS[i][0], BRANCH_ENDS[i][1] + 0.2, BRANCH_ENDS[i][2]]} scale={[1.05 * appear, 0.66 * appear, 1]}>
                <spriteMaterial color={accentHot} map={textures[i]} transparent opacity={0.14} depthWrite={false} blending={THREE.AdditiveBlending} />
              </sprite>
            ) : null}
          </React.Fragment>
        );
      })}
    </>
  );
};

/* ---------------------------- v4 动作条件 ---------------------------- */

const Rover: React.FC<{ position: [number, number, number]; rotationY: number; accent: string; accentHot: string }> = ({
  position,
  rotationY,
  accent,
  accentHot,
}) => (
  <group position={position} rotation={[0, rotationY, 0]}>
    <mesh position={[0, 0.29, 0]} castShadow>
      <boxGeometry args={[0.56, 0.2, 0.4]} />
      <meshPhysicalMaterial color="#1B2232" metalness={0.82} roughness={0.28} clearcoat={0.4} envMapIntensity={1.6} />
    </mesh>
    <mesh position={[0, 0.42, -0.03]} castShadow>
      <boxGeometry args={[0.36, 0.14, 0.3]} />
      <meshStandardMaterial color="#0D121D" metalness={0.75} roughness={0.3} emissive={accent} emissiveIntensity={0.25} />
    </mesh>
    {[-0.19, 0.19].map((x) =>
      [-0.15, 0.15].map((z) => (
        <mesh key={`${x}-${z}`} position={[x * 1.6, 0.1, z * 1.2]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.105, 0.105, 0.11, 18]} />
          <meshStandardMaterial color="#090B10" metalness={0.55} roughness={0.52} />
        </mesh>
      )),
    )}
    <mesh position={[0, 0.56, 0.06]}>
      <cylinderGeometry args={[0.015, 0.015, 0.16, 8]} />
      <meshStandardMaterial color="#8B93A6" metalness={0.9} roughness={0.3} />
    </mesh>
    <mesh position={[0, 0.65, 0.06]}>
      <sphereGeometry args={[0.045, 14, 10]} />
      <meshBasicMaterial color={accentHot} />
    </mesh>
    <pointLight position={[0, 0.7, 0.3]} intensity={1.3} distance={4} color={accent} />
  </group>
);

const ActionScene: React.FC<{ p: number; accent: string; accentHot: string; accent2: string }> = ({
  p,
  accent,
  accentHot,
  accent2,
}) => {
  const start = useMemo(() => new THREE.Vector3(-1.55, 0, 0.35), []);
  const goalA = useMemo(() => new THREE.Vector3(1.45, 0, -0.92), []);
  const goalB = useMemo(() => new THREE.Vector3(0.15, 0, -2.05), []);
  const choose = 0.28 + seg(p, 0.15, 0.55) * 0.16;
  const curveA = useMemo(
    () => new THREE.QuadraticBezierCurve3(start, new THREE.Vector3(0.05, 0.66, 0.82), goalA),
    [start, goalA],
  );
  const curveB = useMemo(
    () => new THREE.QuadraticBezierCurve3(start, new THREE.Vector3(-0.24, 0.52, -0.62), goalB),
    [start, goalB],
  );
  const show = seg(p, 0.04, 0.22);
  const travel = seg(p, 0.46, 0.92);
  const rp = curveA.getPointAt(travel);
  const tangent = curveA.getTangentAt(travel);
  const rotationY = Math.atan2(tangent.x, tangent.z);
  return (
    <>
      <ArcTube curve={curveA} color={accentHot} radius={0.022} opacity={0.05 + show * (0.3 + choose * 0.55)} />
      <ArcTube curve={curveB} color={accent} radius={0.016} opacity={0.05 + show * 0.36 * (1 - choose)} />
      {/* 起点：动作发生前的现在 */}
      <GlowOrb position={[start.x, 0.72, start.z]} radius={0.12} color={accent} hot={accentHot} pulse={0.2} />
      <PulseRing position={[start.x, 0.02, start.z]} radius={0.45} t={eventT(p, 0.2, 0.2) ?? 0} color={accent} tube={0.012} />
      {/* 终点门框 */}
      {[
        { g: goalA, c: accentHot, on: choose },
        { g: goalB, c: accent, on: 1 - choose },
      ].map((it, i) => (
        <group key={i} position={[it.g.x, 0.54, it.g.z]} rotation={[0, i === 0 ? -0.35 : 0.25, 0]}>
          <mesh rotation={[0, Math.PI / 2, 0]}>
            <torusGeometry args={[0.42, 0.018, 10, 64]} />
            <meshBasicMaterial color={it.c} transparent opacity={0.15 + show * (0.25 + it.on * 0.45)} />
          </mesh>
          <mesh position={[0, -0.44, 0]}>
            <cylinderGeometry args={[0.18, 0.24, 0.09, 24]} />
            <meshStandardMaterial color="#111722" metalness={0.8} roughness={0.32} emissive={it.c} emissiveIntensity={0.18 * it.on} />
          </mesh>
        </group>
      ))}
      <Rover position={[rp.x, 0.02, rp.z]} rotationY={rotationY} accent={accent} accentHot={accentHot} />
      {/* 不选的未来里，留下一个虚线幽灵位置 */}
      <Dust frame={p * 160} count={22} radius={0.7} yTop={1.4} yBottom={0.25} color={accent2} opacity={0.28 * show} size={0.02} />
      <PulseRing position={[goalA.x, 0.02, goalA.z]} rotation={[Math.PI / 2, 0, 0]} radius={0.5} t={eventT(p, 0.78, 0.2) ?? 0} color={accentHot} tube={0.012} />
    </>
  );
};

/* ---------------------------- v5 长时误差 ---------------------------- */

const LongHorizon: React.FC<{ p: number; accent: string; accentHot: string; accent2: string }> = ({
  p,
  accent,
  accentHot,
  accent2,
}) => {
  const truth = useMemo(() => new THREE.LineCurve3(new THREE.Vector3(0, 0.18, 1.5), new THREE.Vector3(0, 0.18, -5.9)), []);
  const predicted = useMemo(() => {
    const points: THREE.Vector3[] = [];
    for (let i = 0; i <= 30; i += 1) {
      const t = i / 30;
      points.push(new THREE.Vector3(0.56 * t * t * Math.sin(t * 4.1), 0.18 + 0.12 * t * t * Math.sin(t * 2.8), 1.5 - t * 7.4));
    }
    return new THREE.CatmullRomCurve3(points);
  }, []);
  const trail = seg(p, 0.08, 0.82);
  const pt = predicted.getPointAt(trail);
  const gates = [0.3, -1.6, -3.7];
  return (
    <>
      <ArcTube curve={truth} color={accentHot} radius={0.015} opacity={0.32 + trail * 0.25} />
      <ArcTube curve={predicted} color={accent} radius={0.022} opacity={0.1 + trail * 0.7} />
      <mesh position={[pt.x, pt.y, pt.z]}>
        <sphereGeometry args={[0.075, 16, 12]} />
        <meshBasicMaterial color={accentHot} />
      </mesh>
      {gates.map((z, i) => {
        const on = seg(p, 0.16 + i * 0.18, 0.26 + i * 0.18);
        return (
          <group key={i} position={[0, 0.02, z]}>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.66 - i * 0.06, 0.015, 8, 72]} />
              <meshBasicMaterial color={i === 2 ? accent2 : accent} transparent opacity={0.1 + on * 0.65} />
            </mesh>
            <PulseRing position={[0, 0, 0]} radius={0.66 - i * 0.06} t={eventT(p, 0.16 + i * 0.18, 0.18) ?? 0} color={accent} tube={0.011} />
            <Dust frame={p * 100 + i * 27} count={16} radius={0.38} yTop={1.1} yBottom={0.1} color={i === 2 ? accent2 : accentHot} opacity={0.16 + on * 0.2} size={0.018} />
          </group>
        );
      })}
      {/* 预测轨迹的末端：继续向前，但已经和白色真值分道扬镳 */}
      <GlowOrb position={[predicted.getPointAt(0.96).x, predicted.getPointAt(0.96).y + 0.04, predicted.getPointAt(0.96).z]} radius={0.11} color={accent} hot={accentHot} pulse={0.4} />
      <Beam from={[-1.1, 0.02, 1.5]} to={[1.1, 0.02, 1.5]} rTop={0.04} rBottom={0.04} color={accent2} opacity={0.05} segments={4} />
    </>
  );
};

/* ---------------------------- 主场景 ---------------------------- */

export const WorldModelScene: React.FC<SceneProps> = ({ frame, dur, v, accent, accentHot, accent2 }) => {
  const p = clamp01(frame / (dur - 1));
  const cam = worldCam(v, p);
  const diorama = seg(p, 0.76, 0.96);
  return (
    <ThreeStage {...SIZE} dpr={1.5} bg={BG} fog={[12, 34]} env={0.36} shadows filmic exposure={1.16} cam={cam}>
      <StudioLights keyIntensity={2.25} rimColor={accent} rimIntensity={30} fillColor={accent2} />
      <CinemaEnv intensity={0.52} />
      <AuraBackdrop accent={accent} accent2={accent2} />
      <WorldFloor />
      <Dust frame={frame} count={80} radius={4.2} yTop={3.6} yBottom={0.1} color={accentHot} opacity={0.26} speed={0.0014} size={0.018} />
      {v === 0 ? (
        <>
          <TokenRow p={p} accent={accent} accentHot={accentHot} accent2={accent2} />
          {p > 0.74 ? (
            <group position={[0, 0, 0.02]} scale={0.62 + diorama * 0.38}>
              <WorldDiorama accent={accent} accentHot={accentHot} accent2={accent2} />
            </group>
          ) : null}
          <PulseRing position={[0, 0.02, 0]} rotation={[Math.PI / 2, 0, 0]} radius={1.72} t={eventT(p, 0.82, 0.18) ?? 0} color={accent2} tube={0.012} />
        </>
      ) : null}
      {v === 1 ? <PipelineScene p={p} accent={accent} accentHot={accentHot} accent2={accent2} /> : null}
      {v === 2 ? <LatentLattice p={p} accent={accent} accentHot={accentHot} accent2={accent2} /> : null}
      {v === 3 ? <BranchingFutures p={p} accent={accent} accentHot={accentHot} accent2={accent2} /> : null}
      {v === 4 ? <ActionScene p={p} accent={accent} accentHot={accentHot} accent2={accent2} /> : null}
      {v === 5 ? <LongHorizon p={p} accent={accent} accentHot={accentHot} accent2={accent2} /> : null}
    </ThreeStage>
  );
};
