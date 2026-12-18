import React, { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { SH, SW } from "../gpu/cinematic/theme";
import { StageFloor, StudioLights, ThreeStage, type Cam } from "../gpu/cinematic/three";
import { CinemaEnv } from "../lithography/shorts/ShortsShots";
import { Beam, Dust, GlowOrb, PulseRing, Stream, usePbr, type SceneProps } from "./common";
import { arc3, clamp01, ease, eventT, lerp, lerp3, seg } from "./refined";

const W = SW;
const H = SH;
const BG = "#04060E";
const SIZE = { width: W, height: H };

/* ------------------------------------------------------------------ */
/* 组 F 精修场景：EP.27 数字人 / EP.28 AI 教育 / EP.29 端到端智驾 /      */
/* EP.30 可回收火箭。所有关键动作由章节进度 p 一次性驱动，每幕独立机位   */
/* ------------------------------------------------------------------ */

const GOLD = "#D9B36A";
const STEEL = "#2B374A";
const DARK_METAL = "#16202E";
const RED = "#FF6B7A";
const AMBER = "#FFB86B";

type InstItem = {
  pos: [number, number, number];
  rot?: [number, number, number];
  scale?: number | [number, number, number];
};

/** 实例化小件阵列：螺栓、刻度、灯点等重复元素统一走 instancedMesh */
const InstField: React.FC<{
  geometry: THREE.BufferGeometry;
  items: InstItem[];
  color: string;
  metalness?: number;
  roughness?: number;
  emissive?: string;
  emissiveIntensity?: number;
  basic?: boolean;
  opacity?: number;
}> = ({ geometry, items, color, metalness = 0.92, roughness = 0.28, emissive, emissiveIntensity = 0, basic = false, opacity = 1 }) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    const dummy = new THREE.Object3D();
    items.forEach((it, i) => {
      dummy.position.set(it.pos[0], it.pos[1], it.pos[2]);
      const r = it.rot ?? [0, 0, 0];
      dummy.rotation.set(r[0], r[1], r[2]);
      const s = it.scale ?? 1;
      if (typeof s === "number") dummy.scale.setScalar(s);
      else dummy.scale.set(s[0], s[1], s[2]);
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
    m.computeBoundingSphere();
  }, [items]);
  return (
    <instancedMesh ref={ref} args={[geometry, undefined, items.length]}>
      {basic ? (
        <meshBasicMaterial
          color={color}
          transparent={opacity < 1}
          opacity={opacity}
          blending={opacity < 1 ? THREE.AdditiveBlending : THREE.NormalBlending}
          depthWrite={opacity >= 1}
        />
      ) : (
        <meshPhysicalMaterial
          color={color}
          metalness={metalness}
          roughness={roughness}
          emissive={emissive}
          emissiveIntensity={emissiveIntensity}
          clearcoat={0.35}
          envMapIntensity={1.7}
        />
      )}
    </instancedMesh>
  );
};

const BOLT_GEOM = new THREE.CylinderGeometry(0.028, 0.028, 0.024, 6);
const TICK_GEOM = new THREE.BoxGeometry(0.085, 0.008, 0.016);
const DOT_GEOM = new THREE.SphereGeometry(0.024, 10, 8);

/** 环形排布的小件阵列工具 */
const ringItems = (n: number, r: number, y: number, a0 = 0): InstItem[] =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2 + a0;
    return { pos: [Math.sin(a) * r, y, Math.cos(a) * r] as [number, number, number], rot: [0, a, 0] as [number, number, number] };
  });

/** 机加工圆台底座：金属底盘 + 刻线 + 外缘刻度 + 螺栓 */
const BenchPad: React.FC<{ radius: number; accent: string; glow: number; ticks?: number; bolts?: number; y?: number }> = ({
  radius,
  accent,
  glow,
  ticks = 24,
  bolts = 8,
  y = 0.1,
}) => {
  const pbr = usePbr();
  const tickItems = useMemo(() => ringItems(ticks, radius - 0.1, y + 0.008), [ticks, radius, y]);
  const boltItems = useMemo(() => ringItems(bolts, radius - 0.2, y + 0.012, 0.3), [bolts, radius, y]);
  return (
    <group>
      <mesh position={[0, y - 0.07, 0]} receiveShadow>
        <cylinderGeometry args={[radius, radius + 0.06, 0.1, 64]} />
        <meshPhysicalMaterial color="#0A1220" metalness={0.92} roughness={0.34} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.45, 0.45)} clearcoat={0.3} envMapIntensity={1.6} />
      </mesh>
      <mesh position={[0, y - 0.012, 0]} receiveShadow>
        <cylinderGeometry args={[radius - 0.1, radius - 0.08, 0.022, 64]} />
        <meshPhysicalMaterial color="#111B2C" metalness={0.9} roughness={0.38} normalMap={pbr.aluN} normalScale={new THREE.Vector2(0.3, 0.3)} clearcoat={0.35} envMapIntensity={1.55} />
      </mesh>
      <mesh position={[0, y + 0.003, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[radius - 0.22, 0.006, 6, 96]} />
        <meshBasicMaterial color={accent} transparent opacity={0.16 + glow * 0.3} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      <InstField geometry={TICK_GEOM} items={tickItems} color={accent} basic opacity={0.2 + glow * 0.3} />
      <InstField geometry={BOLT_GEOM} items={boltItems} color={STEEL} metalness={0.95} roughness={0.3} />
    </group>
  );
};

/* ================================================================== */
/* EP.27 · AI 数字人：直播主播 / 形象建模 / 口型驱动 / 实时互动 /        */
/* 真假标识 / 一人工作室                                              */
/* ================================================================== */

const DH_TORSO_GEOM = new RoundedBoxGeometry(0.84, 0.62, 0.42, 5, 0.16);
const DH_SHOULDER_GEOM = new RoundedBoxGeometry(0.2, 0.26, 0.26, 4, 0.08);
const DH_ARM_GEOM = new RoundedBoxGeometry(0.15, 0.44, 0.15, 4, 0.055);
const DH_HAND_GEOM = new THREE.SphereGeometry(0.1, 16, 12);
const DH_COLLAR_GEOM = new RoundedBoxGeometry(0.46, 0.12, 0.3, 3, 0.05);
const DH_PANEL_GEOM = new RoundedBoxGeometry(0.92, 0.58, 0.06, 4, 0.035);
const DH_CARD_GEOM = new RoundedBoxGeometry(0.42, 0.26, 0.035, 3, 0.035);
const DH_PHOTO_GEOM = new RoundedBoxGeometry(0.38, 0.48, 0.03, 3, 0.03);
const DH_AVATAR_HEAD = new THREE.SphereGeometry(0.34, 36, 26);
const DH_CAM_BODY_GEOM = new RoundedBoxGeometry(0.34, 0.24, 0.48, 3, 0.04);

/* 数字人头部：头骨、发型、眼睛、口型、耳麦（mouth 由 p 驱动） */
const DhHead: React.FC<{ mouth: number; blink?: number; accent: string; accentHot: string; glow?: number; hair?: number }> = ({
  mouth,
  blink = 0,
  accent,
  accentHot,
  glow = 1,
  hair = 1,
}) => (
  <group>
    <mesh geometry={DH_AVATAR_HEAD} castShadow>
      <meshPhysicalMaterial
        color="#E6F0FF"
        metalness={0.18}
        roughness={0.32}
        clearcoat={0.75}
        clearcoatRoughness={0.14}
        normalMap={undefined}
        envMapIntensity={1.4}
        emissive={accent}
        emissiveIntensity={0.1 + glow * 0.12}
      />
    </mesh>
    {/* 发型：顶盖 + 两侧鬓发 */}
    <mesh position={[0, 0.1, -0.045]} scale={[1.06, 0.96, 1.04]}>
      <sphereGeometry args={[0.345, 30, 20, 0, Math.PI * 2, 0, Math.PI * 0.56]} />
      <meshPhysicalMaterial color="#1A2033" metalness={0.5} roughness={0.34} clearcoat={0.5} envMapIntensity={1.5} emissive={accent} emissiveIntensity={0.08 * hair} />
    </mesh>
    {[-1, 1].map((s) => (
      <mesh key={s} geometry={DH_SHOULDER_GEOM} position={[s * 0.3, -0.04, -0.04]} scale={[0.42, 1.05, 0.6]} rotation={[0, 0, s * 0.12]}>
        <meshPhysicalMaterial color="#1A2033" metalness={0.5} roughness={0.34} clearcoat={0.5} envMapIntensity={1.5} emissive={accent} emissiveIntensity={0.08 * hair} />
      </mesh>
    ))}
    {/* 眼睛（可眨动） */}
    {[-1, 1].map((s) => (
      <group key={s} position={[s * 0.125, 0.045, 0.305]}>
        <mesh scale={[1, Math.max(0.12, 1 - blink), 1]}>
          <sphereGeometry args={[0.042, 14, 10]} />
          <meshBasicMaterial color={accentHot} />
        </mesh>
        <mesh position={[0, 0.035, 0]} rotation={[0, 0, s * -0.12]}>
          <boxGeometry args={[0.1, 0.016, 0.02]} />
          <meshPhysicalMaterial color="#1A2033" metalness={0.4} roughness={0.4} />
        </mesh>
      </group>
    ))}
    {/* 鼻梁 */}
    <mesh position={[0, -0.02, 0.325]} rotation={[0.2, 0, 0]}>
      <boxGeometry args={[0.035, 0.08, 0.04]} />
      <meshPhysicalMaterial color="#DCE6FA" metalness={0.15} roughness={0.4} />
    </mesh>
    {/* 口型：上唇固定 + 下唇随 mouth 下移 */}
    <mesh position={[0, -0.105, 0.318]}>
      <boxGeometry args={[0.13, 0.024, 0.022]} />
      <meshBasicMaterial color={accentHot} />
    </mesh>
    <mesh position={[0, -0.13 - mouth * 0.075, 0.316]} scale={[1, 0.8 + mouth * 0.5, 1]}>
      <boxGeometry args={[0.11, 0.03, 0.022]} />
      <meshStandardMaterial color={accentHot} emissive={accentHot} emissiveIntensity={0.6} />
    </mesh>
    <mesh position={[0, -0.12 - mouth * 0.04, 0.305]} scale={[1, 0.3 + mouth * 1.6, 1]}>
      <boxGeometry args={[0.075, 0.05, 0.012]} />
      <meshBasicMaterial color="#3A1B4A" />
    </mesh>
    {/* 耳麦 */}
    <mesh position={[0, 0.02, 0]} rotation={[0, 0, Math.PI / 2]}>
      <torusGeometry args={[0.365, 0.018, 8, 40, Math.PI]} />
      <meshPhysicalMaterial color={STEEL} metalness={0.95} roughness={0.24} clearcoat={0.4} envMapIntensity={1.8} />
    </mesh>
    {[-1, 1].map((s) => (
      <mesh key={`e${s}`} position={[s * 0.35, 0.02, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.06, 0.06, 0.05, 20]} />
        <meshPhysicalMaterial color={DARK_METAL} metalness={0.9} roughness={0.26} clearcoat={0.5} envMapIntensity={1.7} emissive={accent} emissiveIntensity={0.2 + glow * 0.4} />
      </mesh>
    ))}
    <mesh position={[-0.26, -0.14, 0.26]} rotation={[0.5, 0, -0.7]}>
      <cylinderGeometry args={[0.012, 0.012, 0.34, 8]} />
      <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.26} envMapIntensity={1.75} />
    </mesh>
    <mesh position={[-0.11, -0.25, 0.34]}>
      <sphereGeometry args={[0.028, 12, 10]} />
      <meshStandardMaterial color="#FF8AD8" emissive="#FF8AD8" emissiveIntensity={1.4} metalness={0.3} roughness={0.3} />
    </mesh>
  </group>
);

/* 数字人上半身：肩颈、躯干、双臂（armLift 驱动挥手） */
const DhBody: React.FC<{
  armLift: number;
  accent: string;
  accentHot: string;
  glow?: number;
  upperOnly?: boolean;
}> = ({ armLift, accent, accentHot, glow = 1, upperOnly = false }) => (
  <group>
    {!upperOnly ? (
      <>
        <mesh geometry={DH_TORSO_GEOM} position={[0, 1.14, 0]} castShadow>
          <meshPhysicalMaterial color="#222C4C" metalness={0.62} roughness={0.3} normalMap={undefined} clearcoat={0.7} envMapIntensity={1.7} emissive={accent} emissiveIntensity={0.12 + glow * 0.14} />
        </mesh>
        <mesh position={[0, 1.16, 0.212]}>
          <boxGeometry args={[0.09, 0.42, 0.012]} />
          <meshBasicMaterial color={accent} transparent opacity={0.55 + glow * 0.35} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
        <mesh position={[0, 1.24, 0.214]} rotation={[0, 0, Math.PI / 4]}>
          <boxGeometry args={[0.07, 0.07, 0.012]} />
          <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} envMapIntensity={1.9} />
        </mesh>
      </>
    ) : null}
    {[-1, 1].map((s) => (
      <mesh key={s} geometry={DH_SHOULDER_GEOM} position={[s * 0.46, 1.34, 0]} scale={[1, 0.8, 1.15]} castShadow>
        <meshPhysicalMaterial color="#26325A" metalness={0.6} roughness={0.32} clearcoat={0.6} envMapIntensity={1.65} emissive={accent} emissiveIntensity={0.1 + glow * 0.1} />
      </mesh>
    ))}
    <mesh geometry={DH_COLLAR_GEOM} position={[0, 1.47, 0]} castShadow>
      <meshPhysicalMaterial color="#2C3966" metalness={0.7} roughness={0.28} clearcoat={0.6} envMapIntensity={1.7} emissive={accent} emissiveIntensity={0.16} />
    </mesh>
    <mesh position={[0, 1.56, 0]}>
      <cylinderGeometry args={[0.1, 0.12, 0.16, 20]} />
      <meshPhysicalMaterial color="#DCE6FA" metalness={0.2} roughness={0.34} clearcoat={0.6} envMapIntensity={1.4} emissive={accent} emissiveIntensity={0.1} />
    </mesh>
    {/* 右臂（画面左）自然下垂 */}
    <group position={[-0.55, 1.26, 0]} rotation={[0, 0, 0.16]}>
      <mesh geometry={DH_ARM_GEOM} position={[0, -0.2, 0]} castShadow>
        <meshPhysicalMaterial color="#222C4C" metalness={0.62} roughness={0.3} clearcoat={0.7} envMapIntensity={1.65} emissive={accent} emissiveIntensity={0.1 + glow * 0.1} />
      </mesh>
      <mesh geometry={DH_HAND_GEOM} position={[0, -0.46, 0]} scale={[0.85, 1, 0.7]}>
        <meshPhysicalMaterial color="#DCE6FA" metalness={0.2} roughness={0.34} clearcoat={0.6} envMapIntensity={1.4} />
      </mesh>
    </group>
    {/* 左臂（画面右）随 armLift 抬起挥手 */}
    <group position={[0.55, 1.28, 0]} rotation={[0, 0, -0.14 - armLift * 2.15 + Math.sin(armLift * Math.PI * 3) * 0.1 * armLift]}>
      <mesh geometry={DH_ARM_GEOM} position={[0, -0.2, 0]} castShadow>
        <meshPhysicalMaterial color="#222C4C" metalness={0.62} roughness={0.3} clearcoat={0.7} envMapIntensity={1.65} emissive={accent} emissiveIntensity={0.1 + glow * 0.1} />
      </mesh>
      <mesh geometry={DH_HAND_GEOM} position={[0, -0.46, 0]} scale={[0.85, 1.1, 0.7]}>
        <meshPhysicalMaterial color="#DCE6FA" metalness={0.2} roughness={0.34} clearcoat={0.6} envMapIntensity={1.4} emissive={accentHot} emissiveIntensity={0.1 + armLift * 0.25} />
      </mesh>
    </group>
  </group>
);

/* ---------------------------- EP.27 机位 ---------------------------- */

const digitalHumanCam = (v: number, p: number): Cam => {
  const k = ease(p);
  switch (v) {
    case 0: {
      // 建立镜头：高位缓慢推近，交代直播间主体、环形灯与 LIVE 屏
      const a = -0.42 + k * 0.3;
      const r = 10.0 - k * 1.4;
      return { pos: [Math.sin(a) * r, 2.55 - k * 0.48, Math.cos(a) * r], look: [0, 0.56 + k * 0.04, 0], fov: 42 };
    }
    case 1: {
      // 中景环绕：转台转动，扫描面掠过面部，线框与特征点逐一点亮
      const a = -0.36 + k * 0.66;
      const r = 7.0 - k * 0.8;
      return { pos: [Math.sin(a) * r, 2.02 - k * 0.16, Math.cos(a) * r], look: [0, 0.58, 0], fov: 42 };
    }
    case 2: {
      // 微距特写：贴近面部与麦克风，口型随语音包络张合
      const a = 0.24 + k * 0.18;
      const r = 5.0 - k * 0.25;
      return { pos: [Math.sin(a) * r, 1.64 - k * 0.04, Math.cos(a) * r], look: [0, 1.48, 0.05], fov: 34 };
    }
    case 3: {
      // 俯视：看主播、弹幕卡与动作捕捉柱在同一张舞台上的关系
      const r = 7.6 - k * 0.6;
      return { pos: [Math.sin(0.55) * r * 0.82, 6.4 - k * 0.5, Math.cos(0.55) * r], look: [0.05, 0.42, 0.06], fov: 40 };
    }
    case 4: {
      // 微距：标识印章压向视频画面，授权卡插入锁槽
      const a = -0.34 + k * 0.26;
      const r = 5.25 - k * 0.25;
      return { pos: [Math.sin(a) * r, 1.74 - k * 0.05, Math.cos(a) * r], look: [0.02, 1.12, 0.04], fov: 36 };
    }
    default: {
      // 英雄宽景：低机位拉开，三块输出屏依次亮起
      const a = -0.2 - k * 0.24;
      const r = 9.6 - k * 0.7;
      return { pos: [Math.sin(a) * r, 2.02 - k * 0.08, Math.cos(a) * r], look: [0, 0.52, 0], fov: 42 };
    }
  }
};

/* 直播底座：双层圆台 + 光环刻度 */
const DhPedestal: React.FC<{ accent: string; accentHot: string; glow: number; y?: number; r?: number }> = ({ accent, accentHot, glow, y = 0.16, r = 0.84 }) => {
  const pbr = usePbr();
  return (
    <group>
      <mesh position={[0, y - 0.09, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[r, r + 0.08, 0.18, 56]} />
        <meshPhysicalMaterial color="#0E1728" metalness={0.93} roughness={0.3} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.35, 0.35)} clearcoat={0.4} envMapIntensity={1.7} />
      </mesh>
      <mesh position={[0, y - 0.008, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[r - 0.1, r - 0.08, 0.03, 56]} />
        <meshPhysicalMaterial color="#17233A" metalness={0.9} roughness={0.36} normalMap={pbr.aluN} normalScale={new THREE.Vector2(0.3, 0.3)} clearcoat={0.4} envMapIntensity={1.6} />
      </mesh>
      <mesh position={[0, y + 0.008, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[r - 0.04, 0.016, 8, 72]} />
        <meshBasicMaterial color={accent} transparent opacity={0.25 + glow * 0.55} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      <mesh position={[0, y + 0.008, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[r - 0.32, 0.01, 6, 72]} />
        <meshBasicMaterial color={accentHot} transparent opacity={0.18 + glow * 0.35} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      <InstField geometry={BOLT_GEOM} items={DH_PED_BOLTS} color={STEEL} metalness={0.95} roughness={0.3} />
    </group>
  );
};

const DH_PED_BOLTS = ringItems(8, 0.62, 0.168, 0.25);

export const DigitalHumanScene: React.FC<SceneProps> = ({ frame, dur, v, accent, accentHot, accent2 }) => {
  const p = clamp01(frame / (dur - 1));
  const cam = digitalHumanCam(v, p);
  const pbr = usePbr();

  /* ---- v0：开播 ---- */
  const powerOn = seg(p, 0.05, 0.42);
  const scanY0 = lerp(0.2, 2.36, seg(p, 0.04, 0.5));
  const ringOn = seg(p, 0.34, 0.58);
  const liveOn = seg(p, 0.5, 0.72);
  const waveUp = seg(p, 0.68, 0.9);
  const chatPop = (k: number) => seg(p, 0.66 + k * 0.07, 0.8 + k * 0.07);

  /* ---- v1：形象建模 ---- */
  const turnt = lerp(-0.3, 0.42, seg(p, 0.04, 0.86));
  const flash1 = eventT(p, 0.14, 0.16);
  const flash2 = eventT(p, 0.46, 0.16);
  const flash = Math.max(flash1 ?? 0, flash2 ?? 0);
  const scanX = lerp(-0.52, 0.52, seg(p, 0.16, 0.62));
  const scanOn = eventT(p, 0.14, 0.5);
  const wireOn = seg(p, 0.3, 0.72);

  /* ---- v2：口型驱动 ---- */
  const env = (0.32 + 0.68 * Math.abs(Math.sin(p * Math.PI * 16))) * (0.55 + 0.45 * Math.sin(p * Math.PI * 3.2)) * seg(p, 0.2, 0.34);
  const mouth = clamp01(env);
  const blink = eventT(p, 0.56, 0.06) !== null ? 1 : 0;
  const chipFly = seg(p, 0.06, 0.26);
  const micIn = seg(p, 0.24, 0.5);
  const lipRingT = eventT(p, 0.74, 0.22);

  /* ---- v3：实时互动（俯视） ---- */
  const postOn = seg(p, 0.04, 0.3);
  const cardIn = (k: number) => seg(p, 0.12 + k * 0.1, 0.36 + k * 0.1);
  const replyT = (k: number) => eventT(p, 0.48 + k * 0.09, 0.26);
  const waveTop = seg(p, 0.24, 0.52);
  const waveRingT = eventT(p, 0.3, 0.3);

  /* ---- v4：标注与授权（微距） ---- */
  const frameIn = seg(p, 0.04, 0.24);
  const warnT = eventT(p, 0.22, 0.3);
  const stampDown = seg(p, 0.42, 0.56);
  const stampUp = seg(p, 0.8, 0.94);
  const stampY = 1.62 + stampDown * 0.3 - stampUp * 0.62;
  const labelIn = seg(p, 0.54, 0.66);
  const keyIn = seg(p, 0.64, 0.82);
  const lockOn = seg(p, 0.8, 0.92);
  const stampRingT = eventT(p, 0.54, 0.24);

  /* ---- v5：一人工作室 ---- */
  const onAir = seg(p, 0.04, 0.24);
  const monOn = (k: number) => seg(p, 0.22 + k * 0.16, 0.42 + k * 0.16);
  const sliderUp = seg(p, 0.68, 0.88);

  return (
    <ThreeStage {...SIZE} dpr={1.5} bg={BG} fog={[11, 32]} env={0.34} shadows filmic exposure={1.07} cam={cam}>
      <StudioLights keyIntensity={1.85} rimColor={accent} rimIntensity={26} fillColor={accent2} />
      <CinemaEnv intensity={0.52} />
      <StageFloor y={-0.36} size={28} color="#05070F" />

      {/* ================= v0：直播间里，数字人主播上岗 ================= */}
      {v === 0 ? (
        <group>
          <BenchPad radius={1.95} accent={accent} glow={powerOn} />
          <DhPedestal accent={accent} accentHot={accentHot} glow={powerOn} />
          {/* 全息光锥：随上线逐级点亮 */}
          <Beam from={[0, 0.2, 0]} to={[0, 2.5, 0]} rTop={0.44} rBottom={1.02} color={accent} opacity={0.03 + powerOn * 0.075} segments={24} />
          {/* 全息扫描线：自下而上完成"上线" */}
          {p < 0.52 ? (
            <mesh position={[0, scanY0, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.62, 0.016, 8, 56]} />
              <meshBasicMaterial color={accentHot} transparent opacity={0.85 * (1 - seg(p, 0.42, 0.52))} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
          ) : null}
          {p < 0.52 ? (
            <mesh position={[0, scanY0 - 0.12, 0]}>
              <cylinderGeometry args={[0.62, 0.62, 0.24, 36, 1, true]} />
              <meshBasicMaterial color={accent} transparent opacity={0.16 * (1 - seg(p, 0.42, 0.52))} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
          ) : null}
          {/* 数字人本体：随 powerOn 显现 */}
          <group scale={0.001 + powerOn * 0.999} position={[0, (1 - powerOn) * 0.16, 0]}>
            <group>
              <DhBody armLift={waveUp} accent={accent} accentHot={accentHot} glow={powerOn} />
              <group position={[0, 1.86, 0]} rotation={[0.02, 0, Math.sin(waveUp * Math.PI) * -0.05]}>
                <DhHead mouth={0.15 + liveOn * 0.45 * (0.5 + 0.5 * Math.abs(Math.sin(p * 46)))} accent={accent} accentHot={accentHot} glow={powerOn} />
              </group>
            </group>
          </group>
          {/* 环形补光灯：在主体左前方 */}
          <group position={[-1.34, 0.12, 0.42]} rotation={[0, 0.86, 0]}>
            <mesh position={[0, 0.06, 0]} castShadow>
              <cylinderGeometry args={[0.22, 0.28, 0.1, 28]} />
              <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.3, 0.3)} clearcoat={0.35} envMapIntensity={1.75} />
            </mesh>
            <mesh position={[0, 0.8, 0]} castShadow>
              <cylinderGeometry args={[0.028, 0.036, 1.44, 14]} />
              <meshPhysicalMaterial color={DARK_METAL} metalness={0.92} roughness={0.28} clearcoat={0.4} envMapIntensity={1.72} />
            </mesh>
            <group position={[0, 1.54, 0]} rotation={[0.1, 0, 0]}>
              <mesh>
                <torusGeometry args={[0.34, 0.048, 12, 56]} />
                <meshPhysicalMaterial color="#20293B" metalness={0.88} roughness={0.3} clearcoat={0.4} envMapIntensity={1.7} emissive={accentHot} emissiveIntensity={0.05 + ringOn * 1.7} />
              </mesh>
              <mesh>
                <torusGeometry args={[0.34, 0.062, 10, 56]} />
                <meshBasicMaterial color={accentHot} transparent opacity={ringOn * 0.34} blending={THREE.AdditiveBlending} depthWrite={false} />
              </mesh>
              <mesh>
                <circleGeometry args={[0.29, 40]} />
                <meshBasicMaterial color={accentHot} transparent opacity={ringOn * 0.12} blending={THREE.AdditiveBlending} depthWrite={false} />
              </mesh>
            </group>
          </group>
          {ringOn > 0.02 ? <Beam from={[-1.18, 1.62, 0.4]} to={[-0.05, 1.55, 0.05]} rTop={0.3} rBottom={0.5} color={accentHot} opacity={ringOn * 0.07} segments={18} /> : null}
          {/* 摄像机三脚架：右前方 */}
          <group position={[1.34, 0.1, 0.72]} rotation={[0, -0.6, 0]}>
            {[0, 1, 2].map((i) => {
              const a = (i / 3) * Math.PI * 2 + 0.5;
              return (
                <mesh key={i} position={[Math.cos(a) * 0.14, 0.36, Math.sin(a) * 0.14]} rotation={[Math.sin(a) * 0.34, 0, -Math.cos(a) * 0.34]}>
                  <cylinderGeometry args={[0.022, 0.028, 0.78, 10]} />
                  <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} clearcoat={0.35} envMapIntensity={1.75} />
                </mesh>
              );
            })}
            <mesh position={[0, 0.76, 0]}>
              <cylinderGeometry args={[0.06, 0.08, 0.1, 16]} />
              <meshPhysicalMaterial color={DARK_METAL} metalness={0.92} roughness={0.26} clearcoat={0.45} envMapIntensity={1.72} />
            </mesh>
            <mesh geometry={DH_CAM_BODY_GEOM} position={[0, 0.98, 0]} castShadow>
              <meshPhysicalMaterial color="#111A2A" metalness={0.88} roughness={0.26} clearcoat={0.5} envMapIntensity={1.72} />
            </mesh>
            <mesh position={[0, 0.98, 0.3]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.085, 0.1, 0.2, 22]} />
              <meshPhysicalMaterial color="#0A111E" metalness={0.9} roughness={0.2} clearcoat={0.6} envMapIntensity={1.75} />
            </mesh>
            <mesh position={[0, 0.98, 0.41]}>
              <circleGeometry args={[0.068, 22]} />
              <meshPhysicalMaterial color="#8FB6FF" metalness={0.6} roughness={0.08} clearcoat={1} envMapIntensity={2} />
            </mesh>
            <mesh position={[0.12, 1.13, 0.16]}>
              <sphereGeometry args={[0.028, 10, 8]} />
              <meshStandardMaterial color={RED} emissive={RED} emissiveIntensity={0.25 + liveOn * 1.9} metalness={0.3} roughness={0.3} />
            </mesh>
          </group>
          {/* LIVE 监控屏：右后方 */}
          <group position={[1.56, 1.82, -0.36]} rotation={[0.04, -0.5, 0]}>
            <mesh geometry={DH_PANEL_GEOM} castShadow>
              <meshPhysicalMaterial color="#0C1626" metalness={0.86} roughness={0.24} normalMap={pbr.plasticN} normalScale={new THREE.Vector2(0.12, 0.12)} clearcoat={0.6} envMapIntensity={1.72} emissive={accent} emissiveIntensity={0.04 + liveOn * 0.18} />
            </mesh>
            <mesh position={[0, 0, 0.034]}>
              <planeGeometry args={[0.8, 0.46]} />
              <meshBasicMaterial color="#0A1526" />
            </mesh>
            <mesh position={[0, 0.15, 0.038]}>
              <boxGeometry args={[0.72, 0.05, 0.01]} />
              <meshBasicMaterial color={RED} transparent opacity={0.25 + liveOn * 0.7} />
            </mesh>
            {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
              const h = 0.05 + 0.24 * Math.abs(Math.sin(p * 38 + i * 1.3)) * (0.4 + liveOn * 0.6);
              return (
                <mesh key={i} position={[-0.3 + i * 0.085, -0.12 + h / 2, 0.04]} scale={[1, h / 0.1, 1]}>
                  <boxGeometry args={[0.045, 0.1, 0.01]} />
                  <meshBasicMaterial color={i % 3 === 0 ? accentHot : i % 3 === 1 ? accent : accent2} transparent opacity={0.25 + liveOn * 0.7} blending={THREE.AdditiveBlending} depthWrite={false} />
                </mesh>
              );
            })}
            <mesh position={[0.3, 0.15, 0.042]}>
              <sphereGeometry args={[0.03, 12, 10]} />
              <meshStandardMaterial color={RED} emissive={RED} emissiveIntensity={0.3 + liveOn * 2.2} metalness={0.3} roughness={0.3} />
            </mesh>
            <mesh position={[0, -0.42, -0.08]}>
              <cylinderGeometry args={[0.04, 0.05, 0.34, 12]} />
              <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} envMapIntensity={1.75} />
            </mesh>
          </group>
          {/* 弹幕卡片：互动区依次弹出 */}
          {[0, 1, 2].map((k) => {
            const pop = chatPop(k);
            if (pop <= 0.01) return null;
            return (
              <group key={k} position={[1.42 - k * 0.08, 0.72 + k * 0.34, 0.5 - k * 0.18]} rotation={[0, -0.42, 0]} scale={pop}>
                <mesh geometry={DH_CARD_GEOM} castShadow>
                  <meshPhysicalMaterial color="#141F36" metalness={0.8} roughness={0.26} clearcoat={0.55} envMapIntensity={1.7} emissive={k === 1 ? accent2 : accent} emissiveIntensity={0.16 + pop * 0.3} />
                </mesh>
                <mesh position={[-0.12, 0.05, 0.024]}>
                  <circleGeometry args={[0.045, 16]} />
                  <meshBasicMaterial color={[accent, accent2, accentHot][k]} transparent opacity={0.9} />
                </mesh>
                <mesh position={[-0.1, -0.05, 0.024]}>
                  <boxGeometry args={[0.2, 0.024, 0.008]} />
                  <meshBasicMaterial color="#93A6C4" transparent opacity={0.6} />
                </mesh>
                <mesh position={[0.125, 0.03, 0.026]}>
                  <boxGeometry args={[0.09, 0.06, 0.012]} />
                  <meshBasicMaterial color={k === 1 ? accent2 : accent} transparent opacity={0.55 + pop * 0.4} />
                </mesh>
              </group>
            );
          })}
          <PulseRing position={[0, 0.18, 0]} radius={1.3} t={seg(p, 0.06, 0.4)} color={accentHot} />
        </group>
      ) : null}

      {/* ================= v1：一张照片如何变成数字人 ================= */}
      {v === 1 ? (
        <group>
          <BenchPad radius={1.95} accent={accent} glow={wireOn} />
          <DhPedestal accent={accent} accentHot={accentHot} glow={0.4 + wireOn * 0.5} />
          {/* 转台与数字人：随 p 缓慢转过来 */}
          <group rotation={[0, turnt, 0]}>
            <DhBody armLift={0} accent={accent} accentHot={accentHot} glow={0.6 + wireOn * 0.4} />
            <group position={[0, 1.86, 0]} rotation={[0.02, 0, 0]}>
              <DhHead mouth={0.1} accent={accent} accentHot={accentHot} glow={0.6 + wireOn * 0.4} hair={0.4 + wireOn * 0.6} />
              {/* 拓扑线框：扫描后显影 */}
              <mesh scale={1.06}>
                <sphereGeometry args={[0.36, 20, 14]} />
                <meshBasicMaterial color={accent} wireframe transparent opacity={wireOn * 0.42} blending={THREE.AdditiveBlending} depthWrite={false} />
              </mesh>
              {/* 面部特征点：随扫描依次点亮 */}
              {DH_LANDMARKS.map((lm, i) => {
                const on = seg(p, 0.3 + i * 0.032, 0.38 + i * 0.032);
                return (
                  <mesh key={i} geometry={DOT_GEOM} position={lm} scale={0.5 + on * 0.9}>
                    <meshStandardMaterial color={i % 4 === 0 ? accentHot : accent2} emissive={i % 4 === 0 ? accentHot : accent2} emissiveIntensity={0.15 + on * 1.9} metalness={0.3} roughness={0.3} />
                  </mesh>
                );
              })}
            </group>
          </group>
          {/* 扫描光面：自左向右掠过面部 */}
          {scanOn !== null ? (
            <group position={[scanX, 1.86, 0.1]} rotation={[0, scanOn * Math.PI * 0.5, 0]}>
              <mesh>
                <boxGeometry args={[0.016, 1.02, 0.78]} />
                <meshBasicMaterial color={accent} transparent opacity={0.2} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} />
              </mesh>
              <mesh position={[0, 0, 0.39]}>
                <boxGeometry args={[0.03, 1.06, 0.022]} />
                <meshBasicMaterial color={accentHot} transparent opacity={0.95} blending={THREE.AdditiveBlending} depthWrite={false} />
              </mesh>
              <mesh position={[0, 0.53, 0]}>
                <boxGeometry args={[0.05, 0.02, 0.82]} />
                <meshBasicMaterial color={accentHot} transparent opacity={0.7} blending={THREE.AdditiveBlending} depthWrite={false} />
              </mesh>
            </group>
          ) : null}
          {/* 左侧：照片素材架（两张不同角度的参考照） */}
          <group position={[-1.42, 0.1, 0.3]} rotation={[0, 0.72, 0]}>
            <mesh position={[0, 0.05, 0]} castShadow>
              <cylinderGeometry args={[0.24, 0.3, 0.1, 28]} />
              <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.3, 0.3)} clearcoat={0.35} envMapIntensity={1.75} />
            </mesh>
            <mesh position={[0, 0.62, 0]} castShadow>
              <cylinderGeometry args={[0.03, 0.036, 1.06, 14]} />
              <meshPhysicalMaterial color={DARK_METAL} metalness={0.92} roughness={0.26} clearcoat={0.4} envMapIntensity={1.72} />
            </mesh>
            {[0, 1].map((k) => (
              <group key={k} position={[0.06 + k * 0.04, 1.06 + k * 0.02, k === 0 ? 0.1 : -0.1]} rotation={[0.06, k === 0 ? 0.12 : -0.24, k === 0 ? 0.05 : -0.06]}>
                <mesh geometry={DH_PHOTO_GEOM} castShadow>
                  <meshPhysicalMaterial color="#121D30" metalness={0.82} roughness={0.24} clearcoat={0.6} envMapIntensity={1.72} emissive={accent} emissiveIntensity={0.08 + flash * 0.4} />
                </mesh>
                <mesh position={[0, 0.08, 0.018]}>
                  <circleGeometry args={[0.09, 20]} />
                  <meshBasicMaterial color={accentHot} transparent opacity={0.8} />
                </mesh>
                <mesh position={[0, -0.085, 0.018]}>
                  <boxGeometry args={[0.2, 0.1, 0.008]} />
                  <meshBasicMaterial color={accent} transparent opacity={0.55} />
                </mesh>
                <mesh position={[0, 0.215, 0.015]} rotation={[0, 0, Math.PI / 4]}>
                  <boxGeometry args={[0.05, 0.05, 0.02]} />
                  <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} envMapIntensity={1.9} />
                </mesh>
              </group>
            ))}
          </group>
          {/* 右侧：采集相机 + 闪光事件 */}
          <group position={[1.34, 0.1, 0.62]} rotation={[0, -0.68, 0]}>
            {[0, 1, 2].map((i) => {
              const a = (i / 3) * Math.PI * 2 + 0.5;
              return (
                <mesh key={i} position={[Math.cos(a) * 0.14, 0.32, Math.sin(a) * 0.14]} rotation={[Math.sin(a) * 0.34, 0, -Math.cos(a) * 0.34]}>
                  <cylinderGeometry args={[0.02, 0.026, 0.7, 10]} />
                  <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} envMapIntensity={1.75} />
                </mesh>
              );
            })}
            <mesh geometry={DH_CAM_BODY_GEOM} position={[0, 0.88, 0]} castShadow>
              <meshPhysicalMaterial color="#111A2A" metalness={0.88} roughness={0.26} clearcoat={0.5} envMapIntensity={1.72} />
            </mesh>
            <mesh position={[0, 0.88, 0.3]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.085, 0.1, 0.2, 22]} />
              <meshPhysicalMaterial color="#0A111E" metalness={0.9} roughness={0.2} clearcoat={0.6} envMapIntensity={1.75} />
            </mesh>
            <mesh position={[0, 0.88, 0.41]}>
              <circleGeometry args={[0.068, 22]} />
              <meshBasicMaterial color={accentHot} transparent opacity={0.25 + flash * 0.75} />
            </mesh>
            {flash > 0.01 ? (
              <mesh position={[0, 0.88, 0.46]} scale={0.6 + flash * 1.6}>
                <sphereGeometry args={[0.13, 16, 12]} />
                <meshBasicMaterial color={accentHot} transparent opacity={flash * 0.6} blending={THREE.AdditiveBlending} depthWrite={false} />
              </mesh>
            ) : null}
          </group>
          {/* 快门闪光环：打在面部周围 */}
          {flash > 0.01 ? <PulseRing position={[0, 1.86, 0.1]} rotation={[0, 0, 0]} radius={0.55} t={flash} color={accentHot} /> : null}
          <PulseRing position={[0, 0.18, 0]} radius={1.25} t={seg(p, 0.78, 0.98)} color={accent} />
        </group>
      ) : null}

      {/* ================= v2：一句台词，口型对得上吗（微距） ================= */}
      {v === 2 ? (
        <group>
          {/* 只保留肩部以上的近景模型 */}
          <group scale={1.04}>
            <DhBody armLift={0} accent={accent} accentHot={accentHot} glow={0.9} upperOnly />
          </group>
          <group position={[0, 1.86, 0]} rotation={[0.02 + env * 0.03, Math.sin(p * 9) * 0.04 * seg(p, 0.2, 0.4), 0]}>
            <DhHead mouth={mouth} blink={blink} accent={accent} accentHot={accentHot} glow={0.9} hair={1} />
            {/* 口型同步环 */}
            {lipRingT !== null ? <PulseRing position={[0, -0.13, 0.34]} rotation={[0, 0, 0]} radius={0.13} t={lipRingT} color={accent2} tube={0.01} /> : null}
            {/* 耳后拾音器光点 */}
            <mesh position={[0.36, 0.02, 0.06]}>
              <sphereGeometry args={[0.03, 12, 9]} />
              <meshStandardMaterial color={accent2} emissive={accent2} emissiveIntensity={0.6 + env * 1.6} metalness={0.3} roughness={0.3} />
            </mesh>
          </group>
          {/* 金色麦克风：右前方 */}
          <group position={[0.34 + micIn * 0.1, 1.58, 0.52]} rotation={[0.1, -0.5, 0.36 - micIn * 0.12]}>
            <mesh castShadow>
              <cylinderGeometry args={[0.062, 0.075, 0.2, 24]} />
              <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} clearcoat={0.4} envMapIntensity={1.95} />
            </mesh>
            <mesh position={[0, 0.12, 0]}>
              <sphereGeometry args={[0.082, 20, 14]} />
              <meshPhysicalMaterial color="#2A3142" metalness={0.8} roughness={0.5} envMapIntensity={1.4} emissive={accent} emissiveIntensity={0.12 + env * 0.5} />
            </mesh>
            {[-0.04, 0, 0.04].map((y, i) => (
              <mesh key={i} position={[0, 0.13 + y * 0.6, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.078 - Math.abs(y) * 0.3, 0.008, 6, 24]} />
                <meshPhysicalMaterial color={STEEL} metalness={0.95} roughness={0.24} envMapIntensity={1.8} />
              </mesh>
            ))}
            <mesh position={[0, -0.28, 0]}>
              <cylinderGeometry args={[0.02, 0.026, 0.42, 12]} />
              <meshPhysicalMaterial color={DARK_METAL} metalness={0.4} roughness={0.6} envMapIntensity={1.2} />
            </mesh>
            <mesh position={[0, 0.1, 0.02]}>
              <torusGeometry args={[0.12, 0.012, 6, 32]} />
              <meshBasicMaterial color={accentHot} transparent opacity={0.2 + env * 0.6} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
          </group>
          {/* 左侧音频波形屏：语音包络驱动 10 根灯柱 */}
          <group position={[-0.92, 1.56, -0.28]} rotation={[0, 0.52, 0]}>
            <mesh geometry={DH_PANEL_GEOM} scale={[0.72, 0.8, 1]} castShadow>
              <meshPhysicalMaterial color="#0C1626" metalness={0.86} roughness={0.24} normalMap={pbr.plasticN} normalScale={new THREE.Vector2(0.12, 0.12)} clearcoat={0.6} envMapIntensity={1.72} emissive={accent} emissiveIntensity={0.06 + env * 0.2} />
            </mesh>
            {Array.from({ length: 10 }, (_, i) => {
              const h = 0.06 + 0.42 * Math.abs(Math.sin(p * 26 - i * 0.72)) * (0.3 + mouth * 0.7) * seg(p, 0.14, 0.34);
              return (
                <mesh key={i} position={[-0.27 + i * 0.06, -0.16 + h / 2, 0.036]} scale={[1, Math.max(0.08, h / 0.3), 1]}>
                  <boxGeometry args={[0.034, 0.3, 0.012]} />
                  <meshBasicMaterial color={i % 4 === 0 ? accent2 : i % 2 === 0 ? accentHot : accent} transparent opacity={0.35 + mouth * 0.6} blending={THREE.AdditiveBlending} depthWrite={false} />
                </mesh>
              );
            })}
            <mesh position={[0, 0.2, 0.036]}>
              <boxGeometry args={[0.58, 0.016, 0.01]} />
              <meshBasicMaterial color={accentHot} transparent opacity={0.5} />
            </mesh>
          </group>
          {/* 文本 → 语音芯片：飞入麦克风 */}
          {chipFly > 0.01 && chipFly < 0.99 ? (
            <mesh position={arc3([-1.15, 1.5, -0.05], [0.4, 1.72, 0.52], chipFly, 0.22)} rotation={[0.3, p * 4, 0.2]} scale={0.8}>
              <boxGeometry args={[0.1, 0.1, 0.05]} />
              <meshStandardMaterial color={accent2} emissive={accent2} emissiveIntensity={1.6} metalness={0.5} roughness={0.28} />
            </mesh>
          ) : null}
          {/* 语音弧线：麦克风向面部 */}
          {micIn > 0.5 ? (
            <Beam from={[0.4, 1.72, 0.5]} to={[0.06, 1.66, 0.32]} rTop={0.03} rBottom={0.09} color={accent2} opacity={0.1 + mouth * 0.16} segments={12} />
          ) : null}
          <Dust frame={frame} count={26} radius={1.4} yTop={2.5} yBottom={0.9} color={accentHot} size={0.012} opacity={0.28} />
        </group>
      ) : null}

      {/* __V3__ */}

      {/* __V4__ */}

      {/* __V5__ */}

      <Dust frame={frame} count={50} radius={2.8} yTop={3.2} yBottom={-0.1} color={accentHot} size={0.016} opacity={0.32} />
    </ThreeStage>
  );
};

/* __EP28__ */
