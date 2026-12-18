import React, { useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { SH, SW } from "../gpu/cinematic/theme";
import { StageFloor, StudioLights, ThreeStage, type Cam } from "../gpu/cinematic/three";
import { CinemaEnv } from "../lithography/shorts/ShortsShots";
import { Beam, Dust, GlowOrb, PulseRing, Stream, usePbr, type SceneProps } from "./common";
import { clamp01, ease, eventT, lerp, lerp3, seg } from "./refined";

const W = SW;
const H = SH;
const BG = "#04060E";
const SIZE = { width: W, height: H };

/* 相机辅助：让主体中心落在屏幕中上部（约 740px），避开标题与数据卡 */
const orbitCam = (a: number, r: number, y: number, target: [number, number, number], fov: number, up = 0.112): Cam => {
  const span = 2 * Math.tan((fov * Math.PI) / 360) * r;
  return { pos: [Math.sin(a) * r, y, Math.cos(a) * r], look: [target[0], target[1] - span * up, target[2]], fov };
};

const STEEL = "#2B374A";
const DARK = "#121B2A";
const GOLD = "#D9B36A";
const UNIT = new THREE.BoxGeometry(1, 1, 1);
const BOLT = new THREE.CylinderGeometry(0.03, 0.03, 0.024, 6);

/** 通用机加工展台：所有章节共享，减少重复与穿插 */
const StageDeck: React.FC<{ accent: string; accent2: string; energy: number; radius?: number; bolts?: number }> = ({
  accent,
  accent2,
  energy,
  radius = 1.9,
  bolts = 8,
}) => {
  const pbr = usePbr();
  return (
    <group>
      <mesh position={[0, 0.03, 0]} receiveShadow>
        <cylinderGeometry args={[radius, radius + 0.06, 0.1, 72]} />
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
        <cylinderGeometry args={[radius - 0.09, radius - 0.07, 0.022, 72]} />
        <meshPhysicalMaterial
          color="#111B2C"
          metalness={0.9}
          roughness={0.38}
          normalMap={pbr.aluN}
          normalScale={new THREE.Vector2(0.3, 0.3)}
          clearcoat={0.35}
          envMapIntensity={1.55}
        />
      </mesh>
      {[radius * 0.42, radius * 0.68, radius * 0.9].map((r, i) => (
        <mesh key={i} position={[0, 0.099, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[r, 0.006, 6, 96]} />
          <meshBasicMaterial
            color={i === 1 ? accent : accent2}
            transparent
            opacity={i === 1 ? 0.14 + energy * 0.26 : 0.14}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      ))}
      {Array.from({ length: 20 }, (_, i) => {
        const a = (i / 20) * Math.PI * 2;
        return (
          <mesh
            key={`t${i}`}
            position={[Math.sin(a) * (radius - 0.06), 0.101, Math.cos(a) * (radius - 0.06)]}
            rotation={[0, a - Math.PI / 2, 0]}
            geometry={UNIT}
            scale={[0.08, 0.008, 0.016]}
          >
            <meshBasicMaterial color={accent} transparent opacity={0.14 + energy * 0.26} blending={THREE.AdditiveBlending} depthWrite={false} />
          </mesh>
        );
      })}
      {Array.from({ length: bolts }, (_, i) => {
        const a = (i / bolts) * Math.PI * 2 + 0.2;
        return (
          <mesh key={`b${i}`} position={[Math.cos(a) * (radius - 0.14), 0.112, Math.sin(a) * (radius - 0.14)]} geometry={BOLT}>
            <meshPhysicalMaterial color={STEEL} metalness={0.95} roughness={0.3} clearcoat={0.3} envMapIntensity={1.7} />
          </mesh>
        );
      })}
    </group>
  );
};

/* ================================================================== */
/* EP.12 · Vibe Coding：从一句人话到可运行产品的工作台                    */
/* 六幕：聊天输入 → 需求编译 → 运行报错修复 → 独自成团 → 审查闸门 → 发布   */
/* ================================================================== */

const hash = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

const CODE_ROWS: { segs: { x: number; len: number; c: number }[] }[] = Array.from({ length: 16 }, (_, i) => {
  const indent = Math.floor(hash(i * 3.1 + 0.4) * 4);
  const segs: { x: number; len: number; c: number }[] = [];
  let x = -0.46 + indent * 0.075;
  const n = 1 + Math.floor(hash(i * 5.3 + 1.2) * 3);
  for (let s = 0; s < n; s += 1) {
    const len = 0.1 + hash(i * 7.1 + s * 3.3 + 2.2) * 0.17;
    if (x + len > 0.46) break;
    segs.push({ x, len, c: s === 0 ? 0 : (i + s) % 2 === 0 ? 1 : 2 });
    x += len + 0.045;
  }
  return { segs };
});

const VC_POD_BODY = new RoundedBoxGeometry(0.86, 0.6, 0.42, 4, 0.07);
const VC_POD_BASE = new RoundedBoxGeometry(0.96, 0.14, 0.52, 3, 0.04);
const VC_CAPSULE = new RoundedBoxGeometry(0.46, 0.15, 0.15, 3, 0.06);
const VC_SCREEN_FRAME = new RoundedBoxGeometry(1.26, 1.8, 0.08, 4, 0.06);
const VC_SCREEN_GLASS = new RoundedBoxGeometry(1.12, 1.66, 0.02, 3, 0.04);
const VC_CARD = new RoundedBoxGeometry(0.58, 0.78, 0.05, 3, 0.05);
const VC_GATE_POST = new RoundedBoxGeometry(0.1, 1.24, 0.16, 2, 0.025);
const VC_GATE_BEAM = new RoundedBoxGeometry(1.0, 0.13, 0.22, 3, 0.035);
const VC_OUT_PANEL = new RoundedBoxGeometry(0.62, 0.4, 0.055, 3, 0.04);
const VC_OUT_FILE = new RoundedBoxGeometry(0.5, 0.3, 0.055, 3, 0.04);
const VC_RIG_BASE = new RoundedBoxGeometry(1.5, 0.2, 0.86, 4, 0.04);
const VC_CART = new RoundedBoxGeometry(0.62, 0.11, 0.42, 3, 0.03);
const VC_GANTRY_POST = new RoundedBoxGeometry(0.075, 1.04, 0.09, 2, 0.02);
const VC_GANTRY_BEAM = new RoundedBoxGeometry(1.28, 0.09, 0.11, 2, 0.025);
const VC_PATCH = new RoundedBoxGeometry(0.28, 0.026, 0.1, 2, 0.012);
const VC_PLATE = new RoundedBoxGeometry(0.42, 0.24, 0.035, 3, 0.03);
const VC_PREVIEW = new RoundedBoxGeometry(0.36, 0.28, 0.03, 3, 0.03);
const VC_DESK = new RoundedBoxGeometry(2.3, 0.12, 1.35, 4, 0.07);
const VC_DESK_LEG = new RoundedBoxGeometry(0.34, 0.42, 0.78, 3, 0.05);
const VC_MODULE = new RoundedBoxGeometry(0.46, 0.18, 0.42, 3, 0.05);
const VC_TILE = new RoundedBoxGeometry(0.5, 0.12, 0.44, 3, 0.04);
const VC_CONVEYOR = new RoundedBoxGeometry(1.56, 0.18, 0.62, 4, 0.045);
const VC_ARCH_POST = new RoundedBoxGeometry(0.09, 0.86, 0.12, 2, 0.025);
const VC_ARCH_BEAM = new RoundedBoxGeometry(1.02, 0.12, 0.16, 3, 0.03);
const VC_CRATE = new RoundedBoxGeometry(0.46, 0.38, 0.36, 3, 0.045);
const VC_DEFECT = new RoundedBoxGeometry(0.09, 0.09, 0.09, 2, 0.02);
const VC_TABLET = new RoundedBoxGeometry(0.24, 0.32, 0.03, 3, 0.025);
const VC_BUTTON = new RoundedBoxGeometry(0.58, 0.16, 0.58, 4, 0.07);
const VC_BUBBLE = new RoundedBoxGeometry(0.68, 0.5, 0.14, 4, 0.08);
const VC_TOWER_TILE = new RoundedBoxGeometry(0.62, 0.16, 0.46, 3, 0.05);
const VC_TOKEN = new RoundedBoxGeometry(0.12, 0.09, 0.12, 2, 0.025);

/* 六幕独立机位：全景建立 / 中景环绕 / 微距修复 / 俯视工作台 / 微距审查门 / 低机位英雄 */
const vibeCam = (v: number, p: number): Cam => {
  switch (v) {
    case 0: {
      const k = ease(p);
      return orbitCam(-0.44 + k * 0.28, 10.3 - k * 0.6, 2.8 - k * 0.35, [0.04, 0.92, 0], 42);
    }
    case 1: {
      const k = ease(p);
      return orbitCam(-0.62 + k * 0.46, 6.95 - k * 0.45, 2.0 - k * 0.15, [0, 1.05, 0], 40);
    }
    case 2: {
      const k = ease(p);
      return orbitCam(0.42 - k * 0.22, 5.55, 1.42 - k * 0.08, [0.02, 0.78, 0.06], 36, 0.105);
    }
    case 3: {
      const k = ease(p);
      const a = 0.56 + k * 0.16;
      const r = 4.75;
      return { pos: [Math.sin(a) * r, 9.0 - k * 0.5, Math.cos(a) * r], look: [0.02, -0.56, 0.02], fov: 40 };
    }
    case 4: {
      const k = ease(p);
      return orbitCam(-0.5 + k * 0.26, 5.0 - k * 0.2, 1.42 - k * 0.1, [0.02, 0.82, 0.06], 36, 0.105);
    }
    default: {
      const k = ease(p);
      return orbitCam(0.44 - k * 0.3, 8.6 - k * 0.9, 1.62 - k * 0.1, [0.04, 1.06, 0], 42);
    }
  }
};

export const VibeCodeScene: React.FC<SceneProps> = ({ frame, dur, v, accent, accentHot, accent2 }) => {
  const p = clamp01(frame / (dur - 1));
  const cam = vibeCam(v, p);
  const pbr = usePbr();
  const colors = [accentHot, accent, accent2];

  /* v0：提示词胶囊落入输入槽 → 令牌沿物理线缆上行 → 代码屏逐行点亮 */
  const drop = seg(p, 0.08, 0.26);
  const coded = seg(p, 0.36, 0.86);
  const litRows = Math.floor(coded * CODE_ROWS.length);
  const podOn = seg(p, 0.22, 0.34);
  const podRing = eventT(p, 0.26, 0.18);
  const bootRing = eventT(p, 0.84, 0.16);

  /* v1：三张需求卡依次被送入编译器，对应产物模块在右侧货架落位 */
  const CARD_STARTS = [0.06, 0.24, 0.42];
  const cardU = (i: number) => clamp01((p - CARD_STARTS[i]) / 0.26);
  const cardPos = (i: number): [number, number, number] => {
    const cu = cardU(i);
    const from: [number, number, number] = [-1.12, 0.94 + i * 0.06, -0.16 + i * 0.12];
    const mid: [number, number, number] = [0, 1.0, 0];
    const to: [number, number, number] = [1.0, 0.55 + i * 0.44, 0.03];
    if (cu < 0.46) return lerp3(from, mid, ease(cu / 0.46));
    return lerp3(mid, to, ease((cu - 0.46) / 0.54));
  };
  const cardAlpha = (i: number) => 1 - seg(cardU(i), 0.84, 1);
  const outOn = (i: number) => seg(cardU(i), 0.58, 0.96);
  const gatePulse = CARD_STARTS.map((s) => eventT(p, s + 0.1, 0.16));
  const gateGlow = Math.max(0, ...gatePulse.map((g) => g ?? 0));
  const scanBar = CARD_STARTS.map((s) => eventT(p, s + 0.06, 0.13));
  const rackDone = eventT(p, 0.68, 0.18);

  /* v2：运行匣滑入 → 报错灯 → 龙门补丁压合 → 通过并弹出预览窗 */
  const cartIn = seg(p, 0.06, 0.26);
  const errOn = seg(p, 0.28, 0.36) * (1 - seg(p, 0.54, 0.64));
  const patchOn = seg(p, 0.56, 0.66);
  const passOn = seg(p, 0.78, 0.88);
  const carX = lerp(0.44, 0.04, seg(p, 0.5, 0.62));
  const plunger = seg(p, 0.56, 0.68) * (1 - seg(p, 0.74, 0.84));
  const patchPlaced = seg(p, 0.66, 0.72);
  const previewUp = seg(p, 0.8, 0.94);
  const okPulse = eventT(p, 0.86, 0.14);

  /* v4：审查门：代码箱进入 → 扫描报警 → 夹出缺陷块 → 清单逐项通过 */
  const crateX = lerp(-0.86, 0.0, seg(p, 0.06, 0.3)) + seg(p, 0.74, 0.94) * 0.1;
  const scanT = eventT(p, 0.3, 0.18);
  const alert = seg(p, 0.32, 0.42) * (1 - seg(p, 0.72, 0.82));
  const clean = seg(p, 0.78, 0.9);
  const grabDown = seg(p, 0.46, 0.56) * (1 - seg(p, 0.66, 0.78));
  const liftT = seg(p, 0.54, 0.7);
  const defectScale = 1 - seg(p, 0.68, 0.82);

  /* v5：提示气泡按下实体发射钮 → 产物层逐层装配成塔 */
  const press = seg(p, 0.3, 0.46);
  const bubbleY = lerp(1.56, 0.56, press);
  const firePulse = eventT(p, 0.44, 0.2);
  const towerOn = (i: number) => seg(p, 0.5 + i * 0.07, 0.68 + i * 0.07);

  return (
    <ThreeStage {...SIZE} dpr={1.5} bg={BG} fog={[11, 32]} env={0.34} shadows filmic exposure={1.07} cam={cam}>
      <StudioLights keyIntensity={1.85} rimColor={accent} rimIntensity={26} fillColor={accent2} />
      <CinemaEnv intensity={0.52} />
      <StageFloor y={-0.4} size={28} color="#05070F" />
      <StageDeck accent={accent} accent2={accent2} energy={v === 0 ? coded : 0.5} />

      {/* ---------------- v0：聊天输入 → 代码屏 ---------------- */}
      {v === 0 ? (
        <group>
          {/* 聊天输入终端 */}
          <group position={[-0.88, 0.1, 0.28]} rotation={[0, 0.34, 0]}>
            <mesh geometry={VC_POD_BASE} position={[0, 0.07, 0]} castShadow receiveShadow>
              <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.3, 0.3)} clearcoat={0.35} envMapIntensity={1.75} />
            </mesh>
            <mesh geometry={VC_POD_BODY} position={[0, 0.42, 0]} castShadow>
              <meshPhysicalMaterial
                color="#101B2C"
                metalness={0.88}
                roughness={0.26}
                normalMap={pbr.aluN}
                normalScale={new THREE.Vector2(0.24, 0.24)}
                clearcoat={0.5}
                envMapIntensity={1.75}
                emissive={accent}
                emissiveIntensity={0.01 + podOn * 0.035}
              />
            </mesh>
            {/* 正面：对话气泡面板 + 输入槽 */}
            <mesh position={[0, 0.53, 0.215]} geometry={UNIT} scale={[0.52, 0.26, 0.012]}>
              <meshBasicMaterial color={accent} transparent opacity={0.08 + podOn * 0.18} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
            {[0.17, 0.09].map((w, i) => (
              <mesh key={i} position={[-0.2 + w / 2, 0.57 - i * 0.08, 0.224]} geometry={UNIT} scale={[w, 0.03, 0.008]}>
                <meshBasicMaterial color={accentHot} transparent opacity={0.3 + podOn * 0.4} />
              </mesh>
            ))}
            <mesh position={[0, 0.25, 0.218]} geometry={UNIT} scale={[0.62, 0.09, 0.03]}>
              <meshPhysicalMaterial color="#060B14" metalness={0.8} roughness={0.3} clearcoat={0.5} envMapIntensity={1.3} />
            </mesh>
            <mesh position={[0, 0.295, 0.236]} geometry={UNIT} scale={[0.58, 0.014, 0.012]}>
              <meshBasicMaterial color={accentHot} transparent opacity={0.2 + podOn * 0.75} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
            {/* 麦克风同心环 */}
            {[0.05, 0.085, 0.12].map((r, i) => (
              <mesh key={i} position={[0.26, 0.52, 0.2]}>
                <torusGeometry args={[r, 0.008, 6, 28]} />
                <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} envMapIntensity={1.9} />
              </mesh>
            ))}
            <mesh position={[0.26, 0.52, 0.2]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.026, 0.026, 0.03, 20]} />
              <meshStandardMaterial color={accentHot} emissive={accentHot} emissiveIntensity={0.4 + podOn * 1.8} metalness={0.4} roughness={0.25} />
            </mesh>
            {/* 底座接触环 */}
            <mesh position={[0, 0.15, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.44, 0.012, 8, 56]} />
              <meshBasicMaterial color={accentHot} transparent opacity={0.14 + podOn * 0.6} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
            <mesh position={[0, 0.07, 0]} geometry={BOLT} />
          </group>

          {/* 提示词胶囊：一次性落入输入槽 */}
          {drop < 1 ? (
            <group position={[-0.72, lerp(1.9, 0.56, drop), 0.62]} rotation={[0.2 * (1 - drop), 0.34, 0.5 * (1 - drop)]}>
              <mesh geometry={VC_CAPSULE} castShadow>
                <meshPhysicalMaterial color="#22284A" metalness={0.7} roughness={0.22} clearcoat={0.8} envMapIntensity={1.7} emissive={accent} emissiveIntensity={0.3} />
              </mesh>
              <mesh position={[-0.16, 0, 0]} geometry={UNIT} scale={[0.06, 0.09, 0.08]}>
                <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} envMapIntensity={1.9} />
              </mesh>
              <mesh position={[0.02, 0, 0.08]} geometry={UNIT} scale={[0.22, 0.035, 0.01]}>
                <meshBasicMaterial color={accentHot} />
              </mesh>
            </group>
          ) : (
            <mesh geometry={VC_CAPSULE} position={[-0.72, 0.58, 0.62]} rotation={[0, 0.34, 0]}>
              <meshPhysicalMaterial color="#22284A" metalness={0.7} roughness={0.22} clearcoat={0.8} envMapIntensity={1.7} emissive={accent} emissiveIntensity={0.22 + podOn * 0.25} />
            </mesh>
          )}
          {podRing !== null ? <PulseRing position={[-0.88, 0.115, 0.28]} radius={0.78} t={podRing} color={accentHot} /> : null}

          {/* 代码编辑器立屏 */}
          <group position={[0.86, 0.1, -0.34]} rotation={[0, -0.36, 0]}>
            <mesh position={[0, 0.28, -0.05]} geometry={UNIT} scale={[0.16, 0.56, 0.12]} castShadow>
              <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.26} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.25, 0.25)} clearcoat={0.4} envMapIntensity={1.75} />
            </mesh>
            <mesh geometry={VC_POD_BASE} position={[0, 0.07, -0.05]} scale={[0.62, 1, 0.9]} castShadow>
              <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.25, 0.25)} clearcoat={0.35} envMapIntensity={1.75} />
            </mesh>
            <group position={[0, 1.2, 0]}>
              <mesh geometry={VC_SCREEN_FRAME} castShadow>
                <meshPhysicalMaterial
                  color="#0C1424"
                  metalness={0.94}
                  roughness={0.28}
                  roughnessMap={pbr.aluR}
                  clearcoat={0.5}
                  envMapIntensity={1.7}
                  emissive={accent}
                  emissiveIntensity={0.05 + coded * 0.12}
                />
              </mesh>
              <mesh geometry={VC_SCREEN_GLASS} position={[0, 0, 0.046]}>
                <meshPhysicalMaterial color="#050A16" metalness={0.25} roughness={0.1} clearcoat={1} envMapIntensity={1.0} transparent opacity={0.94} />
              </mesh>
              {/* 标题栏与三颗状态灯 */}
              <mesh position={[0, 0.735, 0.062]} geometry={UNIT} scale={[1.02, 0.018, 0.006]}>
                <meshBasicMaterial color={accent} transparent opacity={0.25 + coded * 0.55} blending={THREE.AdditiveBlending} depthWrite={false} />
              </mesh>
              {[-0.46, -0.4, -0.34].map((x, i) => (
                <mesh key={i} position={[x, 0.66, 0.06]}>
                  <sphereGeometry args={[0.017, 10, 8]} />
                  <meshBasicMaterial color={colors[i]} />
                </mesh>
              ))}
              {/* 代码行：随令牌抵达逐行点亮 */}
              {CODE_ROWS.map((row, ri) => {
                const lit = ri < litRows;
                const active = ri === litRows && coded < 0.999;
                return (
                  <group key={ri} position={[0, 0.5 - ri * 0.082, 0.06]}>
                    {active ? (
                      <mesh position={[0, 0, -0.002]} geometry={UNIT} scale={[0.96, 0.058, 0.004]}>
                        <meshBasicMaterial color={accent} transparent opacity={0.22} blending={THREE.AdditiveBlending} depthWrite={false} />
                      </mesh>
                    ) : null}
                    {row.segs.map((s, si) => (
                      <mesh key={si} position={[s.x + s.len / 2, 0, 0.004]} geometry={UNIT} scale={[s.len, 0.032, 0.004]}>
                        <meshBasicMaterial
                          color={colors[s.c]}
                          transparent
                          opacity={lit ? (active ? 0.95 : 0.64) : 0.1}
                          blending={THREE.AdditiveBlending}
                          depthWrite={false}
                        />
                      </mesh>
                    ))}
                    {active ? (
                      <mesh position={[0.44, 0, 0.008]} geometry={UNIT} scale={[0.03, 0.055, 0.004]}>
                        <meshBasicMaterial color="#FFFFFF" transparent opacity={0.85} blending={THREE.AdditiveBlending} depthWrite={false} />
                      </mesh>
                    ) : null}
                  </group>
                );
              })}
              {/* 屏体细节：螺栓、侧轨刻度、顶灯 */}
              {[
                [-0.54, 0.82],
                [0.54, 0.82],
                [-0.54, -0.82],
                [0.54, -0.82],
              ].map(([x, y], i) => (
                <mesh key={i} position={[x, y, 0.045]} rotation={[Math.PI / 2, 0, 0]} geometry={BOLT}>
                  <meshPhysicalMaterial color={STEEL} metalness={0.95} roughness={0.3} envMapIntensity={1.8} />
                </mesh>
              ))}
              {Array.from({ length: 7 }, (_, i) => (
                <mesh key={`tick${i}`} position={[-0.6, 0.42 - i * 0.14, 0.042]} geometry={UNIT} scale={[0.018, 0.05, 0.006]}>
                  <meshBasicMaterial color={accent} transparent opacity={0.2 + coded * 0.4} />
                </mesh>
              ))}
              <mesh position={[0, 0.9, 0.02]}>
                <sphereGeometry args={[0.022, 12, 8]} />
                <meshStandardMaterial color={accentHot} emissive={accentHot} emissiveIntensity={0.3 + coded * 2} metalness={0.3} roughness={0.3} />
              </mesh>
            </group>
            <mesh position={[0, 0.1, 0.01]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.5, 0.012, 8, 48]} />
              <meshBasicMaterial color={accent} transparent opacity={0.2 + coded * 0.5} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
          </group>

          {/* 线缆与令牌运输 */}
          <VibeCable accentHot={accentHot} coded={coded} />

          {bootRing !== null ? <PulseRing position={[0.86, 0.115, -0.34]} radius={0.82} t={bootRing} color={accent} /> : null}
          <Stream frame={frame} from={[-0.7, 1.9, 0.62]} to={[-0.72, 0.6, 0.62]} count={12} color={accentHot} speed={0.03} spread={0.07} size={0.03} arc={0.04} opacity={drop < 1 ? 0.7 : 0.25} />
          <GlowOrb position={[-0.72, 0.56, 0.64]} radius={0.045} color={accent} hot={accentHot} pulse={podOn} />
        </group>
      ) : null}

      {/* ---------------- v1：需求卡 → 编译器 → 产物货架 ---------------- */}
      {v === 1 ? (
        <group>
          {/* 传送轨 */}
          <mesh position={[0, 0.2, 0.02]} geometry={UNIT} scale={[2.5, 0.06, 0.16]} castShadow>
            <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.3, 0.3)} clearcoat={0.35} envMapIntensity={1.75} />
          </mesh>
          {[-1.05, -0.5, 0.5, 1.05].map((x) => (
            <mesh key={x} position={[x, 0.12, 0.02]} geometry={UNIT} scale={[0.1, 0.16, 0.24]}>
              <meshPhysicalMaterial color={DARK} metalness={0.9} roughness={0.3} clearcoat={0.35} envMapIntensity={1.65} />
            </mesh>
          ))}
          {Array.from({ length: 9 }, (_, i) => (
            <mesh key={i} position={[-0.8 + i * 0.2, 0.235, 0.02]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.032, 0.032, 0.14, 12]} />
              <meshPhysicalMaterial color="#3A475E" metalness={0.92} roughness={0.3} clearcoat={0.3} envMapIntensity={1.7} />
            </mesh>
          ))}

          {/* 编译器门架 */}
          <group position={[0, 0, 0]}>
            {[-0.46, 0.46].map((x) => (
              <mesh key={x} geometry={VC_GATE_POST} position={[x, 0.86, 0.04]} castShadow>
                <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.27} normalMap={pbr.aluN} normalScale={new THREE.Vector2(0.24, 0.24)} clearcoat={0.4} envMapIntensity={1.78} />
              </mesh>
            ))}
            <mesh geometry={VC_GATE_BEAM} position={[0, 1.55, 0.04]} castShadow>
              <meshPhysicalMaterial color="#101A2A" metalness={0.92} roughness={0.26} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.26, 0.26)} clearcoat={0.45} envMapIntensity={1.75} />
            </mesh>
            <mesh position={[0, 1.63, 0.04]} rotation={[0, 0, Math.PI / 2]} castShadow>
              <cylinderGeometry args={[0.07, 0.07, 0.72, 20]} />
              <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} clearcoat={0.4} envMapIntensity={1.9} />
            </mesh>
            {[-0.34, 0.34].map((x) => (
              <mesh key={x} position={[x, 1.44, 0.155]} geometry={UNIT} scale={[0.16, 0.02, 0.008]}>
                <meshBasicMaterial color={accent} transparent opacity={0.55 + gateGlow * 0.4} blending={THREE.AdditiveBlending} depthWrite={false} />
              </mesh>
            ))}
            {/* 门内扫描光幕 */}
            {scanBar.map((sb, i) =>
              sb !== null ? (
                <mesh key={i} position={[0, lerp(0.68, 1.34, sb), 0.06]} geometry={UNIT} scale={[0.8, 0.025, 0.02]}>
                  <meshBasicMaterial color={colors[i]} transparent opacity={Math.sin(sb * Math.PI) * 0.75} blending={THREE.AdditiveBlending} depthWrite={false} />
                </mesh>
              ) : null,
            )}
            {gatePulse.map((gp, i) =>
              gp !== null ? <PulseRing key={i} position={[0, 0.22, 0.04]} radius={0.55} t={gp} color={colors[i]} /> : null,
            )}
            {[0.22, 1.06].map((y) => (
              <mesh key={y} position={[0, y, 0.125]} geometry={BOLT} rotation={[Math.PI / 2, 0, 0]}>
                <meshPhysicalMaterial color={STEEL} metalness={0.95} roughness={0.3} envMapIntensity={1.8} />
              </mesh>
            ))}
          </group>

          {/* 右侧产物货架 */}
          <group position={[1.03, 0, -0.04]}>
            <mesh position={[0, 1.04, -0.06]} geometry={UNIT} scale={[0.84, 1.72, 0.08]} castShadow>
              <meshPhysicalMaterial color="#101A2A" metalness={0.9} roughness={0.3} normalMap={pbr.aluN} normalScale={new THREE.Vector2(0.24, 0.24)} clearcoat={0.4} envMapIntensity={1.7} />
            </mesh>
            {[-0.38, 0.38].map((x) => (
              <mesh key={x} position={[x, 1.0, 0.04]} geometry={UNIT} scale={[0.05, 1.56, 0.1]}>
                <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.26} clearcoat={0.4} envMapIntensity={1.78} />
              </mesh>
            ))}
            {[0.24, 1.84].map((y) => (
              <mesh key={y} position={[0, y, 0.01]} geometry={UNIT} scale={[0.9, 0.07, 0.16]} castShadow>
                <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} clearcoat={0.3} envMapIntensity={1.75} />
              </mesh>
            ))}
          </group>

          {/* 三张需求卡：队列 → 编译器 → 化作产物模块 */}
          {[0, 1, 2].map((i) => {
            const cu = cardU(i);
            const pos = cardPos(i);
            const alpha = cardAlpha(i);
            if (alpha <= 0.01) return null;
            return (
              <group key={i} position={pos} rotation={[0, 0.08, 0]} scale={0.82 + 0.18 * alpha}>
                <mesh geometry={VC_CARD} castShadow>
                  <meshPhysicalMaterial
                    color="#0E1929"
                    metalness={0.75}
                    roughness={0.24}
                    clearcoat={0.7}
                    envMapIntensity={1.6}
                    emissive={colors[i]}
                    emissiveIntensity={0.04 + 0.1 * (1 - Math.abs(cu - 0.46) * 2)}
                    transparent
                    opacity={alpha}
                  />
                </mesh>
                {/* 卡片头部类别条 */}
                <mesh position={[-0.16, 0.28, 0.03]} geometry={UNIT} scale={[0.18, 0.06, 0.012]}>
                  <meshBasicMaterial color={colors[i]} transparent opacity={alpha} />
                </mesh>
                <mesh position={[0.12, 0.28, 0.03]} geometry={UNIT} scale={[0.24, 0.03, 0.008]}>
                  <meshBasicMaterial color="#93A8C6" transparent opacity={alpha * 0.55} />
                </mesh>
                {/* 小图标：目标 / 输入 / 产出 */}
                {i === 0 ? (
                  <mesh position={[-0.16, 0.08, 0.032]} rotation={[0, 0, Math.PI / 4]}>
                    <torusGeometry args={[0.06, 0.014, 8, 24]} />
                    <meshPhysicalMaterial color={GOLD} metalness={0.95} roughness={0.22} envMapIntensity={1.9} />
                  </mesh>
                ) : null}
                {i === 1 ? (
                  <>
                    <mesh position={[-0.19, 0.08, 0.032]} geometry={UNIT} scale={[0.14, 0.026, 0.012]}>
                      <meshBasicMaterial color={accent} transparent opacity={alpha} />
                    </mesh>
                    <mesh position={[-0.11, 0.08, 0.032]} rotation={[0, 0, -Math.PI / 4]} geometry={UNIT} scale={[0.06, 0.026, 0.012]}>
                      <meshBasicMaterial color={accent} transparent opacity={alpha} />
                    </mesh>
                    <mesh position={[-0.11, 0.08, 0.032]} rotation={[0, 0, Math.PI / 4]} geometry={UNIT} scale={[0.06, 0.026, 0.012]}>
                      <meshBasicMaterial color={accent} transparent opacity={alpha} />
                    </mesh>
                  </>
                ) : null}
                {i === 2 ? (
                  <mesh position={[-0.16, 0.08, 0.032]} geometry={UNIT} scale={[0.12, 0.1, 0.014]}>
                    <meshBasicMaterial color={accentHot} transparent opacity={alpha} />
                  </mesh>
                ) : null}
                {[0.02, -0.06, -0.16, -0.24].map((y, li) => (
                  <mesh key={li} position={[lerp(-0.08, -0.02, li / 4) + (0.34 - li * 0.04) / 2, y, 0.03]} geometry={UNIT} scale={[0.34 - li * 0.04, 0.028, 0.008]}>
                    <meshBasicMaterial color={li === 0 ? accentHot : "#9BB0CE"} transparent opacity={alpha * 0.66} />
                  </mesh>
                ))}
                <mesh position={[0.24, -0.3, 0.03]} geometry={UNIT} scale={[0.05, 0.05, 0.014]}>
                  <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} envMapIntensity={1.9} />
                </mesh>
              </group>
            );
          })}

          {/* 三件产物模块：文件 / 函数 / 界面 */}
          {[0, 1, 2].map((i) => {
            const on = outOn(i);
            if (on <= 0.01) return null;
            const y = 0.55 + i * 0.44;
            return (
              <group key={`o${i}`} position={[1.0, y, 0.05]} scale={0.82 + 0.18 * on}>
                <mesh geometry={i === 0 ? VC_OUT_FILE : VC_OUT_PANEL} castShadow>
                  <meshPhysicalMaterial
                    color="#0D1728"
                    metalness={0.82}
                    roughness={0.24}
                    clearcoat={0.65}
                    envMapIntensity={1.7}
                    emissive={colors[i]}
                    emissiveIntensity={0.04 + on * 0.1}
                    transparent
                    opacity={on}
                  />
                </mesh>
                {i === 0 ? (
                  <>
                    <mesh position={[-0.15, 0.14, 0.0]} geometry={UNIT} scale={[0.16, 0.045, 0.05]}>
                      <meshPhysicalMaterial color={GOLD} metalness={0.95} roughness={0.24} envMapIntensity={1.85} />
                    </mesh>
                    {[0.04, -0.02, -0.08].map((ly, li) => (
                      <mesh key={li} position={[-0.04, ly, 0.034]} geometry={UNIT} scale={[0.3 - li * 0.05, 0.024, 0.008]}>
                        <meshBasicMaterial color={colors[0]} transparent opacity={on * 0.8} />
                      </mesh>
                    ))}
                  </>
                ) : null}
                {i === 1 ? (
                  <>
                    <mesh position={[-0.18, 0.0, 0.034]} rotation={[0, 0, 0]}>
                      <torusGeometry args={[0.075, 0.02, 8, 24]} />
                      <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} envMapIntensity={1.9} />
                    </mesh>
                    {[-0.06, 0.04, 0.12].map((ly, li) => (
                      <mesh key={li} position={[0.12, ly, 0.034]} geometry={UNIT} scale={[0.26 - li * 0.05, 0.024, 0.008]}>
                        <meshBasicMaterial color={li === 0 ? accentHot : colors[1]} transparent opacity={on * 0.85} />
                      </mesh>
                    ))}
                  </>
                ) : null}
                {i === 2 ? (
                  <>
                    <mesh position={[0, 0.14, 0.034]} geometry={UNIT} scale={[0.5, 0.045, 0.01]}>
                      <meshBasicMaterial color={colors[2]} transparent opacity={on * 0.8} />
                    </mesh>
                    {[-0.2, -0.14, -0.08].map((x, di) => (
                      <mesh key={di} position={[x, 0.14, 0.04]}>
                        <sphereGeometry args={[0.016, 10, 8]} />
                        <meshBasicMaterial color={colors[(di + 1) % 3]} />
                      </mesh>
                    ))}
                    {[0.0, -0.12].map((gy) =>
                      [-0.16, 0.04].map((gx) => (
                        <mesh key={`${gx}-${gy}`} position={[gx + 0.06, gy, 0.034]} geometry={UNIT} scale={[0.18, 0.07, 0.01]}>
                          <meshBasicMaterial color={gy === 0 ? accentHot : accent} transparent opacity={on * 0.55} />
                        </mesh>
                      )),
                    )}
                  </>
                ) : null}
              </group>
            );
          })}
          {rackDone !== null ? <PulseRing position={[1.03, 0.16, 0.0]} radius={0.72} t={rackDone} color={accentHot} /> : null}
        </group>
      ) : null}

      {/* ---------------- v2：运行 · 报错 · 修复（微距测试台） ---------------- */}
      {v === 2 ? (
        <group>
          <mesh geometry={VC_RIG_BASE} position={[0, 0.1, 0.02]} castShadow receiveShadow>
            <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.3} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.32, 0.32)} clearcoat={0.35} envMapIntensity={1.75} />
          </mesh>
          <mesh position={[0, 0.205, 0.02]} geometry={UNIT} scale={[1.36, 0.02, 0.72]}>
            <meshPhysicalMaterial color="#0B1320" metalness={0.9} roughness={0.34} normalMap={pbr.aluN} normalScale={new THREE.Vector2(0.3, 0.3)} clearcoat={0.3} envMapIntensity={1.6} />
          </mesh>
          {/* 前面板散热格栅与螺栓 */}
          {Array.from({ length: 6 }, (_, i) => (
            <mesh key={i} position={[-0.3 + i * 0.12, 0.1, 0.452]} geometry={UNIT} scale={[0.05, 0.09, 0.012]}>
              <meshBasicMaterial color="#05080F" />
            </mesh>
          ))}
          {[-0.62, 0.62].map((x) => (
            <mesh key={x} position={[x, 0.146, 0.455]} rotation={[Math.PI / 2, 0, 0]} geometry={BOLT}>
              <meshPhysicalMaterial color={STEEL} metalness={0.95} roughness={0.3} envMapIntensity={1.8} />
            </mesh>
          ))}
          {/* 导轨 */}
          {[-0.12, 0.26].map((z) => (
            <mesh key={z} position={[0, 0.235, z]} geometry={UNIT} scale={[1.36, 0.045, 0.05]}>
              <meshPhysicalMaterial color={GOLD} metalness={0.94} roughness={0.26} clearcoat={0.3} envMapIntensity={1.85} />
            </mesh>
          ))}

          {/* 代码运行匣 */}
          <group position={[lerp(-0.98, 0.0, cartIn), 0.31, 0.08]}>
            <mesh geometry={VC_CART} castShadow>
              <meshPhysicalMaterial
                color="#132033"
                metalness={0.84}
                roughness={0.24}
                clearcoat={0.65}
                envMapIntensity={1.7}
                emissive={errOn > 0.2 ? "#FF6B7A" : accent}
                emissiveIntensity={0.03 + errOn * 0.05 + passOn * 0.1}
              />
            </mesh>
            {/* 顶面：两条正常代码行 + 一条待修复的报错行 */}
            {[-0.12, -0.03].map((z, i) => (
              <mesh key={i} position={[-0.06, 0.062, z]} geometry={UNIT} scale={[0.3, 0.012, 0.028]}>
                <meshBasicMaterial color={accent} transparent opacity={0.55 + passOn * 0.35} />
              </mesh>
            ))}
            <mesh position={[-0.06, 0.062, 0.1]} geometry={UNIT} scale={[0.3, 0.012, 0.034]}>
              <meshBasicMaterial color="#FF6B7A" transparent opacity={0.8 * (1 - patchPlaced * 0.85)} />
            </mesh>
            {/* 补丁条：由龙门压合后留在运行匣上 */}
            {patchPlaced > 0.01 ? (
              <mesh geometry={VC_PATCH} position={[0.0, 0.07, 0.1]}>
                <meshStandardMaterial color={accent2} emissive={accent2} emissiveIntensity={0.2 + patchPlaced * 0.45} metalness={0.5} roughness={0.26} />
              </mesh>
            ) : null}
            {/* 侧边金手指与卡扣 */}
            {[-0.17, 0.17].map((x) => (
              <mesh key={x} position={[x, 0.062, -0.12]} geometry={UNIT} scale={[0.05, 0.016, 0.14]}>
                <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} envMapIntensity={1.9} />
              </mesh>
            ))}
          </group>

          {/* 龙门补丁机构 */}
          {[-0.52, 0.52].map((x) => (
            <mesh key={x} geometry={VC_GANTRY_POST} position={[x, 0.72, -0.12]} castShadow>
              <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.27} normalMap={pbr.aluN} normalScale={new THREE.Vector2(0.24, 0.24)} clearcoat={0.4} envMapIntensity={1.78} />
            </mesh>
          ))}
          <mesh geometry={VC_GANTRY_BEAM} position={[0, 1.26, -0.12]} castShadow>
            <meshPhysicalMaterial color="#101A2A" metalness={0.92} roughness={0.26} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.26, 0.26)} clearcoat={0.45} envMapIntensity={1.75} />
          </mesh>
          <group position={[carX, 0, 0.08]}>
            <mesh position={[0, 1.19, -0.18]} geometry={UNIT} scale={[0.16, 0.11, 0.14]} castShadow>
              <meshPhysicalMaterial color={GOLD} metalness={0.95} roughness={0.24} clearcoat={0.35} envMapIntensity={1.85} />
            </mesh>
            <mesh position={[0, 1.12 - plunger * 0.56, 0.0]} geometry={UNIT} scale={[0.055, 0.26, 0.055]}>
              <meshPhysicalMaterial color="#C8D3E4" metalness={0.97} roughness={0.2} clearcoat={0.4} envMapIntensity={1.9} />
            </mesh>
            <group position={[0, 0.99 - plunger * 0.56, 0.0]}>
              {[-0.09, 0.09].map((x) => (
                <mesh key={x} position={[x, 0, 0]} geometry={UNIT} scale={[0.035, 0.1, 0.07]}>
                  <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.26} envMapIntensity={1.8} />
                </mesh>
              ))}
              {patchPlaced < 0.5 ? (
                <mesh geometry={VC_PATCH} position={[0, -0.03, 0.02]}>
                  <meshStandardMaterial color={accent2} emissive={accent2} emissiveIntensity={0.2 + patchOn * 0.5} metalness={0.5} roughness={0.26} />
                </mesh>
              ) : null}
            </group>
          </group>

          {/* 状态灯塔：红 → 琥珀 → 绿，一次性切换 */}
          <group position={[0.72, 0.2, -0.16]}>
            <mesh position={[0, 0.06, 0]} geometry={UNIT} scale={[0.16, 0.12, 0.16]}>
              <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} clearcoat={0.35} envMapIntensity={1.75} />
            </mesh>
            <mesh position={[0, 0.3, 0]}>
              <cylinderGeometry args={[0.03, 0.035, 0.4, 16]} />
              <meshPhysicalMaterial color={DARK} metalness={0.9} roughness={0.26} clearcoat={0.4} envMapIntensity={1.7} />
            </mesh>
            {[0.8, 0.68, 0.56].map((y, i) => {
              const lv = i === 0 ? seg(p, 0.28, 0.36) * (1 - seg(p, 0.54, 0.62)) : i === 1 ? seg(p, 0.54, 0.62) * (1 - seg(p, 0.76, 0.84)) : seg(p, 0.78, 0.88);
              const col = i === 0 ? "#FF6B7A" : i === 1 ? "#FFB86B" : "#6FE4A0";
              return (
                <mesh key={i} position={[0, y, 0]}>
                  <cylinderGeometry args={[0.085, 0.085, 0.085, 24]} />
                  <meshStandardMaterial color={lv > 0.2 ? col : "#2A2026"} emissive={col} emissiveIntensity={0.02 + lv * 1.7} metalness={0.4} roughness={0.32} />
                </mesh>
              );
            })}
            {[-0.03, 0.03].map((x) => (
              <mesh key={x} position={[x, 0.5, 0]} geometry={UNIT} scale={[0.012, 0.02, 0.02]}>
                <meshPhysicalMaterial color={GOLD} metalness={0.95} roughness={0.22} envMapIntensity={1.85} />
              </mesh>
            ))}
          </group>

          {/* 诊断小屏：报错（红）→ 通过（绿勾） */}
          <group position={[0.44, 0.66, 0.3]} rotation={[-0.24, -0.28, 0]}>
            <mesh geometry={VC_PLATE} castShadow>
              <meshPhysicalMaterial color="#0A1424" metalness={0.35} roughness={0.42} clearcoat={0.35} envMapIntensity={1.35} emissive={errOn > 0.2 ? "#FF6B7A" : accent2} emissiveIntensity={0.012 + errOn * 0.035 + passOn * 0.04} />
            </mesh>
            {[0.06, 0.0, -0.06].map((y, i) => (
              <mesh key={i} position={[-0.02, y, 0.022]} geometry={UNIT} scale={[0.24 - i * 0.05, 0.024, 0.008]}>
                <meshBasicMaterial color="#FF8A95" transparent opacity={(errOn * 0.85 + patchOn * 0.26) * (1 - clean)} />
              </mesh>
            ))}
            <mesh position={[-0.05, 0.02, 0.024]} rotation={[0, 0, -0.75]} geometry={UNIT} scale={[0.2, 0.03, 0.008]}>
              <meshBasicMaterial color="#6FE4A0" transparent opacity={passOn} />
            </mesh>
            <mesh position={[0.05, -0.02, 0.024]} rotation={[0, 0, 0.95]} geometry={UNIT} scale={[0.11, 0.03, 0.008]}>
              <meshBasicMaterial color="#6FE4A0" transparent opacity={passOn} />
            </mesh>
          </group>

          {/* 通过后弹出的页面预览窗 */}
          {previewUp > 0.01 ? (
            <group position={[-0.3, lerp(0.36, 1.0, previewUp), -0.26]} scale={0.8 + 0.2 * previewUp}>
              <mesh geometry={VC_PREVIEW} castShadow>
                <meshPhysicalMaterial color="#0C1928" metalness={0.75} roughness={0.22} clearcoat={0.7} envMapIntensity={1.7} emissive={accent2} emissiveIntensity={0.05 + previewUp * 0.1} />
              </mesh>
              <mesh position={[0, 0.105, 0.02]} geometry={UNIT} scale={[0.3, 0.03, 0.008]}>
                <meshBasicMaterial color={accentHot} />
              </mesh>
              <mesh position={[-0.08, 0.0, 0.02]} geometry={UNIT} scale={[0.14, 0.1, 0.008]}>
                <meshBasicMaterial color={accent} transparent opacity={0.55} />
              </mesh>
              {[0.04, -0.03].map((y, i) => (
                <mesh key={i} position={[0.07, y, 0.02]} geometry={UNIT} scale={[0.12, 0.022, 0.008]}>
                  <meshBasicMaterial color={accent2} transparent opacity={0.7} />
                </mesh>
              ))}
            </group>
          ) : null}
          {okPulse !== null ? <PulseRing position={[0, 0.225, 0.08]} radius={0.62} t={okPulse} color={accent2} /> : null}
        </group>
      ) : null}

      {/* ---------------- v3：一个人的团队（俯视工作台） ---------------- */}
      {v === 3 ? (
        <group>
          <mesh geometry={VC_DESK} position={[0, 0.5, 0]} castShadow receiveShadow>
            <meshPhysicalMaterial color="#16233A" metalness={0.78} roughness={0.36} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.4, 0.4)} clearcoat={0.3} envMapIntensity={1.45} />
          </mesh>
          <mesh position={[0, 0.565, 0]} geometry={UNIT} scale={[2.14, 0.012, 1.19]}>
            <meshPhysicalMaterial color="#22314A" metalness={0.66} roughness={0.46} normalMap={pbr.aluN} normalScale={new THREE.Vector2(0.32, 0.32)} clearcoat={0.22} envMapIntensity={1.35} />
          </mesh>
          {[
            [0, -0.6],
            [0, 0.6],
          ].map(([x, z]) => (
            <mesh key={`e${z}`} position={[x, 0.574, z]} geometry={UNIT} scale={[2.16, 0.012, 0.025]}>
              <meshBasicMaterial color={accent} transparent opacity={0.3 + seg(p, 0.55, 0.85) * 0.4} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
          ))}
          {[-1.08, 1.08].map((x) => (
            <mesh key={`e${x}`} position={[x, 0.574, 0]} geometry={UNIT} scale={[0.025, 0.012, 1.2]}>
              <meshBasicMaterial color={accent} transparent opacity={0.3 + seg(p, 0.55, 0.85) * 0.4} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
          ))}
          {[-0.78, 0.78].map((x) => (
            <mesh key={x} geometry={VC_DESK_LEG} position={[x, 0.28, 0]} castShadow>
              <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.3} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.3, 0.3)} clearcoat={0.35} envMapIntensity={1.7} />
            </mesh>
          ))}
          {/* 桌沿刻度灯带 */}
          <mesh position={[0, 0.567, 0.58]} geometry={UNIT} scale={[1.9, 0.012, 0.02]}>
            <meshBasicMaterial color={accent} transparent opacity={0.35 + seg(p, 0.55, 0.85) * 0.45} blending={THREE.AdditiveBlending} depthWrite={false} />
          </mesh>

          {/* 独立工作位：键盘、鼠标、笔记本 */}
          <mesh position={[0, 0.59, 0.34]} rotation={[0, 0.06, 0]} castShadow>
            <cylinderGeometry args={[0.5, 0.52, 0.035, 48]} />
            <meshPhysicalMaterial color="#0E1826" metalness={0.8} roughness={0.36} clearcoat={0.4} envMapIntensity={1.5} />
          </mesh>
          <group position={[-0.04, 0.6, 0.36]} rotation={[0, 0.05, 0]}>
            <mesh geometry={UNIT} scale={[0.72, 0.04, 0.26]} castShadow>
              <meshPhysicalMaterial color="#172335" metalness={0.72} roughness={0.3} clearcoat={0.5} envMapIntensity={1.6} />
            </mesh>
            {Array.from({ length: 4 }, (_, r) =>
              Array.from({ length: 10 }, (_, c) => (
                <mesh key={`${r}-${c}`} position={[-0.31 + c * 0.069, 0.026, -0.085 + r * 0.056]} geometry={UNIT} scale={[0.048, 0.016, 0.042]}>
                  <meshStandardMaterial color="#26344B" metalness={0.5} roughness={0.35} emissive={accent} emissiveIntensity={0.02 + 0.1 * (r === 1 && c === 5 ? seg(p, 0.56, 0.66) : 0)} />
                </mesh>
              )),
            )}
          </group>
          <mesh position={[0.46, 0.61, 0.4]} geometry={UNIT} scale={[0.1, 0.04, 0.16]} castShadow>
            <meshPhysicalMaterial color="#1A2638" metalness={0.7} roughness={0.28} clearcoat={0.55} envMapIntensity={1.6} />
          </mesh>
          <group position={[-0.78, 0.6, 0.28]} rotation={[0, -0.12, 0]}>
            <mesh geometry={UNIT} scale={[0.26, 0.035, 0.36]} castShadow>
              <meshPhysicalMaterial color="#1C2C3F" metalness={0.5} roughness={0.36} clearcoat={0.35} envMapIntensity={1.5} />
            </mesh>
            <mesh position={[0.04, 0.03, 0.0]} rotation={[0, 0.3, Math.PI / 2]} geometry={UNIT} scale={[0.24, 0.016, 0.016]}>
              <meshPhysicalMaterial color={GOLD} metalness={0.95} roughness={0.24} envMapIntensity={1.85} />
            </mesh>
          </group>

          {/* 四个角色模块从桌外滑入就位：产品 / 设计 / 运营 / 开发 */}
          {[
            { pos: [-0.82, 0.66, -0.38], from: [-1.46, 0.66, -0.72], col: colors[0] },
            { pos: [0.82, 0.66, -0.38], from: [1.46, 0.66, -0.72], col: colors[2] },
            { pos: [-0.82, 0.66, 0.38], from: [-1.46, 0.66, 0.74], col: colors[1] },
            { pos: [0.82, 0.66, 0.38], from: [1.46, 0.66, 0.74], col: colors[2] },
          ].map((m, k) => {
            const t = seg(p, 0.08 + k * 0.1, 0.28 + k * 0.1);
            const x = lerp(m.from[0], m.pos[0], t);
            const z = lerp(m.from[2], m.pos[2], t);
            const lit = seg(p, 0.24 + k * 0.1, 0.36 + k * 0.1);
            return (
              <group key={k} position={[x, m.pos[1], z]} rotation={[0, -k * 0.12 + 0.1, 0]}>
                <mesh geometry={VC_MODULE} castShadow>
                  <meshPhysicalMaterial
                    color="#0D1726"
                    metalness={0.86}
                    roughness={0.34}
                    clearcoat={0.38}
                    envMapIntensity={1.45}
                    emissive={m.col}
                    emissiveIntensity={0.025 + lit * 0.09}
                  />
                </mesh>
                <mesh position={[0, 0.1, 0]} geometry={UNIT} scale={[0.36, 0.012, 0.32]}>
                  <meshBasicMaterial color={m.col} transparent opacity={0.05 + lit * 0.12} blending={THREE.AdditiveBlending} depthWrite={false} />
                </mesh>
                {/* 四个可区分的角色图标 */}
                {k === 0 ? (
                  <>
                    <mesh position={[-0.08, 0.12, 0]} rotation={[-Math.PI / 2, 0, 0]} geometry={UNIT} scale={[0.2, 0.24, 0.025]}>
                      <meshBasicMaterial color={accent} transparent opacity={0.3 + lit * 0.15} />
                    </mesh>
                    <mesh position={[-0.08, 0.14, -0.08]} rotation={[-Math.PI / 2, 0, 0]}>
                      <cylinderGeometry args={[0.04, 0.04, 0.03, 16]} />
                      <meshPhysicalMaterial color={GOLD} metalness={0.95} roughness={0.24} envMapIntensity={1.85} />
                    </mesh>
                  </>
                ) : null}
                {k === 1 ? (
                  <>
                    {[-0.08, 0.0, 0.08].map((px, si) => (
                      <mesh key={si} position={[px, 0.12 + si * 0.012, -0.04 + si * 0.05]} rotation={[0, 0, 0.35]} geometry={UNIT} scale={[0.04, 0.04, 0.2]}>
                        <meshStandardMaterial color={[accent, accent2, GOLD][si]} emissive={[accent, accent2, GOLD][si]} emissiveIntensity={0.06 + lit * 0.18} metalness={0.55} roughness={0.32} />
                      </mesh>
                    ))}
                  </>
                ) : null}
                {k === 2 ? (
                  <>
                    {[0.13, 0.04].map((y, ci) => (
                      <mesh key={ci} position={[0.0, y, 0.0]} rotation={[Math.PI / 2, 0, 0]}>
                        <torusGeometry args={[0.1 - ci * 0.03, 0.016, 8, 28]} />
                        <meshPhysicalMaterial color={ci === 0 ? GOLD : colors[1]} metalness={0.75} roughness={0.24} clearcoat={0.5} envMapIntensity={1.8} />
                      </mesh>
                    ))}
                  </>
                ) : null}
                {k === 3 ? (
                  <>
                    <mesh position={[-0.04, 0.12, 0.0]} rotation={[-Math.PI / 2, 0, 0.1]} geometry={UNIT} scale={[0.24, 0.16, 0.03]}>
                      <meshBasicMaterial color={accent2} transparent opacity={0.42 + lit * 0.2} />
                    </mesh>
                    {[0.02, -0.02].map((z, li) => (
                      <mesh key={li} position={[0.06, 0.14, z]} geometry={UNIT} scale={[0.1, 0.012, 0.02]}>
                        <meshBasicMaterial color={accentHot} transparent opacity={lit * 0.9} />
                      </mesh>
                    ))}
                  </>
                ) : null}
                {[0, 1, 2, 3].map((bi) => {
                  const ang = (bi / 4) * Math.PI * 2 + Math.PI / 4;
                  return (
                    <mesh key={bi} position={[Math.cos(ang) * 0.18, 0.09, Math.sin(ang) * 0.18]} geometry={BOLT}>
                      <meshPhysicalMaterial color={STEEL} metalness={0.95} roughness={0.3} envMapIntensity={1.8} />
                    </mesh>
                  );
                })}
                {lit > 0.5 ? (
                  <mesh position={[0, 0.105, 0]} rotation={[Math.PI / 2, 0, 0]}>
                    <torusGeometry args={[0.3, 0.01, 6, 36]} />
                    <meshBasicMaterial color={m.col} transparent opacity={0.5} blending={THREE.AdditiveBlending} depthWrite={false} />
                  </mesh>
                ) : null}
              </group>
            );
          })}

          {/* 中央产品雏形：三层从桌心翻起并锁成小塔 */}
          {[0, 1, 2].map((i) => {
            const t = seg(p, 0.56 + i * 0.07, 0.78 + i * 0.07);
            if (t <= 0.01) return null;
            return (
              <group key={i} position={[0, lerp(0.62, 0.72 + i * 0.15, t), -0.14]} rotation={[0.16 * (1 - t), i * 0.32, 0]} scale={0.7 + 0.3 * t}>
                <mesh geometry={VC_TILE} castShadow>
                  <meshPhysicalMaterial color="#0D1726" metalness={0.84} roughness={0.26} clearcoat={0.55} envMapIntensity={1.6} emissive={colors[i]} emissiveIntensity={0.03 + t * 0.1} />
                </mesh>
                <mesh position={[0, 0.062, 0]} geometry={UNIT} scale={[0.42, 0.012, 0.34]}>
                  <meshBasicMaterial color={colors[i]} transparent opacity={0.14 + t * 0.32} blending={THREE.AdditiveBlending} depthWrite={false} />
                </mesh>
              </group>
            );
          })}
          <GlowOrb position={[0, 1.24, -0.14]} radius={0.09} color={accent} hot={accentHot} pulse={seg(p, 0.78, 0.94)} />
          <PulseRing position={[0, 0.58, -0.08]} radius={0.95} t={seg(p, 0.58, 0.9)} color={accentHot} />
        </group>
      ) : null}

      {/* ---------------- v4：审查与测试（微距 X 光闸门） ---------------- */}
      {v === 4 ? (
        <group>
          <mesh geometry={VC_CONVEYOR} position={[0, 0.32, 0]} castShadow receiveShadow>
            <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.3} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.32, 0.32)} clearcoat={0.35} envMapIntensity={1.75} />
          </mesh>
          {[-0.48, 0.48].map((x) => (
            <mesh key={x} position={[x, 0.14, 0]} geometry={UNIT} scale={[0.12, 0.2, 0.46]}>
              <meshPhysicalMaterial color={DARK} metalness={0.9} roughness={0.3} clearcoat={0.35} envMapIntensity={1.65} />
            </mesh>
          ))}
          {Array.from({ length: 6 }, (_, i) => (
            <mesh key={i} position={[-0.62 + i * 0.23, 0.435, 0]} rotation={[Math.PI / 2, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.042, 0.042, 0.48, 16]} />
              <meshPhysicalMaterial color="#3E4C63" metalness={0.93} roughness={0.28} clearcoat={0.35} envMapIntensity={1.75} />
            </mesh>
          ))}

          {/* 代价/代码箱：进入闸门 → 被取走缺陷块 → 放行 */}
          <group position={[crateX, 0.61, 0.02]}>
            <mesh geometry={VC_CRATE} castShadow>
              <meshPhysicalMaterial
                color="#101B2A"
                metalness={0.82}
                roughness={0.3}
                normalMap={pbr.aluN}
                normalScale={new THREE.Vector2(0.24, 0.24)}
                clearcoat={0.45}
                envMapIntensity={1.55}
                emissive={alert > 0.3 ? "#FF6B7A" : accent}
                emissiveIntensity={0.02 + alert * 0.045 + clean * 0.07}
              />
            </mesh>
            {/* 箱体面板缝与代码层 */}
            <mesh position={[0, 0.02, 0.183]} geometry={UNIT} scale={[0.38, 0.02, 0.01]}>
              <meshBasicMaterial color={accent} transparent opacity={0.45 + clean * 0.4} />
            </mesh>
            {[-0.08, 0.0, 0.08].map((y, i) => (
              <mesh key={i} position={[0.02 - i * 0.03, -0.07 - y * 0.4, 0.183]} geometry={UNIT} scale={[0.26 - i * 0.04, 0.018, 0.008]}>
                <meshBasicMaterial color={i === 1 ? accentHot : accent2} transparent opacity={0.55} />
              </mesh>
            ))}
            {/* 顶面接口：缺陷块被取走后留下干净的插槽 */}
            <mesh position={[0.08, 0.192, 0.06]} geometry={UNIT} scale={[0.16, 0.014, 0.16]}>
              <meshBasicMaterial color={clean > 0.4 ? accent2 : "#05080F"} transparent opacity={0.4 + clean * 0.55} />
            </mesh>
            {[0, 1, 2, 3].map((bi) => {
              const bx = bi % 2 === 0 ? -0.2 : 0.2;
              const bz = bi < 2 ? -0.15 : 0.15;
              return (
                <mesh key={bi} position={[bx, 0.192, bz]} geometry={BOLT}>
                  <meshPhysicalMaterial color={STEEL} metalness={0.95} roughness={0.3} envMapIntensity={1.8} />
                </mesh>
              );
            })}
          </group>

          {/* 缺陷块：从箱顶被夹走并移出画面 */}
          {defectScale > 0.02 ? (
            <mesh
              geometry={VC_DEFECT}
              position={[crateX + 0.08, lerp(0.83, 1.12, liftT), lerp(0.08, 0.06, liftT)]}
              rotation={[liftT * 1.1, liftT * 0.9, 0]}
              scale={0.85 + 0.35 * defectScale}
            >
              <meshStandardMaterial color="#E85A68" emissive="#FF4D6D" emissiveIntensity={0.15 + (1 - liftT * 0.7) * 0.85} metalness={0.45} roughness={0.28} />
            </mesh>
          ) : null}

          {/* 安检拱门 + 扫描条 + 警示灯 */}
          <group position={[0, 0, 0]}>
            {[-0.45, 0.45].map((x) => (
              <mesh key={x} geometry={VC_ARCH_POST} position={[x, 0.82, 0]} castShadow>
                <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.27} normalMap={pbr.aluN} normalScale={new THREE.Vector2(0.24, 0.24)} clearcoat={0.4} envMapIntensity={1.78} />
              </mesh>
            ))}
            <mesh geometry={VC_ARCH_BEAM} position={[0, 1.27, 0]} castShadow>
              <meshPhysicalMaterial color="#101A2A" metalness={0.92} roughness={0.26} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.26, 0.26)} clearcoat={0.45} envMapIntensity={1.75} />
            </mesh>
            {[-0.3, -0.1, 0.1, 0.3].map((x, i) => (
              <mesh key={i} position={[x, 1.27, 0.082]} rotation={[0, 0, 0.55]} geometry={UNIT} scale={[0.05, 0.05, 0.012]}>
                <meshBasicMaterial color="#FFB86B" transparent opacity={0.22 + alert * 0.4} />
              </mesh>
            ))}
            <mesh position={[-0.45, 0.82, 0.066]} geometry={UNIT} scale={[0.02, 0.7, 0.01]}>
              <meshBasicMaterial color={alert > 0.3 ? "#FF6B7A" : accent2} transparent opacity={0.18 + alert * 0.32 + clean * 0.36} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
            <mesh position={[0.45, 0.82, 0.066]} geometry={UNIT} scale={[0.02, 0.7, 0.01]}>
              <meshBasicMaterial color={alert > 0.3 ? "#FF6B7A" : accent2} transparent opacity={0.18 + alert * 0.32 + clean * 0.36} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
            {/* 顶部警示灯 */}
            <mesh position={[0, 1.36, 0]}>
              <sphereGeometry args={[0.04, 16, 12]} />
              <meshStandardMaterial color={alert > 0.3 ? "#E85A68" : "#5FCF92"} emissive={alert > 0.3 ? "#FF6B7A" : "#6FE4A0"} emissiveIntensity={0.1 + alert * 1.5 + clean * 1.2} metalness={0.35} roughness={0.3} />
            </mesh>
            {/* 扫描光条：一次性自上而下扫过箱体 */}
            {scanT !== null ? (
              <group>
                <mesh position={[0, lerp(1.2, 0.42, scanT), 0.02]} geometry={UNIT} scale={[0.86, 0.02, 0.02]}>
                  <meshBasicMaterial color={accentHot} transparent opacity={Math.sin(scanT * Math.PI) * 0.9} blending={THREE.AdditiveBlending} depthWrite={false} />
                </mesh>
                <mesh position={[0, lerp(1.2, 0.42, scanT), 0.02]} geometry={UNIT} scale={[0.82, 0.16, 0.01]}>
                  <meshBasicMaterial color={accent} transparent opacity={Math.sin(scanT * Math.PI) * 0.22} blending={THREE.AdditiveBlending} depthWrite={false} />
                </mesh>
              </group>
            ) : null}
            {/* 顶部伸缩夹爪 */}
            <group position={[0.08, 0, 0.06]}>
              <mesh position={[0, 1.34 - grabDown * 0.22, 0]} geometry={UNIT} scale={[0.06, 0.22 + grabDown * 0.28, 0.06]}>
                <meshPhysicalMaterial color="#8FA0B8" metalness={0.96} roughness={0.24} clearcoat={0.35} envMapIntensity={1.8} />
              </mesh>
              {[-1, 1].map((s) => (
                <mesh key={s} position={[s * (0.05 + (1 - seg(p, 0.5, 0.56)) * 0.03), 1.34 - grabDown * 0.36, 0]} rotation={[0, 0, s * 0.25]} geometry={UNIT} scale={[0.03, 0.12, 0.06]}>
                  <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.26} envMapIntensity={1.8} />
                </mesh>
              ))}
            </group>

            {/* 检查清单平板 */}
            <group position={[0.45, 0.62, 0.14]} rotation={[0, 0.16, 0]}>
              <mesh geometry={VC_TABLET} castShadow>
                <meshPhysicalMaterial color="#0B1524" metalness={0.84} roughness={0.24} clearcoat={0.6} envMapIntensity={1.7} emissive={accent2} emissiveIntensity={0.05 + clean * 0.14} />
              </mesh>
              <mesh position={[0, 0.12, 0.02]} geometry={UNIT} scale={[0.16, 0.022, 0.008]}>
                <meshBasicMaterial color={accent} transparent opacity={0.75} />
              </mesh>
              {[0, 1, 2].map((i) => {
                const tick = seg(p, 0.62 + i * 0.07, 0.72 + i * 0.07);
                return (
                  <group key={i} position={[-0.04, 0.05 - i * 0.07, 0.022]}>
                    <mesh geometry={UNIT} scale={[0.07, 0.07, 0.012]}>
                      <meshBasicMaterial color={tick > 0.4 ? accent2 : "#33445C"} transparent opacity={0.5 + tick * 0.5} />
                    </mesh>
                    <mesh position={[0.11, 0, 0]} geometry={UNIT} scale={[0.1, 0.022, 0.008]}>
                      <meshBasicMaterial color="#9BB0CE" transparent opacity={0.5 + tick * 0.3} />
                    </mesh>
                    {tick > 0.2 ? (
                      <mesh position={[0.005, -0.005, 0.012]} rotation={[0, 0, -0.75]} geometry={UNIT} scale={[0.06, 0.018, 0.008]}>
                        <meshBasicMaterial color="#06121C" transparent opacity={tick} />
                      </mesh>
                    ) : null}
                  </group>
                );
              })}
            </group>
            <PulseRing position={[0, 0.16, 0.02]} radius={0.66} t={eventT(p, 0.84, 0.16) ?? 0} color={accent2} />
          </group>
        </group>
      ) : null}

      {/* ---------------- v5：发布与启动（英雄收束镜头） ---------------- */}
      {v === 5 ? (
        <group>
          {/* 实体发射钮 */}
          <group position={[-0.4, 0.1, 0.24]}>
            <mesh geometry={VC_BUTTON} position={[0, 0.08, 0]} castShadow receiveShadow>
              <meshPhysicalMaterial color="#3A475E" metalness={0.94} roughness={0.28} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.3, 0.3)} clearcoat={0.35} envMapIntensity={1.75} />
            </mesh>
            <mesh position={[0, 0.17 - press * 0.07, 0]} castShadow>
              <cylinderGeometry args={[0.2, 0.22, 0.07, 32]} />
              <meshPhysicalMaterial color="#2A1D36" metalness={0.75} roughness={0.24} clearcoat={0.7} envMapIntensity={1.65} emissive={accent} emissiveIntensity={0.12 + press * 0.45} />
            </mesh>
            <mesh position={[0, 0.208 - press * 0.07, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.15, 0.016, 8, 40]} />
              <meshBasicMaterial color={accentHot} transparent opacity={0.45 + press * 0.5} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
            {[0, 1, 2, 3].map((bi) => {
              const ang = (bi / 4) * Math.PI * 2 + Math.PI / 4;
              return (
                <mesh key={bi} position={[Math.cos(ang) * 0.24, 0.165, Math.sin(ang) * 0.24]} geometry={BOLT}>
                  <meshPhysicalMaterial color={STEEL} metalness={0.95} roughness={0.3} envMapIntensity={1.8} />
                </mesh>
              );
            })}
          </group>

          {/* 提示气泡：下降到按钮并按下 */}
          <group position={[-0.4, bubbleY, 0.24]} rotation={[0, 0.22, 0]}>
            <mesh geometry={VC_BUBBLE} castShadow>
              <meshPhysicalMaterial color="#141428" metalness={0.72} roughness={0.24} clearcoat={0.7} envMapIntensity={1.6} emissive={accent} emissiveIntensity={0.09 + press * 0.12} />
            </mesh>
            {[-0.1, 0.02, -0.16].map((y, i) => (
              <mesh key={i} position={[i === 2 ? -0.08 + (0.36 - i * 0.1) / 2 : -0.16 + (0.5 - i * 0.12) / 2, y, 0.074]} geometry={UNIT} scale={[0.5 - i * 0.12, 0.034, 0.01]}>
                <meshBasicMaterial color={i === 0 ? accentHot : accent} transparent opacity={0.55} />
              </mesh>
            ))}
            <mesh position={[-0.2, -0.3, 0]} rotation={[0, 0, Math.PI / 4]} geometry={UNIT} scale={[0.12, 0.12, 0.12]}>
              <meshPhysicalMaterial color="#141428" metalness={0.72} roughness={0.24} clearcoat={0.7} envMapIntensity={1.6} emissive={accent} emissiveIntensity={0.09} />
            </mesh>
          </group>
          {firePulse !== null ? <PulseRing position={[-0.4, 0.17, 0.24]} radius={0.62} t={firePulse} color={accentHot} /> : null}

          {/* 产物塔：四层依次升空锁定 */}
          {[0, 1, 2, 3].map((i) => {
            const t = towerOn(i);
            const x = 0.64;
            const y = lerp(0.18 + i * 0.005, 0.3 + i * 0.19, t);
            return (
              <group key={i} position={[x + (1 - t) * (i % 2 === 0 ? -0.32 : 0.32), y, -0.24]} rotation={[0, (1 - t) * 0.5 + i * 0.08, 0]} scale={0.7 + 0.3 * t}>
                <mesh geometry={VC_TOWER_TILE} castShadow>
                  <meshPhysicalMaterial
                    color="#0C1624"
                    metalness={0.85}
                    roughness={0.28}
                    clearcoat={0.5}
                    envMapIntensity={1.55}
                    emissive={colors[i % 3]}
                    emissiveIntensity={0.025 + t * 0.09}
                  />
                </mesh>
                <mesh position={[-0.2, 0, 0.236]} geometry={UNIT} scale={[0.14, 0.05, 0.008]}>
                  <meshBasicMaterial color={colors[i % 3]} transparent opacity={0.2 + t * 0.35} />
                </mesh>
                <mesh position={[0.14, 0, 0.236]} geometry={UNIT} scale={[0.16, 0.022, 0.008]}>
                  <meshBasicMaterial color="#9BB0CE" transparent opacity={t * 0.55} />
                </mesh>
              </group>
            );
          })}
          <GlowOrb position={[0.64, 1.0, -0.24]} radius={0.065} color={accent} hot={accentHot} pulse={towerOn(3)} />
          <Beam from={[-0.4, 0.34, 0.24]} to={[0.64, 0.82, -0.18]} rTop={0.02} rBottom={0.07} color={accent} opacity={press * 0.11} segments={16} />
          <PulseRing position={[0.64, 0.16, -0.24]} radius={0.85} t={seg(p, 0.52, 0.86)} color={accent} />
        </group>
      ) : null}

      <Dust frame={frame} count={48} radius={2.9} yTop={3.2} yBottom={-0.1} color={accentHot} size={0.016} opacity={0.32} />
    </ThreeStage>
  );
};

/* v0 专用：线缆与沿曲线移动的提示令牌 */
const VibeCable: React.FC<{ accentHot: string; coded: number }> = ({ accentHot, coded }) => {
  const curve = useMemo(
    () =>
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.48, 0.34, 0.56),
        new THREE.Vector3(-0.26, 0.13, 0.62),
        new THREE.Vector3(0.18, 0.13, 0.36),
        new THREE.Vector3(0.5, 0.22, 0.04),
      ]),
    [],
  );
  const geo = useMemo(() => new THREE.TubeGeometry(curve, 32, 0.032, 8, false), [curve]);
  return (
    <group>
      <mesh geometry={geo} castShadow>
        <meshPhysicalMaterial color="#0B1019" metalness={0.4} roughness={0.52} clearcoat={0.3} envMapIntensity={1.25} />
      </mesh>
      {/* 线缆卡箍 */}
      {[0.18, 0.72].map((t) => {
        const pt = curve.getPointAt(t);
        return (
          <mesh key={t} position={[pt.x, pt.y + 0.01, pt.z]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.042, 0.012, 6, 20]} />
            <meshPhysicalMaterial color={GOLD} metalness={0.95} roughness={0.24} envMapIntensity={1.85} />
          </mesh>
        );
      })}
      {/* 三枚提示令牌：按 p 一次性沿曲线送入代码屏 */}
      {[0, 1, 2].map((k) => {
        const tt = (coded - k * 0.18) / 0.55;
        if (tt <= 0 || tt >= 1) return null;
        const e = ease(tt);
        const pt = curve.getPointAt(e);
        const s = Math.sin(Math.min(1, tt * 1.15) * Math.PI);
        return (
          <mesh key={k} geometry={VC_TOKEN} position={[pt.x, pt.y + 0.05, pt.z]} rotation={[0.4, e * 2.2 + k, 0.3]} scale={0.6 + 0.5 * s}>
            <meshStandardMaterial color={accentHot} emissive={accentHot} emissiveIntensity={1.5} metalness={0.5} roughness={0.26} />
          </mesh>
        );
      })}
    </group>
  );
};

/* ================================================================== */
/* EP.13 · Humanoid：AI 长出身体，走进真实世界                           */
/* 六幕：进厂上岗 → 推门用工具 → 力控抓蛋（微距）→ 大脑小脑 → 仿真训练场（俯视）→ 成本与家 */
/* ================================================================== */

const RB_TORSO = new RoundedBoxGeometry(0.68, 0.62, 0.38, 4, 0.11);
const RB_HEAD = new RoundedBoxGeometry(0.34, 0.27, 0.32, 4, 0.1);
const RB_PELVIS = new RoundedBoxGeometry(0.5, 0.2, 0.28, 3, 0.07);
const RB_THIGH = new RoundedBoxGeometry(0.18, 0.42, 0.2, 3, 0.07);
const RB_SHIN = new RoundedBoxGeometry(0.15, 0.42, 0.17, 3, 0.06);
const RB_FOOT = new RoundedBoxGeometry(0.23, 0.11, 0.38, 3, 0.045);
const RB_UPPER = new RoundedBoxGeometry(0.13, 0.38, 0.15, 3, 0.05);
const RB_FORE = new RoundedBoxGeometry(0.12, 0.36, 0.14, 3, 0.045);
const RB_HAND = new RoundedBoxGeometry(0.13, 0.17, 0.1, 3, 0.035);
const RB_CHEST = new RoundedBoxGeometry(0.44, 0.34, 0.06, 3, 0.03);
const RB_PACK = new RoundedBoxGeometry(0.46, 0.42, 0.12, 3, 0.04);
const RB_RIG_BASE = new RoundedBoxGeometry(1.36, 0.18, 0.82, 4, 0.04);
const RB_COLUMN = new RoundedBoxGeometry(0.28, 0.9, 0.28, 3, 0.04);
const RB_FOREARM_RIG = new RoundedBoxGeometry(0.17, 0.8, 0.18, 3, 0.05);
const RB_PALM = new RoundedBoxGeometry(0.3, 0.2, 0.13, 4, 0.05);
const RB_FINGER = new RoundedBoxGeometry(0.056, 0.1, 0.06, 2, 0.02);
const RB_FINGER2 = new RoundedBoxGeometry(0.05, 0.085, 0.055, 2, 0.02);
const RB_EGG = new THREE.SphereGeometry(0.13, 32, 24);
const RB_GAUGE = new RoundedBoxGeometry(0.34, 0.34, 0.04, 3, 0.04);
const RB_RACK = new RoundedBoxGeometry(0.72, 1.5, 0.34, 4, 0.045);
const RB_RACK_DOOR = new RoundedBoxGeometry(0.64, 1.34, 0.045, 3, 0.03);
const RB_RACK_MOD = new RoundedBoxGeometry(0.56, 0.44, 0.12, 3, 0.035);
const RB_DOOR_LEAF = new RoundedBoxGeometry(0.68, 1.58, 0.055, 3, 0.025);
const RB_DOOR_POST = new RoundedBoxGeometry(0.11, 1.78, 0.16, 3, 0.025);
const RB_DOOR_BEAM = new RoundedBoxGeometry(1.0, 0.13, 0.2, 3, 0.03);
const RB_TABLE = new RoundedBoxGeometry(0.5, 0.68, 0.44, 3, 0.04);
const RB_TABLE_TOP = new RoundedBoxGeometry(0.66, 0.06, 0.54, 3, 0.025);
const RB_CARGO = new RoundedBoxGeometry(0.36, 0.34, 0.34, 3, 0.045);
const RB_SIM_TORSO = new RoundedBoxGeometry(0.6, 0.6, 0.4, 3, 0.1);
const RB_SIM_HEAD = new RoundedBoxGeometry(0.34, 0.28, 0.3, 3, 0.09);
const RB_POD = new RoundedBoxGeometry(0.72, 0.24, 0.46, 3, 0.05);
const RB_HOME_POST = new RoundedBoxGeometry(0.09, 1.26, 0.1, 2, 0.02);
const RB_HOME_ROOF = new RoundedBoxGeometry(0.52, 0.09, 0.14, 2, 0.025);

/* 人形机器人本体：可复用，姿态全部由外部 p 驱动 */
const RobotBody: React.FC<{
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
  headYaw?: number;
  headTilt?: number;
  armL?: [number, number, number];
  armR?: [number, number, number];
  elbowL?: number;
  elbowR?: number;
  core?: number;
  visor?: number;
  accent: string;
  accentHot: string;
}> = ({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
  headYaw = 0,
  headTilt = 0,
  armL = [0, 0, -0.1],
  armR = [0, 0, 0.1],
  elbowL = 0.15,
  elbowR = 0.15,
  core = 0.5,
  visor = 0.8,
  accent,
  accentHot,
}) => {
  const pbr = usePbr();
  const shell = (
    <meshPhysicalMaterial
      color="#B9B9B4"
      metalness={0.42}
      roughness={0.32}
      roughnessMap={pbr.aluR}
      normalMap={pbr.aluN}
      normalScale={new THREE.Vector2(0.16, 0.16)}
      clearcoat={0.58}
      clearcoatRoughness={0.22}
      envMapIntensity={1.3}
    />
  );
  const dark = <meshPhysicalMaterial color="#131C2A" metalness={0.95} roughness={0.27} clearcoat={0.42} envMapIntensity={1.72} />;
  const arm = (side: number, rot: [number, number, number], elbow: number) => (
    <group position={[side * 0.44, 1.88, 0]} rotation={rot}>
      <mesh>
        <sphereGeometry args={[0.115, 22, 16]} />
        {dark}
      </mesh>
      <mesh position={[0, -0.24, 0]} geometry={RB_UPPER} castShadow>
        {shell}
      </mesh>
      <mesh position={[side * 0.072, -0.16, 0]} geometry={UNIT} scale={[0.015, 0.16, 0.03]}>
        <meshBasicMaterial color={accent} transparent opacity={0.35 + core * 0.35} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      <group position={[0, -0.46, 0]} rotation={[-elbow, 0, 0]}>
        <mesh>
          <sphereGeometry args={[0.088, 20, 14]} />
          {dark}
        </mesh>
        <mesh position={[0, -0.2, 0]} geometry={RB_FORE} castShadow>
          {shell}
        </mesh>
        <mesh position={[0, -0.395, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.07, 0.012, 6, 24]} />
          <meshPhysicalMaterial color={GOLD} metalness={0.95} roughness={0.22} envMapIntensity={1.85} />
        </mesh>
        <group position={[0, -0.5, 0]}>
          <mesh geometry={RB_HAND} castShadow>
            {shell}
          </mesh>
          {[-0.04, 0, 0.04].map((x) => (
            <mesh key={x} position={[x, -0.1, 0.01]} geometry={UNIT} scale={[0.026, 0.075, 0.07]}>
              <meshPhysicalMaterial color="#2C3A4E" metalness={0.85} roughness={0.3} clearcoat={0.3} envMapIntensity={1.6} />
            </mesh>
          ))}
          <mesh position={[side * -0.075, -0.02, 0.01]} rotation={[0, 0, side * 0.5]} geometry={UNIT} scale={[0.035, 0.08, 0.055]}>
            <meshPhysicalMaterial color="#2C3A4E" metalness={0.85} roughness={0.3} clearcoat={0.3} envMapIntensity={1.6} />
          </mesh>
        </group>
      </group>
    </group>
  );
  return (
    <group position={position} rotation={rotation} scale={scale}>
      {/* 双腿 */}
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 0.21, 0, 0]}>
          <mesh position={[0, 0.055, 0.05]} geometry={RB_FOOT} castShadow>
            {dark}
          </mesh>
          <mesh position={[0, 0.14, 0.0]} geometry={UNIT} scale={[0.15, 0.08, 0.15]}>
            {dark}
          </mesh>
          <mesh position={[0, 0.37, 0]} geometry={RB_SHIN} castShadow>
            {shell}
          </mesh>
          <mesh position={[0, 0.35, 0.085]} geometry={UNIT} scale={[0.075, 0.3, 0.02]}>
            {dark}
          </mesh>
          <mesh position={[0, 0.5, 0.02]} geometry={UNIT} scale={[0.13, 0.02, 0.02]}>
            <meshBasicMaterial color={side < 0 ? accent : accentHot} transparent opacity={0.5 + core * 0.3} blending={THREE.AdditiveBlending} depthWrite={false} />
          </mesh>
          <mesh position={[0, 0.62, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.095, 0.095, 0.2, 24]} />
            {dark}
          </mesh>
          <mesh position={[0, 0.62, 0]} rotation={[0, 0, Math.PI / 2]}>
            <torusGeometry args={[0.1, 0.012, 6, 24]} />
            <meshBasicMaterial color={accent} transparent opacity={0.35 + core * 0.4} blending={THREE.AdditiveBlending} depthWrite={false} />
          </mesh>
          <mesh position={[0, 0.86, 0]} geometry={RB_THIGH} castShadow>
            {shell}
          </mesh>
          <mesh position={[side * 0.095, 0.86, 0]} geometry={UNIT} scale={[0.02, 0.34, 0.06]}>
            {dark}
          </mesh>
          <mesh position={[side * 0.107, 0.86, 0]} geometry={UNIT} scale={[0.008, 0.2, 0.018]}>
            <meshBasicMaterial color={accent} transparent opacity={0.4 + core * 0.35} blending={THREE.AdditiveBlending} depthWrite={false} />
          </mesh>
          <mesh position={[0, 1.1, 0]}>
            <sphereGeometry args={[0.105, 22, 16]} />
            {dark}
          </mesh>
        </group>
      ))}
      {/* 骨盆与腰 */}
      <mesh position={[0, 1.16, 0]} geometry={RB_PELVIS} castShadow>
        {dark}
      </mesh>
      <mesh position={[0, 1.3, 0]}>
        <cylinderGeometry args={[0.13, 0.155, 0.14, 24]} />
        {dark}
      </mesh>
      <mesh position={[0, 1.31, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.135, 0.014, 8, 32]} />
        <meshBasicMaterial color={accent} transparent opacity={0.3 + core * 0.45} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      {/* 躯干 */}
      <mesh position={[0, 1.62, 0]} geometry={RB_TORSO} castShadow>
        {shell}
      </mesh>
      <mesh position={[0, 1.66, 0.175]} geometry={RB_CHEST}>
        {dark}
      </mesh>
      <mesh position={[0, 1.5, 0.203]} geometry={UNIT} scale={[0.3, 0.018, 0.012]}>
        <meshBasicMaterial color={accent} transparent opacity={0.45 + core * 0.5} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      {[-0.255, 0.255].map((x) => (
        <mesh key={`seam${x}`} position={[x, 1.62, 0.182]} geometry={UNIT} scale={[0.016, 0.42, 0.012]}>
          {dark}
        </mesh>
      ))}
      <mesh position={[0, 1.355, 0.183]} geometry={UNIT} scale={[0.52, 0.024, 0.016]}>
        {dark}
      </mesh>
      <mesh position={[0, 1.9, 0.17]} geometry={UNIT} scale={[0.4, 0.03, 0.03]}>
        <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} clearcoat={0.35} envMapIntensity={1.7} />
      </mesh>
      {[-0.26, 0.26].map((x) => (
        <mesh key={x} position={[x, 1.84, 0.06]} geometry={BOLT} rotation={[Math.PI / 2, 0, 0]}>
          <meshPhysicalMaterial color={GOLD} metalness={0.95} roughness={0.24} envMapIntensity={1.85} />
        </mesh>
      ))}
      <mesh position={[0, 1.62, -0.22]} geometry={RB_PACK} castShadow>
        {dark}
      </mesh>
      {[-0.14, 0, 0.14].map((x) => (
        <mesh key={x} position={[x, 1.62, -0.285]} geometry={UNIT} scale={[0.04, 0.3, 0.02]}>
          <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} clearcoat={0.35} envMapIntensity={1.75} />
        </mesh>
      ))}
      <GlowOrb position={[0, 1.68, 0.21]} radius={0.075} color={accent} hot={accentHot} pulse={core} />
      {/* 双臂与肩甲 */}
      {arm(-1, armL, elbowL)}
      {arm(1, armR, elbowR)}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.43, 1.9, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.13, 0.13, 0.06, 24]} />
          <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.27} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.22, 0.22)} clearcoat={0.4} envMapIntensity={1.78} />
        </mesh>
      ))}
      {/* 颈与头 */}
      <mesh position={[0, 1.99, 0]}>
        <cylinderGeometry args={[0.07, 0.085, 0.12, 20]} />
        {dark}
      </mesh>
      <group position={[0, 2.22, 0]} rotation={[headTilt, headYaw, 0]}>
        <mesh geometry={RB_HEAD} castShadow>
          {shell}
        </mesh>
        <mesh position={[0, 0.015, 0.162]} geometry={UNIT} scale={[0.28, 0.1, 0.025]}>
          <meshPhysicalMaterial color="#050A14" metalness={0.75} roughness={0.16} clearcoat={0.8} envMapIntensity={1.7} />
        </mesh>
        <mesh position={[0, 0.015, 0.178]} geometry={UNIT} scale={[0.22, 0.034, 0.012]}>
          <meshBasicMaterial color={accentHot} transparent opacity={0.15 + visor * 0.85} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
        <mesh position={[0, 0.015, 0.172]} geometry={UNIT} scale={[0.3, 0.13, 0.01]}>
          <meshBasicMaterial color={accent} transparent opacity={0.1 + visor * 0.32} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
        {[-0.18, 0.18].map((x) => (
          <mesh key={x} position={[x, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.06, 0.06, 0.05, 20]} />
            {dark}
          </mesh>
        ))}
        <mesh position={[0, 0.125, -0.04]} geometry={UNIT} scale={[0.16, 0.03, 0.12]}>
          {dark}
        </mesh>
        <mesh position={[0, 0.148, -0.04]}>
          <sphereGeometry args={[0.022, 12, 8]} />
          <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.4 + visor * 1.8} metalness={0.3} roughness={0.3} />
        </mesh>
      </group>
    </group>
  );
};

/* 六幕机位：全景建立 / 中景跟随 / 微距力控 / 中景机柜 / 俯视训练场 / 低机位英雄 */
const robotCam = (v: number, p: number): Cam => {
  switch (v) {
    case 0: {
      const k = ease(p);
      return orbitCam(-0.42 + k * 0.28, 10.0 - k * 0.55, 2.55 - k * 0.3, [0.14, 1.28, 0], 42);
    }
    case 1: {
      const k = ease(p);
      return orbitCam(-0.2 + k * 0.24, 6.95 - k * 0.3, 1.95 - k * 0.08, [0.04, 1.66, 0], 40);
    }
    case 2: {
      const k = ease(p);
      return orbitCam(-0.3 + k * 0.2, 4.85, 1.32, [0.02, 0.86, 0.06], 35, 0.105);
    }
    case 3: {
      const k = ease(p);
      return orbitCam(-0.3 + k * 0.28, 9.4 - k * 0.45, 2.3 - k * 0.12, [0, 1.3, 0], 43);
    }
    case 4: {
      const k = ease(p);
      const a = 0.56 + k * 0.16;
      const r = 3.9;
      return { pos: [Math.sin(a) * r, 8.0 - k * 0.4, Math.cos(a) * r], look: [0, -0.36, 0.02], fov: 40 };
    }
    default: {
      const k = ease(p);
      return orbitCam(0.42 - k * 0.3, 9.9 - k * 0.5, 1.62, [0.02, 1.27, 0], 42);
    }
  }
};

export const RobotScene: React.FC<SceneProps> = ({ frame, dur, v, accent, accentHot, accent2 }) => {
  const p = clamp01(frame / (dur - 1));
  const cam = robotCam(v, p);
  const pbr = usePbr();

  /* v0：上电苏醒 → 转头看向货箱 → 伸手抓取 → 抬起 */
  const boot = seg(p, 0.08, 0.32);
  const visor = seg(p, 0.16, 0.38);
  const headYaw0 = lerp(0.42, -0.34, seg(p, 0.34, 0.6));
  const reach = seg(p, 0.46, 0.78);
  const lift = seg(p, 0.8, 0.94);
  const armR0: [number, number, number] = [lerp(-0.05, -0.82, reach), 0, lerp(0.1, 0.34, reach)];
  const elbowR0 = lerp(0.12, 0.5, reach);
  const wakeRing = eventT(p, 0.1, 0.24);

  /* v1：抬手压下门把手 → 门被推开透出暖光 */
  const handleReach = seg(p, 0.12, 0.34);
  const press = seg(p, 0.34, 0.5);
  const doorOpen = seg(p, 0.54, 0.82);
  const armL1: [number, number, number] = [lerp(-0.05, 0.24, handleReach), 0, lerp(-0.1, 0.14, handleReach)];
  const elbowL1 = lerp(0.15, 0.06, handleReach);
  const headYaw1 = lerp(0.0, 0.32, seg(p, 0.1, 0.32));

  /* v2：机械手张开下降 → 合拢包住鸡蛋 → 力度表进入安全区 */
  const handDrop = seg(p, 0.24, 0.42);
  const curl = seg(p, 0.42, 0.68);
  const force = seg(p, 0.42, 0.66);
  const safeOk = seg(p, 0.64, 0.78);
  const scanT = eventT(p, 0.06, 0.22);

  /* v3：机柜滑开 → 大脑模块点亮 → 小脑陀螺找平 → 机械臂挥手示意 */
  const rackOpen = seg(p, 0.1, 0.28);
  const brainOn = seg(p, 0.26, 0.42);
  const gyroOn = seg(p, 0.4, 0.58);
  const gyroSettle = seg(p, 0.42, 0.64);
  const raise = seg(p, 0.6, 0.76);
  const waveEnv = seg(p, 0.72, 0.78) * (1 - seg(p, 0.88, 0.96));
  const wave = Math.sin((p - 0.72) * 34) * 0.24 * waveEnv;
  const armR3: [number, number, number] = [lerp(-0.05, -0.3, raise), 0, lerp(0.12, 2.2, raise)];
  const elbowR3 = lerp(0.15, 1.05, raise) + wave;
  const headYaw3 = lerp(0.32, -0.06, seg(p, 0.26, 0.56));
  const visionBeam = eventT(p, 0.32, 0.2);
  const actionBeam = eventT(p, 0.66, 0.2);

  /* v4：仿真机器人沿路径穿过路点，遥操作主手同步牵引 */
  const botT = ease(clamp01((p - 0.06) / 0.8));
  const goalReached = seg(botT, 0.9, 1);
  const goalPulse = eventT(p, 0.82, 0.16);
  const stride = Math.sin(botT * Math.PI * 9) * 0.55 * (1 - goalReached);

  /* v5：三组执行器成本条下调 → 家门轮廓亮起 → 机器人转向家门 */
  const homeOn = seg(p, 0.66, 0.88);
  const headYaw5 = lerp(-0.32, 0.44, seg(p, 0.58, 0.82));
  const armR5: [number, number, number] = [-0.06, 0, lerp(0.1, 0.42, seg(p, 0.64, 0.86))];
  const doorPulse = eventT(p, 0.76, 0.18);
  const costT = (k: number) => seg(p, 0.1 + k * 0.13, 0.3 + k * 0.13);

  /* v4 仿真路径与中继点 */
  const simCurve = useMemo(
    () =>
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-1.16, 0.14, 0.62),
        new THREE.Vector3(-0.72, 0.14, 0.78),
        new THREE.Vector3(-0.2, 0.14, 0.46),
        new THREE.Vector3(0.24, 0.14, 0.08),
        new THREE.Vector3(0.68, 0.14, -0.28),
        new THREE.Vector3(1.04, 0.14, -0.62),
      ]),
    [],
  );
  const botPos = simCurve.getPointAt(botT);
  const botTan = simCurve.getTangentAt(botT);
  const botYaw = Math.atan2(botTan.x, botTan.z);
  const WAYPOINTS = [0.18, 0.36, 0.54, 0.72, 0.9].map((t) => simCurve.getPointAt(t));

  const vlaCables = useMemo(() => {
    const a = new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.5, 1.62, 0.0),
        new THREE.Vector3(-0.3, 1.9, 0.08),
        new THREE.Vector3(0.05, 2.12, 0.14),
        new THREE.Vector3(0.36, 2.2, 0.12),
      ]),
      24,
      0.03,
      8,
      false,
    );
    const b = new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.58, 0.46, -0.02),
        new THREE.Vector3(-0.2, 0.28, 0.06),
        new THREE.Vector3(0.18, 0.36, 0.1),
        new THREE.Vector3(0.4, 0.9, 0.06),
      ]),
      24,
      0.032,
      8,
      false,
    );
    return [a, b];
  }, []);

  return (
    <ThreeStage {...SIZE} dpr={1.5} bg={BG} fog={[11, 32]} env={0.34} shadows filmic exposure={1.07} cam={cam}>
      <StudioLights keyIntensity={1.55} rimColor={accent} rimIntensity={24} fillColor={accent2} />
      <CinemaEnv intensity={0.53} />
      <StageFloor y={-0.4} size={28} color="#05070F" />
      {v !== 4 ? <StageDeck accent={accent} accent2={accent2} energy={v === 0 ? boot : 0.5} /> : null}

      {/* ---------------- v0：会走路的 AI 进厂（全景建立） ---------------- */}
      {v === 0 ? (
        <group>
          <RobotBody
            position={[0, 0.1, 0]}
            rotation={[0, 0.14, 0]}
            headYaw={headYaw0}
            headTilt={lerp(0.16, -0.04, boot)}
            armR={armR0}
            elbowR={elbowR0}
            core={boot}
            visor={visor}
            accent={accent}
            accentHot={accentHot}
          />
          {/* 工位台与待搬运货箱 */}
          <group position={[0.84, 0.1, 0.16]} rotation={[0, -0.1, 0]}>
            <mesh geometry={RB_TABLE} position={[0, 0.34, 0]} castShadow receiveShadow>
              <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.3} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.32, 0.32)} clearcoat={0.35} envMapIntensity={1.75} />
            </mesh>
            <mesh geometry={RB_TABLE_TOP} position={[0, 0.69, 0]} castShadow>
              <meshPhysicalMaterial color="#0E1726" metalness={0.9} roughness={0.3} normalMap={pbr.aluN} normalScale={new THREE.Vector2(0.28, 0.28)} clearcoat={0.4} envMapIntensity={1.7} />
            </mesh>
            {[-0.2, 0.2].map((x) => (
              <mesh key={x} position={[x, 0.28, 0.23]} rotation={[Math.PI / 2, 0, 0]} geometry={BOLT}>
                <meshPhysicalMaterial color={GOLD} metalness={0.95} roughness={0.3} envMapIntensity={1.8} />
              </mesh>
            ))}
            <mesh position={[0, 0.63, 0.235]} geometry={UNIT} scale={[0.38, 0.015, 0.01]}>
              <meshBasicMaterial color={accent} transparent opacity={0.4 + lift * 0.5} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
            <group position={[0, 0.72 + 0.17 + lift * 0.14, 0]}>
              <mesh geometry={RB_CARGO} castShadow>
                <meshPhysicalMaterial color="#26374E" metalness={0.62} roughness={0.34} normalMap={pbr.plasticN} normalScale={new THREE.Vector2(0.3, 0.3)} clearcoat={0.35} envMapIntensity={1.5} emissive={accent} emissiveIntensity={0.05 + lift * 0.16} />
              </mesh>
              <mesh position={[0, 0, 0.172]} geometry={UNIT} scale={[0.08, 0.34, 0.012]}>
                <meshPhysicalMaterial color={GOLD} metalness={0.9} roughness={0.28} clearcoat={0.3} envMapIntensity={1.8} />
              </mesh>
              <mesh position={[0, 0, -0.172]} geometry={UNIT} scale={[0.08, 0.34, 0.012]}>
                <meshPhysicalMaterial color={GOLD} metalness={0.9} roughness={0.28} clearcoat={0.3} envMapIntensity={1.8} />
              </mesh>
              <mesh position={[0, 0.19, 0]} rotation={[Math.PI / 2, 0, Math.PI / 2]}>
                <torusGeometry args={[0.09, 0.016, 8, 24]} />
                <meshPhysicalMaterial color={STEEL} metalness={0.95} roughness={0.24} clearcoat={0.4} envMapIntensity={1.85} />
              </mesh>
              <mesh position={[0, 0.02, 0.176]} geometry={UNIT} scale={[0.18, 0.03, 0.008]}>
                <meshBasicMaterial color={accentHot} transparent opacity={0.6} />
              </mesh>
            </group>
          </group>
          {wakeRing !== null ? <PulseRing position={[0, 0.115, 0]} radius={1.7} t={wakeRing} color={accentHot} /> : null}
          <Stream frame={frame} from={[0, 2.62, 0]} to={[0, 2.36, 0]} count={10} color={accentHot} speed={0.035} spread={0.06} size={0.028} arc={0.02} opacity={boot < 0.98 ? 0.55 * (1 - boot) : 0} />
        </group>
      ) : null}

      {/* ---------------- v1：世界按人的形状造（中景推门） ---------------- */}
      {v === 1 ? (
        <group>
          <RobotBody
            position={[0.46, 0.1, 0.06]}
            rotation={[0, -0.34, 0]}
            headYaw={headYaw1}
            armL={armL1}
            elbowL={elbowL1}
            armR={[-0.04, 0, 0.14]}
            core={0.5 + press * 0.2}
            visor={0.85}
            accent={accent}
            accentHot={accentHot}
          />
          {/* 人机尺寸的门：门框、合页门扇、杠杆把手 */}
          <group position={[-0.6, 0.1, -0.08]} rotation={[0, 0.38, 0]}>
            {[-0.42, 0.42].map((x) => (
              <mesh key={x} geometry={RB_DOOR_POST} position={[x, 0.89, 0]} castShadow>
                <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.27} normalMap={pbr.aluN} normalScale={new THREE.Vector2(0.24, 0.24)} clearcoat={0.4} envMapIntensity={1.78} />
              </mesh>
            ))}
            <mesh geometry={RB_DOOR_BEAM} position={[0, 1.82, 0]} castShadow>
              <meshPhysicalMaterial color="#101A2A" metalness={0.92} roughness={0.27} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.26, 0.26)} clearcoat={0.42} envMapIntensity={1.75} />
            </mesh>
            {/* 门后的暖光走廊 */}
            <mesh position={[0, 0.9, -0.06]} geometry={UNIT} scale={[0.78, 1.66, 0.02]}>
              <meshBasicMaterial color={accentHot} transparent opacity={0.08 + doorOpen * 0.72} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
            <mesh position={[0, 0.9, -0.1]} geometry={UNIT} scale={[0.66, 1.56, 0.02]}>
              <meshBasicMaterial color={accent} transparent opacity={0.1 + doorOpen * 0.4} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
            <mesh position={[0, 0.2, 0.04]} geometry={UNIT} scale={[1.0, 0.06, 0.3]}>
              <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.3} clearcoat={0.35} envMapIntensity={1.75} />
            </mesh>
            {/* 门扇：绕左柱旋转 */}
            <group position={[-0.36, 0, 0]} rotation={[0, -doorOpen * 1.1, 0]}>
              <mesh geometry={RB_DOOR_LEAF} position={[0.35, 0.86, 0]} castShadow>
                <meshPhysicalMaterial color="#16243A" metalness={0.8} roughness={0.3} normalMap={pbr.aluN} normalScale={new THREE.Vector2(0.26, 0.26)} clearcoat={0.5} envMapIntensity={1.65} />
              </mesh>
              {[0.42, 1.26].map((y) => (
                <mesh key={y} position={[0.35, y, 0.033]} geometry={UNIT} scale={[0.54, 0.03, 0.012]}>
                  <meshPhysicalMaterial color={STEEL} metalness={0.93} roughness={0.28} clearcoat={0.35} envMapIntensity={1.75} />
                </mesh>
              ))}
              {/* 杠杆把手：压下 */}
              <mesh position={[0.59, 1.0, 0.045]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.055, 0.06, 0.05, 20]} />
                <meshPhysicalMaterial color={STEEL} metalness={0.95} roughness={0.24} clearcoat={0.4} envMapIntensity={1.85} />
              </mesh>
              <group position={[0.59, 1.0, 0.07]} rotation={[0, 0, -press * 1.0]}>
                <mesh position={[0.09, 0, 0]} geometry={UNIT} scale={[0.22, 0.05, 0.05]} castShadow>
                  <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} clearcoat={0.4} envMapIntensity={1.9} />
                </mesh>
                <mesh position={[0.02, 0, 0.02]}>
                  <sphereGeometry args={[0.028, 14, 10]} />
                  <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.26} envMapIntensity={1.8} />
                </mesh>
              </group>
              {[0.35, 0.7, 1.4].map((y) => (
                <mesh key={y} position={[0.05, y, 0.04]} rotation={[Math.PI / 2, 0, 0]} geometry={BOLT}>
                  <meshPhysicalMaterial color={STEEL} metalness={0.95} roughness={0.3} envMapIntensity={1.8} />
                </mesh>
              ))}
            </group>
            <mesh position={[0, 1.86, 0.1]} geometry={UNIT} scale={[0.3, 0.025, 0.012]}>
              <meshBasicMaterial color={accentHot} transparent opacity={0.35 + doorOpen * 0.5} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
          </group>
          {doorOpen > 0.2 ? <PulseRing position={[-0.1, 0.115, 0.05]} radius={1.15} t={seg(p, 0.58, 0.9)} color={accentHot} /> : null}
        </group>
      ) : null}

      {/* ---------------- v2：感知与平衡（微距机械手抓蛋） ---------------- */}
      {v === 2 ? (
        <group>
          <mesh geometry={RB_RIG_BASE} position={[0, 0.1, 0.02]} castShadow receiveShadow>
            <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.3} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.32, 0.32)} clearcoat={0.35} envMapIntensity={1.75} />
          </mesh>
          <mesh position={[0, 0.205, 0.02]} geometry={UNIT} scale={[1.2, 0.02, 0.68]}>
            <meshPhysicalMaterial color="#0B1320" metalness={0.9} roughness={0.34} normalMap={pbr.aluN} normalScale={new THREE.Vector2(0.3, 0.3)} clearcoat={0.3} envMapIntensity={1.6} />
          </mesh>
          {/* 支架与机械前臂 */}
          <mesh geometry={RB_COLUMN} position={[-0.55, 0.56, -0.2]} castShadow>
            <meshPhysicalMaterial color="#16202E" metalness={0.92} roughness={0.28} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.28, 0.28)} clearcoat={0.42} envMapIntensity={1.75} />
          </mesh>
          <mesh position={[-0.55, 1.03, -0.2]}>
            <sphereGeometry args={[0.13, 24, 18]} />
            <meshPhysicalMaterial color="#131C2A" metalness={0.95} roughness={0.27} clearcoat={0.42} envMapIntensity={1.72} />
          </mesh>
          <mesh position={[-0.55, 1.03, -0.2]} rotation={[0, 0, Math.PI / 2]}>
            <torusGeometry args={[0.135, 0.014, 8, 28]} />
            <meshBasicMaterial color={accent} transparent opacity={0.4} blending={THREE.AdditiveBlending} depthWrite={false} />
          </mesh>
          <mesh geometry={RB_FOREARM_RIG} position={[-0.27, 1.08, -0.09]} rotation={[0.28, 0, -1.24]} castShadow>
            <meshPhysicalMaterial color="#B9B9B4" metalness={0.42} roughness={0.32} roughnessMap={pbr.aluR} normalMap={pbr.aluN} normalScale={new THREE.Vector2(0.16, 0.16)} clearcoat={0.58} clearcoatRoughness={0.22} envMapIntensity={1.3} />
          </mesh>
          <mesh position={[0.0, 1.13, 0.0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.115, 0.115, 0.13, 24]} />
            <meshPhysicalMaterial color="#131C2A" metalness={0.95} roughness={0.27} clearcoat={0.42} envMapIntensity={1.72} />
          </mesh>
          <mesh position={[-0.05, 1.13, 0.0]} rotation={[0, 0, Math.PI / 2]}>
            <torusGeometry args={[0.12, 0.014, 8, 28]} />
            <meshPhysicalMaterial color={GOLD} metalness={0.95} roughness={0.22} envMapIntensity={1.88} />
          </mesh>

          {/* 灵巧机械手：四指 + 拇指，随 curl 合拢包住鸡蛋 */}
          <group position={[0.06, 1.12 - handDrop * 0.075, 0.02]}>
            <mesh geometry={RB_PALM} castShadow>
              <meshPhysicalMaterial color="#B9B9B4" metalness={0.42} roughness={0.32} roughnessMap={pbr.aluR} normalMap={pbr.aluN} normalScale={new THREE.Vector2(0.16, 0.16)} clearcoat={0.58} clearcoatRoughness={0.22} envMapIntensity={1.3} />
            </mesh>
            <mesh position={[0, 0.0, -0.068]} geometry={UNIT} scale={[0.24, 0.16, 0.02]}>
              <meshPhysicalMaterial color="#131C2A" metalness={0.92} roughness={0.3} clearcoat={0.35} envMapIntensity={1.65} />
            </mesh>
            <mesh position={[0, 0.1, 0.0]} geometry={UNIT} scale={[0.2, 0.012, 0.07]}>
              <meshBasicMaterial color={accent} transparent opacity={0.4 + safeOk * 0.45} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
            {/* 四指 */}
            {[-0.105, -0.035, 0.035, 0.105].map((fx, fi) => {
              const root = -(0.28 + curl * (1.02 + fi * 0.02));
              return (
                <group key={fi} position={[fx, -0.025, 0.075]} rotation={[root, 0, 0]}>
                  <mesh geometry={RB_FINGER} position={[0, -0.045, 0]} castShadow>
                    <meshPhysicalMaterial color="#B9B9B4" metalness={0.42} roughness={0.32} clearcoat={0.58} clearcoatRoughness={0.22} envMapIntensity={1.3} />
                  </mesh>
                  <mesh position={[0, 0.005, 0]} rotation={[0, Math.PI / 2, 0]} geometry={BOLT}>
                    <meshPhysicalMaterial color={STEEL} metalness={0.95} roughness={0.28} envMapIntensity={1.8} />
                  </mesh>
                  <group position={[0, -0.095, 0]} rotation={[-(0.3 + curl * 0.82), 0, 0]}>
                    <mesh geometry={RB_FINGER2} position={[0, -0.04, 0]} castShadow>
                      <meshPhysicalMaterial color="#B9B9B4" metalness={0.42} roughness={0.32} clearcoat={0.58} clearcoatRoughness={0.22} envMapIntensity={1.3} />
                    </mesh>
                    <mesh position={[0, -0.078, 0.008]}>
                      <sphereGeometry args={[0.024, 12, 10]} />
                      <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.3 + safeOk * 1.2} metalness={0.4} roughness={0.3} />
                    </mesh>
                  </group>
                </group>
              );
            })}
            {/* 拇指 */}
            <group position={[-0.16, -0.03, 0.03]} rotation={[-(0.35 + curl * 0.7), 0, 0.95 + curl * 0.35]}>
              <mesh geometry={RB_FINGER} position={[0, -0.05, 0]} castShadow>
                <meshPhysicalMaterial color="#B9B9B4" metalness={0.42} roughness={0.32} clearcoat={0.58} clearcoatRoughness={0.22} envMapIntensity={1.3} />
              </mesh>
              <group position={[0, -0.1, 0]} rotation={[-(0.35 + curl * 0.6), 0, 0]}>
                <mesh geometry={RB_FINGER2} position={[0, -0.04, 0]} castShadow>
                  <meshPhysicalMaterial color="#B9B9B4" metalness={0.42} roughness={0.32} clearcoat={0.58} clearcoatRoughness={0.22} envMapIntensity={1.3} />
                </mesh>
                <mesh position={[0, -0.078, 0]}>
                  <sphereGeometry args={[0.024, 12, 10]} />
                  <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.3 + safeOk * 1.2} metalness={0.4} roughness={0.3} />
                </mesh>
              </group>
            </group>
          </group>

          {/* 鸡蛋与托座 */}
          <group position={[0.06, 0.0, 0.14]}>
            <mesh position={[0, 0.37, 0]}>
              <cylinderGeometry args={[0.045, 0.06, 0.42, 20]} />
              <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.24, 0.24)} clearcoat={0.35} envMapIntensity={1.75} />
            </mesh>
            <mesh position={[0, 0.61, 0]}>
              <cylinderGeometry args={[0.115, 0.075, 0.09, 28]} />
              <meshPhysicalMaterial color="#182334" metalness={0.8} roughness={0.3} clearcoat={0.45} envMapIntensity={1.65} />
            </mesh>
            <mesh geometry={RB_EGG} position={[0, 0.79, 0]} scale={[0.84, 1.08, 0.84]} castShadow>
              <meshPhysicalMaterial color="#E6CFA8" metalness={0.02} roughness={0.46} normalMap={pbr.plasticN} normalScale={new THREE.Vector2(0.12, 0.12)} clearcoat={0.3} clearcoatRoughness={0.35} envMapIntensity={1.15} emissive="#FFE6C7" emissiveIntensity={0.03 + safeOk * 0.08} />
            </mesh>
            <mesh position={[0, 0.79, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.18, 0.01, 6, 40]} />
              <meshBasicMaterial color={accent2} transparent opacity={safeOk * 0.55} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
          </group>

          {/* 右侧力度表 */}
          <group position={[0.53, 0.82, 0.12]} rotation={[-0.16, -0.28, 0]}>
            <mesh geometry={RB_GAUGE} castShadow>
              <meshPhysicalMaterial color="#0B1422" metalness={0.85} roughness={0.25} clearcoat={0.6} envMapIntensity={1.7} emissive={safeOk > 0.5 ? accent2 : accent} emissiveIntensity={0.08 + safeOk * 0.16} />
            </mesh>
            <mesh position={[0, 0, 0.025]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.105, 0.105, 0.012, 32]} />
              <meshPhysicalMaterial color="#060B14" metalness={0.7} roughness={0.28} clearcoat={0.7} envMapIntensity={1.4} />
            </mesh>
            {Array.from({ length: 9 }, (_, i) => {
              const a = -2.2 + (i / 8) * 2.6;
              return (
                <mesh key={i} position={[Math.sin(a) * 0.086, Math.cos(a) * 0.086, 0.034]} rotation={[0, 0, -a]} geometry={UNIT} scale={[0.012, 0.03, 0.006]}>
                  <meshBasicMaterial color={i >= 5 ? "#6FE4A0" : "#7F93B1"} transparent opacity={0.8} />
                </mesh>
              );
            })}
            <mesh position={[0, 0, 0.038]} rotation={[0, 0, lerp(-1.15, 0.42, force)]}>
              <mesh position={[0, 0.045, 0]} geometry={UNIT} scale={[0.016, 0.1, 0.006]}>
                <meshBasicMaterial color={accentHot} />
              </mesh>
            </mesh>
            <mesh position={[0, 0, 0.045]}>
              <sphereGeometry args={[0.02, 12, 8]} />
              <meshPhysicalMaterial color={GOLD} metalness={0.95} roughness={0.22} envMapIntensity={1.9} />
            </mesh>
            <mesh position={[0, -0.125, 0.026]} geometry={UNIT} scale={[0.14, 0.022, 0.008]}>
              <meshBasicMaterial color={safeOk > 0.5 ? accent2 : accent} transparent opacity={0.85} />
            </mesh>
            <mesh position={[0, -0.26, 0]}>
              <cylinderGeometry args={[0.035, 0.05, 0.34, 16]} />
              <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} clearcoat={0.35} envMapIntensity={1.75} />
            </mesh>
          </group>

          {/* 左侧激光雷达：一次性扫向鸡蛋 */}
          <group position={[-0.46, 0.0, 0.32]}>
            <mesh position={[0, 0.21, 0]}>
              <cylinderGeometry args={[0.11, 0.13, 0.06, 24]} />
              <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.24, 0.24)} clearcoat={0.35} envMapIntensity={1.75} />
            </mesh>
            <mesh position={[0, 0.38, 0]}>
              <cylinderGeometry args={[0.026, 0.03, 0.3, 16]} />
              <meshPhysicalMaterial color={DARK} metalness={0.9} roughness={0.3} clearcoat={0.4} envMapIntensity={1.7} />
            </mesh>
            <mesh position={[0, 0.6, 0]} rotation={[0, lerp(-0.7, 0.55, seg(p, 0.06, 0.3)), 0]}>
              <cylinderGeometry args={[0.095, 0.105, 0.13, 28]} />
              <meshPhysicalMaterial color="#101A2A" metalness={0.92} roughness={0.26} clearcoat={0.5} envMapIntensity={1.75} />
            </mesh>
            <mesh position={[0, 0.6, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.098, 0.012, 6, 32]} />
              <meshBasicMaterial color={accent2} transparent opacity={0.35 + (scanT !== null ? 0.55 : 0)} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
            <mesh position={[0, 0.672, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.075, 0.075, 0.02, 24]} />
              <meshStandardMaterial color={scanT !== null ? accent2 : "#1C5563"} emissive={accent2} emissiveIntensity={0.04 + (scanT !== null ? 1.1 : 0)} metalness={0.4} roughness={0.3} />
            </mesh>
          </group>
          {scanT !== null ? (
            <Beam from={[-0.46, 0.66, 0.3]} to={[0.06, 0.91, 0.14]} rTop={0.02} rBottom={0.2} color={accent2} opacity={Math.sin(scanT * Math.PI) * 0.26} segments={16} />
          ) : null}
          <PulseRing position={[0.06, 0.21, 0.14]} radius={0.42} t={eventT(p, 0.68, 0.18) ?? 0} color={accent2} />
        </group>
      ) : null}

      {/* ---------------- v3：大脑与小脑（中景机柜剖视） ---------------- */}
      {v === 3 ? (
        <group>
          <RobotBody
            position={[0.42, 0.1, 0.08]}
            rotation={[0, -0.28, 0]}
            headYaw={headYaw3}
            armR={armR3}
            elbowR={elbowR3}
            armL={[-0.04, 0, -0.12]}
            core={0.45 + brainOn * 0.35}
            visor={0.4 + brainOn * 0.5}
            accent={accent}
            accentHot={accentHot}
          />
          {/* VLA 控制机柜：上半大脑模块，下半小脑陀螺 */}
          <group position={[-0.66, 0.1, -0.12]} rotation={[0, 0.3, 0]}>
            <mesh geometry={RB_RACK} position={[0, 0.98, 0]} castShadow receiveShadow>
              <meshPhysicalMaterial color="#0E1827" metalness={0.9} roughness={0.3} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.3, 0.3)} clearcoat={0.4} envMapIntensity={1.7} />
            </mesh>
            {[-0.3, 0.3].map((x) => (
              <mesh key={x} position={[x, 0.98, 0.165]} geometry={UNIT} scale={[0.05, 1.4, 0.05]}>
                <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} clearcoat={0.35} envMapIntensity={1.75} />
              </mesh>
            ))}
            <mesh position={[0, 0.98, 0.12]} geometry={UNIT} scale={[0.58, 1.3, 0.26]}>
              <meshStandardMaterial color="#060B13" metalness={0.6} roughness={0.5} />
            </mesh>
            <mesh position={[0, 1.68, 0.26]} geometry={UNIT} scale={[0.44, 0.02, 0.012]}>
              <meshBasicMaterial color={accent} transparent opacity={0.35 + brainOn * 0.55} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
            {/* 大脑模块：视觉-语言-动作芯片 */}
            <group position={[0, 1.36, 0.27]}>
              <mesh geometry={RB_RACK_MOD} castShadow>
                <meshPhysicalMaterial color="#132238" metalness={0.84} roughness={0.24} clearcoat={0.65} envMapIntensity={1.7} emissive={accent} emissiveIntensity={0.08 + brainOn * 0.34} />
              </mesh>
              {Array.from({ length: 6 }, (_, i) => {
                const cx = -0.16 + (i % 3) * 0.16;
                const cy = 0.08 - Math.floor(i / 3) * 0.14;
                return (
                  <mesh key={i} position={[cx, cy, 0.068]} geometry={UNIT} scale={[0.1, 0.075, 0.014]}>
                    <meshStandardMaterial color={i < 4 ? accentHot : accent} emissive={i < 4 ? accentHot : accent} emissiveIntensity={0.2 + brainOn * (1.1 + i * 0.1)} metalness={0.4} roughness={0.28} />
                  </mesh>
                );
              })}
              {[-0.2, -0.1, 0, 0.1, 0.2].map((x) => (
                <mesh key={x} position={[x, 0.235, -0.01]} geometry={UNIT} scale={[0.022, 0.06, 0.16]}>
                  <meshPhysicalMaterial color={GOLD} metalness={0.95} roughness={0.24} envMapIntensity={1.85} />
                </mesh>
              ))}
              {[-0.24, 0.24].map((x) => (
                <mesh key={x} position={[x, 0, 0.068]} rotation={[Math.PI / 2, 0, 0]} geometry={BOLT}>
                  <meshPhysicalMaterial color={STEEL} metalness={0.95} roughness={0.3} envMapIntensity={1.8} />
                </mesh>
              ))}
            </group>
            {/* 小脑模块：平衡陀螺 */}
            <group position={[0, 0.68, 0.27]}>
              <mesh geometry={UNIT} scale={[0.56, 0.04, 0.2]} position={[0, -0.21, 0]}>
                <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} clearcoat={0.35} envMapIntensity={1.75} />
              </mesh>
              <mesh position={[0, 0, -0.02]} rotation={[gyroSettle * 0.28 - 0.2, 0, (1 - gyroSettle) * 0.42]}>
                <torusGeometry args={[0.2, 0.02, 10, 44]} />
                <meshPhysicalMaterial color={STEEL} metalness={0.95} roughness={0.24} clearcoat={0.4} envMapIntensity={1.85} />
              </mesh>
              <mesh position={[0, 0, -0.01]} rotation={[Math.PI / 2 + (1 - gyroSettle) * 0.35, 0, (1 - gyroSettle) * 0.3]}>
                <torusGeometry args={[0.155, 0.015, 8, 40]} />
                <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} envMapIntensity={1.9} />
              </mesh>
              <mesh rotation={[gyroSettle * 0.12, 0, 0]}>
                <cylinderGeometry args={[0.09, 0.09, 0.05, 28]} />
                <meshPhysicalMaterial color="#16243A" metalness={0.86} roughness={0.25} clearcoat={0.55} envMapIntensity={1.7} emissive={accent2} emissiveIntensity={0.12 + gyroOn * 0.45} />
              </mesh>
              <mesh position={[0, 0, 0.04]}>
                <sphereGeometry args={[0.028, 14, 10]} />
                <meshBasicMaterial color={accent2} />
              </mesh>
              <mesh position={[0, 0, 0.06]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.12, 0.009, 6, 32]} />
                <meshBasicMaterial color={accent2} transparent opacity={0.2 + gyroOn * 0.6} blending={THREE.AdditiveBlending} depthWrite={false} />
              </mesh>
            </group>
            {/* 滑开的面板 */}
            <mesh geometry={RB_RACK_DOOR} position={[rackOpen * 0.92, 0.98 + rackOpen * 0.06, 0.4]} castShadow>
              <meshPhysicalMaterial color="#16243A" metalness={0.86} roughness={0.28} normalMap={pbr.aluN} normalScale={new THREE.Vector2(0.28, 0.28)} clearcoat={0.5} envMapIntensity={1.7} transparent opacity={1 - rackOpen * 0.55} />
            </mesh>
            <mesh position={[rackOpen * 0.92, 1.42, 0.43]} geometry={UNIT} scale={[0.3, 0.03, 0.012]}>
              <meshBasicMaterial color={accent} transparent opacity={(1 - rackOpen) * 0.6} />
            </mesh>
            {[0.48, 1.48].map((y) => (
              <mesh key={y} position={[0.34, y, 0.36]} geometry={BOLT} rotation={[Math.PI / 2, 0, 0]}>
                <meshPhysicalMaterial color={STEEL} metalness={0.95} roughness={0.3} envMapIntensity={1.8} />
              </mesh>
            ))}
          </group>
          {/* 控制线缆 */}
          {vlaCables.map((g, i) => (
            <mesh key={i} geometry={g}>
              <meshPhysicalMaterial color="#0B1019" metalness={0.4} roughness={0.52} clearcoat={0.3} envMapIntensity={1.25} />
            </mesh>
          ))}
          {visionBeam !== null ? (
            <Beam from={[-0.42, 1.56, 0.04]} to={[0.36, 2.26, 0.16]} rTop={0.02} rBottom={0.08} color={accentHot} opacity={Math.sin(visionBeam * Math.PI) * 0.34} segments={14} />
          ) : null}
          {actionBeam !== null ? (
            <Beam from={[0.36, 2.16, 0.14]} to={[lerp(0.84, 0.66, raise), lerp(1.9, 2.36, raise), 0.2]} rTop={0.02} rBottom={0.1} color={accent} opacity={Math.sin(actionBeam * Math.PI) * 0.32} segments={14} />
          ) : null}
          <PulseRing position={[-0.66, 0.12, -0.05]} radius={0.95} t={seg(p, 0.24, 0.62)} color={accentHot} />
        </group>
      ) : null}

      {/* ---------------- v4：训练数据从哪来（俯视仿真训练场） ---------------- */}
      {v === 4 ? (
        <group>
          <StageDeck accent={accent} accent2={accent2} energy={0.55} radius={1.92} />
          {/* 网格基准线 */}
          {Array.from({ length: 9 }, (_, i) => {
            const c = -1.2 + i * 0.3;
            const len = 2 * Math.sqrt(Math.max(0, 1.86 * 1.86 - c * c)) * 0.9;
            return (
              <group key={i}>
                <mesh position={[c, 0.104, 0]} geometry={UNIT} scale={[0.012, 0.004, len]}>
                  <meshBasicMaterial color={accent} transparent opacity={0.3} blending={THREE.AdditiveBlending} depthWrite={false} />
                </mesh>
                <mesh position={[0, 0.104, c]} geometry={UNIT} scale={[len, 0.004, 0.012]}>
                  <meshBasicMaterial color={accent} transparent opacity={0.3} blending={THREE.AdditiveBlending} depthWrite={false} />
                </mesh>
              </group>
            );
          })}
          {/* 仿真轨迹：整条路径淡淡可见，已走过的部分变亮 */}
          {Array.from({ length: 22 }, (_, i) => {
            const t = i / 22;
            const pt = simCurve.getPointAt(t);
            const tg = simCurve.getTangentAt(t);
            const passed = t <= botT;
            return (
              <mesh key={i} position={[pt.x, 0.112, pt.z]} rotation={[0, Math.atan2(tg.x, tg.z), 0]} geometry={UNIT} scale={[0.075, 0.006, passed ? 0.15 : 0.1]}>
                <meshBasicMaterial color={passed ? accentHot : accent} transparent opacity={passed ? 0.9 : 0.2} blending={THREE.AdditiveBlending} depthWrite={false} />
              </mesh>
            );
          })}
          {/* 路点柱 */}
          {WAYPOINTS.map((pt, i) => {
            const passed = botT >= (i + 1) * 0.18;
            return (
              <group key={i} position={[pt.x, 0.1, pt.z]}>
                <mesh position={[0, 0.17, 0]}>
                  <cylinderGeometry args={[0.07, 0.09, 0.34, 18]} />
                  <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} clearcoat={0.35} envMapIntensity={1.75} />
                </mesh>
                <mesh position={[0, 0.36, 0]}>
                  <sphereGeometry args={[0.055, 16, 12]} />
                  <meshStandardMaterial color={passed ? accentHot : "#4A3A2E"} emissive={accent} emissiveIntensity={passed ? 2.0 : 0.12} metalness={0.4} roughness={0.3} />
                </mesh>
                <mesh position={[0, 0.115, 0]} rotation={[Math.PI / 2, 0, 0]}>
                  <torusGeometry args={[0.11, 0.01, 6, 28]} />
                  <meshBasicMaterial color={passed ? accentHot : accent} transparent opacity={passed ? 0.7 : 0.22} blending={THREE.AdditiveBlending} depthWrite={false} />
                </mesh>
              </group>
            );
          })}
          <mesh position={[-1.16, 0.11, 0.62]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.22, 0.014, 6, 36]} />
            <meshBasicMaterial color={accent2} transparent opacity={0.5} blending={THREE.AdditiveBlending} depthWrite={false} />
          </mesh>
          <group position={[1.04, 0.1, -0.62]}>
            <mesh position={[0, 0.26, 0]}>
              <cylinderGeometry args={[0.07, 0.1, 0.5, 20]} />
              <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} clearcoat={0.35} envMapIntensity={1.75} />
            </mesh>
            <GlowOrb position={[0, 0.56, 0]} radius={0.07} color={accent} hot={accentHot} pulse={goalReached} />
          </group>
          {goalPulse !== null ? <PulseRing position={[1.04, 0.115, -0.62]} radius={0.32} t={goalPulse} color={accentHot} /> : null}

          {/* 仿真数字人：沿路径行走（步态由 p 驱动） */}
          <mesh position={[botPos.x, 0.108, botPos.z]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.24, 0.012, 6, 32]} />
            <meshBasicMaterial color={accentHot} transparent opacity={0.65} blending={THREE.AdditiveBlending} depthWrite={false} />
          </mesh>
          <group position={[botPos.x, 0.1, botPos.z]} rotation={[0, botYaw, 0]} scale={0.42}>
            {[-1, 1].map((side) => (
              <group key={side} position={[side * 0.21, 1.16, 0]} rotation={[side < 0 ? stride : -stride, 0, 0]}>
                <mesh position={[0, -0.45, 0]} geometry={RB_THIGH} castShadow>
                  <meshPhysicalMaterial color="#BFD2E8" metalness={0.35} roughness={0.3} clearcoat={0.6} envMapIntensity={1.5} emissive={accent2} emissiveIntensity={0.08} />
                </mesh>
                <mesh position={[0, -0.85, 0]} geometry={RB_SHIN} castShadow>
                  <meshPhysicalMaterial color="#BFD2E8" metalness={0.35} roughness={0.3} clearcoat={0.6} envMapIntensity={1.5} emissive={accent2} emissiveIntensity={0.08} />
                </mesh>
                <mesh position={[0, -1.1, 0.05]} geometry={RB_FOOT}>
                  <meshPhysicalMaterial color="#1A2638" metalness={0.8} roughness={0.3} clearcoat={0.4} envMapIntensity={1.6} />
                </mesh>
              </group>
            ))}
            <mesh position={[0, 1.62, 0]} geometry={RB_SIM_TORSO} castShadow>
              <meshPhysicalMaterial color="#CFE0F2" metalness={0.35} roughness={0.28} clearcoat={0.65} envMapIntensity={1.55} emissive={accent} emissiveIntensity={0.12} />
            </mesh>
            <mesh position={[0, 1.68, 0.21]}>
              <sphereGeometry args={[0.08, 16, 12]} />
              <meshBasicMaterial color={accentHot} />
            </mesh>
            {[-1, 1].map((side) => (
              <group key={side} position={[side * 0.44, 1.88, 0]} rotation={[side < 0 ? -stride * 0.7 : stride * 0.7, 0, side * 0.12]}>
                <mesh position={[0, -0.28, 0]} geometry={RB_UPPER} castShadow>
                  <meshPhysicalMaterial color="#CFE0F2" metalness={0.35} roughness={0.3} clearcoat={0.6} envMapIntensity={1.5} emissive={accent2} emissiveIntensity={0.08} />
                </mesh>
                <mesh position={[0, -0.66, 0]} geometry={RB_FORE}>
                  <meshPhysicalMaterial color="#CFE0F2" metalness={0.35} roughness={0.3} clearcoat={0.6} envMapIntensity={1.5} emissive={accent2} emissiveIntensity={0.08} />
                </mesh>
              </group>
            ))}
            <mesh position={[0, 2.22, 0]} geometry={RB_SIM_HEAD} castShadow>
              <meshPhysicalMaterial color="#CFE0F2" metalness={0.35} roughness={0.28} clearcoat={0.65} envMapIntensity={1.55} emissive={accent} emissiveIntensity={0.14} />
            </mesh>
            <mesh position={[0, 2.23, 0.16]} geometry={UNIT} scale={[0.25, 0.04, 0.02]}>
              <meshBasicMaterial color={accentHot} />
            </mesh>
          </group>

          {/* 遥操作控制台：双主手随仿真步态同步牵引 */}
          <group position={[-1.02, 0.1, -0.66]} rotation={[0, 0.62, 0]} scale={1.12}>
            <mesh geometry={RB_POD} position={[0, 0.12, 0]} castShadow receiveShadow>
              <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.3} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.3, 0.3)} clearcoat={0.35} envMapIntensity={1.75} />
            </mesh>
            <mesh position={[0, 0.34, -0.12]} rotation={[-0.42, 0, 0]} castShadow>
              <boxGeometry args={[0.44, 0.05, 0.26]} />
              <meshPhysicalMaterial color="#0B1524" metalness={0.85} roughness={0.26} clearcoat={0.55} envMapIntensity={1.7} emissive={accent2} emissiveIntensity={0.2 + 0.25 * seg(p, 0.1, 0.5)} />
            </mesh>
            {[0.06, 0.0, -0.06].map((x, i) => (
              <mesh key={i} position={[x * 1.6, 0.355, -0.1]} rotation={[-0.42, 0, 0]} geometry={UNIT} scale={[0.12, 0.012, 0.008]}>
                <meshBasicMaterial color={accent2} transparent opacity={0.6} />
              </mesh>
            ))}
            {[-0.16, 0.16].map((x, i) => (
              <group key={x} position={[x, 0.26, 0.14]}>
                <mesh position={[0, 0.1, 0]}>
                  <cylinderGeometry args={[0.04, 0.055, 0.2, 16]} />
                  <meshPhysicalMaterial color="#16202E" metalness={0.92} roughness={0.28} clearcoat={0.4} envMapIntensity={1.75} />
                </mesh>
                <group rotation={[i === 0 ? stride * 0.5 : -stride * 0.5, 0, i === 0 ? 0.15 : -0.15]}>
                  <mesh position={[0, 0.16, 0]}>
                    <cylinderGeometry args={[0.022, 0.026, 0.24, 12]} />
                    <meshPhysicalMaterial color={GOLD} metalness={0.95} roughness={0.24} envMapIntensity={1.85} />
                  </mesh>
                  <mesh position={[0, 0.29, 0]}>
                    <sphereGeometry args={[0.055, 16, 12]} />
                    <meshPhysicalMaterial color="#101A28" metalness={0.86} roughness={0.26} clearcoat={0.5} envMapIntensity={1.7} />
                  </mesh>
                </group>
              </group>
            ))}
            <mesh position={[0, 0.24, -0.03]} geometry={UNIT} scale={[0.5, 0.02, 0.06]}>
              <meshBasicMaterial color={accent} transparent opacity={0.4} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
          </group>
        </group>
      ) : null}

      {/* ---------------- v5：成本曲线与家庭（低机位英雄） ---------------- */}
      {v === 5 ? (
        <group>
          <RobotBody
            position={[0.02, 0.1, -0.12]}
            rotation={[0, 0.14, 0]}
            headYaw={headYaw5}
            armR={armR5}
            armL={[-0.04, 0, -0.12]}
            core={0.42 + homeOn * 0.5}
            visor={0.55 + homeOn * 0.4}
            accent={accent}
            accentHot={accentHot}
          />
          {/* 三组执行器：减速器 / 电机 / 灵巧手，配成本条逐级下调 */}
          {[
            { pos: [-1.12, 0.1, 0.4] as [number, number, number], kind: 0 },
            { pos: [-1.0, 0.1, -0.1] as [number, number, number], kind: 1 },
            { pos: [-0.82, 0.1, -0.58] as [number, number, number], kind: 2 },
          ].map((pod, k) => {
            const ct = costT(k);
            const litSegs = 4 - Math.round(ct * 2);
            return (
              <group key={k} position={pod.pos} rotation={[0, 0.35 - k * 0.2, 0]}>
                <mesh position={[0, 0.1, 0]} castShadow receiveShadow>
                  <cylinderGeometry args={[0.2, 0.25, 0.2, 28]} />
                  <meshPhysicalMaterial color="#3E4C63" metalness={0.92} roughness={0.32} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.3, 0.3)} clearcoat={0.3} envMapIntensity={1.55} />
                </mesh>
                <mesh position={[0, 0.205, 0]} rotation={[Math.PI / 2, 0, 0]}>
                  <torusGeometry args={[0.21, 0.012, 8, 40]} />
                  <meshBasicMaterial color={accent} transparent opacity={0.25 + ct * 0.5} blending={THREE.AdditiveBlending} depthWrite={false} />
                </mesh>
                {/* 成本条：4 格亮条，逐步熄灭到 2 格 */}
                <group position={[0, 0.52, -0.24]}>
                  <mesh position={[0, 0.23, 0]} geometry={RB_HOME_POST} scale={[0.95, 0.4, 0.8]}>
                    <meshPhysicalMaterial color="#0E1826" metalness={0.88} roughness={0.3} clearcoat={0.4} envMapIntensity={1.65} />
                  </mesh>
                  {[0, 1, 2, 3].map((j) => (
                    <mesh key={j} position={[0, 0.1 + j * 0.08, 0.05]} geometry={UNIT} scale={[0.1, 0.06, 0.022]}>
                      <meshStandardMaterial
                        color={j < litSegs ? accentHot : "#1C2839"}
                        emissive={j < litSegs ? accent : "#000000"}
                        emissiveIntensity={j < litSegs ? 1.5 : 0}
                        metalness={0.4}
                        roughness={0.3}
                      />
                    </mesh>
                  ))}
                </group>
                {/* 三种执行器造型 */}
                {pod.kind === 0 ? (
                  <group position={[0, 0.34, 0]} rotation={[0, p * 0.5 + k, 0]}>
                    <mesh position={[0, 0.06, 0]} castShadow>
                      <cylinderGeometry args={[0.15, 0.15, 0.085, 28]} />
                      <meshPhysicalMaterial color="#C8D3E4" metalness={0.97} roughness={0.2} clearcoat={0.4} envMapIntensity={1.92} />
                    </mesh>
                    {Array.from({ length: 8 }, (_, ti) => {
                      const a = (ti / 8) * Math.PI * 2;
                      return (
                        <mesh key={ti} position={[Math.sin(a) * 0.17, 0.06, Math.cos(a) * 0.17]} rotation={[0, a, 0]} geometry={UNIT} scale={[0.06, 0.075, 0.045]}>
                          <meshPhysicalMaterial color="#C8D3E4" metalness={0.97} roughness={0.22} clearcoat={0.4} envMapIntensity={1.9} />
                        </mesh>
                      );
                    })}
                    <mesh position={[0, 0.11, 0]} rotation={[Math.PI / 2, 0, 0]}>
                      <torusGeometry args={[0.085, 0.018, 8, 30]} />
                      <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} envMapIntensity={1.9} />
                    </mesh>
                  </group>
                ) : null}
                {pod.kind === 1 ? (
                  <group position={[0, 0.34, 0]}>
                    <mesh position={[0, 0.13, 0]} castShadow>
                      <cylinderGeometry args={[0.13, 0.13, 0.26, 28]} />
                      <meshPhysicalMaterial color="#1A2434" metalness={0.94} roughness={0.26} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.24, 0.24)} clearcoat={0.45} envMapIntensity={1.8} />
                    </mesh>
                    {[0.04, 0.1, 0.16, 0.22].map((y) => (
                      <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
                        <torusGeometry args={[0.135, 0.014, 6, 28]} />
                        <meshPhysicalMaterial color="#3E4C63" metalness={0.94} roughness={0.26} envMapIntensity={1.8} />
                      </mesh>
                    ))}
                    <mesh position={[0, 0.27, 0]}>
                      <cylinderGeometry args={[0.06, 0.07, 0.05, 20]} />
                      <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} envMapIntensity={1.9} />
                    </mesh>
                    <mesh position={[0, 0.26, 0]} rotation={[Math.PI / 2, 0, 0]}>
                      <torusGeometry args={[0.1, 0.01, 6, 28]} />
                      <meshBasicMaterial color={accent} transparent opacity={0.45} blending={THREE.AdditiveBlending} depthWrite={false} />
                    </mesh>
                  </group>
                ) : null}
                {pod.kind === 2 ? (
                  <group position={[0, 0.4, 0]} rotation={[0, -0.5, 0]} scale={1.25}>
                    <mesh geometry={RB_HAND} castShadow>
                      <meshPhysicalMaterial color="#B9B9B4" metalness={0.42} roughness={0.32} clearcoat={0.58} clearcoatRoughness={0.22} envMapIntensity={1.3} />
                    </mesh>
                    {[-0.04, 0, 0.04].map((x) => (
                      <mesh key={x} position={[x, -0.11, 0.012]} geometry={UNIT} scale={[0.026, 0.085, 0.07]}>
                        <meshPhysicalMaterial color="#2C3A4E" metalness={0.85} roughness={0.3} clearcoat={0.3} envMapIntensity={1.6} />
                      </mesh>
                    ))}
                    <mesh position={[0.078, -0.02, 0.012]} rotation={[0, 0, -0.5]} geometry={UNIT} scale={[0.035, 0.08, 0.055]}>
                      <meshPhysicalMaterial color="#2C3A4E" metalness={0.85} roughness={0.3} clearcoat={0.3} envMapIntensity={1.6} />
                    </mesh>
                  </group>
                ) : null}
              </group>
            );
          })}

          {/* 家门轮廓：成本下降后亮起 */}
          <group position={[1.16, 0.1, -0.22]} rotation={[0, -0.34, 0]}>
            {[-0.36, 0.36].map((x) => (
              <mesh key={x} geometry={RB_HOME_POST} position={[x, 0.63, 0]} castShadow>
                <meshPhysicalMaterial color="#16243A" metalness={0.86} roughness={0.28} normalMap={pbr.aluN} normalScale={new THREE.Vector2(0.24, 0.24)} clearcoat={0.5} envMapIntensity={1.7} />
              </mesh>
            ))}
            {[-1, 1].map((s) => (
              <mesh key={s} geometry={RB_HOME_ROOF} position={[s * 0.2, 1.42, 0.02]} rotation={[0, 0, -s * 0.68]} castShadow>
                <meshPhysicalMaterial color="#16243A" metalness={0.86} roughness={0.28} clearcoat={0.5} envMapIntensity={1.7} emissive={accent} emissiveIntensity={0.06 + homeOn * 0.3} />
              </mesh>
            ))}
            <mesh position={[0.2, 1.58, 0.02]} geometry={UNIT} scale={[0.12, 0.26, 0.14]}>
              <meshPhysicalMaterial color="#16243A" metalness={0.86} roughness={0.3} clearcoat={0.4} envMapIntensity={1.65} />
            </mesh>
            <mesh position={[0, 0.62, -0.03]} geometry={UNIT} scale={[0.62, 1.14, 0.02]}>
              <meshBasicMaterial color={accentHot} transparent opacity={0.02 + homeOn * 0.26} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
            <mesh position={[0, 0.62, -0.06]} geometry={UNIT} scale={[0.48, 1.02, 0.02]}>
              <meshBasicMaterial color={accent} transparent opacity={0.02 + homeOn * 0.2} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
            <mesh position={[0, 0.06, 0.1]} geometry={UNIT} scale={[0.98, 0.08, 0.36]}>
              <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.3} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.28, 0.28)} clearcoat={0.35} envMapIntensity={1.75} />
            </mesh>
            {[-0.38, 0.38].map((x) => (
              <mesh key={x} position={[x, 1.02, 0.055]} rotation={[Math.PI / 2, 0, 0]} geometry={BOLT}>
                <meshPhysicalMaterial color={GOLD} metalness={0.95} roughness={0.3} envMapIntensity={1.8} />
              </mesh>
            ))}
          </group>
          {doorPulse !== null ? <PulseRing position={[1.16, 0.115, -0.22]} radius={0.72} t={doorPulse} color={accentHot} /> : null}
          <PulseRing position={[0.02, 0.115, -0.12]} radius={1.35} t={seg(p, 0.66, 0.98)} color={accent} />
        </group>
      ) : null}

      <Dust frame={frame} count={48} radius={2.9} yTop={3.1} yBottom={-0.1} color={accentHot} size={0.016} opacity={0.32} />
    </ThreeStage>
  );
};

/* ================================================================== */
/* EP.14 · AI Glasses：手机之后的下一个随身入口                          */
/* 六幕：展台展开 → 第一视角翻译 → 光波导剖面（微距）→ 隐私快门与本地芯片（微距）→ 续航与重量（俯视）→ 手机搭档 */
/* ================================================================== */

const GL_LENS = new RoundedBoxGeometry(0.8, 0.54, 0.036, 4, 0.15);
const GL_RIM = new RoundedBoxGeometry(0.865, 0.6, 0.058, 4, 0.17);
const GL_BROW = new RoundedBoxGeometry(1.92, 0.085, 0.078, 3, 0.03);
const GL_BRIDGE = new RoundedBoxGeometry(0.24, 0.075, 0.08, 3, 0.03);
const GL_TEMPLE = new RoundedBoxGeometry(0.07, 0.085, 1.05, 3, 0.028);
const GL_TIP = new RoundedBoxGeometry(0.065, 0.1, 0.3, 3, 0.03);
const GL_HUD_CARD = new RoundedBoxGeometry(0.56, 0.36, 0.03, 3, 0.04);
const GL_SIGN = new RoundedBoxGeometry(0.72, 0.94, 0.06, 3, 0.05);
const GL_SIGN_FRAME = new RoundedBoxGeometry(0.8, 1.02, 0.05, 3, 0.05);
const GL_DESK = new RoundedBoxGeometry(2.7, 0.12, 1.55, 4, 0.07);
const GL_DESK_LEG = new RoundedBoxGeometry(0.16, 0.54, 0.16, 2, 0.03);
const GL_TRAY = new RoundedBoxGeometry(1.55, 0.06, 0.95, 3, 0.05);
const GL_BATT = new RoundedBoxGeometry(0.66, 0.11, 0.32, 3, 0.045);
const GL_PHONE = new RoundedBoxGeometry(0.62, 1.24, 0.06, 4, 0.08);
const GL_TILE = new RoundedBoxGeometry(0.5, 0.34, 0.03, 3, 0.04);
const GL_CHIP = new RoundedBoxGeometry(0.24, 0.06, 0.18, 2, 0.02);
const GL_SHIELD = new RoundedBoxGeometry(0.36, 0.035, 0.24, 3, 0.03);
const GL_PACKET = new RoundedBoxGeometry(0.1, 0.1, 0.1, 2, 0.02);
const GL_DIAL = new RoundedBoxGeometry(0.62, 0.07, 0.62, 3, 0.05);
const GL_TEMPLE_MOD = new RoundedBoxGeometry(0.7, 0.26, 0.26, 4, 0.09);
const GL_BOARD = new RoundedBoxGeometry(0.46, 0.34, 0.05, 3, 0.05);

/* 智能眼镜本体：可折叠镜腿 + 相机/录制灯 + 触摸条 + HUD/光波导 */
const GlassesProp: React.FC<{
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
  open: number;
  hud: number;
  led?: number;
  wave?: number;
  accent: string;
  accentHot: string;
  accent2: string;
}> = ({ position = [0, 0, 0], rotation = [0, 0, 0], scale = 1, open, hud, led = 0, wave = 0, accent, accentHot, accent2 }) => {
  const pbr = usePbr();
  const frameMat = (
    <meshPhysicalMaterial
      color="#DCE3EE"
      metalness={0.96}
      roughness={0.22}
      roughnessMap={pbr.brushedR}
      normalMap={pbr.brushedN}
      normalScale={new THREE.Vector2(0.16, 0.16)}
      clearcoat={0.32}
      envMapIntensity={2.1}
    />
  );
  return (
    <group position={position} rotation={rotation} scale={scale}>
      {/* 眉梁与鼻梁 */}
      <mesh geometry={GL_BROW} position={[0, 0.33, 0]} castShadow>
        {frameMat}
      </mesh>
      <mesh geometry={GL_BRIDGE} position={[0, 0.13, 0.012]} castShadow>
        {frameMat}
      </mesh>
      <mesh position={[0, 0.33, 0.038]} geometry={UNIT} scale={[0.5, 0.014, 0.012]}>
        <meshBasicMaterial color={accent} transparent opacity={0.25 + hud * 0.55} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      {/* 鼻托 */}
      {[-0.09, 0.09].map((x) => (
        <mesh key={x} position={[x, -0.04, 0.04]} scale={[0.8, 1, 0.7]}>
          <sphereGeometry args={[0.032, 12, 10]} />
          <meshPhysicalMaterial color="#9FB3C8" metalness={0.1} roughness={0.4} clearcoat={0.4} envMapIntensity={1.1} transparent opacity={0.8} />
        </mesh>
      ))}
      {/* 双镜片与金属全框 */}
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 0.51, 0, 0]}>
          <mesh geometry={GL_RIM} position={[0, 0, -0.025]} castShadow>
            {frameMat}
          </mesh>
          <mesh geometry={GL_LENS} position={[0, 0, 0.02]}>
            <meshPhysicalMaterial
              color={side > 0 ? "#B4D2F2" : "#A8C8EC"}
              transmission={0.72}
              thickness={0.12}
              ior={1.5}
              roughness={0.03}
              metalness={0.05}
              clearcoat={1}
              clearcoatRoughness={0.02}
              iridescence={0.8}
              iridescenceIOR={1.4}
              envMapIntensity={1.65}
              transparent
              opacity={0.78}
              emissive={side > 0 ? accent : accent2}
              emissiveIntensity={0.012 + hud * 0.05}
            />
          </mesh>
          {/* 镜片斜向高光，强化玻璃质感 */}
          <mesh position={[-0.12, 0.1, 0.042]} rotation={[0, 0, 0.72]} geometry={UNIT} scale={[0.44, 0.014, 0.004]}>
            <meshBasicMaterial color="#EAF6FF" transparent opacity={0.16 + hud * 0.08} blending={THREE.AdditiveBlending} depthWrite={false} />
          </mesh>
          <mesh position={[0.14, -0.12, 0.042]} rotation={[0, 0, 0.72]} geometry={UNIT} scale={[0.26, 0.01, 0.004]}>
            <meshBasicMaterial color="#EAF6FF" transparent opacity={0.12 + hud * 0.06} blending={THREE.AdditiveBlending} depthWrite={false} />
          </mesh>
          {/* 镜框角落螺栓 */}
          {[
            [-0.36, 0.26],
            [0.36, 0.26],
          ].map(([bx, by]) => (
            <mesh key={`${bx}`} position={[bx, by, 0.012]} rotation={[Math.PI / 2, 0, 0]} geometry={BOLT}>
              {frameMat}
            </mesh>
          ))}
        </group>
      ))}

      {/* 左右镜腿（open 控制折叠展开） */}
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 0.99, 0.27, 0]} rotation={[0, side * (1 - open) * 1.42, 0]}>
          <mesh geometry={GL_HINGE_LOCAL} rotation={[0, 0, Math.PI / 2]} castShadow>
            <meshPhysicalMaterial color={GOLD} metalness={0.98} roughness={0.2} envMapIntensity={1.9} />
          </mesh>
          <mesh geometry={GL_TEMPLE} position={[0, 0, -0.56]} castShadow>
            {frameMat}
          </mesh>
          <mesh geometry={GL_TIP} position={[0, -0.02, -1.16]} rotation={[-0.12, 0, 0]} castShadow>
            <meshPhysicalMaterial color="#1B2536" metalness={0.6} roughness={0.35} clearcoat={0.5} envMapIntensity={1.4} />
          </mesh>
          {side > 0 ? (
            <>
              {/* 右镜腿：触摸条与麦克风孔 */}
              <mesh position={[0.04, 0.01, -0.55]} geometry={UNIT} scale={[0.012, 0.03, 0.62]}>
                <meshBasicMaterial color={accent} transparent opacity={0.35 + hud * 0.55} blending={THREE.AdditiveBlending} depthWrite={false} />
              </mesh>
              {[-0.3, -0.4].map((z) => (
                <mesh key={z} position={[0.036, -0.02, z]} geometry={UNIT} scale={[0.01, 0.024, 0.03]}>
                  <meshBasicMaterial color="#05080F" />
                </mesh>
              ))}
              {/* 右铰链内侧：微型光机 */}
              <mesh position={[-0.02, 0, -0.12]} geometry={UNIT} scale={[0.075, 0.095, 0.17]}>
                <meshPhysicalMaterial color="#16202E" metalness={0.92} roughness={0.26} clearcoat={0.45} envMapIntensity={1.75} emissive={accent} emissiveIntensity={0.1 + wave * 0.9} />
              </mesh>
              <mesh position={[-0.02, 0, 0.0]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.036, 0.042, 0.05, 20]} />
                <meshStandardMaterial color={accentHot} emissive={accentHot} emissiveIntensity={0.2 + wave * 2} metalness={0.5} roughness={0.24} />
              </mesh>
            </>
          ) : (
            <>
              {/* 左镜腿前端：摄像头与录制指示灯 */}
              <mesh position={[-0.02, 0.05, 0.03]} rotation={[Math.PI / 2, 0, 0]} castShadow>
                <cylinderGeometry args={[0.052, 0.056, 0.07, 22]} />
                <meshPhysicalMaterial color="#2B374A" metalness={0.96} roughness={0.22} clearcoat={0.4} envMapIntensity={1.9} />
              </mesh>
              <mesh position={[-0.02, 0.05, 0.068]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.036, 0.036, 0.014, 20]} />
                <meshPhysicalMaterial color="#04070D" metalness={0.6} roughness={0.08} clearcoat={1} envMapIntensity={1.7} />
              </mesh>
              <mesh position={[-0.02, 0.05, 0.078]}>
                <sphereGeometry args={[0.014, 10, 8]} />
                <meshBasicMaterial color={accent2} />
              </mesh>
              <mesh position={[0.035, 0.05, 0.045]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.021, 0.021, 0.02, 16]} />
                <meshStandardMaterial color={led > 0.1 ? "#FF5D6C" : "#3A2430"} emissive="#FF5D6C" emissiveIntensity={0.12 + led * 2.6} metalness={0.4} roughness={0.3} />
              </mesh>
              {Array.from({ length: 4 }, (_, mi) => (
                <mesh key={mi} position={[-0.036, -0.01, -0.25 - mi * 0.09]} geometry={UNIT} scale={[0.01, 0.02, 0.03]}>
                  <meshBasicMaterial color="#05080F" />
                </mesh>
              ))}
            </>
          )}
        </group>
      ))}

      {/* 右镜片 HUD：取景环与信息条 */}
      {hud > 0.01 ? (
        <group position={[0.51, 0, 0.05]}>
          <mesh rotation={[0, 0, 0]}>
            <torusGeometry args={[0.15, 0.009, 6, 40]} />
            <meshBasicMaterial color={accentHot} transparent opacity={hud * 0.7} blending={THREE.AdditiveBlending} depthWrite={false} />
          </mesh>
          <mesh position={[-0.02, -0.16, 0.004]} geometry={UNIT} scale={[0.26, 0.02, 0.006]}>
            <meshBasicMaterial color={accent} transparent opacity={hud * 0.75} />
          </mesh>
          <mesh position={[-0.06, -0.21, 0.004]} geometry={UNIT} scale={[0.18, 0.016, 0.006]}>
            <meshBasicMaterial color={accent2} transparent opacity={hud * 0.6} />
          </mesh>
          <mesh position={[0.0, 0.0, 0.004]}>
            <circleGeometry args={[0.02, 16]} />
            <meshBasicMaterial color={accentHot} transparent opacity={hud} />
          </mesh>
        </group>
      ) : null}

      {/* 光波导：微光机 → 全反射折线 → 出瞳画面（v2 微距专用） */}
      {wave > 0.01 ? (
        <group position={[0.51, 0, 0.052]}>
          {[
            { x: -0.25, y: 0.12, rz: -0.5, len: 0.26, k: 0 },
            { x: -0.06, y: 0.0, rz: 0.62, len: 0.24, k: 1 },
            { x: 0.12, y: 0.06, rz: -0.5, len: 0.24, k: 2 },
            { x: 0.26, y: -0.02, rz: 0.2, len: 0.2, k: 3 },
          ].map((s) => {
            const on = seg(wave, s.k * 0.2, s.k * 0.2 + 0.22);
            if (on <= 0.01) return null;
            return (
              <mesh key={s.k} position={[s.x, s.y, 0]} rotation={[0, 0, s.rz]} geometry={UNIT} scale={[s.len * on, 0.018, 0.006]}>
                <meshBasicMaterial color={s.k % 2 === 0 ? accentHot : accent} transparent opacity={0.85} blending={THREE.AdditiveBlending} depthWrite={false} />
              </mesh>
            );
          })}
          {/* 出瞳光斑 */}
          <mesh position={[0.3, -0.04, 0.004]} geometry={UNIT} scale={[0.1, 0.1, 0.008]}>
            <meshBasicMaterial color={accentHot} transparent opacity={seg(wave, 0.7, 0.9) * 0.9} blending={THREE.AdditiveBlending} depthWrite={false} />
          </mesh>
        </group>
      ) : null}
    </group>
  );
};
const GL_HINGE_LOCAL = new THREE.CylinderGeometry(0.052, 0.052, 0.095, 20);

/* 六幕机位：全景展台 / 中景第一视角 / 微距光波导 / 微距隐私模块 / 俯视桌面 / 低机位搭档 */
const glassesCam = (v: number, p: number): Cam => {
  switch (v) {
    case 0: {
      const k = ease(p);
      return orbitCam(-0.38 + k * 0.3, 9.3 - k * 0.8, 2.15 - k * 0.25, [0, 1.24, 0], 42);
    }
    case 1: {
      const k = ease(p);
      return orbitCam(-0.36 + k * 0.34, 7.25 - k * 0.35, 1.85 - k * 0.15, [0.02, 1.18, 0.05], 40);
    }
    case 2: {
      const k = ease(p);
      return orbitCam(0.6 - k * 0.26, 4.4, 1.06, [0.56, 0.99, 0.3], 34, 0.105);
    }
    case 3: {
      const k = ease(p);
      return orbitCam(-0.44 + k * 0.24, 5.55 - k * 0.25, 1.36, [0.1, 1.02, 0.08], 35, 0.105);
    }
    case 4: {
      const k = ease(p);
      const a = 0.54 + k * 0.16;
      const r = 4.2;
      return { pos: [Math.sin(a) * r, 7.9 - k * 0.45, Math.cos(a) * r], look: [0, -0.12, 0], fov: 40 };
    }
    default: {
      const k = ease(p);
      return orbitCam(0.42 - k * 0.28, 9.0 - k * 0.8, 1.6 - k * 0.1, [-0.02, 1.16, 0], 42);
    }
  }
};

export const GlassesScene: React.FC<SceneProps> = ({ frame, dur, v, accent, accentHot, accent2 }) => {
  const p = clamp01(frame / (dur - 1));
  const cam = glassesCam(v, p);
  const pbr = usePbr();

  /* v0：眼镜从折叠状态一次性展开，展台升起 HUD 启动环 */
  const unfold = seg(p, 0.24, 0.58);
  const bootHud = seg(p, 0.62, 0.88);
  const dockOn = seg(p, 0.08, 0.32);
  const dockPulse = eventT(p, 0.2, 0.22);

  /* v1：取景框锁定招牌 → 扫描线扫过 → 译文逐行替换 */
  const lock = seg(p, 0.08, 0.28);
  const scanT = eventT(p, 0.3, 0.2);
  const trans = seg(p, 0.46, 0.72);
  const answer = seg(p, 0.66, 0.86);
  const linkGlow = seg(p, 0.06, 0.26);

  /* v2：光机点亮 → 波导折线逐段填满 → 出瞳投影卡片弹出 */
  const wave = seg(p, 0.14, 0.68);
  const proj = seg(p, 0.7, 0.92);

  /* v3：录制灯点亮 → 本地链路点亮 → 隐私盾升起挡下外部上传包 */
  const ledOn = seg(p, 0.16, 0.32);
  const ledPulse = eventT(p, 0.22, 0.22);
  const localFlow = seg(p, 0.28, 0.46);
  const shieldOn = seg(p, 0.5, 0.66);

  /* v4：电量逐格下降 → 低电转琥珀 → 重量指针摆动后稳定 */
  const drain = seg(p, 0.12, 0.64);
  const litSegs = 4 - Math.floor(drain * 3);
  const lowBatt = seg(p, 0.66, 0.78);
  const needle = lerp(-1.15, 0.34, seg(p, 0.18, 0.56));

  /* v5：手机唤醒 → 配对光桥连接 → 三张功能卡依次弹出 */
  const phoneWake = seg(p, 0.08, 0.28);
  const pairOn = seg(p, 0.28, 0.5);
  const tileOn = (i: number) => seg(p, 0.42 + i * 0.08, 0.6 + i * 0.08);
  const holdPulse = eventT(p, 0.82, 0.16);

  const v4Cable = useMemo(
    () =>
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(0.46, 0.705, -0.2),
          new THREE.Vector3(0.56, 0.69, -0.08),
          new THREE.Vector3(0.56, 0.69, 0.1),
        ]),
        16,
        0.02,
        6,
        false,
      ),
    [],
  );
  const v5Link = useMemo(
    () =>
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.56, 1.38, 0.02),
        new THREE.Vector3(0.44, 1.86, 0.06),
        new THREE.Vector3(0.12, 1.82, 0.02),
        new THREE.Vector3(-0.18, 1.52, 0.14),
      ]),
    [],
  );
  const v5LinkGeo = useMemo(() => new THREE.TubeGeometry(v5Link, 28, 0.012, 6, false), [v5Link]);
  const v3LinkGeo = useMemo(
    () =>
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(-0.16, 1.02, 0.2),
          new THREE.Vector3(0.04, 0.94, 0.24),
          new THREE.Vector3(0.2, 1.0, 0.24),
        ]),
        16,
        0.014,
        6,
        false,
      ),
    [],
  );

  return (
    <ThreeStage {...SIZE} dpr={1.5} bg={BG} fog={[11, 32]} env={0.34} shadows filmic exposure={1.07} cam={cam}>
      <StudioLights keyIntensity={1.85} rimColor={accent} rimIntensity={26} fillColor={accent2} />
      <CinemaEnv intensity={0.53} />
      <StageFloor y={-0.4} size={28} color="#05070F" />
      {v !== 4 ? <StageDeck accent={accent} accent2={accent2} energy={v === 0 ? dockOn : 0.5} /> : null}

      {/* ---------------- v0：下一个入口（全景展示台） ---------------- */}
      {v === 0 ? (
        <group>
          {/* 磁吸充电展台 */}
          <group position={[0, 0.1, 0]}>
            <mesh position={[0, 0.09, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[1.02, 1.12, 0.18, 64]} />
              <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.32, 0.32)} clearcoat={0.35} envMapIntensity={1.78} />
            </mesh>
            <mesh position={[0, 0.185, 0]} castShadow>
              <cylinderGeometry args={[0.88, 0.94, 0.05, 56]} />
              <meshPhysicalMaterial color="#0C1524" metalness={0.9} roughness={0.28} normalMap={pbr.aluN} normalScale={new THREE.Vector2(0.28, 0.28)} clearcoat={0.5} envMapIntensity={1.7} />
            </mesh>
            <mesh position={[0, 0.214, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.72, 0.014, 8, 64]} />
              <meshBasicMaterial color={accentHot} transparent opacity={0.18 + dockOn * 0.65} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
            <mesh position={[0, 0.216, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.44, 0.008, 6, 48]} />
              <meshBasicMaterial color={accent2} transparent opacity={0.2 + dockOn * 0.4} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
            {Array.from({ length: 12 }, (_, i) => {
              const a = (i / 12) * Math.PI * 2;
              return (
                <mesh key={i} position={[Math.sin(a) * 0.92, 0.15, Math.cos(a) * 0.92]} rotation={[0, a - Math.PI / 2, 0]} geometry={UNIT} scale={[0.09, 0.012, 0.02]}>
                  <meshBasicMaterial color={accent} transparent opacity={0.22 + dockOn * 0.4} blending={THREE.AdditiveBlending} depthWrite={false} />
                </mesh>
              );
            })}
            {Array.from({ length: 6 }, (_, i) => {
              const a = (i / 6) * Math.PI * 2 + 0.3;
              return <mesh key={`b${i}`} position={[Math.cos(a) * 0.98, 0.185, Math.sin(a) * 0.98]} rotation={[Math.PI / 2, 0, 0]} geometry={BOLT}>
                <meshPhysicalMaterial color={GOLD} metalness={0.95} roughness={0.3} envMapIntensity={1.8} />
              </mesh>;
            })}
            <mesh position={[0, 0.26, 0]}>
              <cylinderGeometry args={[0.2, 0.3, 0.06, 32]} />
              <meshPhysicalMaterial color="#16202E" metalness={0.92} roughness={0.26} clearcoat={0.45} envMapIntensity={1.75} />
            </mesh>
            <GlowOrb position={[0, 0.3, 0]} radius={0.06} color={accent} hot={accentHot} pulse={dockOn} />
          </group>

          <GlassesProp
            position={[0, 1.38, 0.02]}
            rotation={[-0.06, 0.58, 0.02]}
            scale={1.06}
            open={unfold}
            hud={bootHud}
            accent={accent}
            accentHot={accentHot}
            accent2={accent2}
          />
          {dockPulse !== null ? <PulseRing position={[0, 0.13, 0]} radius={1.12} t={dockPulse} color={accentHot} /> : null}
          <Stream frame={frame} from={[0, 0.34, 0]} to={[0, 1.1, 0]} count={14} color={accentHot} speed={0.03} spread={0.1} size={0.028} arc={0.02} opacity={0.28 + dockOn * 0.34} />
          {/* 展台两侧的悬浮标尺光点（静置，随 dockOn 明灭一次） */}
          {[-1, 1].map((s) => (
            <mesh key={s} position={[s * 1.42, 1.42, -0.1]} rotation={[0, 0, Math.PI / 2]} geometry={UNIT} scale={[0.012, 0.42, 0.012]}>
              <meshBasicMaterial color={accent} transparent opacity={0.2 + dockOn * 0.35} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
          ))}
        </group>
      ) : null}

      {/* ---------------- v1：第一视角交互（中景看招牌翻译） ---------------- */}
      {v === 1 ? (
        <group>
          <GlassesProp
            position={[-0.5, 1.4, 0.3]}
            rotation={[0.04, 0.55, 0.02]}
            scale={0.78}
            open={1}
            hud={0.55 + lock * 0.45}
            accent={accent}
            accentHot={accentHot}
            accent2={accent2}
          />
          {/* 立式招牌与支架 */}
          <group position={[0.72, 0.1, -0.12]} rotation={[0, -0.2, 0]}>
            <mesh position={[0, 0.03, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[0.24, 0.28, 0.06, 32]} />
              <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.28, 0.28)} clearcoat={0.35} envMapIntensity={1.75} />
            </mesh>
            <mesh position={[0, 0.3, 0]} castShadow>
              <cylinderGeometry args={[0.032, 0.042, 0.48, 16]} />
              <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.26} clearcoat={0.4} envMapIntensity={1.78} />
            </mesh>
            <group position={[0, 1.0, 0]} rotation={[-0.06, 0, 0]}>
              <mesh geometry={GL_SIGN_FRAME} castShadow>
                <meshPhysicalMaterial color="#16243A" metalness={0.86} roughness={0.28} normalMap={pbr.aluN} normalScale={new THREE.Vector2(0.26, 0.26)} clearcoat={0.5} envMapIntensity={1.7} />
              </mesh>
              <mesh geometry={GL_SIGN} position={[0, 0, 0.022]}>
                <meshPhysicalMaterial color="#0B1320" metalness={0.55} roughness={0.36} clearcoat={0.35} envMapIntensity={1.3} />
              </mesh>
              {/* 原文菜单行（被翻译后变暗） */}
              <mesh position={[-0.1, 0.3, 0.056]} geometry={UNIT} scale={[0.34, 0.055, 0.008]}>
                <meshBasicMaterial color={accentHot} transparent opacity={0.8 * (1 - trans * 0.7)} />
              </mesh>
              {[0.16, 0.05, -0.06, -0.17, -0.28].map((y, i) => (
                <mesh key={i} position={[-0.16 + (0.36 - i * 0.03) / 2 + 0.08, y, 0.055]} geometry={UNIT} scale={[0.36 - i * 0.03, 0.036, 0.008]}>
                  <meshBasicMaterial color="#8FA3C0" transparent opacity={0.7 * (1 - trans * 0.75)} />
                </mesh>
              ))}
              {/* 译文行：由左向右显现 */}
              {[0.16, 0.05, -0.06, -0.17, -0.28].map((y, i) => {
                const t = seg(trans, i * 0.12, i * 0.12 + 0.34);
                if (t <= 0.01) return null;
                return (
                  <mesh key={`t${i}`} position={[-0.18 + ((0.42 - i * 0.04) * t) / 2 + 0.08, y, 0.06]} geometry={UNIT} scale={[(0.42 - i * 0.04) * t, 0.042, 0.01]}>
                    <meshBasicMaterial color={i % 2 === 0 ? accentHot : accent} transparent opacity={0.9} blending={THREE.AdditiveBlending} depthWrite={false} />
                  </mesh>
                );
              })}
              {/* 取景四角框 */}
              {[
                [-1, 1],
                [1, 1],
                [-1, -1],
                [1, -1],
              ].map(([sx, sy]) => (
                <group key={`${sx}${sy}`} position={[sx * 0.44 * lerp(1.22, 1, lock), sy * 0.55 * lerp(1.22, 1, lock), 0.07]} scale={lock}>
                  <mesh position={[-sx * 0.07, 0, 0]} geometry={UNIT} scale={[0.14, 0.022, 0.01]}>
                    <meshBasicMaterial color={accentHot} />
                  </mesh>
                  <mesh position={[0, -sy * 0.07, 0]} geometry={UNIT} scale={[0.022, 0.14, 0.01]}>
                    <meshBasicMaterial color={accentHot} />
                  </mesh>
                </group>
              ))}
              {/* 扫描线：一次性自上而下 */}
              {scanT !== null ? (
                <mesh position={[0, lerp(0.46, -0.46, scanT), 0.075]} geometry={UNIT} scale={[0.78, 0.022, 0.012]}>
                  <meshBasicMaterial color={accentHot} transparent opacity={Math.sin(scanT * Math.PI) * 0.9} blending={THREE.AdditiveBlending} depthWrite={false} />
                </mesh>
              ) : null}
            </group>
          </group>

          {/* 答卡：取景完成后的 HUD 结果 */}
          {answer > 0.01 ? (
            <group position={[-0.02, lerp(1.68, 1.84, answer), 0.36]} rotation={[0, 0.16, 0]} scale={0.72 + 0.28 * answer}>
              <mesh geometry={GL_HUD_CARD} castShadow>
                <meshPhysicalMaterial color="#0B1728" metalness={0.72} roughness={0.22} clearcoat={0.7} envMapIntensity={1.6} emissive={accent} emissiveIntensity={0.14 + answer * 0.26} transparent opacity={answer} />
              </mesh>
              <mesh position={[-0.15, 0.1, 0.02]} rotation={[0, 0, 0]}>
                <torusGeometry args={[0.055, 0.014, 8, 24]} />
                <meshPhysicalMaterial color={GOLD} metalness={0.95} roughness={0.22} envMapIntensity={1.9} />
              </mesh>
              {[0.1, 0.02, -0.06, -0.14].map((y, i) => (
                <mesh key={i} position={[0.06, y, 0.02]} geometry={UNIT} scale={[0.26 - i * 0.04, 0.028, 0.008]}>
                  <meshBasicMaterial color={i === 0 ? accentHot : accent} transparent opacity={answer * 0.85} />
                </mesh>
              ))}
            </group>
          ) : null}
          <Beam from={[-0.2, 1.42, 0.34]} to={[0.58, 1.08, 0.02]} rTop={0.02} rBottom={0.16} color={accent2} opacity={(scanT !== null ? Math.sin(scanT * Math.PI) * 0.22 : 0) + linkGlow * 0.08} segments={16} />
          <PulseRing position={[-0.58, 0.12, 0.3]} radius={0.78} t={eventT(p, 0.66, 0.18) ?? 0} color={accent} />
        </group>
      ) : null}

      {/* ---------------- v2：轻薄化与光学（微距光波导剖面） ---------------- */}
      {v === 2 ? (
        <group>
          <GlassesProp
            position={[0.02, 0.98, 0.04]}
            rotation={[0, -0.6, 0]}
            scale={1.0}
            open={1}
            hud={0.35 + wave * 0.35}
            wave={wave}
            accent={accent}
            accentHot={accentHot}
            accent2={accent2}
          />
          {/* 投影出来的画面卡片：从出瞳位置弹出 */}
          {proj > 0.01 ? (
            <group position={[0.86, 1.22 + (1 - proj) * -0.08, 0.62]} rotation={[0, 0.1, 0.02]} scale={0.68 + 0.32 * proj}>
              <mesh geometry={GL_HUD_CARD} scale={0.82} castShadow>
                <meshPhysicalMaterial color="#081422" metalness={0.78} roughness={0.24} clearcoat={0.65} envMapIntensity={1.5} emissive={accent} emissiveIntensity={0.03 + proj * 0.08} transparent opacity={Math.min(1, proj * 1.15)} />
              </mesh>
              <mesh position={[0, 0.105, 0.018]} geometry={UNIT} scale={[0.34, 0.035, 0.008]}>
                <meshBasicMaterial color={accentHot} transparent opacity={proj * 0.9} />
              </mesh>
              <mesh position={[-0.08, 0.0, 0.018]} geometry={UNIT} scale={[0.14, 0.1, 0.008]}>
                <meshBasicMaterial color={accent} transparent opacity={proj * 0.65} />
              </mesh>
              {[0.03, -0.03, -0.09].map((y, i) => (
                <mesh key={i} position={[0.08, y, 0.018]} geometry={UNIT} scale={[0.14 - i * 0.02, 0.022, 0.008]}>
                  <meshBasicMaterial color={i === 0 ? accentHot : accent2} transparent opacity={proj * 0.8} />
                </mesh>
              ))}
              {/* 卡片边框微光 */}
              <mesh position={[0, 0.145, 0.018]} geometry={UNIT} scale={[0.42, 0.008, 0.008]}>
                <meshBasicMaterial color={accent2} transparent opacity={proj * 0.6} />
              </mesh>
              <mesh position={[0, -0.145, 0.018]} geometry={UNIT} scale={[0.42, 0.008, 0.008]}>
                <meshBasicMaterial color={accent2} transparent opacity={proj * 0.6} />
              </mesh>
            </group>
          ) : null}
          <Beam from={[0.5, 1.02, 0.44]} to={[0.78, 1.16, 0.6]} rTop={0.015} rBottom={0.09} color={accentHot} opacity={wave * 0.2} segments={12} />
          <PulseRing position={[0.42, 0.98, 0.34]} radius={0.4} t={eventT(p, 0.72, 0.18) ?? 0} color={accent} />
        </group>
      ) : null}

      {/* ---------------- v3：隐私与礼仪（微距相机模块 + 本地芯片护盾） ---------------- */}
      {v === 3 ? (
        <group>
          {/* 左：镜腿相机模组（摄像头 + 录制指示灯） */}
          <group position={[-0.38, 1.02, 0.1]} rotation={[0, -0.34, 0.04]} scale={1.08}>
            <mesh geometry={GL_TEMPLE_MOD} castShadow>
              <meshPhysicalMaterial color="#DCE3EE" metalness={0.96} roughness={0.22} roughnessMap={pbr.brushedR} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.18, 0.18)} clearcoat={0.32} envMapIntensity={2.1} />
            </mesh>
            <mesh position={[-0.02, -0.045, 0.132]} geometry={UNIT} scale={[0.56, 0.014, 0.008]}>
              <meshBasicMaterial color="#2B374A" />
            </mesh>
            <mesh position={[0.04, 0.108, 0.08]} geometry={UNIT} scale={[0.5, 0.012, 0.03]}>
              <meshBasicMaterial color={accent} transparent opacity={0.32 + shieldOn * 0.5} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
            {[
              [0.3, 0.075],
              [0.3, -0.075],
            ].map(([x, y]) => (
              <mesh key={`${x}-${y}`} position={[x, y, 0.132]} rotation={[Math.PI / 2, 0, 0]} geometry={BOLT}>
                <meshPhysicalMaterial color={GOLD} metalness={0.95} roughness={0.28} envMapIntensity={1.85} />
              </mesh>
            ))}
            {/* 摄像头模组 */}
            <group position={[-0.22, 0.0, 0.13]}>
              <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
                <cylinderGeometry args={[0.128, 0.138, 0.1, 36]} />
                <meshPhysicalMaterial color="#3A475E" metalness={0.96} roughness={0.22} clearcoat={0.4} envMapIntensity={1.9} />
              </mesh>
              <mesh position={[0, 0, 0.056]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.1, 0.104, 0.03, 36]} />
                <meshPhysicalMaterial color="#05090F" metalness={0.6} roughness={0.06} clearcoat={1} envMapIntensity={1.8} />
              </mesh>
              <mesh position={[0, 0, 0.076]}>
                <sphereGeometry args={[0.042, 18, 14]} />
                <meshPhysicalMaterial color={accent2} emissive={accent2} emissiveIntensity={0.35 + ledOn * 0.45} metalness={0.5} roughness={0.1} clearcoat={1} envMapIntensity={1.8} />
              </mesh>
              <mesh position={[0, 0, 0.054]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.126, 0.016, 8, 40]} />
                <meshPhysicalMaterial color={GOLD} metalness={0.97} roughness={0.2} envMapIntensity={1.92} />
              </mesh>
            </group>
            {/* 录制指示灯 */}
            <group position={[0.03, 0.085, 0.136]}>
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.05, 0.05, 0.02, 24]} />
                <meshStandardMaterial color={ledOn > 0.1 ? "#FF3B50" : "#3A2430"} emissive="#FF2D46" emissiveIntensity={0.15 + ledOn * 2.3} metalness={0.4} roughness={0.3} />
              </mesh>
              <mesh position={[0, 0, 0.016]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.08, 0.013, 6, 30]} />
                <meshBasicMaterial color="#FF5D6C" transparent opacity={0.15 + ledOn * 0.9} blending={THREE.AdditiveBlending} depthWrite={false} />
              </mesh>
            </group>
            {/* 右端金色铰链与镜腿延伸 */}
            <mesh position={[0.33, 0, 0.0]} rotation={[0, 0, Math.PI / 2]} castShadow>
              <cylinderGeometry args={[0.075, 0.075, 0.14, 22]} />
              <meshPhysicalMaterial color={GOLD} metalness={0.97} roughness={0.22} envMapIntensity={1.9} />
            </mesh>
            <mesh position={[0.34, -0.01, -0.34]} geometry={GL_TEMPLE} scale={[0.9, 1.35, 0.62]} castShadow>
              <meshPhysicalMaterial color="#DCE3EE" metalness={0.96} roughness={0.24} roughnessMap={pbr.brushedR} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.16, 0.16)} clearcoat={0.32} envMapIntensity={2.0} />
            </mesh>
            <mesh position={[0.34, -0.02, -0.62]} geometry={UNIT} scale={[0.055, 0.08, 0.1]}>
              <meshPhysicalMaterial color="#1B2536" metalness={0.6} roughness={0.35} clearcoat={0.5} envMapIntensity={1.4} />
            </mesh>
          </group>

          {/* 右：本地处理芯片板 + 隐私护盾 */}
          <group position={[0.44, 1.02, 0.14]} rotation={[0, -0.32, 0]}>
            <mesh geometry={GL_BOARD} castShadow>
              <meshPhysicalMaterial color="#0C2428" metalness={0.72} roughness={0.3} normalMap={pbr.aluN} normalScale={new THREE.Vector2(0.2, 0.2)} clearcoat={0.5} envMapIntensity={1.6} emissive={accent2} emissiveIntensity={0.03 + localFlow * 0.08} />
            </mesh>
            {/* 电路走线 */}
            {[-0.09, -0.03, 0.03, 0.09].map((y, i) => (
              <mesh key={i} position={[-0.14 + i * 0.02, y, 0.03]} geometry={UNIT} scale={[0.12, 0.01, 0.006]}>
                <meshBasicMaterial color={accent2} transparent opacity={0.35 + localFlow * 0.5} />
              </mesh>
            ))}
            {/* 芯片本体与金手指 */}
            <mesh geometry={GL_CHIP} position={[0.02, 0, 0.045]} castShadow>
              <meshPhysicalMaterial color="#102A34" metalness={0.84} roughness={0.24} clearcoat={0.6} envMapIntensity={1.75} emissive={accent2} emissiveIntensity={0.12 + localFlow * 0.6} />
            </mesh>
            {[-0.075, -0.025, 0.025, 0.075].map((x) => (
              <mesh key={x} position={[x, 0, 0.028]} geometry={UNIT} scale={[0.016, 0.25, 0.01]}>
                <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} envMapIntensity={1.9} />
              </mesh>
            ))}
            {/* 四角螺栓 */}
            {[
              [-0.18, 0.13],
              [0.18, 0.13],
              [-0.18, -0.13],
              [0.18, -0.13],
            ].map(([x, y]) => (
              <mesh key={`${x}-${y}`} position={[x, y, 0.032]} rotation={[Math.PI / 2, 0, 0]} geometry={BOLT}>
                <meshPhysicalMaterial color={STEEL} metalness={0.95} roughness={0.3} envMapIntensity={1.8} />
              </mesh>
            ))}
            {/* 隐私护盾：玻璃罩升起 + 芯片外圈边界 */}
            <mesh geometry={GL_SHIELD} position={[0.02, lerp(-0.14, 0.02, shieldOn), 0.1]} scale={[1.06, 1, 1.3]}>
              <meshPhysicalMaterial color="#D6F7FF" transmission={0.55} thickness={0.08} roughness={0.06} metalness={0} clearcoat={1} envMapIntensity={1.5} transparent opacity={0.3 + shieldOn * 0.45} emissive={accent2} emissiveIntensity={shieldOn * 0.28} />
            </mesh>
            <mesh position={[0.02, 0, 0.036]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.215, 0.012, 6, 48]} />
              <meshBasicMaterial color={accent2} transparent opacity={shieldOn * 0.8} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
            <mesh position={[0.02, 0, 0.05]}>
              <sphereGeometry args={[0.024, 12, 8]} />
              <meshStandardMaterial color={accent2} emissive={accent2} emissiveIntensity={0.4 + localFlow * 1.6} metalness={0.4} roughness={0.3} />
            </mesh>
          </group>

          {/* 摄像头 → 本地芯片 的短数据线 */}
          <mesh geometry={v3LinkGeo}>
            <meshBasicMaterial color={accent2} transparent opacity={0.2 + localFlow * 0.55} blending={THREE.AdditiveBlending} depthWrite={false} />
          </mesh>
          {localFlow > 0.02 && localFlow < 0.98 ? (
            <mesh position={[lerp(-0.14, 0.22, localFlow), 1.01, 0.24]} geometry={GL_PACKET} scale={0.75}>
              <meshStandardMaterial color={accent2} emissive={accent2} emissiveIntensity={1.5} metalness={0.45} roughness={0.28} />
            </mesh>
          ) : null}

          {/* 外部上传包：靠近芯片时被护盾弹开 */}
          {[0, 1].map((i) => {
            const tt = clamp01((p - (0.42 + i * 0.05)) / 0.26);
            if (tt <= 0 || tt >= 1) return null;
            const hitX = 0.62 + i * 0.05;
            const hitY = 1.16 + i * 0.06;
            const pos: [number, number, number] =
              tt < 0.55
                ? [lerp(0.94 + i * 0.04, hitX, ease(tt / 0.55)), lerp(1.36 - i * 0.08, hitY, ease(tt / 0.55)), lerp(0.34, 0.2, ease(tt / 0.55))]
                : [lerp(hitX, hitX + 0.2, ease((tt - 0.55) / 0.45)), lerp(hitY, hitY + 0.22, ease((tt - 0.55) / 0.45)), lerp(0.2, 0.34, ease((tt - 0.55) / 0.45))];
            if (Math.sin(Math.min(1, tt * 1.2) * Math.PI) < 0.05) return null;
            return (
              <mesh key={i} geometry={GL_PACKET} position={pos} rotation={[tt * 2, tt * 3, i]} scale={0.85}>
                <meshStandardMaterial color="#FF5D6C" emissive="#FF4D6D" emissiveIntensity={1.25} metalness={0.45} roughness={0.3} />
              </mesh>
            );
          })}

          {ledPulse !== null ? <PulseRing position={[-0.35, 1.1, 0.26]} radius={0.34} t={ledPulse} color="#FF5D6C" tube={0.01} /> : null}
          <PulseRing position={[0.42, 1.0, 0.22]} radius={0.46} t={eventT(p, 0.6, 0.2) ?? 0} color={accent2} />
        </group>
      ) : null}

      {/* ---------------- v4：续航与重量（俯视桌面） ---------------- */}
      {v === 4 ? (
        <group>
          <StageDeck accent={accent} accent2={accent2} energy={0.45} />
          {/* 桌面与桌腿 */}
          <mesh geometry={GL_DESK} position={[0, 0.56, 0]} castShadow receiveShadow>
            <meshPhysicalMaterial color="#0B1320" metalness={0.86} roughness={0.36} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.4, 0.4)} clearcoat={0.3} envMapIntensity={1.55} />
          </mesh>
          {[
            [-1.12, -0.6],
            [1.12, -0.6],
            [-1.12, 0.6],
            [1.12, 0.6],
          ].map(([x, z]) => (
            <mesh key={`${x}-${z}`} geometry={GL_DESK_LEG} position={[x, 0.27, z]} castShadow>
              <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.3} clearcoat={0.35} envMapIntensity={1.75} />
            </mesh>
          ))}
          <mesh position={[0, 0.624, 0]} geometry={UNIT} scale={[2.44, 0.01, 1.3]}>
            <meshPhysicalMaterial color="#131E2E" metalness={0.78} roughness={0.5} normalMap={pbr.aluR} normalScale={new THREE.Vector2(0.35, 0.35)} clearcoat={0.2} envMapIntensity={1.35} />
          </mesh>

          {/* 充电托盘与折叠收纳的眼镜 */}
          <mesh geometry={GL_TRAY} position={[-0.18, 0.655, 0.04]} castShadow receiveShadow>
            <meshPhysicalMaterial color="#0F1A2A" metalness={0.88} roughness={0.28} normalMap={pbr.aluN} normalScale={new THREE.Vector2(0.26, 0.26)} clearcoat={0.45} envMapIntensity={1.7} />
          </mesh>
          <mesh position={[-0.18, 0.69, 0.04]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.42, 0.008, 6, 48]} />
            <meshBasicMaterial color={accent} transparent opacity={0.3 + needle * 0.15} blending={THREE.AdditiveBlending} depthWrite={false} />
          </mesh>
          <GlassesProp
            position={[-0.18, 0.72, 0.04]}
            rotation={[-Math.PI / 2 + 0.04, 0.28, 0]}
            scale={0.9}
            open={0.16}
            hud={0.5 * seg(p, 0.5, 0.8)}
            accent={accent}
            accentHot={accentHot}
            accent2={accent2}
          />
          {/* 重量指针表 */}
          <group position={[-0.95, 0.695, 0.24]} rotation={[0, 0.12, 0]}>
            <mesh geometry={GL_DIAL} castShadow>
              <meshPhysicalMaterial color="#0E1827" metalness={0.88} roughness={0.28} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.26, 0.26)} clearcoat={0.45} envMapIntensity={1.72} />
            </mesh>
            <mesh position={[0, 0.04, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.2, 0.2, 0.02, 40]} />
              <meshPhysicalMaterial color="#12213A" metalness={0.72} roughness={0.3} clearcoat={0.65} envMapIntensity={1.5} emissive={accent} emissiveIntensity={0.05 + needle * 0.05} />
            </mesh>
            <mesh position={[0, 0.052, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.215, 0.014, 8, 44]} />
              <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} envMapIntensity={1.9} />
            </mesh>
            {Array.from({ length: 9 }, (_, i) => {
              const a = -2.2 + (i / 8) * 2.6;
              return (
                <mesh key={i} position={[Math.sin(a) * 0.165, 0.056, Math.cos(a) * 0.165]} rotation={[0, a, 0]} geometry={UNIT} scale={[0.014, 0.008, 0.045]}>
                  <meshBasicMaterial color={i >= 5 ? accent2 : "#8FA3C0"} transparent opacity={0.8} />
                </mesh>
              );
            })}
            <mesh position={[0, 0.06, 0]} rotation={[0, needle, 0]}>
              <mesh position={[0, 0, 0.08]} geometry={UNIT} scale={[0.016, 0.01, 0.17]}>
                <meshBasicMaterial color={accentHot} />
              </mesh>
            </mesh>
            <mesh position={[0, 0.066, 0]}>
              <sphereGeometry args={[0.028, 14, 10]} />
              <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} envMapIntensity={1.9} />
            </mesh>
          </group>

          {/* 电池盒与电量格 */}
          <group position={[0.78, 0.7, -0.3]} rotation={[0, -0.14, 0]}>
            <mesh geometry={GL_BATT} castShadow>
              <meshPhysicalMaterial color="#16243A" metalness={0.88} roughness={0.26} normalMap={pbr.aluN} normalScale={new THREE.Vector2(0.24, 0.24)} clearcoat={0.55} envMapIntensity={1.75} />
            </mesh>
            <mesh position={[0, 0.058, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.1, 0.012, 8, 32]} />
              <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} envMapIntensity={1.9} />
            </mesh>
            {[0, 1, 2, 3].map((i) => {
              const on = i < litSegs;
              const col = lowBatt > 0.5 && i < 1 ? "#FFB86B" : accentHot;
              return (
                <mesh key={i} position={[-0.21 + i * 0.14, 0.06, 0]} geometry={UNIT} scale={[0.1, 0.012, 0.16]}>
                  <meshStandardMaterial color={on ? col : "#1C2839"} emissive={on ? (lowBatt > 0.5 && i < 1 ? "#FFB86B" : accent) : "#000000"} emissiveIntensity={on ? 0.85 : 0} metalness={0.4} roughness={0.3} />
                </mesh>
              );
            })}
            <mesh position={[-0.3, 0, 0.04]}>
              <sphereGeometry args={[0.028, 12, 8]} />
              <meshStandardMaterial color={lowBatt > 0.5 ? "#FFB86B" : accent2} emissive={lowBatt > 0.5 ? "#FFB86B" : accent2} emissiveIntensity={0.4 + lowBatt * 1.6} metalness={0.4} roughness={0.3} />
            </mesh>
          </group>
          <mesh geometry={v4Cable}>
            <meshPhysicalMaterial color="#0B1019" metalness={0.4} roughness={0.52} clearcoat={0.3} envMapIntensity={1.25} />
          </mesh>
          {/* 备用手机（反面朝上，交代日常携带） */}
          <group position={[-0.96, 0.67, -0.44]} rotation={[0, 0.18, 0]}>
            <mesh geometry={UNIT} scale={[0.48, 0.03, 0.92]} castShadow>
              <meshPhysicalMaterial color="#2A3A52" metalness={0.86} roughness={0.28} clearcoat={0.5} envMapIntensity={1.7} />
            </mesh>
            <mesh position={[-0.14, 0.02, -0.3]} geometry={UNIT} scale={[0.16, 0.012, 0.16]}>
              <meshPhysicalMaterial color="#0A111C" metalness={0.8} roughness={0.16} clearcoat={0.9} envMapIntensity={1.8} />
            </mesh>
            <mesh position={[-0.14, 0.03, -0.3]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.024, 0.024, 0.01, 16]} />
              <meshBasicMaterial color="#26354D" />
            </mesh>
          </group>
          <PulseRing position={[0.78, 0.66, -0.3]} radius={0.5} t={eventT(p, 0.66, 0.2) ?? 0} color={accentHot} />
        </group>
      ) : null}

      {/* ---------------- v5：手机的搭档（低机位英雄收束） ---------------- */}
      {v === 5 ? (
        <group>
          <GlassesProp
            position={[-0.52, 1.36, 0.16]}
            rotation={[0.03, 0.5, 0.02]}
            scale={0.98}
            open={1}
            hud={0.3 + pairOn * 0.45 + seg(p, 0.8, 0.94) * 0.25}
            accent={accent}
            accentHot={accentHot}
            accent2={accent2}
          />
          {/* 手机：立在充电托上，被唤醒并与眼镜配对 */}
          <group position={[0.62, 0.72, -0.06]} rotation={[-0.1, -0.3, 0]}>
            <mesh geometry={GL_PHONE} castShadow>
              <meshPhysicalMaterial color="#7C8AA0" metalness={0.96} roughness={0.26} roughnessMap={pbr.brushedR} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.16, 0.16)} clearcoat={0.35} envMapIntensity={1.7} />
            </mesh>
            <mesh position={[0, 0, 0.032]}>
              <planeGeometry args={[0.55, 1.16]} />
              <meshPhysicalMaterial color="#050A12" metalness={0.35} roughness={0.1} clearcoat={1} clearcoatRoughness={0.05} envMapIntensity={1.2} emissive={accent} emissiveIntensity={0.015 + phoneWake * 0.05} />
            </mesh>
            {/* 屏幕 UI：唤醒后点亮的导航/卡片条 */}
            {[0.4, 0.32, 0.1, -0.06, -0.14].map((y, i) => (
              <mesh key={i} position={[i < 2 ? -0.04 : 0.02, y, 0.036]} geometry={UNIT} scale={[i < 2 ? 0.34 - i * 0.08 : 0.4, i < 2 ? 0.045 : 0.07, 0.006]}>
                <meshBasicMaterial color={i === 0 ? accentHot : accent} transparent opacity={phoneWake * (i < 2 ? 0.62 : 0.32)} blending={THREE.AdditiveBlending} depthWrite={false} />
              </mesh>
            ))}
            <mesh position={[0, -0.34, 0.038]} geometry={UNIT} scale={[0.36, 0.26, 0.006]}>
              <meshBasicMaterial color={accent2} transparent opacity={phoneWake * 0.14} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
            {/* 背部摄像头岛 */}
            <mesh position={[-0.16, 0.4, -0.04]} geometry={UNIT} scale={[0.2, 0.2, 0.02]}>
              <meshPhysicalMaterial color="#1A2434" metalness={0.85} roughness={0.2} clearcoat={0.7} envMapIntensity={1.75} />
            </mesh>
            {[-0.03, 0.03].map((y) => (
              <mesh key={y} position={[-0.19, 0.4 + y, -0.052]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.038, 0.04, 0.02, 18]} />
                <meshPhysicalMaterial color="#05090F" metalness={0.7} roughness={0.1} clearcoat={1} envMapIntensity={1.8} />
              </mesh>
            ))}
            <mesh position={[0.04, 0.6, 0.034]} geometry={UNIT} scale={[0.02, 0.1, 0.01]}>
              <meshBasicMaterial color={accent} transparent opacity={0.5 + phoneWake * 0.4} />
            </mesh>
          </group>
          {/* 充电托 */}
          <group position={[0.62, 0.1, -0.08]} rotation={[0, -0.3, 0]}>
            <mesh position={[0, 0.08, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.5, 0.16, 0.34]} />
              <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.28, 0.28)} clearcoat={0.35} envMapIntensity={1.75} />
            </mesh>
            <mesh position={[0, 0.17, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.18, 0.012, 8, 32]} />
              <meshBasicMaterial color={accent} transparent opacity={0.3 + phoneWake * 0.45} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
          </group>

          {/* 配对光桥：手机 ↔ 眼镜，一次性点亮并传递两枚数据包 */}
          <mesh geometry={v5LinkGeo}>
            <meshBasicMaterial color={accent} transparent opacity={pairOn * 0.34} blending={THREE.AdditiveBlending} depthWrite={false} />
          </mesh>
          {[0, 1].map((k) => {
            const tt = (pairOn - k * 0.28) / 0.72;
            if (tt <= 0 || tt >= 1) return null;
            const pt = v5Link.getPointAt(ease(tt));
            return (
              <mesh key={k} geometry={GL_PACKET} position={[pt.x, pt.y, pt.z]} scale={0.65 + 0.25 * Math.sin(tt * Math.PI)}>
                <meshStandardMaterial color={k === 0 ? accent2 : accentHot} emissive={k === 0 ? accent2 : accentHot} emissiveIntensity={1.7} metalness={0.45} roughness={0.28} />
              </mesh>
            );
          })}

          {/* 三张功能卡：导航 / 提词 / 翻译，依次升起 */}
          {[
            { pos: [-0.74, 1.92, -0.02] as [number, number, number], rotY: 0.16 },
            { pos: [-0.14, 1.98, -0.1] as [number, number, number], rotY: 0.02 },
            { pos: [0.46, 1.92, -0.02] as [number, number, number], rotY: -0.12 },
          ].map((tile, i) => {
            const on = tileOn(i);
            if (on <= 0.01) return null;
            return (
              <group key={i} position={[tile.pos[0], lerp(1.72, tile.pos[1], on), tile.pos[2]]} rotation={[0, tile.rotY, 0]} scale={0.72 + 0.28 * on}>
                <mesh geometry={GL_TILE} castShadow>
                  <meshPhysicalMaterial color="#0B1728" metalness={0.74} roughness={0.24} clearcoat={0.6} envMapIntensity={1.5} emissive={i === 1 ? accent2 : accent} emissiveIntensity={0.03 + on * 0.11} transparent opacity={on} />
                </mesh>
                <mesh position={[0, 0.18, 0.02]} geometry={UNIT} scale={[0.3, 0.014, 0.008]}>
                  <meshBasicMaterial color={i === 1 ? accent2 : accent} transparent opacity={on * 0.7} />
                </mesh>
                {i === 0 ? (
                  <>
                    <mesh position={[0, -0.02, 0.026]} geometry={UNIT} scale={[0.07, 0.16, 0.01]}>
                      <meshBasicMaterial color={accentHot} transparent opacity={on} />
                    </mesh>
                    <mesh position={[-0.055, 0.12, 0.026]} rotation={[0, 0, -0.72]} geometry={UNIT} scale={[0.08, 0.03, 0.01]}>
                      <meshBasicMaterial color={accentHot} transparent opacity={on} />
                    </mesh>
                    <mesh position={[0.055, 0.12, 0.026]} rotation={[0, 0, 0.72]} geometry={UNIT} scale={[0.08, 0.03, 0.01]}>
                      <meshBasicMaterial color={accentHot} transparent opacity={on} />
                    </mesh>
                  </>
                ) : null}
                {i === 1 ? (
                  <>
                    {[0.07, 0.0, -0.07].map((y, li) => (
                      <mesh key={li} position={[li === 1 ? 0.02 : 0, y, 0.026]} geometry={UNIT} scale={[li === 1 ? 0.24 : 0.18, 0.032, 0.01]}>
                        <meshBasicMaterial color={li === 1 ? accentHot : accent2} transparent opacity={on * 0.9} />
                      </mesh>
                    ))}
                    <mesh position={[-0.17, 0.07, 0.026]} geometry={UNIT} scale={[0.02, 0.16, 0.01]}>
                      <meshBasicMaterial color={accentHot} transparent opacity={on} />
                    </mesh>
                  </>
                ) : null}
                {i === 2 ? (
                  <>
                    <mesh position={[-0.06, 0.03, 0.026]} geometry={UNIT} scale={[0.2, 0.13, 0.01]}>
                      <meshBasicMaterial color={accent} transparent opacity={on * 0.7} />
                    </mesh>
                    <mesh position={[0.07, -0.04, 0.03]} geometry={UNIT} scale={[0.2, 0.13, 0.01]}>
                      <meshBasicMaterial color={accent2} transparent opacity={on * 0.75} />
                    </mesh>
                    <mesh position={[-0.09, 0.05, 0.032]} geometry={UNIT} scale={[0.05, 0.02, 0.008]}>
                      <meshBasicMaterial color={accentHot} transparent opacity={on} />
                    </mesh>
                    <mesh position={[0.04, -0.02, 0.036]} geometry={UNIT} scale={[0.05, 0.02, 0.008]}>
                      <meshBasicMaterial color={accentHot} transparent opacity={on} />
                    </mesh>
                  </>
                ) : null}
              </group>
            );
          })}
          {holdPulse !== null ? <PulseRing position={[0, 0.12, 0]} radius={1.5} t={holdPulse} color={accentHot} /> : null}
          <GlowOrb position={[-0.52, 1.72, 0.16]} radius={0.045} color={accent} hot={accentHot} pulse={pairOn} />
        </group>
      ) : null}

      <Dust frame={frame} count={48} radius={2.9} yTop={3.1} yBottom={-0.1} color={accentHot} size={0.016} opacity={0.32} />
    </ThreeStage>
  );
};
