import React, { useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { SH, SW } from "../gpu/cinematic/theme";
import { StageFloor, StudioLights, ThreeStage, type Cam } from "../gpu/cinematic/three";
import { CinemaEnv } from "../lithography/shorts/ShortsShots";
import { Beam, Dust, GlowOrb, PulseRing, Stream, usePbr, type SceneProps } from "./common";
import { arc3, clamp01, ease, eventT, lerp, lerp3, roundProgress, seg } from "./refined";

const W = SW;
const H = SH;
const BG = "#04060E";
const SIZE = { width: W, height: H };

/* ------------------------------------------------------------------ */
/* 组 B 精修场景：EP.15 端侧大模型 / EP.16 MoE / EP.17 AI 视频生成        */
/* 所有动作均由章节进度 p 驱动的一次性叙事，无循环触发、无永久匀速旋转      */
/* ------------------------------------------------------------------ */

const GOLD = "#D9B36A";
const STEEL = "#2B374A";
const DARK = "#0C1524";

/* 共用小件几何 */
const BOLT_GEO = new THREE.CylinderGeometry(1, 1, 1, 6);
const UNIT_BOX = new THREE.BoxGeometry(1, 1, 1);

type InstItem = { p: [number, number, number]; s?: [number, number, number]; r?: [number, number, number]; c?: string };

/** 实例化小件：螺栓 / 刻度 / 按键 / 齿孔 / 波形条，统一一份 geometry，颜色逐实例设置 */
const InstBatch: React.FC<{
  geometry: THREE.BufferGeometry;
  items: InstItem[];
  additive?: boolean;
  opacity?: number;
  metalness?: number;
  roughness?: number;
}> = ({ geometry, items, additive = false, opacity = 1, metalness = 0.9, roughness = 0.3 }) => {
  const mesh = useMemo(() => {
    const mat = additive
      ? new THREE.MeshBasicMaterial({ transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })
      : new THREE.MeshStandardMaterial({ metalness, roughness, transparent: opacity < 0.999, opacity });
    const m = new THREE.InstancedMesh(geometry, mat, Math.max(1, items.length));
    m.frustumCulled = false;
    return m;
    // 材质参数在生命周期内固定，避免重渲染时重建
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [geometry, additive, opacity, metalness, roughness]);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const col = useMemo(() => new THREE.Color(), []);
  useLayoutEffect(() => {
    for (let i = 0; i < items.length; i += 1) {
      const it = items[i];
      dummy.position.set(it.p[0], it.p[1], it.p[2]);
      dummy.scale.set(it.s?.[0] ?? 1, it.s?.[1] ?? 1, it.s?.[2] ?? 1);
      dummy.rotation.set(it.r?.[0] ?? 0, it.r?.[1] ?? 0, it.r?.[2] ?? 0);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      col.set(it.c ?? "#FFFFFF");
      mesh.setColorAt(i, col);
    }
    mesh.count = items.length;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  });
  return <primitive object={mesh} />;
};

/** 机加工螺栓 */
const Bolt: React.FC<{ position: [number, number, number]; r?: number; h?: number }> = ({ position, r = 0.03, h = 0.024 }) => (
  <mesh geometry={BOLT_GEO} position={position} scale={[r, h, r]}>
    <meshPhysicalMaterial color={STEEL} metalness={0.95} roughness={0.3} clearcoat={0.3} envMapIntensity={1.7} />
  </mesh>
);

/** 沿曲线移动的胶囊 + 朝向切线（用于轨道运输） */
const curvePos = (curve: THREE.CatmullRomCurve3, t: number): [number, number, number] => {
  const v = curve.getPointAt(clamp01(t));
  return [v.x, v.y, v.z];
};

/* ================================================================== */
/* EP.15 · 端侧大模型：一台离线运转的本地推理装置                        */
/* ================================================================== */

const OD_ACCENT = "#B8FF6A";
const OD_HOT = "#EEFFD6";
const OD_CYAN = "#6FE4F5";
const OD_COLORS = [OD_ACCENT, OD_CYAN, OD_HOT];

/* 手机 / 机身 / 云塔 / 压机 / 芯片 几何（模块级复用） */
const OD_PHONE_BODY = new RoundedBoxGeometry(1.02, 2.02, 0.115, 4, 0.1);
const OD_PHONE_FLAT = new RoundedBoxGeometry(1.0, 0.09, 1.86, 4, 0.07);
const OD_SCREEN_CARD = new RoundedBoxGeometry(0.5, 0.5, 0.035, 3, 0.035);
const OD_CHIP_SM = new RoundedBoxGeometry(0.12, 0.12, 0.12, 2, 0.025);
const OD_DECK = new RoundedBoxGeometry(4.3, 0.16, 2.7, 4, 0.05);
const OD_CRADLE = new RoundedBoxGeometry(0.86, 0.13, 0.74, 3, 0.04);
const OD_CLAMP = new RoundedBoxGeometry(0.08, 0.42, 0.14, 2, 0.025);
const OD_TOWER_BASE = new RoundedBoxGeometry(0.72, 0.14, 0.72, 3, 0.04);
const OD_TOWER_ARM = new RoundedBoxGeometry(0.56, 0.06, 0.09, 2, 0.02);
const OD_PANEL = new RoundedBoxGeometry(0.12, 0.3, 0.17, 2, 0.03);
const OD_JBOX = new RoundedBoxGeometry(0.3, 0.16, 0.3, 3, 0.03);
const OD_PLUG = new RoundedBoxGeometry(0.14, 0.11, 0.24, 2, 0.03);
const OD_PRESS_BASE = new RoundedBoxGeometry(1.75, 0.16, 1.25, 3, 0.045);
const OD_PRESS_ANVIL = new RoundedBoxGeometry(1.0, 0.1, 0.8, 3, 0.03);
const OD_PRESS_BEAM = new RoundedBoxGeometry(1.62, 0.24, 0.44, 3, 0.05);
const OD_PRESS_PLATEN = new RoundedBoxGeometry(0.98, 0.16, 0.86, 3, 0.04);
const OD_PUMP = new RoundedBoxGeometry(0.42, 0.42, 0.5, 3, 0.05);
const OD_SLAB = new RoundedBoxGeometry(0.76, 0.2, 0.6, 3, 0.045);
const OD_PCB = new RoundedBoxGeometry(1.9, 0.07, 1.5, 3, 0.03);
const OD_SUBSTRATE = new RoundedBoxGeometry(1.06, 0.05, 1.06, 3, 0.02);
const OD_DIE_BIG = new RoundedBoxGeometry(0.34, 0.055, 0.34, 2, 0.015);
const OD_DIE_NPU = new RoundedBoxGeometry(0.46, 0.07, 0.3, 2, 0.015);
const OD_LID = new RoundedBoxGeometry(0.96, 0.075, 0.96, 3, 0.035);
const OD_CAP = new RoundedBoxGeometry(0.09, 0.07, 0.055, 2, 0.015);
const OD_CAM_ISLAND = new RoundedBoxGeometry(0.52, 0.055, 0.52, 3, 0.045);
const OD_HATCH = new RoundedBoxGeometry(0.58, 0.05, 0.36, 3, 0.025);
const OD_LEVER_BASE = new RoundedBoxGeometry(0.22, 0.07, 0.32, 2, 0.025);
const OD_LEVER = new RoundedBoxGeometry(0.07, 0.27, 0.08, 2, 0.025);
const OD_CAPSULE = new RoundedBoxGeometry(0.26, 0.1, 0.22, 2, 0.03);
const OD_RACK_BODY = new RoundedBoxGeometry(0.85, 1.66, 0.8, 3, 0.07);
const OD_BLADE = new RoundedBoxGeometry(0.62, 0.22, 0.06, 2, 0.03);
const OD_PEDESTAL = new RoundedBoxGeometry(0.56, 0.16, 0.56, 3, 0.04);
const OD_TURNTABLE = new RoundedBoxGeometry(0.5, 0.07, 0.1, 2, 0.025);
const OD_EB_CASE = new RoundedBoxGeometry(0.66, 0.4, 0.44, 3, 0.09);
const OD_EB_LID = new RoundedBoxGeometry(0.68, 0.09, 0.46, 3, 0.04);
const OD_EB_STEM = new RoundedBoxGeometry(0.07, 0.22, 0.07, 2, 0.03);
const OD_WATCH_BODY = new RoundedBoxGeometry(0.56, 0.66, 0.15, 4, 0.11);
const OD_WATCH_GLASS = new RoundedBoxGeometry(0.46, 0.56, 0.02, 3, 0.08);
const OD_DASH = new RoundedBoxGeometry(0.92, 0.28, 0.12, 3, 0.06);
const OD_DASH_TV = new RoundedBoxGeometry(0.7, 0.15, 0.025, 2, 0.025);

/* 各章机位：0 全景建立 / 1 中景环绕 / 2 微距俯视芯片 / 3 微距特写隐私端口 / 4 俯视全景端云 / 5 低机位英雄 */
const onDeviceCam = (v: number, p: number): Cam => {
  const k = ease(p);
  switch (v) {
    case 0: {
      const a = -0.42 + k * 0.14;
      const r = 11.4 - k * 1.0;
      return { pos: [Math.sin(a) * r, 3.4 - k * 0.25, Math.cos(a) * r], look: [-0.32, -0.08 + k * 0.06, 0], fov: 41 };
    }
    case 1: {
      const a = -0.3 + k * 0.14;
      const r = 11.4 - k * 0.9;
      return { pos: [Math.sin(a) * r, 3.2 - k * 0.15, Math.cos(a) * r], look: [-0.05 + k * 0.06, -0.04, 0.1], fov: 41 };
    }
    case 2: {
      const a = -0.45 + k * 0.32;
      const r = 6.0 - k * 0.4;
      return { pos: [Math.sin(a) * r, 2.35 - k * 0.12, Math.cos(a) * r], look: [0.02 + k * 0.05, -0.3, 0.0], fov: 36 };
    }
    case 3: {
      const a = 0.24 - k * 0.1;
      const r = 5.75 - k * 0.4;
      return { pos: [Math.sin(a) * r, 1.75 - k * 0.1, Math.cos(a) * r], look: [0.14 - k * 0.04, -0.16, 0.36 + k * 0.05], fov: 36 };
    }
    case 4: {
      const r = 1.06 - k * 0.1;
      return { pos: [-2.9 * r, 6.9 * r, 8.3 * r], look: [0.06, -0.27, 0.05], fov: 42 };
    }
    default: {
      const a = -0.32 + k * 0.16;
      const r = 9.4 + k * 0.8;
      return { pos: [Math.sin(a) * r, 2.65 - k * 0.12, Math.cos(a) * r], look: [0, -0.02, 0.1], fov: 42 };
    }
  }
};

/* 小部件：机加工台面 */
const OdDeck: React.FC<{ pbr: ReturnType<typeof usePbr>; accent: string }> = ({ pbr, accent }) => (
  <group>
    <mesh geometry={OD_DECK} position={[0, -0.02, 0]} receiveShadow castShadow>
      <meshPhysicalMaterial
        color="#0B1322"
        metalness={0.92}
        roughness={0.34}
        normalMap={pbr.brushedN}
        normalScale={new THREE.Vector2(0.4, 0.4)}
        clearcoat={0.3}
        envMapIntensity={1.62}
      />
    </mesh>
    {/* 台沿刻度与金边 */}
    <mesh position={[0, 0.062, 1.32]}>
      <boxGeometry args={[4.1, 0.012, 0.02]} />
      <meshBasicMaterial color={accent} transparent opacity={0.32} blending={THREE.AdditiveBlending} depthWrite={false} />
    </mesh>
    <InstBatch
      geometry={UNIT_BOX}
      items={Array.from({ length: 13 }, (_, i) => ({
        p: [-2.0 + i * 0.3, 0.064, 1.24],
        s: [0.035, 0.008, 0.06],
        c: accent,
      }))}
      additive
      opacity={0.35}
    />
    {[
      [-2.02, 0.07, 1.22],
      [2.02, 0.07, 1.22],
      [-2.02, 0.07, -1.22],
      [2.02, 0.07, -1.22],
    ].map(([x, y, z], i) => (
      <Bolt key={i} position={[x, y, z]} r={0.034} />
    ))}
  </group>
);

/* 小部件：竖立手机（屏幕内为实体本地模型卡） */
const OdPhone: React.FC<{
  pbr: ReturnType<typeof usePbr>;
  pos: [number, number, number];
  rotY: number;
  wake: number;
  sweep: number | null;
  accent: string;
  hot: string;
}> = ({ pbr, pos, rotY, wake, sweep, accent, hot }) => (
  <group position={pos} rotation={[0.05, rotY, 0]}>
    {/* 支架与夹臂 */}
    <mesh geometry={OD_CRADLE} position={[0, 0.1, 0.02]} castShadow receiveShadow>
      <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.3, 0.3)} clearcoat={0.35} envMapIntensity={1.75} />
    </mesh>
    {[-0.54, 0.54].map((x) => (
      <mesh key={x} geometry={OD_CLAMP} position={[x, 0.32, 0.02]} castShadow>
        <meshPhysicalMaterial color={DARK} metalness={0.9} roughness={0.28} clearcoat={0.45} envMapIntensity={1.68} />
      </mesh>
    ))}
    {/* 机身与屏幕 */}
    <mesh geometry={OD_PHONE_BODY} position={[0, 1.08, 0]} castShadow receiveShadow>
      <meshPhysicalMaterial
        color="#8794AA"
        metalness={0.98}
        roughness={0.2}
        roughnessMap={pbr.brushedR}
        normalMap={pbr.brushedN}
        normalScale={new THREE.Vector2(0.14, 0.14)}
        clearcoat={0.5}
        envMapIntensity={1.9}
      />
    </mesh>
    <mesh position={[0, 1.08, 0.06]}>
      <planeGeometry args={[0.92, 1.9]} />
      <meshPhysicalMaterial color="#030810" metalness={0.4} roughness={0.08} clearcoat={1} clearcoatRoughness={0.04} envMapIntensity={1.3} />
    </mesh>
    <mesh position={[0, 1.98, 0.062]}>
      <boxGeometry args={[0.3, 0.055, 0.01]} />
      <meshBasicMaterial color="#0A0F1A" />
    </mesh>
    {/* 屏幕边缘灯带：随唤醒由下向上点亮 */}
    <mesh position={[-0.47, 1.08 - 0.95 * (1 - wake), 0.064]}>
      <boxGeometry args={[0.014, 1.9 * clamp01(wake + 0.06), 0.008]} />
      <meshBasicMaterial color={accent} transparent opacity={0.14 + wake * 0.7} blending={THREE.AdditiveBlending} depthWrite={false} />
    </mesh>
    {/* 本地模型卡（屏幕被点亮后才发光） */}
    <group position={[0, 1.12, 0.085]}>
      <mesh geometry={OD_SCREEN_CARD} castShadow>
        <meshPhysicalMaterial color="#101C2C" metalness={0.86} roughness={0.22} clearcoat={0.6} envMapIntensity={1.7} emissive={accent} emissiveIntensity={0.06 + wake * 0.6} />
      </mesh>
      {[-0.14, 0, 0.14].map((x, i) => (
        <mesh key={i} position={[x, 0.02, 0.022]}>
          <boxGeometry args={[0.05, 0.3, 0.01]} />
          <meshBasicMaterial color={i === 0 ? hot : accent} transparent opacity={0.1 + wake * (0.7 - i * 0.08)} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
      ))}
      {[-0.33, 0.33].map((x) => (
        <mesh key={x} position={[x, 0, 0.012]}>
          <boxGeometry args={[0.1, 0.014, 0.01]} />
          <meshBasicMaterial color="#7F92B0" transparent opacity={0.16 + wake * 0.3} />
        </mesh>
      ))}
    </group>
    {/* 唤醒扫描条：自下而上扫过一次 */}
    {sweep !== null ? (
      <mesh position={[0, 1.08 - 0.85 + sweep * 1.7, 0.07]}>
        <planeGeometry args={[0.9, 0.05]} />
        <meshBasicMaterial color={hot} transparent opacity={Math.sin(sweep * Math.PI) * 0.85} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
    ) : null}
    {/* 离线光盾环 */}
    <mesh position={[0, 1.12, -0.04]}>
      <torusGeometry args={[1.16, 0.016, 8, 72]} />
      <meshBasicMaterial color={accent} transparent opacity={0.1 + wake * 0.5} blending={THREE.AdditiveBlending} depthWrite={false} />
    </mesh>
  </group>
);

/* 小部件：云端中继塔（被拔线后转红） */
const OdCloudTower: React.FC<{
  pbr: ReturnType<typeof usePbr>;
  pos: [number, number, number];
  down: number;
  accent: string;
  hot: string;
  cyan: string;
}> = ({ pbr, pos, down, accent, hot, cyan }) => {
  const c = useMemo(() => new THREE.Color(), []);
  const live = c.set(cyan).lerp(new THREE.Color("#FF6B7A"), down).getStyle();
  return (
    <group position={pos} rotation={[0, 0.5, 0]}>
      <mesh geometry={OD_TOWER_BASE} position={[0, 0.07, 0]} castShadow receiveShadow>
        <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.3, 0.3)} clearcoat={0.35} envMapIntensity={1.75} />
      </mesh>
      <mesh position={[0, 0.82, 0]} castShadow>
        <cylinderGeometry args={[0.07, 0.1, 1.44, 20]} />
        <meshPhysicalMaterial color={DARK} metalness={0.92} roughness={0.26} clearcoat={0.45} envMapIntensity={1.7} />
      </mesh>
      <mesh geometry={OD_TOWER_ARM} position={[0, 1.22, 0]} castShadow>
        <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.26} clearcoat={0.4} envMapIntensity={1.78} />
      </mesh>
      <mesh geometry={OD_TOWER_ARM} position={[0, 0.92, 0]} rotation={[0, 0, 0.5]} castShadow>
        <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.26} clearcoat={0.4} envMapIntensity={1.78} />
      </mesh>
      {[-0.24, 0.24].map((x) => (
        <mesh key={x} geometry={OD_PANEL} position={[x, 1.22, 0.03]} castShadow>
          <meshPhysicalMaterial color="#1A2638" metalness={0.86} roughness={0.28} clearcoat={0.45} envMapIntensity={1.66} />
        </mesh>
      ))}
      {/* 朝向手机的喇叭天线 */}
      <group position={[0.22, 1.64, 0.16]} rotation={[0, 0, -0.85]}>
        <mesh>
          <coneGeometry args={[0.23, 0.36, 22, 1, true]} />
          <meshPhysicalMaterial color="#A9B7CC" metalness={0.96} roughness={0.22} clearcoat={0.4} envMapIntensity={1.9} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, 0.2, 0]}>
          <cylinderGeometry args={[0.02, 0.02, 0.14, 10]} />
          <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.2} envMapIntensity={1.9} />
        </mesh>
        <mesh position={[0, 0.3, 0]}>
          <sphereGeometry args={[0.045, 14, 10]} />
          <meshStandardMaterial color={live} emissive={live} emissiveIntensity={0.6 + (1 - down) * 1.5} metalness={0.3} roughness={0.3} />
        </mesh>
      </group>
      {/* 塔顶信标：连线时青色，拔线后转红 */}
      <mesh position={[0, 1.58, 0]}>
        <sphereGeometry args={[0.055, 16, 12]} />
        <meshStandardMaterial color={live} emissive={live} emissiveIntensity={1.9 - down * 0.7} metalness={0.3} roughness={0.28} />
      </mesh>
      <mesh position={[0, 0.16, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.5, 0.012, 6, 48]} />
        <meshBasicMaterial color={live} transparent opacity={0.2 + (1 - down) * 0.4} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      <GlowOrb position={[0, 1.58, 0]} radius={0.02} color={accent} hot={hot} pulse={1 - down} />
    </group>
  );
};

/* 小部件：压缩压机（v1） */
const OdPress: React.FC<{
  pbr: ReturnType<typeof usePbr>;
  press: number;
  accent: string;
  hot: string;
  hoseGeo: THREE.TubeGeometry;
  ledOn: number;
}> = ({ pbr, press, accent, hot, hoseGeo, ledOn }) => {
  const platenY = lerp(1.82, 1.12, press);
  const ramH = 2.1 - (platenY + 0.08);
  return (
    <group>
      <mesh geometry={OD_PRESS_BASE} position={[-0.95, 0.14, 0]} castShadow receiveShadow>
        <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.3} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.32, 0.32)} clearcoat={0.32} envMapIntensity={1.72} />
      </mesh>
      <mesh geometry={OD_PRESS_ANVIL} position={[-0.95, 0.27, 0]} castShadow receiveShadow>
        <meshPhysicalMaterial color="#111B2C" metalness={0.92} roughness={0.34} normalMap={pbr.aluN} normalScale={new THREE.Vector2(0.26, 0.26)} clearcoat={0.36} envMapIntensity={1.6} />
      </mesh>
      {[-0.62, 0.62].map((dx) => (
        <mesh key={dx} position={[-0.95 + dx, 1.18, -0.3]} castShadow>
          <cylinderGeometry args={[0.07, 0.075, 1.98, 22]} />
          <meshPhysicalMaterial color="#9AA8BE" metalness={0.97} roughness={0.22} roughnessMap={pbr.brushedR} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.16, 0.16)} clearcoat={0.4} envMapIntensity={1.85} />
        </mesh>
      ))}
      <mesh geometry={OD_PRESS_BEAM} position={[-0.95, 2.22, -0.16]} castShadow>
        <meshPhysicalMaterial color={DARK} metalness={0.92} roughness={0.28} normalMap={pbr.aluN} normalScale={new THREE.Vector2(0.24, 0.24)} clearcoat={0.42} envMapIntensity={1.7} />
      </mesh>
      {/* 液压缸随压头伸缩 */}
      <mesh position={[-0.95, platenY + 0.08 + ramH / 2, -0.08]} scale={[1, ramH, 1]} castShadow>
        <cylinderGeometry args={[0.13, 0.13, 1, 22]} />
        <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} clearcoat={0.35} envMapIntensity={1.9} />
      </mesh>
      {/* 压头 */}
      <mesh geometry={OD_PRESS_PLATEN} position={[-0.95, platenY, 0]} castShadow>
        <meshPhysicalMaterial color="#131E30" metalness={0.93} roughness={0.26} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.28, 0.28)} clearcoat={0.45} envMapIntensity={1.75} />
      </mesh>
      <mesh position={[-0.95, platenY - 0.085, 0]}>
        <boxGeometry args={[0.84, 0.014, 0.68]} />
        <meshBasicMaterial color={accent} transparent opacity={0.2 + press * 0.55} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      {/* 液压泵与软管 */}
      <mesh geometry={OD_PUMP} position={[-2.02, 0.27, 0.42]} rotation={[0, 0.32, 0]} castShadow receiveShadow>
        <meshPhysicalMaterial color="#101A2A" metalness={0.9} roughness={0.3} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.28, 0.28)} clearcoat={0.4} envMapIntensity={1.68} />
      </mesh>
      <mesh position={[-2.02, 0.54, 0.42]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.075, 0.075, 0.04, 20]} />
        <meshPhysicalMaterial color={GOLD} metalness={0.95} roughness={0.24} envMapIntensity={1.86} />
      </mesh>
      <mesh geometry={hoseGeo}>
        <meshPhysicalMaterial color="#0A0F18" metalness={0.35} roughness={0.55} clearcoat={0.25} envMapIntensity={1.2} />
      </mesh>
      {/* 压机上梁的位宽指示灯：4 → 1 逐格熄灭 */}
      {[0, 1, 2, 3].map((i) => {
        const on = clamp01(ledOn * 4 - i);
        return (
          <mesh key={i} position={[-1.3 + i * 0.13, 2.22, 0.07]}>
            <boxGeometry args={[0.075, 0.03, 0.014]} />
            <meshBasicMaterial color={on > 0.4 ? hot : "#475670"} transparent opacity={0.35 + on * 0.55} blending={THREE.AdditiveBlending} depthWrite={false} />
          </mesh>
        );
      })}
      {/* 警示条 */}
      {[-0.55, -0.35, 0.55, 0.75].map((x, i) => (
        <mesh key={i} position={[x, 0.2, 0.63]} rotation={[0, 0, 0.5]}>
          <boxGeometry args={[0.14, 0.035, 0.012]} />
          <meshBasicMaterial color="#FFB86B" transparent opacity={0.55} />
        </mesh>
      ))}
    </group>
  );
};

export const OnDeviceScene: React.FC<SceneProps> = ({ frame, dur, v, accent, accentHot, accent2 }) => {
  const p = clamp01(frame / (dur - 1));
  const cam = onDeviceCam(v, p);
  const pbr = usePbr();

  /* 压机软管（模块外 useMemo 缓存曲线几何） */
  const hoseGeo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.98, 0.52, 0.42),
      new THREE.Vector3(-1.68, 0.82, 0.3),
      new THREE.Vector3(-1.42, 0.95, 0.02),
      new THREE.Vector3(-1.22, 1.02, -0.12),
    ]);
    return new THREE.TubeGeometry(curve, 26, 0.035, 8, false);
  }, []);

  /* v0：云塔到底座接线盒的供电/数据线缆 */
  const odCableGeo = useMemo(
    () =>
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(-1.52, 0.15, -0.34),
          new THREE.Vector3(-1.28, 0.1, 0.06),
          new THREE.Vector3(-0.98, 0.1, 0.3),
          new THREE.Vector3(-0.85, 0.16, 0.42),
        ]),
        24,
        0.031,
        8,
        false,
      ),
    [],
  );

  /* v3：链路波束从端口指向云节点，拔线后熄灭 */
  const cloudPos: [number, number, number] = [1.42, 0.7, -0.62];
  const uplinkCut = seg(p, 0.1, 0.26);

  /* v4：端云协同两条轨道与回传轨道 */
  const rails = useMemo(() => {
    const left = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.44, 0.42),
      new THREE.Vector3(-0.55, 0.56, 0.36),
      new THREE.Vector3(-1.06, 0.92, 0.2),
      new THREE.Vector3(-1.42, 1.18, 0.08),
    ]);
    const right = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.44, 0.42),
      new THREE.Vector3(0.55, 0.6, 0.32),
      new THREE.Vector3(1.06, 1.0, 0.08),
      new THREE.Vector3(1.42, 1.3, -0.04),
    ]);
    return {
      left,
      right,
      leftGeo: new THREE.TubeGeometry(left, 30, 0.026, 8, false),
      rightGeo: new THREE.TubeGeometry(right, 30, 0.026, 8, false),
      back: new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.5, 0.4),
        new THREE.Vector3(0.45, 0.74, 0.62),
        new THREE.Vector3(0.9, 1.02, 0.45),
        new THREE.Vector3(1.42, 1.3, -0.04),
      ]),
    };
  }, []);

  return (
    <ThreeStage {...SIZE} dpr={1.5} bg={BG} fog={[11, 32]} env={0.34} shadows filmic exposure={1.07} cam={cam}>
      <StudioLights keyIntensity={1.85} rimColor={accent} rimIntensity={26} fillColor={accent2} />
      <CinemaEnv intensity={0.52} />
      <StageFloor y={-0.46} size={30} color="#05070F" />

      {/* ============================ v0 全景建立 ============================ */}
      {v === 0 ? (
        <group>
          <OdDeck pbr={pbr} accent={accent} />
          <OdPhone
            pbr={pbr}
            pos={[0.72, 0.06, 0.08]}
            rotY={-0.3}
            wake={seg(p, 0.46, 0.7)}
            sweep={eventT(p, 0.34, 0.2)}
            accent={accent}
            hot={accentHot}
          />
          <OdCloudTower pbr={pbr} pos={[-1.62, 0.06, -0.52]} down={seg(p, 0.08, 0.24)} accent={accent} hot={accentHot} cyan={accent2} />
          {/* 云塔到接线盒的线缆 */}
          <mesh geometry={odCableGeo}>
            <meshPhysicalMaterial color="#0A0F18" metalness={0.35} roughness={0.55} clearcoat={0.25} envMapIntensity={1.2} />
          </mesh>
          {/* 接线盒与可拔出的上行插头 */}
          {(() => {
            const cut = eventT(p, 0.06, 0.22);
            const plugPos: [number, number, number] = cut === null ? [-0.72, 0.24, 0.56] : arc3([-0.72, 0.24, 0.56], [-0.42, 0.11, 0.86], cut, 0.28);
            return (
              <group>
                <mesh geometry={OD_JBOX} position={[-0.72, 0.14, 0.42]} castShadow receiveShadow>
                  <meshPhysicalMaterial color={DARK} metalness={0.9} roughness={0.3} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.26, 0.26)} clearcoat={0.4} envMapIntensity={1.68} />
                </mesh>
                <mesh position={[-0.72, 0.2, 0.57]}>
                  <boxGeometry args={[0.18, 0.1, 0.04]} />
                  <meshBasicMaterial color={accent2} transparent opacity={0.18 + (1 - seg(p, 0.06, 0.2)) * 0.62} blending={THREE.AdditiveBlending} depthWrite={false} />
                </mesh>
                <mesh geometry={OD_PLUG} position={plugPos} rotation={[cut === null ? 0 : -0.5, 0.2, 0]} castShadow>
                  <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.26} clearcoat={0.45} envMapIntensity={1.8} emissive={cut === null ? accent2 : "#FF6B7A"} emissiveIntensity={0.22} />
                </mesh>
                {[0.13, 0.18, 0.23].map((x) => (
                  <mesh key={x} position={[x, 0.085, 0.86]} rotation={[0, 0.5, 0]}>
                    <boxGeometry args={[0.05, 0.03, 0.02]} />
                    <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.2} envMapIntensity={1.9} />
                  </mesh>
                ))}
              </group>
            );
          })()}
          <mesh position={[-0.72, 0.14, 0.42]}>
            <torusGeometry args={[0.2, 0.01, 6, 36]} />
            <meshBasicMaterial color={accent2} transparent opacity={0.35} blending={THREE.AdditiveBlending} depthWrite={false} />
          </mesh>
          <PulseRing position={[0.72, 0.1, 0.08]} radius={1.25} t={seg(p, 0.56, 0.86)} color={accent} />
          <Beam from={[-1.35, 0.95, -0.34]} to={[0.72, 1.12, 0.08]} rTop={0.012} rBottom={0.06} color={accent2} opacity={0.05 + (1 - seg(p, 0.08, 0.24)) * 0.18} segments={14} />
          <Stream frame={frame} from={[0.5, 2.75, 0.4]} to={[0.72, 1.86, 0.14]} count={14} color={accentHot} speed={0.024} spread={0.1} size={0.03} arc={0.14} opacity={0.6 * (1 - seg(p, 0.62, 0.78))} />
          {seg(p, 0.58, 0.84) > 0.01
            ? [0, 1, 2].map((i) => {
                const t = eventT(p, 0.56 + i * 0.06, 0.22);
                if (t === null) return null;
                const from: [number, number, number] = [0.72 - 0.35 + i * 0.35, 1.7, 0.14];
                const to: [number, number, number] = [0.72, 1.24, 0.15];
                return (
                  <mesh key={i} geometry={OD_CHIP_SM} position={arc3(from, to, t, 0.22)} scale={0.9}>
                    <meshStandardMaterial color={accentHot} emissive={accent} emissiveIntensity={1.5} metalness={0.5} roughness={0.28} />
                  </mesh>
                );
              })
            : null}
        </group>
      ) : null}

      {/* ============================ v1 模型压缩 ============================ */}
      {v === 1 ? (
        <group>
          <OdDeck pbr={pbr} accent={accent} />
          {(() => {
            const press = seg(p, 0.12, 0.42);
            const thin = 1 - press * 0.72;
            const lifted = seg(p, 0.5, 0.62);
            const platenY = lerp(1.82, 1.12, press);
            const leds = 1 - seg(p, 0.14, 0.42) * 0.75;
            const stackTop = stackY(3, thin);
            const flight = seg(p, 0.6, 0.84);
            const card =
              flight > 0.01 && flight < 0.999
                ? arc3(
                    [-0.95, stackTop, 0],
                    [0.42, 0.24, 0.2],
                    flight,
                    0.32,
                  )
                : null;
            return (
              <group>
                <OdPress pbr={pbr} press={press} accent={accent} hot={accentHot} hoseGeo={hoseGeo} ledOn={leds} />
                {/* 权重厚板叠层：被压薄后逐层变暗，仅顶层化为可在手机上运行的量化卡 */}
                {[0, 1, 2, 3].map((k) => {
                  const isFlying = k === 3 && flight > 0.01 && flight < 0.999;
                  const gone = k === 3 && flight >= 0.999;
                  if (gone) return null;
                  const y = stackY(k, thin);
                  const scaleY = thin;
                  const showY = isFlying ? card![1] : y;
                  const showX = isFlying ? card![0] : -0.95;
                  const showZ = isFlying ? card![2] : 0;
                  return (
                    <group key={k} position={[showX, showY, showZ]} scale={[1, scaleY, 1]} rotation={[0, isFlying ? flight * 0.9 : 0, 0]}>
                      <mesh geometry={OD_SLAB} castShadow receiveShadow>
                        <meshPhysicalMaterial
                          color={k === 3 ? "#16243A" : "#101A2B"}
                          metalness={0.88}
                          roughness={0.26}
                          normalMap={pbr.brushedN}
                          normalScale={new THREE.Vector2(0.24, 0.24)}
                          clearcoat={0.5}
                          envMapIntensity={1.72}
                          emissive={OD_COLORS[k % 3]}
                          emissiveIntensity={isFlying ? 0.36 : k === 3 ? 0.1 + press * 0.28 : 0.06 + press * 0.08}
                        />
                      </mesh>
                      {/* 权重层的金色触点排 */}
                      <mesh position={[0, 0.01, 0.215]}>
                        <boxGeometry args={[0.6, 0.05, 0.012]} />
                        <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} envMapIntensity={1.9} />
                      </mesh>
                      {[-0.2, 0, 0.2].map((bx) => (
                        <mesh key={bx} position={[bx, 0.01, 0.224]}>
                          <boxGeometry args={[0.09, 0.036, 0.008]} />
                          <meshBasicMaterial color={OD_COLORS[k % 3]} transparent opacity={0.24 + (k === 3 ? 0.5 : press * 0.2)} blending={THREE.AdditiveBlending} depthWrite={false} />
                        </mesh>
                      ))}
                    </group>
                  );
                })}
                <PulseRing position={[-0.95, 0.62, 0.3]} radius={0.58} rotation={[Math.PI / 2, 0, 0]} t={eventT(p, 0.42, 0.18) ?? 0} color={accentHot} />
                <Beam from={[-0.95, platenY - 0.1, 0]} to={[-0.95, 0.36, 0]} rTop={0.32} rBottom={0.42} color={accent} opacity={0.05 + press * 0.1} segments={18} />
                {/* 右侧：平放的手机机壳与卡槽 */}
                <group position={[0.98, 0.07, 0.02]} rotation={[0, 0.2, 0]}>
                  <mesh geometry={OD_PHONE_FLAT} position={[0, 0.055, 0]} castShadow receiveShadow>
                    <meshPhysicalMaterial color="#8794AA" metalness={0.98} roughness={0.2} roughnessMap={pbr.brushedR} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.14, 0.14)} clearcoat={0.5} envMapIntensity={1.9} />
                  </mesh>
                  <mesh position={[0, 0.104, 0]}>
                    <planeGeometry args={[0.86, 1.72]} />
                    <meshPhysicalMaterial color="#030810" metalness={0.4} roughness={0.08} clearcoat={1} clearcoatRoughness={0.04} envMapIntensity={1.3} />
                  </mesh>
                  {/* 卡槽（左侧短边） */}
                  <mesh position={[-0.47, 0.055, 0.16]}>
                    <boxGeometry args={[0.08, 0.05, 0.62]} />
                    <meshBasicMaterial color="#02040A" />
                  </mesh>
                  {/* 屏幕内的本地模型卡：卡入后点亮 */}
                  {(() => {
                    const sw = seg(p, 0.84, 0.98);
                    return (
                      <group position={[0, 0.116, 0]}>
                        <mesh geometry={OD_SCREEN_CARD} scale={[0.66, 1, 0.66]} position={[0, 0.01, -0.08]}>
                          <meshPhysicalMaterial color="#101C2C" metalness={0.86} roughness={0.22} clearcoat={0.6} envMapIntensity={1.7} emissive={accent} emissiveIntensity={0.05 + sw * 0.85} />
                        </mesh>
                        {[-0.12, 0, 0.12].map((bx, i) => (
                          <mesh key={i} position={[bx, 0.035, -0.08]}>
                            <boxGeometry args={[0.04, 0.008, 0.28]} />
                            <meshBasicMaterial color={i === 1 ? accentHot : accent} transparent opacity={0.08 + sw * 0.75} blending={THREE.AdditiveBlending} depthWrite={false} />
                          </mesh>
                        ))}
                      </group>
                    );
                  })()}
                  <PulseRing position={[0, 0.13, 0]} radius={0.62} rotation={[0, 0, 0]} t={eventT(p, 0.86, 0.16) ?? 0} color={accent} />
                </group>
                {lifted > 0 && lifted < 1 ? (
                  <Beam from={[-0.95, 0.9, 0]} to={[0.42, 0.24, 0.2]} rTop={0.05} rBottom={0.09} color={accentHot} opacity={0.16 * Math.sin(lifted * Math.PI)} segments={14} />
                ) : null}
              </group>
            );
          })()}
        </group>
      ) : null}

      {/* ============================ v2 芯片 NPU 微距 ============================ */}
      {v === 2 ? (
        <group>
          {(() => {
            const lidUp = seg(p, 0.04, 0.3);
            const energy = seg(p, 0.26, 0.64);
            const lidPos = arc3([0, 0.255, 0], [-0.58, 0.34, -0.6], lidUp, 0.2);
            const lidRot: [number, number, number] = [lidUp * 0.16, lidUp * 0.44, lidUp * 0.2];
            return (
              <group>
                {/* PCB 与走线 */}
                <mesh geometry={OD_PCB} position={[0, 0.095, 0]} castShadow receiveShadow>
                  <meshPhysicalMaterial color="#10282C" metalness={0.42} roughness={0.3} normalMap={pbr.plasticN} normalScale={new THREE.Vector2(0.18, 0.18)} clearcoat={0.6} clearcoatRoughness={0.26} envMapIntensity={1.62} emissive="#0C2A22" emissiveIntensity={0.14} />
                </mesh>
                {[
                  [-0.66, 0.15, 0.16, 0.44, 0.014],
                  [-0.66, 0.15, -0.1, 0.44, 0.014],
                  [0.66, 0.15, 0.16, 0.44, 0.014],
                  [0.66, 0.15, -0.1, 0.44, 0.014],
                  [0.14, 0.15, 0.56, 0.014, 0.44],
                  [-0.12, 0.15, 0.56, 0.014, 0.44],
                  [0.14, 0.15, -0.56, 0.014, 0.44],
                  [-0.12, 0.15, -0.56, 0.014, 0.44],
                ].map(([x, y, z, w, d], i) => (
                  <mesh key={i} position={[x, y, z]}>
                    <boxGeometry args={[w, 0.01, d]} />
                    <meshPhysicalMaterial color={i < 4 ? accent : GOLD} metalness={0.9} roughness={0.28} clearcoat={0.4} envMapIntensity={1.6} emissive={i < 4 ? accent : GOLD} emissiveIntensity={0.06 + energy * 0.1} />
                  </mesh>
                ))}
                {/* 贴片电容 */}
                <InstBatch
                  geometry={OD_CAP}
                  items={[
                    { p: [-0.8, 0.155, 0.35], c: "#8B7A5E" },
                    { p: [-0.8, 0.155, 0.47], c: "#8B7A5E" },
                    { p: [0.8, 0.155, 0.35], c: "#8B7A5E" },
                    { p: [0.8, 0.155, 0.47], c: "#8B7A5E" },
                    { p: [0.36, 0.155, 0.62], c: "#6B7890" },
                    { p: [0.48, 0.155, 0.62], c: "#6B7890" },
                    { p: [-0.42, 0.155, -0.62], c: "#6B7890" },
                  ]}
                  metalness={0.7}
                  roughness={0.35}
                />
                {/* 封装基板与裸片 */}
                <mesh geometry={OD_SUBSTRATE} position={[0, 0.16, 0]} castShadow receiveShadow>
                  <meshPhysicalMaterial color="#0B1522" metalness={0.7} roughness={0.3} normalMap={pbr.aluN} normalScale={new THREE.Vector2(0.22, 0.22)} clearcoat={0.5} envMapIntensity={1.6} />
                </mesh>
                <mesh geometry={OD_DIE_BIG} position={[-0.3, 0.205, -0.26]} castShadow>
                  <meshPhysicalMaterial color="#18202E" metalness={0.86} roughness={0.2} clearcoat={0.7} envMapIntensity={1.75} emissive={accent2} emissiveIntensity={0.06 + (1 - energy) * 0.16} />
                </mesh>
                <mesh geometry={OD_DIE_BIG} position={[0.3, 0.205, -0.26]} castShadow>
                  <meshPhysicalMaterial color="#18202E" metalness={0.86} roughness={0.2} clearcoat={0.7} envMapIntensity={1.75} emissive={accent2} emissiveIntensity={0.06 + (1 - energy) * 0.12} />
                </mesh>
                <mesh position={[0, 0.205, -0.26]} castShadow>
                  <boxGeometry args={[0.22, 0.05, 0.26]} />
                  <meshPhysicalMaterial color="#141C2A" metalness={0.86} roughness={0.22} clearcoat={0.6} envMapIntensity={1.7} />
                </mesh>
                {/* NPU 裸片：专属神经处理单元 */}
                <mesh geometry={OD_DIE_NPU} position={[0, 0.212, 0.24]} castShadow>
                  <meshPhysicalMaterial
                    color="#1C3528"
                    metalness={0.8}
                    roughness={0.22}
                    clearcoat={0.75}
                    clearcoatRoughness={0.08}
                    envMapIntensity={1.8}
                    emissive={accent}
                    emissiveIntensity={0.1 + energy * 0.5}
                  />
                </mesh>
                {[-0.15, -0.09, -0.03, 0.03, 0.09, 0.15].map((x) => (
                  <mesh key={x} position={[x, 0.252, 0.24]}>
                    <boxGeometry args={[0.03, 0.016, 0.24]} />
                    <meshPhysicalMaterial color="#2A4634" metalness={0.85} roughness={0.24} clearcoat={0.5} envMapIntensity={1.6} emissive={accent} emissiveIntensity={0.12 + energy * 0.52} />
                  </mesh>
                ))}
                {/* 金色键合线（NPU 裸片 → 基板焊盘） */}
                {[-0.15, -0.05, 0.05, 0.15].map((x, i) => (
                  <mesh key={i} position={[x, 0.24, 0.4]} rotation={[0.9, 0, 0]}>
                    <cylinderGeometry args={[0.007, 0.007, 0.14, 6]} />
                    <meshPhysicalMaterial color={GOLD} metalness={0.97} roughness={0.2} envMapIntensity={1.95} />
                  </mesh>
                ))}
                <mesh position={[0, 0.212, 0.24]}>
                  <torusGeometry args={[0.06, 0.008, 6, 30]} />
                  <meshBasicMaterial color={accentHot} transparent opacity={0.25 + energy * 0.55} blending={THREE.AdditiveBlending} depthWrite={false} />
                </mesh>
                {/* 顶盖：被掀开并移向后方 */}
                <group position={lidPos} rotation={lidRot} scale={0.84}>
                  <mesh geometry={OD_LID} castShadow>
                    <meshPhysicalMaterial color="#C6D2E4" metalness={0.98} roughness={0.2} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.1, 0.1)} clearcoat={0.55} envMapIntensity={2.0} emissive="#8FA6C6" emissiveIntensity={0.08} />
                  </mesh>
                  <mesh position={[0, -0.04, 0]}>
                    <boxGeometry args={[0.74, 0.03, 0.74]} />
                    <meshStandardMaterial color="#0B121E" metalness={0.8} roughness={0.32} />
                  </mesh>
                  <mesh position={[0, 0.04, 0.0]} rotation={[Math.PI / 2, 0, 0]}>
                    <torusGeometry args={[0.3, 0.012, 6, 48]} />
                    <meshBasicMaterial color={accent} transparent opacity={0.35} blending={THREE.AdditiveBlending} depthWrite={false} />
                  </mesh>
                </group>
                {/* 电路走线中奔流的矩阵运算小块：由两侧流入 NPU */}
                {[
                  { from: [-0.92, 0.19, 0.16] as [number, number, number], to: [-0.26, 0.24, 0.24] as [number, number, number], s: 0.0 },
                  { from: [0.92, 0.19, 0.16] as [number, number, number], to: [0.26, 0.24, 0.24] as [number, number, number], s: 0.06 },
                  { from: [0.14, 0.19, 0.92] as [number, number, number], to: [0.08, 0.24, 0.4] as [number, number, number], s: 0.12 },
                  { from: [-0.12, 0.19, 0.92] as [number, number, number], to: [-0.08, 0.24, 0.4] as [number, number, number], s: 0.18 },
                  { from: [0.14, 0.19, -0.92] as [number, number, number], to: [0.1, 0.24, -0.4] as [number, number, number], s: 0.24 },
                ].map((tile, i) => {
                  const t = eventT(p, 0.28 + tile.s, 0.16);
                  if (t === null) return null;
                  return (
                    <mesh key={i} geometry={OD_CHIP_SM} position={arc3(tile.from, tile.to, t, 0.06)} scale={[1, 0.55, 1]}>
                      <meshStandardMaterial color="#DFFFA8" emissive={accent} emissiveIntensity={0.95} metalness={0.5} roughness={0.26} />
                    </mesh>
                  );
                })}
                <PulseRing position={[0, 0.24, 0.24]} radius={0.42} rotation={[0, 0, 0]} t={eventT(p, 0.64, 0.2) ?? 0} color={accentHot} />
                <GlowOrb position={[0, 0.25, 0.24]} radius={0.038} color={accent} hot={accentHot} pulse={energy * 0.6} />
                <Dust frame={frame} count={36} radius={1.6} yTop={1.2} yBottom={0.1} color={accentHot} size={0.012} opacity={0.28} />
              </group>
            );
          })()}
        </group>
      ) : null}

      {/* ============================ v3 隐私端口微距 ============================ */}
      {v === 3 ? (
        <group>
          {(() => {
            const toggle = seg(p, 0.06, 0.2);
            const cut = eventT(p, 0.1, 0.18);
            const plugPos: [number, number, number] = cut === null ? [0.04, 0.2, 0.66] : arc3([0.04, 0.2, 0.66], [0.78, 0.12, 0.94], cut, 0.34);
            const capsuleT = seg(p, 0.22, 0.42);
            const sinkT = seg(p, 0.42, 0.5);
            const hatch = seg(p, 0.46, 0.7);
            const lock = seg(p, 0.68, 0.86);
            const capPos: [number, number, number] = arc3([-0.02, 0.2, -0.12], [0.06, 0.155, 0.44], capsuleT, 0.16);
            return (
              <group>
                <OdDeck pbr={pbr} accent={accent} />
                <group position={[0.12, 0.07, 0.02]} rotation={[0, -0.32, 0]}>
                  {/* 手机机身平放 */}
                  <mesh geometry={OD_PHONE_FLAT} position={[0, 0.055, 0]} castShadow receiveShadow>
                    <meshPhysicalMaterial color="#8794AA" metalness={0.98} roughness={0.2} roughnessMap={pbr.brushedR} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.14, 0.14)} clearcoat={0.5} envMapIntensity={1.9} />
                  </mesh>
                  <mesh position={[0, 0.104, 0]}>
                    <planeGeometry args={[0.86, 1.72]} />
                    <meshPhysicalMaterial color="#030810" metalness={0.4} roughness={0.08} clearcoat={1} clearcoatRoughness={0.04} envMapIntensity={1.3} />
                  </mesh>
                  {/* 屏幕内的本地处理卡：锁定后点亮 */}
                  <mesh geometry={OD_SCREEN_CARD} scale={[0.58, 1, 0.58]} position={[0, 0.115, -0.34]}>
                    <meshPhysicalMaterial color="#101C2C" metalness={0.86} roughness={0.22} clearcoat={0.6} envMapIntensity={1.7} emissive={accent} emissiveIntensity={0.05 + lock * 0.8} />
                  </mesh>
                  {/* 相机岛与镜头（数据源头） */}
                  <mesh geometry={OD_CAM_ISLAND} position={[-0.16, 0.13, -0.66]} castShadow>
                    <meshPhysicalMaterial color="#101A28" metalness={0.92} roughness={0.24} clearcoat={0.55} envMapIntensity={1.75} />
                  </mesh>
                  {[-0.27, -0.05].map((x) => (
                    <group key={x} position={[x, 0.17, -0.66]}>
                      <mesh castShadow>
                        <cylinderGeometry args={[0.13, 0.14, 0.07, 28]} />
                        <meshPhysicalMaterial color="#1B2638" metalness={0.94} roughness={0.2} clearcoat={0.6} envMapIntensity={1.85} />
                      </mesh>
                      <mesh position={[0, 0.04, 0]}>
                        <sphereGeometry args={[0.085, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
                        <meshPhysicalMaterial color="#0A1524" metalness={0.6} roughness={0.05} clearcoat={1} envMapIntensity={1.4} />
                      </mesh>
                      <mesh position={[0, 0.045, 0]}>
                        <torusGeometry args={[0.1, 0.01, 6, 30]} />
                        <meshBasicMaterial color={accent2} transparent opacity={0.25 + (1 - lock) * 0.4} blending={THREE.AdditiveBlending} depthWrite={false} />
                      </mesh>
                    </group>
                  ))}
                  <mesh position={[-0.16, 0.17, -0.5]}>
                    <sphereGeometry args={[0.04, 12, 10]} />
                    <meshStandardMaterial color={accentHot} emissive={accentHot} emissiveIntensity={1.2} metalness={0.2} roughness={0.2} />
                  </mesh>
                  {/* 数据端口凹槽 */}
                  <mesh position={[0.06, 0.104, 0.52]}>
                    <boxGeometry args={[0.48, 0.02, 0.24]} />
                    <meshBasicMaterial color="#02040A" />
                  </mesh>
                  {/* 端口内壁灯 */}
                  <mesh position={[0.06, 0.101, 0.52]} rotation={[-Math.PI / 2, 0, 0]}>
                    <planeGeometry args={[0.4, 0.02]} />
                    <meshBasicMaterial color={accent} transparent opacity={0.2 + lock * 0.6} blending={THREE.AdditiveBlending} depthWrite={false} />
                  </mesh>
                  {/* 防泄漏滑盖：机械滑合 */}
                  <group position={[lerp(0.68, 0.06, hatch), 0.135, 0.52]}>
                    <mesh geometry={OD_HATCH} castShadow>
                      <meshPhysicalMaterial color="#AEBBD0" metalness={0.97} roughness={0.22} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.16, 0.16)} clearcoat={0.5} envMapIntensity={1.9} emissive={accent} emissiveIntensity={lock * 0.12} />
                    </mesh>
                    <mesh position={[0, 0.03, 0]}>
                      <boxGeometry args={[0.42, 0.012, 0.05]} />
                      <meshBasicMaterial color={lock > 0.4 ? accent : "#7F92B0"} transparent opacity={0.35 + lock * 0.5} blending={THREE.AdditiveBlending} depthWrite={false} />
                    </mesh>
                    <mesh position={[0.2, 0.035, 0]} castShadow>
                      <cylinderGeometry args={[0.045, 0.045, 0.05, 16]} />
                      <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} envMapIntensity={1.9} />
                    </mesh>
                  </group>
                  {/* 离线拨钮 */}
                  <group position={[-0.56, 0.115, -0.08]}>
                    <mesh geometry={OD_LEVER_BASE} castShadow>
                      <meshPhysicalMaterial color={DARK} metalness={0.9} roughness={0.28} clearcoat={0.45} envMapIntensity={1.7} />
                    </mesh>
                    <group position={[0, 0.03, 0]} rotation={[lerp(-0.55, 0.55, toggle), 0, 0]}>
                      <mesh geometry={OD_LEVER} position={[0, 0.11, 0]} castShadow>
                        <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} clearcoat={0.4} envMapIntensity={1.9} />
                      </mesh>
                      <mesh position={[0, 0.25, 0]}>
                        <sphereGeometry args={[0.045, 14, 10]} />
                        <meshStandardMaterial color={toggle > 0.5 ? accent : accent2} emissive={toggle > 0.5 ? accent : accent2} emissiveIntensity={1.7} metalness={0.3} roughness={0.25} />
                      </mesh>
                    </group>
                    <mesh position={[0, 0.045, 0.13]}>
                      <boxGeometry args={[0.12, 0.012, 0.03]} />
                      <meshBasicMaterial color={toggle > 0.5 ? accent : accent2} transparent opacity={0.7} />
                    </mesh>
                  </group>
                  {/* 本地数据胶囊：从相机岛滑向端口并沉入 */}
                  {sinkT < 0.999 ? (
                    <mesh geometry={OD_CAPSULE} position={[capPos[0], capPos[1] - sinkT * 0.09, capPos[2]]} scale={1 - sinkT * 0.55} rotation={[0, 0.3, 0]} castShadow>
                      <meshStandardMaterial color={accentHot} emissive={accent} emissiveIntensity={0.5 + capsuleT * 1.2} metalness={0.5} roughness={0.24} />
                    </mesh>
                  ) : null}
                  <PulseRing position={[0.06, 0.16, 0.52]} radius={0.46} rotation={[0, 0, 0]} t={eventT(p, 0.7, 0.18) ?? 0} color={accent} />
                </group>
                {/* 被弹出的上传插头：脱离端口后落在台面 */}
                <mesh geometry={OD_PLUG} position={plugPos} rotation={[cut === null ? 0 : -0.7, 0.25, cut === null ? 0 : 0.4]} castShadow>
                  <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.26} clearcoat={0.45} envMapIntensity={1.8} emissive={cut === null ? accent2 : "#FF6B7A"} emissiveIntensity={0.26} />
                </mesh>
                {[0.15, 0.21, 0.27].map((z) => (
                  <mesh key={z} position={[0.04, 0.235, z]} visible={cut === null}>
                    <boxGeometry args={[0.07, 0.03, 0.02]} />
                    <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.2} envMapIntensity={1.9} />
                  </mesh>
                ))}
                {/* 云节点：链路被切断后指示灯转红 */}
                <group position={cloudPos} rotation={[0, -0.4, 0]}>
                  <mesh geometry={OD_JBOX} position={[0, 0.1, 0]} castShadow>
                    <meshPhysicalMaterial color={DARK} metalness={0.9} roughness={0.3} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.26, 0.26)} clearcoat={0.4} envMapIntensity={1.68} />
                  </mesh>
                  <mesh position={[0, 0.32, 0]} castShadow>
                    <cylinderGeometry args={[0.035, 0.05, 0.34, 14]} />
                    <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.26} clearcoat={0.4} envMapIntensity={1.78} />
                  </mesh>
                  <mesh position={[0, 0.5, 0]}>
                    <sphereGeometry args={[0.05, 14, 10]} />
                    <meshStandardMaterial color={uplinkCut > 0.5 ? "#FF6B7A" : accent2} emissive={uplinkCut > 0.5 ? "#FF6B7A" : accent2} emissiveIntensity={1.8 - uplinkCut * 0.6} metalness={0.3} roughness={0.26} />
                  </mesh>
                  <mesh position={[0, 0.2, 0.06]}>
                    <boxGeometry args={[0.2, 0.02, 0.02]} />
                    <meshBasicMaterial color={accent2} transparent opacity={(1 - uplinkCut) * 0.7} blending={THREE.AdditiveBlending} depthWrite={false} />
                  </mesh>
                </group>
                <Beam from={[0.06, 0.22, 0.58]} to={[cloudPos[0], 0.5, cloudPos[2]]} rTop={0.02} rBottom={0.11} color={accent2} opacity={(1 - uplinkCut) * 0.2} segments={14} />
                <Stream frame={frame} from={[0.06, 0.22, 0.58]} to={[cloudPos[0], 0.5, cloudPos[2]]} count={12} color={accent2} speed={0.03} spread={0.06} size={0.024} arc={0.1} opacity={(1 - uplinkCut) * 0.6} />
                <Dust frame={frame} count={34} radius={1.7} yTop={1.3} yBottom={0.1} color={accentHot} size={0.012} opacity={0.26} />
              </group>
            );
          })()}
        </group>
      ) : null}

      {/* ============================ v4 端云协同俯视 ============================ */}
      {v === 4 ? (
        <group>
          {(() => {
            const swLeft = seg(p, 0.05, 0.16);
            const swRight = seg(p, 0.4, 0.52);
            const arm = lerp(-Math.PI / 2, Math.PI / 2, swLeft) - Math.PI * swRight;
            const tSmall = eventT(p, 0.16, 0.22);
            const tBig = eventT(p, 0.52, 0.24);
            const tBack = eventT(p, 0.78, 0.16);
            const phoneWake = seg(p, 0.32, 0.42);
            const cloudWake = seg(p, 0.68, 0.8);
            const done = seg(p, 0.88, 0.98);
            return (
              <group>
                <OdDeck pbr={pbr} accent={accent} />
                {/* 左侧：手机端 */}
                <group position={[-1.5, 0.06, 0.05]}>
                  <mesh geometry={OD_PEDESTAL} position={[0, 0.08, 0]} castShadow receiveShadow>
                    <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.3, 0.3)} clearcoat={0.35} envMapIntensity={1.75} />
                  </mesh>
                  <group position={[0, 0.18, 0]} rotation={[-0.1, 0.5, 0]}>
                    <mesh geometry={OD_PHONE_BODY} scale={[0.6, 0.6, 0.9]} position={[0, 0.62, 0]} castShadow>
                      <meshPhysicalMaterial color="#8794AA" metalness={0.98} roughness={0.2} roughnessMap={pbr.brushedR} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.14, 0.14)} clearcoat={0.5} envMapIntensity={1.9} />
                    </mesh>
                    <mesh position={[0, 0.62, 0.05]}>
                      <planeGeometry args={[0.55, 1.14]} />
                      <meshPhysicalMaterial color="#030810" metalness={0.4} roughness={0.08} clearcoat={1} envMapIntensity={1.3} />
                    </mesh>
                    <mesh geometry={OD_SCREEN_CARD} scale={[0.7, 1, 0.7]} position={[0, 0.66, 0.072]}>
                      <meshPhysicalMaterial color="#101C2C" metalness={0.86} roughness={0.22} clearcoat={0.6} envMapIntensity={1.7} emissive={accent} emissiveIntensity={0.04 + phoneWake * 0.42} />
                    </mesh>
                    <mesh position={[0, 0.66, 0.08]}>
                      <torusGeometry args={[0.2, 0.012, 6, 40]} />
                      <meshBasicMaterial color={accentHot} transparent opacity={0.15 + phoneWake * 0.5} blending={THREE.AdditiveBlending} depthWrite={false} />
                    </mesh>
                  </group>
                  <PulseRing position={[0, 0.2, 0]} radius={0.5} t={eventT(p, 0.34, 0.16) ?? 0} color={accent} />
                </group>
                {/* 右侧：云端机架 */}
                <group position={[1.5, 0.06, -0.05]} rotation={[0, 0.46, 0]}>
                  <mesh geometry={OD_RACK_BODY} position={[0, 0.86, 0]} castShadow receiveShadow>
                    <meshPhysicalMaterial color="#17253C" metalness={0.9} roughness={0.3} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.26, 0.26)} clearcoat={0.42} envMapIntensity={1.8} emissive={accent2} emissiveIntensity={0.05 + cloudWake * 0.1} />
                  </mesh>
                  {[0.42, 0.74, 1.06, 1.36].map((y, i) => {
                    const on = clamp01(cloudWake * 4 - i);
                    return (
                      <group key={y} position={[-0.44, y, 0]}>
                        <mesh geometry={OD_BLADE} rotation={[0, Math.PI / 2, 0]} castShadow>
                          <meshPhysicalMaterial color="#22354F" metalness={0.88} roughness={0.26} clearcoat={0.5} envMapIntensity={1.72} emissive={i % 2 === 0 ? accent2 : accent} emissiveIntensity={0.14 + on * 0.62} />
                        </mesh>
                        <mesh position={[-0.035, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
                          <planeGeometry args={[0.5, 0.04]} />
                          <meshBasicMaterial color={i % 2 === 0 ? accent2 : accent} transparent opacity={0.3 + on * 0.68} blending={THREE.AdditiveBlending} depthWrite={false} />
                        </mesh>
                      </group>
                    );
                  })}
                  {[-0.26, -0.09, 0.08, 0.25].map((z) => (
                    <mesh key={z} position={[0, 1.72, z]} castShadow>
                      <boxGeometry args={[0.66, 0.1, 0.04]} />
                      <meshPhysicalMaterial color="#2A3E5C" metalness={0.9} roughness={0.26} clearcoat={0.45} envMapIntensity={1.74} />
                    </mesh>
                  ))}
                  {/* 朝向镜头的正面：散热格栅与状态灯带 */}
                  {[0.5, 1.14].map((y) => (
                    <group key={y} position={[0, y, 0.405]}>
                      <mesh>
                        <boxGeometry args={[0.62, 0.24, 0.03]} />
                        <meshPhysicalMaterial color="#0A1220" metalness={0.86} roughness={0.32} clearcoat={0.4} envMapIntensity={1.5} />
                      </mesh>
                      {[-0.18, -0.06, 0.06, 0.18].map((x) => (
                        <mesh key={x} position={[x, 0, 0.02]}>
                          <boxGeometry args={[0.04, 0.18, 0.012]} />
                          <meshPhysicalMaterial color="#31486A" metalness={0.9} roughness={0.26} clearcoat={0.45} envMapIntensity={1.72} />
                        </mesh>
                      ))}
                    </group>
                  ))}
                  <mesh position={[0.34, 0.92, 0.41]}>
                    <boxGeometry args={[0.035, 1.1, 0.02]} />
                    <meshBasicMaterial color={accent2} transparent opacity={0.22 + cloudWake * 0.68} blending={THREE.AdditiveBlending} depthWrite={false} />
                  </mesh>
                  <mesh position={[0.18, 1.92, 0]} castShadow>
                    <cylinderGeometry args={[0.03, 0.04, 0.34, 12]} />
                    <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.24} envMapIntensity={1.8} />
                  </mesh>
                  <mesh position={[0.18, 2.11, 0]}>
                    <sphereGeometry args={[0.055, 14, 10]} />
                    <meshStandardMaterial color={accent2} emissive={accent2} emissiveIntensity={0.5 + cloudWake * 1.6} metalness={0.3} roughness={0.26} />
                  </mesh>
                  <mesh position={[0, 0.08, 0]} rotation={[Math.PI / 2, 0, 0]}>
                    <torusGeometry args={[0.62, 0.012, 6, 48]} />
                    <meshBasicMaterial color={accent2} transparent opacity={0.14 + cloudWake * 0.45} blending={THREE.AdditiveBlending} depthWrite={false} />
                  </mesh>
                </group>
                {/* 中央调度转盘与指向臂 */}
                <group position={[0, 0.06, 0.42]}>
                  <mesh position={[0, 0.06, 0]} castShadow receiveShadow>
                    <cylinderGeometry args={[0.36, 0.42, 0.12, 36]} />
                    <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.3, 0.3)} clearcoat={0.35} envMapIntensity={1.75} />
                  </mesh>
                  <mesh position={[0, 0.14, 0]} rotation={[Math.PI / 2, 0, 0]}>
                    <torusGeometry args={[0.3, 0.013, 8, 44]} />
                    <meshBasicMaterial color={accent} transparent opacity={0.3 + done * 0.5} blending={THREE.AdditiveBlending} depthWrite={false} />
                  </mesh>
                  <group position={[0, 0.2, 0]} rotation={[0, arm, 0]}>
                    <mesh geometry={OD_TURNTABLE} position={[0.22, 0, 0]} castShadow>
                      <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} clearcoat={0.4} envMapIntensity={1.9} emissive={accent} emissiveIntensity={0.12 + done * 0.24} />
                    </mesh>
                    <mesh position={[0.47, 0, 0]}>
                      <sphereGeometry args={[0.06, 14, 10]} />
                      <meshStandardMaterial color={accentHot} emissive={accent} emissiveIntensity={1.6} metalness={0.3} roughness={0.24} />
                    </mesh>
                    <mesh position={[-0.06, 0.03, 0]}>
                      <cylinderGeometry args={[0.11, 0.13, 0.08, 20]} />
                      <meshPhysicalMaterial color={DARK} metalness={0.9} roughness={0.26} clearcoat={0.5} envMapIntensity={1.7} />
                    </mesh>
                  </group>
                  <GlowOrb position={[0, 0.27, 0]} radius={0.05} color={accent} hot={accentHot} pulse={done} />
                  <PulseRing position={[0, 0.16, 0]} radius={0.62} t={eventT(p, 0.88, 0.14) ?? 0} color={accentHot} />
                </group>
                {/* 轨道与支撑柱 */}
                <mesh geometry={rails.leftGeo}>
                  <meshPhysicalMaterial color="#9AA8BE" metalness={0.96} roughness={0.22} clearcoat={0.4} envMapIntensity={1.86} />
                </mesh>
                <mesh geometry={rails.rightGeo}>
                  <meshPhysicalMaterial color="#9AA8BE" metalness={0.96} roughness={0.22} clearcoat={0.4} envMapIntensity={1.86} />
                </mesh>
                {[
                  [-0.72, 0.36, 0.3],
                  [-1.12, 0.6, 0.18],
                  [0.72, 0.4, 0.26],
                  [1.12, 0.68, 0.1],
                ].map(([x, y, z], i) => (
                  <mesh key={i} position={[x, y, z]} castShadow>
                    <cylinderGeometry args={[0.03, 0.045, y, 10]} />
                    <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.26} clearcoat={0.4} envMapIntensity={1.78} />
                  </mesh>
                ))}
                {/* 简单任务：小胶囊走左侧本地轨道 */}
                {tSmall !== null ? (
                  <mesh geometry={OD_CHIP_SM} position={curvePos(rails.left, tSmall)} rotation={[0, tSmall * 2.4, 0]} scale={1.15} castShadow>
                    <meshStandardMaterial color={accentHot} emissive={accent} emissiveIntensity={1.5} metalness={0.5} roughness={0.26} />
                  </mesh>
                ) : null}
                {/* 复杂任务：大胶囊走右侧云端轨道 */}
                {tBig !== null ? (
                  <mesh geometry={OD_CAPSULE} position={curvePos(rails.right, tBig)} rotation={[0, tBig * 2.0, 0.2 * Math.sin(tBig * Math.PI)]} castShadow>
                    <meshStandardMaterial color={accentHot} emissive={accent2} emissiveIntensity={1.4} metalness={0.5} roughness={0.26} />
                  </mesh>
                ) : null}
                {/* 结果胶囊回传 */}
                {tBack !== null ? (
                  <mesh geometry={OD_CHIP_SM} position={curvePos(rails.back, 1 - tBack)} rotation={[0, tBack * 3, 0]} scale={1.3} castShadow>
                    <meshStandardMaterial color={accentHot} emissive={accent2} emissiveIntensity={1.7} metalness={0.5} roughness={0.26} />
                  </mesh>
                ) : null}
                <Dust frame={frame} count={44} radius={2.8} yTop={3.0} yBottom={-0.1} color={accentHot} size={0.014} opacity={0.28} />
              </group>
            );
          })()}
        </group>
      ) : null}

      {/* ============================ v5 人人在手边 ============================ */}
      {v === 5 ? (
        <group>
          {(() => {
            const lid = seg(p, 0.08, 0.26);
            const buds = seg(p, 0.16, 0.32);
            const watchWake = seg(p, 0.3, 0.5);
            const crown = seg(p, 0.3, 0.56);
            const dashWake = seg(p, 0.54, 0.74);
            const link = seg(p, 0.78, 0.92);
            const ring = eventT(p, 0.82, 0.14);
            return (
              <group>
                {/* 圆形展示台 */}
                <mesh position={[0, 0.0, 0.15]} receiveShadow castShadow>
                  <cylinderGeometry args={[2.05, 2.12, 0.12, 72]} />
                  <meshPhysicalMaterial color="#0A1220" metalness={0.92} roughness={0.34} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.42, 0.42)} clearcoat={0.3} envMapIntensity={1.62} />
                </mesh>
                <mesh position={[0, 0.062, 0.15]} rotation={[Math.PI / 2, 0, 0]}>
                  <torusGeometry args={[1.92, 0.01, 6, 96]} />
                  <meshBasicMaterial color={accent} transparent opacity={0.2 + link * 0.45} blending={THREE.AdditiveBlending} depthWrite={false} />
                </mesh>
                <InstBatch
                  geometry={UNIT_BOX}
                  items={Array.from({ length: 24 }, (_, i) => {
                    const a = (i / 24) * Math.PI * 2;
                    return { p: [Math.sin(a) * 1.8, 0.064, 0.15 + Math.cos(a) * 1.8], r: [0, a, 0], s: [0.07, 0.008, 0.016], c: accent };
                  })}
                  additive
                  opacity={0.3 + link * 0.25}
                />
                {Array.from({ length: 8 }, (_, i) => {
                  const a = (i / 8) * Math.PI * 2 + 0.3;
                  return <Bolt key={i} position={[Math.sin(a) * 1.72, 0.07, 0.15 + Math.cos(a) * 1.72]} r={0.034} />;
                })}

                {/* 左：无线耳机与充电盒 */}
                <group position={[-1.28, 0.06, 0.2]}>
                  <mesh position={[0, 0.19, 0]} castShadow receiveShadow>
                    <cylinderGeometry args={[0.4, 0.44, 0.34, 36]} />
                    <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.3, 0.3)} clearcoat={0.35} envMapIntensity={1.75} />
                  </mesh>
                  <mesh position={[0, 0.37, 0]} rotation={[Math.PI / 2, 0, 0]}>
                    <torusGeometry args={[0.36, 0.012, 6, 44]} />
                    <meshBasicMaterial color={accent} transparent opacity={0.16 + buds * 0.55} blending={THREE.AdditiveBlending} depthWrite={false} />
                  </mesh>
                  <group position={[0, 0.52, 0]} rotation={[-0.25, -0.35, 0]}>
                    <mesh geometry={OD_EB_CASE} position={[0, 0.2, 0]} castShadow>
                      <meshPhysicalMaterial color="#AEBACD" metalness={0.6} roughness={0.22} clearcoat={0.9} clearcoatRoughness={0.06} envMapIntensity={1.72} emissive={accent} emissiveIntensity={0.02 + buds * 0.06} />
                    </mesh>
                    <mesh position={[0, 0.2, 0.225]}>
                      <circleGeometry args={[0.03, 18]} />
                      <meshBasicMaterial color={buds > 0.4 ? accent : "#54627A"} />
                    </mesh>
                    {/* 两只耳机 */}
                    {[-0.16, 0.16].map((x) => (
                      <group key={x} position={[x, 0.47 + buds * 0.05, 0]}>
                        <mesh castShadow>
                          <sphereGeometry args={[0.115, 22, 16]} />
                          <meshPhysicalMaterial color="#93A1B8" metalness={0.5} roughness={0.2} clearcoat={0.9} clearcoatRoughness={0.05} envMapIntensity={1.74} />
                        </mesh>
                        <mesh geometry={OD_EB_STEM} position={[0, -0.14, 0.01]} castShadow>
                          <meshPhysicalMaterial color="#8795AE" metalness={0.5} roughness={0.22} clearcoat={0.85} envMapIntensity={1.68} />
                        </mesh>
                        {/* 扬声器网罩与状态灯 */}
                        <mesh position={[0, -0.02, 0.117]}>
                          <circleGeometry args={[0.058, 20]} />
                          <meshBasicMaterial color="#0D1624" />
                        </mesh>
                        <mesh position={[0, -0.02, 0.12]}>
                          <circleGeometry args={[0.024, 14]} />
                          <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.3 + buds * 1.8} metalness={0.3} roughness={0.24} />
                        </mesh>
                      </group>
                    ))}
                    {/* 盒盖：绕后侧铰链开启 */}
                    <group position={[0, 0.41, -0.22]} rotation={[lid * 1.25, 0, 0]}>
                      <mesh geometry={OD_EB_LID} position={[0, 0.04, 0.22]} castShadow>
                        <meshPhysicalMaterial color="#AEBACD" metalness={0.6} roughness={0.22} clearcoat={0.9} clearcoatRoughness={0.06} envMapIntensity={1.72} />
                      </mesh>
                    </group>
                  </group>
                  <PulseRing position={[0, 0.4, 0]} radius={0.46} t={eventT(p, 0.24, 0.14) ?? 0} color={accent} />
                </group>

                {/* 中：智能手表 */}
                <group position={[0, 0.06, 0.42]}>
                  <mesh position={[0, 0.24, 0]} castShadow receiveShadow>
                    <cylinderGeometry args={[0.44, 0.48, 0.44, 40]} />
                    <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.3, 0.3)} clearcoat={0.35} envMapIntensity={1.75} />
                  </mesh>
                  <mesh position={[0, 0.47, 0]} rotation={[Math.PI / 2, 0, 0]}>
                    <torusGeometry args={[0.4, 0.013, 6, 48]} />
                    <meshBasicMaterial color={accent} transparent opacity={0.18 + watchWake * 0.6} blending={THREE.AdditiveBlending} depthWrite={false} />
                  </mesh>
                  <group position={[0, 1.02, 0]} rotation={[-0.08, -0.05, 0]}>
                    {/* 表带（环形弧） */}
                    <mesh position={[0, -0.38, -0.03]} rotation={[0, 0, 0]}>
                      <torusGeometry args={[0.3, 0.05, 10, 40, Math.PI * 1.28]} />
                      <meshPhysicalMaterial color="#19263C" metalness={0.35} roughness={0.5} normalMap={pbr.plasticN} normalScale={new THREE.Vector2(0.2, 0.2)} clearcoat={0.3} envMapIntensity={1.35} />
                    </mesh>
                    <mesh geometry={OD_WATCH_BODY} castShadow>
                      <meshPhysicalMaterial color="#8794AA" metalness={0.98} roughness={0.2} roughnessMap={pbr.brushedR} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.12, 0.12)} clearcoat={0.55} envMapIntensity={1.92} />
                    </mesh>
                    <mesh geometry={OD_WATCH_GLASS} position={[0, 0, 0.07]}>
                      <meshPhysicalMaterial color="#030810" metalness={0.4} roughness={0.07} clearcoat={1} clearcoatRoughness={0.04} envMapIntensity={1.3} />
                    </mesh>
                    {/* 表盘 UI：唤醒圆环 + 脉冲条 */}
                    <group position={[0, 0, 0.083]}>
                      <mesh>
                        <torusGeometry args={[0.14, 0.016, 8, 40]} />
                        <meshBasicMaterial color={accent} transparent opacity={0.12 + watchWake * 0.8} blending={THREE.AdditiveBlending} depthWrite={false} />
                      </mesh>
                      {[-0.09, -0.03, 0.03, 0.09].map((x, i) => (
                        <mesh key={i} position={[x, -0.02 + (i % 2) * 0.015, 0]}>
                          <boxGeometry args={[0.035, 0.08 + i * 0.03, 0.008]} />
                          <meshBasicMaterial color={i % 2 === 0 ? accentHot : accent} transparent opacity={0.1 + watchWake * 0.75} blending={THREE.AdditiveBlending} depthWrite={false} />
                        </mesh>
                      ))}
                      <mesh position={[0, 0.19, 0]}>
                        <boxGeometry args={[0.26, 0.03, 0.008]} />
                        <meshBasicMaterial color={accentHot} transparent opacity={0.1 + watchWake * 0.6} />
                      </mesh>
                    </group>
                    {/* 表冠：随唤醒旋转一次 */}
                    <mesh position={[0.32, 0.12, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
                      <cylinderGeometry args={[0.05, 0.05, 0.07, 18]} />
                      <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} clearcoat={0.4} envMapIntensity={1.9} />
                    </mesh>
                    <mesh position={[0.345, 0.03, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
                      <cylinderGeometry args={[0.028, 0.028, 0.04, 14]} />
                      <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.26} clearcoat={0.4} envMapIntensity={1.78} />
                    </mesh>
                    {/* 表冠旋转标记 */}
                    <mesh position={[0.33, 0.12, 0.05 + Math.sin(crown * Math.PI) * 0.02]}>
                      <sphereGeometry args={[0.018, 10, 8]} />
                      <meshStandardMaterial color={accentHot} emissive={accent} emissiveIntensity={0.4 + crown * 1.2} metalness={0.3} roughness={0.26} />
                    </mesh>
                  </group>
                  <PulseRing position={[0, 0.48, 0]} radius={0.48} t={eventT(p, 0.46, 0.14) ?? 0} color={accentHot} />
                </group>

                {/* 右：车载座舱 */}
                <group position={[1.3, 0.06, 0.18]}>
                  <mesh position={[0, 0.19, 0]} castShadow receiveShadow>
                    <cylinderGeometry args={[0.4, 0.44, 0.34, 36]} />
                    <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.3, 0.3)} clearcoat={0.35} envMapIntensity={1.75} />
                  </mesh>
                  <mesh position={[0, 0.37, 0]} rotation={[Math.PI / 2, 0, 0]}>
                    <torusGeometry args={[0.36, 0.012, 6, 44]} />
                    <meshBasicMaterial color={accent} transparent opacity={0.16 + dashWake * 0.55} blending={THREE.AdditiveBlending} depthWrite={false} />
                  </mesh>
                  <group position={[0, 0.6, 0]} rotation={[0, -0.42, 0]}>
                    {/* 仪表板与宽屏 */}
                    <mesh geometry={OD_DASH} position={[0, 0.38, -0.12]} rotation={[0.42, 0, 0]} castShadow>
                      <meshPhysicalMaterial color="#1A2942" metalness={0.88} roughness={0.3} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.24, 0.24)} clearcoat={0.45} envMapIntensity={1.76} emissive={accent} emissiveIntensity={0.04 + dashWake * 0.1} />
                    </mesh>
                    <mesh geometry={OD_DASH_TV} position={[0, 0.43, -0.02]} rotation={[0.42, 0, 0]}>
                      <meshPhysicalMaterial color="#050B14" metalness={0.4} roughness={0.1} clearcoat={1} envMapIntensity={1.2} emissive={accent} emissiveIntensity={0.12 + dashWake * 0.72} />
                    </mesh>
                    <mesh position={[0, 0.44, 0.012]} rotation={[0.42, 0, 0]}>
                      <planeGeometry args={[0.58, 0.04]} />
                      <meshBasicMaterial color={accentHot} transparent opacity={0.16 + dashWake * 0.8} blending={THREE.AdditiveBlending} depthWrite={false} />
                    </mesh>
                    {/* 方向盘：轮缘 + 轮辐 + 转向柱 */}
                    <group position={[0, 0.34, 0.28]} rotation={[0.42, 0, 0]}>
                      <mesh castShadow>
                        <torusGeometry args={[0.26, 0.045, 10, 44]} />
                        <meshPhysicalMaterial color="#1C2B42" metalness={0.42} roughness={0.42} normalMap={pbr.plasticN} normalScale={new THREE.Vector2(0.22, 0.22)} clearcoat={0.42} envMapIntensity={1.5} emissive={accent} emissiveIntensity={0.08 + dashWake * 0.22} />
                      </mesh>
                      <mesh position={[0, 0, -0.02]}>
                        <torusGeometry args={[0.265, 0.014, 6, 44]} />
                        <meshBasicMaterial color={accent} transparent opacity={0.16 + dashWake * 0.74} blending={THREE.AdditiveBlending} depthWrite={false} />
                      </mesh>
                      {[0, Math.PI / 2, Math.PI].map((a) => (
                        <mesh key={a} position={[Math.sin(a) * 0.13, -Math.cos(a) * 0.13, 0]} rotation={[0, 0, a]}>
                          <boxGeometry args={[0.05, 0.24, 0.035]} />
                          <meshPhysicalMaterial color="#22344E" metalness={0.85} roughness={0.3} clearcoat={0.4} envMapIntensity={1.66} />
                        </mesh>
                      ))}
                      <mesh position={[0, 0, 0]}>
                        <cylinderGeometry args={[0.075, 0.085, 0.08, 20]} />
                        <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} clearcoat={0.4} envMapIntensity={1.9} />
                      </mesh>
                    </group>
                    {/* 顶部传感器 */}
                    <mesh position={[0, 0.56, -0.22]} rotation={[0.42, 0, 0]} castShadow>
                      <cylinderGeometry args={[0.07, 0.09, 0.14, 18]} />
                      <meshPhysicalMaterial color="#101A28" metalness={0.9} roughness={0.26} clearcoat={0.5} envMapIntensity={1.7} />
                    </mesh>
                    <mesh position={[0, 0.61, -0.19]}>
                      <sphereGeometry args={[0.028, 12, 8]} />
                      <meshStandardMaterial color={accent2} emissive={accent2} emissiveIntensity={0.3 + dashWake * 1.6} metalness={0.3} roughness={0.24} />
                    </mesh>
                  </group>
                  <PulseRing position={[0, 0.4, 0]} radius={0.46} t={eventT(p, 0.72, 0.14) ?? 0} color={accent} />
                </group>

                {/* 三设备之间的本地互联光束：同时亮起 */}
                <Beam from={[0, 1.1, 0.42]} to={[-1.28, 0.78, 0.2]} rTop={0.012} rBottom={0.05} color={accent} opacity={link * 0.26} segments={14} />
                <Beam from={[0, 1.1, 0.42]} to={[1.3, 0.95, 0.18]} rTop={0.012} rBottom={0.05} color={accent} opacity={link * 0.26} segments={14} />
                <PulseRing position={[0, 0.1, 0.15]} radius={1.95} t={ring ?? 0} color={accentHot} />
                <Dust frame={frame} count={50} radius={2.9} yTop={3.1} yBottom={-0.1} color={accentHot} size={0.016} opacity={0.32} />
              </group>
            );
          })()}
        </group>
      ) : null}
    </ThreeStage>
  );
};

/* 权重叠层第 k 层的中心高度：随压缩系数 thin 收紧 */
function stackY(k: number, thin: number): number {
  const h = 0.2 * thin;
  return 0.32 + h * (k + 0.5);
}

/* ================================================================== */
/* EP.16 · MoE：环形专家阵列 + 中央路由转塔，Top-K 稀疏激活              */
/* ================================================================== */

const MOE_ACCENT = "#8B9CFF";
const MOE_HOT = "#E3E8FF";
const MOE_AMBER = "#FFB86B";
const MOE_COLORS = [MOE_ACCENT, MOE_AMBER, MOE_HOT];

const MOE_DECK_R = 1.98;
const MOE_POD_R = 1.62;
const MOE_POD_ANG = [-140, -100, -60, -20, 20, 60, 100, 140].map((d) => (d * Math.PI) / 180);
const MOE_POD_POS: [number, number, number][] = MOE_POD_ANG.map((a) => [Math.sin(a) * MOE_POD_R, 0, Math.cos(a) * MOE_POD_R]);

/* 路由臂角度：使 +x 方向的指针对准第 i 个专家 */
const armTo = (i: number) => MOE_POD_ANG[i] - Math.PI / 2;

/* 专家模块三种造型（标准 / 宽扁 / 瘦高），同场景有区分度 */
const MOE_BODY = [
  new RoundedBoxGeometry(0.56, 0.52, 0.5, 3, 0.08),
  new RoundedBoxGeometry(0.62, 0.4, 0.46, 3, 0.07),
  new RoundedBoxGeometry(0.48, 0.62, 0.46, 3, 0.08),
];
const MOE_FIN = new RoundedBoxGeometry(0.055, 0.045, 0.3, 2, 0.015);
const MOE_CONN = new RoundedBoxGeometry(0.06, 0.16, 0.22, 2, 0.02);
const MOE_TOKEN = new RoundedBoxGeometry(0.15, 0.15, 0.15, 2, 0.035);
const MOE_MEM = new RoundedBoxGeometry(0.34, 0.16, 0.26, 2, 0.035);
const MOE_TOWER = new RoundedBoxGeometry(0.36, 1.5, 0.32, 3, 0.05);
const MOE_EXP_BASE = new RoundedBoxGeometry(0.86, 0.1, 0.6, 3, 0.03);
const MOE_EXP_FRAME = new RoundedBoxGeometry(0.74, 0.72, 0.07, 3, 0.03);
const MOE_EXP_RAIL = new RoundedBoxGeometry(0.07, 0.72, 0.5, 2, 0.025);
const MOE_EXP_HATCH = new RoundedBoxGeometry(0.78, 0.055, 0.54, 3, 0.025);
const MOE_PLATE = new RoundedBoxGeometry(0.6, 0.06, 0.4, 2, 0.02);
const MOE_TRAY = new RoundedBoxGeometry(0.24, 0.1, 0.28, 2, 0.03);
const MOE_CRATE = new RoundedBoxGeometry(1.6, 0.52, 1.0, 4, 0.07);
const MOE_LID = new RoundedBoxGeometry(1.62, 0.1, 1.02, 3, 0.045);
const MOE_RIB = new RoundedBoxGeometry(0.08, 0.44, 1.04, 2, 0.025);
const MOE_CART = new RoundedBoxGeometry(0.42, 0.1, 0.28, 2, 0.03);
const MOE_ST_BASE = new RoundedBoxGeometry(0.54, 0.06, 0.4, 2, 0.025);
const MOE_ST_SCREEN = new RoundedBoxGeometry(0.52, 0.34, 0.035, 3, 0.03);
const MOE_ST_PED = new RoundedBoxGeometry(0.5, 0.2, 0.38, 3, 0.04);

/* 机位：0 全景建立 / 1 中景环绕 / 2 俯视剖面 / 3 专家内部微距 / 4 开源特写 / 5 低机位英雄 */
const moeCam = (v: number, p: number): Cam => {
  const k = ease(p);
  switch (v) {
    case 0: {
      const a = -0.42 + k * 0.14;
      const r = 12.5 - k * 1.1;
      return { pos: [Math.sin(a) * r, 3.4 - k * 0.2, Math.cos(a) * r], look: [0.3, -0.45 + k * 0.06, 0], fov: 41 };
    }
    case 1: {
      const a = -0.36 + k * 0.2;
      const r = 10.0 - k * 0.8;
      return { pos: [Math.sin(a) * r, 2.8 - k * 0.15, Math.cos(a) * r], look: [0.55, -0.02 + k * 0.04, 1.1], fov: 40 };
    }
    case 2: {
      const a = 0.16 + k * 0.14;
      const r = 3.5;
      return { pos: [Math.sin(a) * r, 16.6 - k * 0.6, Math.cos(a) * r], look: [0.0, 0.0, 1.5], fov: 42 };
    }
    case 3: {
      const a = -0.34 + k * 0.38;
      const r = 5.65 - k * 0.4;
      return { pos: [Math.sin(a) * r, 1.66 - k * 0.1, Math.cos(a) * r], look: [0.0, 0.13, 0.06], fov: 35 };
    }
    case 4: {
      const a = -0.22 + k * 0.14;
      const r = 11.1 - k * 0.9;
      return { pos: [Math.sin(a) * r, 3.9 - k * 0.2, Math.cos(a) * r], look: [0.25, -0.22 + k * 0.05, 0.35], fov: 38 };
    }
    default: {
      const a = -0.36 - k * 0.08;
      const r = 12.6 + k * 0.7;
      return { pos: [Math.sin(a) * r, 2.95 - k * 0.1, Math.cos(a) * r], look: [0.28, -0.33, 0], fov: 41 };
    }
  }
};

/* 机加工圆形底盘 */
const MoeDeck: React.FC<{ pbr: ReturnType<typeof usePbr>; accent: string }> = ({ pbr, accent }) => (
  <group>
    <mesh position={[0, 0.02, 0]} castShadow receiveShadow>
      <cylinderGeometry args={[MOE_DECK_R, MOE_DECK_R + 0.06, 0.1, 72]} />
      <meshPhysicalMaterial color="#0A1120" metalness={0.92} roughness={0.34} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.42, 0.42)} clearcoat={0.3} envMapIntensity={1.6} />
    </mesh>
    <mesh position={[0, 0.072, 0]} receiveShadow>
      <cylinderGeometry args={[MOE_DECK_R - 0.1, MOE_DECK_R - 0.08, 0.018, 72]} />
      <meshPhysicalMaterial color="#101A2C" metalness={0.9} roughness={0.38} normalMap={pbr.aluN} normalScale={new THREE.Vector2(0.28, 0.28)} clearcoat={0.35} envMapIntensity={1.55} />
    </mesh>
    {[0.78, 1.3, 1.74].map((r, i) => (
      <mesh key={r} position={[0, 0.086, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[r, 0.006, 6, 96]} />
        <meshBasicMaterial color={i === 1 ? accent : "#5E7396"} transparent opacity={i === 1 ? 0.22 : 0.2} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
    ))}
    <InstBatch
      geometry={UNIT_BOX}
      items={Array.from({ length: 24 }, (_, i) => {
        const a = (i / 24) * Math.PI * 2;
        return { p: [Math.sin(a) * 1.88, 0.088, Math.cos(a) * 1.88], r: [0, a, 0], s: [0.08, 0.008, 0.016], c: accent };
      })}
      additive
      opacity={0.3}
    />
    {Array.from({ length: 8 }, (_, i) => {
      const a = (i / 8) * Math.PI * 2 + 0.22;
      return <Bolt key={i} position={[Math.cos(a) * 1.84, 0.09, Math.sin(a) * 1.84]} r={0.034} />;
    })}
  </group>
);

/* 单个专家模块：底座 + 机身 + 进气栅 + 顶部散热鳍 + 侧向金触点 + 状态灯 + 顶部负载条 */
const MoePod: React.FC<{
  index: number;
  glow: number;
  glowColor?: string;
  load?: number;
  stackRise?: number;
  pbr: ReturnType<typeof usePbr>;
}> = ({ index, glow, glowColor, load = 0, stackRise = 0, pbr }) => {
  const a = MOE_POD_ANG[index];
  const pos = MOE_POD_POS[index];
  const col = glowColor ?? MOE_COLORS[index % 3];
  const bodyGeo = MOE_BODY[index % 3];
  const tall = index % 3 === 2;
  const bodyY = tall ? 0.4 : 0.42;
  const topY = tall ? 0.72 : 0.68;
  return (
    <group position={pos} rotation={[0, a + Math.PI, 0]}>
      <mesh position={[0, 0.05, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.27, 0.32, 0.1, 28]} />
        <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.28, 0.28)} clearcoat={0.35} envMapIntensity={1.75} />
      </mesh>
      <mesh geometry={bodyGeo} position={[0, bodyY, 0]} castShadow receiveShadow>
        <meshPhysicalMaterial
          color="#0D1728"
          metalness={0.94}
          roughness={0.3}
          roughnessMap={pbr.brushedR}
          normalMap={pbr.brushedN}
          normalScale={new THREE.Vector2(0.22, 0.22)}
          clearcoat={0.45}
          envMapIntensity={1.75}
          emissive={col}
          emissiveIntensity={0.05 + glow * 0.36}
        />
      </mesh>
      {/* 朝向路由器的进气栅 */}
      <mesh position={[0, bodyY, 0.235]} rotation={[0, 0, 0]}>
        <boxGeometry args={[0.34, 0.16, 0.02]} />
        <meshBasicMaterial color="#03060C" />
      </mesh>
      <mesh position={[0, bodyY + 0.01, 0.25]}>
        <planeGeometry args={[0.28, 0.06]} />
        <meshBasicMaterial color={col} transparent opacity={0.08 + glow * 0.85} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      {/* 顶部散热鳍 */}
      {[-0.15, 0, 0.15].map((x) => (
        <mesh key={x} geometry={MOE_FIN} position={[x, topY - 0.02, -0.04]} castShadow>
          <meshPhysicalMaterial color="#22314A" metalness={0.9} roughness={0.26} clearcoat={0.45} envMapIntensity={1.7} emissive={col} emissiveIntensity={0.08 + glow * 0.9} />
        </mesh>
      ))}
      {/* 侧向金触点 */}
      <mesh geometry={MOE_CONN} position={[index % 2 === 0 ? 0.3 : -0.3, bodyY, 0]} castShadow>
        <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} clearcoat={0.4} envMapIntensity={1.9} />
      </mesh>
      {/* 状态灯与顶部负载条 */}
      <mesh position={[0.19, topY - 0.02, 0.16]}>
        <sphereGeometry args={[0.035, 12, 10]} />
        <meshStandardMaterial color={col} emissive={col} emissiveIntensity={0.3 + glow * 2.0} metalness={0.3} roughness={0.28} />
      </mesh>
      <mesh position={[-0.1, topY - 0.02, 0.17]}>
        <boxGeometry args={[0.26, 0.016, 0.02]} />
        <meshBasicMaterial color={col} transparent opacity={0.14 + load * 0.8} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      <mesh position={[-0.1, topY - 0.02, 0.17]} scale={[clamp01(load), 1, 1]}>
        <boxGeometry args={[0.26, 0.024, 0.026]} />
        <meshBasicMaterial color={col} transparent opacity={0.75} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      {/* 顶面负载条：俯视机位也能看清各专家负载 */}
      <mesh position={[0.0, topY + 0.035, 0.02]}>
        <boxGeometry args={[0.32, 0.014, 0.07]} />
        <meshBasicMaterial color={col} transparent opacity={0.16 + load * 0.8} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      <mesh position={[-0.16 + 0.16 * clamp01(load), topY + 0.04, 0.02]} scale={[clamp01(load), 1, 1]}>
        <boxGeometry args={[0.32, 0.02, 0.08]} />
        <meshBasicMaterial color={col} transparent opacity={0.8} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      {/* 远程显存堆叠（v5 升起） */}
      {stackRise > 0.01 ? (
        <group position={[0, topY + 0.02, -0.2]} scale={[1, stackRise, 1]}>
          {[0.1, 0.27, 0.44].map((y, k) => (
            <group key={k} position={[0, y, 0]}>
              <mesh geometry={MOE_MEM} castShadow>
                <meshPhysicalMaterial color="#1B2B48" metalness={0.9} roughness={0.26} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.2, 0.2)} clearcoat={0.5} envMapIntensity={1.74} emissive={MOE_AMBER} emissiveIntensity={0.05 + stackRise * 0.12} />
              </mesh>
              <mesh position={[0, 0.085, 0.02]}>
                <boxGeometry args={[0.26, 0.012, 0.03]} />
                <meshBasicMaterial color={MOE_AMBER} transparent opacity={0.22 + stackRise * 0.34} blending={THREE.AdditiveBlending} depthWrite={false} />
              </mesh>
            </group>
          ))}
        </group>
      ) : null}
    </group>
  );
};

/* 中央路由转塔 */
const MoeRouter: React.FC<{
  pbr: ReturnType<typeof usePbr>;
  arm: number;
  energy: number;
  accent: string;
  hot: string;
}> = ({ pbr, arm, energy, accent, hot }) => (
  <group position={[0, 0.06, 0]}>
    <mesh position={[0, 0.07, 0]} castShadow receiveShadow>
      <cylinderGeometry args={[0.44, 0.52, 0.14, 40]} />
      <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.3, 0.3)} clearcoat={0.35} envMapIntensity={1.75} />
    </mesh>
    <mesh position={[0, 0.36, 0]} castShadow>
      <cylinderGeometry args={[0.18, 0.24, 0.5, 28]} />
      <meshPhysicalMaterial color={DARK} metalness={0.92} roughness={0.28} normalMap={pbr.aluN} normalScale={new THREE.Vector2(0.24, 0.24)} clearcoat={0.45} envMapIntensity={1.7} />
    </mesh>
    <mesh position={[0, 0.74, 0]} castShadow>
      <cylinderGeometry args={[0.32, 0.36, 0.3, 40]} />
      <meshPhysicalMaterial color="#131E30" metalness={0.93} roughness={0.26} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.26, 0.26)} clearcoat={0.5} envMapIntensity={1.78} />
    </mesh>
    <mesh position={[0, 0.88, 0]} rotation={[Math.PI / 2, 0, 0]}>
      <torusGeometry args={[0.37, 0.022, 8, 52]} />
      <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} clearcoat={0.4} envMapIntensity={1.9} />
    </mesh>
    <mesh position={[0, 0.89, 0]} rotation={[Math.PI / 2, 0, 0]}>
      <torusGeometry args={[0.42, 0.012, 6, 52]} />
      <meshBasicMaterial color={accent} transparent opacity={0.18 + energy * 0.55} blending={THREE.AdditiveBlending} depthWrite={false} />
    </mesh>
    {/* 玻璃罩与分配核心 */}
    <mesh position={[0, 1.0, 0]}>
      <sphereGeometry args={[0.2, 28, 20]} />
      <meshPhysicalMaterial color="#DCE4FF" transmission={0.86} thickness={0.28} ior={1.44} roughness={0.04} metalness={0} clearcoat={1} clearcoatRoughness={0.05} envMapIntensity={1.45} transparent opacity={0.8} />
    </mesh>
    <GlowOrb position={[0, 0.99, 0]} radius={0.075} color={accent} hot={hot} pulse={energy} />
    {/* 顶部指针臂：每次选择只摆动一次 */}
    <group position={[0, 0.93, 0]} rotation={[0, arm, 0]}>
      <mesh position={[0.26, 0, 0]} castShadow>
        <boxGeometry args={[0.5, 0.055, 0.1]} />
        <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} clearcoat={0.4} envMapIntensity={1.9} />
      </mesh>
      <mesh position={[0.54, 0, 0]}>
        <sphereGeometry args={[0.05, 14, 10]} />
        <meshStandardMaterial color={hot} emissive={accent} emissiveIntensity={1.7} metalness={0.3} roughness={0.24} />
      </mesh>
      <mesh position={[0, 0.04, 0]}>
        <cylinderGeometry args={[0.08, 0.1, 0.07, 18]} />
        <meshPhysicalMaterial color={DARK} metalness={0.9} roughness={0.26} clearcoat={0.5} envMapIntensity={1.7} />
      </mesh>
    </group>
    {/* 四个分配口 */}
    {[0, 1, 2, 3].map((i) => {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      return (
        <mesh key={i} position={[Math.sin(a) * 0.33, 0.72, Math.cos(a) * 0.33]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.055, 0.05, 0.07, 12]} />
          <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} envMapIntensity={1.9} />
        </mesh>
      );
    })}
  </group>
);

export const MoeScene: React.FC<SceneProps> = ({ frame, dur, v, accent, accentHot, accent2 }) => {
  const p = clamp01(frame / (dur - 1));
  const cam = moeCam(v, p);
  const pbr = usePbr();

  /* v5：相邻专家之间的通信线缆，沿环外侧悬垂 */
  const cableGeos = useMemo(
    () =>
      Array.from({ length: 8 }, (_, i) => {
        const a0 = MOE_POD_ANG[i];
        const a1 = MOE_POD_ANG[(i + 1) % 8];
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(Math.sin(a0) * MOE_POD_R, 0.62, Math.cos(a0) * MOE_POD_R),
          new THREE.Vector3(Math.sin((a0 + a1) / 2) * (MOE_POD_R + 0.42), 0.42, Math.cos((a0 + a1) / 2) * (MOE_POD_R + 0.42)),
          new THREE.Vector3(Math.sin(a1) * MOE_POD_R, 0.62, Math.cos(a1) * MOE_POD_R),
        ]);
        return new THREE.TubeGeometry(curve, 18, 0.024, 7, false);
      }),
    [],
  );

  /* v4：三台开发者终端与三条分发轨道 */
  const stations = useMemo(() => {
    const defs: { pos: [number, number, number]; rot: number; from: [number, number, number] }[] = [
      { pos: [-1.52, 0.06, 0.42], rot: 0.82, from: [-0.5, 0.58, -0.22] },
      { pos: [0, 0.06, 1.12], rot: 0, from: [0, 0.58, -0.05] },
      { pos: [1.52, 0.06, 0.42], rot: -0.82, from: [0.5, 0.58, -0.22] },
    ];
    return defs.map((d) => {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(...d.from),
        new THREE.Vector3((d.from[0] + d.pos[0]) / 2, 0.82, (d.from[2] + d.pos[2]) / 2),
        new THREE.Vector3(d.pos[0], 0.62, d.pos[2] - 0.06),
      ]);
      return { ...d, curve, geo: new THREE.TubeGeometry(curve, 26, 0.022, 8, false) };
    });
  }, []);

  /* 主场景公共：路由臂与能量（按章节一次叙事） */
  let arm = armTo(3);
  let energy = 0.4;
  if (v === 0) {
    arm = lerp(armTo(0), armTo(3), seg(p, 0.24, 0.38)) + (armTo(5) - armTo(3)) * seg(p, 0.48, 0.62);
    energy = 0.2 + 0.6 * seg(p, 0.08, 0.24);
  } else if (v === 1) {
    arm = lerp(armTo(3), armTo(4), seg(p, 0.2, 0.32)) + (armTo(3) - armTo(4)) * seg(p, 0.56, 0.68);
    energy = 0.46 + 0.2 * seg(p, 0.3, 0.48);
  } else if (v === 2) {
    arm = armTo(0) + Math.PI * 2 * seg(p, 0.32, 0.82);
    energy = 0.4 + 0.4 * seg(p, 0.3, 0.5);
  } else if (v === 5) {
    arm = lerp(armTo(1), armTo(0) + Math.PI * 2, seg(p, 0.12, 0.78));
    energy = 0.35 + 0.4 * seg(p, 0.3, 0.7);
  }

  /* v2：负载分配进度（roundProgress 驱动逐轮投放） */
  const balance = roundProgress(p, 0.36, 0.055, 8);

  return (
    <ThreeStage {...SIZE} dpr={1.5} bg={BG} fog={[11, 32]} env={0.34} shadows filmic exposure={1.07} cam={cam}>
      <StudioLights keyIntensity={1.85} rimColor={accent} rimIntensity={26} fillColor={accent2} />
      <CinemaEnv intensity={0.52} />
      <StageFloor y={-0.42} size={32} color="#05070F" />

      {/* ================= v0 稀疏激活全景 ================= */}
      {v === 0 ? (
        <group>
          <MoeDeck pbr={pbr} accent={accent} />
          <MoeRouter pbr={pbr} arm={arm} energy={energy} accent={accent} hot={accentHot} />
          {MOE_POD_POS.map((_, i) => {
            const wake = i === 3 ? seg(p, 0.36, 0.5) : i === 5 ? seg(p, 0.58, 0.72) : 0;
            return <MoePod key={i} index={i} glow={wake} pbr={pbr} />;
          })}
          {/* 输入 token：从进料口落入路由塔 */}
          {(() => {
            const t = eventT(p, 0.06, 0.18);
            if (t === null) return null;
            const pos = arc3([0, 1.62, 0.02], [0, 1.13, 0], t, 0.12);
            return (
              <mesh geometry={MOE_TOKEN} position={pos} rotation={[t * 2.4, t * 3.2, 0]} castShadow>
                <meshStandardMaterial color={accentHot} emissive={accent} emissiveIntensity={1.4} metalness={0.5} roughness={0.26} />
              </mesh>
            );
          })()}
          {/* 进料斗（说明 token 来自上方） */}
          <group position={[0, 1.78, 0]}>
            <mesh rotation={[Math.PI, 0, 0]}>
              <coneGeometry args={[0.22, 0.3, 22, 1, true]} />
              <meshPhysicalMaterial color="#AEBBD0" metalness={0.96} roughness={0.22} clearcoat={0.4} envMapIntensity={1.9} side={THREE.DoubleSide} />
            </mesh>
            <mesh position={[0, 0.28, 0]}>
              <cylinderGeometry args={[0.08, 0.08, 0.26, 16]} />
              <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.26} clearcoat={0.4} envMapIntensity={1.78} />
            </mesh>
          </group>
          {/* 两路分发 */}
          {[
            { i: 3, start: 0.36, end: 0.56, ring: 0.5 },
            { i: 5, start: 0.58, end: 0.78, ring: 0.72 },
          ].map((r) => {
            const t = eventT(p, r.start, r.end - r.start);
            const pp = MOE_POD_POS[r.i];
            return (
              <group key={r.i}>
                {t !== null ? (
                  <mesh geometry={MOE_TOKEN} position={arc3([0, 1.02, 0], [pp[0] * 0.82, 0.62, pp[2] * 0.82], t, 0.34)} rotation={[t * 2, t * 2.6, 0]} castShadow>
                    <meshStandardMaterial color={accentHot} emissive={MOE_COLORS[r.i % 3]} emissiveIntensity={1.5} metalness={0.5} roughness={0.26} />
                  </mesh>
                ) : null}
                <PulseRing position={[pp[0] * 0.86, 0.2, pp[2] * 0.86]} radius={0.46} t={eventT(p, r.ring, 0.16) ?? 0} color={MOE_COLORS[r.i % 3]} />
              </group>
            );
          })}
          <Stream frame={frame} from={[0, 1.62, 0]} to={[0, 1.12, 0]} count={10} color={accentHot} speed={0.028} spread={0.06} size={0.03} arc={0.06} opacity={0.5 * (1 - seg(p, 0.3, 0.42))} />
          <PulseRing position={[0, 0.1, 0]} radius={1.62} t={eventT(p, 0.84, 0.14) ?? 0} color={accent} />
          <Dust frame={frame} count={48} radius={3.0} yTop={3.3} yBottom={-0.1} color={accentHot} size={0.015} opacity={0.3} />
        </group>
      ) : null}

      {/* ================= v1 路由器与专家中景 ================= */}
      {v === 1 ? (
        <group>
          <MoeDeck pbr={pbr} accent={accent} />
          <MoeRouter pbr={pbr} arm={arm} energy={energy} accent={accent} hot={accentHot} />
          {MOE_POD_POS.map((_, i) => {
            const wake = i === 4 ? seg(p, 0.42, 0.56) : i === 3 ? seg(p, 0.8, 0.92) : 0;
            return <MoePod key={i} index={i} glow={wake} pbr={pbr} />;
          })}
          {/* 第一轮：路由到 4 号专家 */}
          {(() => {
            const tIn = eventT(p, 0.06, 0.14);
            const tSend = eventT(p, 0.32, 0.16);
            const pp = MOE_POD_POS[4];
            return (
              <group>
                {tIn !== null ? (
                  <mesh geometry={MOE_TOKEN} position={arc3([0.1, 1.66, 0.1], [0, 1.12, 0], tIn, 0.1)} rotation={[tIn * 2.2, tIn * 3, 0]} castShadow>
                    <meshStandardMaterial color={accentHot} emissive={accent} emissiveIntensity={1.4} metalness={0.5} roughness={0.26} />
                  </mesh>
                ) : null}
                {tSend !== null ? (
                  <mesh geometry={MOE_TOKEN} position={arc3([0, 1.02, 0], [pp[0] * 0.82, 0.64, pp[2] * 0.82], tSend, 0.26)} rotation={[tSend * 2, tSend * 2.4, 0]} castShadow>
                    <meshStandardMaterial color={MOE_COLORS[1]} emissive={MOE_COLORS[1]} emissiveIntensity={1.6} metalness={0.5} roughness={0.26} />
                  </mesh>
                ) : null}
                <Beam from={[0, 1.0, 0]} to={[pp[0] * 0.78, 0.66, pp[2] * 0.78]} rTop={0.012} rBottom={0.04} color={MOE_COLORS[1]} opacity={0.32 * seg(p, 0.32, 0.42) * (1 - seg(p, 0.58, 0.68))} segments={12} />
                <PulseRing position={[pp[0] * 0.86, 0.22, pp[2] * 0.86]} radius={0.4} t={eventT(p, 0.48, 0.16) ?? 0} color={MOE_COLORS[1]} />
              </group>
            );
          })()}
          {/* 第二轮：路由到 3 号专家 */}
          {(() => {
            const tIn = eventT(p, 0.5, 0.12);
            const tSend = eventT(p, 0.68, 0.16);
            const pp = MOE_POD_POS[3];
            return (
              <group>
                {tIn !== null ? (
                  <mesh geometry={MOE_TOKEN} position={arc3([-0.1, 1.66, 0.1], [0, 1.12, 0], tIn, 0.1)} rotation={[tIn * 2.2, -tIn * 3, 0]} castShadow>
                    <meshStandardMaterial color={accentHot} emissive={accent} emissiveIntensity={1.4} metalness={0.5} roughness={0.26} />
                  </mesh>
                ) : null}
                {tSend !== null ? (
                  <mesh geometry={MOE_TOKEN} position={arc3([0, 1.02, 0], [pp[0] * 0.82, 0.64, pp[2] * 0.82], tSend, 0.26)} rotation={[tSend * 2, tSend * 2.4, 0]} castShadow>
                    <meshStandardMaterial color={MOE_COLORS[0]} emissive={MOE_COLORS[0]} emissiveIntensity={1.6} metalness={0.5} roughness={0.26} />
                  </mesh>
                ) : null}
                <Beam from={[0, 1.0, 0]} to={[pp[0] * 0.78, 0.66, pp[2] * 0.78]} rTop={0.012} rBottom={0.04} color={MOE_COLORS[0]} opacity={0.32 * seg(p, 0.68, 0.78) * (1 - seg(p, 0.9, 0.98))} segments={12} />
                <PulseRing position={[pp[0] * 0.86, 0.22, pp[2] * 0.86]} radius={0.4} t={eventT(p, 0.86, 0.14) ?? 0} color={MOE_COLORS[0]} />
              </group>
            );
          })()}
          <PulseRing position={[0, 0.14, 0]} radius={0.72} t={eventT(p, 0.3, 0.16) ?? 0} color={accent} />
          <Dust frame={frame} count={42} radius={2.8} yTop={3.0} yBottom={-0.1} color={accentHot} size={0.015} opacity={0.28} />
        </group>
      ) : null}

      {/* ================= v2 负载均衡俯视 ================= */}
      {v === 2 ? (
        <group>
          <MoeDeck pbr={pbr} accent={accent} />
          <MoeRouter pbr={pbr} arm={arm} energy={energy} accent={accent} hot={accentHot} />
          {MOE_POD_POS.map((_, i) => {
            const overload = i === 0 ? seg(p, 0.08, 0.2) * (1 - seg(p, 0.36, 0.52)) : 0;
            const load = seg(p, 0.46 + i * 0.05, 0.56 + i * 0.05);
            const glow = clamp01(Math.max(overload, load) * 0.86);
            const col = overload > 0.05 ? "#FF6B7A" : MOE_COLORS[i % 3];
            return <MoePod key={i} index={i} glow={glow} glowColor={col} load={clamp01(load + overload * 0.5)} pbr={pbr} />;
          })}
          {/* 第一波：所有 token 都挤向 0 号专家（过载警告） */}
          {[0, 1, 2].map((j) => {
            const t = eventT(p, 0.06 + j * 0.03, 0.16);
            if (t === null) return null;
            const pp = MOE_POD_POS[0];
            return (
              <mesh key={j} geometry={MOE_TOKEN} position={arc3([0, 1.04, 0], [pp[0] * 0.82, 0.64, pp[2] * 0.82], t, 0.21 + j * 0.02)} rotation={[t * 2, t * 2.4, 0]} castShadow>
                <meshStandardMaterial color="#FFD6DC" emissive="#FF6B7A" emissiveIntensity={1.5} metalness={0.5} roughness={0.26} />
              </mesh>
            );
          })}
          {/* 平衡环：一次冲击波后逐轮投放 */}
          <PulseRing position={[0, 0.16, 0]} radius={1.2} t={eventT(p, 0.28, 0.2) ?? 0} color={accent} />
          {MOE_POD_POS.map((pp, i) => {
            const start = 0.36 + i * 0.055;
            const t = eventT(p, start, 0.14);
            if (t === null) return null;
            return (
              <mesh key={i} geometry={MOE_TOKEN} position={arc3([0, 1.04, 0], [pp[0] * 0.82, 0.64, pp[2] * 0.82], t, 0.2)} rotation={[t * 2, t * 2.4, 0]} scale={0.85} castShadow>
                <meshStandardMaterial color={accentHot} emissive={MOE_COLORS[i % 3]} emissiveIntensity={1.5} metalness={0.5} roughness={0.26} />
              </mesh>
            );
          })}
          {/* 当前轮次的提示光环 */}
          {balance.round >= 0 && balance.round < 8 && p < 0.86
            ? (() => {
                const pp = MOE_POD_POS[balance.round];
                return <PulseRing position={[pp[0] * 0.86, 0.2, pp[2] * 0.86]} radius={0.4} t={balance.u} color={MOE_COLORS[balance.round % 3]} />;
              })()
            : null}
          <PulseRing position={[0, 0.12, 0]} radius={1.66} t={eventT(p, 0.86, 0.12) ?? 0} color={accentHot} />
          <Dust frame={frame} count={40} radius={2.9} yTop={3.2} yBottom={-0.1} color={accentHot} size={0.015} opacity={0.24} />
        </group>
      ) : null}

      {/* ================= v3 单个专家内部微距 ================= */}
      {v === 3 ? (
        <group>
          {(() => {
            const hatch = seg(p, 0.05, 0.24);
            const drop = eventT(p, 0.2, 0.2);
            const k1 = seg(p, 0.4, 0.52);
            const k4 = seg(p, 0.5, 0.62);
            const out = eventT(p, 0.64, 0.16);
            const done = seg(p, 0.74, 0.9);
            const plateGlow = (k: number) => (k === 1 ? k1 : k === 4 ? k4 : 0);
            return (
              <group>
                {/* 圆形检修台 */}
                <mesh position={[0, 0.03, 0]} castShadow receiveShadow>
                  <cylinderGeometry args={[1.1, 1.16, 0.08, 56]} />
                  <meshPhysicalMaterial color="#0A1120" metalness={0.92} roughness={0.34} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.36, 0.36)} clearcoat={0.3} envMapIntensity={1.6} />
                </mesh>
                <mesh position={[0, 0.076, 0]} rotation={[Math.PI / 2, 0, 0]}>
                  <torusGeometry args={[0.86, 0.008, 6, 64]} />
                  <meshBasicMaterial color={accent} transparent opacity={0.22 + done * 0.4} blending={THREE.AdditiveBlending} depthWrite={false} />
                </mesh>
                {[0, 1, 2, 3].map((i) => {
                  const a = (i / 4) * Math.PI * 2 + 0.6;
                  return <Bolt key={i} position={[Math.cos(a) * 0.98, 0.08, Math.sin(a) * 0.98]} r={0.032} />;
                })}
                <group position={[0, 0.07, -0.02]} rotation={[0, -0.3, 0]}>
                  {/* 底座与开放机架 */}
                  <mesh geometry={MOE_EXP_BASE} position={[0, 0.05, 0]} castShadow receiveShadow>
                    <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.3, 0.3)} clearcoat={0.35} envMapIntensity={1.75} />
                  </mesh>
                  <mesh geometry={MOE_EXP_FRAME} position={[0, 0.46, -0.22]} castShadow>
                    <meshPhysicalMaterial color="#101A2B" metalness={0.92} roughness={0.28} normalMap={pbr.aluN} normalScale={new THREE.Vector2(0.24, 0.24)} clearcoat={0.42} envMapIntensity={1.7} />
                  </mesh>
                  {[-0.37, 0.37].map((x) => (
                    <mesh key={x} geometry={MOE_EXP_RAIL} position={[x, 0.46, 0]} castShadow>
                      <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.26} clearcoat={0.4} envMapIntensity={1.78} />
                    </mesh>
                  ))}
                  {/* 背板金母排 */}
                  <mesh position={[0, 0.46, -0.18]}>
                    <boxGeometry args={[0.56, 0.05, 0.02]} />
                    <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} envMapIntensity={1.9} />
                  </mesh>
                  {/* 六层权重板：仅被路由选中的两层亮起 */}
                  {Array.from({ length: 6 }, (_, k) => {
                    const g = plateGlow(k);
                    const y = 0.17 + k * 0.1;
                    return (
                      <group key={k} position={[0, y, 0]}>
                        <mesh geometry={MOE_PLATE} castShadow receiveShadow>
                          <meshPhysicalMaterial
                            color="#12203A"
                            metalness={0.88}
                            roughness={0.26}
                            normalMap={pbr.brushedN}
                            normalScale={new THREE.Vector2(0.22, 0.22)}
                            clearcoat={0.5}
                            envMapIntensity={1.72}
                            emissive={k === 4 ? accent : MOE_AMBER}
                            emissiveIntensity={0.04 + g * 0.6}
                          />
                        </mesh>
                        <mesh position={[0, 0, 0.205]}>
                          <boxGeometry args={[0.5, 0.022, 0.012]} />
                          <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} envMapIntensity={1.9} />
                        </mesh>
                        <mesh position={[0, 0, 0.212]}>
                          <boxGeometry args={[0.44, 0.014, 0.008]} />
                          <meshBasicMaterial color={k === 4 ? accentHot : MOE_AMBER} transparent opacity={0.14 + g * 0.85} blending={THREE.AdditiveBlending} depthWrite={false} />
                        </mesh>
                      </group>
                    );
                  })}
                  {/* 顶盖：向后方滑开 */}
                  <mesh geometry={MOE_EXP_HATCH} position={[lerp(0, -0.36, hatch), lerp(0.86, 0.9, hatch), lerp(0, -0.52, hatch)]} rotation={[hatch * 0.22, 0, 0]} castShadow>
                    <meshPhysicalMaterial color="#AEBBD0" metalness={0.97} roughness={0.22} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.14, 0.14)} clearcoat={0.5} envMapIntensity={1.9} />
                  </mesh>
                  {/* 顶部进料口 */}
                  <mesh position={[0.14, 0.83, 0.16]}>
                    <cylinderGeometry args={[0.09, 0.12, 0.08, 18, 1, true]} />
                    <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} envMapIntensity={1.9} side={THREE.DoubleSide} />
                  </mesh>
                  {/* 侧向出料槽 */}
                  <mesh geometry={MOE_TRAY} position={[0.52, 0.12, 0.12]} castShadow>
                    <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.24, 0.24)} clearcoat={0.35} envMapIntensity={1.75} />
                  </mesh>
                  <mesh position={[0.52, 0.18, 0.12]}>
                    <boxGeometry args={[0.16, 0.012, 0.2]} />
                    <meshBasicMaterial color={accent} transparent opacity={0.2 + done * 0.6} blending={THREE.AdditiveBlending} depthWrite={false} />
                  </mesh>
                  {/* 输入 token 从上方落入 */}
                  {drop !== null ? (
                    <mesh geometry={MOE_TOKEN} position={lerp3([0.14, 1.5, 0.16], [0.14, 0.82, 0.16], drop)} rotation={[drop * 2.6, drop * 2, 0]} castShadow>
                      <meshStandardMaterial color={accentHot} emissive={accent} emissiveIntensity={1.5} metalness={0.5} roughness={0.26} />
                    </mesh>
                  ) : null}
                  {p > 0.6 && out === null ? (
                    <mesh geometry={MOE_TOKEN} position={[0.14, 0.82, 0.16]} scale={1 - seg(p, 0.62, 0.66)}>
                      <meshStandardMaterial color={accentHot} emissive={accent} emissiveIntensity={1.4} metalness={0.5} roughness={0.26} />
                    </mesh>
                  ) : null}
                  {/* 输出 token 沿侧槽滑出 */}
                  {out !== null ? (
                    <mesh geometry={MOE_TOKEN} position={lerp3([0.14, 0.8, 0.16], [0.56, 0.26, 0.14], out)} rotation={[0, out * 1.6, 0]} scale={0.9} castShadow>
                      <meshStandardMaterial color={MOE_AMBER} emissive={MOE_AMBER} emissiveIntensity={1.6} metalness={0.5} roughness={0.26} />
                    </mesh>
                  ) : null}
                  <PulseRing position={[0, 0.74, 0]} radius={0.44} rotation={[0, 0, 0]} t={eventT(p, 0.74, 0.16) ?? 0} color={accentHot} />
                </group>
                <Dust frame={frame} count={32} radius={1.5} yTop={1.25} yBottom={0.1} color={accentHot} size={0.012} opacity={0.26} />
              </group>
            );
          })()}
        </group>
      ) : null}

      {/* ================= v4 开源权重分发特写 ================= */}
      {v === 4 ? (
        <group>
          {(() => {
            const open = seg(p, 0.06, 0.28);
            const wakes = [seg(p, 0.5, 0.6), seg(p, 0.62, 0.72), seg(p, 0.74, 0.84)];
            return (
              <group>
                {/* 圆形底盘 */}
                <mesh position={[0, 0.0, 0.1]} receiveShadow castShadow>
                  <cylinderGeometry args={[2.3, 2.36, 0.1, 64]} />
                  <meshPhysicalMaterial color="#0A1120" metalness={0.92} roughness={0.34} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.4, 0.4)} clearcoat={0.3} envMapIntensity={1.6} />
                </mesh>
                <mesh position={[0, 0.056, 0.1]} rotation={[Math.PI / 2, 0, 0]}>
                  <torusGeometry args={[1.98, 0.01, 6, 80]} />
                  <meshBasicMaterial color={accent} transparent opacity={0.22} blending={THREE.AdditiveBlending} depthWrite={false} />
                </mesh>
                {/* 重型权重箱 */}
                <group position={[0, 0.05, -0.42]}>
                  <mesh geometry={MOE_CRATE} position={[0, 0.26, 0]} castShadow receiveShadow>
                    <meshPhysicalMaterial color="#1A2A44" metalness={0.9} roughness={0.3} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.26, 0.26)} clearcoat={0.44} envMapIntensity={1.8} emissive={accent} emissiveIntensity={0.04 + open * 0.1} />
                  </mesh>
                  {[-0.62, 0.62].map((x) => (
                    <mesh key={x} geometry={MOE_RIB} position={[x, 0.26, 0]} castShadow>
                      <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.26} clearcoat={0.4} envMapIntensity={1.78} />
                    </mesh>
                  ))}
                  {[
                    [-0.74, 0.5, 0.44],
                    [0.74, 0.5, 0.44],
                    [-0.74, 0.5, -0.44],
                    [0.74, 0.5, -0.44],
                  ].map(([x, y, z], i) => (
                    <mesh key={i} position={[x, y, z]} castShadow>
                      <boxGeometry args={[0.14, 0.12, 0.14]} />
                      <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.24} clearcoat={0.35} envMapIntensity={1.88} />
                    </mesh>
                  ))}
                  {/* 箱内托盘与三枚权重卡带 */}
                  <mesh position={[0, 0.52, 0]}>
                    <boxGeometry args={[1.4, 0.03, 0.82]} />
                    <meshBasicMaterial color="#04070D" />
                  </mesh>
                  {[-0.5, 0, 0.5].map((x, i) => {
                    const taken = p > [0.3, 0.42, 0.54][i] + 0.02;
                    if (taken) return null;
                    return (
                      <group key={i} position={[x, 0.57, 0]}>
                        <mesh geometry={MOE_CART} castShadow>
                          <meshPhysicalMaterial color="#13223A" metalness={0.86} roughness={0.24} clearcoat={0.6} envMapIntensity={1.74} emissive={MOE_COLORS[i]} emissiveIntensity={0.12 + open * 0.5} />
                        </mesh>
                        <mesh position={[0, 0.055, 0]}>
                          <boxGeometry args={[0.34, 0.016, 0.05]} />
                          <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} envMapIntensity={1.9} />
                        </mesh>
                        <mesh position={[-0.1, 0.056, 0]}>
                          <boxGeometry args={[0.1, 0.014, 0.03]} />
                          <meshBasicMaterial color={MOE_COLORS[i]} transparent opacity={0.85} blending={THREE.AdditiveBlending} depthWrite={false} />
                        </mesh>
                      </group>
                    );
                  })}
                  {/* 箱内灯带，强调权重公开 */}
                  <mesh position={[0, 0.56, 0.44]}>
                    <boxGeometry args={[1.2, 0.02, 0.02]} />
                    <meshBasicMaterial color={accent} transparent opacity={0.2 + open * 0.66} blending={THREE.AdditiveBlending} depthWrite={false} />
                  </mesh>
                  {/* 箱盖绕后铰链开启 */}
                  <group position={[0, 0.52, -0.5]} rotation={[-open * 1.02, 0, 0]}>
                    <mesh geometry={MOE_LID} position={[0, 0.05, 0.51]} castShadow>
                      <meshPhysicalMaterial color="#1B2B46" metalness={0.9} roughness={0.28} normalMap={pbr.aluN} normalScale={new THREE.Vector2(0.24, 0.24)} clearcoat={0.45} envMapIntensity={1.78} emissive={accent} emissiveIntensity={0.04 + open * 0.08} />
                    </mesh>
                    <mesh position={[0, 0.105, 0.51]}>
                      <boxGeometry args={[0.6, 0.014, 0.05]} />
                      <meshBasicMaterial color={accent} transparent opacity={0.22 + open * 0.45} blending={THREE.AdditiveBlending} depthWrite={false} />
                    </mesh>
                  </group>
                </group>
                {/* 三条分发轨道与终端 */}
                {stations.map((st, i) => {
                  const wake = wakes[i];
                  const t = eventT(p, 0.3 + i * 0.12, 0.22);
                  return (
                    <group key={i}>
                      <mesh geometry={st.geo}>
                        <meshPhysicalMaterial color="#9AA8BE" metalness={0.96} roughness={0.22} clearcoat={0.4} envMapIntensity={1.86} emissive={MOE_COLORS[i]} emissiveIntensity={0.04 + wake * 0.2} />
                      </mesh>
                      {t !== null ? (
                        <mesh geometry={MOE_CART} position={curvePos(st.curve, t)} rotation={[0, st.rot + t * 1.2, 0]} scale={0.78} castShadow>
                          <meshStandardMaterial color={accentHot} emissive={MOE_COLORS[i]} emissiveIntensity={1.05} metalness={0.5} roughness={0.26} />
                        </mesh>
                      ) : null}
                      <group position={st.pos} rotation={[0, st.rot, 0]}>
                        <mesh geometry={MOE_ST_PED} position={[0, 0.12, 0]} castShadow receiveShadow>
                          <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.28, 0.28)} clearcoat={0.35} envMapIntensity={1.75} />
                        </mesh>
                        <mesh geometry={MOE_ST_BASE} position={[0, 0.26, 0.02]} castShadow>
                          <meshPhysicalMaterial color="#101A2B" metalness={0.9} roughness={0.3} clearcoat={0.42} envMapIntensity={1.68} />
                        </mesh>
                        <group position={[0, 0.48, -0.08]} rotation={[-0.32, 0, 0]}>
                          <mesh geometry={MOE_ST_SCREEN} castShadow>
                            <meshPhysicalMaterial color="#16253C" metalness={0.9} roughness={0.26} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.2, 0.2)} clearcoat={0.5} envMapIntensity={1.76} emissive={MOE_COLORS[i]} emissiveIntensity={0.1 + wake * 0.42} />
                          </mesh>
                          <mesh position={[0, 0, 0.02]}>
                            <planeGeometry args={[0.44, 0.27]} />
                            <meshBasicMaterial color={MOE_COLORS[i]} transparent opacity={0.16 + wake * 0.72} blending={THREE.AdditiveBlending} depthWrite={false} />
                          </mesh>
                          {[-0.09, 0, 0.09].map((y, k) => (
                            <mesh key={k} position={[-0.08 + k * 0.02, y, 0.022]}>
                              <planeGeometry args={[0.24 - k * 0.04, 0.024]} />
                              <meshBasicMaterial color={accentHot} transparent opacity={0.12 + wake * 0.65} blending={THREE.AdditiveBlending} depthWrite={false} />
                            </mesh>
                          ))}
                        </group>
                        <PulseRing position={[0, 0.3, 0.05]} radius={0.4} t={eventT(p, 0.5 + i * 0.12, 0.14) ?? 0} color={MOE_COLORS[i]} />
                      </group>
                    </group>
                  );
                })}
                <Dust frame={frame} count={44} radius={2.9} yTop={2.6} yBottom={-0.1} color={accentHot} size={0.014} opacity={0.28} />
              </group>
            );
          })()}
        </group>
      ) : null}

      {/* ================= v5 规模化的工程挑战 ================= */}
      {v === 5 ? (
        <group>
          <MoeDeck pbr={pbr} accent={accent} />
          <MoeRouter pbr={pbr} arm={arm} energy={energy} accent={accent} hot={accentHot} />
          {MOE_POD_POS.map((pp, i) => {
            const rise = seg(p, 0.05 + i * 0.025, 0.3 + i * 0.025);
            const arrived = seg(p, 0.62 + i * 0.025, 0.74 + i * 0.025);
            return <MoePod key={i} index={i} glow={0.16 + rise * 0.3 + arrived * 0.3} glowColor={arrived > 0.1 ? MOE_AMBER : undefined} stackRise={rise} pbr={pbr} />;
          })}
          {/* 环间通信线缆：专家越多，连线越密 */}
          {cableGeos.map((g, i) => (
            <mesh key={i} geometry={g}>
              <meshPhysicalMaterial color="#0B1220" metalness={0.4} roughness={0.5} clearcoat={0.25} envMapIntensity={1.3} emissive={MOE_AMBER} emissiveIntensity={0.05 + 0.14 * seg(p, 0.35, 0.65)} />
            </mesh>
          ))}
          {/* 后排显存墙：三座高塔依次升起 */}
          {[-0.95, 0, 0.95].map((x, i) => {
            const rise = seg(p, 0.12 + i * 0.07, 0.42 + i * 0.07);
            return (
              <group key={x} position={[x, 0.06, -1.38]} scale={[1, 0.12 + rise * 0.88, 1]}>
                <mesh geometry={MOE_TOWER} position={[0, 0.78, 0]} castShadow receiveShadow>
                  <meshPhysicalMaterial color="#0E1929" metalness={0.9} roughness={0.3} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.24, 0.24)} clearcoat={0.42} envMapIntensity={1.68} emissive={MOE_AMBER} emissiveIntensity={0.04 + rise * 0.1} />
                </mesh>
                {[-0.42, -0.14, 0.14, 0.42].map((y) => (
                  <mesh key={y} position={[0, 0.78 + y, 0.17]}>
                    <boxGeometry args={[0.26, 0.03, 0.014]} />
                    <meshBasicMaterial color={MOE_AMBER} transparent opacity={0.16 + rise * 0.62} blending={THREE.AdditiveBlending} depthWrite={false} />
                  </mesh>
                ))}
              </group>
            );
          })}
          {/* 排队等待路由的 token：一次性的慢速队列 */}
          {[0, 1, 2, 3].map((j) => {
            const q = seg(p, 0.3, 0.92);
            const a = -0.5 - j * 0.42 - q * 0.5;
            const r = 0.56 + j * 0.05;
            return (
              <mesh key={j} geometry={MOE_TOKEN} position={[Math.sin(a) * r, 0.92 + Math.sin(a * 2) * 0.03, Math.cos(a) * r]} rotation={[0, -a, 0]} scale={0.85} castShadow>
                <meshStandardMaterial color={j === 0 ? accentHot : "#C9D2EA"} emissive={j === 0 ? MOE_AMBER : accent} emissiveIntensity={0.7 + q * 0.8} metalness={0.5} roughness={0.28} />
              </mesh>
            );
          })}
          {MOE_POD_POS.map((pp, i) => {
            const t = eventT(p, 0.52 + i * 0.03, 0.16);
            if (t === null) return null;
            return (
              <mesh key={i} geometry={MOE_TOKEN} position={arc3([0, 1.02, 0], [pp[0] * 0.84, 0.66, pp[2] * 0.84], t, 0.24)} scale={0.8} castShadow>
                <meshStandardMaterial color={accentHot} emissive={MOE_AMBER} emissiveIntensity={1.4} metalness={0.5} roughness={0.28} />
              </mesh>
            );
          })}
          <PulseRing position={[0, 0.12, 0]} radius={1.66} t={eventT(p, 0.86, 0.12) ?? 0} color={MOE_AMBER} />
          <Dust frame={frame} count={48} radius={3.1} yTop={3.4} yBottom={-0.1} color={accentHot} size={0.015} opacity={0.28} />
        </group>
      ) : null}
    </ThreeStage>
  );
};

/* ================================================================== */
/* EP.17 · AI 视频生成：提示词 → 电影摄影机 → 胶片帧 → 音画同步             */
/* ================================================================== */

const VG_ACCENT = "#FF7AC8";
const VG_CYAN = "#6FE4F5";
const VG_HOT = "#FFE0F2";
const VG_COLORS = [VG_ACCENT, VG_CYAN, VG_HOT];

/* 摄影机 / 提示台 / 分镜卡 / 胶片轿 / 声学号角 / 产线 几何（模块级复用） */
const VG_DECK = new RoundedBoxGeometry(4.5, 0.16, 2.7, 4, 0.05);
const VG_CAM_BODY = new RoundedBoxGeometry(1.05, 0.72, 0.66, 4, 0.09);
const VG_CAM_MATTE = new RoundedBoxGeometry(0.3, 0.46, 0.46, 3, 0.05);
const VG_CAM_HANDLE = new RoundedBoxGeometry(0.74, 0.07, 0.1, 2, 0.03);
const VG_DOLLY = new RoundedBoxGeometry(0.96, 0.14, 1.9, 3, 0.04);
const VG_CAM_SIDE = new RoundedBoxGeometry(0.4, 0.22, 0.03, 2, 0.025);
const VG_TERM_BASE = new RoundedBoxGeometry(0.66, 0.16, 0.56, 3, 0.04);
const VG_TERM_KEYS = new RoundedBoxGeometry(0.56, 0.05, 0.4, 2, 0.02);
const VG_TERM_SCREEN = new RoundedBoxGeometry(0.42, 0.27, 0.035, 3, 0.03);
const VG_PAPER = new RoundedBoxGeometry(0.34, 0.56, 0.014, 2, 0.008);
const VG_FILM_FRAME = new RoundedBoxGeometry(0.34, 0.24, 0.035, 2, 0.03);
const VG_BENCH = new RoundedBoxGeometry(4.0, 0.12, 1.3, 3, 0.04);
const VG_ST_BASE = new RoundedBoxGeometry(0.44, 0.05, 0.28, 2, 0.02);
const VG_ST_CLAMP = new RoundedBoxGeometry(0.58, 0.05, 0.08, 2, 0.02);
const VG_STORY_CARD = new RoundedBoxGeometry(0.62, 0.48, 0.045, 3, 0.035);
const VG_GANTRY_BEAM = new RoundedBoxGeometry(3.94, 0.1, 0.14, 3, 0.03);
const VG_CARRIAGE = new RoundedBoxGeometry(0.3, 0.2, 0.26, 3, 0.04);
const VG_STAMP_HEAD = new RoundedBoxGeometry(0.2, 0.06, 0.2, 2, 0.02);
const VG_STRIP_BACK = new RoundedBoxGeometry(2.95, 0.8, 0.03, 3, 0.02);
const VG_STRIP_CELL = new RoundedBoxGeometry(0.7, 0.52, 0.045, 3, 0.035);
const VG_SCAN_RAIL = new RoundedBoxGeometry(3.0, 0.07, 0.11, 2, 0.025);
const VG_SCAN_HEAD = new RoundedBoxGeometry(0.18, 0.15, 0.18, 2, 0.03);
const VG_CLAMP = new RoundedBoxGeometry(0.14, 0.1, 0.14, 2, 0.03);
const VG_SND_FRAME = new RoundedBoxGeometry(0.56, 0.48, 0.045, 3, 0.035);
const VG_BAR = new RoundedBoxGeometry(0.06, 1, 0.06, 2, 0.02);
const VG_BAR_RAIL = new RoundedBoxGeometry(1.34, 0.06, 0.2, 2, 0.025);
const VG_DRIVER = new RoundedBoxGeometry(0.3, 0.32, 0.28, 3, 0.05);
const VG_BELT = new RoundedBoxGeometry(3.2, 0.07, 0.6, 3, 0.03);
const VG_BELT_RAIL = new RoundedBoxGeometry(3.3, 0.1, 0.06, 2, 0.025);
const VG_GEN_BOX = new RoundedBoxGeometry(0.66, 0.8, 0.86, 3, 0.07);
const VG_GEN_FRAME = new RoundedBoxGeometry(0.42, 0.055, 0.3, 2, 0.03);
const VG_TRAY = new RoundedBoxGeometry(0.5, 0.24, 0.66, 3, 0.04);
const VG_GAUGE_BASE = new RoundedBoxGeometry(0.62, 0.1, 0.42, 2, 0.03);
const VG_GAUGE_CAP = new RoundedBoxGeometry(0.64, 0.08, 0.44, 2, 0.03);
const VG_BAR_GOLD = new RoundedBoxGeometry(0.4, 0.13, 0.3, 2, 0.03);
const VG_BIN = new RoundedBoxGeometry(0.7, 0.46, 0.56, 3, 0.06);
const VG_BIN_LID = new RoundedBoxGeometry(0.72, 0.06, 0.58, 2, 0.025);
const VG_FILM_FRAME_BIG = new RoundedBoxGeometry(1.05, 0.74, 0.07, 4, 0.05);
const VG_FRAME_BASE = new RoundedBoxGeometry(1.32, 0.12, 0.52, 3, 0.04);
const VG_FRAME_CLAMP = new RoundedBoxGeometry(0.08, 0.56, 0.16, 2, 0.03);
const VG_LABEL_PLATE = new RoundedBoxGeometry(0.3, 0.16, 0.03, 2, 0.02);
const VG_STAMP_BODY = new RoundedBoxGeometry(0.26, 0.2, 0.24, 3, 0.04);
const VG_STAMP_DIE = new RoundedBoxGeometry(0.24, 0.1, 0.2, 2, 0.03);

/* 机位：0 全景建立 / 1 中景横移 / 2 胶片微距 / 3 音画近景特写 / 4 产线俯视 / 5 低机位英雄 */
const videoGenCam = (v: number, p: number): Cam => {
  const k = ease(p);
  switch (v) {
    case 0: {
      const a = -0.3 + k * 0.16;
      const r = 11.6 - k * 1.0;
      return { pos: [Math.sin(a) * r, 3.2 - k * 0.2, Math.cos(a) * r], look: [0.2, -0.26 + k * 0.05, 0], fov: 41 };
    }
    case 1: {
      const a = -0.2 + k * 0.14;
      const r = 10.6 - k * 0.9;
      return { pos: [Math.sin(a) * r, 2.55 - k * 0.12, Math.cos(a) * r], look: [lerp(-0.18, 0.18, k), 0.14, 0.1], fov: 40 };
    }
    case 2: {
      const a = 0.22 - k * 0.1;
      const r = 5.45 - k * 0.3;
      return { pos: [Math.sin(a) * r + 0.0, 1.6 - k * 0.06, Math.cos(a) * r], look: [0.0, 0.52, 0.02], fov: 36 };
    }
    case 3: {
      const a = 0.14 - k * 0.06;
      const r = 5.95 - k * 0.4;
      return { pos: [Math.sin(a) * r, 1.52 - k * 0.06, Math.cos(a) * r], look: [0.0, 0.2, 0.16], fov: 36 };
    }
    case 4: {
      const r = 1.04 - k * 0.1;
      return { pos: [-1.9 * r, 7.6 * r, 9.8 * r], look: [0.0, -0.6, 0.0], fov: 42 };
    }
    default: {
      const a = -0.3 + k * 0.14;
      const r = 9.2 + k * 0.8;
      return { pos: [Math.sin(a) * r, 2.5 - k * 0.1, Math.cos(a) * r], look: [0.05, -0.02, 0.06], fov: 42 };
    }
  }
};

/* 机加工台面 */
const VgDeck: React.FC<{ pbr: ReturnType<typeof usePbr>; accent: string }> = ({ pbr, accent }) => (
  <group>
    <mesh geometry={VG_DECK} position={[0, -0.02, 0]} castShadow receiveShadow>
      <meshPhysicalMaterial color="#0B1220" metalness={0.92} roughness={0.34} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.4, 0.4)} clearcoat={0.3} envMapIntensity={1.62} />
    </mesh>
    <mesh position={[0, 0.062, 1.32]}>
      <boxGeometry args={[4.3, 0.012, 0.02]} />
      <meshBasicMaterial color={accent} transparent opacity={0.3} blending={THREE.AdditiveBlending} depthWrite={false} />
    </mesh>
    <InstBatch
      geometry={UNIT_BOX}
      items={Array.from({ length: 13 }, (_, i) => ({ p: [-2.1 + i * 0.35, 0.064, 1.24], s: [0.035, 0.008, 0.06], c: accent }))}
      additive
      opacity={0.32}
    />
    {[
      [-2.1, 0.07, 1.22],
      [2.1, 0.07, 1.22],
      [-2.1, 0.07, -1.22],
      [2.1, 0.07, -1.22],
    ].map(([x, y, z], i) => (
      <Bolt key={i} position={[x, y, z]} r={0.034} />
    ))}
  </group>
);

export const VideoGenScene: React.FC<SceneProps> = ({ frame, dur, v, accent, accentHot, accent2 }) => {
  const p = clamp01(frame / (dur - 1));
  const cam = videoGenCam(v, p);
  const pbr = usePbr();

  return (
    <ThreeStage {...SIZE} dpr={1.5} bg={BG} fog={[11, 32]} env={0.34} shadows filmic exposure={1.07} cam={cam}>
      <StudioLights keyIntensity={1.85} rimColor={accent} rimIntensity={26} fillColor={accent2} />
      <CinemaEnv intensity={0.52} />
      <StageFloor y={-0.46} size={30} color="#05070F" />

      {/* ================= v0 一句话变成一段视频 ================= */}
      {v === 0 ? (
        <group>
          <VgDeck pbr={pbr} accent={accent} />
          {(() => {
            const send = seg(p, 0.06, 0.26);
            const inject = eventT(p, 0.26, 0.2);
            const focus = seg(p, 0.26, 0.44);
            const open = seg(p, 0.42, 0.56);
            const rec = seg(p, 0.34, 0.46);
            return (
              <group>
                {/* 提示词终端 */}
                <group position={[-1.58, 0.06, 0.12]} rotation={[0, 0.24, 0]}>
                  <mesh geometry={VG_TERM_BASE} position={[0, 0.08, 0]} castShadow receiveShadow>
                    <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.3, 0.3)} clearcoat={0.35} envMapIntensity={1.75} />
                  </mesh>
                  <mesh geometry={VG_TERM_KEYS} position={[0, 0.19, 0.08]} rotation={[0.26, 0, 0]} castShadow>
                    <meshPhysicalMaterial color="#101A2B" metalness={0.9} roughness={0.28} clearcoat={0.44} envMapIntensity={1.68} />
                  </mesh>
                  {/* 按键 */}
                  <InstBatch
                    geometry={UNIT_BOX}
                    items={Array.from({ length: 12 }, (_, i) => ({
                      p: [-0.18 + (i % 3) * 0.18, 0.235 - Math.floor(i / 6) * 0.02, -0.04 + Math.floor((i % 6) / 3) * 0.13 + Math.floor(i / 6) * 0.06],
                      s: [0.13, 0.03, 0.1],
                      r: [0.26, 0, 0],
                      c: i === 8 ? accentHot : "#39465E",
                    }))}
                    metalness={0.6}
                    roughness={0.32}
                  />
                  {/* 小屏：提示词正在输入 */}
                  <mesh geometry={VG_TERM_SCREEN} position={[0, 0.4, -0.16]} rotation={[-0.28, 0, 0]} castShadow>
                    <meshPhysicalMaterial color="#0B1422" metalness={0.86} roughness={0.24} clearcoat={0.55} envMapIntensity={1.7} emissive={accent} emissiveIntensity={0.1 + send * 0.36} />
                  </mesh>
                  <mesh position={[0, 0.405, -0.135]} rotation={[-0.28, 0, 0]}>
                    <planeGeometry args={[0.34, 0.2]} />
                    <meshBasicMaterial color={accent} transparent opacity={0.16 + send * 0.6} blending={THREE.AdditiveBlending} depthWrite={false} />
                  </mesh>
                  {/* 纸带：提示词写入后被卷入机内 */}
                  <group position={[0, 0.24 + 0.3 * (1 - send), 0.02]} scale={[1, 1 - send * 0.86, 1]}>
                    <mesh geometry={VG_PAPER} castShadow>
                      <meshPhysicalMaterial color="#F2ECDD" metalness={0.05} roughness={0.62} clearcoat={0.2} envMapIntensity={1.1} emissive={accentHot} emissiveIntensity={0.04 + send * 0.18} />
                    </mesh>
                    {[0.14, 0.06, -0.02, -0.1].map((y, i) => (
                      <mesh key={i} position={[-0.02 + i * 0.01, y, 0.01]}>
                        <boxGeometry args={[0.24 - i * 0.03, 0.022, 0.008]} />
                        <meshBasicMaterial color="#3C3340" transparent opacity={0.5 + send * 0.35} />
                      </mesh>
                    ))}
                  </group>
                  <mesh position={[0, 0.29, 0.02]}>
                    <boxGeometry args={[0.38, 0.03, 0.03]} />
                    <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} envMapIntensity={1.9} />
                  </mesh>
                  <PulseRing position={[0, 0.3, 0.05]} radius={0.36} rotation={[0, 0, 0]} t={eventT(p, 0.22, 0.14) ?? 0} color={accentHot} />
                </group>

                {/* 电影摄影机 */}
                <group position={[0.38, 0.06, 0.05]}>
                  {/* 轨道车 */}
                  <mesh geometry={VG_DOLLY} position={[0, 0.14, 0]} castShadow receiveShadow>
                    <meshPhysicalMaterial color="#101A2B" metalness={0.9} roughness={0.3} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.26, 0.26)} clearcoat={0.42} envMapIntensity={1.68} />
                  </mesh>
                  {[-0.36, 0.36].map((x) =>
                    [-0.58, 0.58].map((z) => (
                      <mesh key={`${x}${z}`} position={[x, 0.11, z]} rotation={[0, 0, Math.PI / 2]} castShadow>
                        <cylinderGeometry args={[0.11, 0.11, 0.08, 20]} />
                        <meshPhysicalMaterial color="#222D42" metalness={0.86} roughness={0.3} clearcoat={0.35} envMapIntensity={1.6} />
                      </mesh>
                    )),
                  )}
                  {/* 机身高光质感 */}
                  <mesh geometry={VG_CAM_BODY} position={[0, 0.82, 0]} castShadow receiveShadow>
                    <meshPhysicalMaterial color="#1A2638" metalness={0.94} roughness={0.24} normalMap={pbr.aluN} normalScale={new THREE.Vector2(0.22, 0.22)} clearcoat={0.55} clearcoatRoughness={0.12} envMapIntensity={1.82} emissive={accent} emissiveIntensity={0.012 + rec * 0.04} />
                  </mesh>
                  {/* 镜头筒与遮光斗（朝向左侧提示台） */}
                  <mesh position={[-0.66, 0.84, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
                    <cylinderGeometry args={[0.21, 0.24, 0.32, 28]} />
                    <meshPhysicalMaterial color="#1A2638" metalness={0.94} roughness={0.22} clearcoat={0.5} envMapIntensity={1.82} />
                  </mesh>
                  <mesh position={[-0.9 - focus * 0.05, 0.84, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
                    <cylinderGeometry args={[0.17, 0.19, 0.24, 28]} />
                    <meshPhysicalMaterial color="#0F1826" metalness={0.92} roughness={0.2} clearcoat={0.55} envMapIntensity={1.8} />
                  </mesh>
                  <group position={[-0.74, 0.84, 0]} rotation={[focus * 1.1, Math.PI / 2, 0]}>
                    <mesh>
                      <torusGeometry args={[0.255, 0.026, 8, 36]} />
                      <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} clearcoat={0.4} envMapIntensity={1.9} />
                    </mesh>
                    <InstBatch
                      geometry={UNIT_BOX}
                      items={Array.from({ length: 10 }, (_, i) => {
                        const a = (i / 10) * Math.PI * 2;
                        return { p: [Math.cos(a) * 0.255, Math.sin(a) * 0.255, 0], r: [0, 0, a], s: [0.03, 0.05, 0.06], c: GOLD };
                      })}
                      metalness={0.96}
                      roughness={0.22}
                    />
                  </group>
                  <mesh geometry={VG_CAM_MATTE} position={[-1.1, 0.84, 0]} castShadow>
                    <meshPhysicalMaterial color="#0D1626" metalness={0.9} roughness={0.28} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.22, 0.22)} clearcoat={0.45} envMapIntensity={1.7} />
                  </mesh>
                  <mesh position={[-1.255, 0.84, 0]} rotation={[0, 0, 0]}>
                    <planeGeometry args={[0.34, 0.36]} />
                    <meshBasicMaterial color={accentHot} transparent opacity={0.06 + rec * 0.34} blending={THREE.AdditiveBlending} depthWrite={false} />
                  </mesh>
                  {/* 顶部提手 */}
                  {[-0.28, 0.28].map((x) => (
                    <mesh key={x} position={[x, 1.24, 0]} castShadow>
                      <cylinderGeometry args={[0.03, 0.03, 0.16, 12]} />
                      <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.26} clearcoat={0.4} envMapIntensity={1.78} />
                    </mesh>
                  ))}
                  <mesh geometry={VG_CAM_HANDLE} position={[0, 1.34, 0]} castShadow>
                    <meshPhysicalMaterial color="#101A2B" metalness={0.9} roughness={0.32} normalMap={pbr.plasticN} normalScale={new THREE.Vector2(0.2, 0.2)} clearcoat={0.35} envMapIntensity={1.5} />
                  </mesh>
                  {/* 侧屏与录制灯 */}
                  <mesh geometry={VG_CAM_SIDE} position={[0.22, 0.86, 0.335]} castShadow>
                    <meshPhysicalMaterial color="#0A1320" metalness={0.84} roughness={0.22} clearcoat={0.62} envMapIntensity={1.7} emissive={accent2} emissiveIntensity={0.06 + rec * 0.3} />
                  </mesh>
                  <mesh position={[0.22, 0.86, 0.352]}>
                    <planeGeometry args={[0.3, 0.14]} />
                    <meshBasicMaterial color={accent2} transparent opacity={0.12 + rec * 0.55} blending={THREE.AdditiveBlending} depthWrite={false} />
                  </mesh>
                  <mesh position={[-0.3, 1.1, 0.335]}>
                    <sphereGeometry args={[0.035, 12, 8]} />
                    <meshStandardMaterial color={rec > 0.3 ? "#FF5D7A" : "#5A2A38"} emissive="#FF5D7A" emissiveIntensity={0.3 + rec * 1.8} metalness={0.3} roughness={0.26} />
                  </mesh>
                  {/* 胶片输出口 */}
                  <mesh position={[0.6, 0.74, 0.08]}>
                    <boxGeometry args={[0.06, 0.24, 0.3]} />
                    <meshBasicMaterial color="#02040A" />
                  </mesh>
                  <mesh position={[0.635, 0.74, 0.08]} rotation={[0, 0, 0]}>
                    <planeGeometry args={[0.24, 0.02]} />
                    <meshBasicMaterial color={accent} transparent opacity={0.25 + open * 0.65} blending={THREE.AdditiveBlending} depthWrite={false} />
                  </mesh>
                </group>

                {/* 提示词射入镜头的光束 */}
                <Beam from={[-1.52, 0.46, 0.0]} to={[-0.92, 0.9, 0.05]} rTop={0.02} rBottom={0.13} color={accentHot} opacity={(inject ?? 0) * 0.3} segments={16} />
                <Stream frame={frame} from={[-1.5, 0.46, 0.0]} to={[-0.94, 0.9, 0.05]} count={16} color={accentHot} speed={0.03} spread={0.08} size={0.03} arc={0.14} opacity={0.75 * (inject ?? 0)} />
                {inject !== null ? (
                  <mesh position={[-1.5 + inject * 0.56, 0.46 + inject * 0.44 + Math.sin(inject * Math.PI) * 0.16, 0.02 + inject * 0.03]} rotation={[inject * 3, inject * 2, 0]}>
                    <sphereGeometry args={[0.06, 16, 12]} />
                    <meshStandardMaterial color={accentHot} emissive={accent} emissiveIntensity={1.8} metalness={0.3} roughness={0.24} />
                  </mesh>
                ) : null}

                {/* 胶片帧：从机身输出口逐一吐出并排成一条胶片 */}
                {Array.from({ length: 5 }, (_, i) => {
                  const born = 0.34 + i * 0.07;
                  const g = clamp01((p - born) / 0.13);
                  if (g <= 0.001) return null;
                  const t = i / 4;
                  const rest: [number, number, number] = [1.22 + i * 0.2, 0.84 + 0.1 * Math.sin(t * Math.PI) - 0.24 * t, 0.06 + 0.26 * t];
                  const pos = lerp3([1.0, 0.76, 0.08], rest, ease(g));
                  const lit = seg(p, born + 0.08, born + 0.16);
                  const col = VG_COLORS[i % 3];
                  return (
                    <group key={i} position={pos} rotation={[0, -0.24 - 0.34 * t, 0.1 * (1 - g)]} scale={0.45 + g * 0.55}>
                      <mesh geometry={VG_FILM_FRAME} castShadow>
                        <meshPhysicalMaterial color="#0E1727" metalness={0.92} roughness={0.28} clearcoat={0.45} envMapIntensity={1.68} emissive={col} emissiveIntensity={0.06 + lit * 0.34} />
                      </mesh>
                      <mesh position={[0, 0, 0.022]}>
                        <planeGeometry args={[0.27, 0.18]} />
                        <meshBasicMaterial color={col} transparent opacity={0.1 + lit * 0.72} blending={THREE.AdditiveBlending} depthWrite={false} />
                      </mesh>
                      {[-0.04, 0.04].map((y) => (
                        <mesh key={y} position={[0, y, 0.024]}>
                          <planeGeometry args={[0.2, 0.018]} />
                          <meshBasicMaterial color={accentHot} transparent opacity={lit * 0.6} blending={THREE.AdditiveBlending} depthWrite={false} />
                        </mesh>
                      ))}
                    </group>
                  );
                })}
                <PulseRing position={[-1.0, 0.84, 0.1]} radius={0.4} rotation={[0, Math.PI / 2, 0]} t={eventT(p, 0.44, 0.16) ?? 0} color={accentHot} />
                <Dust frame={frame} count={48} radius={3.0} yTop={3.2} yBottom={-0.1} color={accentHot} size={0.015} opacity={0.3} />
              </group>
            );
          })()}
        </group>
      ) : null}

      {/* ================= v1 提示词就是分镜 ================= */}
      {v === 1 ? (
        <group>
          <mesh geometry={VG_BENCH} position={[0, 0.0, 0]} receiveShadow castShadow>
            <meshPhysicalMaterial color="#0A1220" metalness={0.92} roughness={0.34} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.4, 0.4)} clearcoat={0.3} envMapIntensity={1.62} />
          </mesh>
          {[-1.86, 1.86].map((x) => (
            <group key={x}>
              <mesh position={[x, 0.7, 0.04]} castShadow>
                <cylinderGeometry args={[0.055, 0.065, 1.28, 20]} />
                <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.26} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.2, 0.2)} clearcoat={0.4} envMapIntensity={1.78} />
              </mesh>
              <mesh position={[x, 0.08, 0.04]} castShadow receiveShadow>
                <cylinderGeometry args={[0.16, 0.2, 0.12, 24]} />
                <meshPhysicalMaterial color={DARK} metalness={0.9} roughness={0.3} clearcoat={0.42} envMapIntensity={1.68} />
              </mesh>
            </group>
          ))}
          <mesh geometry={VG_GANTRY_BEAM} position={[0, 1.4, 0.04]} castShadow>
            <meshPhysicalMaterial color="#101A2B" metalness={0.92} roughness={0.28} normalMap={pbr.aluN} normalScale={new THREE.Vector2(0.24, 0.24)} clearcoat={0.44} envMapIntensity={1.7} />
          </mesh>
          <mesh position={[0, 1.35, 0.1]}>
            <boxGeometry args={[3.8, 0.014, 0.02]} />
            <meshBasicMaterial color={accent} transparent opacity={0.3} blending={THREE.AdditiveBlending} depthWrite={false} />
          </mesh>

          {/* 四张分镜卡：被盖章后依次点亮 */}
          {[-1.35, -0.45, 0.45, 1.35].map((x, i) => {
            const win = 0.13 + i * 0.2;
            const pressT = eventT(p, win, 0.1);
            const press = pressT === null ? 0 : Math.sin(pressT * Math.PI);
            const lit = seg(p, 0.15 + i * 0.2, 0.24 + i * 0.2);
            const col = VG_COLORS[i % 3];
            return (
              <group key={x} position={[x, 0.06, 0]}>
                <mesh geometry={VG_ST_BASE} position={[0, 0.025, 0]} castShadow receiveShadow>
                  <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.26, 0.26)} clearcoat={0.35} envMapIntensity={1.75} />
                </mesh>
                <mesh position={[0, 0.14, 0]} castShadow>
                  <cylinderGeometry args={[0.03, 0.035, 0.2, 12]} />
                  <meshPhysicalMaterial color={DARK} metalness={0.9} roughness={0.28} clearcoat={0.44} envMapIntensity={1.68} />
                </mesh>
                <mesh geometry={VG_ST_CLAMP} position={[0, 0.235, 0]} castShadow>
                  <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} clearcoat={0.4} envMapIntensity={1.9} />
                </mesh>
                <group position={[0, 0.52 - press * 0.05, 0]} rotation={[-0.08 - press * 0.07, 0, 0]}>
                  <mesh geometry={VG_STORY_CARD} castShadow>
                    <meshPhysicalMaterial color="#0F1929" metalness={0.72} roughness={0.24} clearcoat={0.68} envMapIntensity={1.66} emissive={col} emissiveIntensity={0.05 + lit * 0.24 + press * 0.3} />
                  </mesh>
                  {/* 分镜边框 */}
                  <mesh position={[0, 0, 0.028]}>
                    <planeGeometry args={[0.5, 0.36]} />
                    <meshBasicMaterial color={col} transparent opacity={0.1 + lit * 0.5} blending={THREE.AdditiveBlending} depthWrite={false} />
                  </mesh>
                  {/* 四种元素图标：主体 / 运动 / 镜头 / 光线 */}
                  {i === 0 ? (
                    <group position={[0, 0, 0.036]}>
                      <mesh position={[0, 0.06, 0]}>
                        <sphereGeometry args={[0.075, 18, 12]} />
                        <meshStandardMaterial color={accentHot} emissive={col} emissiveIntensity={0.3 + lit * 2.0} metalness={0.3} roughness={0.3} />
                      </mesh>
                      <mesh position={[0, -0.075, 0]}>
                        <boxGeometry args={[0.22, 0.1, 0.02]} />
                        <meshStandardMaterial color={accentHot} emissive={col} emissiveIntensity={0.3 + lit * 1.8} metalness={0.3} roughness={0.3} />
                      </mesh>
                    </group>
                  ) : null}
                  {i === 1 ? (
                    <group position={[0, 0, 0.036]}>
                      <mesh position={[0.02, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
                        <coneGeometry args={[0.08, 0.22, 3]} />
                        <meshStandardMaterial color={accentHot} emissive={col} emissiveIntensity={0.3 + lit * 2.0} metalness={0.3} roughness={0.3} />
                      </mesh>
                      {[-0.12, 0].map((y) => (
                        <mesh key={y} position={[-0.12, y, 0]}>
                          <boxGeometry args={[0.16, 0.024, 0.02]} />
                          <meshStandardMaterial color={accentHot} emissive={col} emissiveIntensity={0.3 + lit * 1.8} metalness={0.3} roughness={0.3} />
                        </mesh>
                      ))}
                    </group>
                  ) : null}
                  {i === 2 ? (
                    <group position={[0, 0, 0.036]}>
                      <mesh position={[0.03, 0, 0]}>
                        <boxGeometry args={[0.22, 0.14, 0.03]} />
                        <meshStandardMaterial color={accentHot} emissive={col} emissiveIntensity={0.3 + lit * 2.0} metalness={0.3} roughness={0.3} />
                      </mesh>
                      <mesh position={[-0.13, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
                        <cylinderGeometry args={[0.07, 0.06, 0.08, 18]} />
                        <meshStandardMaterial color={accentHot} emissive={col} emissiveIntensity={0.3 + lit * 1.8} metalness={0.3} roughness={0.3} />
                      </mesh>
                      <mesh position={[0.08, 0.1, 0]}>
                        <boxGeometry args={[0.1, 0.05, 0.03]} />
                        <meshStandardMaterial color={accentHot} emissive={col} emissiveIntensity={0.3 + lit * 1.8} metalness={0.3} roughness={0.3} />
                      </mesh>
                    </group>
                  ) : null}
                  {i === 3 ? (
                    <group position={[0, 0, 0.036]}>
                      <mesh>
                        <sphereGeometry args={[0.07, 18, 12]} />
                        <meshStandardMaterial color={accentHot} emissive={col} emissiveIntensity={0.3 + lit * 2.0} metalness={0.3} roughness={0.3} />
                      </mesh>
                      {[0, 1, 2, 3, 4, 5].map((k) => {
                        const a = (k / 6) * Math.PI * 2;
                        return (
                          <mesh key={k} position={[Math.cos(a) * 0.13, Math.sin(a) * 0.13, 0]} rotation={[0, 0, a]}>
                            <boxGeometry args={[0.08, 0.02, 0.02]} />
                            <meshStandardMaterial color={accentHot} emissive={col} emissiveIntensity={0.3 + lit * 1.8} metalness={0.3} roughness={0.3} />
                          </mesh>
                        );
                      })}
                    </group>
                  ) : null}
                </group>
                <PulseRing position={[x, 0.52, 0.14]} radius={0.44} rotation={[0, 0, 0]} t={eventT(p, win + 0.02, 0.12) ?? 0} color={col} />
              </group>
            );
          })}

          {/* 导轨上的盖章打印头：每到一张卡停顿、下压、盖章 */}
          {(() => {
            const x =
              -1.86 +
              0.51 * seg(p, 0.05, 0.11) +
              0.9 * seg(p, 0.25, 0.31) +
              0.9 * seg(p, 0.45, 0.51) +
              0.9 * seg(p, 0.65, 0.71);
            const pressWin = [0.13, 0.33, 0.53, 0.73].reduce((acc, w) => {
              const t = eventT(p, w, 0.1);
              return Math.max(acc, t === null ? 0 : Math.sin(t * Math.PI));
            }, 0);
            return (
              <group position={[x, 1.3, 0.04]}>
                <mesh geometry={VG_CARRIAGE} castShadow>
                  <meshPhysicalMaterial color="#101A2B" metalness={0.9} roughness={0.28} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.22, 0.22)} clearcoat={0.46} envMapIntensity={1.7} emissive={accent} emissiveIntensity={0.05 + pressWin * 0.24} />
                </mesh>
                <mesh position={[0, -0.16, 0]} castShadow>
                  <cylinderGeometry args={[0.035, 0.035, 0.24, 14]} />
                  <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} clearcoat={0.4} envMapIntensity={1.9} />
                </mesh>
                <mesh geometry={VG_STAMP_HEAD} position={[0, -0.3 - pressWin * 0.07, 0]} castShadow>
                  <meshPhysicalMaterial color={STEEL} metalness={0.95} roughness={0.24} clearcoat={0.42} envMapIntensity={1.84} emissive={accentHot} emissiveIntensity={0.08 + pressWin * 0.5} />
                </mesh>
                <mesh position={[0.12, 0.04, 0.13]}>
                  <sphereGeometry args={[0.026, 10, 8]} />
                  <meshStandardMaterial color={accentHot} emissive={accent} emissiveIntensity={1.6} metalness={0.3} roughness={0.24} />
                </mesh>
              </group>
            );
          })()}
          <Dust frame={frame} count={46} radius={3.0} yTop={3.0} yBottom={-0.1} color={accentHot} size={0.015} opacity={0.28} />
        </group>
      ) : null}

      {/* ================= v2 时间一致性胶片微距 ================= */}
      {v === 2 ? (
        <group>
          {(() => {
            const scanX = lerp(-1.42, 1.42, seg(p, 0.12, 0.68));
            const scanning = p > 0.1 && p < 0.74;
            const lock = seg(p, 0.74, 0.86);
            return (
              <group>
                {/* 胶片底带与齿孔 */}
                <mesh geometry={VG_STRIP_BACK} position={[0, 0.95, -0.05]} castShadow receiveShadow>
                  <meshPhysicalMaterial color="#18263C" metalness={0.55} roughness={0.4} normalMap={pbr.plasticN} normalScale={new THREE.Vector2(0.22, 0.22)} clearcoat={0.38} envMapIntensity={1.58} />
                </mesh>
                <InstBatch
                  geometry={UNIT_BOX}
                  items={Array.from({ length: 24 }, (_, i) => ({
                    p: [-1.32 + i * 0.115, i % 2 === 0 ? 1.31 : 0.59, -0.02],
                    s: [0.045, 0.05, 0.02],
                    c: "#0B0F1A",
                  }))}
                  metalness={0.4}
                  roughness={0.5}
                />
                {/* 三格画面：扫描前略有变形，扫描后完全一致 */}
                {[-0.82, 0, 0.82].map((x, i) => {
                  const lit = clamp01((scanX + 0.26 - x) / 0.52);
                  const col = VG_COLORS[i % 3];
                  const morph = 1 - lit;
                  return (
                    <group key={x} position={[x, 0.95, 0.01]}>
                      <mesh geometry={VG_STRIP_CELL} castShadow>
                        <meshPhysicalMaterial color="#14223A" metalness={0.86} roughness={0.24} clearcoat={0.6} envMapIntensity={1.74} emissive={col} emissiveIntensity={0.03 + lit * 0.18} />
                      </mesh>
                      <mesh position={[0, 0, 0.026]}>
                        <planeGeometry args={[0.62, 0.44]} />
                        <meshPhysicalMaterial color="#0A1422" metalness={0.3} roughness={0.1} clearcoat={1} envMapIntensity={1.1} />
                      </mesh>
                      {/* 同一人物：头、肩、眼，三格在锁定后完全相同 */}
                      <group position={[morph * 0.035 * (i - 1), 0, 0.036]}>
                        <mesh position={[0, 0.07, 0.02]}>
                          <sphereGeometry args={[0.1, 20, 14]} />
                          <meshStandardMaterial color="#7E93B2" emissive={lit > 0.5 ? accent2 : "#FFB86B"} emissiveIntensity={0.04 + lit * 0.14} metalness={0.3} roughness={0.42} />
                        </mesh>
                        <mesh position={[0, -0.085, 0.012]}>
                          <boxGeometry args={[0.26, 0.12, 0.05]} />
                          <meshStandardMaterial color="#26405E" emissive={accent2} emissiveIntensity={0.08 + lit * 0.24} metalness={0.5} roughness={0.34} />
                        </mesh>
                        {[-1, 1].map((s) => (
                          <mesh key={s} position={[s * (0.042 + morph * 0.018 * (i % 2 === 0 ? 1 : -1)), 0.092, 0.128]}>
                            <sphereGeometry args={[0.02, 10, 8]} />
                            <meshStandardMaterial color="#0B1422" emissive={accent2} emissiveIntensity={0.2 + lit * 0.9} metalness={0.4} roughness={0.3} />
                          </mesh>
                        ))}
                        <mesh position={[morph * 0.02, 0.01, 0.12]}>
                          <boxGeometry args={[0.06, 0.014, 0.014]} />
                          <meshStandardMaterial color="#0B1422" emissive={accent2} emissiveIntensity={0.15 + lit * 0.7} metalness={0.4} roughness={0.3} />
                        </mesh>
                      </group>
                      <mesh position={[0, -0.215, 0.03]}>
                        <planeGeometry args={[0.42, 0.02]} />
                        <meshBasicMaterial color={col} transparent opacity={0.2 + lit * 0.7} blending={THREE.AdditiveBlending} depthWrite={false} />
                      </mesh>
                      {/* 每格顶部状态灯：琥珀 → 青色（一致锁定） */}
                      <mesh position={[0, 0.29, 0.03]}>
                        <sphereGeometry args={[0.032, 12, 8]} />
                        <meshStandardMaterial color={lit > 0.6 ? accent2 : "#FFB86B"} emissive={lit > 0.6 ? accent2 : "#FFB86B"} emissiveIntensity={0.9 + lit * 1.0} metalness={0.3} roughness={0.28} />
                      </mesh>
                    </group>
                  );
                })}
                {/* 顶部扫描导轨与滑动扫描头 */}
                <mesh geometry={VG_SCAN_RAIL} position={[0, 1.43, 0.0]} castShadow>
                  <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.26} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.22, 0.22)} clearcoat={0.4} envMapIntensity={1.78} />
                </mesh>
                {[-1.32, 1.32].map((x) => (
                  <mesh key={x} position={[x, 1.43, 0]} castShadow>
                    <cylinderGeometry args={[0.07, 0.08, 0.1, 18]} />
                    <meshPhysicalMaterial color={DARK} metalness={0.9} roughness={0.28} clearcoat={0.44} envMapIntensity={1.68} />
                  </mesh>
                ))}
                <group position={[scanX, 1.43, 0.02]}>
                  <mesh geometry={VG_SCAN_HEAD} castShadow>
                    <meshPhysicalMaterial color="#101A2B" metalness={0.9} roughness={0.26} clearcoat={0.5} envMapIntensity={1.72} emissive={accent2} emissiveIntensity={0.12 + (scanning ? 0.32 : 0)} />
                  </mesh>
                  <mesh position={[0, 0.095, 0]}>
                    <boxGeometry args={[0.1, 0.016, 0.1]} />
                    <meshBasicMaterial color={accentHot} transparent opacity={0.75} blending={THREE.AdditiveBlending} depthWrite={false} />
                  </mesh>
                  {scanning ? (
                    <>
                      <mesh position={[0, -0.42, 0.03]}>
                        <planeGeometry args={[0.035, 0.62]} />
                        <meshBasicMaterial color={accentHot} transparent opacity={0.55} blending={THREE.AdditiveBlending} depthWrite={false} />
                      </mesh>
                      <mesh position={[0, -0.42, 0.025]}>
                        <planeGeometry args={[0.16, 0.62]} />
                        <meshBasicMaterial color={accent2} transparent opacity={0.16} blending={THREE.AdditiveBlending} depthWrite={false} />
                      </mesh>
                    </>
                  ) : null}
                </group>
                {/* 一致性锁扣：扫描结束后夹紧中心画格 */}
                {[-1, 1].map((s) => (
                  <mesh key={s} geometry={VG_CLAMP} position={[s * lerp(0.55, 0.4, lock), 1.26, 0.03]} castShadow>
                    <meshPhysicalMaterial color={lock > 0.6 ? accent2 : STEEL} metalness={0.94} roughness={0.24} clearcoat={0.45} envMapIntensity={1.8} emissive={accent2} emissiveIntensity={lock * 0.6} />
                  </mesh>
                ))}
                <PulseRing position={[0, 0.95, 0.1]} radius={0.44} rotation={[0, 0, 0]} t={eventT(p, 0.76, 0.16) ?? 0} color={accent2} />
                <Dust frame={frame} count={34} radius={1.8} yTop={1.7} yBottom={0.1} color={accentHot} size={0.012} opacity={0.26} />
              </group>
            );
          })()}
        </group>
      ) : null}

      {/* ================= v3 音画同步特写 ================= */}
      {v === 3 ? (
        <group>
          {(() => {
            const speak = seg(p, 0.1, 0.16) * (1 - seg(p, 0.7, 0.78));
            const mouth = speak * (0.5 + 0.5 * Math.sin(p * 46));
            const sync = seg(p, 0.72, 0.86);
            const horn = seg(p, 0.04, 0.18);
            return (
              <group>
                {/* 底部机加工小台 */}
                <mesh position={[0, -0.02, 0.1]} receiveShadow castShadow>
                  <cylinderGeometry args={[1.05, 1.1, 0.1, 48]} />
                  <meshPhysicalMaterial color="#0A1220" metalness={0.92} roughness={0.34} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.36, 0.36)} clearcoat={0.3} envMapIntensity={1.6} />
                </mesh>
                <mesh position={[0, 0.036, 0.1]} rotation={[Math.PI / 2, 0, 0]}>
                  <torusGeometry args={[0.86, 0.008, 6, 60]} />
                  <meshBasicMaterial color={accent} transparent opacity={0.24 + sync * 0.4} blending={THREE.AdditiveBlending} depthWrite={false} />
                </mesh>
                {/* 左侧：带对白的画格 */}
                <group position={[-0.36, 0.06, 0]}>
                  <mesh position={[0, 0.05, 0]} castShadow receiveShadow>
                    <cylinderGeometry args={[0.16, 0.2, 0.08, 24]} />
                    <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.26, 0.26)} clearcoat={0.35} envMapIntensity={1.75} />
                  </mesh>
                  <mesh position={[0, 0.18, 0]}>
                    <cylinderGeometry args={[0.03, 0.035, 0.2, 12]} />
                    <meshPhysicalMaterial color={DARK} metalness={0.9} roughness={0.28} clearcoat={0.44} envMapIntensity={1.68} />
                  </mesh>
                  <group position={[0, 0.9, 0]} rotation={[-0.06, 0.12, 0]}>
                    <mesh geometry={VG_SND_FRAME} castShadow>
                      <meshPhysicalMaterial color="#0F1929" metalness={0.86} roughness={0.24} clearcoat={0.6} envMapIntensity={1.7} emissive={accent} emissiveIntensity={0.06 + speak * 0.16} />
                    </mesh>
                    <mesh position={[0, 0, 0.026]}>
                      <planeGeometry args={[0.48, 0.4]} />
                      <meshPhysicalMaterial color="#07101C" metalness={0.3} roughness={0.09} clearcoat={1} envMapIntensity={1.1} />
                    </mesh>
                    {/* 说话的人：头部、双眼、可开合的下颌 */}
                    <mesh position={[0, 0.07, 0.04]}>
                      <sphereGeometry args={[0.105, 22, 16]} />
                      <meshStandardMaterial color="#586E92" emissive={accentHot} emissiveIntensity={0.025 + speak * 0.03} metalness={0.3} roughness={0.46} />
                    </mesh>
                    {[-1, 1].map((s) => (
                      <mesh key={s} position={[s * 0.04, 0.1, 0.146]}>
                        <sphereGeometry args={[0.019, 10, 8]} />
                        <meshStandardMaterial color="#0B1422" emissive={accent2} emissiveIntensity={0.3 + speak * 0.6} metalness={0.4} roughness={0.3} />
                      </mesh>
                    ))}
                    {/* 口腔内膛与下颌 */}
                    <mesh position={[0, 0.034, 0.147]}>
                      <planeGeometry args={[0.085, 0.034 + mouth * 0.05]} />
                      <meshBasicMaterial color={accentHot} transparent opacity={0.42 + mouth * 0.52} blending={THREE.AdditiveBlending} depthWrite={false} />
                    </mesh>
                    <mesh position={[0, 0.022 - mouth * 0.036, 0.152]}>
                      <boxGeometry args={[0.095, 0.024, 0.028]} />
                      <meshStandardMaterial color="#3F5478" emissive={accentHot} emissiveIntensity={0.03 + speak * 0.04} metalness={0.3} roughness={0.46} />
                    </mesh>
                    <mesh position={[0, 0.05, 0.152]}>
                      <boxGeometry args={[0.095, 0.02, 0.028]} />
                      <meshStandardMaterial color="#3F5478" emissive={accentHot} emissiveIntensity={0.03 + speak * 0.04} metalness={0.3} roughness={0.46} />
                    </mesh>
                    {/* 声波从嘴部向右扩散 */}
                    <mesh position={[0.2, -0.02, 0.06]}>
                      <planeGeometry args={[0.2, 0.34]} />
                      <meshBasicMaterial color={accent} transparent opacity={speak * 0.22} blending={THREE.AdditiveBlending} depthWrite={false} />
                    </mesh>
                  </group>
                  <PulseRing position={[0.08, 0.88, 0.12]} radius={0.36} rotation={[0, 0, 0]} t={eventT(p, 0.08, 0.14) ?? 0} color={accent} />
                </group>

                {/* 右侧：声学号角（把生成的声音送出来） */}
                <group position={[0.42, 0.06, 0.08]}>
                  <mesh position={[0.16, 0.05, 0]} castShadow receiveShadow>
                    <cylinderGeometry args={[0.18, 0.22, 0.08, 26]} />
                    <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.26, 0.26)} clearcoat={0.35} envMapIntensity={1.75} />
                  </mesh>
                  <mesh position={[0.16, 0.36, 0]} castShadow>
                    <cylinderGeometry args={[0.04, 0.05, 0.56, 14]} />
                    <meshPhysicalMaterial color={DARK} metalness={0.92} roughness={0.26} clearcoat={0.45} envMapIntensity={1.72} />
                  </mesh>
                  {/* 号角本体：开口朝左指向画格 */}
                  <group position={[0.08, 0.78, 0]} rotation={[0, 0, -Math.PI / 2]}>
                    <mesh castShadow>
                      <coneGeometry args={[0.28, 0.4, 28, 1, true]} />
                      <meshPhysicalMaterial color="#B8C4D8" metalness={0.96} roughness={0.22} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.14, 0.14)} clearcoat={0.45} envMapIntensity={1.92} side={THREE.DoubleSide} emissive={accent2} emissiveIntensity={0.04 + horn * 0.12} />
                    </mesh>
                    <mesh position={[0, 0.21, 0]} rotation={[0, 0, 0]}>
                      <cylinderGeometry args={[0.085, 0.12, 0.2, 20]} />
                      <meshPhysicalMaterial color="#101A2B" metalness={0.92} roughness={0.26} clearcoat={0.45} envMapIntensity={1.72} />
                    </mesh>
                  </group>
                  {/* 号角口金圈与内芯辉光 */}
                  <mesh position={[-0.1, 0.78, 0]} rotation={[0, Math.PI / 2, 0]}>
                    <torusGeometry args={[0.275, 0.024, 8, 40]} />
                    <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} clearcoat={0.4} envMapIntensity={1.9} />
                  </mesh>
                  <mesh position={[-0.06, 0.78, 0]} rotation={[0, 0, -Math.PI / 2]}>
                    <circleGeometry args={[0.12, 24]} />
                    <meshBasicMaterial color={accent2} transparent opacity={0.12 + horn * 0.55} blending={THREE.AdditiveBlending} depthWrite={false} />
                  </mesh>
                  <mesh geometry={VG_DRIVER} position={[0.32, 0.78, 0]} castShadow>
                    <meshPhysicalMaterial color="#131E30" metalness={0.92} roughness={0.26} clearcoat={0.45} envMapIntensity={1.72} />
                  </mesh>
                  <mesh position={[0.41, 0.78, 0]}>
                    <boxGeometry args={[0.03, 0.12, 0.03]} />
                    <meshBasicMaterial color={accent2} transparent opacity={0.3 + horn * 0.5} blending={THREE.AdditiveBlending} depthWrite={false} />
                  </mesh>
                  <PulseRing position={[-0.1, 0.78, 0]} radius={0.3} rotation={[0, 0, Math.PI / 2]} t={eventT(p, 0.78, 0.16) ?? 0} color={accent2} />
                </group>

                {/* 前景：随语音起伏的实体波形条 */}
                <group position={[0, 0.06, 0.46]}>
                  <mesh geometry={VG_BAR_RAIL} position={[0, 0.03, 0]} castShadow receiveShadow>
                    <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.26, 0.26)} clearcoat={0.35} envMapIntensity={1.75} />
                  </mesh>
                  {Array.from({ length: 7 }, (_, i) => {
                    const env = seg(p, 0.1 + i * 0.05, 0.16 + i * 0.05) * (1 - seg(p, 0.7, 0.8));
                    const h = 0.08 + env * (0.24 + 0.3 * (0.5 + 0.5 * Math.sin(p * 42 + i * 1.15)));
                    const col = VG_COLORS[i % 3];
                    return (
                      <mesh key={i} geometry={VG_BAR} position={[-0.48 + i * 0.16, 0.065 + h / 2, 0]} scale={[1, h, 1]} castShadow>
                        <meshStandardMaterial color={col} emissive={col} emissiveIntensity={0.32 + env * 0.72} metalness={0.4} roughness={0.3} />
                      </mesh>
                    );
                  })}
                </group>

                {/* 同步锁：画格与号角在同一条时间线上亮起 */}
                <mesh position={[0.02, 0.94, 0.2]} visible={sync > 0.01}>
                  <boxGeometry args={[0.62 * sync, 0.03, 0.03]} />
                  <meshBasicMaterial color={accentHot} transparent opacity={0.8 * sync} blending={THREE.AdditiveBlending} depthWrite={false} />
                </mesh>
                <Beam from={[0.05, 0.86, 0.16]} to={[0.34, 0.84, 0.16]} rTop={0.02} rBottom={0.05} color={accent2} opacity={sync * 0.2} segments={10} />
                <Dust frame={frame} count={34} radius={1.7} yTop={1.4} yBottom={0.05} color={accentHot} size={0.012} opacity={0.26} />
              </group>
            );
          })()}
        </group>
      ) : null}

      {/* ================= v4 创作成本塌缩（产线俯视） ================= */}
      {v === 4 ? (
        <group>
          {(() => {
            const power = seg(p, 0.04, 0.18);
            return (
              <group>
                <VgDeck pbr={pbr} accent={accent} />
                {/* 左侧：提示词生成机 */}
                <group position={[-1.78, 0.06, 0.12]}>
                  <mesh geometry={VG_GEN_BOX} position={[0, 0.4, 0]} castShadow receiveShadow>
                    <meshPhysicalMaterial color="#1A2840" metalness={0.92} roughness={0.28} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.26, 0.26)} clearcoat={0.44} envMapIntensity={1.76} emissive={accent} emissiveIntensity={0.02 + power * 0.08} />
                  </mesh>
                  {[-0.2, 0.2].map((z) => (
                    <mesh key={z} position={[0, 0.83, z]} castShadow>
                      <boxGeometry args={[0.5, 0.07, 0.16]} />
                      <meshPhysicalMaterial color="#2A3F60" metalness={0.9} roughness={0.26} clearcoat={0.45} envMapIntensity={1.78} />
                    </mesh>
                  ))}
                  {[-0.22, 0, 0.22].map((z) => (
                    <mesh key={z} position={[0, 0.868, z]}>
                      <boxGeometry args={[0.42, 0.014, 0.06]} />
                      <meshBasicMaterial color={accent} transparent opacity={0.22 + power * 0.62} blending={THREE.AdditiveBlending} depthWrite={false} />
                    </mesh>
                  ))}
                  <mesh position={[0.33, 0.52, 0]}>
                    <boxGeometry args={[0.02, 0.2, 0.44]} />
                    <meshBasicMaterial color="#02040A" />
                  </mesh>
                  <mesh position={[0.342, 0.52, 0]}>
                    <planeGeometry args={[0.02, 0.36]} />
                    <meshBasicMaterial color={accentHot} transparent opacity={0.15 + power * 0.7} blending={THREE.AdditiveBlending} depthWrite={false} />
                  </mesh>
                  <mesh position={[0, 0.84, 0.24]}>
                    <sphereGeometry args={[0.045, 14, 10]} />
                    <meshStandardMaterial color={accentHot} emissive={accent} emissiveIntensity={0.4 + power * 1.7} metalness={0.3} roughness={0.26} />
                  </mesh>
                  {/* 顶部插着的提示词卡 */}
                  <mesh position={[0, 0.9, -0.18]} rotation={[-0.45, 0.2, 0]} castShadow>
                    <boxGeometry args={[0.34, 0.02, 0.24]} />
                    <meshPhysicalMaterial color="#F2ECDD" metalness={0.05} roughness={0.6} clearcoat={0.2} envMapIntensity={1.1} />
                  </mesh>
                  <PulseRing position={[0, 0.1, 0]} radius={0.52} t={eventT(p, 0.06, 0.14) ?? 0} color={accent} />
                </group>

                {/* 传送带 */}
                <group position={[0.0, 0.06, 0.12]}>
                  <mesh geometry={VG_BELT} position={[0, 0.5, 0]} castShadow receiveShadow>
                    <meshPhysicalMaterial color="#22344F" metalness={0.5} roughness={0.46} normalMap={pbr.plasticN} normalScale={new THREE.Vector2(0.3, 0.3)} clearcoat={0.4} envMapIntensity={1.66} emissive={accent} emissiveIntensity={0.03 + power * 0.06} />
                  </mesh>
                  {[-0.33, 0.33].map((z) => (
                    <mesh key={z} geometry={VG_BELT_RAIL} position={[0, 0.56, z]} castShadow>
                      <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.26} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.22, 0.22)} clearcoat={0.4} envMapIntensity={1.78} />
                    </mesh>
                  ))}
                  {[-1.45, -0.72, 0, 0.72, 1.45].map((x) => (
                    <mesh key={x} position={[x, 0.42, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
                      <cylinderGeometry args={[0.1, 0.1, 0.62, 18]} />
                      <meshPhysicalMaterial color="#1B2638" metalness={0.9} roughness={0.3} clearcoat={0.35} envMapIntensity={1.65} />
                    </mesh>
                  ))}
                  {[-1.5, 1.5].map((x) =>
                    [-0.24, 0.24].map((z) => (
                      <mesh key={`${x}${z}`} position={[x, 0.24, z]} castShadow>
                        <cylinderGeometry args={[0.04, 0.05, 0.42, 12]} />
                        <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} clearcoat={0.38} envMapIntensity={1.76} />
                      </mesh>
                    )),
                  )}
                </group>

                {/* 产出的成片帧：逐张从生成机滑上传送带 */}
                {Array.from({ length: 5 }, (_, i) => {
                  const start = 0.14 + i * 0.1;
                  const u = clamp01((p - start) / 0.42);
                  if (u <= 0.001) return null;
                  const e = ease(u);
                  const x = lerp(-1.42, 1.32, e);
                  const drop = seg(u, 0.86, 1);
                  const col = VG_COLORS[i % 3];
                  return (
                    <mesh key={i} geometry={VG_GEN_FRAME} position={[x, 0.6 - drop * 0.1, 0.12]} rotation={[0, 0, 0]} scale={[1, 1 - drop * 0.6, 1]} castShadow>
                      <meshPhysicalMaterial color="#111C2E" metalness={0.86} roughness={0.25} clearcoat={0.55} envMapIntensity={1.7} emissive={col} emissiveIntensity={0.26 + e * 0.4} />
                    </mesh>
                  );
                })}
                {/* 右侧收集托盘 */}
                <mesh geometry={VG_TRAY} position={[1.68, 0.18, 0.12]} castShadow receiveShadow>
                  <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.26, 0.26)} clearcoat={0.35} envMapIntensity={1.75} />
                </mesh>
                <mesh position={[1.68, 0.305, 0.12]}>
                  <boxGeometry args={[0.36, 0.012, 0.52]} />
                  <meshBasicMaterial color={accent} transparent opacity={0.18 + seg(p, 0.6, 0.86) * 0.55} blending={THREE.AdditiveBlending} depthWrite={false} />
                </mesh>

                {/* 左后：成本标尺，金条逐块退出 */}
                <group position={[-1.72, 0.06, -0.84]}>
                  <mesh geometry={VG_GAUGE_BASE} position={[0, 0.05, 0]} castShadow receiveShadow>
                    <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.26, 0.26)} clearcoat={0.35} envMapIntensity={1.75} />
                  </mesh>
                  {[-0.24, 0.24].map((x) => (
                    <mesh key={x} position={[x, 0.7, 0]} castShadow>
                      <cylinderGeometry args={[0.032, 0.038, 1.24, 14]} />
                      <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.26} clearcoat={0.4} envMapIntensity={1.8} />
                    </mesh>
                  ))}
                  <mesh geometry={VG_GAUGE_CAP} position={[0, 1.36, 0]} castShadow>
                    <meshPhysicalMaterial color={DARK} metalness={0.9} roughness={0.3} normalMap={pbr.aluN} normalScale={new THREE.Vector2(0.22, 0.22)} clearcoat={0.42} envMapIntensity={1.68} />
                  </mesh>
                  {[0, 1, 2, 3, 4].map((k) => {
                    if (k === 0) {
                      return (
                        <mesh key={k} geometry={VG_BAR_GOLD} position={[0, 0.2, 0]} castShadow>
                          <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.24} clearcoat={0.35} envMapIntensity={1.9} emissive={GOLD} emissiveIntensity={0.14} />
                        </mesh>
                      );
                    }
                    const order = 4 - k;
                    const away = seg(p, 0.18 + order * 0.12, 0.28 + order * 0.12);
                    return (
                      <mesh key={k} geometry={VG_BAR_GOLD} position={[0, 0.2 + k * 0.155, -away * 0.62]} rotation={[0, 0, 0]} scale={1 - away * 0.1} castShadow>
                        <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.24} clearcoat={0.35} envMapIntensity={1.9} emissive={GOLD} emissiveIntensity={0.16 - away * 0.12} transparent opacity={1 - away * 0.85} />
                      </mesh>
                    );
                  })}
                  <mesh position={[0, 1.41, 0]}>
                    <sphereGeometry args={[0.04, 12, 8]} />
                    <meshStandardMaterial color={GOLD} emissive={GOLD} emissiveIntensity={0.4 + (1 - seg(p, 0.2, 0.8)) * 1.5} metalness={0.4} roughness={0.26} />
                  </mesh>
                </group>

                {/* 后排：四个应用场景箱（广告 / 短剧 / 游戏 / 电商）依次亮起 */}
                {[-0.42, 0.26, 0.94, 1.62].map((x, i) => {
                  const wake = seg(p, 0.3 + i * 0.12, 0.4 + i * 0.12);
                  const col = VG_COLORS[i % 3];
                  return (
                    <group key={x} position={[x, 0.06, -0.78]}>
                      <mesh geometry={VG_BIN} position={[0, 0.23, 0]} castShadow receiveShadow>
                        <meshPhysicalMaterial color="#2B4164" metalness={0.9} roughness={0.3} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.24, 0.24)} clearcoat={0.42} envMapIntensity={1.82} emissive={col} emissiveIntensity={0.1 + wake * 0.34} />
                      </mesh>
                      <mesh geometry={VG_BIN_LID} position={[0, 0.49 - wake * 0.035, 0]} castShadow>
                        <meshPhysicalMaterial color="#2C4266" metalness={0.9} roughness={0.26} clearcoat={0.45} envMapIntensity={1.8} />
                      </mesh>
                      <mesh position={[0, 0.25, 0.285]}>
                        <boxGeometry args={[0.46, 0.11, 0.016]} />
                        <meshBasicMaterial color={col} transparent opacity={0.28 + wake * 0.66} blending={THREE.AdditiveBlending} depthWrite={false} />
                      </mesh>
                      <mesh position={[0, 0.525, 0.02]}>
                        <boxGeometry args={[0.5, 0.016, 0.07]} />
                        <meshBasicMaterial color={col} transparent opacity={0.2 + wake * 0.7} blending={THREE.AdditiveBlending} depthWrite={false} />
                      </mesh>
                      <mesh position={[0, 0.53, 0.14]}>
                        <sphereGeometry args={[0.04, 12, 8]} />
                        <meshStandardMaterial color={col} emissive={col} emissiveIntensity={0.5 + wake * 1.8} metalness={0.3} roughness={0.26} />
                      </mesh>
                      <PulseRing position={[0, 0.55, 0]} radius={0.46} t={eventT(p, 0.32 + i * 0.12, 0.12) ?? 0} color={col} />
                    </group>
                  );
                })}
                <Dust frame={frame} count={44} radius={2.9} yTop={3.0} yBottom={-0.1} color={accentHot} size={0.014} opacity={0.26} />
              </group>
            );
          })()}
        </group>
      ) : null}

      {/* ================= v5 真假边界：核验与标识 ================= */}
      {v === 5 ? (
        <group>
          {(() => {
            const scanIn = seg(p, 0.08, 0.28);
            const scanSweep = seg(p, 0.28, 0.5);
            const scanOut = seg(p, 0.52, 0.68);
            const stampDown = seg(p, 0.52, 0.64) - seg(p, 0.72, 0.82);
            const pressed = eventT(p, 0.6, 0.14);
            const labelLit = seg(p, 0.64, 0.78);
            const loupePos: [number, number, number] =
              scanOut > 0.01
                ? lerp3([0.1 + scanSweep * 0.3, 1.12, 0.2], [0.86, 0.92, 0.34], scanOut)
                : arc3([0.98, 1.16, 0.4], [-0.22 + scanSweep * 0.48, 1.12, 0.2], scanIn, 0.2);
            return (
              <group>
                {/* 圆形展示台 */}
                <mesh position={[0, 0.0, 0.1]} receiveShadow castShadow>
                  <cylinderGeometry args={[1.78, 1.84, 0.1, 68]} />
                  <meshPhysicalMaterial color="#0A1220" metalness={0.92} roughness={0.34} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.4, 0.4)} clearcoat={0.3} envMapIntensity={1.62} />
                </mesh>
                <mesh position={[0, 0.054, 0.1]} rotation={[Math.PI / 2, 0, 0]}>
                  <torusGeometry args={[1.62, 0.01, 6, 84]} />
                  <meshBasicMaterial color={accent} transparent opacity={0.22 + labelLit * 0.42} blending={THREE.AdditiveBlending} depthWrite={false} />
                </mesh>
                {Array.from({ length: 8 }, (_, i) => {
                  const a = (i / 8) * Math.PI * 2 + 0.35;
                  return <Bolt key={i} position={[Math.sin(a) * 1.5, 0.06, 0.1 + Math.cos(a) * 1.5]} r={0.032} />;
                })}

                {/* 胶片画框与支架 */}
                <group position={[0, 0.06, 0.12]}>
                  <mesh geometry={VG_FRAME_BASE} position={[0, 0.06, 0]} castShadow receiveShadow>
                    <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.3, 0.3)} clearcoat={0.35} envMapIntensity={1.75} />
                  </mesh>
                  {[-0.56, 0.56].map((x) => (
                    <mesh key={x} geometry={VG_FRAME_CLAMP} position={[x, 0.4, 0]} castShadow>
                      <meshPhysicalMaterial color={DARK} metalness={0.9} roughness={0.28} clearcoat={0.45} envMapIntensity={1.7} />
                    </mesh>
                  ))}
                  <group position={[0, 0.98, 0]} rotation={[-0.06, 0, 0]}>
                    <mesh geometry={VG_FILM_FRAME_BIG} castShadow receiveShadow>
                      <meshPhysicalMaterial color="#0F1929" metalness={0.9} roughness={0.26} normalMap={pbr.aluN} normalScale={new THREE.Vector2(0.2, 0.2)} clearcoat={0.5} envMapIntensity={1.72} emissive={accent} emissiveIntensity={0.03 + labelLit * 0.08} />
                    </mesh>
                    <mesh position={[0, 0, 0.052]}>
                      <planeGeometry args={[0.94, 0.64]} />
                      <meshPhysicalMaterial color="#07101C" metalness={0.3} roughness={0.09} clearcoat={1} envMapIntensity={1.1} />
                    </mesh>
                    {/* 画框内的立体场景：远山、太阳、人物 */}
                    <mesh position={[-0.22, -0.08, 0.07]} castShadow>
                      <coneGeometry args={[0.19, 0.28, 4]} />
                      <meshStandardMaterial color="#243A5C" emissive={accent2} emissiveIntensity={0.12 + 0.18} metalness={0.4} roughness={0.36} />
                    </mesh>
                    <mesh position={[0.06, -0.12, 0.07]} castShadow>
                      <coneGeometry args={[0.13, 0.2, 4]} />
                      <meshStandardMaterial color="#1B2E4A" emissive={accent2} emissiveIntensity={0.1 + 0.12} metalness={0.4} roughness={0.36} />
                    </mesh>
                    <mesh position={[0.28, 0.16, 0.06]}>
                      <sphereGeometry args={[0.075, 18, 12]} />
                      <meshStandardMaterial color={accentHot} emissive={accent} emissiveIntensity={0.5 + labelLit * 0.9} metalness={0.3} roughness={0.28} />
                    </mesh>
                    <mesh position={[0.22, -0.14, 0.08]}>
                      <sphereGeometry args={[0.055, 16, 12]} />
                      <meshStandardMaterial color="#E8EEF9" emissive={accentHot} emissiveIntensity={0.16 + labelLit * 0.24} metalness={0.24} roughness={0.32} />
                    </mesh>
                    <mesh position={[0.22, -0.23, 0.08]}>
                      <boxGeometry args={[0.14, 0.09, 0.03]} />
                      <meshStandardMaterial color="#F0C8DC" emissive={accent} emissiveIntensity={0.2 + labelLit * 0.3} metalness={0.3} roughness={0.32} />
                    </mesh>
                    <mesh position={[0, -0.26, 0.066]}>
                      <boxGeometry args={[0.86, 0.02, 0.02]} />
                      <meshBasicMaterial color={accent} transparent opacity={0.28 + labelLit * 0.35} blending={THREE.AdditiveBlending} depthWrite={false} />
                    </mesh>
                    {/* 右下角 AIGC 标识位：盖章后被点亮并出现对勾 */}
                    <mesh geometry={VG_LABEL_PLATE} position={[0.32, -0.24, 0.07]} castShadow>
                      <meshPhysicalMaterial color="#111C2E" metalness={0.86} roughness={0.24} clearcoat={0.55} envMapIntensity={1.7} emissive={labelLit > 0.4 ? accent2 : "#FFB86B"} emissiveIntensity={0.14 + labelLit * 0.9} />
                    </mesh>
                    <mesh position={[0.32, -0.24, 0.088]}>
                      <planeGeometry args={[0.26, 0.12]} />
                      <meshBasicMaterial color={labelLit > 0.4 ? accent2 : "#FFB86B"} transparent opacity={0.16 + labelLit * 0.6} blending={THREE.AdditiveBlending} depthWrite={false} />
                    </mesh>
                    {labelLit > 0.05 ? (
                      <group position={[0.32, -0.24, 0.094]} scale={labelLit}>
                        <mesh position={[-0.02, -0.01, 0]} rotation={[0, 0, -0.85]}>
                          <boxGeometry args={[0.055, 0.022, 0.014]} />
                          <meshBasicMaterial color={VG_HOT} />
                        </mesh>
                        <mesh position={[0.022, 0.008, 0]} rotation={[0, 0, 0.75]}>
                          <boxGeometry args={[0.11, 0.022, 0.014]} />
                          <meshBasicMaterial color={VG_HOT} />
                        </mesh>
                      </group>
                    ) : null}
                    <PulseRing position={[0.32, -0.24, 0.1]} radius={0.26} rotation={[0, 0, 0]} t={pressed ?? 0} color={accent2} />
                  </group>
                </group>

                {/* 放大镜：先核验画面，再让位给印章 */}
                <group position={loupePos} rotation={[0.06, 0.16, -0.12]}>
                  <mesh castShadow>
                    <torusGeometry args={[0.2, 0.036, 10, 40]} />
                    <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} clearcoat={0.4} envMapIntensity={1.92} />
                  </mesh>
                  <mesh position={[0, 0, 0.012]} rotation={[Math.PI / 2, 0, 0]}>
                    <cylinderGeometry args={[0.175, 0.175, 0.028, 36]} />
                    <meshPhysicalMaterial color="#DCEBFF" transmission={0.84} thickness={0.14} ior={1.46} roughness={0.04} metalness={0} clearcoat={1} clearcoatRoughness={0.05} envMapIntensity={1.5} transparent opacity={0.72} />
                  </mesh>
                  <mesh position={[0, 0, -0.02]}>
                    <torusGeometry args={[0.19, 0.012, 6, 40]} />
                    <meshBasicMaterial color={accent2} transparent opacity={0.32 + scanIn * 0.3} blending={THREE.AdditiveBlending} depthWrite={false} />
                  </mesh>
                  <group position={[0.16, -0.18, 0]} rotation={[0, 0, -0.78]}>
                    <mesh position={[0, -0.16, 0]} castShadow>
                      <cylinderGeometry args={[0.04, 0.052, 0.34, 16]} />
                      <meshPhysicalMaterial color="#131E30" metalness={0.9} roughness={0.3} normalMap={pbr.plasticN} normalScale={new THREE.Vector2(0.2, 0.2)} clearcoat={0.4} envMapIntensity={1.55} />
                    </mesh>
                    <mesh position={[0, 0.0, 0]}>
                      <cylinderGeometry args={[0.06, 0.05, 0.06, 16]} />
                      <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} envMapIntensity={1.9} />
                    </mesh>
                  </group>
                </group>

                {/* 右上：标识盖章机构 */}
                <group position={[0.98, 0.06, -0.06]}>
                  <mesh position={[0, 0.88, 0]} castShadow>
                    <cylinderGeometry args={[0.055, 0.07, 1.76, 20]} />
                    <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.26} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.22, 0.22)} clearcoat={0.4} envMapIntensity={1.8} />
                  </mesh>
                  <mesh position={[0, 0.08, 0]} castShadow receiveShadow>
                    <cylinderGeometry args={[0.16, 0.2, 0.12, 24]} />
                    <meshPhysicalMaterial color={DARK} metalness={0.9} roughness={0.3} clearcoat={0.42} envMapIntensity={1.68} />
                  </mesh>
                  <mesh position={[-0.42, 1.72, 0.08]} castShadow>
                    <boxGeometry args={[1.2, 0.09, 0.12]} />
                    <meshPhysicalMaterial color="#101A2B" metalness={0.92} roughness={0.28} normalMap={pbr.aluN} normalScale={new THREE.Vector2(0.22, 0.22)} clearcoat={0.44} envMapIntensity={1.7} />
                  </mesh>
                  <group position={[-0.63, 1.64 - stampDown * 0.44, 0.1]}>
                    <mesh geometry={VG_STAMP_BODY} castShadow>
                      <meshPhysicalMaterial color="#101A2B" metalness={0.9} roughness={0.26} clearcoat={0.5} envMapIntensity={1.72} emissive={accent2} emissiveIntensity={0.08 + (pressed ?? 0) * 0.4} />
                    </mesh>
                    <mesh position={[0, -0.2, 0]} castShadow>
                      <cylinderGeometry args={[0.04, 0.04, 0.24, 14]} />
                      <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} clearcoat={0.4} envMapIntensity={1.9} />
                    </mesh>
                    <mesh geometry={VG_STAMP_DIE} position={[0, -0.37, 0]} castShadow>
                      <meshPhysicalMaterial color={STEEL} metalness={0.95} roughness={0.24} clearcoat={0.42} envMapIntensity={1.84} emissive={accentHot} emissiveIntensity={0.08 + (pressed ?? 0) * 0.6} />
                    </mesh>
                    <mesh position={[0, 0.02, 0.13]}>
                      <sphereGeometry args={[0.03, 12, 8]} />
                      <meshStandardMaterial color={accentHot} emissive={accent2} emissiveIntensity={0.5 + labelLit * 1.4} metalness={0.3} roughness={0.26} />
                    </mesh>
                  </group>
                  <mesh position={[-0.42, 1.67, 0.15]}>
                    <boxGeometry args={[1.1, 0.014, 0.02]} />
                    <meshBasicMaterial color={accent} transparent opacity={0.3} blending={THREE.AdditiveBlending} depthWrite={false} />
                  </mesh>
                  <PulseRing position={[-0.68, 0.9, 0.1]} radius={0.5} rotation={[0, 0, 0]} t={eventT(p, 0.6, 0.14) ?? 0} color={accent2} />
                </group>
                <Dust frame={frame} count={46} radius={2.6} yTop={3.0} yBottom={-0.1} color={accentHot} size={0.015} opacity={0.3} />
              </group>
            );
          })()}
        </group>
      ) : null}
    </ThreeStage>
  );
};

