import React, { useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { SH, SW, progress, rand, smooth } from "../gpu/cinematic/theme";
import { StageFloor, StudioLights, ThreeStage } from "../gpu/cinematic/three";
import { CinemaEnv } from "../lithography/shorts/ShortsShots";
import { ArcTube, Beam, Dust, GlowOrb, PulseRing, Stream, shotCam, usePbr, type SceneProps } from "./common";

const W = SW;
const H = SH;
const BG = "#04060E";
const SIZE = { width: W, height: H };

const CAR_BODY_GEOM = new RoundedBoxGeometry(2.35, 0.46, 1.08, 3, 0.17);
const CAR_CABIN_GEOM = new RoundedBoxGeometry(1.12, 0.4, 0.92, 3, 0.16);
const COLD_PLATE_GEOM = new RoundedBoxGeometry(1.15, 0.11, 0.82, 2, 0.03);

/* ------------------------------------------------------------------ */
/* 05 · HBM：垂直堆叠、TSV 与超宽总线                                    */
/* ------------------------------------------------------------------ */

const HBM_LAYERS = 12;
const HBM_BUS_LANES = 28;

const BusFlow: React.FC<{ frame: number; color: string; hot: string; speed: number }> = ({ frame, color, hot, speed }) => {
  const perLane = 8;
  const geometry = useMemo(() => {
    const n = HBM_BUS_LANES * perLane;
    const pos = new Float32Array(n * 3);
    const col = new Float32Array(n * 3);
    const cA = new THREE.Color(color);
    const cB = new THREE.Color(hot);
    const tmp = new THREE.Color();
    for (let lane = 0; lane < HBM_BUS_LANES; lane += 1) {
      for (let s = 0; s < perLane; s += 1) {
        const i = lane * perLane + s;
        const t = (frame * speed + s / perLane + lane * 0.031) % 1;
        const z = -0.58 + (lane / (HBM_BUS_LANES - 1)) * 1.16;
        pos[i * 3] = -0.4 + t * 0.76;
        pos[i * 3 + 1] = -0.32 + Math.sin(t * Math.PI) * 0.04;
        pos[i * 3 + 2] = z;
        tmp.copy(cA).lerp(cB, 0.25 + 0.65 * Math.pow(t, 1.6));
        col[i * 3] = tmp.r;
        col[i * 3 + 1] = tmp.g;
        col[i * 3 + 2] = tmp.b;
      }
    }
    const buffer = new THREE.BufferGeometry();
    buffer.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    buffer.setAttribute("color", new THREE.BufferAttribute(col, 3));
    return buffer;
  }, [frame, color, hot, speed]);
  return (
    <points geometry={geometry}>
      <pointsMaterial size={0.042} sizeAttenuation vertexColors transparent opacity={0.95} depthWrite={false} blending={THREE.AdditiveBlending} />
    </points>
  );
};

export const HbmScene: React.FC<SceneProps> = ({ frame, dur, v, accent, accentHot, accent2, shot }) => {
  const p = progress(frame, 0, dur);
  const cam = shotCam(shot, p, { r: 9.3, h: 2.8, look: [0, 0.42, 0], fov: 42 });
  const pbr = usePbr();
  const tsvBoost = v === 1 ? 1.7 : 1;
  const busBoost = v === 2 ? 1.5 : 1;
  const waveY = ((frame * 0.075) % (HBM_LAYERS + 4)) - 2;
  const dieWave = 0.5 + 0.5 * Math.sin(frame * 0.1);

  return (
    <ThreeStage {...SIZE} dpr={1.5} bg={BG} fog={[10, 30]} env={0.3} shadows filmic exposure={1.07} cam={cam}>
      <StudioLights keyIntensity={1.85} rimColor={accent} rimIntensity={26} fillColor={accent2} />
      <StageFloor y={-0.82} size={30} color="#04060C" />
      <group rotation={[0, 0.1 + Math.sin(p * 1.3) * 0.1, 0]}>
        {/* 硅中介层底座 */}
        <mesh position={[0, -0.62, 0]} castShadow receiveShadow>
          <boxGeometry args={[4.8, 0.1, 2.35]} />
          <meshPhysicalMaterial
            color="#0A111C"
            metalness={0.92}
            roughness={0.4}
            roughnessMap={pbr.aluR}
            normalMap={pbr.aluN}
            normalScale={new THREE.Vector2(0.3, 0.3)}
            clearcoat={0.4}
            envMapIntensity={1.55}
          />
        </mesh>
        <mesh position={[0, -0.56, 0]}>
          <boxGeometry args={[4.84, 0.012, 2.39]} />
          <meshStandardMaterial color="#7A5C30" metalness={0.94} roughness={0.32} envMapIntensity={1.4} />
        </mesh>
        {Array.from({ length: 18 }, (_, i) => (
          <mesh key={i} position={[(i - 8.5) * 0.25, -0.565, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.012, 1.9]} />
            <meshBasicMaterial color={accent} transparent opacity={0.12} depthWrite={false} />
          </mesh>
        ))}

        {/* HBM 堆叠：12 层 DRAM，逐层扫描高亮 */}
        <group position={[-1.15, -0.5, 0]}>
          {Array.from({ length: HBM_LAYERS }, (_, i) => {
            const y = 0.02 + i * 0.152;
            const dist = Math.abs(i - waveY);
            const glow = Math.max(0, 1 - dist / 2.2);
            return (
              <group key={i} position={[0, y, 0]}>
                <mesh castShadow receiveShadow>
                  <boxGeometry args={[1.5, 0.1, 1.26]} />
                  <meshPhysicalMaterial
                    color="#0E1624"
                    metalness={0.94}
                    roughness={0.34}
                    roughnessMap={pbr.brushedR}
                    normalMap={pbr.brushedN}
                    normalScale={new THREE.Vector2(0.3, 0.3)}
                    clearcoat={0.35}
                    envMapIntensity={1.7}
                    emissive={accent}
                    emissiveIntensity={0.04 + glow * 0.55}
                  />
                </mesh>
                <mesh position={[0, 0.052, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                  <planeGeometry args={[1.46, 1.22]} />
                  <meshBasicMaterial color={accentHot} transparent opacity={0.03 + glow * 0.14} depthWrite={false} blending={THREE.AdditiveBlending} />
                </mesh>
              </group>
            );
          })}
          {/* TSV 硅通孔：贯穿所有层的金色垂直互连 */}
          {[-0.48, 0, 0.48].map((x) =>
            [-0.36, 0, 0.36].map((z) => {
              const shimmer = 0.6 + 0.4 * Math.sin(frame * 0.13 + x * 3 + z * 4);
              return (
                <mesh key={`${x}-${z}`} position={[x, 0.87, z]}>
                  <cylinderGeometry args={[0.032, 0.032, 1.74, 10]} />
                  <meshStandardMaterial
                    color="#F2C879"
                    metalness={0.98}
                    roughness={0.22}
                    emissive="#F6A94A"
                    emissiveIntensity={(0.35 + shimmer * 0.55) * tsvBoost}
                    envMapIntensity={1.8}
                  />
                </mesh>
              );
            }),
          )}
        </group>

        {/* GPU 裸片：与 HBM 并排，核心阵列同步闪烁 */}
        <group position={[1.3, -0.32, 0]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[1.95, 0.17, 1.5]} />
            <meshPhysicalMaterial
              color="#0B1320"
              metalness={0.95}
              roughness={0.3}
              roughnessMap={pbr.aluR}
              normalMap={pbr.aluN}
              normalScale={new THREE.Vector2(0.25, 0.25)}
              clearcoat={0.55}
              clearcoatRoughness={0.16}
              envMapIntensity={1.8}
              emissive={accent2}
              emissiveIntensity={0.04 + dieWave * 0.06}
            />
          </mesh>
          <mesh position={[0, -0.06, 0]}>
            <boxGeometry args={[1.99, 0.05, 1.54]} />
            <meshStandardMaterial color="#876532" metalness={0.93} roughness={0.33} envMapIntensity={1.5} />
          </mesh>
          <mesh position={[0, 0.088, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[1.9, 1.45]} />
            <meshStandardMaterial color="#04070D" metalness={0.9} roughness={0.36} envMapIntensity={1.3} />
          </mesh>
          {Array.from({ length: 8 * 6 }, (_, i) => {
            const c = i % 8;
            const r = Math.floor(i / 8);
            const x = (c - 3.5) * 0.225;
            const z = (r - 2.5) * 0.225;
            const k = 0.5 + 0.5 * Math.sin(c * 0.7 + r * 0.8 - frame * 0.18);
            return (
              <mesh key={i} position={[x, 0.096, z]}>
                <boxGeometry args={[0.15, 0.014, 0.15]} />
                <meshBasicMaterial
                  color={accent2}
                  transparent
                  opacity={0.18 + Math.pow(k, 2) * 0.7}
                  blending={THREE.AdditiveBlending}
                  depthWrite={false}
                />
              </mesh>
            );
          })}
        </group>

        {/* 超宽总线：28 条并行通道 + 流动粒子 */}
        {Array.from({ length: HBM_BUS_LANES }, (_, i) => {
          const z = -0.58 + (i / (HBM_BUS_LANES - 1)) * 1.16;
          const flow = 0.5 + 0.5 * Math.sin(frame * 0.16 + i * 0.5);
          return (
            <mesh key={i} position={[-0.02, -0.4, z]}>
              <boxGeometry args={[0.76, 0.012, 0.02]} />
              <meshBasicMaterial
                color={i % 3 === 0 ? accentHot : accent}
                transparent
                opacity={(0.1 + flow * 0.2) * busBoost}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
              />
            </mesh>
          );
        })}
        <BusFlow frame={frame} color={accent} hot={accentHot} speed={0.024 * busBoost} />

        <mesh position={[0, -0.52, 0]} rotation={[-Math.PI / 2, 0, frame * 0.004]}>
          <torusGeometry args={[2.82, 0.012, 8, 128]} />
          <meshBasicMaterial color={accent} transparent opacity={0.32} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
        <PulseRing position={[0, -0.5, 0]} radius={2.45} t={(frame % 66) / 66} color={accentHot} tube={0.016} />
      </group>
      <Dust frame={frame} radius={3.2} yTop={3.4} yBottom={-0.5} color={accentHot} size={0.018} opacity={0.42} />
      <CinemaEnv intensity={0.52} />
    </ThreeStage>
  );
};

/* ------------------------------------------------------------------ */
/* 06 · Quantum：金色稀释制冷机、布洛赫球与表面码                        */
/* ------------------------------------------------------------------ */

const Q_PLATES = [
  { y: 2.42, r: 1.56 },
  { y: 1.78, r: 1.34 },
  { y: 1.16, r: 1.12 },
  { y: 0.58, r: 0.9 },
  { y: 0.08, r: 0.68 },
];

const Q_RODS = Q_PLATES.slice(0, -1).map((plate, i) => {
  const next = Q_PLATES[i + 1];
  return {
    y: (plate.y + next.y) / 2,
    h: plate.y - next.y,
    r: Math.min(plate.r, next.r) * 0.8,
  };
});

export const QuantumScene: React.FC<SceneProps> = ({ frame, dur, v, accent, accentHot, accent2, shot }) => {
  const p = progress(frame, 0, dur);
  const cam = shotCam(shot, p, { r: 8.3, h: 2.5, look: [0, 0.72, 0], fov: 42 });
  const pbr = usePbr();
  const chipPulse = 0.5 + 0.5 * Math.sin(frame * 0.12);
  const linkBoost = v === 2 ? 1.6 : 1;
  const codeBoost = v === 3 ? 1.7 : 1;

  const spheres = [0, 1, 2].map((i) => {
    const ang = frame * 0.024 + (i / 3) * Math.PI * 2;
    return {
      ang,
      pos: [Math.cos(ang) * 1.72, 1.35 + Math.sin(frame * 0.03 + i * 2.1) * 0.2, Math.sin(ang) * 1.72] as [number, number, number],
      color: [accent, accent2, accentHot][i],
    };
  });

  return (
    <ThreeStage {...SIZE} dpr={1.5} bg={BG} fog={[10, 30]} env={0.3} shadows filmic exposure={1.04} cam={cam}>
      <StudioLights keyIntensity={1.6} rimColor={accent} rimIntensity={24} fillColor={accent2} />
      <StageFloor y={-0.78} size={28} color="#04060C" />
      <group rotation={[0, 0.12, 0]} scale={0.8}>
        {/* 稀释制冷机：金色圆盘逐层缩小 */}
        {Q_PLATES.map((plate, i) => (
          <group key={i} position={[0, plate.y, 0]}>
            <mesh castShadow receiveShadow>
              <cylinderGeometry args={[plate.r, plate.r, 0.055, 72]} />
              <meshPhysicalMaterial
                color="#AA7630"
                metalness={0.98}
                roughness={0.32}
                roughnessMap={pbr.brushedR}
                normalMap={pbr.brushedN}
                normalScale={new THREE.Vector2(0.25, 0.25)}
                clearcoat={0.35}
                clearcoatRoughness={0.2}
                envMapIntensity={1.35}
                emissive="#3A2308"
                emissiveIntensity={0.06}
              />
            </mesh>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[plate.r * 0.995, 0.024, 10, 96]} />
              <meshPhysicalMaterial color="#E6B872" metalness={0.98} roughness={0.24} clearcoat={0.4} envMapIntensity={1.85} />
            </mesh>
            {[0, 1, 2, 3].map((r) => {
              const a = (r / 4) * Math.PI * 2 + 0.4;
              return (
                <mesh key={r} position={[Math.cos(a) * plate.r * 0.72, 0.035, Math.sin(a) * plate.r * 0.72]}>
                  <cylinderGeometry args={[0.035, 0.04, 0.03, 14]} />
                  <meshStandardMaterial color="#B98A4A" metalness={0.98} roughness={0.22} envMapIntensity={1.8} />
                </mesh>
              );
            })}
          </group>
        ))}
        {Q_RODS.map((rod, i) => (
          <group key={i}>
            {[0, 1, 2, 3].map((k) => {
              const a = (k / 4) * Math.PI * 2 + 0.4;
              return (
                <mesh key={k} position={[Math.cos(a) * rod.r, rod.y, Math.sin(a) * rod.r]} castShadow>
                  <cylinderGeometry args={[0.022, 0.022, rod.h, 10]} />
                  <meshStandardMaterial color="#8E7A58" metalness={0.96} roughness={0.3} envMapIntensity={1.6} />
                </mesh>
              );
            })}
          </group>
        ))}

        {/* 底部量子芯片与脉冲环 */}
        <group position={[0, -0.16, 0]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.44, 0.48, 0.1, 40]} />
            <meshPhysicalMaterial
              color="#101A2A"
              metalness={0.94}
              roughness={0.26}
              clearcoat={0.6}
              envMapIntensity={1.9}
              emissive={accent}
              emissiveIntensity={0.12 + chipPulse * 0.25}
            />
          </mesh>
          <GlowOrb position={[0, 0.08, 0]} radius={0.16} color={accent} hot={accentHot} pulse={chipPulse} />
          <PulseRing position={[0, 0.04, 0]} radius={0.72} t={(frame % 54) / 54} color={accentHot} />
        </group>

        {/* 布洛赫球：线框球 + 进动矢量箭头 */}
        {spheres.map((sp, i) => {
          const tx = Math.sin(frame * 0.045 + i * 1.7) * 0.9;
          const tz = Math.cos(frame * 0.038 + i) * 0.7;
          return (
            <group key={i} position={sp.pos}>
              <mesh>
                <sphereGeometry args={[0.34, 20, 14]} />
                <meshBasicMaterial color={sp.color} wireframe transparent opacity={0.34} />
              </mesh>
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.34, 0.008, 6, 48]} />
                <meshBasicMaterial color={sp.color} transparent opacity={0.45} />
              </mesh>
              <mesh rotation={[0, 0, Math.PI / 2]}>
                <torusGeometry args={[0.34, 0.008, 6, 48]} />
                <meshBasicMaterial color={sp.color} transparent opacity={0.3} />
              </mesh>
              <mesh>
                <sphereGeometry args={[0.06, 14, 10]} />
                <meshStandardMaterial color={accentHot} emissive={sp.color} emissiveIntensity={2} />
              </mesh>
              <group rotation={[tx, frame * 0.03, tz]}>
                <mesh position={[0, 0.26, 0]}>
                  <cylinderGeometry args={[0.012, 0.012, 0.52, 8]} />
                  <meshBasicMaterial color={accentHot} transparent opacity={0.85} />
                </mesh>
                <mesh position={[0, 0.54, 0]}>
                  <coneGeometry args={[0.06, 0.14, 12]} />
                  <meshBasicMaterial color={accentHot} transparent opacity={0.95} />
                </mesh>
              </group>
            </group>
          );
        })}

        {/* 纠缠链路：两个球之间持续交换的关联粒子 */}
        {[0, 1].map((i) => (
          <Stream
            key={i}
            frame={frame}
            from={spheres[i].pos}
            to={spheres[(i + 1) % 3].pos}
            count={22}
            color={accentHot}
            speed={0.032}
            spread={0.05}
            size={0.04}
            arc={0.55}
            opacity={0.55 * linkBoost}
          />
        ))}

        {/* 表面码：二维物理比特网格，用于纠错 */}
        <group position={[0, -0.35, 2.1]} rotation={[-0.78, 0, 0]}>
          {Array.from({ length: 7 * 7 }, (_, i) => {
            const c = i % 7;
            const r = Math.floor(i / 7);
            const x = (c - 3) * 0.2;
            const z = (r - 3) * 0.2;
            const kind = (c + r) % 2;
            const syn = Math.max(0, Math.sin(frame * 0.14 + c * 0.9 + r * 0.6));
            const k = kind === 0 ? 0.35 + syn * 0.55 : 0.2 + syn * 0.25;
            return (
              <mesh key={i} position={[x, kind * 0.03, z]} castShadow>
                <boxGeometry args={[0.13, 0.07, 0.13]} />
                <meshStandardMaterial
                  color={kind === 0 ? accent : accent2}
                  emissive={kind === 0 ? accent : accent2}
                  emissiveIntensity={(0.3 + k) * codeBoost}
                  metalness={0.8}
                  roughness={0.3}
                  transparent
                  opacity={0.55 + k * 0.4}
                />
              </mesh>
            );
          })}
        </group>

        <Dust frame={frame} radius={3.0} yTop={3.8} yBottom={-0.8} color={accentHot} size={0.018} opacity={0.42} />
      </group>
      <CinemaEnv intensity={0.55} />
    </ThreeStage>
  );
};

/* ------------------------------------------------------------------ */
/* 07 · LiDAR：旋转激光束、扫描线与三维点云                              */
/* ------------------------------------------------------------------ */

const LIDAR_N = 640;
const LIDAR_TARGETS = (() => {
  const arr = new Float32Array(LIDAR_N * 3);
  for (let i = 0; i < LIDAR_N; i += 1) {
    const kind = rand(i * 1.9 + 0.4);
    const ang = rand(i * 4.3 + 2.2) * Math.PI * 2;
    let r: number;
    let y: number;
    if (kind < 0.45) {
      r = 1.3 + rand(i * 2.7 + 1.1) * 2.9;
      y = 0.02 + rand(i * 6.1) * 0.06;
    } else if (kind < 0.8) {
      r = 1.7 + rand(i * 3.1 + 5.5) * 2.3;
      y = 0.1 + rand(i * 7.7 + 2.9) * 1.5;
    } else {
      r = 2.2 + rand(i * 5.3 + 4.1) * 1.4;
      y = 0.05 + rand(i * 8.9) * 0.3;
    }
    arr[i * 3] = Math.cos(ang) * r;
    arr[i * 3 + 1] = y;
    arr[i * 3 + 2] = Math.sin(ang) * r;
  }
  return arr;
})();

export const LidarScene: React.FC<SceneProps> = ({ frame, dur, v, accent, accentHot, accent2, shot }) => {
  const p = progress(frame, 0, dur);
  const cam = shotCam(shot, p, { r: 7.9, h: 2.85, look: [0.1, 0.42, 0], fov: 43 });
  const pbr = usePbr();
  const scan = frame * 0.095;
  const grow = progress(frame, 6, dur * 0.4);
  const revealBoost = v === 2 ? 1.35 : 1;

  const cloud = useMemo(() => {
    const pos = new Float32Array(LIDAR_N * 3);
    const col = new Float32Array(LIDAR_N * 3);
    const cA = new THREE.Color(accent);
    const cB = new THREE.Color(accentHot);
    const cC = new THREE.Color(accent2);
    const tmp = new THREE.Color();
    for (let i = 0; i < LIDAR_N; i += 1) {
      const x = LIDAR_TARGETS[i * 3];
      const y = LIDAR_TARGETS[i * 3 + 1];
      const z = LIDAR_TARGETS[i * 3 + 2];
      const ang = Math.atan2(z, x);
      let d = (scan - ang) % (Math.PI * 2);
      if (d < 0) d += Math.PI * 2;
      const vis = d < 3.1 ? 1 - d / 3.1 : 0;
      const ready = rand(i * 3.9 + 0.7) <= grow;
      pos[i * 3] = x;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = z;
      tmp.copy(cA).lerp(cB, Math.min(1, y * 0.75)).lerp(cC, rand(i * 2.3) > 0.72 ? 0.45 : 0);
      tmp.multiplyScalar(ready ? 0.32 + vis * 1.45 : 0.05);
      col[i * 3] = tmp.r * revealBoost;
      col[i * 3 + 1] = tmp.g * revealBoost;
      col[i * 3 + 2] = tmp.b * revealBoost;
    }
    const buffer = new THREE.BufferGeometry();
    buffer.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    buffer.setAttribute("color", new THREE.BufferAttribute(col, 3));
    return buffer;
  }, [scan, grow, accent, accentHot, accent2, revealBoost]);

  const wheelSpin = -frame * 0.28;
  const wheelPositions: [number, number, number][] = [
    [0.76, 0.08, 0.54],
    [0.76, 0.08, -0.54],
    [-0.76, 0.08, 0.54],
    [-0.76, 0.08, -0.54],
  ];
  const lidarPos: [number, number, number] = [0.12, 1.06, 0];

  return (
    <ThreeStage {...SIZE} dpr={1.5} bg={BG} fog={[10, 30]} env={0.3} shadows filmic exposure={1.06} cam={cam}>
      <StudioLights keyIntensity={1.9} rimColor={accent} rimIntensity={28} fillColor={accent2} />
      <StageFloor y={-0.05} size={30} color="#05070E" />

      {/* 车道线与路面 */}
      {[-1.55, 1.55].map((z) =>
        [-6, -4.2, -2.4, -0.6, 1.2, 3.0, 4.8].map((x) => (
          <mesh key={`${z}-${x}`} position={[x, 0.012, z]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.85, 0.07]} />
            <meshBasicMaterial color={accentHot} transparent opacity={0.22} depthWrite={false} />
          </mesh>
        )),
      )}
      {[-3.2, 3.2].map((z) => (
        <mesh key={z} position={[0, 0.011, z]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[16, 0.05]} />
          <meshBasicMaterial color={accent} transparent opacity={0.18} depthWrite={false} />
        </mesh>
      ))}

      {/* 周围障碍物：其他车辆与路侧立柱 */}
      <group>
        <mesh position={[2.6, 0.34, 1.45]} castShadow>
          <boxGeometry args={[1.5, 0.55, 0.95]} />
          <meshPhysicalMaterial color="#101A28" metalness={0.9} roughness={0.35} clearcoat={0.5} envMapIntensity={1.4} />
        </mesh>
        <mesh position={[-1.9, 0.6, -1.7]} castShadow>
          <boxGeometry args={[0.22, 1.2, 0.22]} />
          <meshStandardMaterial color="#1A2434" metalness={0.85} roughness={0.4} envMapIntensity={1.4} />
        </mesh>
        <mesh position={[3.7, 0.32, -1.15]} castShadow>
          <boxGeometry args={[0.75, 0.62, 1.2]} />
          <meshStandardMaterial color="#16202E" metalness={0.88} roughness={0.38} envMapIntensity={1.3} />
        </mesh>
        <mesh position={[3.7, 0.66, -1.15]}>
          <boxGeometry args={[0.77, 0.05, 1.22]} />
          <meshBasicMaterial color={accent2} transparent opacity={0.35} />
        </mesh>
      </group>

      {/* 激光雷达点云 */}
      <points geometry={cloud}>
        <pointsMaterial size={0.056} sizeAttenuation vertexColors transparent opacity={0.95} depthWrite={false} blending={THREE.AdditiveBlending} />
      </points>

      {/* 自动驾驶汽车 */}
      <group>
        <mesh position={[0, 0.38, 0]} geometry={CAR_BODY_GEOM} castShadow receiveShadow>
          <meshPhysicalMaterial
            color="#0E1726"
            metalness={0.94}
            roughness={0.24}
            roughnessMap={pbr.aluR}
            normalMap={pbr.aluN}
            normalScale={new THREE.Vector2(0.15, 0.15)}
            clearcoat={0.85}
            clearcoatRoughness={0.12}
            envMapIntensity={1.9}
          />
        </mesh>
        <mesh position={[-0.12, 0.76, 0]} geometry={CAR_CABIN_GEOM} castShadow>
          <meshPhysicalMaterial
            color="#0A1320"
            metalness={0.9}
            roughness={0.12}
            clearcoat={1}
            clearcoatRoughness={0.06}
            envMapIntensity={2.0}
            emissive={accent}
            emissiveIntensity={0.04}
          />
        </mesh>
        {/* 贯穿式灯带 */}
        <mesh position={[1.18, 0.44, 0]}>
          <boxGeometry args={[0.03, 0.055, 0.86]} />
          <meshBasicMaterial color={accentHot} transparent opacity={0.9} />
        </mesh>
        <mesh position={[-1.17, 0.44, 0]}>
          <boxGeometry args={[0.03, 0.05, 0.86]} />
          <meshBasicMaterial color={accent2} transparent opacity={0.65} />
        </mesh>
        {wheelPositions.map((wp, i) => (
          <group key={i} position={wp} rotation={[0, 0, wheelSpin]}>
            <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
              <cylinderGeometry args={[0.27, 0.27, 0.14, 28]} />
              <meshStandardMaterial color="#0A0F18" metalness={0.75} roughness={0.42} envMapIntensity={1.2} />
            </mesh>
            <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
              <torusGeometry args={[0.18, 0.018, 8, 28]} />
              <meshStandardMaterial color="#9FB4CE" metalness={0.95} roughness={0.25} envMapIntensity={1.6} />
            </mesh>
          </group>
        ))}

        {/* 车顶激光雷达：旋转发射脉冲 + 四束扫描光 */}
        <group position={lidarPos}>
          <mesh castShadow>
            <cylinderGeometry args={[0.15, 0.17, 0.17, 28]} />
            <meshPhysicalMaterial color="#0C1422" metalness={0.95} roughness={0.22} clearcoat={0.7} envMapIntensity={1.9} />
          </mesh>
          <mesh position={[0, 0.055, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.152, 0.024, 10, 40]} />
            <meshBasicMaterial color={accentHot} transparent opacity={0.85} />
          </mesh>
          <mesh position={[0, -0.18, 0]}>
            <cylinderGeometry args={[0.21, 0.24, 0.07, 24]} />
            <meshStandardMaterial color="#16202E" metalness={0.92} roughness={0.32} envMapIntensity={1.4} />
          </mesh>
        </group>
        {[0, 1, 2, 3].map((k) => {
          const a = scan + (k * Math.PI) / 2;
          const from: [number, number, number] = [lidarPos[0], lidarPos[1] + 0.02, lidarPos[2]];
          const to: [number, number, number] = [lidarPos[0] + Math.cos(a) * 3.6, 0.02, lidarPos[2] + Math.sin(a) * 3.6];
          return <Beam key={k} from={from} to={to} rTop={0.02} rBottom={0.44} color={k % 2 === 0 ? accent : accentHot} opacity={0.075} segments={18} />;
        })}
        {/* 扫描线圆环 */}
        <mesh position={[lidarPos[0], 0.03, lidarPos[2]]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[2.5, 0.008, 6, 96]} />
          <meshBasicMaterial color={accent} transparent opacity={0.28 + 0.1 * Math.sin(frame * 0.16)} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
        <PulseRing position={[lidarPos[0], 0.04, lidarPos[2]]} radius={1.8} t={(frame % 52) / 52} color={accentHot} />
      </group>

      <Dust frame={frame} radius={3.4} yTop={3.6} yBottom={0} color={accentHot} size={0.02} opacity={0.4} />
      <CinemaEnv intensity={0.55} />
    </ThreeStage>
  );
};

/* ------------------------------------------------------------------ */
/* 08 · Cooling：机柜、冷板与蓝红冷却回路                                */
/* ------------------------------------------------------------------ */

export const CoolingScene: React.FC<SceneProps> = ({ frame, dur, v, accent, accentHot, accent2, shot }) => {
  const p = progress(frame, 0, dur);
  const cam = shotCam(shot, p, { r: 8.4, h: 2.15, look: [0, 1.05, 0], fov: 46 });
  const pbr = usePbr();
  const cool = smooth(progress(frame, 30, dur * 0.82));
  const heatCol = useMemo(() => {
    const warm = new THREE.Color(accent2);
    const cold = new THREE.Color(accent);
    return `#${warm.lerp(cold, cool).getHexString()}`;
  }, [cool, accent, accent2]);
  const flowSpeed = v === 2 ? 0.032 : 0.019;

  const rackZ = [-2.1, -0.7, 0.7, 2.1];

  return (
    <ThreeStage {...SIZE} dpr={1.5} bg={BG} fog={[9, 28]} env={0.3} shadows filmic exposure={1.08} cam={cam}>
      <StudioLights keyIntensity={1.8} rimColor={accent} rimIntensity={24} fillColor={accent2} />
      <StageFloor y={-0.24} size={24} color="#05070F" />
      <group>
        {/* 两排服务器机柜 */}
        {[-1, 1].map((side) =>
          rackZ.map((z, ri) => (
            <group key={`${side}-${ri}`} position={[side * 2.15, 1.02, z]}>
              <mesh castShadow receiveShadow>
                <boxGeometry args={[1.0, 2.52, 1.28]} />
                <meshPhysicalMaterial
                  color="#0A111C"
                  metalness={0.9}
                  roughness={0.42}
                  roughnessMap={pbr.brushedR}
                  normalMap={pbr.brushedN}
                  normalScale={new THREE.Vector2(0.35, 0.35)}
                  clearcoat={0.3}
                  envMapIntensity={1.45}
                />
              </mesh>
              {/* 正面散热栅格与状态灯 */}
              {[0, 1, 2, 3, 4].map((s) => {
                const blink = 0.5 + 0.5 * Math.sin(frame * 0.09 + s * 1.3 + ri * 0.8 + side);
                return (
                  <mesh key={s} position={[-side * 0.505, -0.92 + s * 0.46, 0]}>
                    <boxGeometry args={[0.02, 0.09, 0.88]} />
                    <meshBasicMaterial
                      color={side < 0 ? accent : accent2}
                      transparent
                      opacity={0.12 + blink * 0.26}
                      blending={THREE.AdditiveBlending}
                      depthWrite={false}
                    />
                  </mesh>
                );
              })}
              {[0, 1, 2].map((l) => {
                const on = Math.sin(frame * 0.13 + l * 2.1 + ri + side) > 0.2;
                return (
                  <mesh key={l} position={[-side * 0.512, 1.02, -0.42 + l * 0.12]}>
                    <sphereGeometry args={[0.026, 10, 8]} />
                    <meshBasicMaterial color={l === 1 ? accentHot : accent2} transparent opacity={on ? 0.95 : 0.18} />
                  </mesh>
                );
              })}
              {/* 顶部风扇 */}
              <group position={[0, 1.31, 0]}>
                <mesh>
                  <cylinderGeometry args={[0.3, 0.3, 0.07, 28]} />
                  <meshStandardMaterial color="#121B28" metalness={0.9} roughness={0.4} envMapIntensity={1.3} />
                </mesh>
                <group rotation={[0, frame * 0.16 + ri * 0.7 + side, 0]}>
                  {[0, 1, 2, 3].map((b) => (
                    <mesh key={b} rotation={[0, (b * Math.PI) / 2, 0]} position={[0, 0.045, 0]}>
                      <boxGeometry args={[0.52, 0.012, 0.075]} />
                      <meshStandardMaterial color="#8FA6C2" metalness={0.9} roughness={0.28} envMapIntensity={1.5} />
                    </mesh>
                  ))}
                </group>
              </group>
            </group>
          )),
        )}

        {/* 顶部供液/回液总管：蓝色冷源、暖色回流 */}
        {[-1.5, 1.5].map((x) => (
          <group key={x}>
            <mesh position={[x, 2.68, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
              <cylinderGeometry args={[0.075, 0.075, 5.6, 20]} />
              <meshPhysicalMaterial
                color={x < 0 ? accent : accent2}
                metalness={0.65}
                roughness={0.26}
                clearcoat={0.7}
                envMapIntensity={1.6}
                emissive={x < 0 ? accent : accent2}
                emissiveIntensity={0.13}
              />
            </mesh>
            {[-2.4, -0.8, 0.8, 2.4].map((z) => (
              <group key={z}>
                <mesh position={[x, 1.32, z]} castShadow>
                  <cylinderGeometry args={[0.052, 0.052, 2.72, 16]} />
                  <meshPhysicalMaterial
                    color={x < 0 ? accent : accent2}
                    metalness={0.65}
                    roughness={0.28}
                    clearcoat={0.7}
                    envMapIntensity={1.5}
                    emissive={x < 0 ? accent : accent2}
                    emissiveIntensity={0.16}
                  />
                </mesh>
                <mesh position={[x, 2.68, z]}>
                  <sphereGeometry args={[0.085, 16, 12]} />
                  <meshStandardMaterial color={x < 0 ? accent : accent2} metalness={0.7} roughness={0.25} envMapIntensity={1.5} />
                </mesh>
              </group>
            ))}
          </group>
        ))}
        {/* 管内流动粒子 */}
        <Stream frame={frame} from={[-1.5, 2.68, 2.6]} to={[-1.5, 2.68, -2.6]} count={46} color={accentHot} speed={flowSpeed} spread={0.05} size={0.04} arc={0} />
        <Stream frame={frame} from={[1.5, 2.68, -2.6]} to={[1.5, 2.68, 2.6]} count={46} color={accent2} speed={flowSpeed} spread={0.05} size={0.04} arc={0} />
        {[-0.8, 0.8].map((z) => (
          <Stream key={z} frame={frame} from={[-1.5, 2.6, z]} to={[-1.5, 0.0, z]} count={22} color={accentHot} speed={flowSpeed} spread={0.04} size={0.036} arc={0.1} />
        ))}
        {[-0.8, 0.8].map((z) => (
          <Stream key={z} frame={frame} from={[1.5, 0.0, z]} to={[1.5, 2.6, z]} count={22} color={accent2} speed={flowSpeed} spread={0.04} size={0.036} arc={0.1} />
        ))}

        {/* 中央悬浮冷板与芯片：展示微通道带走热量 */}
        <group position={[0, 1.05, 0]}>
          <mesh geometry={COLD_PLATE_GEOM} castShadow receiveShadow>
            <meshPhysicalMaterial
              color="#C98352"
              metalness={0.98}
              roughness={0.25}
              roughnessMap={pbr.brushedR}
              normalMap={pbr.brushedN}
              normalScale={new THREE.Vector2(0.3, 0.3)}
              clearcoat={0.4}
              envMapIntensity={1.95}
            />
          </mesh>
          {/* 冷板上的微通道 */}
          {Array.from({ length: 7 }, (_, i) => (
            <mesh key={i} position={[(i - 3) * 0.14, 0.062, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[0.045, 0.66]} />
              <meshBasicMaterial color={i % 2 === 0 ? accent : accentHot} transparent opacity={0.18 + 0.22 * Math.sin(frame * 0.14 - i)} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
          ))}
          {/* 下方发热芯片 */}
          <mesh position={[0, -0.16, 0]} castShadow>
            <boxGeometry args={[0.92, 0.1, 0.66]} />
            <meshPhysicalMaterial
              color="#0E1622"
              metalness={0.92}
              roughness={0.3}
              clearcoat={0.4}
              envMapIntensity={1.6}
              emissive={heatCol}
              emissiveIntensity={0.35 + (1 - cool) * 0.75}
            />
          </mesh>
          {Array.from({ length: 6 * 4 }, (_, i) => {
            const c = i % 6;
            const r = Math.floor(i / 6);
            const k = 0.5 + 0.5 * Math.sin(frame * 0.15 + c * 0.8 + r * 0.7);
            return (
              <mesh key={i} position={[(c - 2.5) * 0.14, -0.108, (r - 1.5) * 0.14]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[0.09, 0.09]} />
                <meshBasicMaterial color={heatCol} transparent opacity={0.25 + k * (0.25 + (1 - cool) * 0.45)} depthWrite={false} />
              </mesh>
            );
          })}
          {/* 左右冷却管接入 */}
          <mesh position={[-0.93, 0.02, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.05, 0.05, 0.72, 16]} />
            <meshPhysicalMaterial color={accent} metalness={0.6} roughness={0.25} clearcoat={0.7} envMapIntensity={1.5} emissive={accent} emissiveIntensity={0.35} />
          </mesh>
          <mesh position={[0.93, 0.02, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.05, 0.05, 0.72, 16]} />
            <meshPhysicalMaterial color={accent2} metalness={0.6} roughness={0.25} clearcoat={0.7} envMapIntensity={1.5} emissive={accent2} emissiveIntensity={0.35} />
          </mesh>
        </group>

        {/* 上升的热气流粒子：被冷却后逐渐减弱 */}
        <Dust frame={frame} count={60} radius={0.9} yTop={2.3} yBottom={0.6} color={accent2} speed={-0.006} size={0.028} opacity={0.18 + (1 - cool) * 0.32} />
        <Dust frame={frame} radius={2.6} yTop={3.4} yBottom={-0.2} color={accentHot} size={0.016} opacity={0.35} />
        <PulseRing position={[0, 0.0, 0]} radius={2.2} t={(frame % 70) / 70} color={accentHot} tube={0.016} />
      </group>
      <CinemaEnv intensity={0.5} />
    </ThreeStage>
  );
};

/* ------------------------------------------------------------------ */
/* 09 · BCI：神经云、植入芯片、脉冲序列与解码光束                        */
/* ------------------------------------------------------------------ */

const BCI_NEURONS = Array.from({ length: 92 }, (_, i) => {
  const u = rand(i * 1.7 + 0.3) * Math.PI * 2;
  const vv = Math.acos(2 * rand(i * 3.3 + 1.7) - 1);
  const rr = Math.cbrt(rand(i * 5.9 + 4.4)) * 0.94;
  return new THREE.Vector3(
    Math.sin(vv) * Math.cos(u) * rr * 1.02,
    1.05 + Math.cos(vv) * rr * 0.86,
    Math.sin(vv) * Math.sin(u) * rr * 1.02,
  );
});

const BCI_LINKS = (() => {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i < 90; i += 1) {
    const a = Math.floor(rand(i * 2.3 + 0.9) * BCI_NEURONS.length);
    let b = Math.floor(rand(i * 4.7 + 3.3) * BCI_NEURONS.length);
    if (b === a) b = (a + 1) % BCI_NEURONS.length;
    if (BCI_NEURONS[a].distanceTo(BCI_NEURONS[b]) < 0.62) {
      pts.push(BCI_NEURONS[a], BCI_NEURONS[b]);
    }
  }
  return new THREE.BufferGeometry().setFromPoints(pts);
})();

const BCI_THREADS = Array.from({ length: 12 }, (_, i) => {
  const ang = (i / 12) * Math.PI * 2 + 0.3;
  const end = new THREE.Vector3(Math.cos(ang) * 0.52, 2.22, Math.sin(ang) * 0.52);
  const start = new THREE.Vector3(Math.cos(ang) * 0.14, 2.68, Math.sin(ang) * 0.14);
  const mid = new THREE.Vector3(Math.cos(ang) * 0.62, 2.68, Math.sin(ang) * 0.62);
  return new THREE.QuadraticBezierCurve3(start, mid, end);
});

const NeuronCloud: React.FC<{ frame: number; accent: string; accentHot: string; boost: number }> = ({ frame, accent, accentHot, boost }) => {
  const count = BCI_NEURONS.length;
  const mesh = useMemo(() => {
    const mat = new THREE.MeshBasicMaterial({ toneMapped: false });
    return new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), mat, count);
  }, [count]);
  const cBase = useMemo(() => new THREE.Color(accent), [accent]);
  const cHot = useMemo(() => new THREE.Color(accentHot), [accentHot]);
  const tmpObj = useMemo(() => new THREE.Object3D(), []);
  const tmpCol = useMemo(() => new THREE.Color(), []);

  useLayoutEffect(() => {
    for (let i = 0; i < count; i += 1) {
      const p = BCI_NEURONS[i];
      const seed = rand(i * 2.9 + 0.6);
      const spike = Math.pow(0.5 + 0.5 * Math.sin(frame * 0.19 + seed * 42 + Math.sin(frame * 0.03 + seed * 9) * 2.2), 6);
      tmpObj.position.set(p.x, p.y, p.z);
      const s = 0.03 + spike * 0.022;
      tmpObj.scale.set(s, s, s);
      tmpObj.updateMatrix();
      mesh.setMatrixAt(i, tmpObj.matrix);
      tmpCol.copy(cBase).multiplyScalar(0.35 + spike * 1.0 * boost);
      tmpCol.lerp(cHot, spike * 0.55);
      mesh.setColorAt(i, tmpCol);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [frame, mesh, count, cBase, cHot, boost, tmpObj, tmpCol]);

  return <primitive object={mesh} />;
};

export const BciScene: React.FC<SceneProps> = ({ frame, dur, v, accent, accentHot, accent2, shot }) => {
  const p = progress(frame, 0, dur);
  const cam = shotCam(shot, p, { r: 8.1, h: 2.45, look: [0, 1.35, 0], fov: 43 });
  const pulse = 0.5 + 0.5 * Math.sin(frame * 0.12);
  const decodeBoost = v === 3 ? 1.5 : 1;
  const cursor: [number, number, number] = [
    1.02 + Math.sin(frame * 0.034) * 0.16,
    2.38 + Math.cos(frame * 0.041) * 0.13,
    0.32 + Math.sin(frame * 0.027 + 1) * 0.12,
  ];

  return (
    <ThreeStage {...SIZE} dpr={1.5} bg={BG} fog={[10, 30]} env={0.3} shadows filmic exposure={1.07} cam={cam}>
      <StudioLights keyIntensity={1.7} rimColor={accent} rimIntensity={26} fillColor={accent2} />
      <StageFloor y={-0.36} size={28} color="#05070F" />
      <group rotation={[0, 0.08, 0]}>
        {/* 玻璃穹顶：保护并包裹神经云 */}
        <mesh position={[0, 1.05, 0]} scale={[1.04, 0.98, 1.04]}>
          <sphereGeometry args={[1.4, 48, 32]} />
          <meshPhysicalMaterial
            color="#DCE8FF"
            transmission={0.9}
            thickness={0.36}
            ior={1.42}
            roughness={0.03}
            metalness={0}
            clearcoat={1}
            clearcoatRoughness={0.04}
            envMapIntensity={1.35}
            transparent
            opacity={0.92}
          />
        </mesh>
        <mesh position={[0, 1.05, 0]} scale={[1.04, 0.98, 1.04]}>
          <sphereGeometry args={[1.41, 20, 14]} />
          <meshBasicMaterial color={accent} wireframe transparent opacity={0.06} />
        </mesh>

        {/* 神经元与连接 */}
        <lineSegments geometry={BCI_LINKS}>
          <lineBasicMaterial color={accent} transparent opacity={0.16} depthWrite={false} blending={THREE.AdditiveBlending} />
        </lineSegments>
        <NeuronCloud frame={frame} accent={accent} accentHot={accentHot} boost={v === 0 ? 1.3 : 1} />

        {/* 植入芯片与柔性电极线 */}
        <group position={[0, 2.74, 0]} scale={1}>
          <mesh castShadow>
            <cylinderGeometry args={[0.33, 0.36, 0.1, 36]} />
            <meshPhysicalMaterial color="#101A28" metalness={0.95} roughness={0.22} clearcoat={0.7} envMapIntensity={1.9} />
          </mesh>
          <mesh position={[0, 0.06, 0]}>
            <cylinderGeometry args={[0.2, 0.24, 0.04, 28]} />
            <meshStandardMaterial color="#B8863E" metalness={0.96} roughness={0.28} envMapIntensity={1.8} />
          </mesh>
          <mesh position={[0, 0.03, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.34, 0.014, 8, 48]} />
            <meshBasicMaterial color={accentHot} transparent opacity={0.65 + pulse * 0.3} blending={THREE.AdditiveBlending} depthWrite={false} />
          </mesh>
          <PulseRing position={[0, 0.02, 0]} radius={0.52} t={(frame % 58) / 58} color={accentHot} />
        </group>
        {BCI_THREADS.map((curve, i) => (
          <ArcTube
            key={i}
            curve={curve}
            radius={0.009}
            color={i % 3 === 0 ? accent2 : accentHot}
            opacity={0.32 + 0.38 * (0.5 + 0.5 * Math.sin(frame * 0.13 + i * 0.9))}
            segments={22}
          />
        ))}

        {/* 脉冲序列：围绕神经云的环形柱状图 */}
        {Array.from({ length: 28 }, (_, i) => {
          const a = (i / 28) * Math.PI * 2 + frame * 0.006;
          const spike = Math.pow(0.5 + 0.5 * Math.sin(frame * 0.26 + i * 1.7 + Math.sin(i * 0.7) * 3), 3);
          const h = 0.1 + spike * 0.42;
          return (
            <mesh key={i} position={[Math.cos(a) * 1.58, 0.5 + h / 2, Math.sin(a) * 1.58]} scale={[1, h, 1]}>
              <boxGeometry args={[0.045, 1, 0.045]} />
              <meshBasicMaterial color={i % 4 === 0 ? accentHot : accent2} transparent opacity={0.35 + spike * 0.55} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
          );
        })}

        {/* 解码目标：由神经信号驱动的悬浮光标 */}
        <group position={cursor}>
          <mesh>
            <icosahedronGeometry args={[0.16, 1]} />
            <meshStandardMaterial color={accentHot} emissive={accent} emissiveIntensity={2.0} metalness={0.4} roughness={0.25} />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, frame * 0.03]}>
            <torusGeometry args={[0.3, 0.013, 8, 40]} />
            <meshBasicMaterial color={accentHot} transparent opacity={0.65} blending={THREE.AdditiveBlending} depthWrite={false} />
          </mesh>
          <mesh rotation={[0, Math.PI / 2, frame * 0.02]}>
            <torusGeometry args={[0.38, 0.01, 8, 40]} />
            <meshBasicMaterial color={accent2} transparent opacity={0.4} blending={THREE.AdditiveBlending} depthWrite={false} />
          </mesh>
        </group>
        <Beam from={[0, 2.78, 0]} to={cursor} rTop={0.025} rBottom={0.14} color={accent} opacity={0.16 * decodeBoost} segments={20} />
        <Stream frame={frame} from={[0, 2.72, 0]} to={cursor} count={18} color={accentHot} speed={0.03 * decodeBoost} spread={0.06} size={0.036} arc={0.35} opacity={0.8} />
      </group>
      <Dust frame={frame} radius={3.0} yTop={3.8} yBottom={-0.1} color={accentHot} size={0.018} opacity={0.42} />
      <CinemaEnv intensity={0.52} />
    </ThreeStage>
  );
};

/* ------------------------------------------------------------------ */
/* 10 · Satellite：地球、低轨星座与星间激光链路                          */
/* ------------------------------------------------------------------ */

const EARTH_CENTER: [number, number, number] = [0, -2.9, 0];
const EARTH_R = 3.35;

const ORBITS = [
  { r: 4.78, n: 7, tiltX: 0.34, tiltZ: 0.16, speed: 0.011 },
  { r: 5.48, n: 8, tiltX: -0.22, tiltZ: -0.3, speed: -0.0082 },
  { r: 6.18, n: 9, tiltX: 0.14, tiltZ: 0.42, speed: 0.0072 },
];

const orbitRot = (orbit: (typeof ORBITS)[number]) =>
  new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(orbit.tiltX, 0, orbit.tiltZ, "XYZ"));

const orbitLocal = (orbit: (typeof ORBITS)[number], ang: number) =>
  new THREE.Vector3(Math.cos(ang) * orbit.r, 0, Math.sin(ang) * orbit.r);

const earthLights = (() => {
  const pts: number[] = [];
  for (let i = 0; i < 180; i += 1) {
    const a = rand(i * 2.1 + 0.7) * Math.PI * 2;
    const b = Math.acos(1 - rand(i * 4.3 + 1.9) * 0.92);
    const x = Math.sin(b) * Math.cos(a) * (EARTH_R + 0.01);
    const y = Math.cos(b) * (EARTH_R + 0.01);
    const z = Math.sin(b) * Math.sin(a) * (EARTH_R + 0.01);
    if (y > 0.2) pts.push(x + EARTH_CENTER[0], y + EARTH_CENTER[1], z + EARTH_CENTER[2]);
  }
  return new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
})();

const stars = (() => {
  const arr: number[] = [];
  for (let i = 0; i < 360; i += 1) {
    const a = rand(i * 1.9 + 0.3) * Math.PI * 2;
    const y = (rand(i * 3.7 + 1.2) - 0.3) * 20;
    const r = 14 + rand(i * 5.1 + 2.8) * 12;
    arr.push(Math.cos(a) * r, y, Math.sin(a) * r);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(arr, 3));
  return g;
})();

export const SatelliteScene: React.FC<SceneProps> = ({ frame, dur, v, accent, accentHot, accent2, shot }) => {
  const p = progress(frame, 0, dur);
  const cam = shotCam(shot, p, { r: 13.6, h: 2.9, look: [0, 0.1, 0], fov: 44 });
  const pbr = usePbr();
  const highlight = v % 3;

  const { orbitData, linkGeom } = useMemo(() => {
    const data = ORBITS.map((orbit, oi) => {
      const rot = orbitRot(orbit);
      const sats = Array.from({ length: orbit.n }, (_, i) => {
        const ang = (i / orbit.n) * Math.PI * 2 + frame * orbit.speed * (1 + oi * 0.1) + oi * 0.7;
        const local = orbitLocal(orbit, ang);
        const world = local.clone().applyMatrix4(rot).add(new THREE.Vector3(...EARTH_CENTER));
        return { ang, local, world };
      });
      return { orbit, rot, sats };
    });
    const linkPositions: number[] = [];
    data.forEach(({ sats }) => {
      for (let i = 0; i < sats.length; i += 1) {
        const a = sats[i].world;
        const b = sats[(i + 1) % sats.length].world;
        linkPositions.push(a.x, a.y, a.z, b.x, b.y, b.z);
      }
    });
    const geom = new THREE.BufferGeometry();
    geom.setAttribute("position", new THREE.Float32BufferAttribute(linkPositions, 3));
    return { orbitData: data, linkGeom: geom };
  }, [frame]);

  const groundPoint: [number, number, number] = [
    EARTH_CENTER[0] + 1.25,
    EARTH_CENTER[1] + 3.08,
    EARTH_CENTER[2] + 0.95,
  ];
  const downSat = orbitData[0].sats[0].world;

  return (
    <ThreeStage {...SIZE} dpr={1.5} bg={BG} fog={[26, 70]} env={0.25} shadows filmic exposure={1.08} cam={cam}>
      <StudioLights keyIntensity={1.9} rimColor={accent} rimIntensity={30} fillColor={accent2} />
      <points geometry={stars}>
        <pointsMaterial color="#DCE8FF" size={0.075} sizeAttenuation transparent opacity={0.8} depthWrite={false} />
      </points>

      {/* 地球：深蓝星球 + 经纬网格 + 大气层辉光 */}
      <group position={EARTH_CENTER}>
        <mesh castShadow receiveShadow>
          <sphereGeometry args={[EARTH_R, 64, 48]} />
          <meshPhysicalMaterial
            color="#0B1B33"
            metalness={0.35}
            roughness={0.42}
            roughnessMap={pbr.aluR}
            clearcoat={0.55}
            clearcoatRoughness={0.2}
            envMapIntensity={1.25}
            emissive="#071B36"
            emissiveIntensity={0.55}
          />
        </mesh>
        <mesh>
          <sphereGeometry args={[EARTH_R + 0.012, 28, 18]} />
          <meshBasicMaterial color={accent} wireframe transparent opacity={0.12} />
        </mesh>
        <mesh>
          <sphereGeometry args={[EARTH_R + 0.22, 48, 32]} />
          <meshBasicMaterial color={accent} transparent opacity={0.055} side={THREE.BackSide} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[EARTH_R + 0.08, 0.018, 10, 128]} />
          <meshBasicMaterial color={accentHot} transparent opacity={0.35} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
        <points geometry={earthLights}>
          <pointsMaterial color={accentHot} size={0.06} sizeAttenuation transparent opacity={0.7} depthWrite={false} blending={THREE.AdditiveBlending} />
        </points>
      </group>

      {/* 轨道与星座 */}
      {orbitData.map(({ orbit, rot, sats }, oi) => {
        const hot = oi === highlight;
        return (
          <group key={oi} position={EARTH_CENTER}>
            <group matrixAutoUpdate={false} matrix={rot}>
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[orbit.r, hot ? 0.018 : 0.011, 8, 180]} />
                <meshBasicMaterial
                  color={hot ? accentHot : accent}
                  transparent
                  opacity={hot ? 0.58 : 0.3}
                  blending={THREE.AdditiveBlending}
                  depthWrite={false}
                />
              </mesh>
              {sats.map((sat, si) => (
                <group key={si} position={[sat.local.x, 0, sat.local.z]} rotation={[0, -sat.ang, 0]} scale={1.55}>
                  <mesh castShadow>
                    <boxGeometry args={[0.16, 0.12, 0.12]} />
                    <meshPhysicalMaterial color="#D2A45E" metalness={0.96} roughness={0.26} clearcoat={0.4} envMapIntensity={1.9} />
                  </mesh>
                  <mesh position={[0.25, 0, 0]}>
                    <boxGeometry args={[0.32, 0.012, 0.17]} />
                    <meshStandardMaterial color="#12345C" metalness={0.5} roughness={0.28} emissive={accent2} emissiveIntensity={0.5} envMapIntensity={1.4} />
                  </mesh>
                  <mesh position={[-0.25, 0, 0]}>
                    <boxGeometry args={[0.32, 0.012, 0.17]} />
                    <meshStandardMaterial color="#12345C" metalness={0.5} roughness={0.28} emissive={accent2} emissiveIntensity={0.5} envMapIntensity={1.4} />
                  </mesh>
                  <mesh>
                    <sphereGeometry args={[0.035, 10, 8]} />
                    <meshBasicMaterial color={accentHot} transparent opacity={0.9} />
                  </mesh>
                </group>
              ))}
            </group>
          </group>
        );
      })}

      {/* 星间激光链路 */}
      <lineSegments geometry={linkGeom}>
        <lineBasicMaterial
          color={accentHot}
          transparent
          opacity={0.55 + 0.2 * Math.sin(frame * 0.12)}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </lineSegments>

      {/* 卫星到地面的下行波束 */}
      <Beam from={[downSat.x, downSat.y, downSat.z]} to={groundPoint} rTop={0.04} rBottom={0.32} color={accent} opacity={0.26} segments={18} />
      <Stream
        frame={frame}
        from={[groundPoint[0], groundPoint[1], groundPoint[2]]}
        to={[downSat.x, downSat.y, downSat.z]}
        count={22}
        color={accentHot}
        speed={0.024}
        spread={0.06}
        size={0.07}
        arc={0}
        opacity={0.85}
      />
      <mesh position={groundPoint} rotation={[-Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.2, 0.018, 8, 32]} />
        <meshBasicMaterial color={accentHot} transparent opacity={0.8} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      <PulseRing position={[groundPoint[0], groundPoint[1], groundPoint[2]]} rotation={[-Math.PI / 2, 0, 0]} radius={0.4} t={(frame % 54) / 54} color={accentHot} />
      <CinemaEnv intensity={0.5} />
    </ThreeStage>
  );
};
