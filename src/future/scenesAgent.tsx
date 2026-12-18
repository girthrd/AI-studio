import React, { useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { SH, SW } from "../gpu/cinematic/theme";
import { StageFloor, StudioLights, ThreeStage, type Cam } from "../gpu/cinematic/three";
import { CinemaEnv } from "../lithography/shorts/ShortsShots";
import { Beam, Dust, GlowOrb, PulseRing, Stream, usePbr, type SceneProps } from "./common";

const W = SW;
const H = SH;
const BG = "#04060E";
const SIZE = { width: W, height: H };

/* ------------------------------------------------------------------ */
/* EP.11 · Agent：一张会"干活"的智能体工作台                             */
/* 六个章节各自拥有独立机位与一次性叙事动作，避免循环空转                  */
/* ------------------------------------------------------------------ */

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const ease = (x: number) => {
  const t = clamp01(x);
  return t * t * (3 - 2 * t);
};
const seg = (p: number, a: number, b: number) => ease((p - a) / (b - a));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerp3 = (a: [number, number, number], b: [number, number, number], t: number): [number, number, number] => [
  lerp(a[0], b[0], t),
  lerp(a[1], b[1], t),
  lerp(a[2], b[2], t),
];
const arc3 = (
  a: [number, number, number],
  b: [number, number, number],
  t: number,
  lift: number,
): [number, number, number] => {
  const e = ease(t);
  return [lerp(a[0], b[0], e), lerp(a[1], b[1], e) + Math.sin(e * Math.PI) * lift, lerp(a[2], b[2], e)];
};

const GOLD = "#D9B36A";
const DARK_METAL = "#16202E";
const STEEL = "#2B374A";

const PLATFORM_R = 1.95;
const DOCK_R = 1.42;
const DOCK_ANGLES = [52, 108, 158, -52, -108, -158].map((d) => (d * Math.PI) / 180);
const DOCK_POS: [number, number, number][] = DOCK_ANGLES.map((a) => [Math.sin(a) * DOCK_R, 0, Math.cos(a) * DOCK_R]);
const DOCK_ROT = DOCK_ANGLES.map((a) => a * 0.42);
const CORE: [number, number, number] = [0, 1.0, 0];
const CORE_HOVER: [number, number, number] = [0, 1.74, 0.34];

/* 平台上的规划步骤卡片（位于核心后方，阶梯式升起） */
const PLAN_CARDS: { pos: [number, number, number]; rotY: number }[] = [
  { pos: [-0.84, 0.66, -0.92], rotY: 0.52 },
  { pos: [0, 0.94, -1.16], rotY: 0 },
  { pos: [0.84, 0.72, -0.92], rotY: -0.52 },
];

/* 多智能体协作的三个子节点 */
const PODS: { pos: [number, number, number]; colorIdx: number }[] = [
  { pos: [-1.16, 0, -0.1], colorIdx: 0 },
  { pos: [1.16, 0, -0.1], colorIdx: 2 },
  { pos: [0, 0, -1.16], colorIdx: 1 },
];

/* 记忆塔的三片存储卡带（短时 → 长时） */
const CARTRIDGES = [
  { slotY: 0.2, start: 0.12 },
  { slotY: 0.34, start: 0.32 },
  { slotY: 0.48, start: 0.52 },
];

const GATE_POS: [number, number, number] = [0.82, 0.02, 1.05];
const GATE_ROT = -0.42;
const GATE_PORTAL: [number, number, number] = [0.66, 0.5, 1.42];
const GATE_EXIT: [number, number, number] = [1.0, 0.52, 0.68];

/* 工具坞的六种实体道具几何 */
const PROP_CARD = new RoundedBoxGeometry(0.36, 0.44, 0.034, 3, 0.03);
const PROP_TERMINAL = new RoundedBoxGeometry(0.46, 0.34, 0.04, 3, 0.035);
const PROP_MAIL = new RoundedBoxGeometry(0.42, 0.3, 0.04, 3, 0.03);
const PROP_CAL = new RoundedBoxGeometry(0.38, 0.38, 0.04, 3, 0.03);
const PROP_HUB = new RoundedBoxGeometry(0.4, 0.24, 0.26, 3, 0.04);
const CARTRIDGE_GEOM = new RoundedBoxGeometry(0.36, 0.075, 0.24, 2, 0.02);
const PLAN_GEOM = new RoundedBoxGeometry(0.56, 0.38, 0.028, 3, 0.03);
const CHIP_GEOM = new RoundedBoxGeometry(0.11, 0.11, 0.11, 2, 0.02);
const PROBE_BODY_GEOM = new RoundedBoxGeometry(0.24, 0.13, 0.22, 3, 0.05);
const PROBE_CAP_GEOM = new RoundedBoxGeometry(0.17, 0.055, 0.16, 2, 0.025);
const CORE_CHIP_GEOM = new RoundedBoxGeometry(0.24, 0.05, 0.24, 2, 0.015);
const MEM_BASE_GEOM = new RoundedBoxGeometry(0.52, 0.12, 0.38, 3, 0.03);
const MEM_BACK_GEOM = new RoundedBoxGeometry(0.5, 0.58, 0.07, 3, 0.025);
const MEM_RAIL_GEOM = new RoundedBoxGeometry(0.05, 0.5, 0.32, 2, 0.02);
const GATE_BASE_GEOM = new RoundedBoxGeometry(0.78, 0.12, 0.52, 3, 0.03);
const GATE_POST_GEOM = new RoundedBoxGeometry(0.085, 0.68, 0.1, 2, 0.02);
const GATE_BEAM_GEOM = new RoundedBoxGeometry(0.78, 0.1, 0.14, 2, 0.025);
const GATE_ARM_GEOM = new RoundedBoxGeometry(0.56, 0.055, 0.055, 2, 0.02);
const READER_GEOM = new RoundedBoxGeometry(0.12, 0.17, 0.1, 2, 0.02);
const TOKEN_GEOM = new RoundedBoxGeometry(0.18, 0.11, 0.024, 2, 0.012);

/* 机位：按章节走不同景别与运动，包含微距与俯视 */
const agentCam = (v: number, p: number): Cam => {
  switch (v) {
    case 0: {
      // 建立镜头：从高处缓慢推近，交代整张工作台
      const k = ease(p);
      const a = -0.5 + k * 0.34;
      const r = 9.6 - k * 1.5;
      return { pos: [Math.sin(a) * r, 2.75 - k * 0.55, Math.cos(a) * r], look: [0, 0.32 + k * 0.08, 0], fov: 42 };
    }
    case 1: {
      // 中景绕行：跟随"观察—行动"循环
      const k = ease(p);
      const a = -0.36 + k * 0.72;
      const r = 6.8 - k * 0.9;
      return { pos: [Math.sin(a) * r, 2.05 - k * 0.15, Math.cos(a) * r], look: [0.02, 0.38, 0], fov: 42 };
    }
    case 2: {
      // 微距：贴近核心、工具坞与插头探针（收紧视野，避开标题与数据卡）
      const k = ease(p);
      const a = 0.34 + k * 0.3;
      const r = 6.3 - k * 0.7;
      return { pos: [Math.sin(a) * r, 1.3 - k * 0.08, Math.cos(a) * r], look: [0.26 - k * 0.1, 0.66, 0.28], fov: 38 };
    }
    case 3: {
      // 微距特写：玻璃核心与芯片，随后横移到记忆塔
      const k = ease(p);
      const track = seg(p, 0.3, 0.88);
      const r = 5.7 + track * 0.25;
      const a = -0.45 + k * 0.5;
      return {
        pos: [Math.sin(a) * r, 1.18 + k * 0.04, Math.cos(a) * r],
        look: [lerp(0.04, 0.58, track), lerp(0.58, 0.2, track), 0.12],
        fov: 38,
      };
    }
    case 4: {
      // 俯视等距：看多智能体分工
      const k = ease(p);
      const r = 7.4 - k * 1.0;
      return { pos: [Math.sin(0.62) * r * 0.82, 6.2 - k * 0.7, Math.cos(0.62) * r], look: [0, 0.12, 0.02], fov: 40 };
    }
    default: {
      // 低机位英雄镜头：边界与审批闸门
      const k = ease(p);
      const a = -0.1 - k * 0.36;
      const r = 7.8 - k * 0.55;
      const lift = ease(seg(p, 0.2, 0.7));
      return { pos: [Math.sin(a) * r, 1.5 + k * 0.1, Math.cos(a) * r], look: [0.08, lerp(0.42, -0.12, lift), 0], fov: 42 };
    }
  }
};

/* ---------------------------- 小部件 ---------------------------- */

const Bolt: React.FC<{ position: [number, number, number]; r?: number }> = ({ position, r = 0.028 }) => (
  <mesh position={position}>
    <cylinderGeometry args={[r, r, 0.022, 6]} />
    <meshPhysicalMaterial color={STEEL} metalness={0.95} roughness={0.32} clearcoat={0.3} envMapIntensity={1.7} />
  </mesh>
);

const DockUnit: React.FC<{
  index: number;
  pos: [number, number, number];
  rotY: number;
  color: string;
  glow: number;
  lift: number;
}> = ({ index, pos, rotY, color, glow, lift }) => {
  const pbr = usePbr();
  return (
    <group position={pos} rotation={[0, rotY, 0]}>
      {/* 坞座 */}
      <mesh position={[0, 0.09, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.22, 0.28, 0.16, 28]} />
        <meshPhysicalMaterial
          color={STEEL}
          metalness={0.94}
          roughness={0.3}
          normalMap={pbr.brushedN}
          normalScale={new THREE.Vector2(0.3, 0.3)}
          clearcoat={0.35}
          envMapIntensity={1.7}
        />
      </mesh>
      <mesh position={[0, 0.175, 0]}>
        <cylinderGeometry args={[0.18, 0.2, 0.028, 28]} />
        <meshPhysicalMaterial color="#0E1726" metalness={0.9} roughness={0.28} clearcoat={0.5} envMapIntensity={1.6} />
      </mesh>
      {/* 状态环 */}
      <mesh position={[0, 0.195, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.25, 0.013, 8, 48]} />
        <meshBasicMaterial color={color} transparent opacity={0.18 + glow * 0.7} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      <Bolt position={[0.2, 0.17, 0.12]} r={0.021} />
      <Bolt position={[-0.2, 0.17, 0.12]} r={0.021} />
      <Bolt position={[0, 0.17, -0.22]} r={0.021} />

      {/* 道具主体 */}
      <group position={[0, 0.46 + lift, 0]}>
        {index === 0 && (
          // 搜索 / 浏览器卡片 + 放大镜
          <>
            <mesh geometry={PROP_CARD} castShadow>
              <meshPhysicalMaterial color="#0C1626" metalness={0.82} roughness={0.24} clearcoat={0.6} envMapIntensity={1.7} emissive={color} emissiveIntensity={0.08 + glow * 0.42} />
            </mesh>
            {[0.13, 0.05, -0.03, -0.11].map((y, i) => (
              <mesh key={i} position={[-0.12 + [0.2, 0.13, 0.17, 0.09][i] / 2, y - 0.06, 0.02]}>
                <boxGeometry args={[[0.2, 0.13, 0.17, 0.09][i], 0.022, 0.008]} />
                <meshBasicMaterial color={i === 0 ? color : "#93A6C4"} transparent opacity={0.5 + glow * 0.4} />
              </mesh>
            ))}
            <mesh position={[0.06, 0.06, 0.035]} rotation={[0, 0, -0.5]}>
              <torusGeometry args={[0.095, 0.016, 8, 32]} />
              <meshPhysicalMaterial color={GOLD} metalness={0.95} roughness={0.22} clearcoat={0.4} envMapIntensity={1.8} />
            </mesh>
            <mesh position={[0.06, 0.06, 0.035]} rotation={[0, 0, -0.5]}>
              <circleGeometry args={[0.088, 24]} />
              <meshPhysicalMaterial color={color} transparent opacity={0.18 + glow * 0.4} roughness={0.05} metalness={0.1} />
            </mesh>
            <mesh position={[0.17, -0.05, 0.035]} rotation={[0, 0, -0.5]}>
              <cylinderGeometry args={[0.013, 0.013, 0.1, 10]} />
              <meshPhysicalMaterial color={GOLD} metalness={0.95} roughness={0.22} envMapIntensity={1.8} />
            </mesh>
          </>
        )}
        {index === 1 && (
          // 代码终端
          <>
            <mesh geometry={PROP_TERMINAL} castShadow>
              <meshPhysicalMaterial color="#0A1320" metalness={0.84} roughness={0.24} clearcoat={0.62} envMapIntensity={1.7} emissive={color} emissiveIntensity={0.08 + glow * 0.36} />
            </mesh>
            <mesh position={[0, 0.125, 0.024]}>
              <boxGeometry args={[0.38, 0.016, 0.008]} />
              <meshBasicMaterial color={color} transparent opacity={0.35 + glow * 0.4} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
            {[0.06, 0.01, -0.04, -0.09].map((y, i) => (
              <mesh key={i} position={[-0.14 + [0.22, 0.15, 0.19, 0.1][i] / 2, y, 0.024]}>
                <boxGeometry args={[[0.22, 0.15, 0.19, 0.1][i], 0.02, 0.008]} />
                <meshBasicMaterial color={i % 2 === 0 ? color : "#8EA4C2"} transparent opacity={0.35 + glow * 0.45} />
              </mesh>
            ))}
          </>
        )}
        {index === 2 && (
          // 邮件信封
          <>
            <mesh geometry={PROP_MAIL} castShadow>
              <meshPhysicalMaterial color="#0D1728" metalness={0.84} roughness={0.25} clearcoat={0.55} envMapIntensity={1.7} emissive={color} emissiveIntensity={0.08 + glow * 0.36} />
            </mesh>
            <mesh position={[-0.09, 0.035, 0.026]} rotation={[0, 0, -0.56]}>
              <boxGeometry args={[0.25, 0.016, 0.01]} />
              <meshBasicMaterial color={color} transparent opacity={0.4 + glow * 0.5} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
            <mesh position={[0.09, 0.035, 0.026]} rotation={[0, 0, 0.56]}>
              <boxGeometry args={[0.25, 0.016, 0.01]} />
              <meshBasicMaterial color={color} transparent opacity={0.4 + glow * 0.5} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
            <mesh position={[0, -0.02, 0.028]}>
              <circleGeometry args={[0.03, 20]} />
              <meshBasicMaterial color={color} transparent opacity={0.5 + glow * 0.45} />
            </mesh>
          </>
        )}
        {index === 3 && (
          // 日历网格
          <>
            <mesh geometry={PROP_CAL} castShadow>
              <meshPhysicalMaterial color="#0C1626" metalness={0.84} roughness={0.25} clearcoat={0.55} envMapIntensity={1.7} emissive={color} emissiveIntensity={0.08 + glow * 0.36} />
            </mesh>
            {Array.from({ length: 9 }, (_, i) => {
              const cx = -0.11 + (i % 3) * 0.11;
              const cy = 0.09 - Math.floor(i / 3) * 0.09;
              const on = i === 1 || i === 4 || i === 5 || i === 8;
              return (
                <mesh key={i} position={[cx, cy, 0.024]}>
                  <boxGeometry args={[0.07, 0.07, 0.008]} />
                  <meshBasicMaterial color={on ? color : "#8194B2"} transparent opacity={on ? 0.45 + glow * 0.45 : 0.25} />
                </mesh>
              );
            })}
          </>
        )}
        {index === 4 && (
          // 数据库三层堆叠
          <>
            {[0.16, 0, -0.16].map((y, i) => (
              <group key={i} position={[0, y, 0]}>
                <mesh castShadow>
                  <cylinderGeometry args={[0.17, 0.17, 0.1, 32]} />
                  <meshPhysicalMaterial
                    color={DARK_METAL}
                    metalness={0.92}
                    roughness={0.28}
                    normalMap={pbr.brushedN}
                    normalScale={new THREE.Vector2(0.25, 0.25)}
                    clearcoat={0.4}
                    envMapIntensity={1.72}
                    emissive={color}
                    emissiveIntensity={0.06 + glow * 0.3}
                  />
                </mesh>
                <mesh position={[0, 0.055, 0]}>
                  <cylinderGeometry args={[0.155, 0.155, 0.012, 32]} />
                  <meshBasicMaterial color={color} transparent opacity={0.25 + glow * 0.55} blending={THREE.AdditiveBlending} depthWrite={false} />
                </mesh>
              </group>
            ))}
          </>
        )}
        {index === 5 && (
          // API 集线器 + 金属插针
          <>
            <mesh geometry={PROP_HUB} castShadow>
              <meshPhysicalMaterial color="#101B2C" metalness={0.88} roughness={0.26} clearcoat={0.5} envMapIntensity={1.72} emissive={color} emissiveIntensity={0.08 + glow * 0.38} />
            </mesh>
            {[-0.12, -0.04, 0.04, 0.12].map((x, i) => (
              <mesh key={i} position={[x, 0.03, 0.145]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.014, 0.014, 0.06, 10]} />
                <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.2} envMapIntensity={1.9} />
              </mesh>
            ))}
            {[-0.12, -0.04, 0.04, 0.12].map((x, i) => (
              <mesh key={`p${i}`} position={[x, -0.03, 0.145]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.014, 0.014, 0.06, 10]} />
                <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.2} envMapIntensity={1.9} />
              </mesh>
            ))}
            <mesh position={[0, 0.125, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.1, 0.012, 8, 32]} />
              <meshBasicMaterial color={color} transparent opacity={0.3 + glow * 0.6} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
          </>
        )}
      </group>
      {/* 道具底部的接触光环（贴合坞面，随高度移动） */}
      <mesh position={[0, 0.2, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.19, 0.008, 6, 36]} />
        <meshBasicMaterial color={color} transparent opacity={0.12 + glow * 0.5} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
    </group>
  );
};

/* 悬浮探针：代替抽象的"数据粒子"，执行"取-回"动作 */
const Probe: React.FC<{
  pos: [number, number, number];
  color: string;
  hot: string;
  glow?: number;
}> = ({ pos, color, hot, glow = 0.7 }) => (
  <group position={pos}>
    <mesh geometry={PROBE_BODY_GEOM} castShadow>
      <meshPhysicalMaterial
        color="#1B2638"
        metalness={0.92}
        roughness={0.26}
        clearcoat={0.5}
        envMapIntensity={1.75}
        emissive={color}
        emissiveIntensity={0.12 + glow * 0.16}
      />
    </mesh>
    <mesh geometry={PROBE_CAP_GEOM} position={[0, 0.08, 0]} castShadow>
      <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.24} clearcoat={0.4} envMapIntensity={1.8} />
    </mesh>
    {/* 前置镜头 */}
    <mesh position={[0, 0.005, 0.125]} rotation={[Math.PI / 2, 0, 0]}>
      <cylinderGeometry args={[0.062, 0.072, 0.055, 24]} />
      <meshPhysicalMaterial color="#0A111E" metalness={0.9} roughness={0.2} clearcoat={0.6} envMapIntensity={1.7} />
    </mesh>
    <mesh position={[0, 0.005, 0.156]}>
      <sphereGeometry args={[0.036, 18, 12]} />
      <meshBasicMaterial color={hot} />
    </mesh>
    <mesh position={[0, 0.005, 0.152]} rotation={[0, 0, 0]}>
      <torusGeometry args={[0.06, 0.01, 6, 28]} />
      <meshBasicMaterial color={color} transparent opacity={0.85} blending={THREE.AdditiveBlending} depthWrite={false} />
    </mesh>
    {/* 侧向旋翼环与天线 */}
    {[-1, 1].map((s) => (
      <mesh key={s} position={[s * 0.155, 0.02, 0]} rotation={[0, 0, Math.PI / 2]}>
        <torusGeometry args={[0.055, 0.01, 6, 24]} />
        <meshPhysicalMaterial color={GOLD} metalness={0.95} roughness={0.22} envMapIntensity={1.85} />
      </mesh>
    ))}
    <mesh position={[-0.07, 0.135, -0.05]}>
      <cylinderGeometry args={[0.007, 0.007, 0.1, 8]} />
      <meshPhysicalMaterial color={STEEL} metalness={0.9} roughness={0.25} envMapIntensity={1.7} />
    </mesh>
    <mesh position={[-0.07, 0.19, -0.05]}>
      <sphereGeometry args={[0.016, 10, 8]} />
      <meshBasicMaterial color={color} />
    </mesh>
  </group>
);

/* ---------------------------- 主场景 ---------------------------- */

export const AgentScene: React.FC<SceneProps> = ({ frame, dur, v, accent, accentHot, accent2 }) => {
  const p = clamp01(frame / (dur - 1));
  const cam = agentCam(v, p);
  const pbr = usePbr();
  const colors = [accent, accentHot, accent2];

  const breath = 0.5 + 0.5 * Math.sin(frame * 0.05);

  /* ---- 工具访问时间轴：v1(循环推理) 与 v2(工具调用) ---- */
  const visitTargets = [0, 3, 1];
  const sched = v === 2 ? { start: 0.08, span: 0.275 } : { start: 0.06, span: 0.29 };
  const rawIdx = (p - sched.start) / sched.span;
  const roundIdx = rawIdx < 0 ? -1 : Math.min(2, Math.floor(rawIdx));
  const u = rawIdx < 0 ? 0 : clamp01(rawIdx - Math.max(0, roundIdx));
  const activeDock = roundIdx >= 0 && p < sched.start + 3 * sched.span ? visitTargets[Math.min(2, Math.max(0, roundIdx))] : -1;

  const dockHover = (i: number): [number, number, number] => {
    const d = DOCK_POS[i];
    return [d[0] * 0.78, 0.92, d[2] * 0.78];
  };

  /* ---- 探针位置 ---- */
  let probePos: [number, number, number] = CORE_HOVER;
  let probeVisible = true;
  if (v === 0) {
    const k = seg(p, 0.18, 0.86);
    probePos = lerp3(CORE_HOVER, [-1.05, 1.48, 0.72], k);
    probePos[1] += Math.sin(frame * 0.06) * 0.025 * k;
  } else if (v === 1 || v === 2) {
    if (activeDock < 0) {
      probePos = CORE_HOVER;
      probePos[1] += Math.sin(frame * 0.08) * 0.02;
    } else if (u < 0.34) {
      probePos = arc3(CORE_HOVER, dockHover(activeDock), u / 0.34, 0.34);
    } else if (u < 0.62) {
      const d = dockHover(activeDock);
      probePos = [d[0], d[1] - 0.04 + Math.sin(frame * 0.16) * 0.018, d[2]];
    } else if (u < 0.92) {
      probePos = arc3(dockHover(activeDock), CORE_HOVER, (u - 0.62) / 0.3, 0.34);
    } else {
      probePos = CORE_HOVER;
    }
  } else if (v === 3 || v === 4) {
    probeVisible = false;
  } else {
    // v5：探针在核心上方待命
    probePos = CORE_HOVER;
    probePos[1] += Math.sin(frame * 0.06) * 0.02;
  }

  /* ---- 各工具坞亮度与抬升 ---- */
  const dockGlow = (i: number): number => {
    if (v === 0) return seg(p, 0.34 + i * 0.055, 0.5 + i * 0.055) * 0.75;
    if (v === 1 || v === 2) {
      const posInTargets = visitTargets.indexOf(i);
      if (posInTargets < 0) return 0.1;
      const done = roundIdx > posInTargets || (roundIdx === posInTargets && u > 0.62);
      const working = roundIdx === posInTargets && u >= 0.3;
      if (working) return 0.72 + 0.22 * Math.sin(frame * 0.22);
      return done ? 0.5 : 0.12;
    }
    if (v === 5) return 0.12;
    return 0.18;
  };
  const dockLift = (i: number): number => {
    if ((v === 1 || v === 2) && activeDock === i && u >= 0.3 && u < 0.62) {
      return 0.06 + Math.sin(frame * 0.2) * 0.012;
    }
    if (v === 0 && p > 0.5) return 0.03 * seg(p, 0.34 + i * 0.055, 0.5 + i * 0.055);
    return 0;
  };

  /* ---- 核心能量 ---- */
  let coreEnergy = 0.45 + 0.2 * breath;
  if (v === 0) coreEnergy = 0.15 + 0.75 * seg(p, 0.28, 0.84);
  if (v === 1) coreEnergy = 0.5 + 0.28 * breath + (u > 0.85 ? 0.25 : 0);
  if (v === 2) coreEnergy = 0.62 + 0.22 * breath;
  if (v === 3) coreEnergy = 0.72;
  if (v === 4) coreEnergy = 0.6 + 0.25 * breath;
  if (v === 5) coreEnergy = p > 0.58 ? 0.92 : 0.58;
  coreEnergy = clamp01(coreEnergy);

  /* ---- 规划卡片升起 ---- */
  const planReveal = (i: number): number => {
    if (v === 0) return seg(p, 0.08 + i * 0.14, 0.24 + i * 0.14);
    if (v === 1) return 0.55 + 0.45 * Math.sin(frame * 0.04 + i) * 0.2 + (roundIdx >= i ? 0.12 : 0);
    return 0;
  };

  /* ---- 记忆塔卡带 ---- */
  const cartProgress = (k: number): number => {
    if (v !== 3) return 0;
    return seg(p, CARTRIDGES[k].start, CARTRIDGES[k].start + 0.14);
  };

  /* ---- 多智能体节点状态 ---- */
  const podState = (k: number): { glow: number; pulse: number | null } => {
    if (v !== 4) return { glow: 0.15, pulse: null };
    const dispatchStart = 0.08 + k * 0.16;
    const dispatchEnd = dispatchStart + 0.14;
    const returnStart = 0.58 + k * 0.11;
    const returnEnd = returnStart + 0.12;
    let glow = 0.12;
    if (p >= dispatchStart) glow = 0.35 + 0.55 * seg(p, dispatchStart, dispatchEnd);
    if (p >= returnStart) glow = lerp(glow, 0.55, seg(p, returnStart, returnEnd));
    const pt = (p - dispatchEnd) / 0.26;
    return { glow, pulse: pt > 0 && pt < 1 ? pt : null };
  };

  /* ---- 核心朝向 ---- */
  const gimbalA = 0.35 + p * 0.9 + v * 0.5;
  const gimbalB = -0.3 - p * 0.7 - v * 0.4;

  /* ---- 审批闸门状态（v5） ---- */
  const tokenIn = seg(p, 0.24, 0.44);
  const gateOpen = seg(p, 0.54, 0.7);
  const gateColor = p < 0.44 ? "#FF6B7A" : p < 0.54 ? "#FFB86B" : accent2;

  /* ---- 电缆曲线 ---- */
  const cables = useMemo(
    () =>
      [0.6, 2.5, 4.5].map(
        (a) =>
          new THREE.CatmullRomCurve3([
            new THREE.Vector3(Math.cos(a) * 0.16, 0.56, Math.sin(a) * 0.16),
            new THREE.Vector3(Math.cos(a) * 0.44, 0.24, Math.sin(a) * 0.44),
            new THREE.Vector3(Math.cos(a) * 0.86, 0.13, Math.sin(a) * 0.86),
          ]),
      ),
    [],
  );
  const cableGeos = useMemo(() => cables.map((c) => new THREE.TubeGeometry(c, 24, 0.022, 8, false)), [cables]);

  return (
    <ThreeStage {...SIZE} dpr={1.5} bg={BG} fog={[11, 32]} env={0.34} shadows filmic exposure={1.07} cam={cam}>
      <StudioLights keyIntensity={1.85} rimColor={accent} rimIntensity={26} fillColor={accent2} />
      <CinemaEnv intensity={0.54} />
      <StageFloor y={-0.36} size={28} color="#05070F" />

      {/* 工作台：机加工圆盘 */}
      <group position={[0, 0, 0]}>
        <mesh position={[0, 0.03, 0]} receiveShadow>
          <cylinderGeometry args={[PLATFORM_R, PLATFORM_R + 0.06, 0.1, 72]} />
          <meshPhysicalMaterial
            color="#0A1220"
            metalness={0.92}
            roughness={0.34}
            normalMap={pbr.brushedN}
            normalScale={new THREE.Vector2(0.45, 0.45)}
            clearcoat={0.3}
            envMapIntensity={1.6}
          />
        </mesh>
        <mesh position={[0, 0.085, 0]} receiveShadow>
          <cylinderGeometry args={[PLATFORM_R - 0.09, PLATFORM_R - 0.07, 0.022, 72]} />
          <meshPhysicalMaterial color="#111B2C" metalness={0.9} roughness={0.38} normalMap={pbr.aluN} normalScale={new THREE.Vector2(0.3, 0.3)} clearcoat={0.35} envMapIntensity={1.55} />
        </mesh>
        {/* 同心刻线与外缘指示灯 */}
        {[0.78, 1.3, 1.74].map((r, i) => (
          <mesh key={i} position={[0, 0.099, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[r, 0.006, 6, 96]} />
            <meshBasicMaterial color={i === 1 ? accent : "#5E7396"} transparent opacity={i === 1 ? 0.16 + coreEnergy * 0.25 : 0.22} blending={THREE.AdditiveBlending} depthWrite={false} />
          </mesh>
        ))}
        {Array.from({ length: 24 }, (_, i) => {
          const a = (i / 24) * Math.PI * 2;
          return (
            <mesh key={i} position={[Math.sin(a) * 1.84, 0.101, Math.cos(a) * 1.84]} rotation={[0, a - Math.PI / 2, 0]}>
              <boxGeometry args={[0.085, 0.008, 0.016]} />
              <meshBasicMaterial color={accent} transparent opacity={0.16 + coreEnergy * 0.25} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
          );
        })}
        {Array.from({ length: 8 }, (_, i) => {
          const a = (i / 8) * Math.PI * 2 + 0.2;
          return <Bolt key={i} position={[Math.cos(a) * 1.8, 0.115, Math.sin(a) * 1.8]} r={0.036} />;
        })}
      </group>

      {/* 核心底座、线缆与核心本体 */}
      <group position={CORE}>
        <mesh position={[0, -0.76, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.34, 0.46, 0.2, 40]} />
          <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.3, 0.3)} clearcoat={0.35} envMapIntensity={1.75} />
        </mesh>
        <mesh position={[0, -0.58, 0]}>
          <cylinderGeometry args={[0.16, 0.24, 0.22, 32]} />
          <meshPhysicalMaterial color={DARK_METAL} metalness={0.92} roughness={0.26} clearcoat={0.45} envMapIntensity={1.7} />
        </mesh>
        <mesh position={[0, -0.45, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.26, 0.022, 8, 40]} />
          <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} clearcoat={0.4} envMapIntensity={1.9} />
        </mesh>
        {/* 发射环 */}
        <mesh position={[0, -0.33, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.32, 0.014, 8, 48]} />
          <meshBasicMaterial color={accentHot} transparent opacity={0.25 + coreEnergy * 0.6} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>

        {/* 万向环 */}
        <mesh rotation={[0.55 + v * 0.12, gimbalA, 0.3]}>
          <torusGeometry args={[0.54, 0.028, 10, 64]} />
          <meshPhysicalMaterial color={STEEL} metalness={0.95} roughness={0.24} clearcoat={0.4} envMapIntensity={1.85} />
        </mesh>
        <mesh rotation={[-0.45, gimbalA + 1.2, gimbalB]}>
          <torusGeometry args={[0.62, 0.02, 8, 64]} />
          <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.24} clearcoat={0.4} envMapIntensity={1.9} />
        </mesh>
        <mesh rotation={[Math.PI / 2, gimbalB, 0]}>
          <torusGeometry args={[0.7, 0.01, 6, 72]} />
          <meshBasicMaterial color={accent} transparent opacity={0.22 + coreEnergy * 0.4} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>

        {/* 玻璃球罩 */}
        <mesh castShadow>
          <sphereGeometry args={[0.4, 44, 32]} />
          <meshPhysicalMaterial
            color="#D7E8FF"
            transmission={0.86}
            thickness={0.42}
            ior={1.44}
            roughness={0.04}
            metalness={0}
            clearcoat={1}
            clearcoatRoughness={0.05}
            envMapIntensity={1.45}
            transparent
            opacity={0.8}
          />
        </mesh>
        {/* 核心芯片 */}
        <group rotation={[0.4, 0.55 + p * 0.9 + v * 0.5, 0.12]}>
          <mesh geometry={CORE_CHIP_GEOM} castShadow>
            <meshPhysicalMaterial color="#0D1727" metalness={0.85} roughness={0.22} clearcoat={0.55} envMapIntensity={1.7} emissive={accent} emissiveIntensity={0.16 + coreEnergy * 0.3} />
          </mesh>
          {[-0.06, 0, 0.06].map((x, i) => (
            <mesh key={i} position={[x, 0.03, 0]}>
              <boxGeometry args={[0.02, 0.012, 0.17]} />
              <meshBasicMaterial color={i === 1 ? accentHot : accent} transparent opacity={0.45 + coreEnergy * 0.5} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
          ))}
          {[-1, 1].map((s) => (
            <mesh key={s} position={[s * 0.155, 0, 0]}>
              <boxGeometry args={[0.012, 0.03, 0.19]} />
              <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} envMapIntensity={1.9} />
            </mesh>
          ))}
        </group>
        <GlowOrb position={[0, 0, 0]} radius={0.11} color={accent} hot={accentHot} pulse={coreEnergy * 0.8} />
        <mesh position={[0, -0.5, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.48, 0.01, 6, 64]} />
          <meshBasicMaterial color={accentHot} transparent opacity={0.2 + coreEnergy * 0.45} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
      </group>

      {/* 线缆 */}
      {cableGeos.map((g, i) => (
        <mesh key={i} geometry={g}>
          <meshPhysicalMaterial color="#0B1019" metalness={0.35} roughness={0.55} clearcoat={0.25} envMapIntensity={1.2} />
        </mesh>
      ))}

      {/* 六个工具坞（边界章节由审批闸门替换右侧坞位） */}
      {DOCK_POS.map((pos, i) => {
        if (v === 5 && i === 0) return null;
        return <DockUnit key={i} index={i} pos={pos} rotY={DOCK_ROT[i]} color={colors[i % 3]} glow={dockGlow(i)} lift={dockLift(i)} />;
      })}

      {/* 规划步骤卡片（v0 / v1） */}
      {PLAN_CARDS.map((card, i) => {
        const on = planReveal(i);
        if (on <= 0.001) return null;
        const active = v === 1 && roundIdx === i;
        return (
          <group key={i} position={[card.pos[0], card.pos[1] + (1 - on) * -0.22, card.pos[2]]} rotation={[0.06, card.rotY, 0]}>
            <mesh geometry={PLAN_GEOM}>
              <meshPhysicalMaterial
                color="#0E1929"
                metalness={0.6}
                roughness={0.22}
                clearcoat={0.7}
                envMapIntensity={1.6}
                emissive={colors[i % 3]}
                emissiveIntensity={(active ? 0.4 : 0.14) * on}
                transparent
                opacity={on}
              />
            </mesh>
            <mesh position={[-0.19, 0.1, 0.02]}>
              <planeGeometry args={[0.08, 0.08]} />
              <meshBasicMaterial color={colors[i % 3]} transparent opacity={on * (active ? 0.95 : 0.6)} />
            </mesh>
            {[
              [0.1, 0.06, 0.28],
              [-0.06, 0.0, 0.22],
              [-0.08, -0.06, 0.18],
            ].map(([x, y, w], bi) => (
              <mesh key={bi} position={[x + w / 2 - 0.02, y, 0.02]}>
                <planeGeometry args={[w, 0.024]} />
                <meshBasicMaterial color={active ? accentHot : "#93A8C6"} transparent opacity={on * 0.62} />
              </mesh>
            ))}
          </group>
        );
      })}

      {/* 悬浮探针（v0 / v1 / v2 / v5） */}
      {probeVisible ? <Probe pos={probePos} color={accent} hot={accentHot} glow={coreEnergy} /> : null}

      {/* v1/v2：工具动作中的事件光环与往返数据包 */}
      {(v === 1 || v === 2) && activeDock >= 0 ? (
        <group>
          {u >= 0.3 && u < 0.54 ? (
            <PulseRing position={[DOCK_POS[activeDock][0], 0.24, DOCK_POS[activeDock][2]]} radius={0.52} t={(u - 0.3) / 0.24} color={accentHot} />
          ) : null}
          {u >= 0.3 && u < 0.62 && v === 2 ? (
            <Beam from={probePos} to={[DOCK_POS[activeDock][0], 0.56 + dockLift(activeDock), DOCK_POS[activeDock][2]]} rTop={0.02} rBottom={0.09} color={accentHot} opacity={0.32} segments={14} />
          ) : null}
          {u >= 0.62 && u < 0.92
            ? [0, 1, 2].map((j) => {
                const tt = clamp01(((u - 0.62) / 0.3) * 1.35 - j * 0.16);
                if (tt <= 0.01 || tt >= 0.99) return null;
                const pos = arc3(dockHover(activeDock), [0, 1.04, 0.08], tt, 0.26);
                return (
                  <mesh key={j} geometry={CHIP_GEOM} position={pos} rotation={[frame * 0.06 + j, frame * 0.04, j]}>
                    <meshStandardMaterial color={accentHot} emissive={accent} emissiveIntensity={1.5} metalness={0.5} roughness={0.28} />
                  </mesh>
                );
              })
            : null}
          {u >= 0.86 && u < 1 ? (
            <PulseRing position={[0, 1.0, 0]} rotation={[Math.PI / 2, 0, 0]} radius={0.62} t={(u - 0.86) / 0.14} color={accent} />
          ) : null}
        </group>
      ) : null}

      {/* v0：目标输入与工作台唤醒 */}
      {v === 0 ? (
        <group>
          <Stream frame={frame} from={[0.35, 2.75, 0.55]} to={[0, 1.42, 0.18]} count={16} color={accentHot} speed={0.024} spread={0.12} size={0.034} arc={0.12} opacity={0.82} />
          {p < 0.35 ? <GlowOrb position={[0.35, 2.75, 0.55]} radius={0.06} color={accent} hot={accentHot} pulse={breath} /> : null}
          <PulseRing position={[0, 0.12, 0]} radius={1.85} t={seg(p, 0.2, 0.62)} color={accent} />
        </group>
      ) : null}

      {/* v3：记忆塔（短时 → 长时） */}
      {v === 3 ? (
        <group position={[0.74, 0.02, 0.4]} rotation={[0, -0.45, 0]}>
          <mesh geometry={MEM_BASE_GEOM} position={[0, 0.07, 0]} castShadow receiveShadow>
            <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.3, 0.3)} clearcoat={0.35} envMapIntensity={1.75} />
          </mesh>
          <mesh geometry={MEM_BACK_GEOM} position={[0, 0.4, -0.16]} castShadow>
            <meshPhysicalMaterial color="#101A2A" metalness={0.9} roughness={0.28} normalMap={pbr.aluN} normalScale={new THREE.Vector2(0.25, 0.25)} clearcoat={0.45} envMapIntensity={1.7} />
          </mesh>
          {[-0.235, 0.235].map((x) => (
            <mesh key={x} geometry={MEM_RAIL_GEOM} position={[x, 0.38, -0.02]} castShadow>
              <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.26} clearcoat={0.4} envMapIntensity={1.75} />
            </mesh>
          ))}
          {CARTRIDGES.map((c, k) => {
            const inset = cartProgress(k);
            const y = lerp(0.2 + k * 0.02, c.slotY, inset);
            const x = lerp(0.46 + k * 0.05, 0.02, inset);
            const z = lerp(0.32, 0.05, inset);
            const lit = 0.12 + inset * 0.8;
            return (
              <group key={k} position={[x, y, z]}>
                <mesh geometry={CARTRIDGE_GEOM} castShadow>
                  <meshPhysicalMaterial
                    color="#132033"
                    metalness={0.82}
                    roughness={0.24}
                    clearcoat={0.65}
                    envMapIntensity={1.7}
                    emissive={colors[k]}
                    emissiveIntensity={lit * 0.42}
                  />
                </mesh>
                {/* 金手指与发光存储带 */}
                <mesh position={[0, 0, 0.125]}>
                  <boxGeometry args={[0.28, 0.026, 0.01]} />
                  <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} envMapIntensity={1.9} />
                </mesh>
                {[-0.1, 0, 0.1].map((bx, bi) => (
                  <mesh key={bi} position={[bx, 0.015, 0.127]}>
                    <boxGeometry args={[0.05, 0.022, 0.008]} />
                    <meshBasicMaterial color={colors[k]} transparent opacity={0.35 + inset * 0.6} blending={THREE.AdditiveBlending} depthWrite={false} />
                  </mesh>
                ))}
              </group>
            );
          })}
          {/* 塔顶指示灯 */}
          {[0, 1, 2].map((k) => {
            const on = cartProgress(k);
            return (
              <mesh key={k} position={[-0.14 + k * 0.14, 0.7, -0.12]}>
                <sphereGeometry args={[0.024, 12, 8]} />
                <meshStandardMaterial color={colors[k]} emissive={colors[k]} emissiveIntensity={0.3 + on * 1.6} metalness={0.35} roughness={0.3} />
              </mesh>
            );
          })}
          {/* 核心到记忆塔的写入光束（随写入事件明灭） */}
          {CARTRIDGES.map((c, k) => {
            const t = clamp01((p - c.start) / 0.16);
            if (t <= 0.01 || t >= 0.98) return null;
            const fade = Math.sin(t * Math.PI);
            return (
              <group key={`l${k}`}>
                <Beam from={[0.08, 0.98, 0.06]} to={[0.5, 0.5 + k * 0.05, 0.32]} rTop={0.012} rBottom={0.06} color={colors[k]} opacity={0.3 * fade} segments={12} />
                {[0, 1, 2].map((j) => {
                  const tt = clamp01(t * 1.3 - j * 0.14);
                  if (tt <= 0.01 || tt >= 0.99) return null;
                  const pos = lerp3([0.08, 0.98, 0.06], [0.5, 0.5 + k * 0.05, 0.32], tt);
                  return (
                    <mesh key={j} geometry={CHIP_GEOM} position={pos} scale={0.7}>
                      <meshStandardMaterial color={colors[k]} emissive={colors[k]} emissiveIntensity={1.4} metalness={0.4} roughness={0.3} />
                    </mesh>
                  );
                })}
              </group>
            );
          })}
        </group>
      ) : null}

      {/* v4：多智能体分工 */}
      {v === 4 ? (
        <group>
          {PODS.map((pod, k) => {
            const st = podState(k);
            const col = colors[pod.colorIdx];
            return (
              <group key={k} position={pod.pos}>
                <mesh position={[0, 0.1, 0]} castShadow receiveShadow>
                  <cylinderGeometry args={[0.24, 0.3, 0.16, 28]} />
                  <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.3, 0.3)} clearcoat={0.35} envMapIntensity={1.75} />
                </mesh>
                <mesh position={[0, 0.2, 0]} rotation={[Math.PI / 2, 0, 0]}>
                  <torusGeometry args={[0.24, 0.012, 8, 40]} />
                  <meshBasicMaterial color={col} transparent opacity={0.2 + st.glow * 0.6} blending={THREE.AdditiveBlending} depthWrite={false} />
                </mesh>
                <mesh position={[0, 0.46, 0]} castShadow>
                  <sphereGeometry args={[0.21, 30, 22]} />
                  <meshPhysicalMaterial
                    color="#D5E6FF"
                    transmission={0.85}
                    thickness={0.3}
                    ior={1.42}
                    roughness={0.05}
                    clearcoat={1}
                    envMapIntensity={1.4}
                    transparent
                    opacity={0.78}
                  />
                </mesh>
                <GlowOrb position={[0, 0.46, 0]} radius={0.075} color={col} hot={accentHot} pulse={st.glow} />
                <mesh position={[0, 0.75, 0]} rotation={[Math.PI / 2, 0, 0]}>
                  <torusGeometry args={[0.1, 0.01, 6, 28]} />
                  <meshBasicMaterial color={accentHot} transparent opacity={0.3 + st.glow * 0.5} blending={THREE.AdditiveBlending} depthWrite={false} />
                </mesh>
                {st.pulse !== null ? <PulseRing position={[0, 0.22, 0]} radius={0.4} t={st.pulse} color={col} /> : null}
                {/* 派发任务芯片：核心 → 子节点 */}
                {(() => {
                  const dStart = 0.08 + k * 0.16;
                  const dt = clamp01((p - dStart) / 0.14);
                  if (dt <= 0.01 || dt >= 0.99) return null;
                  const pos = arc3([0, 1.08, 0.05], [pod.pos[0], 0.82, pod.pos[2]], dt, 0.32);
                  return (
                    <mesh geometry={CHIP_GEOM} position={pos} rotation={[frame * 0.07 + k, frame * 0.05, k]}>
                      <meshStandardMaterial color={col} emissive={col} emissiveIntensity={1.5} metalness={0.5} roughness={0.28} />
                    </mesh>
                  );
                })()}
                {/* 回传结果芯片：子节点 → 核心 */}
                {(() => {
                  const rStart = 0.58 + k * 0.11;
                  const rt = clamp01((p - rStart) / 0.12);
                  if (rt <= 0.01 || rt >= 0.99) return null;
                  const pos = arc3([pod.pos[0], 0.82, pod.pos[2]], [0, 1.08, 0.05], rt, 0.3);
                  return (
                    <mesh geometry={CHIP_GEOM} position={pos} scale={0.8} rotation={[frame * 0.08, k, frame * 0.05]}>
                      <meshStandardMaterial color={accentHot} emissive={accent} emissiveIntensity={1.6} metalness={0.5} roughness={0.28} />
                    </mesh>
                  );
                })()}
              </group>
            );
          })}
          {/* 任务总线：核心到三个子节点的细轨 */}
          {PODS.map((pod, k) => (
            <Beam key={k} from={[0, 1.06, 0.04]} to={[pod.pos[0], 0.76, pod.pos[2]]} rTop={0.006} rBottom={0.02} color={colors[pod.colorIdx]} opacity={0.14 + 0.12 * Math.sin(p * Math.PI * 2 + k)} segments={10} />
          ))}
          <PulseRing position={[0, 0.12, 0]} radius={1.55} t={seg(p, 0.1, 0.55)} color={accent} />
        </group>
      ) : null}

      {/* v5：边界与审批闸门 */}
      {v === 5 ? (
        <group>
          {/* 待审批的敏感动作（红色数据块） */}
          {(() => {
            const travel = seg(p, 0.08, 0.26);
            const base = lerp3([0, 1.05, 0.1], [0.68, 0.5, 1.4], travel);
            const wait = Math.sin(frame * 0.35) * 0.012 * (travel >= 1 && p < 0.72 ? 1 : 0);
            const scale = 1 - seg(p, 0.66, 0.8);
            if (scale <= 0.01) return null;
            return (
              <mesh geometry={CHIP_GEOM} position={[base[0] + wait, base[1], base[2]]} scale={[1.25 * scale, 1.25 * scale, 1.25 * scale]} rotation={[frame * 0.04, frame * 0.05, 0]}>
                <meshStandardMaterial color="#FF6B7A" emissive="#FF4D6D" emissiveIntensity={1.6} metalness={0.45} roughness={0.3} />
              </mesh>
            );
          })()}
          {/* 获批后通过闸门的数据块 */}
          {p > 0.7
            ? [0, 1].map((j) => {
                const tt = clamp01((p - 0.7 - j * 0.1) / 0.2);
                if (tt <= 0.01 || tt >= 0.99) return null;
                const pos = tt < 0.5 ? lerp3([0.1, 1.02, 0.12], GATE_PORTAL, ease(tt / 0.5)) : lerp3(GATE_PORTAL, GATE_EXIT, ease((tt - 0.5) / 0.5));
                return (
                  <mesh key={j} geometry={CHIP_GEOM} position={pos} scale={1.2} rotation={[frame * 0.06 + j, frame * 0.05, j]}>
                    <meshStandardMaterial color={accent2} emissive={accent2} emissiveIntensity={1.7} metalness={0.45} roughness={0.3} />
                  </mesh>
                );
              })
            : null}
          {/* 闸门本体 */}
          <group position={GATE_POS} rotation={[0, GATE_ROT, 0]}>
            <mesh geometry={GATE_BASE_GEOM} position={[0, 0.07, 0]} castShadow receiveShadow>
              <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.3, 0.3)} clearcoat={0.35} envMapIntensity={1.75} />
            </mesh>
            {[-0.31, 0.31].map((x) => (
              <mesh key={x} geometry={GATE_POST_GEOM} position={[x, 0.48, 0]} castShadow>
                <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.26} normalMap={pbr.aluN} normalScale={new THREE.Vector2(0.25, 0.25)} clearcoat={0.4} envMapIntensity={1.78} />
              </mesh>
            ))}
            <mesh geometry={GATE_BEAM_GEOM} position={[0, 0.84, 0]} castShadow>
              <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.26} clearcoat={0.4} envMapIntensity={1.78} />
            </mesh>
            {/* 警示条 */}
            {[-0.24, -0.08, 0.08, 0.24].map((x, i) => (
              <mesh key={i} position={[x, 0.84, 0.078]} rotation={[0, 0, 0.5]}>
                <boxGeometry args={[0.05, 0.05, 0.012]} />
                <meshBasicMaterial color="#FFB86B" transparent opacity={p < 0.54 ? 0.85 : 0.4} />
              </mesh>
            ))}
            {/* 通道光环 */}
            <mesh position={[0, 0.48, 0]} rotation={[0, 0, 0]}>
              <torusGeometry args={[0.22, 0.026, 10, 48]} />
              <meshStandardMaterial color={gateColor} emissive={gateColor} emissiveIntensity={1.6 + 0.4 * Math.sin(frame * 0.2)} metalness={0.4} roughness={0.3} />
            </mesh>
            <mesh position={[0, 0.48, 0]}>
              <torusGeometry args={[0.29, 0.012, 8, 48]} />
              <meshBasicMaterial color={gateColor} transparent opacity={0.5} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
            {/* 可抬起拦阻臂（pivot 在右柱） */}
            <group position={[0.31, 0.48, 0]} rotation={[0, 0, gateOpen * 1.42]}>
              <mesh geometry={GATE_ARM_GEOM} position={[-0.31, 0, 0]} castShadow>
                <meshPhysicalMaterial color={DARK_METAL} metalness={0.9} roughness={0.26} clearcoat={0.5} envMapIntensity={1.7} emissive="#FFB86B" emissiveIntensity={0.25 * (1 - gateOpen)} />
              </mesh>
            </group>
            {/* 审批读卡器与金色工牌 */}
            <mesh geometry={READER_GEOM} position={[-0.43, 0.66, 0.04]} castShadow>
              <meshPhysicalMaterial color="#101A28" metalness={0.88} roughness={0.26} clearcoat={0.5} envMapIntensity={1.7} />
            </mesh>
            <mesh position={[-0.43, 0.66, 0.095]}>
              <sphereGeometry args={[0.022, 10, 8]} />
              <meshBasicMaterial color={gateColor} />
            </mesh>
            {tokenIn > 0.01 && tokenIn < 0.999 ? (
              <mesh geometry={TOKEN_GEOM} position={[lerp(-0.78, -0.43, tokenIn), 0.66, 0.16]} rotation={[0, 0.2, 0]} castShadow>
                <meshStandardMaterial color="#FFE2A8" emissive={GOLD} emissiveIntensity={1.4} metalness={0.8} roughness={0.22} />
              </mesh>
            ) : null}
            {tokenIn >= 0.999 && p < 0.52 ? (
              <mesh geometry={TOKEN_GEOM} position={[-0.43, 0.66, 0.13]}>
                <meshStandardMaterial color="#FFE2A8" emissive={GOLD} emissiveIntensity={1.4} metalness={0.8} roughness={0.22} />
              </mesh>
            ) : null}
            <PulseRing position={[0, 0.1, 0]} radius={0.56} t={seg(p, 0.54, 0.78)} color={accent2} />
          </group>
        </group>
      ) : null}

      {/* 环境粒子：轻量，不与主体打架 */}
      <Dust frame={frame} count={54} radius={2.8} yTop={3.2} yBottom={-0.1} color={accentHot} size={0.016} opacity={0.34} />
    </ThreeStage>
  );
};
