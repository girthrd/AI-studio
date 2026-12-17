import React, { useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { SH, SW, progress, rand } from "../gpu/cinematic/theme";
import { StageFloor, StudioLights, ThreeStage } from "../gpu/cinematic/three";
import { CinemaEnv } from "../lithography/shorts/ShortsShots";
import { ArcTube, Beam, Dust, GlowOrb, PulseRing, Stream, shotCam, usePbr, type SceneProps } from "./common";

const W = SW;
const H = SH;
const BG = "#04060E";
const SIZE = { width: W, height: H };

/* ------------------------------------------------------------------ */
/* 21 · RAG / AI 搜索：知识库卡片检索，带引用地回答                     */
/* ------------------------------------------------------------------ */

const CARD_GEOM = new RoundedBoxGeometry(0.46, 0.6, 0.035, 3, 0.04);
const DOC_CARDS = Array.from({ length: 8 }, (_, i) => {
  const t = (i - 3.5) / 3.5;
  const ang = t * 1.0;
  const pos: [number, number, number] = [Math.sin(ang) * 1.78, 0.98 + (i % 2) * 0.14, -Math.cos(ang) * 1.05 - 0.1];
  const bars = Array.from({ length: 4 }, (_, r) => ({
    y: 0.19 - r * 0.115,
    w: 0.24 + rand(i * 5.1 + r * 3.7) * 0.1,
  }));
  return { i, pos, rotY: -ang * 0.72, bars, color: i % 3 };
});

export const RagScene: React.FC<SceneProps> = ({ frame, dur, v, accent, accentHot, accent2, shot }) => {
  const p = progress(frame, 0, dur);
  const cam = shotCam(shot, p, { r: 8.0, h: 2.2, look: [0, 1.08, 0.1], fov: 43 });
  const pbr = usePbr();
  const pulse = 0.5 + 0.5 * Math.sin(frame * 0.12);
  const colors = [accent, accent2, accentHot];
  const core: [number, number, number] = [0, 1.1, 0.55];
  const base = (Math.floor(frame * 0.016) + v * 2) % 8;
  const picks = [base, (base + 2) % 8, (base + 5) % 8];

  return (
    <ThreeStage {...SIZE} dpr={1.5} bg={BG} fog={[11, 32]} env={0.32} shadows filmic exposure={1.06} cam={cam}>
      <StudioLights keyIntensity={1.85} rimColor={accent} rimIntensity={26} fillColor={accent2} />
      <CinemaEnv intensity={0.52} />
      <StageFloor y={-0.42} size={28} color="#05070F" />

      {/* 知识库：半圆弧排列的文档卡片 */}
      {DOC_CARDS.map((card) => {
        const active = picks.includes(card.i);
        const col = colors[card.color];
        const glow = active ? 0.85 + 0.15 * Math.sin(frame * 0.18 + card.i) : 0.12;
        return (
          <group key={card.i} position={card.pos} rotation={[0.05, card.rotY, 0]}>
            <mesh geometry={CARD_GEOM} castShadow>
              <meshPhysicalMaterial
                color="#0B1526"
                metalness={0.55}
                roughness={0.32}
                normalMap={pbr.aluN}
                normalScale={new THREE.Vector2(0.2, 0.2)}
                clearcoat={0.6}
                envMapIntensity={1.5}
                emissive={col}
                emissiveIntensity={glow * 0.26}
              />
            </mesh>
            {/* 文档标题与正文行 */}
            <mesh position={[0, 0.24, 0.02]}>
              <boxGeometry args={[0.3, 0.045, 0.008]} />
              <meshBasicMaterial color={active ? accentHot : col} transparent opacity={active ? 0.95 : 0.4} />
            </mesh>
            {card.bars.map((b, bi) => (
              <mesh key={bi} position={[-0.17 + b.w / 2, b.y, 0.02]}>
                <boxGeometry args={[b.w, 0.026, 0.008]} />
                <meshBasicMaterial color={active ? col : "#7C8BA8"} transparent opacity={active ? 0.85 : 0.35} />
              </mesh>
            ))}
            {/* 被命中卡片的顶部索引光条 */}
            {active && (
              <mesh position={[0, 0.31, 0.03]}>
                <boxGeometry args={[0.4, 0.016, 0.012]} />
                <meshBasicMaterial color={accentHot} transparent opacity={0.95} blending={THREE.AdditiveBlending} depthWrite={false} />
              </mesh>
            )}
          </group>
        );
      })}

      {/* 命中卡片到答案核心的检索光束 */}
      {picks.map((idx, k) => {
        const card = DOC_CARDS[idx];
        return (
          <Stream
            key={`${idx}-${k}`}
            frame={frame}
            from={[card.pos[0], card.pos[1] + 0.02, card.pos[2] + 0.3]}
            to={core}
            count={14}
            color={colors[card.color]}
            speed={0.04 + k * 0.004}
            spread={0.07}
            size={0.032}
            arc={0.3}
            opacity={0.9}
          />
        );
      })}

      {/* 用户提问流入 */}
      <Stream frame={frame} from={[0, 3.35, 0.7]} to={core} count={24} color={accent} speed={0.03} spread={0.22} size={0.04} arc={0.15} opacity={0.9} />
      <GlowOrb position={[0, 3.3, 0.7]} radius={0.07} color={accent} hot={accentHot} pulse={pulse} />

      {/* 答案核心 */}
      <group position={core}>
        <mesh castShadow>
          <sphereGeometry args={[0.42, 40, 28]} />
          <meshPhysicalMaterial
            color="#D5E8FF"
            transmission={0.86}
            thickness={0.4}
            ior={1.42}
            roughness={0.04}
            metalness={0}
            clearcoat={1}
            clearcoatRoughness={0.05}
            envMapIntensity={1.3}
            transparent
            opacity={0.76}
          />
        </mesh>
        <GlowOrb position={[0, 0, 0]} radius={0.16} color={accentHot} hot="#FFFFFF" pulse={pulse} />
        <mesh rotation={[Math.PI / 2 + 0.35, frame * 0.02, 0.2]}>
          <torusGeometry args={[0.66, 0.012, 8, 72]} />
          <meshBasicMaterial color={accent} transparent opacity={0.55} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
        <mesh rotation={[Math.PI / 2 - 0.45, 0.3, -frame * 0.016]}>
          <torusGeometry args={[0.82, 0.01, 8, 72]} />
          <meshBasicMaterial color={accent2} transparent opacity={0.42} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
        <PulseRing position={[0, 0, 0]} radius={0.86} t={(frame % 54) / 54} color={accentHot} />
        {/* 引用标记：环绕核心的 3 个小标签 */}
        {[0, 1, 2].map((i) => {
          const a = frame * 0.024 + i * 2.09;
          return (
            <mesh key={i} position={[Math.cos(a) * 0.62, Math.sin(a * 1.3) * 0.24, Math.sin(a) * 0.62]} rotation={[0, -a, 0]}>
              <boxGeometry args={[0.1, 0.07, 0.02]} />
              <meshBasicMaterial color={colors[i]} transparent opacity={0.92} />
            </mesh>
          );
        })}
      </group>

      {/* 带引用的答案输出到用户 */}
      <Beam from={core} to={[0, 0.15, 1.85]} rTop={0.16} rBottom={0.62} color={accentHot} opacity={0.11} segments={20} />
      <Stream frame={frame} from={core} to={[0, 0.18, 1.85]} count={22} color={accentHot} speed={0.034} spread={0.16} size={0.036} arc={0.18} opacity={0.9} />
      <PulseRing position={[0, -0.4, 0.3]} radius={1.7} t={((frame + 20) % 64) / 64} color={accent} />
      <Dust frame={frame} count={70} radius={2.6} color={accentHot} opacity={0.5} />
    </ThreeStage>
  );
};

/* ------------------------------------------------------------------ */
/* 22 · 固态电池：固态电解质阻断锂枝晶，离子在层间穿梭                   */
/* ------------------------------------------------------------------ */

const CELL_PLATE_GEOM = new RoundedBoxGeometry(1.56, 0.08, 0.56, 3, 0.03);
const CATHODE_GEOM = new RoundedBoxGeometry(1.32, 0.42, 0.42, 3, 0.06);
const ELECTROLYTE_GEOM = new RoundedBoxGeometry(1.32, 0.3, 0.42, 3, 0.05);
const ANODE_GEOM = new RoundedBoxGeometry(1.32, 0.42, 0.42, 3, 0.06);
const TERMINAL_GEOM = new THREE.CylinderGeometry(0.13, 0.13, 0.14, 28);
const IONS = Array.from({ length: 28 }, (_, i) => ({
  x: (rand(i * 3.3 + 0.2) - 0.5) * 1.12,
  z: (rand(i * 5.7 + 1.1) - 0.5) * 0.3,
  phase: i / 28,
  col: i % 3,
  size: 0.036 + rand(i * 2.3) * 0.018,
}));
const DENDRITES = Array.from({ length: 6 }, (_, i) => ({
  x: -0.55 + i * 0.22 + (rand(i * 4.1) - 0.5) * 0.05,
  z: (rand(i * 6.3) - 0.5) * 0.24,
  h: 0.13 + rand(i * 1.7) * 0.06,
}));
const LATTICE_DOTS = Array.from({ length: 14 }, (_, i) => ({
  x: -0.52 + (i % 7) * 0.173,
  y: 0.16 + (i < 7 ? 0.055 : -0.055),
}));

export const BatteryScene: React.FC<SceneProps> = ({ frame, dur, v, accent, accentHot, accent2, shot }) => {
  const p = progress(frame, 0, dur);
  const cam = shotCam(shot, p, { r: 7.8, h: 2.3, look: [0, 1.05, 0], fov: 43 });
  const pbr = usePbr();
  const pulse = 0.5 + 0.5 * Math.sin(frame * 0.1);
  const flowSpeed = v === 2 ? 0.03 : 0.017;
  const sway = Math.sin(frame * 0.008) * 0.32;

  return (
    <ThreeStage {...SIZE} dpr={1.5} bg={BG} fog={[11, 32]} env={0.34} shadows filmic exposure={1.07} cam={cam}>
      <StudioLights keyIntensity={1.85} rimColor={accent} rimIntensity={26} fillColor={accent2} />
      <CinemaEnv intensity={0.52} />
      <StageFloor y={-0.85} size={28} color="#05070F" />

      <group position={[0, 0.95, 0]} rotation={[0.1, 0.35 + sway, 0]}>
        {/* 顶部正极（铝）与底部负极（铜） */}
        <mesh geometry={CATHODE_GEOM} position={[0, 0.62, 0]} castShadow>
          <meshPhysicalMaterial
            color="#B9C8DD"
            metalness={0.92}
            roughness={0.26}
            normalMap={pbr.aluN}
            normalScale={new THREE.Vector2(0.3, 0.3)}
            clearcoat={0.5}
            envMapIntensity={1.7}
            emissive={accent}
            emissiveIntensity={0.06}
          />
        </mesh>
        <mesh geometry={ANODE_GEOM} position={[0, -0.32, 0]} castShadow>
          <meshPhysicalMaterial color="#C88F52" metalness={0.95} roughness={0.28} clearcoat={0.4} envMapIntensity={1.7} emissive={accent2} emissiveIntensity={0.05} />
        </mesh>

        {/* 固态电解质：半透明陶瓷层 */}
        <mesh geometry={ELECTROLYTE_GEOM} position={[0, 0.16, 0]} castShadow>
          <meshPhysicalMaterial
            color="#D8FBFF"
            transmission={0.62}
            thickness={0.4}
            ior={1.4}
            roughness={0.08}
            metalness={0}
            clearcoat={1}
            clearcoatRoughness={0.06}
            envMapIntensity={1.5}
            emissive={accent}
            emissiveIntensity={0.22 + pulse * 0.1}
            transparent
            opacity={0.8}
          />
        </mesh>
        {/* 陶瓷晶格点阵 */}
        {LATTICE_DOTS.map((d, i) => (
          <mesh key={i} position={[d.x, d.y, 0.215]}>
            <boxGeometry args={[0.055, 0.055, 0.012]} />
            <meshBasicMaterial color={accentHot} transparent opacity={0.5 + 0.35 * Math.sin(frame * 0.14 + i)} />
          </mesh>
        ))}

        {/* 锂离子在正负极之间穿梭 */}
        {IONS.map((ion, i) => {
          const t = (frame * flowSpeed + ion.phase) % 1;
          const y = 0.55 - t * 1.02;
          const glow = t > 0.33 && t < 0.6 ? 1.6 : 1.0;
          return (
            <mesh key={i} position={[ion.x + Math.sin(frame * 0.05 + i) * 0.02, y, ion.z]}>
              <sphereGeometry args={[ion.size, 12, 10]} />
              <meshStandardMaterial
                color={ion.col === 0 ? accentHot : ion.col === 1 ? accent : accent2}
                emissive={ion.col === 0 ? accentHot : ion.col === 1 ? accent : accent2}
                emissiveIntensity={glow * 1.9}
                metalness={0.2}
                roughness={0.3}
              />
            </mesh>
          );
        })}

        {/* 被固态电解质挡住的锂枝晶 */}
        {DENDRITES.map((d, i) => (
          <mesh key={i} position={[d.x, -0.11 + d.h / 2 - 0.06, d.z]} rotation={[0, 0, (rand(i * 3.9) - 0.5) * 0.24]}>
            <coneGeometry args={[0.032, d.h, 10]} />
            <meshStandardMaterial color="#FF6B7A" emissive="#FF4D6D" emissiveIntensity={1.2 + 0.4 * Math.sin(frame * 0.16 + i)} metalness={0.3} roughness={0.4} />
          </mesh>
        ))}

        {/* 极耳与金属框架 */}
        {[
          [-0.74, 0, -0.24],
          [0.74, 0, -0.24],
          [-0.74, 0, 0.24],
          [0.74, 0, 0.24],
        ].map((pos, i) => (
          <mesh key={i} position={pos as [number, number, number]}>
            <cylinderGeometry args={[0.028, 0.028, 2.0, 12]} />
            <meshPhysicalMaterial color="#6C7A90" metalness={0.95} roughness={0.26} clearcoat={0.3} envMapIntensity={1.6} />
          </mesh>
        ))}
        <mesh geometry={CELL_PLATE_GEOM} position={[0, 1.04, 0]} castShadow>
          <meshPhysicalMaterial color="#2E3A4E" metalness={0.92} roughness={0.3} clearcoat={0.4} envMapIntensity={1.6} />
        </mesh>
        <mesh geometry={CELL_PLATE_GEOM} position={[0, -1.04, 0]} castShadow>
          <meshPhysicalMaterial color="#2E3A4E" metalness={0.92} roughness={0.3} clearcoat={0.4} envMapIntensity={1.6} />
        </mesh>

        {/* 顶部极柱 */}
        <mesh geometry={TERMINAL_GEOM} position={[-0.34, 1.14, 0]}>
          <meshPhysicalMaterial color="#DCE4F0" metalness={0.96} roughness={0.2} clearcoat={0.5} envMapIntensity={1.8} />
        </mesh>
        <mesh geometry={TERMINAL_GEOM} position={[0.34, 1.14, 0]}>
          <meshPhysicalMaterial color="#D8A56A" metalness={0.96} roughness={0.22} clearcoat={0.5} envMapIntensity={1.8} />
        </mesh>
        <mesh position={[0, 1.24, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.68, 0.012, 8, 72]} />
          <meshBasicMaterial color={accent} transparent opacity={0.6} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
      </group>

      {/* 充电能量注入 */}
      <Beam from={[0, 3.3, 0.25]} to={[0.3, 2.15, 0.05]} rTop={0.12} rBottom={0.62} color={accentHot} opacity={0.12} segments={20} />
      <Stream frame={frame} from={[0, 3.2, 0.3]} to={[0.28, 2.12, 0.06]} count={22} color={accent} speed={0.03} spread={0.2} size={0.04} arc={0.18} opacity={0.9} />
      <PulseRing position={[0, -0.8, 0]} radius={1.55} t={(frame % 58) / 58} color={accent} />
      <PulseRing position={[0, -0.8, 0]} radius={1.55} t={((frame + 29) % 58) / 58} color={accent2} />
      <Dust frame={frame} count={70} radius={2.5} color={accentHot} opacity={0.45} />
    </ThreeStage>
  );
};

/* ------------------------------------------------------------------ */
/* 23 · 硅光与 CPO：光纤脉冲汇入光芯片，波导与微环完成调制               */
/* ------------------------------------------------------------------ */

const CHIP_GEOM = new RoundedBoxGeometry(1.72, 0.16, 1.26, 3, 0.05);
const CHIP_TRIM_GEOM = new RoundedBoxGeometry(1.78, 0.05, 1.32, 2, 0.02);
const FIBER_COLORS = ["#6FE4F5", "#C9B8FF", "#FF8AD8", "#B8FF6A", "#D6F7FF", "#6FE4F5", "#C9B8FF", "#FF8AD8"];
const FIBER_CURVES = Array.from({ length: 8 }, (_, i) => {
  const a = (i / 8) * Math.PI * 2 + 0.35;
  const p0 = new THREE.Vector3(Math.cos(a) * 0.58, 1.02, Math.sin(a) * 0.44);
  const p1 = new THREE.Vector3(Math.cos(a) * 1.3, 1.42 + (i % 2) * 0.35, Math.sin(a) * 1.25);
  const p2 = new THREE.Vector3(Math.cos(a) * 2.05, 0.8 + rand(i * 2.7 + 0.5) * 1.9, Math.sin(a) * 1.95);
  return new THREE.QuadraticBezierCurve3(p0, p1, p2);
});
const WAVE_BARS = Array.from({ length: 6 }, (_, i) => ({
  x: -0.55 + i * 0.22,
  len: 0.78 + rand(i * 3.1) * 0.18,
  col: i % 3,
}));

export const PhotonicsScene: React.FC<SceneProps> = ({ frame, dur, v, accent, accentHot, accent2, shot }) => {
  const p = progress(frame, 0, dur);
  const cam = shotCam(shot, p, { r: 7.9, h: 2.5, look: [0, 1.1, 0], fov: 43 });
  const pbr = usePbr();
  const pulse = 0.5 + 0.5 * Math.sin(frame * 0.13);
  const colors = [accent, accent2, accentHot];
  const speed = v === 1 ? 0.02 : 0.013;

  const pulseGeo = useMemo(() => {
    const arr = new Float32Array(FIBER_CURVES.length * 4 * 3);
    let k = 0;
    for (let i = 0; i < FIBER_CURVES.length; i += 1) {
      for (let j = 0; j < 4; j += 1) {
        const t = (frame * speed + j / 4 + i * 0.13) % 1;
        const pt = FIBER_CURVES[i].getPointAt(t);
        arr[k] = pt.x;
        arr[k + 1] = pt.y;
        arr[k + 2] = pt.z;
        k += 3;
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(arr, 3));
    return g;
  }, [frame, speed]);

  return (
    <ThreeStage {...SIZE} dpr={1.5} bg={BG} fog={[11, 32]} env={0.34} shadows filmic exposure={1.07} cam={cam}>
      <StudioLights keyIntensity={1.85} rimColor={accent} rimIntensity={26} fillColor={accent2} />
      <CinemaEnv intensity={0.52} />
      <StageFloor y={-0.4} size={28} color="#05070F" />

      {/* 硅光芯片本体 */}
      <group position={[0, 0.95, 0]}>
        <mesh geometry={CHIP_TRIM_GEOM} position={[0, -0.06, 0]} castShadow>
          <meshPhysicalMaterial color="#D8B36A" metalness={0.96} roughness={0.24} clearcoat={0.4} envMapIntensity={1.8} />
        </mesh>
        <mesh geometry={CHIP_GEOM} castShadow>
          <meshPhysicalMaterial
            color="#0D1626"
            metalness={0.86}
            roughness={0.2}
            normalMap={pbr.aluN}
            normalScale={new THREE.Vector2(0.2, 0.2)}
            clearcoat={0.7}
            envMapIntensity={1.7}
            emissive={accent}
            emissiveIntensity={0.1}
          />
        </mesh>
        {/* 光波导阵列 */}
        {WAVE_BARS.map((b, i) => (
          <mesh key={i} position={[b.x, 0.09, 0]}>
            <boxGeometry args={[0.032, 0.014, b.len]} />
            <meshBasicMaterial color={colors[b.col]} transparent opacity={0.75 + 0.2 * Math.sin(frame * 0.12 + i)} blending={THREE.AdditiveBlending} depthWrite={false} />
          </mesh>
        ))}
        {/* 微环谐振器 */}
        {[
          [-0.24, 0.1, 0.22, 0.15, accentHot],
          [0.28, 0.1, -0.2, 0.19, accent2],
        ].map((m, i) => {
          const [x, y, z, r, c] = m as [number, number, number, number, string];
          return (
            <mesh key={i} position={[x, y, z]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[r, 0.017, 8, 48]} />
              <meshBasicMaterial color={c} transparent opacity={0.85} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
          );
        })}
        {/* 中央光交换棱镜 */}
        <mesh position={[0, 0.34, 0]} castShadow>
          <octahedronGeometry args={[0.3, 0]} />
          <meshPhysicalMaterial
            color={accent}
            transmission={0.72}
            thickness={0.35}
            ior={1.45}
            roughness={0.05}
            metalness={0.1}
            clearcoat={1}
            envMapIntensity={1.6}
            emissive={accent}
            emissiveIntensity={0.5 + pulse * 0.3}
            transparent
            opacity={0.85}
          />
        </mesh>
        <GlowOrb position={[0, 0.34, 0]} radius={0.1} color={accent} hot={accentHot} pulse={pulse} />
      </group>

      {/* 光纤与内部脉冲 */}
      {FIBER_CURVES.map((curve, i) => (
        <group key={i}>
          <ArcTube curve={curve} radius={0.024} color={FIBER_COLORS[i]} opacity={0.28} segments={30} />
          <ArcTube curve={curve} radius={0.008} color={FIBER_COLORS[i]} opacity={0.85} segments={30} />
        </group>
      ))}
      <points geometry={pulseGeo} frustumCulled={false}>
        <pointsMaterial color="#FFFFFF" size={0.085} sizeAttenuation transparent opacity={0.95} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </points>

      {/* 高速光 I/O 向上输出 */}
      <Beam from={[0, 1.5, 0]} to={[0, 3.15, 0]} rTop={0.1} rBottom={0.72} color={accentHot} opacity={0.12} segments={20} />
      <Beam from={[0, 1.35, 0]} to={[-1.9, 2.9, 0.4]} rTop={0.05} rBottom={0.4} color={accent} opacity={0.07} segments={16} />
      <Beam from={[0, 1.35, 0]} to={[1.9, 2.9, 0.4]} rTop={0.05} rBottom={0.4} color={accent2} opacity={0.07} segments={16} />
      <Stream frame={frame} from={[0, 1.5, 0]} to={[0, 3.1, 0]} count={24} color={accentHot} speed={0.036} spread={0.18} size={0.038} arc={0.14} opacity={0.9} />
      <PulseRing position={[0, -0.36, 0]} radius={1.7} t={(frame % 56) / 56} color={accent} />
      <Dust frame={frame} count={70} radius={2.5} color={accentHot} opacity={0.5} />
    </ThreeStage>
  );
};

/* ------------------------------------------------------------------ */
/* 24 · AI for Science：蛋白质结构预测与分子设计                        */
/* ------------------------------------------------------------------ */

const PROTEIN_CURVE = (() => {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 160; i += 1) {
    const t = i / 160;
    const ang = t * Math.PI * 9;
    const r = 0.46 - 0.1 * Math.sin(t * Math.PI);
    pts.push(
      new THREE.Vector3(
        Math.cos(ang) * r + Math.sin(t * Math.PI * 2) * 0.2,
        -0.55 + t * 2.55 + Math.sin(t * Math.PI * 3) * 0.16,
        Math.sin(ang) * r * 0.85,
      ),
    );
  }
  return new THREE.CatmullRomCurve3(pts);
})();
const PROTEIN_TUBE = new THREE.TubeGeometry(PROTEIN_CURVE, 220, 0.062, 8, false);
const AA_POINTS = Array.from({ length: 46 }, (_, i) => {
  const t = i / 45;
  return { pos: PROTEIN_CURVE.getPointAt(t), col: i % 5 === 0 ? 2 : i % 3 === 0 ? 1 : 0, big: i % 8 === 0 };
});
const DNA_BEADS = Array.from({ length: 56 }, (_, i) => {
  const strand = i % 2;
  const t = Math.floor(i / 2) / 27;
  const ang = t * Math.PI * 4 + strand * Math.PI;
  return { x: Math.cos(ang) * 0.26, y: -0.1 + t * 1.7, z: Math.sin(ang) * 0.26, strand };
});
const MOLECULES = Array.from({ length: 8 }, (_, i) => {
  const a = (i / 8) * Math.PI * 2;
  return {
    pos: [Math.cos(a) * (1.45 + rand(i * 2.1) * 0.35), 0.55 + rand(i * 3.7) * 1.9, Math.sin(a) * 1.1 - 0.2] as [number, number, number],
    col: i % 3,
    s: 0.09 + rand(i * 1.3) * 0.04,
  };
});

export const ProteinScene: React.FC<SceneProps> = ({ frame, dur, v, accent, accentHot, accent2, shot }) => {
  const p = progress(frame, 0, dur);
  const cam = shotCam(shot, p, { r: 8.0, h: 2.5, look: [0, 1.05, 0], fov: 43 });
  const pulse = 0.5 + 0.5 * Math.sin(frame * 0.1);
  const colors = [accent, accentHot, accent2];
  const scanY = 0.2 + ((frame * 0.0075 + v * 0.12) % 1) * 2.1;
  const spin = frame * 0.006 + v * 0.3;

  return (
    <ThreeStage {...SIZE} dpr={1.5} bg={BG} fog={[11, 32]} env={0.34} shadows filmic exposure={1.07} cam={cam}>
      <StudioLights keyIntensity={1.85} rimColor={accent} rimIntensity={26} fillColor={accent2} />
      <CinemaEnv intensity={0.52} />
      <StageFloor y={-0.66} size={28} color="#05070F" />

      {/* 蛋白质三维结构 */}
      <group position={[0, 0.95, 0]} rotation={[0.04, spin, 0]}>
        <mesh geometry={PROTEIN_TUBE} castShadow>
          <meshPhysicalMaterial
            color="#CFEFFF"
            metalness={0.25}
            roughness={0.28}
            clearcoat={0.9}
            clearcoatRoughness={0.08}
            envMapIntensity={1.5}
            emissive={accent}
            emissiveIntensity={0.2}
          />
        </mesh>
        {AA_POINTS.map((aa, i) => (
          <mesh key={i} position={aa.pos}>
            <sphereGeometry args={[aa.big ? 0.115 : 0.078, 16, 12]} />
            <meshStandardMaterial
              color={colors[aa.col]}
              emissive={colors[aa.col]}
              emissiveIntensity={aa.big ? 1.6 : 0.75}
              metalness={0.35}
              roughness={0.3}
            />
          </mesh>
        ))}
      </group>

      {/* 扫描预测环 */}
      <mesh position={[0, 0.95 + scanY - 1.05, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.86, 0.016, 8, 72]} />
        <meshBasicMaterial color={accentHot} transparent opacity={0.7} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>

      {/* DNA 双螺旋 */}
      <group position={[-1.35, 0.35, 0.15]} rotation={[0, 0.3, -0.1]}>
        {DNA_BEADS.map((b, i) => (
          <mesh key={i} position={[b.x, b.y, b.z]}>
            <sphereGeometry args={[0.055, 12, 10]} />
            <meshStandardMaterial
              color={b.strand === 0 ? accent2 : accentHot}
              emissive={b.strand === 0 ? accent2 : accentHot}
              emissiveIntensity={1.1}
              metalness={0.3}
              roughness={0.3}
            />
          </mesh>
        ))}
      </group>

      {/* 漂浮小分子 */}
      {MOLECULES.map((m, i) => (
        <group key={i} position={m.pos} rotation={[frame * 0.012 + i, frame * 0.016 + i * 2, 0]}>
          <mesh>
            <sphereGeometry args={[m.s, 14, 10]} />
            <meshStandardMaterial color={colors[m.col]} emissive={colors[m.col]} emissiveIntensity={0.7} metalness={0.4} roughness={0.25} />
          </mesh>
          <mesh position={[m.s * 1.25, m.s * 0.6, 0]}>
            <sphereGeometry args={[m.s * 0.55, 12, 8]} />
            <meshStandardMaterial color={accentHot} emissive={accentHot} emissiveIntensity={0.8} metalness={0.4} roughness={0.25} />
          </mesh>
          <mesh position={[-m.s * 1.2, -m.s * 0.5, 0]}>
            <sphereGeometry args={[m.s * 0.5, 12, 8]} />
            <meshStandardMaterial color={accent2} emissive={accent2} emissiveIntensity={0.7} metalness={0.4} roughness={0.25} />
          </mesh>
        </group>
      ))}

      {/* AI 预测光束 */}
      <Beam from={[0, 3.4, 0]} to={[0, 1.0, 0]} rTop={0.14} rBottom={0.96} color={accent} opacity={0.1} segments={22} />
      <Stream frame={frame} from={[0, 3.3, 0]} to={[0, 1.4, 0]} count={26} color={accentHot} speed={0.026} spread={0.28} size={0.036} arc={0.12} opacity={0.9} />
      <GlowOrb position={[0, 3.32, 0]} radius={0.1} color={accentHot} hot="#FFFFFF" pulse={pulse} />
      <PulseRing position={[0, -0.62, 0]} radius={1.6} t={(frame % 60) / 60} color={accent2} />
      <Dust frame={frame} count={80} radius={2.6} color={accentHot} opacity={0.5} />
    </ThreeStage>
  );
};

/* ------------------------------------------------------------------ */
/* 25 · 可控核聚变：托卡马克真空室、等离子体环与超导磁体                 */
/* ------------------------------------------------------------------ */

const CHAMBER_ARC = Math.PI * 1.75;
const CHAMBER_GAP_ROT = Math.PI * 1.375;
const COILS = Array.from({ length: 14 }, (_, i) => {
  const a = (i / 14) * Math.PI * 2;
  return { a, pos: [Math.cos(a) * 1.18, 1.15, Math.sin(a) * 1.18] as [number, number, number] };
});

export const FusionScene: React.FC<SceneProps> = ({ frame, dur, v, accent, accentHot, accent2, shot }) => {
  const p = progress(frame, 0, dur);
  const cam = shotCam(shot, p, { r: 8.0, h: 2.8, look: [0, 1.12, 0], fov: 44 });
  const pbr = usePbr();
  const pulse = 0.5 + 0.5 * Math.sin(frame * 0.14);
  const coilGlow = 0.28 + 0.12 * Math.sin(frame * 0.08) + (v === 2 ? 0.2 : 0);

  const plasmaGeo = useMemo(() => {
    const n = 160;
    const arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i += 1) {
      const a = i * 0.0393 + frame * (i % 2 === 0 ? 0.045 : -0.032);
      const r = 1.18 + Math.sin(i * 1.7 + frame * 0.06) * 0.13;
      arr[i * 3] = Math.cos(a) * r;
      arr[i * 3 + 1] = 1.15 + Math.sin(i * 3.1 + frame * 0.09) * 0.11;
      arr[i * 3 + 2] = Math.sin(a) * r;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(arr, 3));
    return g;
  }, [frame]);

  return (
    <ThreeStage {...SIZE} dpr={1.5} bg={BG} fog={[12, 34]} env={0.3} shadows filmic exposure={1.08} cam={cam}>
      <StudioLights keyIntensity={1.8} rimColor={accent} rimIntensity={28} fillColor={accent2} />
      <CinemaEnv intensity={0.52} />
      <StageFloor y={-0.05} size={28} color="#05070F" />

      {/* 底座环与支撑 */}
      <mesh position={[0, 0.14, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
        <torusGeometry args={[1.86, 0.09, 12, 96]} />
        <meshPhysicalMaterial color="#2B3648" metalness={0.94} roughness={0.3} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.35, 0.35)} envMapIntensity={1.6} />
      </mesh>
      {[0, 1, 2, 3].map((i) => (
        <mesh key={i} position={[Math.cos((i / 4) * Math.PI * 2 + 0.6) * 1.55, 0.12, Math.sin((i / 4) * Math.PI * 2 + 0.6) * 1.55]} castShadow>
          <boxGeometry args={[0.22, 0.3, 0.22]} />
          <meshPhysicalMaterial color="#232D3E" metalness={0.92} roughness={0.32} envMapIntensity={1.5} />
        </mesh>
      ))}

      {/* 中央螺线管 */}
      <mesh position={[0, 1.15, 0]} castShadow>
        <cylinderGeometry args={[0.3, 0.3, 1.32, 32]} />
        <meshPhysicalMaterial
          color="#C98B55"
          metalness={0.95}
          roughness={0.28}
          normalMap={pbr.brushedN}
          normalScale={new THREE.Vector2(0.3, 0.3)}
          clearcoat={0.35}
          envMapIntensity={1.75}
        />
      </mesh>
      {[-0.42, 0, 0.42].map((y, i) => (
        <mesh key={i} position={[0, 1.15 + y, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.315, 0.016, 8, 56]} />
          <meshBasicMaterial color={accent2} transparent opacity={coilGlow + 0.25} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
      ))}

      {/* 环向场超导线圈 */}
      {COILS.map((c, i) => (
        <group key={i} position={c.pos} rotation={[0, -c.a, 0]}>
          <mesh castShadow>
            <torusGeometry args={[0.8, 0.048, 10, 56]} />
            <meshPhysicalMaterial
              color="#3B475B"
              metalness={0.95}
              roughness={0.26}
              normalMap={pbr.brushedN}
              normalScale={new THREE.Vector2(0.3, 0.3)}
              clearcoat={0.4}
              envMapIntensity={1.75}
              emissive={accent}
              emissiveIntensity={coilGlow}
            />
          </mesh>
          <mesh>
            <torusGeometry args={[0.8, 0.014, 6, 56]} />
            <meshBasicMaterial color={accentHot} transparent opacity={0.25 + coilGlow * 0.5} blending={THREE.AdditiveBlending} depthWrite={false} />
          </mesh>
        </group>
      ))}

      {/* 真空室外壳（带观察缺口） */}
      <group position={[0, 1.15, 0]} rotation={[0, CHAMBER_GAP_ROT, 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
          <torusGeometry args={[1.18, 0.35, 24, 84, CHAMBER_ARC]} />
          <meshPhysicalMaterial
            color="#334056"
            metalness={0.94}
            roughness={0.28}
            normalMap={pbr.aluN}
            normalScale={new THREE.Vector2(0.4, 0.4)}
            clearcoat={0.4}
            envMapIntensity={1.7}
          />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[1.18, 0.27, 16, 72, CHAMBER_ARC]} />
          <meshStandardMaterial color="#0A1220" metalness={0.7} roughness={0.4} emissive={accent} emissiveIntensity={0.22} side={THREE.BackSide} />
        </mesh>
      </group>

      {/* 等离子体环 */}
      <group position={[0, 1.15, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <mesh>
          <torusGeometry args={[1.18, 0.17, 16, 96]} />
          <meshBasicMaterial color={accent} transparent opacity={0.32} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
        <mesh>
          <torusGeometry args={[1.18, 0.1, 14, 96]} />
          <meshBasicMaterial color={accentHot} transparent opacity={0.5} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
        <mesh>
          <torusGeometry args={[1.18, 0.045, 10, 96]} />
          <meshBasicMaterial color="#FFFFFF" transparent opacity={0.75} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
      </group>
      {/* 旋转的明亮等离子体弧段 */}
      {[0, 1, 2].map((k) => (
        <group key={k} position={[0, 1.15, 0]} rotation={[0, frame * 0.05 + k * 2.1, 0]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[1.18, 0.085, 10, 32, Math.PI * 0.52]} />
            <meshBasicMaterial color={k === 1 ? accent2 : k === 2 ? "#FFFFFF" : accentHot} transparent opacity={0.5} blending={THREE.AdditiveBlending} depthWrite={false} />
          </mesh>
        </group>
      ))}
      <points geometry={plasmaGeo} frustumCulled={false}>
        <pointsMaterial color={accentHot} size={0.06} sizeAttenuation transparent opacity={0.95} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </points>

      <PulseRing position={[0, 0.02, 0]} radius={2.0} t={(frame % 64) / 64} color={accent} />
      <GlowOrb position={[0, 2.9, 0]} radius={0.08} color={accentHot} hot="#FFFFFF" pulse={pulse} />
      <Dust frame={frame} count={80} radius={2.7} yTop={4.2} color={accentHot} opacity={0.5} />
    </ThreeStage>
  );
};
