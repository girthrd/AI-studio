import React, { useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { SH, SW, progress, rand } from "../gpu/cinematic/theme";
import { StageFloor, StudioLights, ThreeStage } from "../gpu/cinematic/three";
import { CinemaEnv } from "../lithography/shorts/ShortsShots";
import { Beam, Dust, GlowOrb, PulseRing, Stream, shotCam, usePbr, type SceneProps } from "./common";

const W = SW;
const H = SH;
const BG = "#04060E";
const SIZE = { width: W, height: H };

/* ------------------------------------------------------------------ */
/* 11 · Agent：任务核心 + 环绕工具节点 + 任务流                          */
/* ------------------------------------------------------------------ */

const TOOL_COUNT = 8;
const TOOL_BOX = new RoundedBoxGeometry(0.34, 0.34, 0.34, 2, 0.08);
const CHIP_GEOM = new RoundedBoxGeometry(0.12, 0.12, 0.12, 2, 0.03);

export const AgentScene: React.FC<SceneProps> = ({ frame, dur, v, accent, accentHot, accent2, shot }) => {
  const p = progress(frame, 0, dur);
  const cam = shotCam(shot, p, { r: 7.8, h: 2.5, look: [0, 0.78, 0], fov: 43 });
  const pbr = usePbr();
  const corePulse = 0.5 + 0.5 * Math.sin(frame * 0.11);
  const colors = [accent, accent2, accentHot];

  const tools = Array.from({ length: TOOL_COUNT }, (_, i) => {
    const a = (i / TOOL_COUNT) * Math.PI * 2 + frame * 0.0035 + 0.4;
    const rad = 1.78;
    const y = 0.82 + Math.sin(i * 1.7 + 0.5) * 0.5;
    const pos: [number, number, number] = [Math.cos(a) * rad, y, Math.sin(a) * rad];
    const active = (i + v) % TOOL_COUNT < 3;
    return { i, pos, active, color: colors[i % 3], phase: i * 1.3 };
  });

  const core: [number, number, number] = [0, 0.84, 0];

  return (
    <ThreeStage {...SIZE} dpr={1.5} bg={BG} fog={[10, 30]} env={0.3} shadows filmic exposure={1.07} cam={cam}>
      <StudioLights keyIntensity={1.8} rimColor={accent} rimIntensity={26} fillColor={accent2} />
      <StageFloor y={-0.36} size={28} color="#05070F" />

      {/* 中央任务核心 */}
      <group position={core}>
        <mesh castShadow>
          <sphereGeometry args={[0.6, 40, 28]} />
          <meshPhysicalMaterial
            color="#D5DAFF"
            transmission={0.82}
            thickness={0.45}
            ior={1.42}
            roughness={0.04}
            metalness={0}
            clearcoat={1}
            clearcoatRoughness={0.05}
            envMapIntensity={1.3}
            transparent
            opacity={0.78}
          />
        </mesh>
        <GlowOrb position={[0, 0, 0]} radius={0.2} color={accent} hot={accentHot} pulse={corePulse} />
        <mesh rotation={[Math.PI / 2 + 0.5, frame * 0.02, 0.4]}>
          <torusGeometry args={[0.9, 0.012, 8, 72]} />
          <meshBasicMaterial color={accent} transparent opacity={0.55} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
        <mesh rotation={[Math.PI / 2 - 0.55, 0.3, -frame * 0.016]}>
          <torusGeometry args={[1.05, 0.01, 8, 72]} />
          <meshBasicMaterial color={accent2} transparent opacity={0.42} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
        <PulseRing position={[0, 0, 0]} radius={0.95} t={(frame % 56) / 56} color={accentHot} />
        <Beam from={[0, 0.5, 0]} to={[0, 2.8, 0]} rTop={0.05} rBottom={0.04} color={accent} opacity={0.16} segments={16} />
      </group>

      {/* 环绕工具节点 */}
      {tools.map((tool) => {
        const glow = tool.active ? 0.85 + 0.15 * Math.sin(frame * 0.16 + tool.phase) : 0.14;
        return (
          <group key={tool.i} position={tool.pos} rotation={[0, -tool.pos[0] * 0.1, 0]}>
            <mesh geometry={TOOL_BOX} castShadow receiveShadow>
              <meshPhysicalMaterial
                color="#101A2B"
                metalness={0.92}
                roughness={0.3}
                roughnessMap={pbr.brushedR}
                normalMap={pbr.brushedN}
                normalScale={new THREE.Vector2(0.25, 0.25)}
                clearcoat={0.4}
                envMapIntensity={1.7}
                emissive={tool.color}
                emissiveIntensity={glow * 0.28}
              />
            </mesh>
            <mesh position={[0, 0.18, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[0.26, 0.26]} />
              <meshBasicMaterial color={tool.color} transparent opacity={0.25 + glow * 0.6} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
            <mesh rotation={[Math.PI / 2, 0, frame * 0.02 + tool.i]}>
              <torusGeometry args={[0.3, 0.012, 6, 36]} />
              <meshBasicMaterial color={tool.color} transparent opacity={0.2 + glow * 0.5} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
            {tool.active ? (
              <>
                <Stream frame={frame} from={core} to={tool.pos} count={12} color={accentHot} speed={0.024} spread={0.08} size={0.034} arc={0.3} opacity={0.85} />
                <Stream frame={frame} from={tool.pos} to={core} count={8} color={tool.color} speed={0.02} spread={0.08} size={0.03} arc={-0.18} opacity={0.6} />
              </>
            ) : null}
          </group>
        );
      })}

      {/* 正在执行的任务小块 */}
      {Array.from({ length: 10 }, (_, i) => {
        const a = frame * 0.02 * (i % 2 === 0 ? 1 : -1) + i * 0.63;
        const rad = 1.15;
        const y = 0.84 + Math.sin(frame * 0.05 + i * 1.4) * 0.42;
        return (
          <mesh key={i} geometry={CHIP_GEOM} position={[Math.cos(a) * rad, y, Math.sin(a) * rad]} rotation={[frame * 0.05 + i, frame * 0.04, i]}>
            <meshStandardMaterial color={colors[i % 3]} emissive={colors[i % 3]} emissiveIntensity={0.9} metalness={0.6} roughness={0.3} />
          </mesh>
        );
      })}

      <Dust frame={frame} radius={3.0} yTop={3.6} yBottom={-0.2} color={accentHot} size={0.018} opacity={0.42} />
      <CinemaEnv intensity={0.52} />
    </ThreeStage>
  );
};

/* ------------------------------------------------------------------ */
/* 12 · Vibe Coding：提示词流入，全息代码逐行生成                        */
/* ------------------------------------------------------------------ */

const CODE_ROWS = Array.from({ length: 19 }, (_, i) => {
  const indent = Math.floor(rand(i * 3.1 + 0.4) * 4);
  const segs: { x: number; len: number; c: number }[] = [];
  let x = -0.98 + indent * 0.17;
  const n = 1 + Math.floor(rand(i * 5.3 + 1.2) * 3);
  for (let s = 0; s < n; s += 1) {
    const raw = 0.28 + rand(i * 7.1 + s * 3.3 + 2.2) * 0.62;
    const len = raw * 0.6;
    if (x + len > 0.92) break;
    segs.push({ x, len, c: s === 0 ? 0 : (i + s) % 2 === 0 ? 1 : 2 });
    x += len + 0.13;
  }
  return { y: 1.22 - i * 0.145, segs };
});

const SCREEN_FRAME_GEOM = new RoundedBoxGeometry(2.5, 3.2, 0.07, 3, 0.06);
const FLOAT_SHAPES = [
  new THREE.OctahedronGeometry(0.16, 0),
  new THREE.TorusGeometry(0.14, 0.045, 8, 20),
  new THREE.BoxGeometry(0.2, 0.2, 0.2),
  new THREE.TetrahedronGeometry(0.18, 0),
];

export const VibeCodeScene: React.FC<SceneProps> = ({ frame, dur, accent, accentHot, accent2, shot }) => {
  const p = progress(frame, 0, dur);
  const cam = shotCam(shot, p, { r: 7.6, h: 2.3, look: [0, 1.05, 0], fov: 43 });
  const pbr = usePbr();
  const reveal = progress(frame, 10, dur * 0.8) * CODE_ROWS.length;
  const activeRow = Math.min(CODE_ROWS.length - 1, Math.floor(reveal));
  const colors = [accentHot, accent, accent2];
  const screenPulse = 0.5 + 0.5 * Math.sin(frame * 0.09);

  return (
    <ThreeStage {...SIZE} dpr={1.5} bg={BG} fog={[10, 30]} env={0.3} shadows filmic exposure={1.08} cam={cam}>
      <StudioLights keyIntensity={1.75} rimColor={accent} rimIntensity={24} fillColor={accent2} />
      <StageFloor y={-0.62} size={28} color="#05070F" />

      {/* 全息代码屏 */}
      <group position={[0, 1.12, 0]} rotation={[-0.05, 0.24 + Math.sin(p * 1.1) * 0.12, 0]}>
        <mesh geometry={SCREEN_FRAME_GEOM} castShadow>
          <meshPhysicalMaterial
            color="#0C1424"
            metalness={0.94}
            roughness={0.28}
            roughnessMap={pbr.aluR}
            clearcoat={0.5}
            envMapIntensity={1.7}
            emissive={accent}
            emissiveIntensity={0.05 + screenPulse * 0.05}
          />
        </mesh>
        <mesh position={[0, 0, 0.04]}>
          <planeGeometry args={[2.34, 3.04]} />
          <meshPhysicalMaterial
            color="#050A16"
            metalness={0.2}
            roughness={0.12}
            clearcoat={1}
            envMapIntensity={0.9}
            transparent
            opacity={0.92}
          />
        </mesh>
        {/* 屏幕扫描线与网格 */}
        {Array.from({ length: 10 }, (_, i) => (
          <mesh key={i} position={[0, -1.45 + i * 0.32, 0.045]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[2.3, 0.008]} />
            <meshBasicMaterial color={accent} transparent opacity={0.07} depthWrite={false} />
          </mesh>
        ))}

        {/* 代码行：逐行点亮 */}
        {CODE_ROWS.map((row, ri) => {
          const lit = ri <= activeRow;
          const isActive = ri === activeRow;
          return (
            <group key={ri} position={[0, row.y, 0.062]}>
              {row.segs.map((seg, si) => (
                <mesh key={si} position={[seg.x + seg.len / 2, 0, 0]}>
                  <planeGeometry args={[seg.len, 0.05]} />
                  <meshBasicMaterial
                    color={colors[seg.c]}
                    transparent
                    opacity={lit ? (isActive ? 0.95 : 0.62) : 0.1}
                    blending={THREE.AdditiveBlending}
                    depthWrite={false}
                  />
                </mesh>
              ))}
              {isActive ? (
                <mesh position={[0.98, 0, 0.01]}>
                  <planeGeometry args={[0.09, 0.09]} />
                  <meshBasicMaterial color="#FFFFFF" transparent opacity={0.6 + 0.4 * Math.sin(frame * 0.5)} blending={THREE.AdditiveBlending} depthWrite={false} />
                </mesh>
              ) : null}
            </group>
          );
        })}
        {/* 屏边框灯 */}
        <mesh position={[0, 1.57, 0.05]}>
          <planeGeometry args={[2.36, 0.02]} />
          <meshBasicMaterial color={accentHot} transparent opacity={0.65} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
        <mesh position={[0, -1.57, 0.05]}>
          <planeGeometry args={[2.36, 0.02]} />
          <meshBasicMaterial color={accent} transparent opacity={0.5} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
      </group>

      {/* 提示词光束注入屏幕 */}
      <Beam from={[-1.62, 2.12, 0.72]} to={[-0.72, 1.75, 0.2]} rTop={0.04} rBottom={0.34} color={accentHot} opacity={0.18} segments={20} />
      <Stream frame={frame} from={[-1.62, 2.12, 0.72]} to={[-0.72, 1.75, 0.2]} count={26} color={accentHot} speed={0.036} spread={0.09} size={0.04} arc={0.14} opacity={0.9} />
      <GlowOrb position={[-1.62, 2.12, 0.72]} radius={0.11} color={accentHot} hot={accentHot} pulse={0.5 + 0.5 * Math.sin(frame * 0.18)} />

      {/* 漂浮语法形状 */}
      {Array.from({ length: 9 }, (_, i) => {
        const a = frame * 0.006 * (i % 2 === 0 ? 1 : -1) + i * 0.72;
        const rad = 1.95;
        const y = 0.5 + ((i * 0.37) % 1.9);
        const shape = FLOAT_SHAPES[i % FLOAT_SHAPES.length];
        return (
          <mesh key={i} geometry={shape} position={[Math.cos(a) * rad, y, Math.sin(a) * rad]} rotation={[frame * 0.03 + i, frame * 0.04, i]}>
            <meshBasicMaterial
              color={colors[i % 3]}
              wireframe={i % 2 === 0}
              transparent
              opacity={0.28 + 0.2 * Math.sin(frame * 0.08 + i)}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
        );
      })}

      <Dust frame={frame} radius={3.1} yTop={3.8} yBottom={-0.4} color={accentHot} size={0.018} opacity={0.45} />
      <CinemaEnv intensity={0.5} />
    </ThreeStage>
  );
};

/* ------------------------------------------------------------------ */
/* 13 · Robot：人形机器人、关节扫描与抓取                                */
/* ------------------------------------------------------------------ */

const ROBOT_HAND_CUBE = new RoundedBoxGeometry(0.2, 0.2, 0.2, 2, 0.04);
const ROBOT_FOOT = new RoundedBoxGeometry(0.24, 0.1, 0.36, 2, 0.04);
const ROBOT_PELVIS = new RoundedBoxGeometry(0.52, 0.2, 0.28, 2, 0.07);
const ROBOT_TORSO = new RoundedBoxGeometry(0.72, 0.72, 0.4, 3, 0.13);
const ROBOT_HEAD = new RoundedBoxGeometry(0.36, 0.3, 0.34, 3, 0.1);

export const RobotScene: React.FC<SceneProps> = ({ frame, dur, v, accent, accentHot, accent2, shot }) => {
  const p = progress(frame, 0, dur);
  const cam = shotCam(shot, p, { r: 6.6, h: 1.95, look: [0, 1.3, 0], fov: 42 });
  const pbr = usePbr();
  const bob = Math.sin(frame * 0.05) * 0.025;
  const grab = v === 2;
  const rightArm: [number, number, number] = grab
    ? [-1.18 + Math.sin(frame * 0.05) * 0.05, 0.12, 0.08]
    : [Math.sin(frame * 0.035) * 0.22, 0, 0.06];
  const leftArm: [number, number, number] = [Math.sin(frame * 0.035 + 1.3) * 0.24, 0, -0.07];
  const headYaw = Math.sin(frame * 0.028) * 0.32;
  const scanY = 0.1 + ((frame * 0.02) % 1) * 2.35;
  const corePulse = 0.5 + 0.5 * Math.sin(frame * 0.12);
  const shell = (
    <meshPhysicalMaterial
      color="#E6EAF2"
      metalness={0.28}
      roughness={0.26}
      roughnessMap={pbr.aluR}
      normalMap={pbr.aluN}
      normalScale={new THREE.Vector2(0.08, 0.08)}
      clearcoat={0.85}
      clearcoatRoughness={0.14}
      envMapIntensity={1.5}
    />
  );
  const darkMetal = (
    <meshPhysicalMaterial color="#111A28" metalness={0.95} roughness={0.28} clearcoat={0.4} envMapIntensity={1.7} />
  );

  const arm = (side: number, rot: [number, number, number]) => (
    <group position={[side * 0.46, 1.98, 0]} rotation={rot}>
      <mesh castShadow>
        <sphereGeometry args={[0.115, 22, 16]} />
        {darkMetal}
      </mesh>
      <mesh position={[0, -0.25, 0]} castShadow>
        <cylinderGeometry args={[0.078, 0.072, 0.5, 20]} />
        {shell}
      </mesh>
      <mesh position={[0, -0.5, 0]} castShadow>
        <sphereGeometry args={[0.09, 20, 14]} />
        {darkMetal}
      </mesh>
      <mesh position={[0, -0.73, 0]} castShadow>
        <cylinderGeometry args={[0.068, 0.062, 0.46, 20]} />
        {shell}
      </mesh>
      <mesh position={[0, -0.5, 0.02]}>
        <torusGeometry args={[0.105, 0.012, 6, 24]} />
        <meshBasicMaterial color={accent} transparent opacity={0.6} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      <mesh position={[0, -0.98, 0]} castShadow>
        <boxGeometry args={[0.13, 0.16, 0.11]} />
        {darkMetal}
      </mesh>
    </group>
  );

  return (
    <ThreeStage {...SIZE} dpr={1.5} bg={BG} fog={[10, 30]} env={0.3} shadows filmic exposure={1.07} cam={cam}>
      <StudioLights keyIntensity={1.95} rimColor={accent} rimIntensity={26} fillColor={accent2} />
      <StageFloor y={0} size={28} color="#05070F" />

      {/* 圆形站台 */}
      <group position={[0, 0.02, 0]}>
        <mesh position={[0, -0.04, 0]} receiveShadow castShadow>
          <cylinderGeometry args={[1.02, 1.08, 0.09, 64]} />
          <meshPhysicalMaterial color="#0C1422" metalness={0.92} roughness={0.34} clearcoat={0.4} envMapIntensity={1.6} />
        </mesh>
        <mesh position={[0, 0.012, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.98, 0.02, 8, 96]} />
          <meshBasicMaterial color={accent} transparent opacity={0.6} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
        <mesh position={[0, 0.014, 0]} rotation={[Math.PI / 2, 0, frame * 0.004]}>
          <torusGeometry args={[1.3, 0.012, 8, 96]} />
          <meshBasicMaterial color={accentHot} transparent opacity={0.28} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
        <PulseRing position={[0, 0.02, 0]} radius={1.05} t={(frame % 60) / 60} color={accentHot} />
      </group>

      {/* 人形机器人主体 */}
      <group position={[0, bob, 0]}>
        {/* 腿 */}
        {[-1, 1].map((side) => (
          <group key={side}>
            <mesh position={[side * 0.22, 0.06, 0]} geometry={ROBOT_FOOT} castShadow>
              {darkMetal}
            </mesh>
            <mesh position={[side * 0.22, 0.36, 0]} castShadow>
              <cylinderGeometry args={[0.085, 0.075, 0.5, 20]} />
              {shell}
            </mesh>
            <mesh position={[side * 0.22, 0.64, 0]} castShadow>
              <sphereGeometry args={[0.105, 20, 14]} />
              {darkMetal}
            </mesh>
            <mesh position={[side * 0.22, 0.9, 0]} castShadow>
              <cylinderGeometry args={[0.105, 0.09, 0.5, 20]} />
              {shell}
            </mesh>
            <mesh position={[side * 0.22, 0.64, 0.09]}>
              <torusGeometry args={[0.115, 0.012, 6, 24]} />
              <meshBasicMaterial color={side < 0 ? accent : accent2} transparent opacity={0.55} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
          </group>
        ))}
        <mesh position={[0, 1.22, 0]} geometry={ROBOT_PELVIS} castShadow>
          {darkMetal}
        </mesh>

        {/* 躯干 */}
        <mesh position={[0, 1.72, 0]} geometry={ROBOT_TORSO} castShadow>
          {shell}
        </mesh>
        <mesh position={[0, 1.78, 0.205]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.34, 0.42]} />
          <meshBasicMaterial color={accent} transparent opacity={0.16 + corePulse * 0.2} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
        <GlowOrb position={[0, 1.78, 0.23]} radius={0.075} color={accent} hot={accentHot} pulse={corePulse} />
        <mesh position={[0, 1.72, -0.205]}>
          <boxGeometry args={[0.44, 0.5, 0.06]} />
          {darkMetal}
        </mesh>

        {/* 手臂 */}
        {arm(-1, leftArm)}
        {arm(1, rightArm)}

        {/* 颈部与头部 */}
        <mesh position={[0, 2.13, 0]} castShadow>
          <cylinderGeometry args={[0.07, 0.08, 0.12, 16]} />
          {darkMetal}
        </mesh>
        <group position={[0, 2.36, 0]} rotation={[0, headYaw, 0]}>
          <mesh geometry={ROBOT_HEAD} castShadow>
            {shell}
          </mesh>
          <mesh position={[0, 0.02, 0.172]}>
            <boxGeometry args={[0.32, 0.13, 0.022]} />
            <meshStandardMaterial color="#050A14" metalness={0.7} roughness={0.2} envMapIntensity={1.6} />
          </mesh>
          <mesh position={[0, 0.02, 0.182]}>
            <boxGeometry args={[0.28, 0.075, 0.018]} />
            <meshBasicMaterial color={accentHot} transparent opacity={0.95} />
          </mesh>
          <mesh position={[0, 0.02, 0.17]}>
            <boxGeometry args={[0.34, 0.14, 0.02]} />
            <meshBasicMaterial color={accent} transparent opacity={0.28} blending={THREE.AdditiveBlending} depthWrite={false} />
          </mesh>
          <mesh position={[0, 0.02, 0.168]} rotation={[0, 0, 0]}>
            <torusGeometry args={[0.19, 0.01, 6, 24]} />
            <meshBasicMaterial color={accent} transparent opacity={0.4} blending={THREE.AdditiveBlending} depthWrite={false} />
          </mesh>
        </group>

        {/* 抓取目标 */}
        {grab ? (
          <group position={[0.5, 1.5, 0.98]}>
            <mesh geometry={ROBOT_HAND_CUBE} rotation={[frame * 0.03, frame * 0.04, 0.4]} castShadow>
              <meshStandardMaterial color={accentHot} emissive={accent} emissiveIntensity={1.2} metalness={0.45} roughness={0.24} />
            </mesh>
            <mesh rotation={[Math.PI / 2, 0, frame * 0.02]}>
              <torusGeometry args={[0.24, 0.01, 6, 36]} />
              <meshBasicMaterial color={accentHot} transparent opacity={0.6} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
          </group>
        ) : null}
      </group>

      {/* 身体扫描环 */}
      {v === 1 || v === 4 ? (
        <group position={[0, scanY, 0]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.78, 0.016, 8, 72]} />
            <meshBasicMaterial color={accentHot} transparent opacity={0.8} blending={THREE.AdditiveBlending} depthWrite={false} />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.76, 48]} />
            <meshBasicMaterial color={accent} transparent opacity={0.06} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} depthWrite={false} />
          </mesh>
        </group>
      ) : null}

      {/* 传感器波与全息轨道 */}
      {v >= 3 ? (
        <>
          <PulseRing position={[0, 1.72, 0.3]} rotation={[0, 0, 0]} radius={0.85} t={(frame % 46) / 46} color={accentHot} />
        </>
      ) : null}
      <Dust frame={frame} radius={2.9} yTop={3.6} yBottom={0.1} color={accentHot} size={0.018} opacity={0.42} />
      <CinemaEnv intensity={0.52} />
    </ThreeStage>
  );
};

/* ------------------------------------------------------------------ */
/* 14 · AI Glasses：钛金属镜框、发光镜片与浮动信息卡                      */
/* ------------------------------------------------------------------ */

const LENS_GEOM = new RoundedBoxGeometry(0.86, 0.6, 0.045, 4, 0.16);
const FRAME_TOP = new RoundedBoxGeometry(1.98, 0.055, 0.075, 2, 0.022);
const TEMPLE_GEOM = new RoundedBoxGeometry(0.055, 0.07, 1.05, 2, 0.02);
const CARD_GEOM = new RoundedBoxGeometry(0.54, 0.34, 0.025, 2, 0.05);

export const GlassesScene: React.FC<SceneProps> = ({ frame, dur, v, accent, accentHot, accent2, shot }) => {
  const p = progress(frame, 0, dur);
  const cam = shotCam(shot, p, { r: 7.0, h: 2.05, look: [0, 1.02, 0], fov: 42 });
  const pbr = usePbr();
  const hud = 0.5 + 0.5 * Math.sin(frame * 0.1);
  const colors = [accent, accent2, accentHot];
  const tiltY = -0.32 + Math.sin(p * 1.3) * 0.16;

  return (
    <ThreeStage {...SIZE} dpr={1.5} bg={BG} fog={[9, 28]} env={0.3} shadows filmic exposure={1.06} cam={cam}>
      <StudioLights keyIntensity={1.85} rimColor={accent} rimIntensity={26} fillColor={accent2} />
      <StageFloor y={-0.42} size={26} color="#05070F" />

      <group position={[0, 1.02 + Math.sin(frame * 0.035) * 0.04, 0]} rotation={[0.05, tiltY, 0.02]}>
        {/* 镜框 */}
        <mesh geometry={FRAME_TOP} position={[0, 0.325, 0]} castShadow>
          <meshPhysicalMaterial
            color="#C6D0E2"
            metalness={0.98}
            roughness={0.2}
            roughnessMap={pbr.brushedR}
            normalMap={pbr.brushedN}
            normalScale={new THREE.Vector2(0.18, 0.18)}
            clearcoat={0.45}
            envMapIntensity={1.95}
          />
        </mesh>
        <mesh position={[0, 0.07, 0]} castShadow>
          <boxGeometry args={[0.2, 0.05, 0.075]} />
          <meshStandardMaterial color="#B4BFD2" metalness={0.98} roughness={0.2} envMapIntensity={1.8} />
        </mesh>
        {[-1, 1].map((side) => (
          <group key={side}>
            {/* 镜片 */}
            <mesh geometry={LENS_GEOM} position={[side * 0.48, -0.02, 0]}>
              <meshPhysicalMaterial
                color={side > 0 && v % 2 === 0 ? accentHot : "#CFE4FF"}
                transmission={0.86}
                thickness={0.12}
                ior={1.5}
                roughness={0.02}
                metalness={0}
                clearcoat={1}
                clearcoatRoughness={0.02}
                iridescence={0.55}
                iridescenceIOR={1.36}
                dispersion={0.8}
                envMapIntensity={1.35}
                transparent
                opacity={0.9}
                emissive={side > 0 ? accent : accent2}
                emissiveIntensity={0.04 + hud * 0.1}
              />
            </mesh>
            {/* 铰链 */}
            <mesh position={[side * 0.96, 0.26, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
              <cylinderGeometry args={[0.045, 0.045, 0.07, 20]} />
              <meshStandardMaterial color="#D6B26A" metalness={0.98} roughness={0.2} envMapIntensity={1.9} />
            </mesh>
            {/* 镜腿 */}
            <mesh geometry={TEMPLE_GEOM} position={[side * 1.0, 0.26, -0.5]} rotation={[0, -side * 0.06, 0]} castShadow>
              <meshPhysicalMaterial color="#AEB8CC" metalness={0.98} roughness={0.22} clearcoat={0.4} envMapIntensity={1.85} />
            </mesh>
            <mesh position={[side * 0.48, -0.02, 0.035]} rotation={[0, 0, frame * 0.012 * side]}>
              <torusGeometry args={[0.17, 0.011, 8, 48]} />
              <meshBasicMaterial color={side > 0 ? accentHot : accent} transparent opacity={0.35 + hud * 0.45} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
            <mesh position={[side * 0.48, -0.16, 0.04]}>
              <boxGeometry args={[0.3, 0.02, 0.008]} />
              <meshBasicMaterial color={accent} transparent opacity={0.45 + hud * 0.3} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
            <mesh position={[side * 0.48, -0.22, 0.04]}>
              <boxGeometry args={[0.18, 0.02, 0.008]} />
              <meshBasicMaterial color={accent2} transparent opacity={0.35 + (1 - hud) * 0.3} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
          </group>
        ))}
        {/* 眉心传感器点 */}
        <GlowOrb position={[0, 0.14, 0.07]} radius={0.035} color={accentHot} hot={accentHot} pulse={hud} />
        {/* 右镜腿投出的光锥 */}
        <Beam from={[1.0, 0.24, -0.2]} to={[1.6, 1.5, 1.2]} rTop={0.03} rBottom={0.42} color={accent} opacity={0.13} segments={18} />
      </group>

      {/* 浮动信息卡片 */}
      {Array.from({ length: 6 }, (_, i) => {
        const a = frame * 0.007 + (i / 6) * Math.PI * 2;
        const rad = 1.86;
        const y = 1.05 + Math.sin(a * 1.4 + i) * 0.55;
        const pos: [number, number, number] = [Math.cos(a) * rad, y, Math.sin(a) * rad];
        const col = colors[i % 3];
        const op = 0.16 + 0.12 * Math.sin(frame * 0.07 + i * 1.2);
        return (
          <group key={i} position={pos} rotation={[0, -a + Math.PI / 2, 0]}>
            <mesh geometry={CARD_GEOM}>
              <meshPhysicalMaterial color="#0B1322" metalness={0.6} roughness={0.2} clearcoat={1} envMapIntensity={1.2} transparent opacity={0.55} />
            </mesh>
            <mesh position={[0, 0, 0.016]}>
              <planeGeometry args={[0.42, 0.22]} />
              <meshBasicMaterial color={col} transparent opacity={Math.max(0.04, op)} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
          </group>
        );
      })}

      <PulseRing position={[0, -0.3, 0]} radius={1.2} t={(frame % 64) / 64} color={accentHot} />
      <Dust frame={frame} radius={3.0} yTop={3.6} yBottom={-0.2} color={accentHot} size={0.018} opacity={0.42} />
      <CinemaEnv intensity={0.54} />
    </ThreeStage>
  );
};

/* ------------------------------------------------------------------ */
/* 15 · On-device：手机屏幕内的本地神经网络与离线边界                    */
/* ------------------------------------------------------------------ */

const PHONE_BODY = new RoundedBoxGeometry(1.26, 2.56, 0.11, 4, 0.14);
const DOT_COLS = 10;
const DOT_ROWS = 18;

const ScreenDots: React.FC<{ frame: number; accent: string; accentHot: string; accent2: string; mode: number }> = ({
  frame,
  accent,
  accentHot,
  accent2,
  mode,
}) => {
  const count = DOT_COLS * DOT_ROWS;
  const mesh = useMemo(() => {
    const m = new THREE.InstancedMesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshBasicMaterial({ toneMapped: false }),
      count,
    );
    m.frustumCulled = false;
    return m;
  }, [count]);
  const cA = useMemo(() => new THREE.Color(accent), [accent]);
  const cB = useMemo(() => new THREE.Color(accentHot), [accentHot]);
  const cC = useMemo(() => new THREE.Color(accent2), [accent2]);
  const tmpObj = useMemo(() => new THREE.Object3D(), []);
  const tmpCol = useMemo(() => new THREE.Color(), []);

  useLayoutEffect(() => {
    const t = frame * 0.16;
    for (let r = 0; r < DOT_ROWS; r += 1) {
      for (let c = 0; c < DOT_COLS; c += 1) {
        const i = r * DOT_COLS + c;
        const x = (c - (DOT_COLS - 1) / 2) * 0.105;
        const y = ((DOT_ROWS - 1) / 2 - r) * 0.115;
        let k = 0;
        if (mode % 3 === 0) {
          k = Math.pow(0.5 + 0.5 * Math.sin(c * 0.7 + r * 0.55 - t), 3);
        } else if (mode % 3 === 1) {
          k = Math.pow(0.5 + 0.5 * Math.sin(Math.hypot(c - 4.5, (r - 8.5) * 0.9) * 0.8 - t * 1.1), 3);
        } else {
          k = Math.pow(0.5 + 0.5 * Math.sin((c + r) * 0.5 - t * 1.2), 3);
        }
        tmpObj.position.set(x, y, 0.062);
        const s = 0.045 + k * 0.035;
        tmpObj.scale.set(s, s, 0.014);
        tmpObj.updateMatrix();
        mesh.setMatrixAt(i, tmpObj.matrix);
        tmpCol.copy(cA).multiplyScalar(0.22 + k * 1.25);
        if (k > 0.45) tmpCol.lerp(cB, (k - 0.45) * 1.5);
        if (mode % 3 === 1 && k > 0.6) tmpCol.lerp(cC, 0.4);
        mesh.setColorAt(i, tmpCol);
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [frame, mesh, cA, cB, cC, mode, tmpObj, tmpCol]);

  return <primitive object={mesh} />;
};

export const OnDeviceScene: React.FC<SceneProps> = ({ frame, dur, v, accent, accentHot, accent2, shot }) => {
  const p = progress(frame, 0, dur);
  const cam = shotCam(shot, p, { r: 7.3, h: 2.2, look: [0, 1.12, 0], fov: 42 });
  const pbr = usePbr();
  const tiltY = -0.34 + Math.sin(p * 1.25) * 0.16;
  const pulse = 0.5 + 0.5 * Math.sin(frame * 0.1);

  return (
    <ThreeStage {...SIZE} dpr={1.5} bg={BG} fog={[10, 30]} env={0.3} shadows filmic exposure={1.08} cam={cam}>
      <StudioLights keyIntensity={1.9} rimColor={accent} rimIntensity={26} fillColor={accent2} />
      <StageFloor y={-0.38} size={28} color="#05070F" />

      <group position={[0, 1.12 + Math.sin(frame * 0.03) * 0.035, 0]} rotation={[0.05, tiltY, 0.02]}>
        <mesh geometry={PHONE_BODY} castShadow receiveShadow>
          <meshPhysicalMaterial
            color="#8B98AD"
            metalness={0.98}
            roughness={0.2}
            roughnessMap={pbr.brushedR}
            normalMap={pbr.brushedN}
            normalScale={new THREE.Vector2(0.16, 0.16)}
            clearcoat={0.45}
            envMapIntensity={1.9}
          />
        </mesh>
        {/* 屏幕玻璃 */}
        <mesh position={[0, 0, 0.06]}>
          <planeGeometry args={[1.14, 2.42]} />
          <meshPhysicalMaterial color="#030710" metalness={0.4} roughness={0.08} clearcoat={1} clearcoatRoughness={0.04} envMapIntensity={1.3} />
        </mesh>
        {/* 屏幕内的本地神经网络 */}
        <ScreenDots frame={frame} accent={accent} accentHot={accentHot} accent2={accent2} mode={v} />
        {/* 屏幕中心本地模型核心 */}
        <group position={[0, 0, 0.13]}>
          <mesh rotation={[frame * 0.02, frame * 0.03, 0]}>
            <octahedronGeometry args={[0.17, 0]} />
            <meshStandardMaterial color={accentHot} emissive={accent} emissiveIntensity={1.6} metalness={0.5} roughness={0.2} />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, frame * 0.02]}>
            <torusGeometry args={[0.34, 0.012, 8, 48]} />
            <meshBasicMaterial color={accentHot} transparent opacity={0.65} blending={THREE.AdditiveBlending} depthWrite={false} />
          </mesh>
          <mesh rotation={[0, Math.PI / 2, frame * 0.016]}>
            <torusGeometry args={[0.44, 0.01, 8, 48]} />
            <meshBasicMaterial color={accent2} transparent opacity={0.42} blending={THREE.AdditiveBlending} depthWrite={false} />
          </mesh>
        </group>
        {/* 机身上下的发光天线缝 */}
        {[-1.16, 1.16].map((y) => (
          <mesh key={y} position={[0.38, y, 0.062]}>
            <boxGeometry args={[0.24, 0.025, 0.012]} />
            <meshBasicMaterial color={accent} transparent opacity={0.55} />
          </mesh>
        ))}
      </group>

      {/* 离线边界环 */}
      <group position={[0, 1.12, 0]} rotation={[0.05, tiltY, 0]}>
        <mesh rotation={[0, 0, 0]}>
          <torusGeometry args={[1.58, 0.016, 8, 96]} />
          <meshBasicMaterial color={accent} transparent opacity={0.28 + pulse * 0.22} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
        <mesh rotation={[0.5, frame * 0.01, 0.4]}>
          <torusGeometry args={[1.78, 0.01, 8, 96]} />
          <meshBasicMaterial color={accent2} transparent opacity={0.22} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
        {/* 外部请求被挡在边界之外 */}
        <Stream frame={frame} from={[-2.5, 2.2, 0.4]} to={[-1.45, 1.5, 0.1]} count={16} color={accent2} speed={0.018} spread={0.1} size={0.032} arc={0.1} opacity={0.42} />
        <Stream frame={frame} from={[2.5, 2.0, 0.3]} to={[1.45, 1.45, 0.1]} count={16} color={accent2} speed={0.016} spread={0.1} size={0.032} arc={0.1} opacity={0.38} />
        {/* 本地数据在设备内循环 */}
        <Stream frame={frame} from={[-0.5, 0.9, 0.2]} to={[0, 0, 0.2]} count={14} color={accentHot} speed={0.03} spread={0.06} size={0.03} arc={0.2} opacity={0.7} />
        <Stream frame={frame} from={[0.5, -0.9, 0.2]} to={[0, 0, 0.2]} count={14} color={accent} speed={0.028} spread={0.06} size={0.03} arc={0.2} opacity={0.7} />
      </group>

      <PulseRing position={[0, -0.32, 0]} radius={1.25} t={(frame % 60) / 60} color={accentHot} />
      <Dust frame={frame} radius={3.0} yTop={3.6} yBottom={-0.2} color={accentHot} size={0.018} opacity={0.42} />
      <CinemaEnv intensity={0.54} />
    </ThreeStage>
  );
};
