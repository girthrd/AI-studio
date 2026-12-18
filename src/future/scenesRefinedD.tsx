import React, { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { SH, SW } from "../gpu/cinematic/theme";
import { StageFloor, StudioLights, ThreeStage, type Cam } from "../gpu/cinematic/three";
import { CinemaEnv } from "../lithography/shorts/ShortsShots";
import { ArcTube, Beam, Dust, GlowOrb, PulseRing, usePbr, type SceneProps } from "./common";
import { arc3, clamp01, ease, eventT, lerp, lerp3, seg } from "./refined";

const W = SW;
const H = SH;
const BG = "#04060E";
const SIZE = { width: W, height: H };

/* ------------------------------------------------------------------ */
/* 组 D 精修场景：EP.21 RAG / EP.22 固态电池 / EP.23 硅光互连            */
/* 所有关键动作由章节进度 p 驱动为一次性叙事；每幕独立机位与安全带构图     */
/* ------------------------------------------------------------------ */

const GOLD = "#D9B36A";
const STEEL = "#2B374A";

/* ---------------------------- 共享小件 ---------------------------- */

type InstItem = {
  pos: [number, number, number];
  rot?: [number, number, number];
  scale?: number | [number, number, number];
};

/** 实例化小件阵列：螺栓、刻度、焊盘、散热栅等重复元素统一走 instancedMesh */
const InstField: React.FC<{
  geometry: THREE.BufferGeometry;
  items: InstItem[];
  color: string;
  metalness?: number;
  roughness?: number;
  emissive?: string;
  emissiveIntensity?: number;
  opacity?: number;
  basic?: boolean;
}> = ({ geometry, items, color, metalness = 0.92, roughness = 0.28, emissive, emissiveIntensity = 0, opacity = 1, basic = false }) => {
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
          transparent={opacity < 1}
          opacity={opacity}
          clearcoat={0.3}
          envMapIntensity={1.7}
        />
      )}
    </instancedMesh>
  );
};

/** 通用机加工平台：圆盘 + 同心刻线 + 外缘刻度 + 螺栓 */
const TICK_GEOM = new THREE.BoxGeometry(0.016, 0.008, 0.085);
const BOLT_GEOM = new THREE.CylinderGeometry(0.03, 0.03, 0.024, 6);

const TechPlatform: React.FC<{ radius: number; accent: string; glow: number; y?: number }> = ({ radius, accent, glow, y = 0 }) => {
  const pbr = usePbr();
  const ticks = useMemo(
    () =>
      Array.from({ length: 20 }, (_, i) => {
        const a = (i / 20) * Math.PI * 2;
        return {
          pos: [Math.sin(a) * (radius - 0.09), 0.106, Math.cos(a) * (radius - 0.09)] as [number, number, number],
          rot: [0, a, 0] as [number, number, number],
        };
      }),
    [radius],
  );
  const bolts = useMemo(
    () =>
      Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * Math.PI * 2 + 0.25;
        return { pos: [Math.cos(a) * (radius - 0.17), 0.118, Math.sin(a) * (radius - 0.17)] as [number, number, number] };
      }),
    [radius],
  );
  return (
    <group position={[0, y, 0]}>
      <mesh position={[0, 0.03, 0]} receiveShadow>
        <cylinderGeometry args={[radius, radius + 0.06, 0.1, 64]} />
        <meshPhysicalMaterial
          color="#0A1220"
          metalness={0.92}
          roughness={0.34}
          normalMap={pbr.brushedN}
          normalScale={new THREE.Vector2(0.4, 0.4)}
          clearcoat={0.3}
          envMapIntensity={1.6}
        />
      </mesh>
      <mesh position={[0, 0.085, 0]} receiveShadow>
        <cylinderGeometry args={[radius - 0.09, radius - 0.07, 0.02, 64]} />
        <meshPhysicalMaterial
          color="#111B2C"
          metalness={0.9}
          roughness={0.38}
          normalMap={pbr.aluN}
          normalScale={new THREE.Vector2(0.28, 0.28)}
          clearcoat={0.35}
          envMapIntensity={1.55}
        />
      </mesh>
      {[radius * 0.4, radius * 0.68, radius * 0.92].map((r, i) => (
        <mesh key={i} position={[0, 0.098, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[r, 0.005, 6, 96]} />
          <meshBasicMaterial
            color={i === 1 ? accent : "#5E7396"}
            transparent
            opacity={i === 1 ? 0.18 + glow * 0.3 : 0.2}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      ))}
      <InstField geometry={TICK_GEOM} items={ticks} color={accent} basic opacity={0.18 + glow * 0.28} />
      <InstField geometry={BOLT_GEOM} items={bolts} color={STEEL} metalness={0.95} roughness={0.28} />
    </group>
  );
};

/* ================================================================== */
/* EP.21 · RAG：开卷考试的知识检索台                                     */
/* ================================================================== */

const RAG_DOC_GEOM = new RoundedBoxGeometry(0.42, 0.6, 0.11, 3, 0.035);
const RAG_SPINE_GEOM = new RoundedBoxGeometry(0.055, 0.52, 0.125, 2, 0.02);
const RAG_TAB_GEOM = new RoundedBoxGeometry(0.16, 0.08, 0.05, 2, 0.015);
const RAG_SLAB_GEOM = new RoundedBoxGeometry(0.94, 0.68, 0.07, 4, 0.04);
const RAG_SLAB_FRAME_GEOM = new RoundedBoxGeometry(1.0, 0.74, 0.035, 3, 0.035);
const RAG_CHIP_GEOM = new RoundedBoxGeometry(0.15, 0.075, 0.035, 2, 0.015);
const RAG_TICKET_GEOM = new RoundedBoxGeometry(0.28, 0.09, 0.2, 3, 0.03);
const RAG_GHOST_GEOM = new RoundedBoxGeometry(0.62, 0.5, 0.035, 3, 0.03);
const RAG_STRIP_GEOM = new RoundedBoxGeometry(0.29, 0.34, 0.05, 2, 0.02);
const RAG_FOLIO_FRAME_GEOM = new RoundedBoxGeometry(0.78, 0.88, 0.05, 3, 0.03);
const RAG_CARD_GEOM = new RoundedBoxGeometry(0.26, 0.34, 0.025, 3, 0.02);

/* 档案墙：半圆弧排列的七本资料册 */
const RAG_DOC_ANGLES = [-1.0, -0.67, -0.33, 0, 0.33, 0.67, 1.0];
const RAG_DOCS = RAG_DOC_ANGLES.map((a, i) => ({
  a,
  pos: [Math.sin(a) * 2.25, 0.74, -Math.cos(a) * 2.25 - 0.1] as [number, number, number],
  rotY: -a * 0.62,
  colIdx: i % 3,
  bars: [0.24, 0.18, 0.22, 0.14].map((w, r) => ({ w, y: 0.1 - r * 0.085 })),
}));

/* 四步检索的四个编码台与文档切片起点 */
const RAG_CHUNKS = [
  { sx: -0.16, sy: 0.17, tx: -0.84, rz: -0.05 },
  { sx: -0.16, sy: -0.17, tx: -0.28, rz: 0.04 },
  { sx: 0.16, sy: 0.17, tx: 0.28, rz: -0.04 },
  { sx: 0.16, sy: -0.17, tx: 0.84, rz: 0.05 },
];

/* 知识库控制台（v2 微距） */
const RAG_CONSOLE_FRAME_GEOM = new RoundedBoxGeometry(1.06, 0.86, 0.12, 4, 0.06);
const RAG_CONSOLE_GLASS_GEOM = new RoundedBoxGeometry(0.92, 0.72, 0.03, 3, 0.03);
const RAG_SLOT_GEOM = new RoundedBoxGeometry(0.78, 0.155, 0.025, 2, 0.02);
const RAG_CASSETTE_GEOM = new RoundedBoxGeometry(0.26, 0.12, 0.3, 3, 0.035);
const RAG_MAG_GEOM = new RoundedBoxGeometry(0.34, 0.74, 0.1, 3, 0.025);
const RAG_TRAY_GEOM = new RoundedBoxGeometry(1.02, 0.09, 0.44, 3, 0.03);

/* 引用核验（v3 微距） */
const RAG_CLAIM_GEOM = new RoundedBoxGeometry(0.88, 0.9, 0.06, 4, 0.04);
const RAG_FOLDER_GEOM = new RoundedBoxGeometry(0.3, 0.34, 0.07, 3, 0.025);
const RAG_FOLDER_TAB_GEOM = new RoundedBoxGeometry(0.14, 0.07, 0.075, 2, 0.015);

/* 多路召回（v4 俯视） */
const RAG_BENCH_GEOM = new RoundedBoxGeometry(1.18, 0.86, 0.07, 3, 0.04);
const RAG_STATION_A_GEOM = new RoundedBoxGeometry(0.42, 0.28, 0.34, 3, 0.04);
const RAG_STATION_B_GEOM = new RoundedBoxGeometry(0.26, 0.1, 0.26, 2, 0.02);
const RAG_KEY_GEOM = new RoundedBoxGeometry(0.1, 0.06, 0.1, 2, 0.018);

/* 新搜索入口（v5 英雄镜头） */
const RAG_MONO_GEOM = new RoundedBoxGeometry(0.86, 1.12, 0.18, 4, 0.07);
const RAG_BLADE_GEOM = new RoundedBoxGeometry(0.1, 0.3, 0.025, 2, 0.02);
const RAG_LINK_GEOM = new RoundedBoxGeometry(0.34, 0.22, 0.045, 2, 0.025);
const RAG_BOARD_GEOM = new RoundedBoxGeometry(1.32, 1.02, 0.06, 3, 0.04);

/* 机位：每幕独立景别与运动，含两幕微距、一幕俯视 */
const ragCam = (v: number, p: number): Cam => {
  switch (v) {
    case 0: {
      // 建立镜头：从高处缓慢推近，交代档案墙、回答终端与提问站
      const k = ease(p);
      const a = -0.46 + k * 0.3;
      const r = 9.0 - k * 1.1;
      return { pos: [Math.sin(a) * r, 2.6 - k * 0.4, Math.cos(a) * r], look: [0, 0.2 + k * 0.05, 0], fov: 42 };
    }
    case 1: {
      // 中景绕行：跟随切片→向量→匹配→答案的组合过程
      const k = ease(p);
      const a = -0.34 + k * 0.6;
      const r = 7.1 - k * 0.7;
      return { pos: [Math.sin(a) * r, 1.9 - k * 0.24, Math.cos(a) * r], look: [0, 0.42, 0.06], fov: 42 };
    }
    case 2: {
      // 微距：贴近知识库控制台与插槽，看片段装进上下文
      const k = ease(p);
      const a = -0.3 + k * 0.42;
      const r = 5.7 - k * 0.5;
      return { pos: [Math.sin(a) * r, 1.38 - k * 0.06, Math.cos(a) * r], look: [0.03, 0.5, 0.12], fov: 37 };
    }
    case 3: {
      // 微距特写：引用溯源卡与左侧来源档案，扫描条逐行核验
      const k = ease(p);
      const a = -0.36 + k * 0.48;
      const r = 5.3 - k * 0.5;
      return { pos: [Math.sin(a) * r, 1.34 - k * 0.08, Math.cos(a) * r], look: [0.0, 0.56, 0.12], fov: 36 };
    }
    case 4: {
      // 俯视等距：三路召回汇入重排板，看候选被重新排序
      const k = ease(p);
      const a = 0.44 - k * 0.1;
      const r = 6.6 - k * 0.6;
      return { pos: [Math.sin(a) * r * 0.85, 5.7 - k * 0.45, Math.cos(a) * r], look: [0, 0.24, 0.06], fov: 40 };
    }
    default: {
      // 低机位英雄镜头：从旧链接墙转向新答案入口
      const k = ease(p);
      const a = -0.2 - k * 0.34;
      const r = 8.7 - k * 0.7;
      return { pos: [Math.sin(a) * r, 1.62 - k * 0.08, Math.cos(a) * r], look: [0.02, 0.16, 0.05], fov: 42 };
    }
  }
};

/* v3：三条溯源曲线（引用标签 → 来源档案 / 空槽） */
const RAG_CLAIM_TAG_X = 0.45;
const RAG_CLAIM_ROWS = [1.2, 0.96, 0.72];
const RAG_FOLDER_POS: [number, number, number][] = [
  [-0.62, 1.16, -0.16],
  [-0.66, 0.9, -0.1],
  [-0.6, 0.64, -0.04],
];
const RAG_FOLDER_ROT = [0.42, 0.38, 0.34];
const RAG_TRACE_CURVES = RAG_CLAIM_ROWS.map((y, i) => {
  const f = RAG_FOLDER_POS[i];
  return new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(RAG_CLAIM_TAG_X - 0.08, y, 0.39),
    new THREE.Vector3((RAG_CLAIM_TAG_X + f[0]) / 2, y + 0.34, 0.27),
    new THREE.Vector3(f[0] + 0.16, f[1] + 0.02, f[2] + 0.05),
  );
});

/* v4：重排板槽位（列 0..2，行 0=上位 / 1=下位）与三路召回站 */
const RAG_TILT = -0.42;
const RAG_BOARD_CENTER: [number, number, number] = [0, 0.82, 0.02];
const ragSlot = (col: number, row: number, out = 0.06): [number, number, number] => {
  const lx = (col - 1) * 0.38;
  const ly = row === 0 ? 0.2 : -0.2;
  const cs = Math.cos(RAG_TILT);
  const sn = Math.sin(RAG_TILT);
  return [RAG_BOARD_CENTER[0] + lx, RAG_BOARD_CENTER[1] + ly * cs, RAG_BOARD_CENTER[2] + ly * sn + out];
};
const RAG_SOURCES = [
  { pos: [-0.95, 0.56, -0.46] as [number, number, number], yaw: 0.45 },
  { pos: [0, 0.62, -0.92] as [number, number, number], yaw: 0.1 },
  { pos: [0.95, 0.56, -0.46] as [number, number, number], yaw: -0.42 },
];
const RAG_WINNER = [1, 0, 1];

/* v5：旧搜索链接墙九宫格（三块低质链接会被剔除）与可开合光圈 */
const RAG_LINKS = Array.from({ length: 9 }, (_, i) => {
  const col = i % 3;
  const row = Math.floor(i / 3);
  return {
    i,
    lx: (col - 1) * 0.4,
    ly: 0.3 - row * 0.3,
    good: i !== 2 && i !== 4 && i !== 7,
    order: (i * 5) % 9,
    colIdx: i % 3,
  };
});
const RAG_BOARD_YAW = 0.42;
const ragBoardWorld = (lx: number, ly: number, lz = 0.08): [number, number, number] => {
  const c = Math.cos(RAG_BOARD_YAW);
  const s = Math.sin(RAG_BOARD_YAW);
  return [-0.86 + lx * c + lz * s, 1.06 + ly, -0.32 - lx * s + lz * c];
};

export const RagScene: React.FC<SceneProps> = ({ frame, dur, v, accent, accentHot, accent2 }) => {
  const p = clamp01(frame / (dur - 1));
  const cam = ragCam(v, p);
  const pbr = usePbr();
  const colors = [accent, accent2, accentHot];

  /* v0 时间轴 */
  const grounded = seg(p, 0.7, 0.9);
  const guessIn = seg(p, 0.12, 0.34) * (1 - seg(p, 0.68, 0.82));
  const ringWake = eventT(p, 0.3, 0.28);
  const ringGround = eventT(p, 0.8, 0.2);
  const askK = seg(p, 0.05, 0.28);
  const capsulePos = arc3([-1.55, 0.62, 0.85], [0, 1.74, 0.56], askK, 0.38);
  const queryBeamEnv = seg(p, 0.24, 0.32) * (1 - seg(p, 0.48, 0.58));

  /* v1 时间轴 */
  const qMove = seg(p, 0.44, 0.58);
  const qDock = seg(p, 0.74, 0.88);
  const qBase = arc3([-1.2, 1.08, 0.55], [0, 1.6, 0.42], qMove, 0.35);
  const qPos1 = lerp3([qBase[0], qBase[1] + Math.sin(p * 44) * 0.012 * qMove, qBase[2]], [0, 1.52, 0.72], qDock);
  const scanBeamEnv = Math.sin(clamp01((p - 0.56) / 0.15) * Math.PI);

  /* v2 时间轴 */
  const swapOut = seg(p, 0.66, 0.82);
  const newDock = seg(p, 0.72, 0.88);
  const newPos = arc3([0.66, 0.58, 0.42], [0.38, 0.645, 0.5], newDock, 0.22);

  return (
    <ThreeStage {...SIZE} dpr={1.5} bg={BG} fog={[11, 32]} env={0.34} shadows filmic exposure={1.07} cam={cam}>
      <StudioLights keyIntensity={1.85} rimColor={accent} rimIntensity={26} fillColor={accent2} />
      <CinemaEnv intensity={0.52} />
      <StageFloor y={-0.52} size={28} color="#05070F" />

      {/* ============================ v0 建立：硬编 → 检索 → 有据 ============================ */}
      {v === 0 ? (
        <group>
          <TechPlatform radius={1.92} accent={accent} glow={0.2 + grounded * 0.6} />

          {/* 档案墙七本资料册 */}
          {RAG_DOCS.map((doc, i) => {
            const wake = seg(p, 0.34 + i * 0.03, 0.5 + i * 0.03);
            const chosen = i === 1 || i === 3 || i === 5;
            const order = i === 1 ? 0 : i === 3 ? 1 : 2;
            const ret = chosen ? seg(p, 0.54 + order * 0.05, 0.68 + order * 0.05) : 0;
            const col = colors[doc.colIdx];
            const lit = wake * 0.22 + ret * 0.78;
            const lift = chosen ? ret * 0.07 : 0;
            return (
              <group key={i} position={[doc.pos[0], doc.pos[1] + lift, doc.pos[2]]} rotation={[0, doc.rotY, 0]}>
                <mesh geometry={RAG_DOC_GEOM} castShadow>
                  <meshPhysicalMaterial
                    color="#0B1626"
                    metalness={0.66}
                    roughness={0.3}
                    normalMap={pbr.aluN}
                    normalScale={new THREE.Vector2(0.22, 0.22)}
                    clearcoat={0.55}
                    envMapIntensity={1.55}
                    emissive={col}
                    emissiveIntensity={0.05 + lit * 0.42}
                  />
                </mesh>
                <mesh geometry={RAG_SPINE_GEOM} position={[-0.205, 0, 0]} castShadow>
                  <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.26} clearcoat={0.4} envMapIntensity={1.75} />
                </mesh>
                <mesh geometry={RAG_TAB_GEOM} position={[0.06, 0.325, 0.01]}>
                  <meshPhysicalMaterial color={GOLD} metalness={0.95} roughness={0.24} clearcoat={0.4} envMapIntensity={1.8} />
                </mesh>
                <mesh position={[0.02, 0.2, 0.058]}>
                  <boxGeometry args={[0.26, 0.032, 0.01]} />
                  <meshBasicMaterial color={chosen && ret > 0.1 ? accentHot : col} transparent opacity={0.35 + lit * 0.6} />
                </mesh>
                {doc.bars.map((b, bi) => (
                  <mesh key={bi} position={[-0.11 + b.w / 2, b.y, 0.058]}>
                    <boxGeometry args={[b.w, 0.022, 0.01]} />
                    <meshBasicMaterial color={chosen && ret > 0.1 ? accentHot : "#8FA3C0"} transparent opacity={0.22 + lit * 0.52} />
                  </mesh>
                ))}
                <mesh position={[0, -0.255, 0.058]}>
                  <boxGeometry args={[0.3, 0.014, 0.012]} />
                  <meshBasicMaterial color={col} transparent opacity={0.22 + lit * 0.72} blending={THREE.AdditiveBlending} depthWrite={false} />
                </mesh>
              </group>
            );
          })}

          {/* 回答终端：先输出琥珀色猜测，再切换为带引用的青色答案 */}
          <group position={[0, 0, 0.35]}>
            <mesh position={[0, 0.12, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[0.5, 0.62, 0.24, 40]} />
              <meshPhysicalMaterial
                color={STEEL}
                metalness={0.94}
                roughness={0.28}
                normalMap={pbr.brushedN}
                normalScale={new THREE.Vector2(0.3, 0.3)}
                clearcoat={0.35}
                envMapIntensity={1.75}
              />
            </mesh>
            <mesh position={[0, 0.255, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.4, 0.014, 8, 48]} />
              <meshBasicMaterial color={accent} transparent opacity={0.25 + grounded * 0.55} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
            <group position={[0, 0.98, 0]} rotation={[-0.07, 0, 0]}>
              <mesh geometry={RAG_SLAB_FRAME_GEOM} position={[0, 0, -0.035]} castShadow>
                <meshPhysicalMaterial color={STEEL} metalness={0.95} roughness={0.25} clearcoat={0.4} envMapIntensity={1.8} />
              </mesh>
              <mesh geometry={RAG_SLAB_GEOM} castShadow>
                <meshPhysicalMaterial
                  color="#0C1728"
                  metalness={0.72}
                  roughness={0.24}
                  normalMap={pbr.aluN}
                  normalScale={new THREE.Vector2(0.16, 0.16)}
                  clearcoat={0.68}
                  envMapIntensity={1.6}
                  emissive={grounded > 0.5 ? accent : accent2}
                  emissiveIntensity={0.12 + grounded * 0.3}
                />
              </mesh>
              {/* 状态灯与标题条 */}
              <mesh position={[-0.34, 0.3, 0.042]}>
                <sphereGeometry args={[0.026, 12, 8]} />
                <meshStandardMaterial
                  color={grounded > 0.5 ? accent : accent2}
                  emissive={grounded > 0.5 ? accent : accent2}
                  emissiveIntensity={0.7 + (1 - grounded) * 1.2}
                  metalness={0.3}
                  roughness={0.3}
                />
              </mesh>
              <mesh position={[-0.14, 0.24, 0.042]}>
                <boxGeometry args={[0.36, 0.036, 0.012]} />
                <meshBasicMaterial color={grounded > 0.5 ? accentHot : accent2} transparent opacity={0.55 + grounded * 0.35} />
              </mesh>
              {/* 回答正文：琥珀猜测 → 青色有据 */}
              {[0, 1, 2, 3].map((i) => {
                const w = [0.55, 0.46, 0.58, 0.34][i];
                return (
                  <group key={i}>
                    <mesh position={[-0.34 + w / 2, 0.13 - i * 0.095, 0.042]}>
                      <boxGeometry args={[w, 0.026, 0.01]} />
                      <meshBasicMaterial color={accent2} transparent opacity={(1 - grounded) * 0.78} depthWrite={false} />
                    </mesh>
                    <mesh position={[-0.34 + w / 2, 0.13 - i * 0.095, 0.044]}>
                      <boxGeometry args={[w, 0.026, 0.01]} />
                      <meshBasicMaterial color={i === 2 ? accentHot : accent} transparent opacity={grounded * 0.88} depthWrite={false} />
                    </mesh>
                  </group>
                );
              })}
              {/* 引用标签：随 grounded 逐个弹出 */}
              {[0, 1, 2].map((k) => {
                const c = seg(p, 0.78 + k * 0.05, 0.88 + k * 0.05);
                if (c <= 0.01) return null;
                return (
                  <group key={k} position={[0.37, 0.135 - k * 0.11, 0.05 + c * 0.06]} scale={c}>
                    <mesh geometry={RAG_CHIP_GEOM}>
                      <meshStandardMaterial color="#FFE2A8" emissive={GOLD} emissiveIntensity={1.25} metalness={0.8} roughness={0.24} />
                    </mesh>
                    <mesh position={[0, 0, 0.022]}>
                      <boxGeometry args={[0.08, 0.016, 0.008]} />
                      <meshBasicMaterial color="#3A2A0E" />
                    </mesh>
                  </group>
                );
              })}
            </group>
          </group>

          {/* 模型硬编的“猜测卡”：从终端升起、发抖、随后被有据答案取代 */}
          {guessIn > 0.01
            ? (() => {
                const rise = seg(p, 0.12, 0.34);
                const fall = seg(p, 0.68, 0.82);
                const wob = Math.sin(p * 130) * 0.028 * guessIn;
                const y = 1.18 + rise * 0.22 - fall * 0.25;
                const z = 0.68 + rise * 0.1;
                return (
                  <group position={[0.08 + wob * 0.22, y, z]} rotation={[0.06, 0.1, wob]} scale={0.9}>
                    <mesh geometry={RAG_GHOST_GEOM}>
                      <meshPhysicalMaterial
                        color="#0E1726"
                        metalness={0.62}
                        roughness={0.28}
                        clearcoat={0.55}
                        envMapIntensity={1.55}
                        emissive={accent2}
                        emissiveIntensity={0.06 + 0.05 * Math.sin(p * 95)}
                        transparent
                        opacity={guessIn}
                      />
                    </mesh>
                    <mesh position={[-0.02, 0.17, 0.025]}>
                      <boxGeometry args={[0.24, 0.03, 0.01]} />
                      <meshBasicMaterial color={accent2} transparent opacity={guessIn * 0.9} />
                    </mesh>
                    {[0.05, -0.02, -0.09].map((ly, i) => (
                      <mesh key={i} position={[-0.13 + [0.28, 0.2, 0.26][i] / 2, ly, 0.025]}>
                        <boxGeometry args={[[0.28, 0.2, 0.26][i], 0.024, 0.01]} />
                        <meshBasicMaterial color={accent2} transparent opacity={guessIn * 0.62} />
                      </mesh>
                    ))}
                    <mesh position={[0.02, -0.19, 0.03]}>
                      <boxGeometry args={[0.13, 0.045, 0.015]} />
                      <meshStandardMaterial color={accent2} emissive={accent2} emissiveIntensity={1.2} metalness={0.4} roughness={0.3} transparent opacity={guessIn} />
                    </mesh>
                  </group>
                );
              })()
            : null}

          {/* 提问站与提问胶囊 */}
          <group position={[-1.55, 0, 0.85]}>
            <mesh position={[0, 0.14, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[0.26, 0.34, 0.28, 28]} />
              <meshPhysicalMaterial
                color={STEEL}
                metalness={0.94}
                roughness={0.28}
                normalMap={pbr.brushedN}
                normalScale={new THREE.Vector2(0.28, 0.28)}
                clearcoat={0.35}
                envMapIntensity={1.75}
              />
            </mesh>
            <mesh position={[0, 0.3, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.24, 0.012, 8, 36]} />
              <meshBasicMaterial color={accent} transparent opacity={0.16 + (1 - askK) * 0.55} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
            <mesh position={[0, 0.36, 0]} rotation={[0, 0.5, 0]}>
              <boxGeometry args={[0.16, 0.03, 0.1]} />
              <meshPhysicalMaterial color={GOLD} metalness={0.95} roughness={0.24} clearcoat={0.4} envMapIntensity={1.8} />
            </mesh>
          </group>
          <group position={[capsulePos[0], capsulePos[1] + Math.sin(p * 46) * 0.015 * askK, capsulePos[2]]} rotation={[0.08, -0.12 + askK * 0.12, 0]}>
            <mesh geometry={RAG_TICKET_GEOM} castShadow>
              <meshPhysicalMaterial
                color="#122033"
                metalness={0.8}
                roughness={0.24}
                clearcoat={0.65}
                envMapIntensity={1.65}
                emissive={accent}
                emissiveIntensity={0.16 + askK * 0.2}
              />
            </mesh>
            <mesh position={[0, 0.055, 0]}>
              <boxGeometry args={[0.16, 0.016, 0.05]} />
              <meshBasicMaterial color={accentHot} transparent opacity={0.85} />
            </mesh>
            <mesh position={[-0.1, 0.09, -0.02]}>
              <cylinderGeometry args={[0.008, 0.008, 0.1, 8]} />
              <meshPhysicalMaterial color={STEEL} metalness={0.9} roughness={0.25} envMapIntensity={1.7} />
            </mesh>
            <mesh position={[-0.1, 0.15, -0.02]}>
              <sphereGeometry args={[0.022, 12, 8]} />
              <meshStandardMaterial color={accentHot} emissive={accent} emissiveIntensity={1.4} metalness={0.3} roughness={0.3} />
            </mesh>
          </group>

          {/* 提问注入终端的细光束 */}
          {queryBeamEnv > 0.01 ? (
            <Beam from={[capsulePos[0], capsulePos[1] - 0.1, capsulePos[2]]} to={[0, 1.3, 0.44]} rTop={0.07} rBottom={0.015} color={accentHot} opacity={0.26 * queryBeamEnv} segments={14} />
          ) : null}

          {/* 三条检索命中：资料册 → 回答终端 */}
          {[1, 3, 5].map((di, k) => {
            const doc = RAG_DOCS[di];
            const start = 0.52 + k * 0.05;
            const tt = clamp01((p - start) / 0.2);
            if (tt <= 0.01 || tt >= 1) return null;
            const env = Math.sin(tt * Math.PI);
            const from: [number, number, number] = [doc.pos[0], doc.pos[1] + 0.36, doc.pos[2] + 0.1];
            const to: [number, number, number] = [0, 1.3, 0.44];
            const packet = arc3(from, to, tt, 0.34);
            return (
              <group key={di}>
                <Beam from={from} to={to} rTop={0.02} rBottom={0.07} color={colors[doc.colIdx]} opacity={0.24 * env} segments={12} />
                <mesh geometry={RAG_CHIP_GEOM} position={packet} scale={1 + env * 0.25} rotation={[0.2, tt * 2.4, 0.1]}>
                  <meshStandardMaterial color={accentHot} emissive={colors[doc.colIdx]} emissiveIntensity={1.7} metalness={0.4} roughness={0.28} />
                </mesh>
              </group>
            );
          })}
          {ringWake !== null ? <PulseRing position={[0, 0.12, 0]} radius={1.78} t={ringWake} color={accent} /> : null}
          {ringGround !== null ? <PulseRing position={[0, 0.12, 0.25]} radius={1.2} t={ringGround} color={accentHot} /> : null}
        </group>
      ) : null}

      {/* ============================ v1 四步检索：切片 → 向量 → 匹配 → 答案 ============================ */}
      {v === 1 ? (
        <group>
          <TechPlatform radius={1.86} accent={accent} glow={0.28 + 0.5 * seg(p, 0.7, 0.92)} />

          {/* 文档架背板 */}
          <group position={[0, 1.3, -0.8]} rotation={[-0.12, 0, 0]}>
            <mesh geometry={RAG_FOLIO_FRAME_GEOM} castShadow>
              <meshPhysicalMaterial
                color={STEEL}
                metalness={0.94}
                roughness={0.27}
                normalMap={pbr.brushedN}
                normalScale={new THREE.Vector2(0.28, 0.28)}
                clearcoat={0.4}
                envMapIntensity={1.75}
              />
            </mesh>
            <mesh position={[0, 0, -0.032]}>
              <boxGeometry args={[0.66, 0.76, 0.02]} />
              <meshPhysicalMaterial color="#0A1322" metalness={0.7} roughness={0.42} envMapIntensity={1.4} />
            </mesh>
            {[-0.36, 0.36].map((x) => (
              <mesh key={x} position={[x, 0, 0.045]}>
                <boxGeometry args={[0.045, 0.62, 0.035]} />
                <meshPhysicalMaterial color={GOLD} metalness={0.95} roughness={0.24} clearcoat={0.4} envMapIntensity={1.8} />
              </mesh>
            ))}
          </group>

          {/* 四个编码台 */}
          {RAG_CHUNKS.map((c, i) => (
            <group key={`ped-${i}`} position={[c.tx, 0, 0.32]}>
              <mesh position={[0, 0.18, 0]} castShadow receiveShadow>
                <cylinderGeometry args={[0.17, 0.23, 0.34, 28]} />
                <meshPhysicalMaterial
                  color={STEEL}
                  metalness={0.94}
                  roughness={0.28}
                  normalMap={pbr.brushedN}
                  normalScale={new THREE.Vector2(0.28, 0.28)}
                  clearcoat={0.35}
                  envMapIntensity={1.75}
                />
              </mesh>
              <mesh position={[0, 0.385, 0]}>
                <cylinderGeometry args={[0.15, 0.16, 0.055, 28]} />
                <meshPhysicalMaterial color="#0E1726" metalness={0.9} roughness={0.28} clearcoat={0.5} envMapIntensity={1.6} />
              </mesh>
              <mesh position={[0, 0.418, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.19, 0.011, 8, 40]} />
                <meshBasicMaterial
                  color={i === 1 || i === 2 ? accentHot : accent}
                  transparent
                  opacity={0.16 + (i === 1 || i === 2 ? seg(p, 0.6, 0.72) * 0.75 : 0.25)}
                  blending={THREE.AdditiveBlending}
                  depthWrite={false}
                />
              </mesh>
            </group>
          ))}

          {/* 切片：从文档架分离后飞入四个编码台 */}
          {RAG_CHUNKS.map((c, i) => {
            const split = seg(p, 0.03, 0.12);
            const fly = seg(p, 0.12 + i * 0.035, 0.32 + i * 0.035);
            const shelf: [number, number, number] = [c.sx + Math.sign(c.sx) * split * 0.035, 1.3 + c.sy, -0.75];
            const target: [number, number, number] = [c.tx, 0.63, 0.32];
            const basePos = arc3(shelf, target, fly, 0.42);
            const embed = seg(p, 0.3 + i * 0.03, 0.46 + i * 0.03);
            const sel = i === 1 || i === 2;
            const rise = sel ? seg(p, 0.62, 0.72) : 0;
            const pick = sel ? seg(p, 0.72, 0.9) : 0;
            const rejected = !sel ? seg(p, 0.64, 0.8) : 0;
            const startPos: [number, number, number] = [basePos[0], basePos[1] + rise * 0.1, basePos[2]];
            const ansPos: [number, number, number] = [i === 1 ? -0.19 : 0.19, 1.13, 0.72];
            const pos = sel ? arc3(startPos, ansPos, pick, 0.24) : startPos;
            const glow = clamp01(0.12 + embed * 0.3 + (sel ? rise * 0.46 + pick * 0.2 : -rejected * 0.1));
            const col = i === 1 || i === 2 ? accent : accent2;
            return (
              <group key={`chunk-${i}`} position={pos} rotation={[lerp(-0.12, 0, fly), 0, lerp(0, c.rz, fly)]} scale={1 + pick * 0.12}>
                <mesh geometry={RAG_STRIP_GEOM} castShadow>
                  <meshPhysicalMaterial
                    color="#0D1A2C"
                    metalness={0.66}
                    roughness={0.26}
                    normalMap={pbr.aluN}
                    normalScale={new THREE.Vector2(0.2, 0.2)}
                    clearcoat={0.62}
                    envMapIntensity={1.6}
                    emissive={col}
                    emissiveIntensity={glow * 0.72}
                  />
                </mesh>
                <mesh position={[-0.02, 0.08, 0.028]}>
                  <boxGeometry args={[0.18, 0.026, 0.01]} />
                  <meshBasicMaterial color={sel && rise > 0.1 ? accentHot : "#93A8C6"} transparent opacity={0.45 + glow * 0.5} />
                </mesh>
                <mesh position={[-0.03, 0.025, 0.028]}>
                  <boxGeometry args={[0.16, 0.02, 0.01]} />
                  <meshBasicMaterial color={sel && rise > 0.1 ? accentHot : "#7F93B2"} transparent opacity={0.3 + glow * 0.4} />
                </mesh>
                <mesh position={[-0.01, -0.06, 0.028]}>
                  <boxGeometry args={[0.2, 0.02, 0.01]} />
                  <meshBasicMaterial color={sel && rise > 0.1 ? accentHot : "#7F93B2"} transparent opacity={0.3 + glow * 0.4} />
                </mesh>
                <mesh position={[0, -0.14, 0.03]}>
                  <boxGeometry args={[0.22, 0.014, 0.012]} />
                  <meshBasicMaterial color={col} transparent opacity={0.3 + embed * 0.6} blending={THREE.AdditiveBlending} depthWrite={false} />
                </mesh>
              </group>
            );
          })}

          {/* 向量条：嵌入完成后留在编码台上方（被选中的切片离开后仍保留索引） */}
          {RAG_CHUNKS.map((c, i) => {
            const embed = seg(p, 0.34 + i * 0.03, 0.5 + i * 0.03);
            if (embed <= 0.01) return null;
            const sel = i === 1 || i === 2;
            const pick = sel ? seg(p, 0.72, 0.9) : 0;
            const dim = sel ? 1 - pick * 0.35 : 1 - seg(p, 0.64, 0.8) * 0.55;
            return (
              <group key={`vec-${i}`} position={[c.tx, 0.9, 0.28]}>
                {[0.2, 0.27, 0.34].map((w, bi) => {
                  const on = seg(p, 0.34 + i * 0.03 + bi * 0.025, 0.46 + i * 0.03 + bi * 0.025);
                  return (
                    <mesh key={bi} position={[(bi % 2 === 0 ? -1 : 1) * (w / 2 - 0.17), bi * 0.075 - 0.075, 0]} scale={[1, on, 1]}>
                      <boxGeometry args={[w, 0.045, 0.045]} />
                      <meshStandardMaterial
                        color={sel ? accentHot : accent2}
                        emissive={sel ? accent : accent2}
                        emissiveIntensity={(0.5 + on * 1.2) * dim}
                        metalness={0.45}
                        roughness={0.28}
                      />
                    </mesh>
                  );
                })}
              </group>
            );
          })}

          {/* 提问胶囊：从左侧支架移入阵列上方，扫过向量后停靠在答案卡顶部 */}
          <group position={[-1.2, 0, 0.55]}>
            <mesh position={[0, 0.34, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[0.14, 0.2, 0.68, 24]} />
              <meshPhysicalMaterial
                color={STEEL}
                metalness={0.94}
                roughness={0.28}
                normalMap={pbr.brushedN}
                normalScale={new THREE.Vector2(0.28, 0.28)}
                clearcoat={0.35}
                envMapIntensity={1.75}
              />
            </mesh>
            <mesh position={[0, 0.7, 0]}>
              <cylinderGeometry args={[0.13, 0.13, 0.04, 24]} />
              <meshPhysicalMaterial color="#0E1726" metalness={0.9} roughness={0.28} clearcoat={0.5} envMapIntensity={1.6} />
            </mesh>
            <mesh position={[0, 0.73, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.15, 0.01, 8, 36]} />
              <meshBasicMaterial color={accent} transparent opacity={0.2 + (1 - qMove) * 0.55} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
          </group>
          <group position={qPos1} rotation={[0.06, -0.1 + qMove * 0.1, 0]}>
            <mesh geometry={RAG_TICKET_GEOM} castShadow>
              <meshPhysicalMaterial
                color="#122033"
                metalness={0.8}
                roughness={0.24}
                clearcoat={0.65}
                envMapIntensity={1.65}
                emissive={accentHot}
                emissiveIntensity={0.16 + qMove * 0.2}
              />
            </mesh>
            <mesh position={[0, 0.055, 0]}>
              <boxGeometry args={[0.16, 0.016, 0.05]} />
              <meshBasicMaterial color={accentHot} transparent opacity={0.85} />
            </mesh>
            <mesh position={[-0.1, 0.09, -0.02]}>
              <cylinderGeometry args={[0.008, 0.008, 0.1, 8]} />
              <meshPhysicalMaterial color={STEEL} metalness={0.9} roughness={0.25} envMapIntensity={1.7} />
            </mesh>
            <mesh position={[-0.1, 0.15, -0.02]}>
              <sphereGeometry args={[0.022, 12, 8]} />
              <meshStandardMaterial color={accentHot} emissive={accent} emissiveIntensity={1.4} metalness={0.3} roughness={0.3} />
            </mesh>
          </group>

          {/* 语义扫描锥与命中光环 */}
          {scanBeamEnv > 0.01 ? (
            <Beam from={[qPos1[0], qPos1[1] - 0.08, qPos1[2]]} to={[0, 0.56, 0.32]} rTop={0.05} rBottom={0.78} color={accentHot} opacity={0.15 * scanBeamEnv} segments={18} />
          ) : null}
          {[1, 2].map((i) => {
            const hit = eventT(p, 0.6 + (i - 1) * 0.035, 0.16);
            if (hit === null) return null;
            return <PulseRing key={i} position={[RAG_CHUNKS[i].tx, 0.44, 0.32]} radius={0.34} t={hit} color={accentHot} />;
          })}

          {/* 两张入选切片拼成答案卡，并挂上一条引用 */}
          {(() => {
            const bind = seg(p, 0.84, 0.94);
            if (bind <= 0.01) return null;
            return (
              <group>
                <mesh position={[0, 1.13, 0.7]} scale={[bind, 1, 1]}>
                  <boxGeometry args={[0.025, 0.36, 0.02]} />
                  <meshPhysicalMaterial color={GOLD} metalness={0.95} roughness={0.24} clearcoat={0.4} envMapIntensity={1.8} />
                </mesh>
                <group position={[0.36, 1.1, 0.78]} scale={bind}>
                  <mesh geometry={RAG_CHIP_GEOM}>
                    <meshStandardMaterial color="#FFE2A8" emissive={GOLD} emissiveIntensity={1.3} metalness={0.8} roughness={0.24} />
                  </mesh>
                  <mesh position={[0, 0, 0.022]}>
                    <boxGeometry args={[0.08, 0.016, 0.008]} />
                    <meshBasicMaterial color="#3A2A0E" />
                  </mesh>
                </group>
                <mesh position={[0, 1.35, 0.72]}>
                  <boxGeometry args={[0.6 * bind, 0.03, 0.02]} />
                  <meshBasicMaterial color={accentHot} transparent opacity={0.75} blending={THREE.AdditiveBlending} depthWrite={false} />
                </mesh>
              </group>
            );
          })()}
          {(() => {
            const r = eventT(p, 0.84, 0.16);
            return r !== null ? <PulseRing position={[0, 1.13, 0.7]} radius={0.5} t={r} color={accentHot} tube={0.012} /> : null;
          })()}
        </group>
      ) : null}

      {/* ============================ v2 微距：知识库 → 上下文插槽 → 热更新 ============================ */}
      {v === 2 ? (
        <group>
          {/* 控制台底座 */}
          <mesh position={[0.06, 0.16, 0.12]} castShadow receiveShadow>
            <cylinderGeometry args={[0.38, 0.5, 0.32, 36]} />
            <meshPhysicalMaterial
              color={STEEL}
              metalness={0.94}
              roughness={0.28}
              normalMap={pbr.brushedN}
              normalScale={new THREE.Vector2(0.3, 0.3)}
              clearcoat={0.35}
              envMapIntensity={1.75}
            />
          </mesh>
          <mesh position={[0.06, 0.33, 0.12]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.36, 0.012, 8, 40]} />
            <meshBasicMaterial color={accent} transparent opacity={0.35} blending={THREE.AdditiveBlending} depthWrite={false} />
          </mesh>

          {/* 知识库控制台：金属框 + 玻璃面板 + 三行上下文槽 */}
          <group position={[0.06, 0.99, 0.08]} rotation={[-0.1, 0, 0]}>
            <mesh geometry={RAG_CONSOLE_FRAME_GEOM} position={[0, 0, -0.04]} castShadow>
              <meshPhysicalMaterial
                color={STEEL}
                metalness={0.95}
                roughness={0.26}
                normalMap={pbr.brushedN}
                normalScale={new THREE.Vector2(0.3, 0.3)}
                clearcoat={0.4}
                envMapIntensity={1.8}
              />
            </mesh>
            <mesh geometry={RAG_CONSOLE_GLASS_GEOM} position={[0, 0, 0.028]}>
              <meshPhysicalMaterial
                color="#CFEFFF"
                transmission={0.72}
                thickness={0.25}
                ior={1.4}
                roughness={0.06}
                metalness={0}
                clearcoat={1}
                clearcoatRoughness={0.05}
                envMapIntensity={1.45}
                transparent
                opacity={0.42}
              />
            </mesh>
            {[0.21, 0, -0.21].map((ry, i) => {
              const arrive = 0.26 + i * 0.12;
              const firstLit = seg(p, arrive - 0.02, arrive + 0.06);
              const refresh = i === 2 ? seg(p, 0.82, 0.94) : 0;
              const lit = i === 2 ? firstLit * (1 - seg(p, 0.72, 0.8)) + refresh : firstLit;
              return (
                <group key={i} position={[0, ry, 0.05]}>
                  <mesh geometry={RAG_SLOT_GEOM} position={[0, 0, 0.012]}>
                    <meshPhysicalMaterial color="#081120" metalness={0.86} roughness={0.3} clearcoat={0.4} envMapIntensity={1.5} emissive={accent} emissiveIntensity={lit * 0.16} />
                  </mesh>
                  {/* 槽内两行文本条 */}
                  <mesh position={[-0.3 + 0.2, 0.02, 0.03]}>
                    <boxGeometry args={[0.4, 0.024, 0.01]} />
                    <meshBasicMaterial color={i === 2 && refresh > 0.2 ? accentHot : accent} transparent opacity={0.18 + lit * 0.78} />
                  </mesh>
                  <mesh position={[-0.3 + 0.13, -0.03, 0.03]}>
                    <boxGeometry args={[0.26, 0.02, 0.01]} />
                    <meshBasicMaterial color={i === 2 && refresh > 0.2 ? accentHot : "#9DB2CE"} transparent opacity={0.14 + lit * 0.55} />
                  </mesh>
                  {/* 槽位编号灯 */}
                  <mesh position={[0.33, 0, 0.032]}>
                    <sphereGeometry args={[0.022, 12, 8]} />
                    <meshStandardMaterial color={lit > 0.5 ? (i === 2 && refresh > 0.2 ? accentHot : accent) : "#3A475B"} emissive={lit > 0.5 ? accent : "#000000"} emissiveIntensity={lit * 1.1} metalness={0.3} roughness={0.3} />
                  </mesh>
                </group>
              );
            })}
            {/* 模型权重锁：文档更新时保持不变 */}
            <group position={[-0.34, 0.415, 0.06]} scale={0.9}>
              <mesh castShadow>
                <cylinderGeometry args={[0.055, 0.065, 0.07, 20]} />
                <meshPhysicalMaterial color={GOLD} metalness={0.95} roughness={0.24} clearcoat={0.4} envMapIntensity={1.85} />
              </mesh>
              <mesh position={[0, 0.075, 0]} rotation={[0, 0, 0]}>
                <torusGeometry args={[0.038, 0.012, 8, 24, Math.PI]} />
                <meshPhysicalMaterial color={STEEL} metalness={0.95} roughness={0.24} envMapIntensity={1.8} />
              </mesh>
              <mesh position={[0, 0.005, 0.062]}>
                <sphereGeometry args={[0.016, 10, 8]} />
                <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={1.4} metalness={0.3} roughness={0.3} />
              </mesh>
            </group>
          </group>

          {/* 左侧档案弹匣 */}
          <group position={[-0.64, 0, -0.04]}>
            <mesh geometry={RAG_MAG_GEOM} position={[0, 1.02, 0]} castShadow>
              <meshPhysicalMaterial
                color="#0F1A2B"
                metalness={0.9}
                roughness={0.3}
                normalMap={pbr.aluN}
                normalScale={new THREE.Vector2(0.25, 0.25)}
                clearcoat={0.42}
                envMapIntensity={1.65}
              />
            </mesh>
            {[1.26, 1.02, 0.78].map((sy, i) => (
              <mesh key={i} position={[0, sy - 0.075, 0.075]}>
                <boxGeometry args={[0.3, 0.016, 0.16]} />
                <meshPhysicalMaterial color={GOLD} metalness={0.95} roughness={0.24} clearcoat={0.4} envMapIntensity={1.8} />
              </mesh>
            ))}
            <mesh position={[-0.19, 1.02, 0.02]}>
              <boxGeometry args={[0.03, 0.66, 0.06]} />
              <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.26} clearcoat={0.4} envMapIntensity={1.75} />
            </mesh>
          </group>

          {/* 下方插槽托盘 */}
          <group position={[0.06, 0, 0.5]}>
            <mesh position={[0, 0.4, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[0.14, 0.21, 0.17, 24]} />
              <meshPhysicalMaterial
                color={STEEL}
                metalness={0.94}
                roughness={0.28}
                normalMap={pbr.brushedN}
                normalScale={new THREE.Vector2(0.28, 0.28)}
                clearcoat={0.35}
                envMapIntensity={1.75}
              />
            </mesh>
            <mesh position={[0, 0.33, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.2, 0.014, 8, 36]} />
              <meshPhysicalMaterial color={GOLD} metalness={0.95} roughness={0.24} clearcoat={0.4} envMapIntensity={1.85} />
            </mesh>
            <mesh geometry={RAG_TRAY_GEOM} position={[0, 0.52, 0]} castShadow receiveShadow>
              <meshPhysicalMaterial
                color="#101B2C"
                metalness={0.92}
                roughness={0.28}
                normalMap={pbr.brushedN}
                normalScale={new THREE.Vector2(0.28, 0.28)}
                clearcoat={0.4}
                envMapIntensity={1.72}
              />
            </mesh>
            {[-0.32, 0, 0.32].map((sx, i) => {
              const arrive = 0.26 + i * 0.12;
              const lit = seg(p, arrive, arrive + 0.08);
              return (
                <group key={i}>
                  <mesh position={[sx, 0.568, 0]}>
                    <boxGeometry args={[0.27, 0.012, 0.31]} />
                    <meshBasicMaterial color={accent} transparent opacity={0.18 + lit * 0.4} blending={THREE.AdditiveBlending} depthWrite={false} />
                  </mesh>
                  <mesh position={[sx, 0.5, 0.225]}>
                    <boxGeometry args={[0.16, 0.026, 0.012]} />
                    <meshStandardMaterial color={lit > 0.5 ? accent : "#44526A"} emissive={accent} emissiveIntensity={lit * 1.1} metalness={0.4} roughness={0.3} />
                  </mesh>
                </group>
              );
            })}
          </group>

          {/* 三枚片段卡带：从弹匣飞入插槽 */}
          {[0, 1, 2].map((i) => {
            const start = 0.1 + i * 0.12;
            const t = seg(p, start, start + 0.16);
            const from: [number, number, number] = [-0.64, 1.26 - i * 0.24, 0.18];
            const to: [number, number, number] = [0.06 + (i - 1) * 0.32, 0.645, 0.5];
            let pos = arc3(from, to, t, 0.3);
            const rotZ = Math.sin(t * Math.PI) * 0.18;
            const col = i === 2 ? accentHot : colors[i];
            let scale = 1;
            if (i === 2) {
              // 旧片段退出，被新文档替换
              pos = [pos[0], pos[1] - swapOut * 0.42, pos[2] + swapOut * 0.42];
              scale = 1 - swapOut * 0.72;
            }
            if (i === 2 && swapOut >= 0.99) return null;
            return (
              <group key={i} position={pos} rotation={[0, 0, rotZ]} scale={scale}>
                <mesh geometry={RAG_CASSETTE_GEOM} castShadow>
                  <meshPhysicalMaterial
                    color="#0F1B2C"
                    metalness={0.86}
                    roughness={0.3}
                    clearcoat={0.42}
                    envMapIntensity={1.55}
                    emissive={col}
                    emissiveIntensity={0.07 + t * 0.16}
                  />
                </mesh>
                <mesh position={[0, 0.064, 0]}>
                  <boxGeometry args={[0.18, 0.014, 0.05]} />
                  <meshBasicMaterial color={col} transparent opacity={0.55 + t * 0.4} blending={THREE.AdditiveBlending} depthWrite={false} />
                </mesh>
                {/* 金手指 */}
                <mesh position={[0, -0.01, 0.152]}>
                  <boxGeometry args={[0.16, 0.045, 0.012]} />
                  <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} envMapIntensity={1.9} />
                </mesh>
              </group>
            );
          })}

          {/* 新文档卡带：右侧待命，随后替换第三槽 */}
          <group position={[0.66, 0, 0.42]}>
            <mesh position={[0, 0.22, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[0.11, 0.16, 0.44, 24]} />
              <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.28, 0.28)} clearcoat={0.35} envMapIntensity={1.75} />
            </mesh>
            <mesh position={[0, 0.46, 0]}>
              <cylinderGeometry args={[0.105, 0.105, 0.04, 24]} />
              <meshPhysicalMaterial color="#0E1726" metalness={0.9} roughness={0.28} clearcoat={0.5} envMapIntensity={1.6} />
            </mesh>
            <mesh position={[0, 0.49, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.12, 0.01, 8, 32]} />
              <meshBasicMaterial color={accentHot} transparent opacity={0.22 + (1 - newDock) * 0.5} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
          </group>
          {newDock < 0.99 ? (
            <group position={newPos} rotation={[0, 0, -0.06 + newDock * 0.06]}>
              <mesh geometry={RAG_CASSETTE_GEOM} castShadow>
                <meshPhysicalMaterial
                  color="#1A1812"
                  metalness={0.86}
                  roughness={0.3}
                  clearcoat={0.42}
                  envMapIntensity={1.55}
                  emissive={accentHot}
                  emissiveIntensity={0.1 + newDock * 0.24}
                />
              </mesh>
              <mesh position={[0, 0.064, 0]}>
                <boxGeometry args={[0.18, 0.014, 0.05]} />
                <meshBasicMaterial color={accentHot} transparent opacity={0.7} blending={THREE.AdditiveBlending} depthWrite={false} />
              </mesh>
              <mesh position={[0, -0.01, 0.152]}>
                <boxGeometry args={[0.16, 0.045, 0.012]} />
                <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} envMapIntensity={1.9} />
              </mesh>
              <mesh position={[0.1, 0.03, 0.13]}>
                <boxGeometry args={[0.05, 0.07, 0.015]} />
                <meshStandardMaterial color={accent2} emissive={accent2} emissiveIntensity={1.1} metalness={0.4} roughness={0.3} />
              </mesh>
            </group>
          ) : null}
          {(() => {
            const r = eventT(p, 0.86, 0.14);
            return r !== null ? <PulseRing position={[0.06, 0.56, 0.5]} radius={0.62} t={r} color={accent} /> : null;
          })()}
        </group>
      ) : null}

      {/* ============================ v3 微距：逐句引用溯源与“无据不答” ============================ */}
      {v === 3 ? (
        <group>
          <TechPlatform radius={1.72} accent={accent} glow={0.35} />

          {/* 答案核验卡 */}
          <group position={[0.14, 0.96, 0.38]} rotation={[0, -0.05, 0]}>
            <mesh geometry={RAG_CLAIM_GEOM} position={[0, 0, -0.03]} castShadow>
              <meshPhysicalMaterial
                color={STEEL}
                metalness={0.95}
                roughness={0.25}
                normalMap={pbr.brushedN}
                normalScale={new THREE.Vector2(0.25, 0.25)}
                clearcoat={0.42}
                envMapIntensity={1.8}
              />
            </mesh>
            <mesh geometry={RAG_CLAIM_GEOM} position={[0, 0, 0.02]} scale={[0.94, 0.95, 0.7]}>
              <meshPhysicalMaterial
                color="#0B1626"
                metalness={0.7}
                roughness={0.24}
                normalMap={pbr.aluN}
                normalScale={new THREE.Vector2(0.16, 0.16)}
                clearcoat={0.66}
                envMapIntensity={1.6}
                emissive={accent}
                emissiveIntensity={0.08 + seg(p, 0.82, 0.98) * 0.18}
              />
            </mesh>
            {/* 三条论断：前两条可溯源，第三条找不到来源 */}
            {[0, 1, 2].map((i) => {
              const ly = 0.24 - i * 0.24;
              const active = seg(p, 0.08 + i * 0.28, 0.16 + i * 0.28) * (1 - seg(p, 0.36 + i * 0.28, 0.44 + i * 0.28));
              const ok = i < 2 ? seg(p, 0.18 + i * 0.28, 0.3 + i * 0.28) : 0;
              const bad = i === 2 ? seg(p, 0.74, 0.88) : 0;
              const lineColor = i < 2 ? (ok > 0.4 ? accentHot : "#9DB2CE") : bad > 0.5 ? accent2 : "#9DB2CE";
              return (
                <group key={i} position={[0, ly, 0.06]}>
                  <mesh position={[-0.3 + 0.22, 0.035, 0]}>
                    <boxGeometry args={[0.44, 0.028, 0.012]} />
                    <meshBasicMaterial color={lineColor} transparent opacity={0.45 + active * 0.4 + ok * 0.15 - bad * 0.2} />
                  </mesh>
                  <mesh position={[-0.3 + 0.14, -0.035, 0]}>
                    <boxGeometry args={[0.28, 0.02, 0.01]} />
                    <meshBasicMaterial color={bad > 0.5 ? accent2 : "#8CA0BD"} transparent opacity={0.3 + active * 0.35 - bad * 0.1} />
                  </mesh>
                  {/* 引用标签 */}
                  <mesh geometry={RAG_CHIP_GEOM} position={[0.31, 0, 0.02]} scale={[1, 1, 1]}>
                    <meshStandardMaterial
                      color={bad > 0.5 ? "#FFD9A0" : "#FFE2A8"}
                      emissive={bad > 0.5 ? accent2 : GOLD}
                      emissiveIntensity={0.5 + active * 0.9 + ok * 0.5 + bad * 0.6}
                      metalness={0.8}
                      roughness={0.24}
                    />
                  </mesh>
                  <mesh position={[0.31, 0, 0.042]}>
                    <boxGeometry args={[0.075, 0.016, 0.008]} />
                    <meshBasicMaterial color="#3A2A0E" />
                  </mesh>
                  {/* 行尾状态灯 */}
                  <mesh position={[0.42, 0, 0.02]}>
                    <sphereGeometry args={[0.02, 10, 8]} />
                    <meshStandardMaterial
                      color={ok > 0.5 ? accent : bad > 0.5 ? accent2 : "#44526A"}
                      emissive={ok > 0.5 ? accent : accent2}
                      emissiveIntensity={ok * 1.4 + bad * (0.9 + 0.3 * Math.sin(p * 110))}
                      metalness={0.3}
                      roughness={0.3}
                    />
                  </mesh>
                  {/* 对勾 / 叉号印章 */}
                  {i < 2 ? (
                    <group position={[-0.39, 0, 0.02]} scale={ok}>
                      <mesh position={[0.012, -0.014, 0]} rotation={[0, 0, -0.75]}>
                        <boxGeometry args={[0.022, 0.055, 0.014]} />
                        <meshStandardMaterial color={accentHot} emissive={accent} emissiveIntensity={1.5} metalness={0.4} roughness={0.3} />
                      </mesh>
                      <mesh position={[-0.012, 0.004, 0]} rotation={[0, 0, 0.7]}>
                        <boxGeometry args={[0.022, 0.1, 0.014]} />
                        <meshStandardMaterial color={accentHot} emissive={accent} emissiveIntensity={1.5} metalness={0.4} roughness={0.3} />
                      </mesh>
                    </group>
                  ) : (
                    <group position={[-0.39, 0, 0.02]} scale={bad}>
                      <mesh rotation={[0, 0, 0.78]}>
                        <boxGeometry args={[0.02, 0.09, 0.014]} />
                        <meshStandardMaterial color={accent2} emissive={accent2} emissiveIntensity={1.5} metalness={0.4} roughness={0.3} />
                      </mesh>
                      <mesh rotation={[0, 0, -0.78]}>
                        <boxGeometry args={[0.02, 0.09, 0.014]} />
                        <meshStandardMaterial color={accent2} emissive={accent2} emissiveIntensity={1.5} metalness={0.4} roughness={0.3} />
                      </mesh>
                    </group>
                  )}
                </group>
              );
            })}
            {/* 扫描条：从前两行滑到第三行后停在告警处 */}
            {(() => {
              const sy = lerp(0.34, -0.34, seg(p, 0.04, 0.96));
              const env = seg(p, 0.02, 0.08) * (1 - seg(p, 0.94, 0.99));
              if (env <= 0.01) return null;
              return (
                <group position={[0, sy, 0.085]} scale={[1, 1, 1]}>
                  <mesh>
                    <boxGeometry args={[0.74, 0.014, 0.02]} />
                    <meshStandardMaterial color={accentHot} emissive={accent} emissiveIntensity={1.8} metalness={0.5} roughness={0.25} transparent opacity={env} />
                  </mesh>
                  <mesh position={[0, 0, -0.012]}>
                    <boxGeometry args={[0.78, 0.04, 0.008]} />
                    <meshBasicMaterial color={accentHot} transparent opacity={env * 0.35} blending={THREE.AdditiveBlending} depthWrite={false} />
                  </mesh>
                  {[-0.39, 0.39].map((x) => (
                    <mesh key={x} position={[x, 0, 0.005]}>
                      <boxGeometry args={[0.035, 0.07, 0.04]} />
                      <meshPhysicalMaterial color={GOLD} metalness={0.95} roughness={0.24} clearcoat={0.4} envMapIntensity={1.85} transparent opacity={env} />
                    </mesh>
                  ))}
                </group>
              );
            })()}
          </group>

          {/* 左侧来源档案：前两份被核验点亮，第三份缺失只留空槽 */}
          {RAG_FOLDER_POS.map((fpos, i) => {
            const ok = i < 2 ? seg(p, 0.2 + i * 0.28, 0.34 + i * 0.28) : 0;
            const missing = i === 2;
            const warn = missing ? seg(p, 0.68, 0.78) : 0;
            const lift = ok * 0.05;
            if (missing) {
              return (
                <group key={i} position={[fpos[0], fpos[1] + lift, fpos[2]]} rotation={[0, RAG_FOLDER_ROT[i], 0]}>
                  {/* 空槽轮廓 */}
                  {[
                    [0, 0.17, 0.3, 0.025],
                    [0, -0.17, 0.3, 0.025],
                    [-0.15, 0, 0.025, 0.34],
                    [0.15, 0, 0.025, 0.34],
                  ].map(([x, y, w, h], bi) => (
                    <mesh key={bi} position={[x, y, 0]}>
                      <boxGeometry args={[w, h, 0.025]} />
                      <meshStandardMaterial color={accent2} emissive={accent2} emissiveIntensity={0.5 + warn * 1.3} metalness={0.5} roughness={0.3} transparent opacity={0.32 + warn * 0.5} />
                    </mesh>
                  ))}
                  <mesh position={[0, 0, 0.02]} rotation={[Math.PI / 2, 0, 0]}>
                    <torusGeometry args={[0.07, 0.012, 8, 28]} />
                    <meshStandardMaterial color={accent2} emissive={accent2} emissiveIntensity={1.2} metalness={0.4} roughness={0.3} transparent opacity={0.4 + warn * 0.5} />
                  </mesh>
                </group>
              );
            }
            return (
              <group key={i} position={[fpos[0], fpos[1] + lift + 0.02, fpos[2]]} rotation={[0, RAG_FOLDER_ROT[i], 0]}>
                <mesh geometry={RAG_FOLDER_GEOM} castShadow>
                  <meshPhysicalMaterial
                    color="#132133"
                    metalness={0.78}
                    roughness={0.26}
                    clearcoat={0.6}
                    envMapIntensity={1.65}
                    emissive={i === 0 ? accent : accentHot}
                    emissiveIntensity={0.06 + ok * 0.34}
                  />
                </mesh>
                <mesh geometry={RAG_FOLDER_TAB_GEOM} position={[-0.06, 0.185, 0]}>
                  <meshPhysicalMaterial color={GOLD} metalness={0.95} roughness={0.24} clearcoat={0.4} envMapIntensity={1.85} />
                </mesh>
                <mesh position={[-0.02, 0.07, 0.04]}>
                  <boxGeometry args={[0.18, 0.026, 0.01]} />
                  <meshBasicMaterial color={ok > 0.4 ? accentHot : accent} transparent opacity={0.45 + ok * 0.5} />
                </mesh>
                <mesh position={[-0.03, 0.02, 0.04]}>
                  <boxGeometry args={[0.15, 0.02, 0.01]} />
                  <meshBasicMaterial color="#93A8C6" transparent opacity={0.28 + ok * 0.4} />
                </mesh>
                <mesh position={[0.05, -0.08, 0.042]} rotation={[0, 0, 0]}>
                  <torusGeometry args={[0.052, 0.012, 8, 24]} />
                  <meshStandardMaterial color={accentHot} emissive={accent} emissiveIntensity={0.4 + ok * 1.7} metalness={0.5} roughness={0.28} />
                </mesh>
                <mesh position={[0.05, -0.08, 0.044]}>
                  <sphereGeometry args={[0.018, 10, 8]} />
                  <meshStandardMaterial color={accentHot} emissive={accentHot} emissiveIntensity={ok * 1.8} metalness={0.3} roughness={0.3} />
                </mesh>
                <mesh position={[0, -0.015, 0.045]}>
                  <boxGeometry args={[0.24, 0.012, 0.01]} />
                  <meshBasicMaterial color={accent} transparent opacity={0.2 + ok * 0.6} blending={THREE.AdditiveBlending} depthWrite={false} />
                </mesh>
              </group>
            );
          })}

          {/* 三条溯源光束与沿弧飞行的证据包 */}
          {[0, 1, 2].map((i) => {
            const isBad = i === 2;
            if (isBad) {
              const env = seg(p, 0.68, 0.74) * (1 - seg(p, 0.86, 0.95));
              if (env <= 0.01) return null;
              const tt = Math.min(0.52, seg(p, 0.68, 0.8) * 0.52);
              const pt = RAG_TRACE_CURVES[i].getPointAt(tt);
              return (
                <group key={i}>
                  <ArcTube curve={RAG_TRACE_CURVES[i]} radius={0.016} color={accent2} opacity={0.68 * env} segments={28} />
                  <mesh geometry={RAG_CHIP_GEOM} position={[pt.x, pt.y, pt.z]} scale={1.02}>
                    <meshStandardMaterial color={accent2} emissive={accent2} emissiveIntensity={1.5} metalness={0.4} roughness={0.3} />
                  </mesh>
                </group>
              );
            }
            const a = 0.14 + i * 0.28;
            const env = seg(p, a, a + 0.05) * (1 - seg(p, a + 0.24, a + 0.38));
            if (env <= 0.01) return null;
            const tt = seg(p, a, a + 0.2);
            const pt = RAG_TRACE_CURVES[i].getPointAt(tt);
            return (
              <group key={i}>
                <ArcTube curve={RAG_TRACE_CURVES[i]} radius={0.018} color={i === 0 ? accentHot : accent} opacity={0.82 * env} segments={28} />
                <mesh geometry={RAG_CHIP_GEOM} position={[pt.x, pt.y, pt.z]} scale={1.02}>
                  <meshStandardMaterial color="#FFE2A8" emissive={GOLD} emissiveIntensity={1.5} metalness={0.8} roughness={0.24} />
                </mesh>
              </group>
            );
          })}

          {/* 核验通过时卡片边框的一次性扫光 */}
          {(() => {
            const r = eventT(p, 0.84, 0.15);
            return r !== null ? <PulseRing position={[0.14, 0.96, 0.4]} radius={0.62} rotation={[0, 0, 0]} t={r} color={accent} tube={0.01} /> : null;
          })()}
        </group>
      ) : null}

      {/* ============================ v4 俯视：三路召回 → 重排板 → 精选答案 ============================ */}
      {v === 4 ? (
        <group>
          <TechPlatform radius={1.74} accent={accent} glow={0.25 + 0.45 * seg(p, 0.78, 0.94)} />

          {/* 三路召回站：关键词柜 / 向量转盘 / 图谱节点（造型彼此区分） */}
          <group position={[-0.95, 0, -0.62]}>
            <mesh geometry={RAG_STATION_A_GEOM} position={[0, 0.25, 0]} castShadow receiveShadow>
              <meshPhysicalMaterial
                color="#101B2C"
                metalness={0.9}
                roughness={0.28}
                normalMap={pbr.brushedN}
                normalScale={new THREE.Vector2(0.28, 0.28)}
                clearcoat={0.42}
                envMapIntensity={1.7}
              />
            </mesh>
            {[-0.12, 0, 0.12].map((kx, ki) => {
              const hit = seg(p, 0.06 + ki * 0.035, 0.14 + ki * 0.035);
              return (
                <mesh key={ki} geometry={RAG_KEY_GEOM} position={[kx, 0.41 + hit * 0.025, 0.02]} castShadow>
                  <meshPhysicalMaterial color="#1B2638" metalness={0.8} roughness={0.24} clearcoat={0.55} envMapIntensity={1.65} emissive={accent2} emissiveIntensity={0.12 + hit * 0.55} />
                </mesh>
              );
            })}
            <mesh position={[0, 0.2, 0.18]}>
              <boxGeometry args={[0.26, 0.05, 0.02]} />
              <meshStandardMaterial color={accent2} emissive={accent2} emissiveIntensity={0.6 + seg(p, 0.06, 0.16) * 0.9} metalness={0.4} roughness={0.3} />
            </mesh>
            <mesh position={[-0.16, 0.37, 0.1]}>
              <boxGeometry args={[0.05, 0.14, 0.02]} />
              <meshPhysicalMaterial color={GOLD} metalness={0.95} roughness={0.24} clearcoat={0.4} envMapIntensity={1.85} />
            </mesh>
          </group>
          <group position={[0, 0, -1.08]}>
            <mesh position={[0, 0.15, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[0.26, 0.33, 0.3, 32]} />
              <meshPhysicalMaterial
                color={STEEL}
                metalness={0.94}
                roughness={0.28}
                normalMap={pbr.brushedN}
                normalScale={new THREE.Vector2(0.28, 0.28)}
                clearcoat={0.35}
                envMapIntensity={1.75}
              />
            </mesh>
            <mesh geometry={RAG_STATION_B_GEOM} position={[0, 0.33, 0]} castShadow>
              <meshPhysicalMaterial color="#0E1726" metalness={0.9} roughness={0.26} clearcoat={0.5} envMapIntensity={1.65} />
            </mesh>
            <mesh position={[0, 0.38, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.23, 0.018, 10, 44]} />
              <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.5 + seg(p, 0.12, 0.24) * 0.9} metalness={0.5} roughness={0.28} />
            </mesh>
            {[0.2, 0.32, 0.26].map((h, bi) => (
              <mesh key={bi} position={[(bi - 1) * 0.09, 0.4 + h / 2, 0]} castShadow>
                <boxGeometry args={[0.05, h, 0.05]} />
                <meshStandardMaterial color={accentHot} emissive={accent} emissiveIntensity={0.4 + seg(p, 0.1 + bi * 0.03, 0.22 + bi * 0.03) * 0.9} metalness={0.45} roughness={0.28} />
              </mesh>
            ))}
            <mesh position={[0, 0.44, 0]}>
              <sphereGeometry args={[0.05, 16, 12]} />
              <meshStandardMaterial color={accentHot} emissive={accent} emissiveIntensity={1.4} metalness={0.3} roughness={0.3} />
            </mesh>
          </group>
          <group position={[0.95, 0, -0.62]}>
            <mesh position={[0, 0.06, 0]} rotation={[0, 0.5, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[0.28, 0.34, 0.12, 3]} />
              <meshPhysicalMaterial
                color={STEEL}
                metalness={0.94}
                roughness={0.28}
                normalMap={pbr.brushedN}
                normalScale={new THREE.Vector2(0.28, 0.28)}
                clearcoat={0.35}
                envMapIntensity={1.75}
              />
            </mesh>
            {[
              [-0.14, 0.32, 0.05],
              [0.15, 0.42, -0.02],
              [0.02, 0.58, -0.08],
            ].map(([x, y, z], ni) => {
              const hit = seg(p, 0.14 + ni * 0.04, 0.26 + ni * 0.04);
              return (
                <group key={ni} position={[x, y, z]}>
                  <mesh position={[0, -y / 2 + 0.1, 0]}>
                    <cylinderGeometry args={[0.018, 0.018, y - 0.16, 8]} />
                    <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.26} envMapIntensity={1.75} />
                  </mesh>
                  <mesh>
                    <sphereGeometry args={[0.07, 18, 14]} />
                    <meshPhysicalMaterial color="#D7E8FF" transmission={0.6} thickness={0.2} ior={1.4} roughness={0.06} clearcoat={1} envMapIntensity={1.4} transparent opacity={0.85} />
                  </mesh>
                  <GlowOrb position={[0, 0, 0]} radius={0.034} color={accent2} hot={accentHot} pulse={0.3 + hit * 0.7} />
                </group>
              );
            })}
            {[
              [-0.14, 0.32, 0.05, 0.15, 0.42, -0.02],
              [0.15, 0.42, -0.02, 0.02, 0.58, -0.08],
              [-0.14, 0.32, 0.05, 0.02, 0.58, -0.08],
            ].map(([x0, y0, z0, x1, y1, z1], ei) => {
              const dx = x1 - x0;
              const dy = y1 - y0;
              const dz = z1 - z0;
              const len = Math.hypot(dx, dy, dz);
              return (
                <mesh key={ei} position={[(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2]} rotation={[Math.atan2(Math.hypot(dx, dz), dy), Math.atan2(dx, dz), 0]}>
                  <cylinderGeometry args={[0.01, 0.01, len, 6]} />
                  <meshBasicMaterial color={accent2} transparent opacity={0.55} />
                </mesh>
              );
            })}
          </group>

          {/* 重排板（倾斜朝向俯视镜头） */}
          <group position={RAG_BOARD_CENTER} rotation={[RAG_TILT, 0, 0]}>
            <mesh geometry={RAG_BENCH_GEOM} position={[0, 0, -0.03]} castShadow receiveShadow>
              <meshPhysicalMaterial
                color="#0E1929"
                metalness={0.86}
                roughness={0.28}
                normalMap={pbr.aluN}
                normalScale={new THREE.Vector2(0.24, 0.24)}
                clearcoat={0.48}
                envMapIntensity={1.65}
              />
            </mesh>
            {/* 侧轨与顶梁 */}
            {[-0.6, 0.6].map((x) => (
              <mesh key={x} position={[x, 0, 0.05]} castShadow>
                <boxGeometry args={[0.06, 0.9, 0.09]} />
                <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.26} clearcoat={0.4} envMapIntensity={1.78} />
              </mesh>
            ))}
            <mesh position={[0, 0.44, 0.05]} castShadow>
              <boxGeometry args={[1.26, 0.07, 0.1]} />
              <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.26} clearcoat={0.4} envMapIntensity={1.78} />
            </mesh>
            <mesh position={[0, 0.44, 0.102]}>
              <boxGeometry args={[0.86, 0.02, 0.01]} />
              <meshBasicMaterial color={accent2} transparent opacity={0.45 + seg(p, 0.36, 0.46) * 0.45} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
            {/* 列评分条与小灯 */}
            {[0, 1, 2].map((col) => {
              const rank = seg(p, 0.52 + col * 0.05, 0.72 + col * 0.05);
              return (
                <group key={col} position={[(col - 1) * 0.38, -0.42, 0.05]}>
                  <mesh>
                    <boxGeometry args={[0.22, 0.03, 0.02]} />
                    <meshBasicMaterial color="#2A3A52" transparent opacity={0.8} />
                  </mesh>
                  <mesh position={[-0.11 + 0.11 * (0.25 + rank * 0.75), 0, 0.014]} scale={[0.25 + rank * 0.75, 1, 1]}>
                    <boxGeometry args={[0.22, 0.03, 0.02]} />
                    <meshStandardMaterial color={colors[col]} emissive={colors[col]} emissiveIntensity={0.5 + rank * 1.4} metalness={0.4} roughness={0.3} />
                  </mesh>
                </group>
              );
            })}
            {/* 驻板底座 */}
            <mesh position={[0, -0.58, -0.04]}>
              <boxGeometry args={[0.46, 0.2, 0.14]} />
              <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} clearcoat={0.35} envMapIntensity={1.75} />
            </mesh>
          </group>

          {/* 召回候选卡：六张从三路站点飞入重排板，随后按得分重新排序 */}
          {[0, 1, 2].map((k) => {
            const src = RAG_SOURCES[k];
            const fire = eventT(p, 0.06 + k * 0.06, 0.22);
            return (
              <group key={`fire-${k}`}>
                {fire !== null ? <PulseRing position={[src.pos[0], 0.12, src.pos[2]]} radius={0.42} t={fire} color={colors[k]} /> : null}
                {[0, 1].map((j) => {
                  const start = 0.06 + k * 0.06 + j * 0.045;
                  const t = seg(p, start, start + 0.2);
                  const initRow = j === 0 ? 1 : 0;
                  const finalRow = j === RAG_WINNER[k] ? 0 : 1;
                  const rankK = seg(p, 0.5 + k * 0.05, 0.7 + k * 0.05);
                  const initSlot = ragSlot(k, initRow, 0.075);
                  const finalSlot = ragSlot(k, finalRow, 0.075);
                  const bob = j === 0 ? -0.05 : 0.05;
                  const from: [number, number, number] = [src.pos[0] + bob, src.pos[1] + (j === 1 ? 0.04 : 0), src.pos[2] + 0.08];
                  const landedPos = lerp3(initSlot, finalSlot, initRow === finalRow ? 0 : rankK);
                  let pos = t < 1 ? arc3(from, initSlot, t, 0.3) : landedPos;
                  if (initRow !== finalRow && t >= 1 && rankK > 0 && rankK < 1) {
                    const mid: [number, number, number] = [(initSlot[0] + finalSlot[0]) / 2, (initSlot[1] + finalSlot[1]) / 2 + 0.12, 0.28];
                    const seg1 = rankK < 0.5 ? lerp3(initSlot, mid, ease(rankK * 2)) : lerp3(mid, finalSlot, ease(rankK * 2 - 1));
                    pos = seg1;
                  }
                  const isWinner = j === RAG_WINNER[k];
                  const winGlow = isWinner ? seg(p, 0.64 + k * 0.05, 0.78 + k * 0.05) : 0;
                  const loseDim = !isWinner ? seg(p, 0.64 + k * 0.05, 0.78 + k * 0.05) : 0;
                  const chipIn = isWinner ? seg(p, 0.7 + k * 0.04, 0.82 + k * 0.04) : 0;
                  const deck: [number, number, number] = [(k - 1) * 0.18, 0.72, 0.72 + (k === 1 ? 0.05 : 0)];
                  const liftK = isWinner ? seg(p, 0.8 + k * 0.03, 0.96 + k * 0.03) : 0;
                  if (isWinner && liftK > 0) {
                    pos = arc3(landedPos, deck, liftK, 0.34);
                  }
                  const rotX = lerp(lerp(-1.1, RAG_TILT, t), -0.1, liftK);
                  const rotZ = lerp(0.5 * bob * 4, (k - 1) * 0.2 * liftK, liftK);
                  const scale = (1 - loseDim * 0.16) * (1 + winGlow * 0.06 + liftK * 0.06);
                  return (
                    <group key={`${k}-${j}`} position={pos} rotation={[rotX, lerp(src.yaw, 0, t), rotZ]} scale={scale}>
                      <mesh geometry={RAG_CARD_GEOM} castShadow>
                        <meshPhysicalMaterial
                          color="#0F1B2C"
                          metalness={0.68}
                          roughness={0.24}
                          clearcoat={0.64}
                          envMapIntensity={1.65}
                          emissive={colors[k]}
                          emissiveIntensity={0.14 + winGlow * 0.55 - loseDim * 0.08}
                        />
                      </mesh>
                      <mesh position={[-0.01, 0.08, 0.02]}>
                        <boxGeometry args={[0.17, 0.024, 0.01]} />
                        <meshBasicMaterial color={isWinner && winGlow > 0.3 ? accentHot : colors[k]} transparent opacity={0.55 + winGlow * 0.4 - loseDim * 0.3} />
                      </mesh>
                      <mesh position={[-0.02, 0.02, 0.02]}>
                        <boxGeometry args={[0.14, 0.02, 0.01]} />
                        <meshBasicMaterial color="#9DB2CE" transparent opacity={0.4 - loseDim * 0.25} />
                      </mesh>
                      <mesh position={[-0.03, -0.04, 0.02]}>
                        <boxGeometry args={[0.12, 0.02, 0.01]} />
                        <meshBasicMaterial color="#9DB2CE" transparent opacity={0.32 - loseDim * 0.2} />
                      </mesh>
                      <mesh position={[0, -0.135, 0.02]}>
                        <boxGeometry args={[0.19, 0.014, 0.01]} />
                        <meshBasicMaterial color={colors[k]} transparent opacity={0.3 + winGlow * 0.6 - loseDim * 0.2} blending={THREE.AdditiveBlending} depthWrite={false} />
                      </mesh>
                      {/* 精选后的引用标签 */}
                      {chipIn > 0.01 ? (
                        <mesh geometry={RAG_CHIP_GEOM} position={[0.09, 0.13, 0.045]} scale={chipIn}>
                          <meshStandardMaterial color="#FFE2A8" emissive={GOLD} emissiveIntensity={1.35} metalness={0.8} roughness={0.24} />
                        </mesh>
                      ) : null}
                    </group>
                  );
                })}
              </group>
            );
          })}

          {/* 精选答案台：三张胜出卡落位成扇面 */}
          <group position={[0, 0, 0.74]}>
            <mesh position={[0, 0.18, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[0.26, 0.33, 0.36, 32]} />
              <meshPhysicalMaterial
                color={STEEL}
                metalness={0.94}
                roughness={0.28}
                normalMap={pbr.brushedN}
                normalScale={new THREE.Vector2(0.3, 0.3)}
                clearcoat={0.35}
                envMapIntensity={1.75}
              />
            </mesh>
            <mesh position={[0, 0.37, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.28, 0.014, 8, 44]} />
              <meshBasicMaterial color={accent} transparent opacity={0.2 + 0.6 * seg(p, 0.82, 0.96)} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
          </group>
          {(() => {
            const r = eventT(p, 0.86, 0.14);
            return r !== null ? <PulseRing position={[0, 0.14, 0.74]} radius={0.56} t={r} color={accentHot} /> : null;
          })()}
          {(() => {
            const r = eventT(p, 0.36, 0.16);
            return r !== null ? <PulseRing position={[0, 0.5, 0.1]} radius={0.56} rotation={[Math.PI / 2 + RAG_TILT, 0, 0]} t={r} color={accentHot} tube={0.012} /> : null;
          })()}
        </group>
      ) : null}

      {/* ============================ v5 英雄镜头：旧链接墙折叠 → 答案入口开合 → 可信核验 ============================ */}
      {v === 5 ? (
        <group>
          <TechPlatform radius={1.92} accent={accent} glow={0.28 + 0.5 * seg(p, 0.5, 0.86)} />

          {/* 旧搜索链接墙（左后，带支架） */}
          <group position={[-0.86, 0, -0.32]} rotation={[0, RAG_BOARD_YAW, 0]}>
            <mesh position={[0, 0.34, -0.05]} castShadow receiveShadow>
              <cylinderGeometry args={[0.14, 0.22, 0.68, 24]} />
              <meshPhysicalMaterial
                color={STEEL}
                metalness={0.94}
                roughness={0.28}
                normalMap={pbr.brushedN}
                normalScale={new THREE.Vector2(0.28, 0.28)}
                clearcoat={0.35}
                envMapIntensity={1.75}
              />
            </mesh>
            <mesh position={[0, 0.69, -0.05]}>
              <boxGeometry args={[0.5, 0.07, 0.24]} />
              <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.26} clearcoat={0.4} envMapIntensity={1.78} />
            </mesh>
            <mesh geometry={RAG_BOARD_GEOM} position={[0, 1.06, -0.1]} castShadow>
              <meshPhysicalMaterial
                color={STEEL}
                metalness={0.94}
                roughness={0.27}
                normalMap={pbr.brushedN}
                normalScale={new THREE.Vector2(0.28, 0.28)}
                clearcoat={0.42}
                envMapIntensity={1.78}
              />
            </mesh>
            <mesh position={[0, 1.06, -0.055]}>
              <boxGeometry args={[1.16, 0.88, 0.03]} />
              <meshPhysicalMaterial color="#0A1322" metalness={0.72} roughness={0.4} envMapIntensity={1.4} />
            </mesh>
            {/* 九块旧链接：六块确认转为引用，三块低质链接告警后坠落 */}
            {RAG_LINKS.map((lk) => {
              const col = colors[lk.colIdx];
              const flip = lk.good ? seg(p, 0.18 + lk.order * 0.02, 0.3 + lk.order * 0.02) : 0;
              const verify = lk.good ? seg(p, 0.28 + lk.order * 0.02, 0.42 + lk.order * 0.02) : 0;
              const drop = !lk.good ? seg(p, 0.24 + lk.order * 0.018, 0.46 + lk.order * 0.018) : 0;
              if (drop >= 0.99) return null;
              const warn = !lk.good ? seg(p, 0.1, 0.2) * (1 - seg(p, 0.46, 0.56)) : 0;
              const flick = 0.5 + 0.5 * Math.sin(p * 170 + lk.i * 2.3);
              const scl = lk.good ? lerp(1, 0.88, verify) : 1 - drop * 0.45;
              return (
                <group
                  key={lk.i}
                  position={[lk.lx, 1.06 + lk.ly - drop * 1.05, 0.02 + verify * 0.03]}
                  rotation={[drop * 0.8, 0, drop * 0.75]}
                  scale={scl}
                >
                  <mesh geometry={RAG_LINK_GEOM} castShadow>
                    <meshPhysicalMaterial
                      color={lk.good ? "#0F1B2C" : "#1C1620"}
                      metalness={0.68}
                      roughness={0.26}
                      clearcoat={0.62}
                      envMapIntensity={1.65}
                      emissive={lk.good ? (verify > 0.5 ? GOLD : col) : accent2}
                      emissiveIntensity={lk.good ? 0.12 + flip * 0.26 + verify * 0.24 : 0.14 + warn * (0.4 + 0.5 * flick)}
                    />
                  </mesh>
                  <mesh position={[-0.01, 0.045, 0.028]}>
                    <boxGeometry args={[0.2, 0.024, 0.01]} />
                    <meshBasicMaterial color={lk.good ? (verify > 0.5 ? accentHot : col) : accent2} transparent opacity={(lk.good ? 0.55 + flip * 0.3 : 0.5 + warn * 0.4) * (1 - verify * 0.7)} />
                  </mesh>
                  <mesh position={[-0.02, -0.01, 0.028]}>
                    <boxGeometry args={[0.16, 0.02, 0.01]} />
                    <meshBasicMaterial color="#93A8C6" transparent opacity={(0.35 + flip * 0.2) * (1 - verify * 0.75)} />
                  </mesh>
                  <mesh position={[-0.025, -0.055, 0.028]}>
                    <boxGeometry args={[0.13, 0.02, 0.01]} />
                    <meshBasicMaterial color="#93A8C6" transparent opacity={(0.28 + flip * 0.2) * (1 - verify * 0.75)} />
                  </mesh>
                  {/* 确认后弹出的金色引用签 */}
                  {verify > 0.01 ? (
                    <group position={[0, 0, 0.055]} scale={verify}>
                      <mesh geometry={RAG_CHIP_GEOM}>
                        <meshStandardMaterial color="#FFE2A8" emissive={GOLD} emissiveIntensity={1.35} metalness={0.8} roughness={0.24} />
                      </mesh>
                      <mesh position={[0, 0, 0.022]}>
                        <boxGeometry args={[0.08, 0.016, 0.008]} />
                        <meshBasicMaterial color="#3A2A0E" />
                      </mesh>
                    </group>
                  ) : null}
                  {/* 低质链接告警叉 */}
                  {!lk.good && warn > 0.01 ? (
                    <group position={[0.1, 0.07, 0.04]} scale={warn}>
                      <mesh rotation={[0, 0, 0.78]}>
                        <boxGeometry args={[0.018, 0.075, 0.014]} />
                        <meshStandardMaterial color={accent2} emissive={accent2} emissiveIntensity={1.6} metalness={0.4} roughness={0.3} />
                      </mesh>
                      <mesh rotation={[0, 0, -0.78]}>
                        <boxGeometry args={[0.018, 0.075, 0.014]} />
                        <meshStandardMaterial color={accent2} emissive={accent2} emissiveIntensity={1.6} metalness={0.4} roughness={0.3} />
                      </mesh>
                    </group>
                  ) : null}
                </group>
              );
            })}
          </group>

          {/* 新答案入口：金属碑体 + 可开合光圈 + 引用托盘 */}
          <group position={[0.3, 0, 0.32]}>
            <mesh position={[0, 0.15, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[0.5, 0.62, 0.3, 40]} />
              <meshPhysicalMaterial
                color={STEEL}
                metalness={0.94}
                roughness={0.28}
                normalMap={pbr.brushedN}
                normalScale={new THREE.Vector2(0.3, 0.3)}
                clearcoat={0.35}
                envMapIntensity={1.75}
              />
            </mesh>
            <mesh position={[0, 0.315, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.44, 0.014, 8, 48]} />
              <meshBasicMaterial color={accent} transparent opacity={0.22 + seg(p, 0.5, 0.84) * 0.55} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
            {/* 引用托盘支架 */}
            <mesh position={[0, 0.37, 0.26]} castShadow>
              <cylinderGeometry args={[0.14, 0.18, 0.16, 24]} />
              <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} clearcoat={0.35} envMapIntensity={1.75} />
            </mesh>
            <mesh position={[0, 0.485, 0.26]} castShadow receiveShadow>
              <boxGeometry args={[0.76, 0.06, 0.22]} />
              <meshPhysicalMaterial
                color="#101B2C"
                metalness={0.92}
                roughness={0.28}
                normalMap={pbr.brushedN}
                normalScale={new THREE.Vector2(0.28, 0.28)}
                clearcoat={0.4}
                envMapIntensity={1.72}
              />
            </mesh>
            <mesh position={[0, 0.462, 0.375]}>
              <boxGeometry args={[0.6, 0.018, 0.012]} />
              <meshBasicMaterial color={accent} transparent opacity={0.25 + seg(p, 0.38, 0.6) * 0.6} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
            {[-0.23, 0, 0.23].map((ox, si) => {
              const arrive = seg(p, 0.4 + si * 0.06, 0.52 + si * 0.06);
              return (
                <mesh key={si} position={[ox, 0.522, 0.26]} geometry={RAG_CHIP_GEOM} scale={arrive}>
                  <meshStandardMaterial color="#FFE2A8" emissive={GOLD} emissiveIntensity={1.3} metalness={0.8} roughness={0.24} />
                </mesh>
              );
            })}

            {/* 碑体 */}
            <group position={[0, 0.95, 0]}>
              <mesh geometry={RAG_MONO_GEOM} castShadow>
                <meshPhysicalMaterial
                  color="#0C1626"
                  metalness={0.86}
                  roughness={0.24}
                  normalMap={pbr.aluN}
                  normalScale={new THREE.Vector2(0.22, 0.22)}
                  clearcoat={0.66}
                  envMapIntensity={1.7}
                  emissive={accent}
                  emissiveIntensity={0.08 + seg(p, 0.5, 0.8) * 0.24}
                />
              </mesh>
              <mesh position={[0, 0, 0.095]}>
                <boxGeometry args={[0.74, 0.98, 0.025]} />
                <meshPhysicalMaterial color="#081120" metalness={0.8} roughness={0.32} clearcoat={0.5} envMapIntensity={1.55} />
              </mesh>
              {/* 顶部状态条与信标 */}
              <mesh position={[-0.12, 0.455, 0.112]}>
                <boxGeometry args={[0.36, 0.026, 0.012]} />
                <meshBasicMaterial color={seg(p, 0.16, 0.3) > 0.5 ? accentHot : "#5E7396"} transparent opacity={0.5 + seg(p, 0.16, 0.3) * 0.4} />
              </mesh>
              <mesh position={[-0.37, 0.455, 0.112]}>
                <sphereGeometry args={[0.024, 12, 8]} />
                <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.5 + seg(p, 0.16, 0.3) * 1.3} metalness={0.3} roughness={0.3} />
              </mesh>
              <mesh position={[0.33, 0.58, 0]}>
                <cylinderGeometry args={[0.012, 0.012, 0.14, 8]} />
                <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.25} envMapIntensity={1.75} />
              </mesh>
              <mesh position={[0.33, 0.66, 0]}>
                <sphereGeometry args={[0.032, 12, 8]} />
                <meshStandardMaterial color={accentHot} emissive={accent} emissiveIntensity={1.5} metalness={0.3} roughness={0.3} />
              </mesh>

              {/* 光圈：五片虹膜随答案开启而收回 */}
              <mesh position={[0, 0.16, 0.088]}>
                <circleGeometry args={[0.29, 40]} />
                <meshBasicMaterial color="#050A12" />
              </mesh>
              <mesh position={[0, 0.16, 0.112]} rotation={[0, 0, 0]}>
                <torusGeometry args={[0.32, 0.036, 10, 56]} />
                <meshPhysicalMaterial color={GOLD} metalness={0.95} roughness={0.24} clearcoat={0.4} envMapIntensity={1.88} />
              </mesh>
              <mesh position={[0, 0.16, 0.13]} rotation={[0, 0, 0]}>
                <torusGeometry args={[0.365, 0.01, 6, 56]} />
                <meshBasicMaterial color={accentHot} transparent opacity={0.18 + seg(p, 0.52, 0.74) * 0.55} blending={THREE.AdditiveBlending} depthWrite={false} />
              </mesh>
              <GlowOrb position={[0, 0.16, 0.045]} radius={0.1} color={accent} hot={accentHot} pulse={seg(p, 0.54, 0.78)} />
              {[0, 1, 2, 3, 4].map((bi) => {
                const a = (bi / 5) * Math.PI * 2 + 0.3;
                const open = seg(p, 0.52, 0.74);
                const rr = lerp(0.11, 0.33, open);
                return (
                  <mesh
                    key={bi}
                    geometry={RAG_BLADE_GEOM}
                    position={[Math.cos(a) * rr, 0.16 + Math.sin(a) * rr, 0.12 + open * 0.02]}
                    rotation={[0, 0, a + 1.15 + open * 0.52]}
                    scale={1 - open * 0.52}
                  >
                    <meshPhysicalMaterial
                      color="#26344A"
                      metalness={0.92}
                      roughness={0.28}
                      clearcoat={0.36}
                      envMapIntensity={1.55}
                      emissive={accent}
                      emissiveIntensity={0.03 + open * 0.05}
                    />
                  </mesh>
                );
              })}

              {/* 答案正文与核验盾环 */}
              {[0, 1, 2].map((li) => {
                const w = [0.5, 0.38, 0.44][li];
                const on = seg(p, 0.6 + li * 0.035, 0.74 + li * 0.035);
                return (
                  <mesh key={li} position={[-0.3 + w / 2, -0.16 - li * 0.085, 0.115]}>
                    <boxGeometry args={[w, 0.026, 0.012]} />
                    <meshBasicMaterial color={li === 1 ? accentHot : accent} transparent opacity={0.14 + on * 0.8} />
                  </mesh>
                );
              })}
              {(() => {
                const shield = seg(p, 0.8, 0.95);
                if (shield <= 0.01) return null;
                return (
                  <group>
                    <mesh position={[0, 0.16, 0.15]} rotation={[0, 0, 0]} scale={0.72 + shield * 0.28}>
                      <torusGeometry args={[0.4, 0.014, 8, 56]} />
                      <meshBasicMaterial color={accentHot} transparent opacity={shield * 0.68} blending={THREE.AdditiveBlending} depthWrite={false} />
                    </mesh>
                    <mesh position={[0, 0.16, 0.14]} rotation={[0, 0, 0]} scale={0.68 + shield * 0.32}>
                      <torusGeometry args={[0.5, 0.008, 6, 56]} />
                      <meshBasicMaterial color={accent} transparent opacity={shield * 0.4} blending={THREE.AdditiveBlending} depthWrite={false} />
                    </mesh>
                    {[0.25, 0.75, 1.25, 1.75].map((aa, ci) => {
                      const ang = aa * Math.PI;
                      const rr = 0.57 * (0.68 + shield * 0.32);
                      return (
                        <mesh key={ci} position={[Math.cos(ang) * rr, 0.16 + Math.sin(ang) * rr, 0.15]} scale={shield}>
                          <boxGeometry args={[0.09, 0.05, 0.04]} />
                          <meshPhysicalMaterial color={GOLD} metalness={0.95} roughness={0.24} clearcoat={0.4} envMapIntensity={1.85} />
                        </mesh>
                      );
                    })}
                  </group>
                );
              })()}
            </group>
          </group>

          {/* 提问胶囊：降落到入口顶部，注入提示词光束 */}
          {(() => {
            const qk = seg(p, 0.04, 0.22);
            const dock = seg(p, 0.24, 0.36);
            const qp = arc3([0.3, 2.02, 0.82], [0.3, 1.66, 0.44], qk, 0.25);
            const beamEnv = seg(p, 0.18, 0.26) * (1 - seg(p, 0.36, 0.48));
            return (
              <group>
                <group position={[qp[0], qp[1] + Math.sin(p * 44) * 0.012 * qk - dock * 0.08, qp[2]]} scale={1 - dock * 0.42} rotation={[0.06, -0.1 + qk * 0.1, 0]}>
                  <mesh geometry={RAG_TICKET_GEOM} castShadow>
                    <meshPhysicalMaterial
                      color="#122033"
                      metalness={0.8}
                      roughness={0.24}
                      clearcoat={0.65}
                      envMapIntensity={1.65}
                      emissive={accent}
                      emissiveIntensity={0.18 + qk * 0.2}
                    />
                  </mesh>
                  <mesh position={[0, 0.055, 0]}>
                    <boxGeometry args={[0.16, 0.016, 0.05]} />
                    <meshBasicMaterial color={accentHot} transparent opacity={0.85} />
                  </mesh>
                  <mesh position={[-0.1, 0.09, -0.02]}>
                    <cylinderGeometry args={[0.008, 0.008, 0.1, 8]} />
                    <meshPhysicalMaterial color={STEEL} metalness={0.9} roughness={0.25} envMapIntensity={1.7} />
                  </mesh>
                  <mesh position={[-0.1, 0.15, -0.02]}>
                    <sphereGeometry args={[0.022, 12, 8]} />
                    <meshStandardMaterial color={accentHot} emissive={accent} emissiveIntensity={1.4} metalness={0.3} roughness={0.3} />
                  </mesh>
                </group>
                {beamEnv > 0.01 ? (
                  <Beam from={[0.3, 1.62, 0.44]} to={[0.3, 1.5, 0.42]} rTop={0.1} rBottom={0.03} color={accentHot} opacity={0.3 * beamEnv} segments={14} />
                ) : null}
              </group>
            );
          })()}

          {/* 三枚高置信引用签飞入托盘 */}
          {[0, 5, 8].map((ti, k) => {
            const lk = RAG_LINKS[ti];
            const start = 0.33 + k * 0.055;
            const tt = clamp01((p - start) / 0.18);
            if (tt <= 0.01 || tt >= 1) return null;
            const from = ragBoardWorld(lk.lx, lk.ly, 0.12);
            const to: [number, number, number] = [0.3 + (k - 1) * 0.23, 0.54, 0.58];
            const pt = arc3(from, to, tt, 0.45);
            return (
              <mesh key={ti} geometry={RAG_CHIP_GEOM} position={pt} rotation={[0.2, tt * 2, 0.1]} scale={1.05}>
                <meshStandardMaterial color="#FFE2A8" emissive={GOLD} emissiveIntensity={1.5} metalness={0.8} roughness={0.24} />
              </mesh>
            );
          })}
          {(() => {
            const r1 = eventT(p, 0.5, 0.28);
            const r2 = eventT(p, 0.83, 0.16);
            return (
              <>
                {r1 !== null ? <PulseRing position={[0.3, 0.12, 0.32]} radius={1.85} t={r1} color={accent} /> : null}
                {r2 !== null ? <PulseRing position={[0.3, 0.12, 0.32]} radius={1.05} t={r2} color={accentHot} /> : null}
              </>
            );
          })()}
        </group>
      ) : null}
      <Dust frame={frame} count={52} radius={2.9} yTop={3.2} yBottom={-0.15} color={accentHot} size={0.016} opacity={0.3} />
    </ThreeStage>
  );
};

/* ================================================================== */
/* EP.22 · 固态电池：从液态到固态的层间结构实验台                          */
/* ================================================================== */

const BAT_PLATE_GEOM = new RoundedBoxGeometry(1.62, 0.08, 0.62, 3, 0.03);
const BAT_CATHODE_GEOM = new RoundedBoxGeometry(1.3, 0.28, 0.52, 4, 0.05);
const BAT_ANODE_GEOM = new RoundedBoxGeometry(1.3, 0.26, 0.52, 4, 0.05);
const BAT_ELECTROLYTE_GEOM = new RoundedBoxGeometry(1.3, 0.44, 0.52, 4, 0.05);
const BAT_LIQUID_GEOM = new RoundedBoxGeometry(1.28, 0.42, 0.5, 4, 0.08);
const BAT_TERMINAL_GEOM = new THREE.CylinderGeometry(0.11, 0.12, 0.14, 24);
const BAT_ROD_GEOM = new THREE.CylinderGeometry(0.028, 0.028, 1.86, 10);
const BAT_CELL_SMALL_GEOM = new RoundedBoxGeometry(0.24, 0.24, 0.2, 3, 0.035);
const BAT_PACK_BODY_GEOM = new RoundedBoxGeometry(1.42, 0.5, 0.92, 4, 0.07);
const BAT_LAYER_ANODE_GEOM = new RoundedBoxGeometry(0.7, 0.13, 0.5, 3, 0.035);
const BAT_LAYER_CATHODE_GEOM = new RoundedBoxGeometry(0.7, 0.1, 0.5, 3, 0.03);
const BAT_LI_GEOM = new RoundedBoxGeometry(0.7, 0.045, 0.5, 2, 0.02);

/* 微距剖面（v1）与双通道（v3）专用几何 */
const BAT_M_PLATE_GEOM = new RoundedBoxGeometry(1.46, 0.07, 0.58, 3, 0.025);
const BAT_M_ANODE_GEOM = new RoundedBoxGeometry(1.3, 0.24, 0.5, 4, 0.05);
const BAT_M_ELECTROLYTE_GEOM = new RoundedBoxGeometry(1.3, 0.42, 0.5, 4, 0.05);
const BAT_M_CATHODE_GEOM = new RoundedBoxGeometry(1.3, 0.26, 0.5, 4, 0.05);
const BAT_DEND_GEOM = new THREE.ConeGeometry(0.07, 1, 10);
const BAT_DEND_BRANCH_GEOM = new THREE.ConeGeometry(0.04, 1, 8);
const BAT_MANIFOLD_GEOM = new RoundedBoxGeometry(0.42, 0.12, 0.36, 3, 0.03);
const BAT_SOLID_COL_GEOM = new RoundedBoxGeometry(0.3, 0.72, 0.3, 4, 0.04);
const BAT_SNOW_GEOM = new THREE.OctahedronGeometry(0.032, 0);
const BAT_ION_GEOM = new THREE.SphereGeometry(0.042, 14, 10);
const BAT_BUBBLE_GEOM = new THREE.SphereGeometry(0.058, 14, 10);

/* 产线（v4）与生态（v5）几何 */
const BAT_BENCH_GEOM = new RoundedBoxGeometry(2.5, 0.12, 1.2, 3, 0.04);
const BAT_BELT_GEOM = new RoundedBoxGeometry(2.06, 0.03, 0.36, 2, 0.012);
const BAT_ROLLER_GEOM = new THREE.CylinderGeometry(0.045, 0.045, 0.32, 14);
const BAT_ARM_GEOM = new RoundedBoxGeometry(0.08, 0.06, 0.66, 2, 0.02);
const BAT_PLATEN_GEOM = new RoundedBoxGeometry(0.36, 0.06, 0.54, 3, 0.02);
const BAT_TRAY_GEOM = new RoundedBoxGeometry(0.38, 0.07, 0.36, 3, 0.025);
const BAT_MODULE_GEOM = new RoundedBoxGeometry(0.24, 0.13, 0.27, 3, 0.03);
const BAT_PACK_TOP_GEOM = new RoundedBoxGeometry(1.42, 0.07, 0.96, 3, 0.035);
const BAT_CAR_BODY_GEOM = new RoundedBoxGeometry(0.82, 0.22, 0.38, 4, 0.08);
const BAT_CAR_CABIN_GEOM = new RoundedBoxGeometry(0.44, 0.17, 0.34, 3, 0.07);
const BAT_CONT_GEOM = new RoundedBoxGeometry(0.62, 0.56, 0.44, 3, 0.04);
const BAT_POD_GEOM = new RoundedBoxGeometry(0.3, 0.16, 0.56, 4, 0.07);
const BAT_BOOM_GEOM = new RoundedBoxGeometry(0.96, 0.05, 0.07, 2, 0.02);
const BAT_PROP_GEOM = new RoundedBoxGeometry(0.24, 0.012, 0.035, 2, 0.008);

const BAT_DEND_X = [-0.48, -0.24, 0.0, 0.25, 0.5];
const BAT_DEND_H = [0.1, 0.122, 0.108, 0.118, 0.094];
const BAT_DEND_Z = [0.2, 0.06, 0.22, 0.1, 0.18];

/* 机位：两幕微距、一幕俯视产线、其余中景/环绕/英雄镜头 */
const batteryCam = (v: number, p: number): Cam => {
  switch (v) {
    case 0: {
      // 建立镜头：从高处推近电芯剖切台，看液态被固态替换
      const k = ease(p);
      const a = -0.42 + k * 0.3;
      const r = 9.5 - k * 1.4;
      return { pos: [Math.sin(a) * r, 2.85 - k * 0.5, Math.cos(a) * r], look: [0, 0.24 + k * 0.06, 0], fov: 42 };
    }
    case 1: {
      // 微距：贴近负极与固态电解质界面，看锂枝晶生长并被挡下
      const k = ease(p);
      const a = 0.24 + k * 0.26;
      const r = 5.9 - k * 0.4;
      return { pos: [Math.sin(a) * r, 1.42 - k * 0.05, Math.cos(a) * r], look: [0, 0.5, 0.12], fov: 36 };
    }
    case 2: {
      // 中景环绕：同体积量规框里的两代电芯与电量柱对比
      const k = ease(p);
      const a = -0.42 + k * 0.74;
      const r = 6.9 - k * 0.65;
      return { pos: [Math.sin(a) * r, 1.95 - k * 0.15, Math.cos(a) * r], look: [0, 0.36, 0.02], fov: 42 };
    }
    case 3: {
      // 微距特写：液态/固态双通道与中央温标，对比快充与低温表现
      const k = ease(p);
      const a = -0.22 + k * 0.34;
      const r = 5.6 - k * 0.4;
      return { pos: [Math.sin(a) * r, 1.5 - k * 0.06, Math.cos(a) * r], look: [0, 0.52, 0.1], fov: 35 };
    }
    case 4: {
      // 俯视等距：压合→检测→闸门放行的产线全景
      const k = ease(p);
      const a = 0.44 - k * 0.1;
      const r = 6.7 - k * 0.5;
      return { pos: [Math.sin(a) * r * 0.85, 5.7 - k * 0.4, Math.cos(a) * r], look: [0, 0.2, 0.05], fov: 40 };
    }
    default: {
      // 低机位英雄镜头：中央电池包点亮并驱动电动车、储能与低空飞行器
      const k = ease(p);
      const a = -0.34 + k * 0.44;
      const r = 9.0 - k * 0.75;
      return { pos: [Math.sin(a) * r, 2.2 - k * 0.15, Math.cos(a) * r], look: [0, 0.18, 0.02], fov: 42 };
    }
  }
};

/* v5：电池包通往车 / 储能 / 飞行器的三条能量弧 */
const BAT_LINK_CURVES = [
  new THREE.QuadraticBezierCurve3(new THREE.Vector3(-0.62, 0.64, 0.25), new THREE.Vector3(-1.1, 1.3, 0.8), new THREE.Vector3(-1.24, 0.44, 0.6)),
  new THREE.QuadraticBezierCurve3(new THREE.Vector3(0.62, 0.64, 0.2), new THREE.Vector3(1.02, 1.3, 0.55), new THREE.Vector3(1.18, 0.5, 0.42)),
  new THREE.QuadraticBezierCurve3(new THREE.Vector3(0.0, 0.95, -0.4), new THREE.Vector3(0.12, 1.32, -0.85), new THREE.Vector3(0.05, 0.68, -1.2)),
];

export const BatteryScene: React.FC<SceneProps> = ({ frame, dur, v, accent, accentHot, accent2 }) => {
  const p = clamp01(frame / (dur - 1));
  const cam = batteryCam(v, p);
  const pbr = usePbr();
  const frac = (x: number) => x - Math.floor(x);

  /* v0 时间轴：液态滑出 → 固态滑入 → 温控告警解除 */
  const liquidOut = seg(p, 0.06, 0.3);
  const liquidPos = arc3([0, 0, 0], [-1.62, 0.06, 0.62], liquidOut, 0.16);
  const solidIn = seg(p, 0.36, 0.72);
  const solidPos = arc3([1.62, 0.06, 0.62], [0, 0, 0], solidIn, 0.2);
  const safe = seg(p, 0.64, 0.88);
  const needle = lerp(0.9, -0.85, safe);
  const ringSafe = eventT(p, 0.64, 0.24);

  /* v1 时间轴：枝晶生长 → 撞上固态层被挡 → 安全灯转绿 */
  const blocked = seg(p, 0.56, 0.78);
  const shieldFlash = seg(p, 0.54, 0.64) * (1 - seg(p, 0.76, 0.9));
  const ringBlock = eventT(p, 0.56, 0.24);

  /* v2 时间轴：量规夹紧 → 两根电量柱上充 → 右侧叠入更多薄层 */
  const clampK = seg(p, 0.05, 0.24);
  const gaugeFill = seg(p, 0.28, 0.78);
  const extraLayers = seg(p, 0.58, 0.82);
  const ringClamp = eventT(p, 0.22, 0.18);
  const ringGauge = eventT(p, 0.82, 0.16);

  /* v3 时间轴：快充（离子高速穿梭）→ 降温（液态变黏结霜，固态仍畅通） */
  const cold = seg(p, 0.52, 0.8);
  const flowL = p < 0.5 ? p * 1.05 : 0.525 + (p - 0.5) * 0.1;
  const flowS = p < 0.5 ? p * 0.95 : 0.475 + (p - 0.5) * 0.86;
  const ringCold = eventT(p, 0.66, 0.2);

  /* v4 时间轴：压合 → 良率检测 → 半固态放行 / 不良品分流 */
  const pressK = seg(p, 0.12, 0.19) * (1 - seg(p, 0.24, 0.32));
  const scanEnv = Math.sin(clamp01((p - 0.43) / 0.18) * Math.PI);
  const scanLineZ = lerp(-0.3, 0.3, seg(p, 0.43, 0.61));
  const diverge = seg(p, 0.54, 0.72);
  const gateOpen = seg(p, 0.64, 0.78);
  const dockLit = seg(p, 0.78, 0.88);
  const ringPress = eventT(p, 0.16, 0.16);
  const ringGate = eventT(p, 0.68, 0.18);

  /* v5 时间轴：电池包唤醒 → 三条能量弧依次点亮 → 飞行器升空 */
  const coreOn = seg(p, 0.06, 0.3);
  const linkE = seg(p, 0.24, 0.4);
  const linkG = seg(p, 0.4, 0.56);
  const linkV = seg(p, 0.56, 0.72);
  const hover = seg(p, 0.58, 0.84) * 0.56;
  const rotor = seg(p, 0.58, 0.88) * 7.2;
  const ringWake = eventT(p, 0.06, 0.24);
  const ringEnd = eventT(p, 0.82, 0.16);

  return (
    <ThreeStage {...SIZE} dpr={1.5} bg={BG} fog={[11, 32]} env={0.34} shadows filmic exposure={1.07} cam={cam}>
      <StudioLights keyIntensity={1.85} rimColor={accent} rimIntensity={26} fillColor={accent2} />
      <CinemaEnv intensity={0.52} />
      <StageFloor y={-0.52} size={28} color="#05070F" />

      {/* ============================ v0 建立：液态电解液退场，固态陶瓷层接管 ============================ */}
      {v === 0 ? (
        <group>
          <TechPlatform radius={1.95} accent={accent} glow={0.25 + safe * 0.55} />

          {/* 电芯剖切主体 */}
          <group position={[0, 0.95, 0]} rotation={[0.08, 0.26, 0]}>
            {/* 正极（铝）与负极（铜/石墨） */}
            <mesh geometry={BAT_CATHODE_GEOM} position={[0, 0.44, 0]} castShadow>
              <meshPhysicalMaterial
                color="#B9C8DD"
                metalness={0.92}
                roughness={0.26}
                normalMap={pbr.aluN}
                normalScale={new THREE.Vector2(0.3, 0.3)}
                clearcoat={0.5}
                envMapIntensity={1.7}
                emissive={accent2}
                emissiveIntensity={0.05}
              />
            </mesh>
            <mesh geometry={BAT_ANODE_GEOM} position={[0, -0.44, 0]} castShadow>
              <meshPhysicalMaterial
                color="#B8783E"
                metalness={0.94}
                roughness={0.28}
                normalMap={pbr.brushedN}
                normalScale={new THREE.Vector2(0.26, 0.26)}
                clearcoat={0.4}
                envMapIntensity={1.72}
                emissive={accent2}
                emissiveIntensity={0.05}
              />
            </mesh>
            {/* 上下端板 */}
            <mesh geometry={BAT_PLATE_GEOM} position={[0, 0.86, 0]} castShadow receiveShadow>
              <meshPhysicalMaterial
                color={STEEL}
                metalness={0.94}
                roughness={0.28}
                normalMap={pbr.brushedN}
                normalScale={new THREE.Vector2(0.3, 0.3)}
                clearcoat={0.35}
                envMapIntensity={1.78}
              />
            </mesh>
            <mesh geometry={BAT_PLATE_GEOM} position={[0, -0.86, 0]} castShadow receiveShadow>
              <meshPhysicalMaterial
                color={STEEL}
                metalness={0.94}
                roughness={0.28}
                normalMap={pbr.brushedN}
                normalScale={new THREE.Vector2(0.3, 0.3)}
                clearcoat={0.35}
                envMapIntensity={1.78}
              />
            </mesh>
            {/* 四根拉杆 */}
            {[
              [-0.78, -0.3],
              [-0.78, 0.3],
              [0.78, -0.3],
              [0.78, 0.3],
            ].map(([rx, rz], i) => (
              <mesh key={i} geometry={BAT_ROD_GEOM} position={[rx, 0, rz]} castShadow>
                <meshPhysicalMaterial color="#5B6A80" metalness={0.95} roughness={0.26} clearcoat={0.3} envMapIntensity={1.7} />
              </mesh>
            ))}
            {/* 顶部极柱与螺栓 */}
            <mesh geometry={BAT_TERMINAL_GEOM} position={[-0.36, 0.97, 0]} castShadow>
              <meshPhysicalMaterial color="#DCE4F0" metalness={0.96} roughness={0.2} clearcoat={0.5} envMapIntensity={1.85} />
            </mesh>
            <mesh geometry={BAT_TERMINAL_GEOM} position={[0.36, 0.97, 0]} castShadow>
              <meshPhysicalMaterial color="#D8A56A" metalness={0.96} roughness={0.22} clearcoat={0.5} envMapIntensity={1.85} />
            </mesh>
            <InstField
              geometry={BOLT_GEOM}
              items={[
                { pos: [-0.62, 0.91, 0.22] },
                { pos: [0.62, 0.91, 0.22] },
                { pos: [-0.62, 0.91, -0.22] },
                { pos: [0.62, 0.91, -0.22] },
              ]}
              color={STEEL}
              metalness={0.95}
              roughness={0.26}
            />
            {/* 剖切前沿立柱 */}
            {[-0.68, 0.68].map((x) => (
              <mesh key={x} position={[x, 0, 0.33]}>
                <boxGeometry args={[0.05, 1.7, 0.06]} />
                <meshPhysicalMaterial color={GOLD} metalness={0.95} roughness={0.24} clearcoat={0.4} envMapIntensity={1.85} />
              </mesh>
            ))}
            {/* 极片上的集流体条纹 */}
            {[-0.14, 0, 0.14].map((x) => (
              <group key={x}>
                <mesh position={[x, 0.44, 0.262]}>
                  <boxGeometry args={[0.035, 0.2, 0.012]} />
                  <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.26} envMapIntensity={1.75} />
                </mesh>
                <mesh position={[x, -0.44, 0.262]}>
                  <boxGeometry args={[0.035, 0.18, 0.012]} />
                  <meshPhysicalMaterial color="#5B4630" metalness={0.86} roughness={0.34} envMapIntensity={1.55} />
                </mesh>
              </group>
            ))}

            {/* 液态电解液：透明蓝色凝胶块，被抽出后停在左侧作为对照 */}
            <group position={liquidPos} rotation={[0.08, 0, Math.sin(p * 18) * 0.04 * (1 - liquidOut)]}>
              <mesh geometry={BAT_LIQUID_GEOM} castShadow>
                <meshPhysicalMaterial
                  color="#4FB6E8"
                  transmission={0.72}
                  thickness={0.45}
                  ior={1.33}
                  roughness={0.08}
                  metalness={0}
                  clearcoat={1}
                  clearcoatRoughness={0.06}
                  envMapIntensity={1.45}
                  emissive={accent2}
                  emissiveIntensity={0.16}
                  transparent
                  opacity={0.72}
                />
              </mesh>
              {[
                [-0.38, 0.08, 0.2, 0.075],
                [0.05, -0.05, 0.24, 0.06],
                [0.36, 0.1, 0.18, 0.05],
                [-0.12, 0.14, -0.16, 0.045],
              ].map(([bx, by, bz, br], bi) => (
                <mesh key={bi} position={[bx, by + Math.sin(p * 26 + bi) * 0.02 * (1 - liquidOut), bz]}>
                  <sphereGeometry args={[br, 14, 10]} />
                  <meshBasicMaterial color={accentHot} transparent opacity={0.5} blending={THREE.AdditiveBlending} depthWrite={false} />
                </mesh>
              ))}
              <mesh position={[0, 0.235, 0]}>
                <boxGeometry args={[1.05, 0.018, 0.05]} />
                <meshBasicMaterial color="#FF9A6B" transparent opacity={0.75} />
              </mesh>
            </group>

            {/* 固态陶瓷电解质：从右侧滑入填满中间槽位 */}
            <group position={solidPos} rotation={[0.06, 0, (1 - solidIn) * -0.16]}>
              <mesh geometry={BAT_ELECTROLYTE_GEOM} castShadow>
                <meshPhysicalMaterial
                  color="#C6EEE2"
                  transmission={0.34}
                  thickness={0.3}
                  ior={1.42}
                  roughness={0.12}
                  metalness={0}
                  clearcoat={0.85}
                  clearcoatRoughness={0.08}
                  envMapIntensity={1.32}
                  emissive={accent}
                  emissiveIntensity={0.07 + safe * 0.12 + solidIn * 0.04}
                  transparent
                  opacity={0.82}
                />
              </mesh>
              {/* 陶瓷晶格点阵 */}
              <InstField
                geometry={new THREE.BoxGeometry(0.05, 0.05, 0.012)}
                items={Array.from({ length: 16 }, (_, i) => ({
                  pos: [-0.49 + (i % 8) * 0.14, i < 8 ? 0.09 : -0.09, 0.262] as [number, number, number],
                }))}
                color={accentHot}
                basic
                opacity={0.3 + safe * 0.22}
              />
              {[-0.16, 0.16].map((x) => (
                <mesh key={x} position={[x, 0, 0.263]}>
                  <boxGeometry args={[0.018, 0.4, 0.01]} />
                  <meshPhysicalMaterial color={GOLD} metalness={0.95} roughness={0.24} clearcoat={0.4} envMapIntensity={1.85} />
                </mesh>
              ))}
            </group>

            {/* 安全指示灯：液态时琥珀告警，固态就位后转绿 */}
            <group position={[0.6, 0.93, 0.34]}>
              <mesh>
                <boxGeometry args={[0.14, 0.06, 0.08]} />
                <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} clearcoat={0.35} envMapIntensity={1.75} />
              </mesh>
              <mesh position={[0, 0.055, 0]}>
                <sphereGeometry args={[0.032, 14, 10]} />
                <meshStandardMaterial
                  color={safe > 0.5 ? accent : "#FF7A5A"}
                  emissive={safe > 0.5 ? accent : "#FF5A3C"}
                  emissiveIntensity={safe > 0.5 ? 1.7 : 0.9 + 0.7 * (0.5 + 0.5 * Math.sin(p * 120))}
                  metalness={0.3}
                  roughness={0.3}
                />
              </mesh>
            </group>
          </group>

          {/* 温度/安全仪表：指针从高温区落回安全区 */}
          <group position={[1.42, 0.74, 0.44]} rotation={[0, -0.18, 0]}>
            <mesh position={[0, -0.78, 0]} castShadow>
              <cylinderGeometry args={[0.09, 0.15, 1.2, 20]} />
              <meshPhysicalMaterial
                color={STEEL}
                metalness={0.94}
                roughness={0.28}
                normalMap={pbr.brushedN}
                normalScale={new THREE.Vector2(0.28, 0.28)}
                clearcoat={0.35}
                envMapIntensity={1.75}
              />
            </mesh>
            <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
              <cylinderGeometry args={[0.24, 0.26, 0.1, 40]} />
              <meshPhysicalMaterial
                color="#101B2B"
                metalness={0.92}
                roughness={0.26}
                normalMap={pbr.aluN}
                normalScale={new THREE.Vector2(0.22, 0.22)}
                clearcoat={0.46}
                envMapIntensity={1.7}
              />
            </mesh>
            <mesh position={[0, 0, 0.052]}>
              <circleGeometry args={[0.2, 36]} />
              <meshPhysicalMaterial color="#081120" metalness={0.7} roughness={0.34} envMapIntensity={1.4} />
            </mesh>
            <InstField
              geometry={new THREE.BoxGeometry(0.02, 0.055, 0.012)}
              items={Array.from({ length: 7 }, (_, i) => {
                const a = ((-1.15 + i * 0.383) - Math.PI / 2) * -1;
                return { pos: [Math.cos(a) * 0.16, Math.sin(a) * 0.16, 0.06] as [number, number, number], rot: [0, 0, a + Math.PI / 2] as [number, number, number] };
              })}
              color={accentHot}
              basic
              opacity={0.75}
            />
            <group rotation={[0, 0, needle]}>
              <mesh position={[0, 0.075, 0.068]}>
                <boxGeometry args={[0.022, 0.16, 0.014]} />
                <meshStandardMaterial color={safe > 0.5 ? accent : "#FF7A5A"} emissive={safe > 0.5 ? accent : "#FF5A3C"} emissiveIntensity={1.4} metalness={0.4} roughness={0.3} />
              </mesh>
            </group>
            <mesh position={[0, 0, 0.075]}>
              <sphereGeometry args={[0.022, 12, 8]} />
              <meshPhysicalMaterial color={GOLD} metalness={0.95} roughness={0.22} envMapIntensity={1.9} />
            </mesh>
            <mesh position={[0, 0.3, 0.02]}>
              <sphereGeometry args={[0.036, 14, 10]} />
              <meshStandardMaterial
                color={safe > 0.5 ? accent : "#FF7A5A"}
                emissive={safe > 0.5 ? accent : "#FF5A3C"}
                emissiveIntensity={0.9 + safe * 0.9}
                metalness={0.3}
                roughness={0.3}
              />
            </mesh>
          </group>

          {ringSafe !== null ? <PulseRing position={[0, 0.12, 0]} radius={1.85} t={ringSafe} color={accent} /> : null}
        </group>
      ) : null}

      {/* ============================ v1 微距：锂枝晶刺到固态电解质界面被拦下 ============================ */}
      {v === 1 ? (
        <group>
          <TechPlatform radius={1.6} accent={accent} glow={0.25 + blocked * 0.5} />

          <group position={[0, 0, 0.08]} rotation={[0, 0.14, 0]}>
            {/* 负极（铜） */}
            <mesh geometry={BAT_M_ANODE_GEOM} position={[0, 0.55, 0]} castShadow>
              <meshPhysicalMaterial
                color="#B8783E"
                metalness={0.94}
                roughness={0.27}
                normalMap={pbr.brushedN}
                normalScale={new THREE.Vector2(0.26, 0.26)}
                clearcoat={0.42}
                envMapIntensity={1.75}
                emissive={accent2}
                emissiveIntensity={0.05}
              />
            </mesh>
            {/* 固态电解质（陶瓷） */}
            <mesh geometry={BAT_M_ELECTROLYTE_GEOM} position={[0, 1.0, 0]} castShadow>
              <meshPhysicalMaterial
                color="#C6EEE2"
                transmission={0.32}
                thickness={0.3}
                ior={1.42}
                roughness={0.13}
                metalness={0}
                clearcoat={0.85}
                clearcoatRoughness={0.08}
                envMapIntensity={1.32}
                emissive={accent}
                emissiveIntensity={0.06 + blocked * 0.1}
                transparent
                opacity={0.86}
              />
            </mesh>
            {/* 陶瓷层晶格与分层线 */}
            <InstField
              geometry={new THREE.BoxGeometry(0.05, 0.05, 0.012)}
              items={Array.from({ length: 16 }, (_, i) => ({
                pos: [-0.49 + (i % 8) * 0.14, 1.0 + (i < 8 ? 0.09 : -0.09), 0.256] as [number, number, number],
              }))}
              color={accentHot}
              basic
              opacity={0.4}
            />
            {[0.9, 1.1].map((y) => (
              <mesh key={y} position={[0, y, 0.258]}>
                <boxGeometry args={[1.24, 0.012, 0.008]} />
                <meshBasicMaterial color={accent} transparent opacity={0.35} blending={THREE.AdditiveBlending} depthWrite={false} />
              </mesh>
            ))}
            {/* 正极（铝） */}
            <mesh geometry={BAT_M_CATHODE_GEOM} position={[0, 1.35, 0]} castShadow>
              <meshPhysicalMaterial
                color="#B9C8DD"
                metalness={0.92}
                roughness={0.26}
                normalMap={pbr.aluN}
                normalScale={new THREE.Vector2(0.3, 0.3)}
                clearcoat={0.5}
                envMapIntensity={1.7}
                emissive={accent2}
                emissiveIntensity={0.05}
              />
            </mesh>
            {/* 底板与侧框 */}
            <mesh geometry={BAT_M_PLATE_GEOM} position={[0, 0.385, 0]} castShadow receiveShadow>
              <meshPhysicalMaterial
                color={STEEL}
                metalness={0.94}
                roughness={0.28}
                normalMap={pbr.brushedN}
                normalScale={new THREE.Vector2(0.28, 0.28)}
                clearcoat={0.35}
                envMapIntensity={1.78}
              />
            </mesh>
            {[-0.73, 0.73].map((x) => (
              <mesh key={x} position={[x, 0.9, 0]} castShadow>
                <boxGeometry args={[0.055, 1.1, 0.6]} />
                <meshPhysicalMaterial
                  color={STEEL}
                  metalness={0.94}
                  roughness={0.27}
                  normalMap={pbr.brushedN}
                  normalScale={new THREE.Vector2(0.28, 0.28)}
                  clearcoat={0.38}
                  envMapIntensity={1.78}
                />
              </mesh>
            ))}
            {[-0.73, 0.73].map((x) => (
              <mesh key={`g${x}`} position={[x, 0.9, 0.305]}>
                <boxGeometry args={[0.026, 1.04, 0.018]} />
                <meshPhysicalMaterial color={GOLD} metalness={0.95} roughness={0.24} clearcoat={0.4} envMapIntensity={1.85} />
              </mesh>
            ))}

            {/* 锂枝晶：从负极表面向上生长，尖端抵住固态电解质后被截断 */}
            {BAT_DEND_X.map((dx, i) => {
              const grow = seg(p, 0.06 + i * 0.03, 0.46 + i * 0.035);
              const h = BAT_DEND_H[i] * grow;
              const glow = (1 - blocked * 0.58) * (0.86 + 0.14 * Math.sin(p * 100 + i));
              const tilt = (i - 2) * 0.06;
              return (
                <group key={i} position={[dx, 0.67, BAT_DEND_Z[i]]} rotation={[0, 0, tilt]}>
                  <mesh geometry={BAT_DEND_GEOM} position={[0, h / 2, 0]} scale={[1, h, 1]}>
                    <meshStandardMaterial color="#FF7080" emissive="#FF2647" emissiveIntensity={0.35 + glow * 0.55} metalness={0.72} roughness={0.28} />
                  </mesh>
                  {i % 2 === 0 && grow > 0.25 ? (
                    <mesh geometry={BAT_DEND_BRANCH_GEOM} position={[i === 0 || i === 4 ? 0.008 : -0.008, h * 0.48, 0]} rotation={[0, 0, (i === 2 ? 1 : -1) * 0.7]} scale={[1, h * 0.42, 1]}>
                      <meshStandardMaterial color="#FF7080" emissive="#FF2647" emissiveIntensity={0.3 + glow * 0.45} metalness={0.72} roughness={0.28} />
                    </mesh>
                  ) : null}
                </group>
              );
            })}

            {/* 界面防护闪光：固态层底缘亮起，把枝晶挡在界面外 */}
            <mesh position={[0, 0.793, 0.27]}>
              <boxGeometry args={[1.28, 0.024, 0.028]} />
              <meshBasicMaterial color={accentHot} transparent opacity={0.14 + shieldFlash * 0.85} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
            {ringBlock !== null ? <PulseRing position={[0, 0.795, 0.08]} radius={0.76} t={ringBlock} color={accent} tube={0.012} /> : null}

            {/* 安全状态灯：红→绿 */}
            <group position={[-0.66, 1.3, 0.3]}>
              <mesh>
                <boxGeometry args={[0.11, 0.11, 0.06]} />
                <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} clearcoat={0.4} envMapIntensity={1.75} />
              </mesh>
              <mesh position={[0, 0, 0.04]}>
                <sphereGeometry args={[0.03, 14, 10]} />
                <meshStandardMaterial
                  color={blocked > 0.5 ? accent : "#FF5A4A"}
                  emissive={blocked > 0.5 ? accent : "#FF3B2D"}
                  emissiveIntensity={blocked > 0.5 ? 1.8 : 1.1}
                  metalness={0.3}
                  roughness={0.3}
                />
              </mesh>
            </group>
          </group>
        </group>
      ) : null}

      {/* ============================ v2 中景环绕：同体积量规框，两代电芯能量对比 ============================ */}
      {v === 2 ? (
        <group>
          <TechPlatform radius={1.82} accent={accent} glow={0.26 + gaugeFill * 0.5} />

          {[0, 1].map((side) => {
            const cx = side === 0 ? -0.5 : 0.5;
            const isSolid = side === 1;
            const fill = side === 0 ? gaugeFill * 0.55 : gaugeFill * 0.95;
            const col = isSolid ? accent : accent2;
            const clampOff = (1 - clampK) * 0.16;
            return (
              <group key={side}>
                {/* 量规框 */}
                <group position={[cx, 0, 0.02]}>
                  <mesh position={[0, 0.16, 0]} castShadow receiveShadow>
                    <boxGeometry args={[1.0, 0.09, 0.74]} />
                    <meshPhysicalMaterial
                      color={STEEL}
                      metalness={0.94}
                      roughness={0.28}
                      normalMap={pbr.brushedN}
                      normalScale={new THREE.Vector2(0.28, 0.28)}
                      clearcoat={0.35}
                      envMapIntensity={1.75}
                    />
                  </mesh>
                  <mesh position={[0, 1.24 + clampOff, 0]} castShadow>
                    <boxGeometry args={[1.0, 0.09, 0.74]} />
                    <meshPhysicalMaterial
                      color={STEEL}
                      metalness={0.94}
                      roughness={0.28}
                      normalMap={pbr.brushedN}
                      normalScale={new THREE.Vector2(0.28, 0.28)}
                      clearcoat={0.35}
                      envMapIntensity={1.75}
                    />
                  </mesh>
                  {[
                    [-0.44, -0.32],
                    [0.44, -0.32],
                    [-0.44, 0.32],
                    [0.44, 0.32],
                  ].map(([px, pz], pi) => (
                    <mesh key={pi} position={[px, 0.7, pz]} castShadow>
                      <boxGeometry args={[0.045, 1.0, 0.045]} />
                      <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.26} clearcoat={0.4} envMapIntensity={1.78} />
                    </mesh>
                  ))}
                  {/* 量规顶板金边 */}
                  <mesh position={[0, 1.295 + clampOff, 0]}>
                    <boxGeometry args={[0.86, 0.022, 0.08]} />
                    <meshPhysicalMaterial color={GOLD} metalness={0.95} roughness={0.24} clearcoat={0.4} envMapIntensity={1.85} />
                  </mesh>
                  {/* 透明壳内胆 */}
                  <mesh position={[0, 0.7, 0]}>
                    <boxGeometry args={[0.8, 0.94, 0.56]} />
                    <meshPhysicalMaterial
                      color="#BFE6FF"
                      transmission={0.86}
                      thickness={0.18}
                      ior={1.4}
                      roughness={0.05}
                      clearcoat={1}
                      envMapIntensity={1.4}
                      transparent
                      opacity={0.2}
                    />
                  </mesh>

                  {/* 左：石墨负极厚层堆叠（3 对）；右：锂金属薄层堆叠（3 对 + 1 对追加入位） */}
                  {!isSolid
                    ? [0, 1, 2].map((li) => {
                        const y = 0.34 + li * 0.26;
                        return (
                          <group key={li}>
                            <mesh geometry={BAT_LAYER_ANODE_GEOM} position={[0, y, 0]} castShadow>
                              <meshPhysicalMaterial
                                color="#3A4352"
                                metalness={0.72}
                                roughness={0.34}
                                normalMap={pbr.aluN}
                                normalScale={new THREE.Vector2(0.2, 0.2)}
                                clearcoat={0.35}
                                envMapIntensity={1.55}
                                emissive={accent2}
                                emissiveIntensity={0.05 + gaugeFill * 0.08}
                              />
                            </mesh>
                            <mesh geometry={BAT_LAYER_CATHODE_GEOM} position={[0, y + 0.13, 0]} castShadow>
                              <meshPhysicalMaterial
                                color="#B9C8DD"
                                metalness={0.92}
                                roughness={0.26}
                                normalMap={pbr.aluN}
                                normalScale={new THREE.Vector2(0.24, 0.24)}
                                clearcoat={0.46}
                                envMapIntensity={1.7}
                              />
                            </mesh>
                          </group>
                        );
                      })
                    : [0, 1, 2, 3].map((li) => {
                        const y = 0.3 + li * 0.2;
                        const extraIn = li === 3 ? extraLayers : 1;
                        return (
                          <group key={li}>
                            <mesh geometry={BAT_LI_GEOM} position={[0, y, 0]} scale={[extraIn, 1, extraIn]} castShadow>
                              <meshPhysicalMaterial
                                color="#DCE6F2"
                                metalness={0.96}
                                roughness={0.18}
                                clearcoat={0.55}
                                envMapIntensity={1.85}
                                emissive={accent}
                                emissiveIntensity={0.08 + gaugeFill * 0.16 + (li === 3 ? extraLayers * 0.3 : 0)}
                              />
                            </mesh>
                            <mesh geometry={BAT_LAYER_CATHODE_GEOM} position={[0, y + 0.085, 0]} scale={[extraIn, 1, extraIn]} castShadow>
                              <meshPhysicalMaterial
                                color="#B9C8DD"
                                metalness={0.92}
                                roughness={0.26}
                                normalMap={pbr.aluN}
                                normalScale={new THREE.Vector2(0.24, 0.24)}
                                clearcoat={0.46}
                                envMapIntensity={1.7}
                                emissive={accent}
                                emissiveIntensity={gaugeFill * 0.12 + (li === 3 ? extraLayers * 0.22 : 0)}
                              />
                            </mesh>
                          </group>
                        );
                      })}

                  {/* 顶部状态灯 */}
                  <mesh position={[0, 1.31 + clampOff, 0.28]}>
                    <sphereGeometry args={[0.026, 12, 8]} />
                    <meshStandardMaterial color={col} emissive={col} emissiveIntensity={0.5 + fill * 1.3} metalness={0.3} roughness={0.3} />
                  </mesh>
                </group>

                {/* 侧边电量柱 */}
                <group position={[side === 0 ? -1.15 : 1.15, 0, 0.14]}>
                  <mesh position={[0, 0.16, 0]} castShadow receiveShadow>
                    <cylinderGeometry args={[0.17, 0.21, 0.24, 22]} />
                    <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.24, 0.24)} clearcoat={0.35} envMapIntensity={1.75} />
                  </mesh>
                  <mesh position={[0, 0.76, 0]} castShadow>
                    <boxGeometry args={[0.18, 1.1, 0.14]} />
                    <meshPhysicalMaterial
                      color="#101B2B"
                      metalness={0.9}
                      roughness={0.28}
                      normalMap={pbr.brushedN}
                      normalScale={new THREE.Vector2(0.24, 0.24)}
                      clearcoat={0.42}
                      envMapIntensity={1.7}
                    />
                  </mesh>
                  <mesh position={[0, 0.76, 0.076]}>
                    <boxGeometry args={[0.09, 0.98, 0.015]} />
                    <meshBasicMaterial color="#1E2C40" />
                  </mesh>
                  <mesh position={[0, 0.27 + fill * 0.48, 0.086]} scale={[1, Math.max(0.02, fill * 0.96), 1]}>
                    <boxGeometry args={[0.075, 1, 0.02]} />
                    <meshStandardMaterial color={isSolid ? accentHot : accent2} emissive={isSolid ? accent : accent2} emissiveIntensity={0.9 + gaugeFill * 0.8} metalness={0.4} roughness={0.3} />
                  </mesh>
                  {[0.34, 0.56, 0.78, 1.0, 1.22].map((ty) => (
                    <mesh key={ty} position={[0.065, ty, 0.082]}>
                      <boxGeometry args={[0.04, 0.013, 0.012]} />
                      <meshBasicMaterial color={accentHot} transparent opacity={0.6} />
                    </mesh>
                  ))}
                  {[-0.095, 0.095].map((gx) => (
                    <mesh key={gx} position={[gx, 0.76, 0.08]}>
                      <boxGeometry args={[0.014, 1.0, 0.012]} />
                      <meshBasicMaterial color={col} transparent opacity={0.3 + gaugeFill * 0.4} blending={THREE.AdditiveBlending} depthWrite={false} />
                    </mesh>
                  ))}
                  <mesh position={[0, 1.36, 0.02]}>
                    <sphereGeometry args={[0.046, 14, 10]} />
                    <meshStandardMaterial color={col} emissive={col} emissiveIntensity={0.6 + gaugeFill * 1.1} metalness={0.3} roughness={0.3} />
                  </mesh>
                </group>
              </group>
            );
          })}

          {/* 量规夹紧的一次性光环 */}
          {ringClamp !== null
            ? [-0.5, 0.5].map((rx) => (
                <PulseRing key={rx} position={[rx, 0.24, 0.02]} radius={0.66} color={ringClamp < 0.5 ? accent2 : accent} t={ringClamp} />
              ))
            : null}
          {ringGauge !== null ? <PulseRing position={[0, 0.12, 0]} radius={1.78} t={ringGauge} color={accent} /> : null}
          {extraLayers > 0.01 ? (
            <Beam from={[0.5, 1.62, 0.02]} to={[0.5, 1.06, 0.02]} rTop={0.12} rBottom={0.04} color={accentHot} opacity={0.22 * Math.sin(clamp01(extraLayers) * Math.PI)} segments={14} />
          ) : null}
        </group>
      ) : null}

      {/* ============================ v3 微距：液态/固态双通道，快充与低温对比 ============================ */}
      {v === 3 ? (
        <group>
          <TechPlatform radius={1.55} accent={accent} glow={0.28 + cold * 0.3 + (1 - cold) * 0.12} />

          {/* 底座横梁 */}
          <mesh position={[0, 0.2, 0.06]} castShadow receiveShadow>
            <boxGeometry args={[1.3, 0.1, 0.56]} />
            <meshPhysicalMaterial
              color="#101B2B"
              metalness={0.92}
              roughness={0.28}
              normalMap={pbr.brushedN}
              normalScale={new THREE.Vector2(0.28, 0.28)}
              clearcoat={0.4}
              envMapIntensity={1.72}
            />
          </mesh>
          <mesh position={[0, 0.255, 0.34]}>
            <boxGeometry args={[1.1, 0.014, 0.014]} />
            <meshBasicMaterial color={accent} transparent opacity={0.35} blending={THREE.AdditiveBlending} depthWrite={false} />
          </mesh>

          {/* 左通道：液态电解液 —— 气泡随快充上行，低温下变黏结霜 */}
          <group position={[-0.35, 0, 0.08]}>
            <mesh geometry={BAT_MANIFOLD_GEOM} position={[0, 0.5, 0]} castShadow>
              <meshPhysicalMaterial
                color={STEEL}
                metalness={0.94}
                roughness={0.28}
                normalMap={pbr.brushedN}
                normalScale={new THREE.Vector2(0.28, 0.28)}
                clearcoat={0.35}
                envMapIntensity={1.75}
              />
            </mesh>
            <mesh geometry={BAT_MANIFOLD_GEOM} position={[0, 1.34, 0]} castShadow>
              <meshPhysicalMaterial
                color={STEEL}
                metalness={0.94}
                roughness={0.28}
                normalMap={pbr.brushedN}
                normalScale={new THREE.Vector2(0.28, 0.28)}
                clearcoat={0.35}
                envMapIntensity={1.75}
              />
            </mesh>
            <mesh position={[0, 1.43, 0]} castShadow>
              <cylinderGeometry args={[0.07, 0.08, 0.07, 20]} />
              <meshPhysicalMaterial color={GOLD} metalness={0.95} roughness={0.24} clearcoat={0.4} envMapIntensity={1.85} />
            </mesh>
            {/* 玻璃管 */}
            <mesh position={[0, 0.92, 0]}>
              <cylinderGeometry args={[0.15, 0.15, 0.72, 28, 1, true]} />
              <meshPhysicalMaterial
                color="#BFE6FF"
                transmission={0.75}
                thickness={0.22}
                ior={1.35}
                roughness={0.05}
                clearcoat={1}
                envMapIntensity={1.45}
                emissive={accent2}
                emissiveIntensity={0.08 + cold * 0.25}
                transparent
                opacity={0.38}
                side={THREE.DoubleSide}
              />
            </mesh>
            {/* 液态柱 */}
            <mesh position={[0, 0.92, 0]}>
              <cylinderGeometry args={[0.105, 0.105, 0.7, 20]} />
              <meshPhysicalMaterial
                color="#3FA6DC"
                transmission={0.5}
                thickness={0.3}
                ior={1.33}
                roughness={0.12}
                clearcoat={0.8}
                envMapIntensity={1.4}
                emissive={accent2}
                emissiveIntensity={0.14 * (1 - cold * 0.5)}
                transparent
                opacity={0.55 + cold * 0.22}
              />
            </mesh>
            {/* 气泡：flowL 由 p 驱动，降温段速度骤降 */}
            {Array.from({ length: 5 }, (_, i) => {
              const t = frac(flowL * 1.45 + i * 0.21);
              return (
                <mesh key={i} geometry={BAT_BUBBLE_GEOM} position={[Math.sin(i * 2.1 + t * 6) * 0.042, 0.6 + t * 0.64, 0.07]} scale={0.7 + (i % 3) * 0.18}>
                  <meshStandardMaterial
                    color="#D6F2FF"
                    emissive={accent2}
                    emissiveIntensity={0.95 - cold * 0.45}
                    metalness={0.2}
                    roughness={0.2}
                    transparent
                    opacity={0.8}
                  />
                </mesh>
              );
            })}
            {/* 结霜晶粒：随 cold 逐个长出 */}
            <InstField
              geometry={BAT_SNOW_GEOM}
              items={Array.from({ length: 12 }, (_, i) => {
                const a = i * 1.7 + 0.4;
                const yy = 0.58 + (i / 11) * 0.68;
                return {
                  pos: [Math.cos(a) * 0.165, yy, Math.sin(a) * 0.165] as [number, number, number],
                  rot: [a, a * 0.6, i] as [number, number, number],
                  scale: clamp01((cold - i * 0.055) * 4.2) * 1.15,
                };
              })}
              color="#DCF6FF"
              emissive="#BFEFFF"
              emissiveIntensity={0.65}
              metalness={0.1}
              roughness={0.3}
            />
            {/* 顶部电量灯：快充时点亮，低温时液态通道衰减 */}
            {[0, 1, 2, 3].map((i) => {
              const on = seg(p, 0.08 + i * 0.035, 0.2 + i * 0.035);
              return (
                <mesh key={i} position={[-0.09 + i * 0.06, 1.34, 0.185]}>
                  <sphereGeometry args={[0.016, 10, 8]} />
                  <meshStandardMaterial
                    color={accent2}
                    emissive={accent2}
                    emissiveIntensity={on * (0.9 - cold * 0.55)}
                    metalness={0.3}
                    roughness={0.3}
                  />
                </mesh>
              );
            })}
          </group>

          {/* 右通道：固态陶瓷 —— 离子全程高速穿梭，低温不受影响 */}
          <group position={[0.35, 0, 0.08]}>
            <mesh geometry={BAT_MANIFOLD_GEOM} position={[0, 0.5, 0]} castShadow>
              <meshPhysicalMaterial
                color={STEEL}
                metalness={0.94}
                roughness={0.28}
                normalMap={pbr.brushedN}
                normalScale={new THREE.Vector2(0.28, 0.28)}
                clearcoat={0.35}
                envMapIntensity={1.75}
              />
            </mesh>
            <mesh geometry={BAT_MANIFOLD_GEOM} position={[0, 1.34, 0]} castShadow>
              <meshPhysicalMaterial
                color={STEEL}
                metalness={0.94}
                roughness={0.28}
                normalMap={pbr.brushedN}
                normalScale={new THREE.Vector2(0.28, 0.28)}
                clearcoat={0.35}
                envMapIntensity={1.75}
              />
            </mesh>
            <mesh position={[0, 1.43, 0]} castShadow>
              <cylinderGeometry args={[0.07, 0.08, 0.07, 20]} />
              <meshPhysicalMaterial color={GOLD} metalness={0.95} roughness={0.24} clearcoat={0.4} envMapIntensity={1.85} />
            </mesh>
            {/* 陶瓷固态柱 */}
            <mesh geometry={BAT_SOLID_COL_GEOM} position={[0, 0.92, 0]} castShadow>
              <meshPhysicalMaterial
                color="#C4EADF"
                transmission={0.3}
                thickness={0.26}
                ior={1.42}
                roughness={0.16}
                metalness={0}
                clearcoat={0.8}
                clearcoatRoughness={0.08}
                envMapIntensity={1.28}
                emissive={accent}
                emissiveIntensity={0.04 + cold * 0.05}
                transparent
                opacity={0.9}
              />
            </mesh>
            {/* 中央离子通道（正面剖槽） */}
            <mesh position={[0, 0.92, 0.152]}>
              <boxGeometry args={[0.085, 0.66, 0.02]} />
              <meshBasicMaterial color="#071018" />
            </mesh>
            {[-0.105, 0.105].map((lx) => (
              <mesh key={lx} position={[lx, 0.92, 0.153]}>
                <boxGeometry args={[0.012, 0.66, 0.012]} />
                <meshBasicMaterial color={accent} transparent opacity={0.7} blending={THREE.AdditiveBlending} depthWrite={false} />
              </mesh>
            ))}
            {/* 锂离子：flowS 全程保持高速，低温段不衰减 */}
            {Array.from({ length: 7 }, (_, i) => {
              const t = frac(flowS * 1.65 + i * 0.143);
              return (
                <mesh key={i} geometry={BAT_ION_GEOM} position={[Math.sin(t * 9 + i) * 0.018, 0.6 + t * 0.64, 0.175]} scale={0.72 + (i % 2) * 0.12}>
                  <meshStandardMaterial color={accentHot} emissive={accent} emissiveIntensity={1.0} metalness={0.3} roughness={0.25} />
                </mesh>
              );
            })}
            {/* 陶瓷侧面晶格 */}
            <InstField
              geometry={new THREE.BoxGeometry(0.036, 0.036, 0.012)}
              items={Array.from({ length: 8 }, (_, i) => ({
                pos: [i < 4 ? -0.125 : 0.125, 0.65 + (i % 4) * 0.18, 0.155] as [number, number, number],
              }))}
              color={accentHot}
              basic
              opacity={0.42 + cold * 0.16}
            />
            {[0, 1, 2, 3].map((i) => {
              const on = seg(p, 0.08 + i * 0.035, 0.2 + i * 0.035);
              return (
                <mesh key={i} position={[-0.09 + i * 0.06, 1.34, 0.185]}>
                  <sphereGeometry args={[0.016, 10, 8]} />
                  <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={on * 1.5} metalness={0.3} roughness={0.3} />
                </mesh>
              );
            })}
          </group>

          {/* 中央温度表：快充阶段偏暖，降温后指针落向低温刻度 */}
          <group position={[0, 0.94, 0.24]}>
            <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
              <cylinderGeometry args={[0.15, 0.17, 0.07, 32]} />
              <meshPhysicalMaterial
                color="#101B2B"
                metalness={0.92}
                roughness={0.26}
                normalMap={pbr.aluN}
                normalScale={new THREE.Vector2(0.22, 0.22)}
                clearcoat={0.45}
                envMapIntensity={1.7}
              />
            </mesh>
            <mesh position={[0, 0, 0.038]}>
              <circleGeometry args={[0.125, 32]} />
              <meshPhysicalMaterial color="#071120" metalness={0.7} roughness={0.34} envMapIntensity={1.4} />
            </mesh>
            <InstField
              geometry={new THREE.BoxGeometry(0.016, 0.04, 0.01)}
              items={Array.from({ length: 5 }, (_, i) => {
                const a = -1.2 + i * 0.6;
                return {
                  pos: [Math.cos(a - Math.PI / 2) * 0.1, Math.sin(a - Math.PI / 2) * 0.1, 0.045] as [number, number, number],
                  rot: [0, 0, a] as [number, number, number],
                };
              })}
              color={accentHot}
              basic
              opacity={0.7}
            />
            <group rotation={[0, 0, lerp(0.75, -1.05, cold)]}>
              <mesh position={[0, 0.052, 0.052]}>
                <boxGeometry args={[0.016, 0.105, 0.01]} />
                <meshStandardMaterial color={cold > 0.5 ? accentHot : accent2} emissive={cold > 0.5 ? accent2 : accent2} emissiveIntensity={1.5} metalness={0.4} roughness={0.3} />
              </mesh>
            </group>
            <mesh position={[0, 0, 0.058]}>
              <sphereGeometry args={[0.018, 12, 8]} />
              <meshPhysicalMaterial color={GOLD} metalness={0.95} roughness={0.22} envMapIntensity={1.9} />
            </mesh>
            <mesh position={[0, 0.2, 0.01]}>
              <sphereGeometry args={[0.026, 12, 8]} />
              <meshStandardMaterial color={cold > 0.4 ? accent2 : accent} emissive={cold > 0.4 ? accent2 : accent} emissiveIntensity={1.2} metalness={0.3} roughness={0.3} />
            </mesh>
          </group>

          {(() => {
            const rFast = eventT(p, 0.32, 0.2);
            return rFast !== null ? <PulseRing position={[0.35, 0.92, 0.08]} radius={0.44} t={rFast} color={accent} /> : null;
          })()}
          {ringCold !== null ? <PulseRing position={[-0.35, 0.92, 0.08]} radius={0.46} t={ringCold} color={accent2} /> : null}
        </group>
      ) : null}

      {/* ============================ v4 俯视产线：界面压合 → 良率检测 → 闸门放行 ============================ */}
      {v === 4 ? (
        <group>
          <TechPlatform radius={1.98} accent={accent} glow={0.2 + dockLit * 0.55} />

          <group rotation={[0, -0.14, 0]}>
            {/* 工作台与台脚 */}
            <mesh geometry={BAT_BENCH_GEOM} position={[0, 0.14, 0]} castShadow receiveShadow>
              <meshPhysicalMaterial
                color="#1A2A3E"
                metalness={0.72}
                roughness={0.36}
                normalMap={pbr.brushedN}
                normalScale={new THREE.Vector2(0.34, 0.34)}
                clearcoat={0.4}
                envMapIntensity={1.45}
              />
            </mesh>
            {[0.6, -0.6].map((bz) => (
              <mesh key={bz} position={[0, 0.205, bz]}>
                <boxGeometry args={[2.36, 0.016, 0.03]} />
                <meshBasicMaterial color={accent} transparent opacity={0.42} blending={THREE.AdditiveBlending} depthWrite={false} />
              </mesh>
            ))}
            {[
              [-1.1, -0.46],
              [-1.1, 0.46],
              [0, -0.46],
              [0, 0.46],
              [1.1, -0.46],
              [1.1, 0.46],
            ].map(([lx, lz], i) => (
              <mesh key={i} position={[lx, -0.12, lz]} castShadow>
                <boxGeometry args={[0.09, 0.46, 0.09]} />
                <meshPhysicalMaterial color="#3A4C64" metalness={0.92} roughness={0.3} clearcoat={0.35} envMapIntensity={1.65} />
              </mesh>
            ))}

            {/* 传送带：导轨 + 带面 + 移动条纹（由 p 推进） */}
            <mesh position={[0, 0.235, 0]} castShadow receiveShadow>
              <boxGeometry args={[2.1, 0.07, 0.5]} />
              <meshPhysicalMaterial
                color="#16243A"
                metalness={0.74}
                roughness={0.36}
                normalMap={pbr.aluN}
                normalScale={new THREE.Vector2(0.24, 0.24)}
                clearcoat={0.42}
                envMapIntensity={1.45}
              />
            </mesh>
            <mesh geometry={BAT_BELT_GEOM} position={[0, 0.28, 0]} receiveShadow>
              <meshPhysicalMaterial color="#22324A" metalness={0.5} roughness={0.46} envMapIntensity={1.3} />
            </mesh>
            {[-0.225, 0.225].map((rz) => (
              <mesh key={rz} position={[0, 0.292, rz]} castShadow>
                <boxGeometry args={[2.08, 0.036, 0.055]} />
                <meshPhysicalMaterial color="#44566F" metalness={0.92} roughness={0.28} clearcoat={0.4} envMapIntensity={1.7} />
              </mesh>
            ))}
            {[-0.262, 0.262].map((ez) => (
              <mesh key={ez} position={[0, 0.3, ez]}>
                <boxGeometry args={[2.0, 0.014, 0.016]} />
                <meshBasicMaterial color={accent} transparent opacity={0.38} blending={THREE.AdditiveBlending} depthWrite={false} />
              </mesh>
            ))}
            <InstField
              geometry={BAT_ROLLER_GEOM}
              items={Array.from({ length: 8 }, (_, i) => ({
                pos: [-0.875 + i * 0.25, 0.29, 0] as [number, number, number],
                rot: [Math.PI / 2, 0, 0] as [number, number, number],
              }))}
              color="#A8B8CC"
              metalness={0.95}
              roughness={0.24}
            />
            <InstField
              geometry={new THREE.BoxGeometry(0.035, 0.012, 0.3)}
              items={Array.from({ length: 8 }, (_, i) => ({
                pos: [-1.0 + frac(p * 1.1 + i / 8) * 2.0, 0.3, 0] as [number, number, number],
              }))}
              color={accentHot}
              basic
              opacity={0.34}
            />

            {/* 工位 1：界面压合机 */}
            <group position={[-0.62, 0, 0]}>
              {[-0.34, 0.34].map((pz) => (
                <mesh key={pz} position={[0, 0.47, pz]} castShadow>
                  <boxGeometry args={[0.085, 0.6, 0.085]} />
                  <meshPhysicalMaterial color="#4A5E7A" metalness={0.92} roughness={0.28} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.22, 0.22)} clearcoat={0.4} envMapIntensity={1.7} />
                </mesh>
              ))}
              <mesh position={[0, 0.8, 0]} castShadow>
                <boxGeometry args={[0.58, 0.1, 0.86]} />
                <meshPhysicalMaterial color="#4A5E7A" metalness={0.92} roughness={0.28} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.26, 0.26)} clearcoat={0.42} envMapIntensity={1.72} />
              </mesh>
              {[-0.18, -0.06, 0.06, 0.18].map((sx) => (
                <mesh key={sx} position={[sx, 0.8, 0.436]} rotation={[0, 0, 0.5]}>
                  <boxGeometry args={[0.045, 0.045, 0.012]} />
                  <meshBasicMaterial color={accent2} transparent opacity={0.75} />
                </mesh>
              ))}
              {[-0.2, 0.2].map((gz) => (
                <mesh key={gz} position={[0, 0.68, gz]}>
                  <cylinderGeometry args={[0.018, 0.018, 0.36, 8]} />
                  <meshPhysicalMaterial color={GOLD} metalness={0.95} roughness={0.24} envMapIntensity={1.85} />
                </mesh>
              ))}
              {/* 压头：由 pressK 驱动下压再抬起 */}
              <mesh position={[0, lerp(0.68, 0.585, pressK) + 0.12, 0]} castShadow>
                <cylinderGeometry args={[0.065, 0.08, 0.2, 20]} />
                <meshPhysicalMaterial color="#2E4058" metalness={0.9} roughness={0.28} clearcoat={0.46} envMapIntensity={1.68} />
              </mesh>
              <mesh geometry={BAT_PLATEN_GEOM} position={[0, lerp(0.68, 0.585, pressK), 0]} castShadow>
                <meshPhysicalMaterial
                  color="#2E4058"
                  metalness={0.9}
                  roughness={0.26}
                  normalMap={pbr.aluN}
                  normalScale={new THREE.Vector2(0.22, 0.22)}
                  clearcoat={0.5}
                  envMapIntensity={1.68}
                  emissive={accent}
                  emissiveIntensity={pressK * 0.3}
                />
              </mesh>
              <mesh position={[0, lerp(0.68, 0.585, pressK) - 0.045, 0]}>
                <boxGeometry args={[0.3, 0.018, 0.46]} />
                <meshBasicMaterial color={accentHot} transparent opacity={pressK * 0.85} blending={THREE.AdditiveBlending} depthWrite={false} />
              </mesh>
            </group>

            {/* 工位 2：良率检测门 */}
            <group position={[0, 0, 0]}>
              {[-0.36, 0.36].map((pz) => (
                <mesh key={pz} position={[0, 0.46, pz]} castShadow>
                  <boxGeometry args={[0.09, 0.56, 0.09]} />
                  <meshPhysicalMaterial color="#4A5E7A" metalness={0.92} roughness={0.28} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.22, 0.22)} clearcoat={0.4} envMapIntensity={1.7} />
                </mesh>
              ))}
              <mesh position={[0, 0.78, 0]} castShadow>
                <boxGeometry args={[0.2, 0.1, 0.88]} />
                <meshPhysicalMaterial color="#4A5E7A" metalness={0.92} roughness={0.28} clearcoat={0.42} envMapIntensity={1.72} />
              </mesh>
              <mesh position={[0, 0.72, 0]}>
                <boxGeometry args={[0.05, 0.028, 0.68]} />
                <meshBasicMaterial color={scanEnv > 0.2 ? accent : accent2} transparent opacity={0.3 + scanEnv * 0.65} blending={THREE.AdditiveBlending} depthWrite={false} />
              </mesh>
              {/* 扫描光幕沿 z 扫过 */}
              {scanEnv > 0.01 ? (
                <mesh position={[0, 0.53, scanLineZ]}>
                  <boxGeometry args={[0.05, 0.44, 0.03]} />
                  <meshBasicMaterial color={accentHot} transparent opacity={scanEnv * 0.85} blending={THREE.AdditiveBlending} depthWrite={false} />
                </mesh>
              ) : null}
              <mesh position={[0, 0.84, -0.26]}>
                <sphereGeometry args={[0.034, 12, 8]} />
                <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.4 + seg(p, 0.44, 0.52) * 1.5} metalness={0.3} roughness={0.3} />
              </mesh>
              <mesh position={[0, 0.84, 0.26]}>
                <sphereGeometry args={[0.034, 12, 8]} />
                <meshStandardMaterial color="#FFB45A" emissive="#FF9A3C" emissiveIntensity={0.3 + seg(p, 0.46, 0.54) * 1.5} metalness={0.3} roughness={0.3} />
              </mesh>
            </group>

            {/* 工位 3：量产闸门 + 放行臂 */}
            <group position={[0.58, 0, 0]}>
              {[-0.34, 0.34].map((pz) => (
                <mesh key={pz} position={[0, 0.46, pz]} castShadow>
                  <boxGeometry args={[0.08, 0.6, 0.08]} />
                  <meshPhysicalMaterial color="#4A5E7A" metalness={0.92} roughness={0.28} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.22, 0.22)} clearcoat={0.4} envMapIntensity={1.7} />
                </mesh>
              ))}
              <mesh position={[0, 0.79, 0]} castShadow>
                <boxGeometry args={[0.34, 0.09, 0.84]} />
                <meshPhysicalMaterial color="#4A5E7A" metalness={0.92} roughness={0.28} clearcoat={0.42} envMapIntensity={1.72} />
              </mesh>
              <mesh position={[0, 0.79, 0.436]}>
                <boxGeometry args={[0.2, 0.026, 0.012]} />
                <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.5 + gateOpen * 1.4} metalness={0.4} roughness={0.3} />
              </mesh>
              <group position={[0, 0.56, -0.34]} rotation={[-gateOpen * 1.35, 0, 0]}>
                <mesh geometry={BAT_ARM_GEOM} position={[0, 0, 0.33]} castShadow>
                  <meshPhysicalMaterial
                    color="#26374E"
                    metalness={0.9}
                    roughness={0.26}
                    clearcoat={0.46}
                    envMapIntensity={1.68}
                    emissive={accent}
                    emissiveIntensity={0.08 + gateOpen * 0.22}
                  />
                </mesh>
                <mesh position={[0, 0.032, 0.38]}>
                  <boxGeometry args={[0.05, 0.012, 0.34]} />
                  <meshBasicMaterial color={accentHot} transparent opacity={0.55 + gateOpen * 0.4} blending={THREE.AdditiveBlending} depthWrite={false} />
                </mesh>
              </group>
            </group>

            {/* 终点：半固态上车坞 */}
            <group position={[0.93, 0, 0]}>
              <mesh geometry={BAT_TRAY_GEOM} position={[0, 0.3, 0]} scale={[0.95, 0.9, 1.55]} castShadow receiveShadow>
                <meshPhysicalMaterial
                  color="#101B2C"
                  metalness={0.92}
                  roughness={0.28}
                  normalMap={pbr.brushedN}
                  normalScale={new THREE.Vector2(0.26, 0.26)}
                  clearcoat={0.42}
                  envMapIntensity={1.72}
                />
              </mesh>
              {[-0.12, 0.12].map((sx) => (
                <mesh key={sx} position={[sx, 0.328, 0]}>
                  <boxGeometry args={[0.045, 0.012, 0.46]} />
                  <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.4 + dockLit * 1.6} metalness={0.4} roughness={0.3} />
                </mesh>
              ))}
              <mesh position={[0, 0.42, 0.3]}>
                <cylinderGeometry args={[0.044, 0.05, 0.2, 16]} />
                <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} clearcoat={0.4} envMapIntensity={1.75} />
              </mesh>
              <mesh position={[0, 0.55, 0.3]}>
                <sphereGeometry args={[0.036, 12, 8]} />
                <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.4 + dockLit * 1.7} metalness={0.3} roughness={0.3} />
              </mesh>
            </group>

            {/* 不良品分流托盘 */}
            <group position={[0.1, 0.2, 0.56]} rotation={[0, 0.25, 0]}>
              <mesh geometry={BAT_TRAY_GEOM} position={[0, 0, 0]} castShadow receiveShadow>
                <meshPhysicalMaterial color="#1E2E44" metalness={0.9} roughness={0.3} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.26, 0.26)} clearcoat={0.42} envMapIntensity={1.65} />
              </mesh>
              <mesh position={[0, 0.042, 0.165]}>
                <boxGeometry args={[0.28, 0.022, 0.014]} />
                <meshStandardMaterial color="#FFB45A" emissive="#FF9A3C" emissiveIntensity={0.3 + diverge * 1.5} metalness={0.4} roughness={0.3} />
              </mesh>
            </group>

            {/* 良率状态塔：三格灯随三颗电芯检测依次亮起 */}
            <group position={[-1.02, 0, -0.44]}>
              <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
                <boxGeometry args={[0.3, 0.46, 0.24]} />
                <meshPhysicalMaterial
                  color="#22334A"
                  metalness={0.88}
                  roughness={0.3}
                  normalMap={pbr.brushedN}
                  normalScale={new THREE.Vector2(0.24, 0.24)}
                  clearcoat={0.42}
                  envMapIntensity={1.62}
                />
              </mesh>
              {[
                { y: 0.72, c: accent, on: seg(p, 0.43, 0.5) },
                { y: 0.63, c: "#FFB45A", on: seg(p, 0.48, 0.56) },
                { y: 0.54, c: accentHot, on: seg(p, 0.72, 0.8) },
              ].map((lamp, li) => (
                <mesh key={li} position={[0, lamp.y, 0.12]}>
                  <sphereGeometry args={[0.032, 14, 10]} />
                  <meshStandardMaterial color={lamp.c} emissive={lamp.c} emissiveIntensity={0.3 + lamp.on * 1.6} metalness={0.3} roughness={0.3} />
                </mesh>
              ))}
            </group>

            {/* 三颗电芯沿产线推进：半固态先到上车坞，不良品被分流，全固态还在冲刺 */}
            {[
              { key: "A", x: lerp(-1.04, 0.9, seg(p, 0.06, 0.78)), z: 0, col: accent, on: seg(p, 0.06, 0.2) },
              { key: "B", x: lerp(-1.04, 0.08, seg(p, 0.18, 0.56)) + diverge * 0.12, z: diverge * 0.56, col: seg(p, 0.46, 0.54) > 0.5 ? "#FFB45A" : accent2, on: seg(p, 0.18, 0.32) },
              { key: "C", x: lerp(-1.04, 0.42, seg(p, 0.34, 0.94)), z: -0.01, col: accentHot, on: seg(p, 0.34, 0.48) },
            ].map((cell) => (
              <group key={cell.key} position={[cell.x, 0.41, cell.z]} rotation={[0, cell.key === "B" ? diverge * 0.9 : 0, 0]} scale={1.12}>
                <mesh geometry={BAT_CELL_SMALL_GEOM} castShadow>
                  <meshPhysicalMaterial
                    color="#16263A"
                    metalness={0.84}
                    roughness={0.26}
                    clearcoat={0.55}
                    envMapIntensity={1.62}
                    emissive={cell.col}
                    emissiveIntensity={0.1 + cell.on * 0.35}
                  />
                </mesh>
                <mesh position={[0, 0.135, 0]}>
                  <boxGeometry args={[0.1, 0.035, 0.08]} />
                  <meshPhysicalMaterial color={GOLD} metalness={0.95} roughness={0.24} clearcoat={0.4} envMapIntensity={1.85} />
                </mesh>
                <mesh position={[0, -0.05, 0.106]}>
                  <boxGeometry args={[0.15, 0.022, 0.012]} />
                  <meshBasicMaterial color={cell.col} transparent opacity={0.5 + cell.on * 0.45} blending={THREE.AdditiveBlending} depthWrite={false} />
                </mesh>
              </group>
            ))}
          </group>

          {ringPress !== null ? <PulseRing position={[-0.62, 0.3, 0]} radius={0.52} t={ringPress} color={accentHot} /> : null}
          {ringGate !== null ? <PulseRing position={[0.58, 0.3, 0]} radius={0.56} t={ringGate} color={accent} /> : null}
          {(() => {
            const rDock = eventT(p, 0.82, 0.16);
            return rDock !== null ? <PulseRing position={[0.93, 0.3, 0]} radius={0.42} t={rDock} color={accentHot} /> : null;
          })()}
        </group>
      ) : null}

      {/* ============================ v5 英雄镜头：电池包点亮，驱动车/储能/低空飞行器 ============================ */}
      {v === 5 ? (
        <group>
          <TechPlatform radius={2.02} accent={accent} glow={0.25 + coreOn * 0.45} />

          {/* 中央固态电池包 */}
          <group position={[0, 0, 0.05]}>
            <mesh position={[0, 0.17, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[0.8, 0.92, 0.26, 44]} />
              <meshPhysicalMaterial
                color={STEEL}
                metalness={0.94}
                roughness={0.28}
                normalMap={pbr.brushedN}
                normalScale={new THREE.Vector2(0.3, 0.3)}
                clearcoat={0.35}
                envMapIntensity={1.78}
              />
            </mesh>
            <mesh position={[0, 0.305, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.76, 0.016, 8, 52]} />
              <meshBasicMaterial color={accent} transparent opacity={0.24 + coreOn * 0.55} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
            <mesh geometry={BAT_PACK_BODY_GEOM} position={[0, 0.62, 0]} castShadow>
              <meshPhysicalMaterial
                color="#16263A"
                metalness={0.9}
                roughness={0.3}
                normalMap={pbr.aluN}
                normalScale={new THREE.Vector2(0.22, 0.22)}
                clearcoat={0.5}
                envMapIntensity={1.55}
                emissive={accent}
                emissiveIntensity={0.02 + coreOn * 0.06}
              />
            </mesh>
            <mesh geometry={BAT_PACK_TOP_GEOM} position={[0, 0.9, 0]} castShadow>
              <meshPhysicalMaterial
                color={STEEL}
                metalness={0.94}
                roughness={0.26}
                normalMap={pbr.brushedN}
                normalScale={new THREE.Vector2(0.28, 0.28)}
                clearcoat={0.42}
                envMapIntensity={1.8}
              />
            </mesh>
            {/* 八个电池模组 */}
            {Array.from({ length: 8 }, (_, i) => {
              const mx = -0.48 + (i % 4) * 0.32;
              const mz = i < 4 ? -0.22 : 0.22;
              return (
                <mesh key={i} geometry={BAT_MODULE_GEOM} position={[mx, 1.0, mz]} castShadow>
                  <meshPhysicalMaterial
                    color="#16263C"
                    metalness={0.82}
                    roughness={0.24}
                    clearcoat={0.6}
                    envMapIntensity={1.62}
                    emissive={accent}
                    emissiveIntensity={0.05 + coreOn * (0.22 + 0.08 * Math.sin(i * 1.9))}
                  />
                </mesh>
              );
            })}
            {/* 汇流排 */}
            {[-0.07, 0.07].map((bz) => (
              <mesh key={bz} position={[0, 1.085, bz]}>
                <boxGeometry args={[1.12, 0.026, 0.05]} />
                <meshPhysicalMaterial color={GOLD} metalness={0.95} roughness={0.24} clearcoat={0.4} envMapIntensity={1.85} emissive={accent} emissiveIntensity={0.1 + coreOn * 0.55} />
              </mesh>
            ))}
            {[-0.57, 0.57].map((tx, ti) => (
              <mesh key={ti} position={[tx, 1.0, 0.36]} castShadow>
                <cylinderGeometry args={[0.07, 0.08, 0.14, 20]} />
                <meshPhysicalMaterial color={ti === 0 ? "#DCE4F0" : "#D8A56A"} metalness={0.96} roughness={0.22} clearcoat={0.5} envMapIntensity={1.85} />
              </mesh>
            ))}
            {/* 正面检修面板与状态灯带 */}
            <mesh position={[0, 0.62, 0.465]} castShadow>
              <boxGeometry args={[1.18, 0.32, 0.022]} />
              <meshPhysicalMaterial color="#1B2C42" metalness={0.88} roughness={0.32} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.24, 0.24)} clearcoat={0.42} envMapIntensity={1.55} />
            </mesh>
            {[0.54, 0.62, 0.7].map((ly, li) => (
              <mesh key={ly} position={[0, ly, 0.478]}>
                <boxGeometry args={[li === 1 ? 0.72 : 0.92, li === 1 ? 0.05 : 0.022, 0.014]} />
                <meshBasicMaterial color={li === 1 ? accentHot : accent} transparent opacity={(li === 1 ? 0.18 + coreOn * 0.72 : 0.12 + coreOn * 0.45)} blending={THREE.AdditiveBlending} depthWrite={false} />
              </mesh>
            ))}
            <InstField
              geometry={BOLT_GEOM}
              items={[
                [-0.52, 0.51, 0.478],
                [-0.52, 0.73, 0.478],
                [0.52, 0.51, 0.478],
                [0.52, 0.73, 0.478],
              ].map((pos) => ({ pos: pos as [number, number, number], rot: [Math.PI / 2, 0, 0] as [number, number, number] }))}
              color={GOLD}
              metalness={0.95}
              roughness={0.26}
            />
            <GlowOrb position={[0, 1.1, 0]} radius={0.07} color={accent} hot={accentHot} pulse={0.15 + coreOn * 0.5} />
          </group>

          {/* 电动车 */}
          <group position={[-1.32, 0.06, 0.6]} rotation={[0, 0.62, 0]}>
            <mesh geometry={BAT_CAR_BODY_GEOM} position={[0, 0.26, 0]} castShadow>
              <meshPhysicalMaterial
                color="#1B2C44"
                metalness={0.86}
                roughness={0.24}
                normalMap={pbr.aluN}
                normalScale={new THREE.Vector2(0.16, 0.16)}
                clearcoat={0.62}
                envMapIntensity={1.62}
                emissive={accent}
                emissiveIntensity={0.03 + linkE * 0.08}
              />
            </mesh>
            <mesh geometry={BAT_CAR_CABIN_GEOM} position={[-0.04, 0.42, 0]} castShadow>
              <meshPhysicalMaterial color="#0B1626" metalness={0.82} roughness={0.14} clearcoat={0.75} envMapIntensity={1.7} emissive={accentHot} emissiveIntensity={linkE * 0.08} />
            </mesh>
            {[
              [-0.25, -0.18],
              [-0.25, 0.18],
              [0.25, -0.18],
              [0.25, 0.18],
            ].map(([wx, wz], wi) => (
              <mesh key={wi} position={[wx, 0.11, wz]} rotation={[Math.PI / 2, 0, 0]} castShadow>
                <cylinderGeometry args={[0.088, 0.088, 0.075, 20]} />
                <meshPhysicalMaterial color="#0B0F16" metalness={0.5} roughness={0.52} envMapIntensity={1.35} />
              </mesh>
            ))}
            <mesh position={[0.405, 0.29, 0]}>
              <boxGeometry args={[0.025, 0.045, 0.3]} />
              <meshStandardMaterial color={accentHot} emissive={accentHot} emissiveIntensity={0.3 + linkE * 2.0} metalness={0.3} roughness={0.25} />
            </mesh>
            <mesh position={[0, 0.145, 0]}>
              <boxGeometry args={[0.66, 0.024, 0.3]} />
              <meshBasicMaterial color={accent} transparent opacity={0.06 + linkE * 0.6} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
          </group>

          {/* 储能集装箱 */}
          <group position={[1.35, 0.06, 0.42]} rotation={[0, -0.55, 0]}>
            <mesh position={[0, 0.04, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.72, 0.08, 0.52]} />
              <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} clearcoat={0.35} envMapIntensity={1.75} />
            </mesh>
            <mesh geometry={BAT_CONT_GEOM} position={[0, 0.36, 0]} castShadow>
              <meshPhysicalMaterial
                color="#182B40"
                metalness={0.82}
                roughness={0.3}
                normalMap={pbr.aluN}
                normalScale={new THREE.Vector2(0.22, 0.22)}
                clearcoat={0.5}
                envMapIntensity={1.58}
                emissive={accent}
                emissiveIntensity={0.03 + linkG * 0.07}
              />
            </mesh>
            {[-0.2, 0.2].map((rx) => (
              <mesh key={rx} position={[rx, 0.645, 0]}>
                <boxGeometry args={[0.045, 0.025, 0.42]} />
                <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.26} clearcoat={0.4} envMapIntensity={1.78} />
              </mesh>
            ))}
            <InstField
              geometry={new THREE.BoxGeometry(0.42, 0.028, 0.016)}
              items={Array.from({ length: 5 }, (_, i) => ({
                pos: [0, 0.22 + i * 0.055, 0.226] as [number, number, number],
              }))}
              color="#2B3A4F"
              metalness={0.85}
              roughness={0.32}
            />
            <mesh position={[0, 0.585, 0.225]}>
              <boxGeometry args={[0.46, 0.03, 0.018]} />
              <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.3 + linkG * 1.8} metalness={0.4} roughness={0.3} />
            </mesh>
            <mesh position={[0.33, 0.36, 0]}>
              <boxGeometry args={[0.03, 0.34, 0.28]} />
              <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} clearcoat={0.38} envMapIntensity={1.76} />
            </mesh>
          </group>

          {/* 低空飞行器 eVTOL：航线点亮后旋翼加速、离地升起 */}
          <group position={[0.05, 0.62 + hover, -1.24]} rotation={[0, 0.18, 0]}>
            <mesh geometry={BAT_POD_GEOM} castShadow>
              <meshPhysicalMaterial
                color="#142338"
                metalness={0.86}
                roughness={0.2}
                clearcoat={0.7}
                envMapIntensity={1.72}
                emissive={accent}
                emissiveIntensity={0.05 + linkV * 0.2}
              />
            </mesh>
            <mesh position={[0, 0.055, 0.2]}>
              <boxGeometry args={[0.2, 0.09, 0.12]} />
              <meshPhysicalMaterial color="#0B1626" metalness={0.82} roughness={0.14} clearcoat={0.75} envMapIntensity={1.7} emissive={accentHot} emissiveIntensity={linkV * 0.4} />
            </mesh>
            {[-0.2, 0.2].map((bz) => (
              <mesh key={bz} geometry={BAT_BOOM_GEOM} position={[0, 0.05, bz]} castShadow>
                <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.26} clearcoat={0.4} envMapIntensity={1.78} />
              </mesh>
            ))}
            {[
              [-0.4, -0.2],
              [0.4, -0.2],
              [-0.4, 0.2],
              [0.4, 0.2],
            ].map(([rx, rz], ri) => (
              <group key={ri} position={[rx, 0.11, rz]}>
                <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
                  <torusGeometry args={[0.125, 0.018, 8, 32]} />
                  <meshPhysicalMaterial color={GOLD} metalness={0.95} roughness={0.24} clearcoat={0.4} envMapIntensity={1.85} emissive={accent} emissiveIntensity={0.1 + linkV * 0.4} />
                </mesh>
                <mesh geometry={BAT_PROP_GEOM} rotation={[0, rotor + ri * 0.8, 0]}>
                  <meshPhysicalMaterial color="#C7D5E8" metalness={0.9} roughness={0.22} clearcoat={0.5} envMapIntensity={1.8} transparent opacity={0.45 + linkV * 0.45} />
                </mesh>
              </group>
            ))}
            {[-0.14, 0.14].map((sx) => (
              <mesh key={sx} position={[sx, -0.13, 0.02]}>
                <boxGeometry args={[0.04, 0.03, 0.5]} />
                <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} envMapIntensity={1.76} />
              </mesh>
            ))}
            {[-0.09, 0.09].map((lx) => (
              <mesh key={lx} position={[lx, -0.05, -0.27]}>
                <sphereGeometry args={[0.025, 10, 8]} />
                <meshStandardMaterial color={accentHot} emissive={accent} emissiveIntensity={0.3 + linkV * 1.8} metalness={0.3} roughness={0.3} />
              </mesh>
            ))}
          </group>

          {/* 三条能量弧：依次点亮并送出一枚能量包 */}
          {BAT_LINK_CURVES.map((curve, k) => {
            const active = k === 0 ? linkE : k === 1 ? linkG : linkV;
            const start = k === 0 ? 0.24 : k === 1 ? 0.4 : 0.56;
            const tt = clamp01((p - start) / 0.18);
            return (
              <group key={k}>
                <ArcTube curve={curve} radius={0.016} color={k === 1 ? accentHot : accent} opacity={0.1 + active * 0.42} segments={34} />
                <ArcTube curve={curve} radius={0.006} color="#FFFFFF" opacity={active * 0.32} segments={34} />
                {tt > 0.01 && tt < 0.99 ? (
                  <mesh position={curve.getPointAt(ease(tt))}>
                    <sphereGeometry args={[0.048, 14, 10]} />
                    <meshStandardMaterial color={accentHot} emissive={accent} emissiveIntensity={1.4} metalness={0.3} roughness={0.25} />
                  </mesh>
                ) : null}
              </group>
            );
          })}

          {ringWake !== null ? <PulseRing position={[0, 0.12, 0.05]} radius={1.86} t={ringWake} color={accent} /> : null}
          {ringEnd !== null ? <PulseRing position={[0, 0.12, 0.05]} radius={1.3} t={ringEnd} color={accentHot} /> : null}
          {(() => {
            const rEv = eventT(p, 0.4, 0.18);
            const rGrid = eventT(p, 0.56, 0.18);
            const rAir = eventT(p, 0.72, 0.18);
            return (
              <>
                {rEv !== null ? <PulseRing position={[-1.32, 0.12, 0.6]} radius={0.58} t={rEv} color={accent} /> : null}
                {rGrid !== null ? <PulseRing position={[1.35, 0.12, 0.42]} radius={0.5} t={rGrid} color={accentHot} /> : null}
                {rAir !== null ? <PulseRing position={[0.05, 0.14, -1.24]} radius={0.52} t={rAir} color={accent} /> : null}
              </>
            );
          })()}
        </group>
      ) : null}
      <Dust frame={frame} count={52} radius={2.9} yTop={3.2} yBottom={-0.15} color={accentHot} size={0.016} opacity={0.3} />
    </ThreeStage>
  );
};

/* ================================================================== */
/* EP.23 · 硅光互连：铜退光进的芯片到数据中心光路台                        */
/* ================================================================== */

const PH_DIE_GEOM = new RoundedBoxGeometry(0.86, 0.16, 0.68, 4, 0.05);
const PH_MOD_BODY_GEOM = new RoundedBoxGeometry(0.98, 0.34, 0.62, 4, 0.05);
const PH_MOD_GLASS_GEOM = new RoundedBoxGeometry(0.56, 0.035, 0.34, 3, 0.015);
const PH_FINGER_GEOM = new THREE.BoxGeometry(0.14, 0.024, 0.034);
const PH_RING_BIG = new THREE.TorusGeometry(0.17, 0.032, 10, 44);
const PH_RING_SMALL = new THREE.TorusGeometry(0.12, 0.026, 10, 40);
const PH_RING_MACRO = new THREE.TorusGeometry(0.21, 0.04, 12, 52);
const PH_TAB_GEOM = new RoundedBoxGeometry(0.16, 0.05, 0.1, 2, 0.02);
const PH_CHIP_GEOM = new RoundedBoxGeometry(1.72, 0.14, 1.26, 4, 0.05);
const PH_CHIP_TRIM_GEOM = new RoundedBoxGeometry(1.8, 0.055, 1.34, 3, 0.025);
const PH_WAVE_GEOM = new RoundedBoxGeometry(1.0, 0.035, 0.05, 2, 0.015);
const PH_PAD_GEOM = new RoundedBoxGeometry(0.1, 0.035, 0.07, 2, 0.015);
const PH_MOD_PANEL_GEOM = new RoundedBoxGeometry(1.22, 0.92, 0.09, 4, 0.045);
const PH_BUS_GEOM = new RoundedBoxGeometry(1.04, 0.07, 0.055, 3, 0.02);
const PH_PAD_BIG_GEOM = new RoundedBoxGeometry(0.14, 0.16, 0.055, 2, 0.02);
const PH_PCB_GEOM = new RoundedBoxGeometry(2.3, 0.08, 1.45, 4, 0.04);
const PH_ASIC_GEOM = new RoundedBoxGeometry(0.76, 0.18, 0.76, 4, 0.04);
const PH_ASIC_TRIM_GEOM = new RoundedBoxGeometry(0.84, 0.055, 0.84, 3, 0.02);
const PH_ENGINE_GEOM = new RoundedBoxGeometry(0.3, 0.18, 0.4, 3, 0.035);
const PH_CAGE_GEOM = new RoundedBoxGeometry(0.46, 0.14, 0.52, 2, 0.03);
const PH_TOWER_GEOM = new RoundedBoxGeometry(0.74, 0.92, 0.74, 4, 0.06);
const PH_RACK_GEOM = new RoundedBoxGeometry(0.58, 0.95, 0.4, 4, 0.05);
const PH_TOWER_PORT_GEOM = new THREE.CylinderGeometry(0.06, 0.07, 0.12, 16);
const PH_FIN_GEOM = new THREE.BoxGeometry(0.04, 0.1, 0.52);

/* v0：铜缆四股与单根光纤的两条链路（源芯片 → 目标芯片） */
const PH_COPPER_CURVES = [-0.09, -0.03, 0.03, 0.09].map(
  (off, i) =>
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.94, 0.64, -0.1 + off * 2),
      new THREE.Vector3(-0.52, 1.08 + i * 0.035, -0.46 + off * 1.4),
      new THREE.Vector3(0.0, 1.3 + (i === 1 || i === 2 ? 0.07 : 0), -0.5 + off),
      new THREE.Vector3(0.52, 1.04 + i * 0.035, -0.24 + off * 1.4),
      new THREE.Vector3(0.94, 0.64, 0.22 + off * 2),
    ]),
);
const PH_COPPER_TUBES = PH_COPPER_CURVES.map((c) => new THREE.TubeGeometry(c, 44, 0.044, 8, false));
const PH_FIBER_MAIN = new THREE.CatmullRomCurve3([
  new THREE.Vector3(-0.94, 0.62, 0.3),
  new THREE.Vector3(-0.56, 0.94, 0.76),
  new THREE.Vector3(0.0, 0.66, 0.94),
  new THREE.Vector3(0.58, 0.96, 0.7),
  new THREE.Vector3(0.94, 0.62, 0.4),
]);
const PH_FIBER_OUTER = new THREE.TubeGeometry(PH_FIBER_MAIN, 48, 0.042, 8, false);
const PH_FIBER_INNER = new THREE.TubeGeometry(PH_FIBER_MAIN, 48, 0.018, 6, false);
const PH_FIBER_GLOW = new THREE.TubeGeometry(PH_FIBER_MAIN, 48, 0.072, 8, false);

/* v1：光模块前端两根光纤（青 / 粉）与左侧一束铜缆 */
const PH_PORT_FIBERS = [
  new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.04, 0.86, 0.58),
    new THREE.Vector3(0.42, 0.95, 0.92),
    new THREE.Vector3(0.9, 1.18, 1.0),
    new THREE.Vector3(1.2, 1.3, 0.64),
  ]),
  new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.27, 0.86, 0.49),
    new THREE.Vector3(0.2, 0.62, 0.95),
    new THREE.Vector3(0.84, 0.78, 0.96),
    new THREE.Vector3(1.18, 1.0, 0.58),
  ]),
];
const PH_PORT_FIBER_TUBES = PH_PORT_FIBERS.map((c) => new THREE.TubeGeometry(c, 36, 0.022, 8, false));
const PH_PORT_FIBER_CORES = PH_PORT_FIBERS.map((c) => new THREE.TubeGeometry(c, 36, 0.013, 6, false));
const PH_BUNDLE_CURVES = [-0.12, -0.04, 0.04, 0.12].map(
  (off, i) =>
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.18, 0.42 + i * 0.02, 0.1 + off),
      new THREE.Vector3(-1.0, 0.82 + i * 0.05, -0.28 + off),
      new THREE.Vector3(-0.74, 1.05 + i * 0.03, -0.5 + off * 0.8),
      new THREE.Vector3(-0.48, 0.86 + i * 0.02, -0.56 + off * 0.6),
    ]),
);
const PH_BUNDLE_TUBES = PH_BUNDLE_CURVES.map((c) => new THREE.TubeGeometry(c, 28, 0.036, 8, false));

/* v2：硅光芯片四根光纤尾纤（从光栅耦合器引出） */
const PH_PIGTAIL_CURVES = [
  new THREE.CatmullRomCurve3([new THREE.Vector3(0.74, 0.92, 0.14), new THREE.Vector3(1.06, 1.1, 0.28), new THREE.Vector3(1.38, 1.32, 0.16)]),
  new THREE.CatmullRomCurve3([new THREE.Vector3(0.66, 0.92, -0.18), new THREE.Vector3(1.02, 1.16, -0.2), new THREE.Vector3(1.38, 1.24, -0.06)]),
];
const PH_PIGTAIL_TUBES = PH_PIGTAIL_CURVES.map((c) => new THREE.TubeGeometry(c, 24, 0.022, 8, false));
const PH_PIGTAIL_CORES = PH_PIGTAIL_CURVES.map((c) => new THREE.TubeGeometry(c, 24, 0.009, 6, false));

/* v4：CPO 引擎落地后的四根光纤带 */
const PH_CPO_ENGINE_EDGE: [number, number, number][] = [
  [-0.86, 0.16, -0.55],
  [0.86, 0.16, -0.55],
  [-0.86, 0.16, 0.55],
  [0.86, 0.16, 0.55],
];
const PH_CPO_ENGINE_NEAR: [number, number, number][] = [
  [-0.58, 0.16, -0.42],
  [0.58, 0.16, -0.42],
  [-0.58, 0.16, 0.42],
  [0.58, 0.16, 0.42],
];
const PH_CPO_FIBERS = PH_CPO_ENGINE_NEAR.map(
  (p, k) =>
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(p[0] + Math.sign(p[0]) * 0.18, 0.9, p[2] + Math.sign(p[2]) * 0.14),
      new THREE.Vector3(p[0] + Math.sign(p[0]) * 0.5, 1.2, p[2] + Math.sign(p[2]) * 0.24),
      new THREE.Vector3(p[0] + Math.sign(p[0]) * 0.72, 1.38, p[2] + Math.sign(p[2]) * 0.14 + (k % 2 === 0 ? 0.06 : -0.06)),
    ]),
);
const PH_CPO_FIBER_TUBES = PH_CPO_FIBERS.map((c) => new THREE.TubeGeometry(c, 24, 0.016, 6, false));
const PH_CPO_FIBER_CORES = PH_CPO_FIBERS.map((c) => new THREE.TubeGeometry(c, 24, 0.007, 6, false));

/* v5：四个机架位置与光交换塔到机架、机架之间的光纤网络 */
const PH_RACKS: { pos: [number, number, number]; yaw: number; port: [number, number, number] }[] = [
  { pos: [-1.38, 0, -0.42], yaw: 0.62, port: [-1.26, 1.02, -0.38] },
  { pos: [1.38, 0, -0.42], yaw: -0.62, port: [1.26, 1.02, -0.38] },
  { pos: [-1.02, 0, 0.98], yaw: 0.95, port: [-0.94, 1.02, 0.9] },
  { pos: [1.02, 0, 0.98], yaw: -0.95, port: [0.94, 1.02, 0.9] },
];
const PH_RACK_LINK_CURVES = PH_RACKS.map((r, k) => {
  const sx = k < 2 ? (k === 0 ? -0.28 : 0.28) : k === 2 ? -0.22 : 0.22;
  const sz = k < 2 ? -0.2 : 0.18;
  const ty = r.pos[1] + 1.02;
  return new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(sx, 0.86, sz),
    new THREE.Vector3(r.pos[0] * 0.52, 1.86 + (k >= 2 ? 0.12 : 0), r.pos[2] * 0.52),
    new THREE.Vector3(r.pos[0] + r.port[0] * 0.1, ty, r.pos[2] + r.port[2] * 0.1),
  );
});
const PH_RACK_MESH_CURVES = [0, 1, 2, 3].map((k) => {
  const a = PH_RACKS[k];
  const b = PH_RACKS[(k + 1) % 4];
  return new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(a.pos[0], 1.05, a.pos[2]),
    new THREE.Vector3((a.pos[0] + b.pos[0]) * 0.5, 1.5, (a.pos[2] + b.pos[2]) * 0.5 + 0.35),
    new THREE.Vector3(b.pos[0], 1.05, b.pos[2]),
  );
});

/* 机位：两幕微距（光模块 / 微环调制器）、一幕俯视 CPO 封装板、其余中景/环绕/英雄镜头 */
const photonicsCam = (v: number, p: number): Cam => {
  switch (v) {
    case 0: {
      // 建立镜头：从高处推近，铜缆拱桥在上、光纤在前
      const k = ease(p);
      const a = -0.42 + k * 0.32;
      const r = 9.2 - k * 1.0;
      return { pos: [Math.sin(a) * r, 2.5 - k * 0.4, Math.cos(a) * r], look: [0, 0.22 + k * 0.05, 0.02], fov: 42 };
    }
    case 1: {
      // 特写绕行：贴近光模块内部看电→光转换与单纤输出
      const k = ease(p);
      const a = -0.32 + k * 0.56;
      const r = 5.8 - k * 0.5;
      return { pos: [Math.sin(a) * r, 1.72 - k * 0.12, Math.cos(a) * r], look: [0.02, 0.36, 0.06], fov: 37 };
    }
    case 2: {
      // 环绕俯看：硅光芯片上波导刻蚀、激光注入与微环下载
      const k = ease(p);
      const a = -0.48 + k * 0.86;
      const r = 6.2 - k * 0.6;
      return { pos: [Math.sin(a) * r, 3.25 - k * 0.45, Math.cos(a) * r], look: [0, 0.4, 0.02], fov: 42 };
    }
    case 3: {
      // 微距特写：面板式微环调制器，看光脉冲沿总线写入 0 与 1
      const k = ease(p);
      const a = 0.14 + k * 0.26;
      const r = 4.85 - k * 0.4;
      return { pos: [Math.sin(a) * r, 1.3 - k * 0.05, Math.cos(a) * r], look: [0.0, 0.6, 0.12], fov: 35 };
    }
    case 4: {
      // 俯视等距：共封装光学板，四个光引擎从板边搬到 ASIC 旁
      const k = ease(p);
      const a = 0.5 - k * 0.12;
      const r = 7.5 - k * 0.7;
      return { pos: [Math.sin(a) * r * 0.85, 6.15 - k * 0.5, Math.cos(a) * r], look: [0, 0.1, 0.02], fov: 40 };
    }
    default: {
      // 低机位英雄镜头：光交换塔点亮，光纤把四个算力机架连成网
      const k = ease(p);
      const a = 0.26 - k * 0.46;
      const r = 9.0 - k * 0.75;
      return { pos: [Math.sin(a) * r, 2.2 - k * 0.15, Math.cos(a) * r], look: [0, 0.18, 0.02], fov: 42 };
    }
  }
};

/* v0 芯片裸片：源 / 目标各一枚 */
const PhDie: React.FC<{
  pos: [number, number, number];
  accent: string;
  accentHot: string;
  lit: number;
  warn: number;
}> = ({ pos, accent, accentHot, lit, warn }) => {
  const pbr = usePbr();
  const col = warn > 0.5 ? "#FF8A4C" : accent;
  return (
    <group position={pos}>
      <mesh position={[0, -0.2, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.34, 0.42, 0.42, 28]} />
        <meshPhysicalMaterial
          color={STEEL}
          metalness={0.94}
          roughness={0.28}
          normalMap={pbr.brushedN}
          normalScale={new THREE.Vector2(0.28, 0.3)}
          clearcoat={0.35}
          envMapIntensity={1.75}
        />
      </mesh>
      <mesh position={[0, -0.04, 0]} castShadow>
        <boxGeometry args={[0.88, 0.05, 0.7]} />
        <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.24} clearcoat={0.4} envMapIntensity={1.85} />
      </mesh>
      <mesh geometry={PH_DIE_GEOM} position={[0, 0.06, 0]} castShadow>
        <meshPhysicalMaterial
          color="#0D1626"
          metalness={0.86}
          roughness={0.2}
          normalMap={pbr.aluN}
          normalScale={new THREE.Vector2(0.2, 0.2)}
          clearcoat={0.68}
          envMapIntensity={1.7}
          emissive={col}
          emissiveIntensity={0.06 + lit * 0.16}
        />
      </mesh>
      <mesh position={[0, 0.165, 0]}>
        <boxGeometry args={[0.56, 0.022, 0.42]} />
        <meshBasicMaterial color={warn > 0.5 ? "#FFB870" : accentHot} transparent opacity={0.18 + lit * 0.58} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      {[-0.27, -0.09, 0.09, 0.27].map((px) => (
        <mesh key={px} position={[px, 0.16, 0.29]}>
          <boxGeometry args={[0.048, 0.028, 0.045]} />
          <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.24} envMapIntensity={1.9} />
        </mesh>
      ))}
      <mesh position={[0.32, 0.18, 0.25]}>
        <sphereGeometry args={[0.04, 12, 10]} />
        <meshStandardMaterial color={col} emissive={col} emissiveIntensity={0.7 + lit * 1.6} metalness={0.3} roughness={0.3} />
      </mesh>
      <mesh position={[-0.3, 0.18, 0.25]}>
        <boxGeometry args={[0.1, 0.028, 0.04]} />
        <meshStandardMaterial color={col} emissive={col} emissiveIntensity={0.5 + lit * 1.1} metalness={0.4} roughness={0.3} />
      </mesh>
    </group>
  );
};

export const PhotonicsScene: React.FC<SceneProps> = ({ frame, dur, v, accent, accentHot, accent2 }) => {
  const p = clamp01(frame / (dur - 1));
  const cam = photonicsCam(v, p);
  const pbr = usePbr();

  /* v0 时间轴：铜缆发热丢包 → 光纤低损耗抵达 */
  const copperHeat = seg(p, 0.12, 0.44) * (1 - seg(p, 0.62, 0.86) * 0.72);
  const fiberOn = seg(p, 0.46, 0.66);
  const dieDestLit = seg(p, 0.84, 0.94);
  const ringStart = eventT(p, 0.46, 0.2);
  const ringArrive = eventT(p, 0.84, 0.16);

  /* v1 时间轴：电信号入 → 激光点亮 → 光纤送出 → 铜缆束退场 */
  const elecIn = seg(p, 0.05, 0.22);
  const laserOn = seg(p, 0.24, 0.44);
  const copperDim = seg(p, 0.52, 0.84);
  const ringLaser = eventT(p, 0.24, 0.2);

  /* v2 时间轴：波导刻蚀 → 激光注入 → 微环下载 → 光纤输出 */
  const laserChip = seg(p, 0.28, 0.46);
  const ring0On = seg(p, 0.56, 0.72);
  const ring1On = seg(p, 0.64, 0.8);
  const couplerOn = seg(p, 0.78, 0.92);
  const ringChip0 = eventT(p, 0.56, 0.2);
  const ringChip1 = eventT(p, 0.66, 0.2);

  /* v3 时间轴：给定电压 → 微环耦合 → 光脉冲被写入 0/1（四段比特） */
  const modWin = (a: number, b: number) => seg(p, a, a + 0.025) * (1 - seg(p, b - 0.025, b));
  const drop0 = modWin(0.4, 0.58);
  const drop1 = modWin(0.78, 0.95);
  const ringActive = Math.max(drop0, drop1);
  const bitOn = [modWin(0.14, 0.34), modWin(0.38, 0.58), modWin(0.62, 0.78), modWin(0.8, 0.98)];
  const bitIsOne = [true, false, true, false];
  const modSeen0 = seg(p, 0.38, 0.42);
  const modSeen1 = seg(p, 0.76, 0.8);

  /* v4 时间轴：长走线发热 → 光引擎搬到 ASIC 旁 → 短走线点亮、功耗下降、光纤输出 */
  const traceHeat = seg(p, 0.1, 0.4);
  const shortOn = seg(p, 0.64, 0.8);
  const fiberOn4 = seg(p, 0.72, 0.86);
  const powerK = lerp(0.88, 0.3, seg(p, 0.66, 0.9));
  const ringCpo = eventT(p, 0.68, 0.22);

  /* v5 时间轴：交换核心唤醒 → 四条光链路逐一送达机架 → 机架间算力网成形 */
  const towerOn = seg(p, 0.04, 0.28);
  const rackMeshOn = seg(p, 0.78, 0.96);
  const ringTower = eventT(p, 0.04, 0.24);
  const ringFabric = eventT(p, 0.78, 0.18);

  return (
    <ThreeStage {...SIZE} dpr={1.5} bg={BG} fog={[11, 32]} env={0.34} shadows filmic exposure={1.07} cam={cam}>
      <StudioLights keyIntensity={1.85} rimColor={accent} rimIntensity={26} fillColor={accent2} />
      <CinemaEnv intensity={0.52} />
      <StageFloor y={-0.52} size={28} color="#05070F" />

      {/* ============================ v0 建立：四股铜缆发热丢包 vs 一根光纤低损耗直达 ============================ */}
      {v === 0 ? (
        <group>
          <TechPlatform radius={1.92} accent={accent} glow={0.24 + fiberOn * 0.5 + copperHeat * 0.2} />

          {/* 源芯片与目标芯片 */}
          <PhDie pos={[-1.22, 0.5, -0.06]} accent={accent} accentHot={accentHot} lit={seg(p, 0.04, 0.16)} warn={0} />
          <PhDie pos={[1.22, 0.5, 0.3]} accent={accent} accentHot={accentHot} lit={dieDestLit * 0.9 + copperHeat * 0.25} warn={copperHeat > 0.5 && dieDestLit < 0.4 ? 1 : 0} />

          {/* 四股铜缆：升温发红、信号沿途衰减 */}
          {PH_COPPER_TUBES.map((g, i) => (
            <mesh key={i} geometry={g}>
              <meshPhysicalMaterial
                color="#B26B3A"
                metalness={0.94}
                roughness={0.32}
                normalMap={pbr.brushedN}
                normalScale={new THREE.Vector2(0.24, 0.24)}
                clearcoat={0.25}
                envMapIntensity={1.62}
                emissive="#FF8A45"
                emissiveIntensity={copperHeat * 0.5}
                transparent
                opacity={1 - copperDim * 0.55}
              />
            </mesh>
          ))}
          {/* 铜缆两端的接线夹块 */}
          {[
            [-0.94, 0.62, -0.1],
            [0.94, 0.62, 0.22],
          ].map(([cx, cy, cz], ci) => (
            <mesh key={ci} position={[cx, cy, cz]} castShadow>
              <boxGeometry args={[0.16, 0.22, 0.44]} />
              <meshPhysicalMaterial
                color={STEEL}
                metalness={0.94}
                roughness={0.28}
                normalMap={pbr.brushedN}
                normalScale={new THREE.Vector2(0.22, 0.22)}
                clearcoat={0.35}
                envMapIntensity={1.75}
                emissive="#FF8A45"
                emissiveIntensity={copperHeat * 0.35}
              />
            </mesh>
          ))}
          {/* 铜缆上的信号包：走到后半程变暗变小（损耗） */}
          {[0, 1, 2].map((k) => {
            const start = 0.06 + k * 0.075;
            const t = (p - start) / 0.3;
            if (t <= 0.01 || t >= 0.99) return null;
            const pt = PH_COPPER_CURVES[1].getPointAt(ease(t));
            const fade = 1 - t * 0.72;
            return (
              <mesh key={k} position={[pt.x, pt.y + 0.02, pt.z]} scale={0.55 + fade * 0.6}>
                <sphereGeometry args={[0.07, 14, 10]} />
                <meshStandardMaterial color="#FFD0A0" emissive="#FF9A45" emissiveIntensity={0.6 + fade * 1.3} metalness={0.3} roughness={0.28} transparent opacity={fade} />
              </mesh>
            );
          })}

          {/* 单根光纤：玻璃包层 + 高亮纤芯 + 外晕 */}
          <mesh geometry={PH_FIBER_OUTER}>
            <meshPhysicalMaterial
              color="#9FE8FF"
              transmission={0.62}
              thickness={0.08}
              ior={1.4}
              roughness={0.08}
              clearcoat={0.9}
              envMapIntensity={1.35}
              transparent
              opacity={0.3 + fiberOn * 0.28}
            />
          </mesh>
          <mesh geometry={PH_FIBER_GLOW}>
            <meshBasicMaterial color={accent} transparent opacity={0.08 + fiberOn * 0.3} blending={THREE.AdditiveBlending} depthWrite={false} />
          </mesh>
          <mesh geometry={PH_FIBER_INNER}>
            <meshBasicMaterial color={accentHot} transparent opacity={0.25 + fiberOn * 0.72} blending={THREE.AdditiveBlending} depthWrite={false} />
          </mesh>
          {/* 光纤上的光脉冲：无衰减地抵达目标 */}
          {[0, 1, 2].map((k) => {
            const start = 0.48 + k * 0.06;
            const t = (p - start) / 0.24;
            if (t <= 0.01 || t >= 0.99) return null;
            const pt = PH_FIBER_MAIN.getPointAt(ease(t));
            return (
              <mesh key={k} position={[pt.x, pt.y, pt.z]}>
                <sphereGeometry args={[0.075, 14, 10]} />
                <meshStandardMaterial color={accentHot} emissive={accent} emissiveIntensity={1.5} metalness={0.2} roughness={0.2} />
              </mesh>
            );
          })}
          {/* 光纤固定夹 */}
          {[0.34, 0.68].map((t) => {
            const pt = PH_FIBER_MAIN.getPointAt(t);
            return (
              <mesh key={t} position={[pt.x, pt.y - 0.08, pt.z]} castShadow>
                <cylinderGeometry args={[0.055, 0.07, 0.16, 16]} />
                <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} clearcoat={0.35} envMapIntensity={1.75} />
              </mesh>
            );
          })}

          {ringStart !== null ? <PulseRing position={[-1.05, 0.5, 0.2]} radius={0.38} rotation={[Math.PI / 2, 0, 0]} t={ringStart} color={accent} /> : null}
          {ringArrive !== null ? <PulseRing position={[1.05, 0.5, 0.34]} radius={0.42} rotation={[Math.PI / 2, 0, 0]} t={ringArrive} color={accentHot} /> : null}
        </group>
      ) : null}

      {/* ============================ v1 特写：光模块电→光转换，单纤替代一束铜缆 ============================ */}
      {v === 1 ? (
        <group>
          <TechPlatform radius={1.5} accent={accent} glow={0.26 + laserOn * 0.45} />

          {/* 光模块主体（切去顶盖展示激光器） */}
          <group position={[0, 0.86, 0.15]} rotation={[0, -0.3, 0]}>
            <mesh geometry={PH_MOD_BODY_GEOM} position={[0, 0, 0]} castShadow>
              <meshPhysicalMaterial
                color="#16263A"
                metalness={0.9}
                roughness={0.26}
                normalMap={pbr.brushedN}
                normalScale={new THREE.Vector2(0.22, 0.22)}
                clearcoat={0.55}
                envMapIntensity={1.5}
                emissive={accent}
                emissiveIntensity={0.03 + laserOn * 0.07}
              />
            </mesh>
            {/* 内腔与顶部窗口 */}
            <mesh position={[0, 0.176, 0]}>
              <boxGeometry args={[0.64, 0.02, 0.38]} />
              <meshBasicMaterial color="#050B14" />
            </mesh>
            <mesh geometry={PH_MOD_GLASS_GEOM} position={[0, 0.195, 0]}>
              <meshPhysicalMaterial
                color="#CFEFFF"
                transmission={0.68}
                thickness={0.1}
                ior={1.42}
                roughness={0.06}
                clearcoat={0.9}
                envMapIntensity={1.4}
                transparent
                opacity={0.34}
              />
            </mesh>
            {/* 激光芯片 + 透镜 */}
            <mesh position={[-0.1, 0.205, 0.0]} castShadow>
              <boxGeometry args={[0.16, 0.05, 0.12]} />
              <meshStandardMaterial color={accentHot} emissive={accent} emissiveIntensity={0.3 + laserOn * 1.2} metalness={0.4} roughness={0.26} />
            </mesh>
            <mesh position={[0.06, 0.215, 0]}>
              <sphereGeometry args={[0.055, 18, 14]} />
              <meshPhysicalMaterial color="#D7F4FF" transmission={0.7} thickness={0.12} ior={1.5} roughness={0.06} clearcoat={0.9} envMapIntensity={1.4} transparent opacity={0.5} emissive={accent} emissiveIntensity={0.2 + laserOn * 0.3} />
            </mesh>
            <mesh position={[0.17, 0.205, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.055, 0.075, 0.1, 20]} />
              <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.24} clearcoat={0.42} envMapIntensity={1.8} />
            </mesh>
            {/* 前端两个光纤接口与状态灯 */}
            {[-0.16, 0.16].map((px, pi) => (
              <group key={pi} position={[px, 0, 0.33]}>
                <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
                  <cylinderGeometry args={[0.075, 0.085, 0.1, 20]} />
                  <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.24} clearcoat={0.42} envMapIntensity={1.8} />
                </mesh>
                <mesh position={[0, 0, 0.052]}>
                  <circleGeometry args={[0.045, 20]} />
                  <meshStandardMaterial color={pi === 0 ? accent : accent2} emissive={pi === 0 ? accent : accent2} emissiveIntensity={0.2 + laserOn * 0.8} metalness={0.3} roughness={0.3} />
                </mesh>
              </group>
            ))}
            {/* 后侧金手指与拉环 */}
            <mesh position={[-0.47, -0.07, 0]}>
              <boxGeometry args={[0.12, 0.045, 0.5]} />
              <meshPhysicalMaterial color="#0C5A3A" metalness={0.42} roughness={0.36} envMapIntensity={1.3} />
            </mesh>
            <InstField
              geometry={PH_FINGER_GEOM}
              items={Array.from({ length: 10 }, (_, i) => ({
                pos: [-0.55, 0.03, -0.27 + i * 0.06] as [number, number, number],
              }))}
              color={GOLD}
              metalness={0.96}
              roughness={0.22}
              emissive={GOLD}
              emissiveIntensity={elecIn * 0.8}
            />
            {/* 顶部两侧导轨 */}
            {[-0.3, 0.3].map((bz) => (
              <mesh key={bz} position={[0, 0.17, bz]} castShadow>
                <boxGeometry args={[0.98, 0.035, 0.045]} />
                <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.26} clearcoat={0.4} envMapIntensity={1.78} />
              </mesh>
            ))}
            {/* 拉环 */}
            <group position={[-0.58, 0.02, 0]}>
              <mesh geometry={PH_TAB_GEOM} position={[0.05, 0, 0]}>
                <meshPhysicalMaterial color={accent} metalness={0.86} roughness={0.26} clearcoat={0.5} envMapIntensity={1.7} emissive={accent} emissiveIntensity={0.2 + laserOn * 0.4} />
              </mesh>
              <mesh rotation={[0, Math.PI / 2, 0]}>
                <torusGeometry args={[0.085, 0.018, 8, 28, Math.PI * 1.3]} />
                <meshPhysicalMaterial color={accent} metalness={0.86} roughness={0.26} clearcoat={0.5} envMapIntensity={1.7} emissive={accent} emissiveIntensity={0.2 + laserOn * 0.4} />
              </mesh>
            </group>
          </group>

          {/* 左侧一束铜缆：随光纤启用而退场 */}
          {PH_BUNDLE_TUBES.map((g, i) => (
            <mesh key={i} geometry={g}>
              <meshPhysicalMaterial
                color="#B26B3A"
                metalness={0.94}
                roughness={0.32}
                normalMap={pbr.brushedN}
                normalScale={new THREE.Vector2(0.22, 0.22)}
                clearcoat={0.25}
                envMapIntensity={1.58}
                emissive="#FF8A45"
                emissiveIntensity={(1 - copperDim) * 0.2}
                transparent
                opacity={1 - copperDim * 0.62}
              />
            </mesh>
          ))}
          <group position={[-0.8, 0.94, -0.42]} rotation={[0.1, 0.4, 0]}>
            <mesh castShadow>
              <boxGeometry args={[0.2, 0.3, 0.26]} />
              <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.22, 0.22)} clearcoat={0.35} envMapIntensity={1.75} transparent opacity={1 - copperDim * 0.45} />
            </mesh>
            {[-0.08, 0.08].map((lx) => (
              <mesh key={lx} position={[lx, 0.16, 0]}>
                <sphereGeometry args={[0.028, 12, 8]} />
                <meshStandardMaterial color="#FFB45A" emissive="#FF9A3C" emissiveIntensity={(1 - copperDim) * 1.4} metalness={0.3} roughness={0.3} />
              </mesh>
            ))}
          </group>

          {/* 两根前端光纤：光脉冲沿纤芯输出 */}
          {PH_PORT_FIBER_TUBES.map((g, i) => (
            <mesh key={i} geometry={g}>
              <meshPhysicalMaterial
                color="#9FE8FF"
                transmission={0.68}
                thickness={0.06}
                ior={1.4}
                roughness={0.06}
                clearcoat={1}
                envMapIntensity={1.4}
                transparent
                opacity={0.24 + laserOn * 0.3}
              />
            </mesh>
          ))}
          {PH_PORT_FIBERS.map((curve, i) => (
            <group key={i}>
              <mesh geometry={PH_PORT_FIBER_CORES[i]}>
                <meshBasicMaterial color={i === 0 ? accentHot : accent2} transparent opacity={0.2 + laserOn * 0.75} blending={THREE.AdditiveBlending} depthWrite={false} />
              </mesh>
              {[0, 1, 2].map((k) => {
                const start = 0.42 + i * 0.04 + k * 0.07;
                const t = (p - start) / 0.24;
                if (t <= 0.01 || t >= 0.99) return null;
                const pt = curve.getPointAt(ease(t));
                return (
                  <mesh key={k} position={[pt.x, pt.y, pt.z]}>
                    <sphereGeometry args={[0.055, 14, 10]} />
                    <meshStandardMaterial color={i === 0 ? accentHot : accent2} emissive={i === 0 ? accent : accent2} emissiveIntensity={1.5} metalness={0.2} roughness={0.24} />
                  </mesh>
                );
              })}
            </group>
          ))}

          {/* 电信号由后侧金手指送入激光芯片的一次性脉冲 */}
          {(() => {
            const t = clamp01((p - 0.05) / 0.17);
            if (t <= 0.01 || t >= 0.99) return null;
            const pt = lerp3([-0.62, 0.98, 0.06], [-0.1, 1.07, 0.12], ease(t));
            return (
              <mesh position={pt}>
                <sphereGeometry args={[0.042, 12, 10]} />
                <meshStandardMaterial color="#FFE2A8" emissive={GOLD} emissiveIntensity={1.7} metalness={0.7} roughness={0.25} />
              </mesh>
            );
          })()}

          {ringLaser !== null ? <PulseRing position={[0, 0.52, 0.2]} radius={0.72} t={ringLaser} color={accent} /> : null}
        </group>
      ) : null}

      {/* ============================ v2 环绕：硅光芯片刻光路，微环下载多波长 ============================ */}
      {v === 2 ? (
        <group>
          <TechPlatform radius={1.86} accent={accent} glow={0.24 + laserChip * 0.4 + couplerOn * 0.25} />

          {/* 芯片基座 */}
          <mesh position={[0, 0.12, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.92, 1.02, 0.22, 44]} />
            <meshPhysicalMaterial
              color={STEEL}
              metalness={0.94}
              roughness={0.28}
              normalMap={pbr.brushedN}
              normalScale={new THREE.Vector2(0.3, 0.3)}
              clearcoat={0.35}
              envMapIntensity={1.78}
            />
          </mesh>
          <mesh position={[0, 0.24, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.84, 0.014, 8, 48]} />
            <meshBasicMaterial color={accent} transparent opacity={0.22 + couplerOn * 0.5} blending={THREE.AdditiveBlending} depthWrite={false} />
          </mesh>

          <group position={[0, 0.8, 0]} rotation={[0, 0.32, 0]}>
            <mesh geometry={PH_CHIP_TRIM_GEOM} position={[0, -0.06, 0]} castShadow>
              <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.24} clearcoat={0.4} envMapIntensity={1.85} />
            </mesh>
            <mesh geometry={PH_CHIP_GEOM} castShadow>
              <meshPhysicalMaterial
                color="#0D1626"
                metalness={0.86}
                roughness={0.2}
                normalMap={pbr.aluN}
                normalScale={new THREE.Vector2(0.2, 0.2)}
                clearcoat={0.64}
                envMapIntensity={1.62}
                emissive={accent}
                emissiveIntensity={0.04 + laserChip * 0.05}
              />
            </mesh>
            <mesh position={[0, 0.072, 0]}>
              <boxGeometry args={[1.56, 0.012, 1.1]} />
              <meshPhysicalMaterial color="#0A1320" metalness={0.78} roughness={0.3} clearcoat={0.55} envMapIntensity={1.5} />
            </mesh>
            {/* 四周金焊盘 */}
            <InstField
              geometry={PH_PAD_GEOM}
              items={[
                ...Array.from({ length: 6 }, (_, i) => ({ pos: [-0.65 + i * 0.26, 0.095, -0.55] as [number, number, number] })),
                ...Array.from({ length: 6 }, (_, i) => ({ pos: [-0.65 + i * 0.26, 0.095, 0.55] as [number, number, number] })),
                ...Array.from({ length: 4 }, (_, i) => ({ pos: [-0.78, 0.095, -0.39 + i * 0.26] as [number, number, number], rot: [0, Math.PI / 2, 0] as [number, number, number] })),
                ...Array.from({ length: 4 }, (_, i) => ({ pos: [0.78, 0.095, -0.39 + i * 0.26] as [number, number, number], rot: [0, Math.PI / 2, 0] as [number, number, number] })),
              ]}
              color={GOLD}
              metalness={0.96}
              roughness={0.22}
            />

            {/* 片上激光源 */}
            <group position={[-0.62, 0.14, -0.34]}>
              <mesh castShadow>
                <boxGeometry args={[0.22, 0.14, 0.26]} />
                <meshPhysicalMaterial color="#1A2638" metalness={0.9} roughness={0.26} clearcoat={0.5} envMapIntensity={1.62} emissive={accent} emissiveIntensity={0.04 + laserChip * 0.12} />
              </mesh>
              <mesh position={[0.08, 0.02, 0]}>
                <boxGeometry args={[0.03, 0.075, 0.17]} />
                <meshStandardMaterial color={accentHot} emissive={accent} emissiveIntensity={0.3 + laserChip * 1.3} metalness={0.4} roughness={0.26} />
              </mesh>
              <mesh position={[-0.08, 0.085, 0]}>
                <boxGeometry args={[0.08, 0.02, 0.2]} />
                <meshPhysicalMaterial color={GOLD} metalness={0.95} roughness={0.24} clearcoat={0.4} envMapIntensity={1.85} />
              </mesh>
              <mesh position={[0.13, 0.04, 0.06]}>
                <boxGeometry args={[0.06, 0.03, 0.04]} />
                <meshBasicMaterial color={accentHot} transparent opacity={laserChip * 0.85} blending={THREE.AdditiveBlending} depthWrite={false} />
              </mesh>
            </group>

            {/* 三根刻蚀波导：etchK 驱动从激光端生长 */}
            {[-0.26, 0, 0.26].map((wz, i) => {
              const k = seg(p, 0.05 + i * 0.05, 0.24 + i * 0.05);
              return (
                <group key={i}>
                  <mesh geometry={PH_WAVE_GEOM} position={[-0.44 + k / 2, 0.09, wz]} scale={[Math.max(0.02, k), 1, 1]}>
                    <meshPhysicalMaterial
                      color="#1A3046"
                      metalness={0.86}
                      roughness={0.24}
                      clearcoat={0.55}
                      envMapIntensity={1.6}
                      emissive={accent}
                      emissiveIntensity={0.06 + k * 0.18 + laserChip * 0.08}
                    />
                  </mesh>
                  <mesh geometry={PH_WAVE_GEOM} position={[-0.44 + k / 2, 0.112, wz]} scale={[Math.max(0.02, k), 1, 0.42]}>
                    <meshBasicMaterial color={i === 0 ? accentHot : accent} transparent opacity={laserChip * 0.42 * k} blending={THREE.AdditiveBlending} depthWrite={false} />
                  </mesh>
                </group>
              );
            })}

            {/* 两个微环谐振器：分别筛选不同波长 */}
            <group position={[0.16, 0.12, -0.19]}>
              <mesh geometry={PH_RING_BIG} rotation={[Math.PI / 2, 0, 0]} castShadow>
                <meshPhysicalMaterial
                  color="#48566E"
                  metalness={0.9}
                  roughness={0.24}
                  clearcoat={0.5}
                  envMapIntensity={1.68}
                  emissive={accent2}
                  emissiveIntensity={0.1 + ring0On * 0.95}
                />
              </mesh>
              <mesh geometry={PH_RING_BIG} rotation={[Math.PI / 2, 0, 0]} scale={1.07}>
                <meshBasicMaterial color={accent2} transparent opacity={ring0On * 0.32} blending={THREE.AdditiveBlending} depthWrite={false} />
              </mesh>
            </group>
            <group position={[-0.2, 0.12, 0.1]}>
              <mesh geometry={PH_RING_SMALL} rotation={[Math.PI / 2, 0, 0]} castShadow>
                <meshPhysicalMaterial
                  color="#48566E"
                  metalness={0.9}
                  roughness={0.24}
                  clearcoat={0.5}
                  envMapIntensity={1.68}
                  emissive={accentHot}
                  emissiveIntensity={0.1 + ring1On * 0.95}
                />
              </mesh>
              <mesh geometry={PH_RING_SMALL} rotation={[Math.PI / 2, 0, 0]} scale={1.08}>
                <meshBasicMaterial color={accent} transparent opacity={ring1On * 0.32} blending={THREE.AdditiveBlending} depthWrite={false} />
              </mesh>
            </group>

            {/* 两个探测器：接收微环下载的光 */}
            {[
              { pos: [0.44, 0.13, -0.36], on: ring0On, col: accent2 },
              { pos: [-0.46, 0.13, 0.02], on: ring1On, col: accent },
            ].map((det, di) => (
              <group key={di} position={det.pos as [number, number, number]}>
                <mesh castShadow>
                  <boxGeometry args={[0.18, 0.1, 0.16]} />
                  <meshPhysicalMaterial color="#131E2E" metalness={0.88} roughness={0.26} clearcoat={0.5} envMapIntensity={1.68} />
                </mesh>
                <mesh position={[0, 0.06, 0]}>
                  <sphereGeometry args={[0.032, 12, 8]} />
                  <meshStandardMaterial color={det.col} emissive={det.col} emissiveIntensity={0.2 + det.on * 0.9} metalness={0.3} roughness={0.3} />
                </mesh>
              </group>
            ))}

            {/* 光栅耦合器与两根光纤尾纤 */}
            <group position={[0.66, 0.13, 0]}>
              <mesh castShadow>
                <boxGeometry args={[0.16, 0.1, 0.44]} />
                <meshPhysicalMaterial color="#122033" metalness={0.88} roughness={0.26} clearcoat={0.5} envMapIntensity={1.62} emissive={accent} emissiveIntensity={0.03 + couplerOn * 0.14} />
              </mesh>
              <InstField
                geometry={new THREE.BoxGeometry(0.1, 0.02, 0.028)}
                items={Array.from({ length: 4 }, (_, i) => ({
                  pos: [0, 0.058, -0.15 + i * 0.1] as [number, number, number],
                }))}
                color={accentHot}
                basic
                opacity={0.2 + couplerOn * 0.4}
              />
            </group>
            {/* 波导内的光脉冲：中间与前方两路被微环“下载”后淡出 */}
            {[-0.26, 0, 0.26].map((wz, wi) =>
              [0, 1].map((k) => {
                const start = 0.4 + wi * 0.03 + k * 0.11;
                const t = (p - start) / 0.26;
                if (t <= 0.02 || t >= 0.99 || laserChip < 0.2) return null;
                const x = -0.42 + t * 0.94;
                let vis = 1;
                const y = 0.125;
                const z = wz;
                if (wi === 0) {
                  // 前方波导：在 x=-0.2 处被微环 1 耦合下载
                  if (x > -0.2) vis = clamp01(1 - (x + 0.2) / 0.16);
                } else if (wi === 1) {
                  // 中间波导：在 x=0.16 处被微环 0 耦合下载
                  if (x > 0.16) vis = clamp01(1 - (x - 0.16) / 0.16);
                } else if (x > 0.56) {
                  vis = clamp01(1 - (x - 0.56) / 0.1);
                }
                if (vis <= 0.02) return null;
                return (
                  <mesh key={`${wi}-${k}`} position={[x, y, z]} scale={0.8 + vis * 0.25}>
                    <sphereGeometry args={[0.036, 12, 10]} />
                    <meshStandardMaterial color={accentHot} emissive={wi === 0 ? accent2 : accent} emissiveIntensity={1.35} metalness={0.25} roughness={0.25} transparent opacity={vis} />
                  </mesh>
                );
              }),
            )}
          </group>

          {/* 芯片外尾纤（世界坐标） */}
          {PH_PIGTAIL_TUBES.map((g, i) => (
            <mesh key={i} geometry={g}>
              <meshPhysicalMaterial
                color="#9FE8FF"
                transmission={0.68}
                thickness={0.05}
                ior={1.4}
                roughness={0.06}
                clearcoat={1}
                envMapIntensity={1.4}
                transparent
                opacity={0.2 + couplerOn * 0.34}
              />
            </mesh>
          ))}
          {PH_PIGTAIL_CURVES.map((curve, i) => (
            <group key={i}>
              <mesh geometry={PH_PIGTAIL_CORES[i]}>
                <meshBasicMaterial color={i === 0 ? accentHot : accent2} transparent opacity={0.12 + couplerOn * 0.55} blending={THREE.AdditiveBlending} depthWrite={false} />
              </mesh>
              {[0, 1].map((k) => {
                const start = 0.82 + i * 0.03 + k * 0.07;
                const t = (p - start) / 0.14;
                if (t <= 0.02 || t >= 0.99) return null;
                const pt = curve.getPointAt(ease(t));
                return (
                  <mesh key={k} position={[pt.x, pt.y, pt.z]}>
                    <sphereGeometry args={[0.04, 12, 10]} />
                    <meshStandardMaterial color={i === 0 ? accentHot : accent2} emissive={i === 0 ? accent : accent2} emissiveIntensity={1.4} metalness={0.2} roughness={0.24} />
                  </mesh>
                );
              })}
            </group>
          ))}

          {ringChip0 !== null ? <PulseRing position={[0.16, 0.95, -0.18]} radius={0.26} rotation={[Math.PI / 2, 0, 0]} t={ringChip0} color={accent2} /> : null}
          {ringChip1 !== null ? <PulseRing position={[-0.2, 0.95, 0.12]} radius={0.21} rotation={[Math.PI / 2, 0, 0]} t={ringChip1} color={accent} /> : null}
        </group>
      ) : null}

      {/* ============================ v3 微距：微环调制器把光写成 0 与 1 ============================ */}
      {v === 3 ? (
        <group>
          <TechPlatform radius={1.55} accent={accent} glow={0.26 + ringActive * 0.42} />

          {/* 支架 */}
          <mesh position={[0, 0.28, 0.02]} castShadow receiveShadow>
            <cylinderGeometry args={[0.22, 0.32, 0.5, 28]} />
            <meshPhysicalMaterial
              color={STEEL}
              metalness={0.94}
              roughness={0.28}
              normalMap={pbr.brushedN}
              normalScale={new THREE.Vector2(0.28, 0.28)}
              clearcoat={0.35}
              envMapIntensity={1.78}
            />
          </mesh>
          <mesh position={[0, 0.55, 0.04]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.26, 0.014, 8, 40]} />
            <meshBasicMaterial color={accent} transparent opacity={0.24 + ringActive * 0.42} blending={THREE.AdditiveBlending} depthWrite={false} />
          </mesh>

          {/* 倾斜的光学面板 */}
          <group position={[0, 0.94, 0.08]} rotation={[-0.42, 0.05, 0]}>
            <mesh geometry={PH_MOD_PANEL_GEOM} position={[0, 0, -0.05]} castShadow>
              <meshPhysicalMaterial
                color="#2A3A50"
                metalness={0.92}
                roughness={0.3}
                normalMap={pbr.brushedN}
                normalScale={new THREE.Vector2(0.28, 0.28)}
                clearcoat={0.36}
                envMapIntensity={1.55}
              />
            </mesh>
            <mesh geometry={PH_MOD_PANEL_GEOM} position={[0, 0, 0]} scale={[0.95, 0.94, 0.55]}>
              <meshPhysicalMaterial
                color="#0C1A2C"
                metalness={0.8}
                roughness={0.3}
                normalMap={pbr.aluN}
                normalScale={new THREE.Vector2(0.18, 0.18)}
                clearcoat={0.5}
                envMapIntensity={1.25}
                emissive={accent}
                emissiveIntensity={0.02 + ringActive * 0.05}
              />
            </mesh>
            {/* 四角螺栓 */}
            <InstField
              geometry={BOLT_GEOM}
              items={[
                { pos: [-0.54, 0.4, 0.02] },
                { pos: [0.54, 0.4, 0.02] },
                { pos: [-0.54, -0.4, 0.02] },
                { pos: [0.54, -0.4, 0.02] },
              ]}
              color={STEEL}
              metalness={0.95}
              roughness={0.26}
            />

            {/* 总线波导 */}
            <mesh geometry={PH_BUS_GEOM} position={[0, 0.2, 0.075]} castShadow>
              <meshPhysicalMaterial
                color="#1A3046"
                metalness={0.86}
                roughness={0.24}
                clearcoat={0.55}
                envMapIntensity={1.58}
                emissive={accent}
                emissiveIntensity={0.05 + seg(p, 0.1, 0.22) * 0.08}
              />
            </mesh>
            <mesh position={[0, 0.2, 0.105]}>
              <boxGeometry args={[0.94, 0.026, 0.018]} />
              <meshBasicMaterial
                color={accentHot}
                transparent
                opacity={0.18 + seg(p, 0.1, 0.24) * 0.32 - ringActive * 0.06}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
              />
            </mesh>

            {/* 微环谐振器 */}
            <mesh geometry={PH_RING_MACRO} position={[0.02, -0.1, 0.085]} castShadow>
              <meshPhysicalMaterial
                color="#48566E"
                metalness={0.9}
                roughness={0.24}
                clearcoat={0.46}
                envMapIntensity={1.66}
                emissive={accent2}
                emissiveIntensity={0.1 + ringActive * 0.85}
              />
            </mesh>
            <mesh geometry={PH_RING_MACRO} position={[0.02, -0.1, 0.09]} scale={1.07}>
              <meshBasicMaterial color={accent2} transparent opacity={ringActive * 0.26} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>

            {/* 两侧金电极与引线 */}
            {[-0.4, 0.44].map((px) => (
              <group key={px} position={[px, -0.1, 0.068]}>
                <mesh geometry={PH_PAD_BIG_GEOM} castShadow>
                  <meshPhysicalMaterial
                    color={GOLD}
                    metalness={0.95}
                    roughness={0.24}
                    clearcoat={0.42}
                    envMapIntensity={1.86}
                    emissive={accent2}
                    emissiveIntensity={0.04 + ringActive * 0.35}
                  />
                </mesh>
                <mesh position={[0, 0, 0.032]}>
                  <sphereGeometry args={[0.026, 12, 8]} />
                  <meshStandardMaterial color={accent2} emissive={accent2} emissiveIntensity={0.2 + ringActive * 0.7} metalness={0.3} roughness={0.3} />
                </mesh>
              </group>
            ))}
            {[-0.29, 0.33].map((lx) => (
              <mesh key={lx} position={[lx, -0.1, 0.086]}>
                <boxGeometry args={[0.13, 0.035, 0.018]} />
                <meshPhysicalMaterial color={GOLD} metalness={0.95} roughness={0.24} clearcoat={0.4} envMapIntensity={1.82} emissive={accent2} emissiveIntensity={0.03 + ringActive * 0.28} />
              </mesh>
            ))}

            {/* 输入 / 输出耦合块 */}
            {[
              { x: -0.54, col: accent, on: seg(p, 0.08, 0.24) },
              { x: 0.54, col: accentHot, on: 0.55 + modSeen0 * 0.2 + modSeen1 * 0.2 },
            ].map((blk, bi) => (
              <group key={bi} position={[blk.x, 0.2, 0.068]}>
                <mesh castShadow>
                  <boxGeometry args={[0.14, 0.19, 0.14]} />
                  <meshPhysicalMaterial color="#172334" metalness={0.9} roughness={0.26} clearcoat={0.5} envMapIntensity={1.62} emissive={blk.col} emissiveIntensity={0.03 + blk.on * 0.1} />
                </mesh>
                <mesh position={[0, 0, 0.075]}>
                  <sphereGeometry args={[0.042, 16, 12]} />
                  <meshStandardMaterial color={blk.col} emissive={blk.col} emissiveIntensity={0.2 + blk.on * 0.7} metalness={0.25} roughness={0.24} />
                </mesh>
                <mesh position={[0, 0.085, 0]}>
                  <boxGeometry args={[0.1, 0.02, 0.1]} />
                  <meshPhysicalMaterial color={GOLD} metalness={0.95} roughness={0.24} clearcoat={0.4} envMapIntensity={1.85} />
                </mesh>
              </group>
            ))}

            {/* 下载端口 */}
            <mesh position={[0.02, -0.385, 0.07]} castShadow>
              <boxGeometry args={[0.1, 0.11, 0.04]} />
              <meshPhysicalMaterial color="#141F30" metalness={0.88} roughness={0.28} clearcoat={0.48} envMapIntensity={1.6} emissive={accent2} emissiveIntensity={0.04 + ringActive * 0.2} />
            </mesh>
            <mesh position={[0.02, -0.37, 0.1]}>
              <sphereGeometry args={[0.03, 12, 8]} />
              <meshStandardMaterial color={accent2} emissive={accent2} emissiveIntensity={0.2 + ringActive * 0.9} metalness={0.3} roughness={0.3} />
            </mesh>

            {/* 顶部 0/1 比特指示灯：青色=1 通过，粉色=0 被下载 */}
            {[0, 1, 2, 3].map((bi) => (
              <group key={bi} position={[-0.27 + bi * 0.18, 0.36, 0.055]}>
                <mesh>
                  <boxGeometry args={[0.13, 0.06, 0.018]} />
                  <meshPhysicalMaterial color="#1B2A3E" metalness={0.82} roughness={0.3} clearcoat={0.46} envMapIntensity={1.54} />
                </mesh>
                <mesh position={[0, 0, 0.014]}>
                  <boxGeometry args={[0.1, 0.036, 0.012]} />
                  <meshStandardMaterial
                    color={bitIsOne[bi] ? accent : accent2}
                    emissive={bitIsOne[bi] ? accent : accent2}
                    emissiveIntensity={0.06 + bitOn[bi] * 0.85}
                    metalness={0.3}
                    roughness={0.26}
                  />
                </mesh>
              </group>
            ))}

            {/* 8 枚光脉冲：未被下载的直达输出，被下载的拐进微环 */}
            {[0, 1, 2, 3, 4, 5, 6, 7].map((k) => {
              const p0 = 0.16 + k * 0.095;
              const t = (p - p0) / 0.14;
              if (t <= 0.02 || t >= 0.99) return null;
              const cross = p0 + 0.14 * 0.48;
              const isDrop = (cross > 0.4 && cross < 0.58) || (cross > 0.78 && cross < 0.95);
              if (!isDrop) {
                const x = lerp(-0.58, 0.56, ease(t));
                return (
                  <mesh key={k} position={[x, 0.2, 0.125]} scale={1 + Math.sin(t * Math.PI) * 0.16}>
                    <sphereGeometry args={[0.036, 14, 10]} />
                    <meshStandardMaterial color={accentHot} emissive={accent} emissiveIntensity={1.15} metalness={0.2} roughness={0.22} />
                  </mesh>
                );
              }
              if (t < 0.48) {
                const x = lerp(-0.58, 0.02, t / 0.48);
                return (
                  <mesh key={k} position={[x, 0.2, 0.125]}>
                    <sphereGeometry args={[0.036, 14, 10]} />
                    <meshStandardMaterial color={accentHot} emissive={accent2} emissiveIntensity={1.15} metalness={0.2} roughness={0.22} />
                  </mesh>
                );
              }
              const u = (t - 0.48) / 0.52;
              const ang = Math.PI / 2 - u * Math.PI * 1.25;
              const x = 0.02 + Math.cos(ang) * 0.21;
              const y = -0.1 + Math.sin(ang) * 0.21;
              return (
                // 被微环耦合的光脉冲沿环滑行并从下载端口衰减
                <mesh key={k} position={[x, y, 0.125]} scale={1 - u * 0.5}>
                  <sphereGeometry args={[0.036, 14, 10]} />
                  <meshStandardMaterial color={accent2} emissive={accent2} emissiveIntensity={1.15} metalness={0.2} roughness={0.22} />
                </mesh>
              );
            })}
          </group>

          {(() => {
            const r = eventT(p, 0.4, 0.18);
            const r2 = eventT(p, 0.78, 0.18);
            return (
              <>
                {r !== null ? <PulseRing position={[0.03, 0.88, 0.2]} radius={0.34} rotation={[0, 0, 0]} t={r} color={accent2} tube={0.01} /> : null}
                {r2 !== null ? <PulseRing position={[0.03, 0.88, 0.2]} radius={0.4} rotation={[0, 0, 0]} t={r2} color={accent2} tube={0.01} /> : null}
              </>
            );
          })()}
        </group>
      ) : null}

      {/* ============================ v4 俯视：CPO 光引擎从板边搬到 ASIC 旁，长铜走线变短 ============================ */}
      {v === 4 ? (
        <group>
          <TechPlatform radius={1.96} accent={accent} glow={0.22 + shortOn * 0.45} />

          <group position={[0, 0.76, 0]} rotation={[0, -0.12, 0]}>
            {/* PCB 与边角支脚 */}
            <mesh geometry={PH_PCB_GEOM} castShadow receiveShadow>
              <meshPhysicalMaterial
                color="#0C2028"
                metalness={0.5}
                roughness={0.42}
                normalMap={pbr.aluN}
                normalScale={new THREE.Vector2(0.3, 0.3)}
                clearcoat={0.4}
                envMapIntensity={1.25}
              />
            </mesh>
            {[-1.02, 1.02].map((lx) =>
              [-0.6, 0.6].map((lz) => (
                <mesh key={`${lx}-${lz}`} position={[lx, -0.6, lz]} castShadow>
                  <cylinderGeometry args={[0.085, 0.1, 1.2, 16]} />
                  <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} clearcoat={0.35} envMapIntensity={1.75} />
                </mesh>
              )),
            )}
            {[-0.7, 0.7].map((ez) => (
              <mesh key={`edge-${ez}`} position={[0, 0.045, ez]} castShadow>
                <boxGeometry args={[2.2, 0.02, 0.03]} />
                <meshPhysicalMaterial color={GOLD} metalness={0.95} roughness={0.24} clearcoat={0.4} envMapIntensity={1.85} />
              </mesh>
            ))}

            {/* ASIC + 散热鳍片 */}
            <mesh geometry={PH_ASIC_TRIM_GEOM} position={[0, 0.065, 0]} castShadow>
              <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.24} clearcoat={0.4} envMapIntensity={1.85} />
            </mesh>
            <mesh geometry={PH_ASIC_GEOM} position={[0, 0.17, 0]} castShadow>
              <meshPhysicalMaterial
                color="#16263A"
                metalness={0.86}
                roughness={0.24}
                normalMap={pbr.aluN}
                normalScale={new THREE.Vector2(0.18, 0.18)}
                clearcoat={0.58}
                envMapIntensity={1.55}
                emissive={accent}
                emissiveIntensity={0.04 + shortOn * 0.14 + traceHeat * 0.04}
              />
            </mesh>
            <mesh position={[0, 0.265, 0]}>
              <boxGeometry args={[0.6, 0.02, 0.6]} />
              <meshBasicMaterial color={accentHot} transparent opacity={0.1 + shortOn * 0.25} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
            <InstField
              geometry={PH_FIN_GEOM}
              items={[-0.24, -0.12, 0, 0.12, 0.24].map((fx) => ({ pos: [fx, 0.32, 0] as [number, number, number] }))}
              color={STEEL}
              metalness={0.94}
              roughness={0.26}
            />
            <GlowOrb position={[0, 0.36, 0]} radius={0.07} color={accent} hot={accentHot} pulse={0.1 + shortOn * 0.35} />

            {/* 板边四个光模块笼子 */}
            {PH_CPO_ENGINE_EDGE.map((e, k) => (
              <group key={k} position={[e[0], 0.11, e[2]]}>
                <mesh geometry={PH_CAGE_GEOM} castShadow>
                  <meshPhysicalMaterial
                    color="#1A2638"
                    metalness={0.9}
                    roughness={0.28}
                    clearcoat={0.46}
                    envMapIntensity={1.58}
                    emissive="#FFB45A"
                    emissiveIntensity={traceHeat * (1 - shortOn * 0.6) * 0.1}
                  />
                </mesh>
                <mesh position={[Math.sign(e[0]) * 0.15, 0.075, 0]}>
                  <boxGeometry args={[0.12, 0.018, 0.016]} />
                  <meshStandardMaterial color="#FFB45A" emissive="#FF9A3C" emissiveIntensity={traceHeat * (1 - shortOn) * 0.9} metalness={0.4} roughness={0.3} />
                </mesh>
              </group>
            ))}

            {/* 长铜走线（L 形两段）：发热后随 CPO 落地而熄灭 */}
            {PH_CPO_ENGINE_EDGE.map((e, k) => {
              const sx = Math.sign(e[0]);
              const sz = Math.sign(e[2]);
              return (
                <group key={k}>
                  <mesh position={[sx * 0.64, 0.05, sz * 0.2]}>
                    <boxGeometry args={[0.44, 0.022, 0.07]} />
                    <meshStandardMaterial
                      color="#9A5F31"
                      emissive="#FF8A3C"
                      emissiveIntensity={0.08 + traceHeat * 0.65 * (1 - shortOn * 0.75)}
                      metalness={0.85}
                      roughness={0.32}
                      transparent
                      opacity={0.95 - shortOn * 0.5}
                    />
                  </mesh>
                  <mesh position={[sx * 0.86, 0.05, sz * 0.375]}>
                    <boxGeometry args={[0.07, 0.022, 0.35]} />
                    <meshStandardMaterial
                      color="#9A5F31"
                      emissive="#FF8A3C"
                      emissiveIntensity={0.08 + traceHeat * 0.65 * (1 - shortOn * 0.75)}
                      metalness={0.85}
                      roughness={0.32}
                      transparent
                      opacity={0.95 - shortOn * 0.5}
                    />
                  </mesh>
                </group>
              );
            })}
            {/* 长走线上的信号包：越走越小越暗 */}
            {PH_CPO_ENGINE_EDGE.map((e, k) => {
              const t = (p - (0.11 + k * 0.03)) / 0.24;
              if (t <= 0.02 || t >= 0.99 || traceHeat < 0.1) return null;
              const sx = Math.sign(e[0]);
              const sz = Math.sign(e[2]);
              let x = 0;
              let z = 0;
              if (t < 0.45) {
                x = lerp(sx * 0.42, sx * 0.86, t / 0.45);
                z = sz * 0.2;
              } else {
                x = sx * 0.86;
                z = lerp(sz * 0.2, sz * 0.55, (t - 0.45) / 0.55);
              }
              return (
                <mesh key={k} position={[x, 0.08, z]} scale={1 - t * 0.45}>
                  <sphereGeometry args={[0.05, 12, 10]} />
                  <meshStandardMaterial color="#FFD0A0" emissive="#FF9A45" emissiveIntensity={0.6 + (1 - t) * 1.3} metalness={0.3} roughness={0.28} transparent opacity={1 - t * 0.55} />
                </mesh>
              );
            })}

            {/* 短走线：光引擎落位后点亮 */}
            {PH_CPO_ENGINE_NEAR.map((e, k) => {
              const sx = Math.sign(e[0]);
              const sz = Math.sign(e[2]);
              const dx = sx * 0.22;
              const dz = sz * 0.14;
              const len = Math.hypot(dx, dz);
              return (
                <mesh key={k} position={[sx * 0.5, 0.055, sz * 0.32]} rotation={[0, Math.atan2(-dz, dx), 0]} scale={[Math.max(0.05, shortOn), 1, 1]}>
                  <boxGeometry args={[len, 0.022, 0.06]} />
                  <meshStandardMaterial color={accentHot} emissive={accent} emissiveIntensity={0.1 + shortOn * 0.7} metalness={0.5} roughness={0.28} />
                </mesh>
              );
            })}

            {/* 四个光引擎：从板边笼子搬到 ASIC 旁 */}
            {PH_CPO_ENGINE_NEAR.map((near, k) => {
              const edge = PH_CPO_ENGINE_EDGE[k];
              const moveK = seg(p, 0.42 + k * 0.03, 0.68 + k * 0.03);
              const pos = arc3(edge, near, moveK, 0.52);
              const sx = Math.sign(edge[0]);
              const landed = seg(p, 0.66 + k * 0.02, 0.8 + k * 0.02);
              const col = k === 2 ? accent2 : accent;
              return (
                <group key={k} position={pos} rotation={[0, moveK * sx * 0.35, moveK * Math.sin(moveK * Math.PI) * 0.2]}>
                  <mesh geometry={PH_ENGINE_GEOM} castShadow>
                    <meshPhysicalMaterial
                      color="#16263A"
                      metalness={0.88}
                      roughness={0.26}
                      normalMap={pbr.aluN}
                      normalScale={new THREE.Vector2(0.16, 0.16)}
                      clearcoat={0.55}
                      envMapIntensity={1.56}
                      emissive={col}
                      emissiveIntensity={0.05 + moveK * 0.1 + landed * 0.1}
                    />
                  </mesh>
                  {/* 底部金手指 */}
                  <mesh position={[0, -0.1, 0]}>
                    <boxGeometry args={[0.26, 0.03, 0.34]} />
                    <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} clearcoat={0.4} envMapIntensity={1.88} />
                  </mesh>
                  {/* 两个光纤接口（朝外） */}
                  {[-0.1, 0.1].map((pz) => (
                    <group key={pz} position={[sx * 0.165, 0.02, pz]}>
                      <mesh rotation={[0, 0, Math.PI / 2]}>
                        <cylinderGeometry args={[0.045, 0.05, 0.07, 16]} />
                        <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.24} clearcoat={0.42} envMapIntensity={1.8} />
                      </mesh>
                      <mesh position={[sx * 0.04, 0, 0]}>
                        <sphereGeometry args={[0.026, 10, 8]} />
                        <meshStandardMaterial color={col} emissive={col} emissiveIntensity={0.3 + moveK * 0.8 + fiberOn4 * 0.4} metalness={0.3} roughness={0.28} />
                      </mesh>
                    </group>
                  ))}
                  <mesh position={[0, 0.095, 0]}>
                    <boxGeometry args={[0.16, 0.02, 0.05]} />
                    <meshBasicMaterial color={col} transparent opacity={0.3 + moveK * 0.4} blending={THREE.AdditiveBlending} depthWrite={false} />
                  </mesh>
                </group>
              );
            })}

            {/* 光纤带：引擎落位后从板边引出 */}
            {PH_CPO_FIBER_TUBES.map((g, k) => (
              <group key={k}>
                <mesh geometry={g}>
                  <meshPhysicalMaterial
                    color="#9FE8FF"
                    transmission={0.68}
                    thickness={0.04}
                    ior={1.4}
                    roughness={0.06}
                    clearcoat={1}
                    envMapIntensity={1.4}
                    transparent
                    opacity={0.14 + fiberOn4 * 0.34}
                  />
                </mesh>
                <mesh geometry={PH_CPO_FIBER_CORES[k]}>
                  <meshBasicMaterial color={k === 1 ? accentHot : k === 2 ? accent2 : accent} transparent opacity={0.08 + fiberOn4 * 0.5} blending={THREE.AdditiveBlending} depthWrite={false} />
                </mesh>
              </group>
            ))}
            {PH_CPO_FIBERS.map((curve, k) =>
              [0, 1].map((j) => {
                const start = 0.82 + k * 0.025 + j * 0.055;
                const t = (p - start) / 0.12;
                if (t <= 0.02 || t >= 0.99) return null;
                const pt = curve.getPointAt(ease(t));
                return (
                  <mesh key={`${k}-${j}`} position={[pt.x, pt.y, pt.z]}>
                    <sphereGeometry args={[0.04, 12, 10]} />
                    <meshStandardMaterial color={k === 2 ? accent2 : accentHot} emissive={k === 2 ? accent2 : accent} emissiveIntensity={1.4} metalness={0.2} roughness={0.24} />
                  </mesh>
                );
              }),
            )}

            {/* 功耗柱：长走线阶段高亮，CPO 落地后回落 */}
            <group position={[0, 0.06, 0.64]}>
              <mesh position={[0, 0.06, 0]} castShadow>
                <boxGeometry args={[0.3, 0.12, 0.2]} />
                <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.24, 0.24)} clearcoat={0.35} envMapIntensity={1.75} />
              </mesh>
              <mesh position={[0, 0.44, 0]} castShadow>
                <boxGeometry args={[0.17, 0.62, 0.12]} />
                <meshPhysicalMaterial color="#0D1727" metalness={0.86} roughness={0.3} clearcoat={0.45} envMapIntensity={1.6} />
              </mesh>
              <mesh position={[0, 0.44, 0.066]}>
                <boxGeometry args={[0.085, 0.56, 0.015]} />
                <meshBasicMaterial color="#1E2C40" />
              </mesh>
              <mesh position={[0, 0.17 + powerK * 0.27, 0.075]} scale={[1, Math.max(0.03, powerK * 0.54), 1]}>
                <boxGeometry args={[0.06, 1, 0.02]} />
                <meshStandardMaterial color={powerK > 0.55 ? "#FFB45A" : accent} emissive={powerK > 0.55 ? "#FF9A3C" : accent} emissiveIntensity={0.6} metalness={0.4} roughness={0.3} />
              </mesh>
              <mesh position={[0, 0.79, 0]}>
                <sphereGeometry args={[0.036, 14, 10]} />
                <meshStandardMaterial color={powerK > 0.55 ? "#FFB45A" : accent} emissive={powerK > 0.55 ? "#FF9A3C" : accent} emissiveIntensity={0.9} metalness={0.3} roughness={0.3} />
              </mesh>
            </group>
          </group>

          {ringCpo !== null ? <PulseRing position={[0, 0.86, 0]} radius={0.74} t={ringCpo} color={accent} /> : null}
          {(() => {
            const r = eventT(p, 0.84, 0.16);
            return r !== null ? <PulseRing position={[0, 0.86, 0]} radius={1.05} t={r} color={accentHot} /> : null;
          })()}
        </group>
      ) : null}

      {/* ============================ v5 英雄镜头：光交换塔点亮，四条光纤把算力机架连成网 ============================ */}
      {v === 5 ? (
        <group>
          <TechPlatform radius={2.0} accent={accent} glow={0.25 + towerOn * 0.42 + rackMeshOn * 0.2} />

          {/* 中央光交换塔 */}
          <group position={[0, 0, 0.02]}>
            <mesh position={[0, 0.16, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[0.62, 0.76, 0.24, 40]} />
              <meshPhysicalMaterial
                color={STEEL}
                metalness={0.94}
                roughness={0.28}
                normalMap={pbr.brushedN}
                normalScale={new THREE.Vector2(0.3, 0.3)}
                clearcoat={0.35}
                envMapIntensity={1.78}
              />
            </mesh>
            <mesh position={[0, 0.305, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.58, 0.016, 8, 48]} />
              <meshBasicMaterial color={accent} transparent opacity={0.24 + towerOn * 0.55} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
            <mesh geometry={PH_TOWER_GEOM} position={[0, 0.8, 0]} castShadow>
              <meshPhysicalMaterial
                color="#122033"
                metalness={0.88}
                roughness={0.28}
                normalMap={pbr.aluN}
                normalScale={new THREE.Vector2(0.2, 0.2)}
                clearcoat={0.52}
                envMapIntensity={1.56}
                emissive={accent}
                emissiveIntensity={0.03 + towerOn * 0.08}
              />
            </mesh>
            <mesh position={[0, 0.8, 0.376]}>
              <boxGeometry args={[0.56, 0.72, 0.02]} />
              <meshPhysicalMaterial color="#071120" metalness={0.8} roughness={0.3} clearcoat={0.5} envMapIntensity={1.55} />
            </mesh>
            {[0.98, 0.84, 0.7].map((ly, i) => {
              const on = seg(p, 0.08 + i * 0.05, 0.24 + i * 0.05);
              return (
                <mesh key={i} position={[-0.1, ly, 0.39]}>
                  <boxGeometry args={[0.34, 0.028, 0.012]} />
                  <meshBasicMaterial color={i === 1 ? accentHot : accent} transparent opacity={0.16 + on * 0.78} />
                </mesh>
              );
            })}
            {/* 四个侧面光端口 */}
            {[
              { pos: [-0.44, 0.86, -0.12] as [number, number, number], rot: [0, 0, Math.PI / 2] as [number, number, number], on: seg(p, 0.2, 0.34) },
              { pos: [0.44, 0.86, -0.12] as [number, number, number], rot: [0, 0, Math.PI / 2] as [number, number, number], on: seg(p, 0.31, 0.45) },
              { pos: [-0.3, 0.86, 0.33] as [number, number, number], rot: [Math.PI / 2, 0, 0] as [number, number, number], on: seg(p, 0.42, 0.56) },
              { pos: [0.3, 0.86, 0.33] as [number, number, number], rot: [Math.PI / 2, 0, 0] as [number, number, number], on: seg(p, 0.53, 0.67) },
            ].map((port, pi) => (
              <group key={pi} position={port.pos}>
                <mesh geometry={PH_TOWER_PORT_GEOM} rotation={port.rot}>
                  <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.26} clearcoat={0.4} envMapIntensity={1.68} emissive={accent} emissiveIntensity={0.06 + port.on * 0.25} />
                </mesh>
              </group>
            ))}
            {/* 顶部棱镜光核 */}
            <mesh position={[0, 1.38, 0]}>
              <octahedronGeometry args={[0.22, 0]} />
              <meshPhysicalMaterial
                color="#BFEFFF"
                transmission={0.55}
                thickness={0.26}
                ior={1.5}
                roughness={0.08}
                clearcoat={0.9}
                envMapIntensity={1.42}
                emissive={accent}
                emissiveIntensity={0.1 + towerOn * 0.2}
                transparent
                opacity={0.78}
              />
            </mesh>
            <mesh position={[0, 1.24, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.3, 0.03, 10, 40]} />
              <meshPhysicalMaterial color={GOLD} metalness={0.95} roughness={0.24} clearcoat={0.4} envMapIntensity={1.85} emissive={accent} emissiveIntensity={towerOn * 0.5} />
            </mesh>
            <GlowOrb position={[0, 1.38, 0]} radius={0.07} color={accent} hot={accentHot} pulse={towerOn * 0.8} />
          </group>

          {/* 四个算力机架 */}
          {PH_RACKS.map((rack, k) => {
            const litK = seg(p, 0.34 + k * 0.11, 0.5 + k * 0.11);
            const col = k === 1 ? accentHot : k === 2 ? accent2 : accent;
            return (
              <group key={k} position={rack.pos} rotation={[0, rack.yaw, 0]}>
                <mesh position={[0, 0.06, 0]} castShadow receiveShadow>
                  <boxGeometry args={[0.7, 0.12, 0.52]} />
                  <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.28, 0.28)} clearcoat={0.35} envMapIntensity={1.75} />
                </mesh>
                <mesh geometry={PH_RACK_GEOM} position={[0, 0.62, 0]} castShadow>
                  <meshPhysicalMaterial
                    color="#132236"
                    metalness={0.88}
                    roughness={0.28}
                    normalMap={pbr.aluN}
                    normalScale={new THREE.Vector2(0.2, 0.2)}
                    clearcoat={0.5}
                    envMapIntensity={1.54}
                    emissive={col}
                    emissiveIntensity={0.03 + litK * 0.07}
                  />
                </mesh>
                <mesh position={[0, 0.62, 0.205]}>
                  <boxGeometry args={[0.46, 0.76, 0.02]} />
                  <meshPhysicalMaterial color="#071120" metalness={0.8} roughness={0.3} clearcoat={0.5} envMapIntensity={1.55} />
                </mesh>
                {[0, 1, 2].map((si) => {
                  const on = seg(p, 0.36 + k * 0.11 + si * 0.025, 0.48 + k * 0.11 + si * 0.025);
                  return (
                    <mesh key={si} position={[-0.06, 0.9 - si * 0.075, 0.22]}>
                      <boxGeometry args={[0.3, 0.03, 0.012]} />
                      <meshBasicMaterial color={col} transparent opacity={0.12 + on * 0.8} />
                    </mesh>
                  );
                })}
                <InstField
                  geometry={new THREE.BoxGeometry(0.34, 0.026, 0.014)}
                  items={Array.from({ length: 5 }, (_, i) => ({
                    pos: [-0.03, 0.36 + i * 0.055, 0.22] as [number, number, number],
                  }))}
                  color="#2B3A4F"
                  metalness={0.85}
                  roughness={0.32}
                />
                <mesh position={[0.2, 0.62, 0.216]}>
                  <boxGeometry args={[0.026, 0.68, 0.018]} />
                  <meshPhysicalMaterial color={GOLD} metalness={0.95} roughness={0.24} clearcoat={0.4} envMapIntensity={1.85} />
                </mesh>
                <mesh position={[0, 1.12, 0]} castShadow>
                  <cylinderGeometry args={[0.05, 0.06, 0.08, 16]} />
                  <meshPhysicalMaterial color={GOLD} metalness={0.95} roughness={0.24} clearcoat={0.4} envMapIntensity={1.85} emissive={col} emissiveIntensity={litK * 0.35} />
                </mesh>
                <mesh position={[0, 1.04, 0.17]}>
                  <sphereGeometry args={[0.035, 12, 8]} />
                  <meshStandardMaterial color={col} emissive={col} emissiveIntensity={0.2 + litK * 1.2} metalness={0.3} roughness={0.3} />
                </mesh>
              </group>
            );
          })}

          {/* 光交换塔 → 四机架：光纤链路依次点亮 */}
          {PH_RACK_LINK_CURVES.map((curve, k) => {
            const litK = seg(p, 0.32 + k * 0.11, 0.5 + k * 0.11);
            const col = k === 1 ? accentHot : k === 2 ? accent2 : accent;
            const start = 0.2 + k * 0.11;
            const t = (p - start) / 0.17;
            return (
              <group key={k}>
                <ArcTube curve={curve} radius={0.017} color={col} opacity={0.1 + litK * 0.45} segments={34} />
                <ArcTube curve={curve} radius={0.006} color="#FFFFFF" opacity={litK * 0.3} segments={34} />
                {t > 0.02 && t < 0.99 ? (
                  <mesh position={curve.getPointAt(ease(t))}>
                    <sphereGeometry args={[0.05, 14, 10]} />
                    <meshStandardMaterial color={col} emissive={col} emissiveIntensity={1.5} metalness={0.25} roughness={0.24} />
                  </mesh>
                ) : null}
              </group>
            );
          })}

          {/* 机架间的算力光网：最后阶段合拢 */}
          {PH_RACK_MESH_CURVES.map((curve, k) => (
            <ArcTube key={k} curve={curve} radius={0.01} color={accentHot} opacity={0.04 + rackMeshOn * 0.32} segments={30} />
          ))}

          {ringTower !== null ? <PulseRing position={[0, 0.12, 0.02]} radius={1.86} t={ringTower} color={accent} /> : null}
          {ringFabric !== null ? <PulseRing position={[0, 0.12, 0.02]} radius={1.25} t={ringFabric} color={accentHot} /> : null}
        </group>
      ) : null}
      <Dust frame={frame} count={52} radius={2.9} yTop={3.2} yBottom={-0.15} color={accentHot} size={0.016} opacity={0.3} />
    </ThreeStage>
  );
};

/*__APPEND__*/
