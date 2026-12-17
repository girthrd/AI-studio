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
/* 26 · AI 对齐：玻璃黑盒、约束护栏与价值天平                           */
/* ------------------------------------------------------------------ */

const CUBE_EDGES = new THREE.EdgesGeometry(new THREE.BoxGeometry(1.5, 1.5, 1.5));
const CORNERS: [number, number, number][] = [];
for (const sx of [-0.75, 0.75]) {
  for (const sy of [-0.75, 0.75]) {
    for (const sz of [-0.75, 0.75]) {
      CORNERS.push([sx, sy, sz]);
    }
  }
}
const GUARD_RINGS = [
  { r: 1.32, tube: 0.018, color: "accent", rot: [0.35, 0.4, 0.3] as [number, number, number] },
  { r: 1.28, tube: 0.014, color: "accentHot", rot: [-0.5, 0.2, 0.9] as [number, number, number] },
  { r: 1.38, tube: 0.012, color: "accent2", rot: [0.9, -0.5, 0.1] as [number, number, number] },
];

export const AlignmentScene: React.FC<SceneProps> = ({ frame, dur, v, accent, accentHot, accent2, shot }) => {
  const p = progress(frame, 0, dur);
  const cam = shotCam(shot, p, { r: 7.9, h: 2.4, look: [0, 1.08, 0], fov: 43 });
  const pbr = usePbr();
  const pulse = 0.5 + 0.5 * Math.sin(frame * 0.12);
  const ringColors: Record<string, string> = { accent, accentHot, accent2 };
  const scanX = -0.95 + ((frame * 0.011 + v * 0.17) % 1) * 1.9;
  const tilt = Math.sin(frame * 0.04) * 0.11;
  const beamLen = 2.3;

  return (
    <ThreeStage {...SIZE} dpr={1.5} bg={BG} fog={[11, 32]} env={0.32} shadows filmic exposure={1.06} cam={cam}>
      <StudioLights keyIntensity={1.85} rimColor={accent} rimIntensity={26} fillColor={accent2} />
      <CinemaEnv intensity={0.52} />
      <StageFloor y={-0.05} size={28} color="#05070F" />

      {/* 玻璃黑盒 */}
      <group position={[0, 1.28, 0]} rotation={[0, Math.sin(frame * 0.008) * 0.16, 0]}>
        <mesh castShadow>
          <boxGeometry args={[1.5, 1.5, 1.5]} />
          <meshPhysicalMaterial
            color="#DCE8FF"
            transmission={0.58}
            thickness={0.6}
            ior={1.4}
            roughness={0.06}
            metalness={0}
            clearcoat={1}
            clearcoatRoughness={0.05}
            envMapIntensity={1.5}
            transparent
            opacity={0.62}
          />
        </mesh>
        <lineSegments geometry={CUBE_EDGES}>
          <lineBasicMaterial color={accent} transparent opacity={0.55} blending={THREE.AdditiveBlending} depthWrite={false} />
        </lineSegments>
        {/* 内部模型核心 */}
        <mesh rotation={[frame * 0.012, frame * 0.016, 0]} castShadow>
          <icosahedronGeometry args={[0.4, 0]} />
          <meshPhysicalMaterial
            color="#131C2E"
            metalness={0.9}
            roughness={0.22}
            normalMap={pbr.aluN}
            normalScale={new THREE.Vector2(0.25, 0.25)}
            clearcoat={0.6}
            envMapIntensity={1.75}
            emissive={accent}
            emissiveIntensity={0.35 + pulse * 0.3}
          />
        </mesh>
        <GlowOrb position={[0, 0, 0]} radius={0.15} color={accentHot} hot="#FFFFFF" pulse={pulse} />
        <mesh rotation={[Math.PI / 2 + 0.4, frame * 0.022, 0.2]}>
          <torusGeometry args={[0.66, 0.012, 8, 64]} />
          <meshBasicMaterial color={accentHot} transparent opacity={0.55} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
        <mesh rotation={[Math.PI / 2 - 0.4, 0.3, -frame * 0.018]}>
          <torusGeometry args={[0.84, 0.01, 8, 64]} />
          <meshBasicMaterial color={accent2} transparent opacity={0.42} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
        {/* 盒体 8 个角点约束节点 */}
        {CORNERS.map((c, i) => (
          <mesh key={i} position={c}>
            <sphereGeometry args={[0.055, 14, 10]} />
            <meshStandardMaterial
              color={i % 2 === 0 ? accentHot : accent2}
              emissive={i % 2 === 0 ? accentHot : accent2}
              emissiveIntensity={0.9 + 0.6 * Math.sin(frame * 0.14 + i)}
              metalness={0.4}
              roughness={0.3}
            />
          </mesh>
        ))}
      </group>

      {/* 外部护栏环 */}
      {GUARD_RINGS.map((g, i) => (
        <group key={i} position={[0, 1.28, 0]} rotation={[g.rot[0] + frame * 0.006 * (i + 1), g.rot[1] + frame * 0.008, g.rot[2]]}>
          <mesh>
            <torusGeometry args={[g.r, g.tube, 8, 96]} />
            <meshBasicMaterial color={ringColors[g.color]} transparent opacity={0.62} blending={THREE.AdditiveBlending} depthWrite={false} />
          </mesh>
        </group>
      ))}
      <PulseRing position={[0, 1.28, 0]} rotation={[Math.PI / 2, 0, 0]} radius={1.15} t={(frame % 56) / 56} color={accentHot} />

      {/* 输出审查扫描面 */}
      <mesh position={[scanX, 1.28, 0]}>
        <boxGeometry args={[0.03, 1.62, 1.62]} />
        <meshBasicMaterial color={accent2} transparent opacity={0.22} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      <mesh position={[scanX, 1.28, 0]}>
        <boxGeometry args={[0.05, 0.04, 1.66]} />
        <meshBasicMaterial color={accentHot} transparent opacity={0.95} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>

      {/* 价值天平 */}
      <group position={[0, 0, 0.55]}>
        <mesh position={[0, 0.1, 0]} castShadow>
          <cylinderGeometry args={[0.34, 0.4, 0.12, 32]} />
          <meshPhysicalMaterial color="#232E42" metalness={0.94} roughness={0.28} clearcoat={0.4} envMapIntensity={1.7} />
        </mesh>
        <mesh position={[0, 0.42, 0]} castShadow>
          <cylinderGeometry args={[0.032, 0.032, 0.56, 16]} />
          <meshPhysicalMaterial color="#C9A25E" metalness={0.96} roughness={0.24} envMapIntensity={1.8} />
        </mesh>
        <group position={[0, 0.7, 0]} rotation={[0, 0, tilt]}>
          <mesh castShadow>
            <boxGeometry args={[beamLen, 0.045, 0.055]} />
            <meshPhysicalMaterial color="#C9A25E" metalness={0.96} roughness={0.24} clearcoat={0.4} envMapIntensity={1.8} />
          </mesh>
          <mesh position={[-beamLen / 2, 0, 0]}>
            <sphereGeometry args={[0.1, 20, 14]} />
            <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={1.7} metalness={0.35} roughness={0.28} />
          </mesh>
          <mesh position={[beamLen / 2, 0, 0]}>
            <sphereGeometry args={[0.1, 20, 14]} />
            <meshStandardMaterial color={accentHot} emissive={accentHot} emissiveIntensity={1.7} metalness={0.35} roughness={0.28} />
          </mesh>
          <mesh position={[0, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.11, 0.018, 8, 32]} />
            <meshBasicMaterial color="#FFFFFF" transparent opacity={0.8} blending={THREE.AdditiveBlending} depthWrite={false} />
          </mesh>
        </group>
      </group>

      <Beam from={[0, 3.35, 0]} to={[0, 2.05, 0]} rTop={0.12} rBottom={0.72} color={accent} opacity={0.1} segments={20} />
      <Stream frame={frame} from={[0, 3.25, 0]} to={[0, 2.1, 0]} count={22} color={accentHot} speed={0.026} spread={0.24} size={0.038} arc={0.14} opacity={0.9} />
      <Dust frame={frame} count={70} radius={2.6} color={accentHot} opacity={0.5} />
    </ThreeStage>
  );
};

/* ------------------------------------------------------------------ */
/* 27 · AI 数字人：全息主播、口型驱动与环形声波                         */
/* ------------------------------------------------------------------ */

const TORSO_GEOM = new RoundedBoxGeometry(0.95, 0.62, 0.4, 4, 0.14);
const ARM_GEOM = new RoundedBoxGeometry(0.22, 0.52, 0.22, 3, 0.08);
const BARS = Array.from({ length: 40 }, (_, i) => i);

export const DigitalHumanScene: React.FC<SceneProps> = ({ frame, dur, v, accent, accentHot, accent2, shot }) => {
  const p = progress(frame, 0, dur);
  const cam = shotCam(shot, p, { r: 7.6, h: 2.0, look: [0, 1.35, 0], fov: 43 });
  const pbr = usePbr();
  const pulse = 0.5 + 0.5 * Math.sin(frame * 0.12);
  const mouth = 0.5 + 1.9 * Math.abs(Math.sin(frame * 0.31 + Math.sin(frame * 0.09) * 1.5));
  const beat = 0.24 + (v % 3) * 0.02;

  return (
    <ThreeStage {...SIZE} dpr={1.5} bg={BG} fog={[11, 32]} env={0.32} shadows filmic exposure={1.07} cam={cam}>
      <StudioLights keyIntensity={1.85} rimColor={accent} rimIntensity={26} fillColor={accent2} />
      <CinemaEnv intensity={0.52} />
      <StageFloor y={-0.08} size={28} color="#05070F" />

      {/* 全息底座与光锥 */}
      <mesh position={[0, 0.07, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.95, 1.05, 0.14, 48]} />
        <meshPhysicalMaterial color="#1A2436" metalness={0.94} roughness={0.28} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.3, 0.3)} clearcoat={0.4} envMapIntensity={1.7} />
      </mesh>
      <mesh position={[0, 0.16, 0]} rotation={[0.02, frame * 0.02, 0]}>
        <torusGeometry args={[0.96, 0.022, 8, 72]} />
        <meshBasicMaterial color={accent} transparent opacity={0.7 + pulse * 0.2} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      <mesh position={[0, 0.2, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.08, 0.014, 8, 72]} />
        <meshBasicMaterial color={accent2} transparent opacity={0.45} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      <Beam from={[0, 0.16, 0]} to={[0, 3.0, 0]} rTop={0.42} rBottom={1.16} color={accent} opacity={0.075} segments={26} />

      {/* 虚拟人半身 */}
      <group position={[0, 0, 0]}>
        <mesh geometry={TORSO_GEOM} position={[0, 1.16, 0]} castShadow>
          <meshPhysicalMaterial
            color="#CFEAFF"
            transmission={0.45}
            thickness={0.4}
            ior={1.4}
            roughness={0.14}
            metalness={0.1}
            clearcoat={1}
            clearcoatRoughness={0.08}
            envMapIntensity={1.5}
            emissive={accent}
            emissiveIntensity={0.24}
            transparent
            opacity={0.72}
          />
        </mesh>
        <mesh geometry={TORSO_GEOM} position={[0, 1.16, 0]}>
          <meshBasicMaterial color={accent} wireframe transparent opacity={0.14} />
        </mesh>
        {[-1, 1].map((s) => (
          <mesh key={s} geometry={ARM_GEOM} position={[s * 0.62, 1.1, 0]} rotation={[0, 0, s * 0.14]}>
            <meshPhysicalMaterial
              color="#BFD8FF"
              transmission={0.4}
              thickness={0.3}
              roughness={0.16}
              clearcoat={1}
              envMapIntensity={1.4}
              emissive={accent}
              emissiveIntensity={0.2}
              transparent
              opacity={0.68}
            />
          </mesh>
        ))}
        <mesh position={[0, 1.55, 0]}>
          <cylinderGeometry args={[0.1, 0.12, 0.16, 20]} />
          <meshPhysicalMaterial color="#CFEAFF" transmission={0.4} roughness={0.18} emissive={accent} emissiveIntensity={0.2} transparent opacity={0.7} />
        </mesh>
        {/* 头部 */}
        <group position={[0, 1.88, 0]}>
          <mesh castShadow>
            <sphereGeometry args={[0.34, 36, 26]} />
            <meshPhysicalMaterial
              color="#E6F4FF"
              transmission={0.55}
              thickness={0.35}
              ior={1.42}
              roughness={0.1}
              clearcoat={1}
              clearcoatRoughness={0.06}
              envMapIntensity={1.5}
              emissive={accent}
              emissiveIntensity={0.22}
              transparent
              opacity={0.78}
            />
          </mesh>
          <mesh>
            <sphereGeometry args={[0.35, 28, 18]} />
            <meshBasicMaterial color={accent} wireframe transparent opacity={0.18} />
          </mesh>
          {/* 眼睛 */}
          {[-1, 1].map((s) => (
            <mesh key={s} position={[s * 0.12, 0.05, 0.325]}>
              <boxGeometry args={[0.085, 0.03, 0.02]} />
              <meshBasicMaterial color={accentHot} transparent opacity={0.95} />
            </mesh>
          ))}
          {/* 口型随语速张合 */}
          <mesh position={[0, -0.1, 0.32]} scale={[1, mouth, 1]}>
            <boxGeometry args={[0.14, 0.045, 0.022]} />
            <meshBasicMaterial color={accentHot} transparent opacity={0.92} />
          </mesh>
          <mesh rotation={[0.42, frame * 0.02, 0]}>
            <torusGeometry args={[0.46, 0.015, 8, 64]} />
            <meshBasicMaterial color={accent2} transparent opacity={0.6} blending={THREE.AdditiveBlending} depthWrite={false} />
          </mesh>
        </group>
        {/* 腰部数据环 */}
        <group position={[0, 0.92, 0]} rotation={[0, frame * 0.02, 0.12]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.56, 0.016, 8, 64]} />
            <meshBasicMaterial color={accent} transparent opacity={0.6} blending={THREE.AdditiveBlending} depthWrite={false} />
          </mesh>
        </group>
        <group position={[0, 0.78, 0]} rotation={[0, -frame * 0.016, -0.16]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.74, 0.012, 8, 64]} />
            <meshBasicMaterial color={accent2} transparent opacity={0.45} blending={THREE.AdditiveBlending} depthWrite={false} />
          </mesh>
        </group>
      </group>

      {/* 环形声波柱 */}
      {BARS.map((i) => {
        const a = (i / BARS.length) * Math.PI * 2 + frame * 0.004;
        const h = 0.12 + (0.5 + 0.5 * Math.sin(frame * beat * 1.1 + i * 1.7)) * 0.52 * (0.65 + 0.35 * Math.sin(i * 0.8 + frame * 0.03));
        const r = 1.48;
        return (
          <mesh key={i} position={[Math.cos(a) * r, 0.42 + h / 2, Math.sin(a) * r]}>
            <boxGeometry args={[0.045, h, 0.045]} />
            <meshBasicMaterial
              color={i % 5 === 0 ? accentHot : i % 3 === 0 ? accent2 : accent}
              transparent
              opacity={0.78}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
        );
      })}

      {/* 上升的互动礼物粒子 */}
      {Array.from({ length: 12 }, (_, k) => {
        const t = (frame * 0.0045 + k / 12) % 1;
        const a = k * 2.4 + t * 1.2;
        const r = 0.95 + (k % 3) * 0.3;
        const s = Math.max(0.001, Math.sin(t * Math.PI)) * 0.09;
        return (
          <mesh key={k} position={[Math.cos(a) * r, 0.7 + t * 2.6, Math.sin(a) * r]} rotation={[frame * 0.04 + k, frame * 0.05, 0]} scale={s}>
            <octahedronGeometry args={[1, 0]} />
            <meshStandardMaterial
              color={k % 3 === 0 ? accentHot : k % 3 === 1 ? accent2 : "#FF8AD8"}
              emissive={k % 3 === 0 ? accentHot : k % 3 === 1 ? accent2 : "#FF8AD8"}
              emissiveIntensity={1.5}
              metalness={0.35}
              roughness={0.28}
            />
          </mesh>
        );
      })}

      <PulseRing position={[0, 0.12, 0]} radius={1.3} t={(frame % 56) / 56} color={accent} />
      <Dust frame={frame} count={70} radius={2.6} color={accentHot} opacity={0.5} />
    </ThreeStage>
  );
};

/* ------------------------------------------------------------------ */
/* 28 · AI 教育：全息书本、向上生长的知识图谱与漂浮几何                  */
/* ------------------------------------------------------------------ */

const PAGE_GEOM = new RoundedBoxGeometry(0.92, 1.2, 0.035, 3, 0.04);
const FLOAT_SHAPES = [
  new THREE.BoxGeometry(0.24, 0.24, 0.24),
  new THREE.TetrahedronGeometry(0.19),
  new THREE.OctahedronGeometry(0.18),
  new THREE.DodecahedronGeometry(0.17),
  new THREE.IcosahedronGeometry(0.18),
  new THREE.TorusGeometry(0.15, 0.05, 8, 22),
  new THREE.ConeGeometry(0.16, 0.27, 6),
  new THREE.SphereGeometry(0.16, 10, 8),
];
const PAGE_BARS = Array.from({ length: 5 }, (_, i) => ({
  y: 0.38 - i * 0.17,
  w: i === 0 ? 0.5 : 0.36 + rand(i * 3.3) * 0.26,
}));

type GNode = { pos: [number, number, number]; layer: number };
const GRAPH_NODES: GNode[] = [{ pos: [0, 1.5, 0], layer: 0 }];
const GRAPH_EDGES: [number, number][] = [];
(() => {
  const l1 = [-0.72, 0, 0.72];
  l1.forEach((x, i) => {
    GRAPH_NODES.push({ pos: [x, 1.98, i === 1 ? 0.1 : -0.05], layer: 1 });
    GRAPH_EDGES.push([0, GRAPH_NODES.length - 1]);
  });
  const l2x = [-1.28, -0.72, -0.2, 0.26, 0.78, 1.26];
  l2x.forEach((x, i) => {
    GRAPH_NODES.push({ pos: [x, 2.54 + (i % 2) * 0.1, (i % 3 - 1) * 0.14], layer: 2 });
    const parent = 1 + Math.min(2, Math.floor(i / 2));
    GRAPH_EDGES.push([parent, GRAPH_NODES.length - 1]);
  });
  const l3 = [-0.9, -0.42, 0.16, 0.62, 1.02];
  l3.forEach((x, i) => {
    GRAPH_NODES.push({ pos: [x, 3.02 + (i % 2) * 0.08, (1 - i % 3) * 0.12], layer: 3 });
    GRAPH_EDGES.push([4 + Math.min(5, i + 1), GRAPH_NODES.length - 1]);
  });
})();
const GRAPH_LINE_GEO = (() => {
  const arr = new Float32Array(GRAPH_EDGES.length * 6);
  GRAPH_EDGES.forEach(([a, b], i) => {
    arr.set(GRAPH_NODES[a].pos, i * 6);
    arr.set(GRAPH_NODES[b].pos, i * 6 + 3);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(arr, 3));
  return g;
})();

export const EducationScene: React.FC<SceneProps> = ({ frame, dur, accent, accentHot, accent2, shot }) => {
  const p = progress(frame, 0, dur);
  const cam = shotCam(shot, p, { r: 7.9, h: 2.4, look: [0, 1.42, 0], fov: 43 });
  const pulse = 0.5 + 0.5 * Math.sin(frame * 0.11);
  const nodeColors = [accentHot, accent, accentHot, accent2];

  return (
    <ThreeStage {...SIZE} dpr={1.5} bg={BG} fog={[11, 32]} env={0.32} shadows filmic exposure={1.06} cam={cam}>
      <StudioLights keyIntensity={1.85} rimColor={accent} rimIntensity={26} fillColor={accent2} />
      <CinemaEnv intensity={0.52} />
      <StageFloor y={-0.1} size={28} color="#05070F" />

      {/* 打开的全息书本 */}
      <group position={[0, 0.82, 0.2]} rotation={[-0.88 + Math.sin(frame * 0.01) * 0.04, 0, 0]}>
        {[-1, 1].map((s) => (
          <group key={s} position={[s * 0.45, 0, 0]} rotation={[0, s * 0.24, 0]}>
            <mesh geometry={PAGE_GEOM} castShadow>
              <meshPhysicalMaterial
                color="#CFE8FF"
                transmission={0.42}
                thickness={0.3}
                ior={1.4}
                roughness={0.12}
                clearcoat={1}
                clearcoatRoughness={0.08}
                envMapIntensity={1.5}
                emissive={accent}
                emissiveIntensity={0.24 + pulse * 0.08}
                transparent
                opacity={0.76}
              />
            </mesh>
            <mesh position={[0, 0.54, 0.026]}>
              <boxGeometry args={[0.7, 0.05, 0.01]} />
              <meshBasicMaterial color={accentHot} transparent opacity={0.9} />
            </mesh>
            {PAGE_BARS.map((b, bi) => (
              <mesh key={bi} position={[-0.34 + b.w / 2, b.y - 0.08, 0.026]}>
                <boxGeometry args={[b.w, 0.034, 0.01]} />
                <meshBasicMaterial color={bi % 2 === 0 ? accent : accent2} transparent opacity={0.6} />
              </mesh>
            ))}
          </group>
        ))}
        <mesh position={[0, 0, -0.03]}>
          <cylinderGeometry args={[0.045, 0.045, 1.24, 16]} />
          <meshPhysicalMaterial color="#C9A25E" metalness={0.96} roughness={0.24} clearcoat={0.4} envMapIntensity={1.8} />
        </mesh>
      </group>

      {/* 知识图谱：逐层点亮 */}
      <lineSegments geometry={GRAPH_LINE_GEO}>
        <lineBasicMaterial color={accent} transparent opacity={0.4} blending={THREE.AdditiveBlending} depthWrite={false} />
      </lineSegments>
      {GRAPH_NODES.map((n, i) => {
        const glow = 0.45 + 0.55 * Math.max(0, Math.sin(frame * 0.07 - n.layer * 0.8 + i * 0.2));
        return (
          <mesh key={i} position={n.pos}>
            <sphereGeometry args={[0.055 + n.layer * 0.012, 16, 12]} />
            <meshStandardMaterial
              color={nodeColors[n.layer]}
              emissive={nodeColors[n.layer]}
              emissiveIntensity={glow * 1.9}
              metalness={0.35}
              roughness={0.28}
            />
          </mesh>
        );
      })}
      <group position={[0, 3.28, 0]}>
        <GlowOrb position={[0, 0, 0]} radius={0.14} color={accentHot} hot="#FFFFFF" pulse={pulse} />
        <mesh rotation={[Math.PI / 2 + Math.sin(frame * 0.02) * 0.2, frame * 0.03, 0]}>
          <torusGeometry args={[0.3, 0.014, 8, 56]} />
          <meshBasicMaterial color={accent2} transparent opacity={0.65} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
      </group>

      {/* 漂浮的几何知识体 */}
      {FLOAT_SHAPES.map((geo, i) => {
        const a = (i / FLOAT_SHAPES.length) * Math.PI * 2 + 0.4;
        const pos: [number, number, number] = [Math.cos(a) * 1.52, 1.08 + (i % 3) * 0.62 + Math.sin(frame * 0.03 + i) * 0.06, Math.sin(a) * 0.95 + 0.15];
        return (
          <mesh key={i} geometry={geo} position={pos} rotation={[frame * (0.012 + i * 0.001), frame * 0.016 + i, frame * 0.006]}>
            <meshBasicMaterial
              color={i % 3 === 0 ? accentHot : i % 3 === 1 ? accent2 : accent}
              wireframe
              transparent
              opacity={0.68}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
        );
      })}

      <Beam from={[0, 1.15, 0.1]} to={[0, 3.05, 0]} rTop={0.1} rBottom={0.52} color={accentHot} opacity={0.1} segments={22} />
      <Stream frame={frame} from={[0, 1.15, 0.1]} to={[0, 3.1, 0]} count={26} color={accentHot} speed={0.03} spread={0.26} size={0.036} arc={0.12} opacity={0.9} />
      <PulseRing position={[0, -0.08, 0.2]} radius={1.6} t={(frame % 60) / 60} color={accent} />
      <Dust frame={frame} count={80} radius={2.6} yTop={4.0} color={accentHot} opacity={0.5} />
    </ThreeStage>
  );
};

/* ------------------------------------------------------------------ */
/* 29 · 端到端自动驾驶：BEV 感知、网络层拱门与预测轨迹                   */
/* ------------------------------------------------------------------ */

const CAR_GEOM = new RoundedBoxGeometry(0.42, 0.17, 0.86, 3, 0.07);
const CABIN_GEOM = new RoundedBoxGeometry(0.34, 0.12, 0.4, 3, 0.05);
const OTHER_GEOM = new RoundedBoxGeometry(0.36, 0.14, 0.72, 3, 0.06);
const TRAJ_CURVE = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0.02, 0.1, 0.25),
  new THREE.Vector3(0.1, 0.1, -0.45),
  new THREE.Vector3(0.55, 0.1, -1.2),
  new THREE.Vector3(1.35, 0.1, -1.68),
  new THREE.Vector3(2.3, 0.1, -1.78),
]);
const TRAJ_TUBE = new THREE.TubeGeometry(TRAJ_CURVE, 90, 0.032, 8, false);
const ARCH_Z = [-0.5, -0.95, -1.4];
const ARCH_R = 1.05;

export const E2eScene: React.FC<SceneProps> = ({ frame, dur, v, accent, accentHot, accent2, shot }) => {
  const p = progress(frame, 0, dur);
  const cam = shotCam(shot, p, { r: 6.8, h: 2.6, look: [0.15, 0.05, -0.15], fov: 40 });
  const pulse = 0.5 + 0.5 * Math.sin(frame * 0.12);
  const archColors = [accent, accentHot, accent2];
  const speedMul = v === 2 ? 1.35 : 1;

  const archGeo = useMemo(() => {
    const arr = new Float32Array(ARCH_Z.length * 10 * 3);
    let k = 0;
    for (let a = 0; a < ARCH_Z.length; a += 1) {
      for (let j = 0; j < 10; j += 1) {
        const ang = ((frame * 0.022 * speedMul + j / 10 + a * 0.27) % 1) * Math.PI;
        arr[k] = Math.cos(ang) * ARCH_R;
        arr[k + 1] = 0.07 + Math.sin(ang) * ARCH_R;
        arr[k + 2] = ARCH_Z[a];
        k += 3;
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(arr, 3));
    return g;
  }, [frame, speedMul]);

  const trajGeo = useMemo(() => {
    const n = 9;
    const arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i += 1) {
      const t = (frame * 0.008 * speedMul + i / n) % 1;
      const pt = TRAJ_CURVE.getPointAt(t);
      arr[i * 3] = pt.x;
      arr[i * 3 + 1] = 0.14;
      arr[i * 3 + 2] = pt.z;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(arr, 3));
    return g;
  }, [frame, speedMul]);

  const others = [
    { x: 2.1 - ((frame * 0.011 * speedMul + 0.15) % 1) * 4.2, z: 0.24, rot: Math.PI / 2 },
    { x: -2.1 + ((frame * 0.013 * speedMul + 0.4) % 1) * 4.2, z: -0.24, rot: Math.PI / 2 },
    { x: -0.24, z: 2.2 - ((frame * 0.012 * speedMul + 0.25) % 1) * 4.4, rot: 0 },
    { x: 0.24, z: -2.2 + ((frame * 0.01 * speedMul + 0.55) % 1) * 4.4, rot: 0 },
  ];
  const peds = [
    { x: 1.15 - ((frame * 0.006 + 0.1) % 1) * 2.3, z: 0.6 },
    { x: -1.15 + ((frame * 0.006 + 0.55) % 1) * 2.3, z: -0.6 },
    { x: 0.62, z: -0.9 - ((frame * 0.007 + 0.3) % 1) * 1.6 },
  ];

  return (
    <ThreeStage {...SIZE} dpr={1.5} bg={BG} fog={[12, 34]} env={0.32} shadows filmic exposure={1.07} cam={cam}>
      <StudioLights keyIntensity={1.8} rimColor={accent} rimIntensity={24} fillColor={accent2} />
      <CinemaEnv intensity={0.52} />
      <StageFloor y={-0.12} size={28} color="#04070D" />

      {/* 道路 */}
      <mesh position={[0, 0.01, 0]} receiveShadow>
        <boxGeometry args={[5.8, 0.03, 0.98]} />
        <meshPhysicalMaterial color="#0B111C" metalness={0.55} roughness={0.4} clearcoat={0.25} envMapIntensity={1.2} />
      </mesh>
      <mesh position={[0, 0.012, 0]} receiveShadow>
        <boxGeometry args={[0.98, 0.03, 5.8]} />
        <meshPhysicalMaterial color="#0B111C" metalness={0.55} roughness={0.4} clearcoat={0.25} envMapIntensity={1.2} />
      </mesh>
      {/* 车道边线 */}
      {[
        [0, 0.035, 0.44, 5.6, 0.018, 0.022],
        [0, 0.035, -0.44, 5.6, 0.018, 0.022],
        [0.44, 0.035, 0, 0.022, 0.018, 5.6],
        [-0.44, 0.035, 0, 0.022, 0.018, 5.6],
      ].map((b, i) => (
        <mesh key={i} position={[b[0], b[1], b[2]]}>
          <boxGeometry args={[b[3], b[4], b[5]]} />
          <meshBasicMaterial color={accent} transparent opacity={0.5} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
      ))}
      {/* 车道虚线 */}
      {[-2.1, -1.3, -0.5, 0.9, 1.7, 2.5].map((x, i) => (
        <mesh key={`dx${i}`} position={[x, 0.035, 0]}>
          <boxGeometry args={[0.34, 0.016, 0.02]} />
          <meshBasicMaterial color={accentHot} transparent opacity={0.42} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
      ))}
      {[-2.1, -1.3, 0.9, 1.7, 2.5].map((z, i) => (
        <mesh key={`dz${i}`} position={[0, 0.035, z]}>
          <boxGeometry args={[0.02, 0.016, 0.34]} />
          <meshBasicMaterial color={accentHot} transparent opacity={0.42} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
      ))}

      {/* BEV 感知圈 */}
      <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[2.7, 64]} />
        <meshBasicMaterial color={accent} transparent opacity={0.045} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      {[1.0, 1.7, 2.4].map((r, i) => (
        <mesh key={i} position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <torusGeometry args={[r, 0.012, 6, 80]} />
          <meshBasicMaterial color={i === 1 ? accent2 : accent} transparent opacity={0.4} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
      ))}
      <group rotation={[0, frame * 0.06, 0]}>
        <mesh position={[0, 0.06, 1.15]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.04, 2.3]} />
          <meshBasicMaterial color={accentHot} transparent opacity={0.5} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} />
        </mesh>
      </group>

      {/* 神经网络拱门层 */}
      {ARCH_Z.map((z, i) => (
        <group key={i} position={[0, 0.06, z]}>
          <mesh>
            <torusGeometry args={[ARCH_R, 0.024, 8, 56, Math.PI]} />
            <meshBasicMaterial color={archColors[i]} transparent opacity={0.75} blending={THREE.AdditiveBlending} depthWrite={false} />
          </mesh>
          {[-1, 1].map((s) => (
            <mesh key={s} position={[s * ARCH_R, 0.28, 0]}>
              <cylinderGeometry args={[0.022, 0.03, 0.56, 10]} />
              <meshPhysicalMaterial color="#2C394E" metalness={0.92} roughness={0.3} emissive={archColors[i]} emissiveIntensity={0.35} envMapIntensity={1.6} />
            </mesh>
          ))}
        </group>
      ))}
      <points geometry={archGeo} frustumCulled={false}>
        <pointsMaterial color="#FFFFFF" size={0.085} sizeAttenuation transparent opacity={0.95} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </points>

      {/* 预测行驶轨迹 */}
      <mesh geometry={TRAJ_TUBE}>
        <meshBasicMaterial color={accentHot} transparent opacity={0.8} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      <points geometry={trajGeo} frustumCulled={false}>
        <pointsMaterial color="#FFFFFF" size={0.13} sizeAttenuation transparent opacity={0.98} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </points>

      {/* 自车 */}
      <group position={[0, 0.17, 0.42]}>
        <mesh geometry={CAR_GEOM} castShadow>
          <meshPhysicalMaterial color="#E8EFF8" metalness={0.6} roughness={0.22} clearcoat={1} clearcoatRoughness={0.06} envMapIntensity={1.8} />
        </mesh>
        <mesh geometry={CABIN_GEOM} position={[0, 0.13, -0.02]}>
          <meshPhysicalMaterial color="#0B1524" metalness={0.7} roughness={0.12} clearcoat={1} envMapIntensity={1.9} />
        </mesh>
        <mesh position={[0, 0.02, -0.44]}>
          <boxGeometry args={[0.3, 0.035, 0.02]} />
          <meshBasicMaterial color={accentHot} transparent opacity={0.95} />
        </mesh>
        <mesh position={[0, 0.02, 0.44]}>
          <boxGeometry args={[0.28, 0.03, 0.02]} />
          <meshBasicMaterial color={accent2} transparent opacity={0.8} />
        </mesh>
      </group>
      <PulseRing position={[0, 0.06, 0.42]} radius={0.85} t={(frame % 44) / 44} color={accent} />
      <PulseRing position={[0, 0.06, 0.42]} radius={0.85} t={((frame + 22) % 44) / 44} color={accentHot} />

      {/* 其他车辆 */}
      {others.map((c, i) => (
        <group key={i} position={[c.x, 0.14, c.z]} rotation={[0, c.rot, 0]}>
          <mesh geometry={OTHER_GEOM} castShadow>
            <meshPhysicalMaterial color="#7E93AE" metalness={0.8} roughness={0.26} clearcoat={0.6} envMapIntensity={1.7} emissive={accent2} emissiveIntensity={0.16} />
          </mesh>
          <mesh position={[0, 0.11, 0]}>
            <boxGeometry args={[0.28, 0.06, 0.4]} />
            <meshPhysicalMaterial color="#0B1524" metalness={0.7} roughness={0.14} clearcoat={1} envMapIntensity={1.8} />
          </mesh>
          <mesh position={[0, 0, i < 2 ? (c.x > 0 ? -0.37 : 0.37) : c.z > 0 ? -0.37 : 0.37]}>
            <boxGeometry args={[0.26, 0.03, 0.02]} />
            <meshBasicMaterial color={accent2} transparent opacity={0.85} />
          </mesh>
        </group>
      ))}

      {/* 行人 */}
      {peds.map((pd, i) => (
        <group key={i} position={[pd.x, 0.1, pd.z]}>
          <mesh>
            <capsuleGeometry args={[0.06, 0.16, 4, 10]} />
            <meshStandardMaterial color={accentHot} emissive={accent2} emissiveIntensity={0.9} metalness={0.3} roughness={0.35} />
          </mesh>
          <PulseRing position={[0, -0.02, 0]} radius={0.3} t={(frame % 40) / 40} color={accent2} />
        </group>
      ))}

      <Dust frame={frame} count={60} radius={2.8} yTop={2.6} color={accentHot} opacity={0.42} />
      <GlowOrb position={[0, 2.9, -0.6]} radius={0.07} color={accent} hot={accentHot} pulse={pulse} />
    </ThreeStage>
  );
};

/* ------------------------------------------------------------------ */
/* 30 · 可回收火箭：助推器垂直降落回收船，栅格翼与着陆腿展开             */
/* ------------------------------------------------------------------ */

const DECK_GEOM = new RoundedBoxGeometry(2.4, 0.16, 1.7, 3, 0.05);
const HULL_GEOM = new RoundedBoxGeometry(2.85, 0.3, 1.92, 3, 0.1);
const FIN_GEOM = new THREE.BoxGeometry(0.28, 0.24, 0.036);
const TERMINAL_LIGHT = Array.from({ length: 4 }, (_, i) => ({
  x: i < 2 ? -1.05 : 1.05,
  z: i % 2 === 0 ? -0.72 : 0.72,
}));

export const RocketScene: React.FC<SceneProps> = ({ frame, dur, accent, accentHot, accent2, shot }) => {
  const p = progress(frame, 0, dur);
  const cam = shotCam(shot, p, { r: 8.1, h: 2.5, look: [0, 1.65, 0], fov: 44 });
  const pbr = usePbr();
  const pulse = 0.5 + 0.5 * Math.sin(frame * 0.12);
  const landing = progress(frame, 0, dur * 0.8);
  const drop = (1 - landing) * 1.15;
  const throttle = 0.7 + 0.3 * Math.pow(Math.sin(frame * 0.24), 2);
  const tiltX = Math.sin(frame * 0.03) * 0.028;
  const tiltZ = Math.cos(frame * 0.026) * 0.032;

  return (
    <ThreeStage {...SIZE} dpr={1.5} bg="#030812" fog={[13, 36]} env={0.34} shadows filmic exposure={1.08} cam={cam}>
      <StudioLights keyIntensity={1.75} rimColor={accent} rimIntensity={26} fillColor={accent2} />
      <CinemaEnv intensity={0.52} />
      {/* 海面 */}
      <mesh position={[0, -0.06, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[44, 44]} />
        <meshPhysicalMaterial color="#051222" metalness={0.82} roughness={0.26} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.5, 0.5)} envMapIntensity={1.6} />
      </mesh>

      {/* 回收船 */}
      <mesh geometry={HULL_GEOM} position={[0, -0.02, 0]} castShadow>
        <meshPhysicalMaterial color="#0C1420" metalness={0.82} roughness={0.34} clearcoat={0.3} envMapIntensity={1.5} />
      </mesh>
      <mesh geometry={DECK_GEOM} position={[0, 0.1, 0]} castShadow receiveShadow>
        <meshPhysicalMaterial color="#1D293D" metalness={0.86} roughness={0.32} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.3, 0.3)} clearcoat={0.4} envMapIntensity={1.6} />
      </mesh>
      {/* 甲板发光边框与着陆标记 */}
      {[
        [0, 0.19, 0.82, 2.35, 0.014, 0.03],
        [0, 0.19, -0.82, 2.35, 0.014, 0.03],
        [1.15, 0.19, 0, 0.03, 0.014, 1.62],
        [-1.15, 0.19, 0, 0.03, 0.014, 1.62],
      ].map((b, i) => (
        <mesh key={i} position={[b[0], b[1], b[2]]}>
          <boxGeometry args={[b[3], b[4], b[5]]} />
          <meshBasicMaterial color={accent} transparent opacity={0.65} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
      ))}
      <mesh position={[0, 0.195, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.62, 0.035, 8, 64]} />
        <meshBasicMaterial color={accentHot} transparent opacity={0.88} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      <mesh position={[0, 0.195, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.3, 0.022, 8, 48]} />
        <meshBasicMaterial color={accent2} transparent opacity={0.7} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      {TERMINAL_LIGHT.map((t, i) => (
        <mesh key={i} position={[t.x, 0.24, t.z]}>
          <sphereGeometry args={[0.055, 14, 10]} />
          <meshStandardMaterial color={accentHot} emissive={accentHot} emissiveIntensity={1.4 + 0.8 * Math.sin(frame * 0.18 + i)} metalness={0.3} roughness={0.3} />
        </mesh>
      ))}
      <PulseRing position={[0, 0.2, 0]} radius={0.7} t={(frame % 50) / 50} color={accentHot} />
      <PulseRing position={[0, 0.2, 0]} radius={1.05} t={((frame + 25) % 50) / 50} color={accent} />
      <PulseRing position={[0, -0.03, 0]} radius={2.3} t={(frame % 70) / 70} color={accent} />

      {/* 助推器与火箭 */}
      <group position={[0, 0.22 + drop, 0]} rotation={[tiltX, 0, tiltZ]}>
        {/* 底部发动机段与 4 个喷口 */}
        <mesh position={[0, 0.1, 0]} castShadow>
          <cylinderGeometry args={[0.3, 0.3, 0.2, 32]} />
          <meshPhysicalMaterial color="#20262F" metalness={0.95} roughness={0.26} normalMap={pbr.aluN} normalScale={new THREE.Vector2(0.3, 0.3)} clearcoat={0.4} envMapIntensity={1.75} />
        </mesh>
        {[0, 1, 2, 3].map((i) => {
          const a = i * (Math.PI / 2) + Math.PI / 4;
          return (
            <mesh key={i} position={[Math.cos(a) * 0.15, -0.05, Math.sin(a) * 0.15]} castShadow>
              <cylinderGeometry args={[0.06, 0.1, 0.2, 16, 1, true]} />
              <meshPhysicalMaterial color="#3A4150" metalness={0.96} roughness={0.24} side={THREE.DoubleSide} envMapIntensity={1.8} />
            </mesh>
          );
        })}
        {/* 尾焰 */}
        <Beam from={[0, 0.02, 0]} to={[0, -0.95 * throttle, 0]} rTop={0.26} rBottom={0.58} color="#FF7A3C" opacity={0.32} segments={20} />
        <Beam from={[0, 0.02, 0]} to={[0, -0.66 * throttle, 0]} rTop={0.17} rBottom={0.26} color="#FFE0A8" opacity={0.46} segments={18} />
        <Beam from={[0, 0.02, 0]} to={[0, -0.42 * throttle, 0]} rTop={0.1} rBottom={0.14} color="#8FC8FF" opacity={0.55} segments={16} />
        <Stream frame={frame} from={[0, -0.06, 0]} to={[0, -1.25 * throttle, 0]} count={40} color="#FFD9A0" speed={0.06} spread={0.34} size={0.055} arc={0.08} opacity={0.9} />

        {/* 一级箭体 */}
        <mesh position={[0, 1.5, 0]} castShadow>
          <cylinderGeometry args={[0.3, 0.3, 2.55, 36]} />
          <meshPhysicalMaterial
            color="#EEF3FA"
            metalness={0.42}
            roughness={0.25}
            clearcoat={0.85}
            clearcoatRoughness={0.06}
            normalMap={pbr.plasticN}
            normalScale={new THREE.Vector2(0.16, 0.16)}
            envMapIntensity={1.65}
          />
        </mesh>
        {/* 黑色碳纤维环带与金属箍 */}
        <mesh position={[0, 2.56, 0]} castShadow>
          <cylinderGeometry args={[0.306, 0.306, 0.24, 36]} />
          <meshPhysicalMaterial color="#0A0E15" metalness={0.7} roughness={0.3} clearcoat={0.5} envMapIntensity={1.6} />
        </mesh>
        <mesh position={[0, 0.34, 0]}>
          <cylinderGeometry args={[0.306, 0.306, 0.14, 36]} />
          <meshPhysicalMaterial color="#0A0E15" metalness={0.7} roughness={0.3} clearcoat={0.5} envMapIntensity={1.6} />
        </mesh>
        {[0.62, 1.5, 2.3].map((y, i) => (
          <mesh key={i} position={[0, y, 0]}>
            <cylinderGeometry args={[0.307, 0.307, 0.035, 36]} />
            <meshPhysicalMaterial color="#C9A25E" metalness={0.96} roughness={0.24} envMapIntensity={1.9} />
          </mesh>
        ))}
        {/* 箭体发光标识条 */}
        <mesh position={[0, 1.65, 0.304]}>
          <boxGeometry args={[0.05, 0.9, 0.012]} />
          <meshBasicMaterial color={accent} transparent opacity={0.75} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>

        {/* 二级 */}
        <mesh position={[0, 3.05, 0]} castShadow>
          <cylinderGeometry args={[0.3, 0.3, 0.74, 36]} />
          <meshPhysicalMaterial color="#EEF3FA" metalness={0.42} roughness={0.25} clearcoat={0.85} clearcoatRoughness={0.06} envMapIntensity={1.65} />
        </mesh>
        {/* 整流罩 */}
        <mesh position={[0, 3.74, 0]} castShadow>
          <cylinderGeometry args={[0.31, 0.31, 0.5, 36]} />
          <meshPhysicalMaterial color="#EEF3FA" metalness={0.42} roughness={0.25} clearcoat={0.85} clearcoatRoughness={0.06} envMapIntensity={1.65} />
        </mesh>
        <mesh position={[0, 4.27, 0]} castShadow>
          <coneGeometry args={[0.31, 0.62, 36]} />
          <meshPhysicalMaterial color="#EEF3FA" metalness={0.42} roughness={0.25} clearcoat={0.85} clearcoatRoughness={0.06} envMapIntensity={1.65} />
        </mesh>

        {/* 4 片栅格翼 */}
        {[0, 1, 2, 3].map((k) => (
          <group key={k} rotation={[0, k * (Math.PI / 2) + Math.PI / 4, 0]}>
            <mesh geometry={FIN_GEOM} position={[0, 2.94, 0.43]} rotation={[0.18, 0, 0]} castShadow>
              <meshPhysicalMaterial color="#222A36" metalness={0.92} roughness={0.28} clearcoat={0.4} envMapIntensity={1.75} emissive={accent} emissiveIntensity={0.2} />
            </mesh>
            <mesh position={[0, 2.94, 0.43]} rotation={[0.18, 0, 0]}>
              <boxGeometry args={[0.29, 0.25, 0.042]} />
              <meshBasicMaterial color={accentHot} wireframe transparent opacity={0.65} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
          </group>
        ))}

        {/* 4 条着陆腿 */}
        {[0, 1, 2, 3].map((k) => (
          <group key={k} rotation={[0, k * (Math.PI / 2) + Math.PI / 4, 0]}>
            <mesh position={[0, 0.24, 0.5]} rotation={[2.32, 0, 0]} castShadow>
              <cylinderGeometry args={[0.034, 0.045, 0.7, 12]} />
              <meshPhysicalMaterial color="#3A4354" metalness={0.94} roughness={0.26} clearcoat={0.4} envMapIntensity={1.75} />
            </mesh>
            <mesh position={[0, 0.05, 0.73]} castShadow>
              <cylinderGeometry args={[0.1, 0.11, 0.04, 20]} />
              <meshPhysicalMaterial color="#2B3445" metalness={0.94} roughness={0.26} envMapIntensity={1.75} emissive={accent} emissiveIntensity={0.25} />
            </mesh>
            <mesh position={[0, 0.42, 0.3]} rotation={[0.3, 0, 0]}>
              <boxGeometry args={[0.05, 0.42, 0.03]} />
              <meshPhysicalMaterial color="#3A4354" metalness={0.94} roughness={0.26} envMapIntensity={1.75} />
            </mesh>
          </group>
        ))}
      </group>

      <Dust frame={frame} count={90} radius={6} yTop={6} yBottom={0.6} color="#CFE4FF" speed={0.002} size={0.035} opacity={0.55} />
      <GlowOrb position={[0, 1.2, 1.9]} radius={0.05} color={accentHot} hot="#FFFFFF" pulse={pulse} />
    </ThreeStage>
  );
};
