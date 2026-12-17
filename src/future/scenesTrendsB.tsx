import React, { useMemo } from "react";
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
/* 16 · MoE：路由核心与 8 个专家模块，Top-K 稀疏激活                     */
/* ------------------------------------------------------------------ */

const EXPERT_GEOM = new RoundedBoxGeometry(0.66, 0.44, 0.52, 3, 0.08);
const TOKEN_GEOM = new RoundedBoxGeometry(0.13, 0.13, 0.13, 2, 0.035);

export const MoeScene: React.FC<SceneProps> = ({ frame, dur, v, accent, accentHot, accent2, shot }) => {
  const p = progress(frame, 0, dur);
  const cam = shotCam(shot, p, { r: 8.0, h: 2.25, look: [0, 1.15, 0], fov: 42 });
  const pbr = usePbr();
  const pulse = 0.5 + 0.5 * Math.sin(frame * 0.11);
  const colors = [accent, accent2, accentHot];
  const router: [number, number, number] = [0, 1.16, 0];

  // 每一步路由到两个专家（Top-2），随帧变化
  const top1 = Math.floor((Math.sin(frame * 0.045) * 0.5 + 0.5) * 8) % 8;
  const top2 = (top1 + 3 + (v % 3)) % 8;
  const speed = v === 2 ? 0.028 : 0.021;

  const experts = Array.from({ length: 8 }, (_, i) => {
    const side = i % 2 === 0 ? -1 : 1;
    const row = Math.floor(i / 2);
    const x = side * 1.42;
    const y = 0.38 + row * 0.52;
    const active = i === top1 || i === top2;
    return { i, side, pos: [x, y, 0] as [number, number, number], active, color: colors[i % 3], row };
  });

  return (
    <ThreeStage {...SIZE} dpr={1.5} bg={BG} fog={[10, 30]} env={0.3} shadows filmic exposure={1.07} cam={cam}>
      <StudioLights keyIntensity={1.85} rimColor={accent} rimIntensity={26} fillColor={accent2} />
      <StageFloor y={-0.3} size={28} color="#05070F" />

      {/* 路由核心 */}
      <group position={router}>
        <mesh castShadow>
          <sphereGeometry args={[0.48, 40, 28]} />
          <meshPhysicalMaterial
            color="#D5DAFF"
            transmission={0.84}
            thickness={0.4}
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
        <GlowOrb position={[0, 0, 0]} radius={0.17} color={accent} hot={accentHot} pulse={pulse} />
        <mesh rotation={[Math.PI / 2 + 0.4, frame * 0.022, 0.3]}>
          <torusGeometry args={[0.78, 0.012, 8, 72]} />
          <meshBasicMaterial color={accent} transparent opacity={0.55} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
        <mesh rotation={[Math.PI / 2 - 0.5, 0.4, -frame * 0.018]}>
          <torusGeometry args={[0.94, 0.01, 8, 72]} />
          <meshBasicMaterial color={accent2} transparent opacity={0.42} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
        <PulseRing position={[0, 0, 0]} radius={0.9} t={(frame % 52) / 52} color={accentHot} />
      </group>

      {/* 输入 token 自上方流入路由器 */}
      <Stream frame={frame} from={[0, 3.3, 0]} to={router} count={26} color={accent} speed={speed} spread={0.28} size={0.04} arc={0.15} opacity={0.9} />
      {[0, 1, 2, 3].map((i) => {
        const t = (frame * speed * 1.4 + i / 4) % 1;
        const y = 3.1 - t * 1.5;
        return (
          <mesh key={i} geometry={TOKEN_GEOM} position={[Math.sin(t * 6 + i * 1.7) * 0.3, y, Math.cos(t * 5 + i) * 0.2]} rotation={[frame * 0.04 + i, frame * 0.05, i]}>
            <meshStandardMaterial color={accentHot} emissive={accent} emissiveIntensity={1.1} metalness={0.5} roughness={0.25} />
          </mesh>
        );
      })}

      {/* 专家模块：两列排列，仅 Top-2 点亮 */}
      {experts.map((ex) => {
        const glow = ex.active ? 0.9 + 0.1 * Math.sin(frame * 0.2 + ex.row) : 0.1 + 0.06 * Math.sin(frame * 0.07 + ex.i);
        return (
          <group key={ex.i} position={ex.pos}>
            <mesh geometry={EXPERT_GEOM} castShadow receiveShadow>
              <meshPhysicalMaterial
                color="#0E1728"
                metalness={0.94}
                roughness={0.3}
                roughnessMap={pbr.brushedR}
                normalMap={pbr.brushedN}
                normalScale={new THREE.Vector2(0.25, 0.25)}
                clearcoat={0.45}
                envMapIntensity={1.75}
                emissive={ex.color}
                emissiveIntensity={glow * 0.32}
              />
            </mesh>
            <mesh position={[-ex.side * 0.335, 0, 0]} rotation={[0, -ex.side * (Math.PI / 2), 0]}>
              <planeGeometry args={[0.38, 0.26]} />
              <meshBasicMaterial color={ex.color} transparent opacity={0.12 + glow * 0.62} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
            <mesh position={[0, 0.235, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[0.5, 0.36]} />
              <meshBasicMaterial color={ex.color} transparent opacity={0.05 + glow * 0.2} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
            {ex.active ? (
              <>
                <Stream frame={frame} from={router} to={ex.pos} count={14} color={accentHot} speed={speed * 1.25} spread={0.07} size={0.034} arc={0.24} opacity={0.9} />
                <Stream frame={frame} from={ex.pos} to={[ex.side * 0.85, -0.05, 0.1]} count={12} color={ex.color} speed={speed * 1.1} spread={0.08} size={0.032} arc={0.16} opacity={0.75} />
              </>
            ) : null}
          </group>
        );
      })}

      {/* 路由器周边的专家选择环 */}
      <mesh position={router} rotation={[Math.PI / 2, 0, frame * 0.005]}>
        <torusGeometry args={[1.12, 0.012, 6, 72]} />
        <meshBasicMaterial color={accentHot} transparent opacity={0.25} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      <Dust frame={frame} radius={3.1} yTop={3.7} yBottom={-0.1} color={accentHot} size={0.018} opacity={0.42} />
      <CinemaEnv intensity={0.52} />
    </ThreeStage>
  );
};

/* ------------------------------------------------------------------ */
/* 17 · AI Video：提示词光束注入银幕，胶片逐帧生成                        */
/* ------------------------------------------------------------------ */

const SCREEN_GEOM = new RoundedBoxGeometry(2.5, 1.42, 0.08, 3, 0.08);
const MINI_FRAME_GEOM = new RoundedBoxGeometry(0.54, 0.34, 0.045, 2, 0.045);
const FRAME_COUNT = 7;

export const VideoGenScene: React.FC<SceneProps> = ({ frame, dur, v, accent, accentHot, accent2, shot }) => {
  const p = progress(frame, 0, dur);
  const cam = shotCam(shot, p, { r: 7.5, h: 1.95, look: [0, 1.12, 0], fov: 43 });
  const gen = progress(frame, 10, dur * 0.82);
  const activeFrame = Math.min(FRAME_COUNT - 1, Math.floor(gen * FRAME_COUNT));
  const colors = [accent, accent2, accentHot];
  const pulse = 0.5 + 0.5 * Math.sin(frame * 0.12);
  const sweep = ((frame * 0.02) % 1) * 2.2 - 1.1;

  return (
    <ThreeStage {...SIZE} dpr={1.5} bg={BG} fog={[10, 30]} env={0.3} shadows filmic exposure={1.08} cam={cam}>
      <StudioLights keyIntensity={1.8} rimColor={accent} rimIntensity={26} fillColor={accent2} />
      <StageFloor y={-0.25} size={28} color="#05070F" />

      {/* 主银幕 */}
      <group position={[0, 1.52, 0]} rotation={[-0.06, 0.18 + Math.sin(p * 1.2) * 0.1, 0]}>
        <mesh geometry={SCREEN_GEOM} castShadow>
          <meshPhysicalMaterial
            color="#0B1322"
            metalness={0.94}
            roughness={0.28}
            clearcoat={0.5}
            envMapIntensity={1.7}
            emissive={accent}
            emissiveIntensity={0.07 + pulse * 0.07}
          />
        </mesh>
        <mesh position={[0, 0, 0.046]}>
          <planeGeometry args={[2.34, 1.26]} />
          <meshPhysicalMaterial color="#040812" metalness={0.35} roughness={0.1} clearcoat={1} envMapIntensity={1.1} />
        </mesh>
        {/* 画面：流动的色带与光扫 */}
        <mesh position={[sweep, 0, 0.052]}>
          <planeGeometry args={[0.24, 1.24]} />
          <meshBasicMaterial color={accentHot} transparent opacity={0.28} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
        {[0, 1, 2].map((i) => (
          <mesh key={i} position={[0, -0.32 + i * 0.32 + Math.sin(frame * 0.05 + i) * 0.08, 0.05]}>
            <planeGeometry args={[1.9 - i * 0.3, 0.16]} />
            <meshBasicMaterial color={colors[i]} transparent opacity={0.12 + 0.1 * Math.sin(frame * 0.09 + i)} blending={THREE.AdditiveBlending} depthWrite={false} />
          </mesh>
        ))}
        {/* 播放按钮 */}
        <group position={[0, 0, 0.14]}>
          <mesh rotation={[0, 0, -Math.PI / 2]} position={[0.04, 0, 0]}>
            <coneGeometry args={[0.2, 0.32, 3]} />
            <meshBasicMaterial color={accentHot} transparent opacity={0.85} />
          </mesh>
          <mesh rotation={[0, 0, frame * 0.012]}>
            <torusGeometry args={[0.38, 0.016, 8, 54]} />
            <meshBasicMaterial color={accentHot} transparent opacity={0.55 + pulse * 0.3} blending={THREE.AdditiveBlending} depthWrite={false} />
          </mesh>
        </group>
        <PulseRing position={[0, 0, 0.06]} rotation={[0, 0, 0]} radius={0.75} t={(frame % 56) / 56} color={accent} />
      </group>

      {/* 胶片画框：沿弧线排列，逐帧生成点亮 */}
      {Array.from({ length: FRAME_COUNT }, (_, i) => {
        const t = ((i - (FRAME_COUNT - 1) / 2) / ((FRAME_COUNT - 1) / 2)) * 0.95;
        const x = Math.sin(t) * 1.42;
        const y = 0.34 + (1 - Math.cos(t)) * 0.52;
        const z = Math.cos(t) * 0.5 - 0.15;
        const lit = i <= activeFrame;
        const isActive = i === activeFrame;
        const col = colors[i % 3];
        return (
          <group key={i} position={[x, y, z]} rotation={[-0.12, -t * 0.55, 0]}>
            <mesh geometry={MINI_FRAME_GEOM} castShadow>
              <meshPhysicalMaterial
                color="#0E1727"
                metalness={0.92}
                roughness={0.3}
                clearcoat={0.4}
                envMapIntensity={1.6}
                emissive={col}
                emissiveIntensity={lit ? (isActive ? 0.32 : 0.16) : 0.03}
              />
            </mesh>
            <mesh position={[0, 0, 0.026]}>
              <planeGeometry args={[0.44, 0.25]} />
              <meshBasicMaterial
                color={col}
                transparent
                opacity={lit ? (isActive ? 0.92 : 0.5) : 0.16}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
              />
            </mesh>
            {isActive ? (
              <mesh position={[0, 0, 0.03]} rotation={[0, 0, 0]}>
                <planeGeometry args={[0.48, 0.29]} />
                <meshBasicMaterial color="#FFFFFF" wireframe transparent opacity={0.35} />
              </mesh>
            ) : null}
          </group>
        );
      })}

      {/* 提示词光流注入 */}
      <Beam from={[-2.4, 2.75, 0.8]} to={[-0.95, 1.9, 0.25]} rTop={0.04} rBottom={0.34} color={accentHot} opacity={0.16} segments={20} />
      <Stream frame={frame} from={[-2.4, 2.75, 0.8]} to={[-0.95, 1.9, 0.25]} count={24} color={accentHot} speed={0.028} spread={0.1} size={0.04} arc={0.12} opacity={0.85} />
      <GlowOrb position={[-2.4, 2.75, 0.8]} radius={0.12} color={accentHot} hot={accentHot} pulse={pulse} />

      {/* 输出光流 */}
      <Stream frame={frame} from={[0, 0.95, 0.2]} to={[0.6, 0.2, 0.2]} count={18} color={accent} speed={0.025} spread={0.16} size={0.034} arc={0.25} opacity={0.65 * (v >= 0 ? 1 : 0.5)} />

      <Dust frame={frame} radius={3.1} yTop={3.7} yBottom={-0.1} color={accentHot} size={0.018} opacity={0.42} />
      <CinemaEnv intensity={0.52} />
    </ThreeStage>
  );
};

/* ------------------------------------------------------------------ */
/* 18 · Deepfake：点云人脸、合成扫描与防伪盾牌                           */
/* ------------------------------------------------------------------ */

const FACE_N = 960;
const FACE_POINTS = (() => {
  const arr = new Float32Array(FACE_N * 3);
  let i = 0;
  let guard = 0;
  while (i < FACE_N && guard < 20000) {
    guard += 1;
    const u = rand(guard * 1.37 + 0.5) * Math.PI * 2;
    const vv = Math.acos(2 * rand(guard * 2.71 + 1.9) - 1);
    const dx = Math.sin(vv) * Math.cos(u);
    const dy = Math.cos(vv);
    const dz = Math.sin(vv) * Math.sin(u);
    if (dz < -0.3) continue;
    const jaw = 0.68 + 0.32 * (dy * 0.5 + 0.5);
    const x = dx * 0.78 * jaw;
    let y = dy * 1.18;
    let z = dz * 0.86;
    if (z > -0.15) {
      const nose = Math.exp(-Math.pow(x / 0.15, 2) - Math.pow((y + 0.02) / 0.3, 2));
      z += 0.32 * nose;
      const eyeL = Math.exp(-Math.pow((x + 0.28) / 0.15, 2) - Math.pow((y - 0.28) / 0.12, 2));
      const eyeR = Math.exp(-Math.pow((x - 0.28) / 0.15, 2) - Math.pow((y - 0.28) / 0.12, 2));
      z -= 0.16 * (eyeL + eyeR);
    }
    y += 0.02;
    arr[i * 3] = x;
    arr[i * 3 + 1] = y + 1.22;
    arr[i * 3 + 2] = z;
    i += 1;
  }
  return arr;
})();

const SHIELD_GEOM = new THREE.OctahedronGeometry(0.25, 0);
const SHIELD_RING = new THREE.TorusGeometry(0.38, 0.014, 8, 48);

export const DeepfakeScene: React.FC<SceneProps> = ({ frame, dur, v, accent, accentHot, accent2, shot }) => {
  const p = progress(frame, 0, dur);
  const cam = shotCam(shot, p, { r: 7.5, h: 2.3, look: [0, 1.2, 0], fov: 42 });
  const scanT = progress(frame, 8, dur * 0.85);
  const scanY = 2.42 - scanT * 2.32;
  const faceYaw = Math.sin(frame * 0.007 + v * 0.4) * 0.42;
  const shieldPulse = 0.5 + 0.5 * Math.sin(frame * 0.13);

  const geometry = useMemo(() => {
    const col = new Float32Array(FACE_N * 3);
    const base = new THREE.Color(accent);
    const flagged = new THREE.Color(accent2);
    const hot = new THREE.Color(accentHot);
    const tmp = new THREE.Color();
    for (let i = 0; i < FACE_N; i += 1) {
      const y = FACE_POINTS[i * 3 + 1];
      const scanned = y < scanY;
      tmp.copy(scanned ? flagged : base);
      const edge = Math.exp(-Math.pow((y - scanY) / 0.09, 2));
      tmp.lerp(hot, edge * 0.9);
      tmp.multiplyScalar(scanned ? 0.75 + edge * 0.6 : 0.55 + edge * 0.7);
      col[i * 3] = tmp.r;
      col[i * 3 + 1] = tmp.g;
      col[i * 3 + 2] = tmp.b;
    }
    const buffer = new THREE.BufferGeometry();
    buffer.setAttribute("position", new THREE.BufferAttribute(FACE_POINTS, 3));
    buffer.setAttribute("color", new THREE.BufferAttribute(col, 3));
    return buffer;
  }, [scanY, accent, accentHot, accent2]);

  return (
    <ThreeStage {...SIZE} dpr={1.5} bg={BG} fog={[10, 30]} env={0.3} shadows filmic exposure={1.07} cam={cam}>
      <StudioLights keyIntensity={1.7} rimColor={accent} rimIntensity={26} fillColor={accent2} />
      <StageFloor y={0} size={28} color="#05070F" />

      <group rotation={[0, faceYaw, 0]}>
        {/* 低模人脸线框底 */}
        <mesh position={[0, 1.22, 0]} scale={[0.88, 1.14, 0.94]}>
          <sphereGeometry args={[1, 22, 16]} />
          <meshBasicMaterial color={accent} wireframe transparent opacity={0.055} />
        </mesh>
        <points geometry={geometry}>
          <pointsMaterial size={0.06} sizeAttenuation vertexColors transparent opacity={0.95} depthWrite={false} blending={THREE.AdditiveBlending} />
        </points>
      </group>

      {/* 合成检测扫描面 */}
      <group position={[0, scanY, 0]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[1.12, 48]} />
          <meshBasicMaterial color={accentHot} transparent opacity={0.07} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[1.12, 0.016, 8, 72]} />
          <meshBasicMaterial color={accentHot} transparent opacity={0.85} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
      </group>

      {/* 防伪标识盾牌 */}
      <group position={[0, 0.1, 1.12]}>
        <mesh geometry={SHIELD_GEOM} rotation={[0, frame * 0.02, 0]} scale={[1, 1.2, 1]}>
          <meshPhysicalMaterial
            color={accentHot}
            metalness={0.85}
            roughness={0.16}
            clearcoat={0.7}
            envMapIntensity={1.9}
            emissive={accent}
            emissiveIntensity={0.6 + shieldPulse * 0.5}
          />
        </mesh>
        <mesh geometry={SHIELD_RING} rotation={[Math.PI / 2, 0, frame * 0.02]}>
          <meshBasicMaterial color={accentHot} transparent opacity={0.6 + shieldPulse * 0.3} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
        <mesh geometry={SHIELD_RING} rotation={[0.4, frame * 0.015, 0.5]}>
          <meshBasicMaterial color={accent} transparent opacity={0.42} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
        <Beam from={[0, 0.3, 0]} to={[0, 0.9, 0.15]} rTop={0.24} rBottom={0.04} color={accent} opacity={0.13} segments={18} />
        <PulseRing position={[0, 0, 0]} rotation={[0, 0, 0]} radius={0.55} t={(frame % 50) / 50} color={accentHot} />
      </group>

      <Dust frame={frame} radius={3.0} yTop={3.6} yBottom={0.1} color={accentHot} size={0.018} opacity={0.4} />
      <CinemaEnv intensity={0.5} />
    </ThreeStage>
  );
};

/* ------------------------------------------------------------------ */
/* 19 · Companion：玻璃心形、心跳、对话光球与情绪声波                     */
/* ------------------------------------------------------------------ */

const HEART_GEOM = (() => {
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.55);
  shape.bezierCurveTo(0.06, -0.32, 0.66, -0.02, 0.66, 0.4);
  shape.bezierCurveTo(0.66, 0.8, 0.22, 0.96, 0, 0.62);
  shape.bezierCurveTo(-0.22, 0.96, -0.66, 0.8, -0.66, 0.4);
  shape.bezierCurveTo(-0.66, -0.02, -0.06, -0.32, 0, -0.55);
  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: 0.32,
    bevelEnabled: true,
    bevelThickness: 0.1,
    bevelSize: 0.09,
    bevelSegments: 5,
    curveSegments: 28,
  });
  geom.center();
  return geom;
})();

export const CompanionScene: React.FC<SceneProps> = ({ frame, dur, v, accent, accentHot, accent2, shot }) => {
  const p = progress(frame, 0, dur);
  const cam = shotCam(shot, p, { r: 7.4, h: 2.2, look: [0, 1.16, 0], fov: 43 });
  const beat = Math.pow(0.5 + 0.5 * Math.sin(frame * (0.16 + (v % 3) * 0.03)), 3);
  const scale = 1.5 * (1 + beat * 0.045);
  const colors = [accent, accent2, accentHot];
  const heart: [number, number, number] = [0, 1.28 + Math.sin(frame * 0.04) * 0.04, 0];

  const orbs = [0, 1].map((i) => {
    const a = frame * 0.018 * (i === 0 ? 1 : -1) + i * Math.PI + 0.4;
    const rad = 1.42;
    return {
      pos: [Math.cos(a) * rad, 1.3 + Math.sin(a * 1.4 + i) * 0.52, Math.sin(a) * rad] as [number, number, number],
      color: i === 0 ? accent : accent2,
    };
  });

  return (
    <ThreeStage {...SIZE} dpr={1.5} bg={BG} fog={[10, 30]} env={0.3} shadows filmic exposure={1.07} cam={cam}>
      <StudioLights keyIntensity={1.7} rimColor={accent} rimIntensity={24} fillColor={accentHot} />
      <StageFloor y={-0.25} size={28} color="#05070F" />

      {/* 玻璃心形 */}
      <group position={heart} rotation={[0, Math.sin(frame * 0.012) * 0.42, 0.04]} scale={scale}>
        <mesh geometry={HEART_GEOM} castShadow>
          <meshPhysicalMaterial
            color="#FFDFF2"
            transmission={0.62}
            thickness={0.7}
            ior={1.45}
            roughness={0.07}
            metalness={0}
            clearcoat={1}
            clearcoatRoughness={0.05}
            iridescence={0.5}
            iridescenceIOR={1.35}
            envMapIntensity={1.5}
            emissive={accent}
            emissiveIntensity={0.16 + beat * 0.14}
            transparent
            opacity={0.92}
          />
        </mesh>
        <mesh geometry={HEART_GEOM} scale={1.02}>
          <meshBasicMaterial color={accentHot} wireframe transparent opacity={0.08} />
        </mesh>
      </group>
      <GlowOrb position={heart} radius={0.19} color={accent} hot={accentHot} pulse={beat} />

      {/* 情绪声波 */}
      {[0, 0.33, 0.66].map((off, i) => (
        <PulseRing key={i} position={heart} rotation={[0, 0, 0]} radius={1.05 + i * 0.28} t={(frame / 64 + off) % 1} color={i === 0 ? accentHot : accent} tube={0.014} />
      ))}

      {/* 对话光球 */}
      {orbs.map((orb, i) => (
        <group key={i} position={orb.pos}>
          <mesh castShadow>
            <sphereGeometry args={[0.15, 26, 18]} />
            <meshPhysicalMaterial
              color={orb.color}
              metalness={0.35}
              roughness={0.16}
              clearcoat={1}
              envMapIntensity={1.6}
              emissive={orb.color}
              emissiveIntensity={1.4}
            />
          </mesh>
          <mesh scale={1.55 + 0.16 * Math.sin(frame * 0.16 + i * 2)}>
            <sphereGeometry args={[0.15, 16, 12]} />
            <meshBasicMaterial color={accentHot} transparent opacity={0.14} depthWrite={false} blending={THREE.AdditiveBlending} />
          </mesh>
          <Stream frame={frame} from={orb.pos} to={heart} count={14} color={i === 0 ? accentHot : accent} speed={0.026} spread={0.06} size={0.034} arc={0.35} opacity={0.75} />
        </group>
      ))}
      <Stream frame={frame} from={orbs[0].pos} to={orbs[1].pos} count={16} color={accentHot} speed={0.022} spread={0.08} size={0.03} arc={0.55} opacity={0.55} />

      {/* 漂浮的陪伴气泡 */}
      {Array.from({ length: 10 }, (_, i) => {
        const a = frame * 0.008 * (i % 2 === 0 ? 1 : -1) + i * 0.66;
        const rad = 1.85 + Math.sin(i * 2.3) * 0.15;
        const y = 1.25 + Math.sin(a * 1.3 + i) * 0.72;
        const rr = 0.055 + rand(i * 3.1 + 0.4) * 0.06;
        return (
          <mesh key={i} position={[Math.cos(a) * rad, y, Math.sin(a) * rad]}>
            <sphereGeometry args={[rr, 16, 12]} />
            <meshPhysicalMaterial
              color={colors[i % 3]}
              metalness={0.2}
              roughness={0.12}
              clearcoat={1}
              envMapIntensity={1.4}
              emissive={colors[i % 3]}
              emissiveIntensity={0.6 + 0.4 * Math.sin(frame * 0.08 + i)}
              transparent
              opacity={0.85}
            />
          </mesh>
        );
      })}

      <Dust frame={frame} radius={3.1} yTop={3.6} yBottom={-0.1} color={accentHot} size={0.02} opacity={0.55} />
      <CinemaEnv intensity={0.54} />
    </ThreeStage>
  );
};

/* ------------------------------------------------------------------ */
/* 20 · eVTOL：飞行汽车、四旋翼、低空航道与霓虹城市                       */
/* ------------------------------------------------------------------ */

const FUSE_GEOM = new RoundedBoxGeometry(1.85, 0.36, 0.56, 4, 0.17);
const CANOPY_GEOM = new RoundedBoxGeometry(0.72, 0.13, 0.38, 3, 0.06);
const ARM_GEOM = new RoundedBoxGeometry(1.62, 0.08, 0.13, 2, 0.03);
const BLADE_GEOM = new RoundedBoxGeometry(0.78, 0.018, 0.1, 2, 0.01);

const CITY = (() => {
  const list: { x: number; z: number; h: number; c: number }[] = [];
  for (let ix = -2; ix <= 2; ix += 1) {
    for (let iz = -2; iz <= 2; iz += 1) {
      if (Math.abs(ix) <= 0 && Math.abs(iz) <= 0) continue;
      const i = list.length;
      const x = ix * 1.05 + (rand(i * 1.9 + 0.4) - 0.5) * 0.16;
      const z = iz * 1.05 + (rand(i * 3.3 + 1.1) - 0.5) * 0.16;
      const h = 0.2 + rand(i * 5.1 + 2.7) * (Math.abs(ix) + Math.abs(iz) > 1 ? 0.65 : 0.88);
      list.push({ x, z, h, c: i % 3 });
    }
  }
  return list;
})();

export const EvtolScene: React.FC<SceneProps> = ({ frame, dur, v, accent, accentHot, accent2, shot }) => {
  const p = progress(frame, 0, dur);
  const cam = shotCam(shot, p, { r: 8.2, h: 2.65, look: [0, 1.08, 0], fov: 43 });
  const pbr = usePbr();
  const colors = [accent, accent2, accentHot];
  const bob = Math.sin(frame * 0.045) * 0.06;
  const speed = v === 2 ? 1.35 : 1;
  const spin = frame * 0.95 * speed;

  return (
    <ThreeStage {...SIZE} dpr={1.5} bg={BG} fog={[11, 32]} env={0.3} shadows filmic exposure={1.08} cam={cam}>
      <StudioLights keyIntensity={1.9} rimColor={accent} rimIntensity={30} fillColor={accent2} />
      <StageFloor y={-0.86} size={30} color="#05070F" />

      {/* 霓虹城市 */}
      <group position={[0, -0.86, 0]}>
        {CITY.map((b, i) => {
          const col = colors[b.c];
          const blink = Math.pow(0.5 + 0.5 * Math.sin(frame * 0.06 + i * 1.3), 3);
          return (
            <group key={i} position={[b.x, 0, b.z]}>
              <mesh position={[0, b.h / 2, 0]} castShadow receiveShadow>
                <boxGeometry args={[0.58, b.h, 0.58]} />
                <meshPhysicalMaterial
                  color="#0A1220"
                  metalness={0.85}
                  roughness={0.35}
                  roughnessMap={pbr.brushedR}
                  clearcoat={0.3}
                  envMapIntensity={1.3}
                  emissive={col}
                  emissiveIntensity={0.02 + blink * 0.05}
                />
              </mesh>
              <mesh position={[0, b.h + 0.02, 0]}>
                <boxGeometry args={[0.42, 0.02, 0.42]} />
                <meshBasicMaterial color={col} transparent opacity={0.35 + blink * 0.5} />
              </mesh>
              {[0.35, 0.62].map((f) =>
                f < b.h - 0.15 ? (
                  <mesh key={f} position={[0, b.h * f, 0.295]}>
                    <boxGeometry args={[0.34, 0.025, 0.01]} />
                    <meshBasicMaterial color={col} transparent opacity={0.22 + 0.25 * Math.sin(frame * 0.07 + i + f * 9)} />
                  </mesh>
                ) : null,
              )}
            </group>
          );
        })}
        {/* 起降坪 */}
        <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.42, 0.03, 8, 48]} />
          <meshBasicMaterial color={accent} transparent opacity={0.8} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
        <PulseRing position={[0, 0.03, 0]} radius={0.62} t={(frame % 54) / 54} color={accentHot} />
      </group>

      {/* 低空航道环 */}
      {[1.9, 3.0].map((z, i) => (
        <mesh key={z} position={[i * 0.15, 1.55 + i * 0.12, z]} rotation={[0, 0, 0]}>
          <torusGeometry args={[1.45 + i * 0.25, 0.022, 8, 72]} />
          <meshBasicMaterial color={i === 0 ? accent : accent2} transparent opacity={0.35 + 0.15 * Math.sin(frame * 0.08 + i)} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
      ))}
      <Stream frame={frame} from={[0, 1.5, -2.4]} to={[0.15, 1.65, 3.2]} count={34} color={accentHot} speed={0.03} spread={0.5} size={0.04} arc={0} opacity={0.5} />

      {/* eVTOL 飞行器 */}
      <group position={[0, 1.62 + bob, 0]} rotation={[0.05 + Math.sin(frame * 0.03) * 0.03, 0.36 + Math.sin(frame * 0.02) * 0.12, Math.sin(frame * 0.035) * 0.05]}>
        <mesh geometry={FUSE_GEOM} castShadow receiveShadow>
          <meshPhysicalMaterial
            color="#E9EEF6"
            metalness={0.38}
            roughness={0.22}
            roughnessMap={pbr.aluR}
            normalMap={pbr.aluN}
            normalScale={new THREE.Vector2(0.06, 0.06)}
            clearcoat={0.9}
            clearcoatRoughness={0.1}
            envMapIntensity={1.6}
          />
        </mesh>
        {/* 座舱玻璃罩 */}
        <mesh position={[0.22, 0.17, 0]} geometry={CANOPY_GEOM} castShadow>
          <meshPhysicalMaterial color="#0A1524" metalness={0.9} roughness={0.08} clearcoat={1} clearcoatRoughness={0.04} envMapIntensity={2.0} emissive={accent} emissiveIntensity={0.06} />
        </mesh>
        {/* 车头灯带与尾翼 */}
        <mesh position={[0.92, 0.02, 0]}>
          <boxGeometry args={[0.03, 0.06, 0.4]} />
          <meshBasicMaterial color={accentHot} transparent opacity={0.9} />
        </mesh>
        <mesh position={[-0.82, 0.26, 0]} rotation={[0, 0, 0.25]} castShadow>
          <boxGeometry args={[0.34, 0.3, 0.05]} />
          <meshPhysicalMaterial color="#DDE4EF" metalness={0.4} roughness={0.24} clearcoat={0.8} envMapIntensity={1.5} />
        </mesh>
        {/* 起落滑橇 */}
        {[-1, 1].map((side) => (
          <group key={side}>
            <mesh position={[0, -0.3, side * 0.24]} castShadow>
              <boxGeometry args={[1.3, 0.035, 0.045]} />
              <meshPhysicalMaterial color="#1A2434" metalness={0.92} roughness={0.3} envMapIntensity={1.6} />
            </mesh>
            {[-0.4, 0.4].map((x) => (
              <mesh key={x} position={[x, -0.2, side * 0.22]}>
                <cylinderGeometry args={[0.018, 0.018, 0.2, 8]} />
                <meshStandardMaterial color="#2A3648" metalness={0.92} roughness={0.3} envMapIntensity={1.5} />
              </mesh>
            ))}
          </group>
        ))}

        {/* 四旋翼：X 型机臂 + 旋转桨叶 + 光环 */}
        {[0, 1, 2, 3].map((k) => {
          const armRot = Math.PI / 4 + (k * Math.PI) / 2;
          return (
            <group key={k} rotation={[0, armRot, 0]}>
              <mesh geometry={ARM_GEOM} position={[0.55, 0.02, 0]} castShadow>
                <meshPhysicalMaterial color="#1B2536" metalness={0.94} roughness={0.28} clearcoat={0.4} envMapIntensity={1.8} />
              </mesh>
              <group position={[1.05, 0.06, 0]}>
                <mesh castShadow>
                  <cylinderGeometry args={[0.055, 0.07, 0.16, 18]} />
                  <meshPhysicalMaterial color="#131C2C" metalness={0.95} roughness={0.25} clearcoat={0.5} envMapIntensity={1.8} emissive={accent} emissiveIntensity={0.18} />
                </mesh>
                <group rotation={[0, spin + k * 0.8, 0]}>
                  {[0, 1, 2].map((b) => (
                    <mesh
                      key={b}
                      geometry={BLADE_GEOM}
                      position={[Math.cos((b * Math.PI * 2) / 3) * 0.36, 0.085, Math.sin((b * Math.PI * 2) / 3) * 0.36]}
                      rotation={[0.12, -(b * Math.PI * 2) / 3, 0]}
                      castShadow
                    >
                      <meshPhysicalMaterial color="#9FB0C8" metalness={0.8} roughness={0.24} clearcoat={0.7} envMapIntensity={1.6} />
                    </mesh>
                  ))}
                </group>
                <mesh rotation={[Math.PI / 2, 0, 0]}>
                  <torusGeometry args={[0.42, 0.016, 8, 48]} />
                  <meshBasicMaterial color={k % 2 === 0 ? accentHot : accent} transparent opacity={0.55 + 0.2 * Math.sin(frame * 0.14 + k)} blending={THREE.AdditiveBlending} depthWrite={false} />
                </mesh>
                <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.08, 0]}>
                  <circleGeometry args={[0.4, 36]} />
                  <meshBasicMaterial color={accent} transparent opacity={0.075} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} depthWrite={false} />
                </mesh>
              </group>
            </group>
          );
        })}
      </group>

      <PulseRing position={[0, -0.82, 0]} radius={1.4} t={(frame % 66) / 66} color={accentHot} tube={0.018} />
      <Dust frame={frame} radius={3.3} yTop={3.8} yBottom={-0.4} color={accentHot} size={0.018} opacity={0.38} />
      <CinemaEnv intensity={0.52} />
    </ThreeStage>
  );
};
