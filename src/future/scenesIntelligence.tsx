import React, { useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { SH, SW, progress, rand, smooth } from "../gpu/cinematic/theme";
import { HbmStack, StageFloor, StudioLights, ThreeStage } from "../gpu/cinematic/three";
import { CinemaEnv } from "../lithography/shorts/ShortsShots";
import { ArcTube, Beam, Dust, GlowOrb, PulseRing, Stream, shotCam, usePbr, type SceneProps } from "./common";

const W = SW;
const H = SH;
const BG = "#04060E";
const SIZE = { width: W, height: H };

/* ------------------------------------------------------------------ */
/* 01 · Attention：词元、注意力弧与多层堆叠                              */
/* ------------------------------------------------------------------ */

const TOKENS = 12;
const tokenX = (i: number) => (i - (TOKENS - 1) / 2) * 0.46;

type AttentionArc = {
  curve: THREE.QuadraticBezierCurve3;
  head: number;
  i: number;
  j: number;
};

const ATTENTION_ARCS: AttentionArc[] = (() => {
  const list: AttentionArc[] = [];
  for (let i = 0; i < TOKENS; i += 1) {
    for (let j = i + 1; j < TOKENS; j += 1) {
      if (j - i > 3 && !((i + j) % 5 === 0)) continue;
      const a = new THREE.Vector3(tokenX(i), -0.55, 0);
      const b = new THREE.Vector3(tokenX(j), -0.55, 0);
      const mid = a.clone().add(b).multiplyScalar(0.5);
      mid.y += 0.5 + Math.abs(j - i) * 0.2;
      mid.z += 0.12;
      list.push({ curve: new THREE.QuadraticBezierCurve3(a, mid, b), head: (i + j) % 3, i, j });
    }
  }
  return list;
})();

export const AttentionScene: React.FC<SceneProps> = ({ frame, dur, v, accent, accentHot, accent2, shot }) => {
  const p = progress(frame, 0, dur);
  const focus = [5, 8, 3, 10, 2, 6][v % 6];
  const head = v % 3;
  const heads = [accent, accent2, accentHot];
  const cam = shotCam(shot, p, { r: 8.2, h: 2.45, look: [0, 0.32, 0], fov: 42 });

  return (
    <ThreeStage {...SIZE} dpr={1.5} bg={BG} fog={[9, 28]} env={0.3} shadows filmic exposure={1.06} cam={cam}>
      <StudioLights keyIntensity={1.7} rimColor={accent} rimIntensity={26} fillColor={accent2} />
      <StageFloor y={-0.95} size={28} color="#05070F" />
      <group rotation={[0, 0.16 + p * 0.1, 0]} scale={0.74}>
        {/* 注意力弧：颜色区分多头，焦点词元的弧线加粗提亮 */}
        {ATTENTION_ARCS.map((arc, idx) => {
          const focusArc = arc.i === focus || arc.j === focus;
          const isHead = arc.head === head;
          const flicker = 0.5 + 0.5 * Math.sin(frame * 0.06 + idx * 1.3);
          const op = focusArc
            ? 0.62 + 0.25 * flicker
            : (isHead ? 0.22 : 0.08) * (0.65 + 0.35 * flicker);
          return (
            <ArcTube
              key={idx}
              curve={arc.curve}
              radius={focusArc ? 0.022 : 0.012}
              color={heads[arc.head]}
              opacity={op}
              segments={30}
            />
          );
        })}

        {/* 词元：一排悬浮的金属小珠，当前焦点带光晕 */}
        {Array.from({ length: TOKENS }, (_, i) => {
          const x = tokenX(i);
          const active = i === focus;
          const glow = active ? 1 : 0.25 + 0.2 * Math.sin(frame * 0.05 + i * 0.9);
          return (
            <group key={i} position={[x, -0.55, 0]}>
              <mesh castShadow>
                <sphereGeometry args={[active ? 0.14 : 0.105, 24, 18]} />
                <meshPhysicalMaterial
                  color={active ? accentHot : "#1A2438"}
                  metalness={0.85}
                  roughness={0.18}
                  clearcoat={0.8}
                  clearcoatRoughness={0.14}
                  emissive={active ? accent : accent2}
                  emissiveIntensity={glow * 1.5}
                  envMapIntensity={1.7}
                />
              </mesh>
              {active ? (
                <>
                  <mesh rotation={[Math.PI / 2, 0, 0]}>
                    <torusGeometry args={[0.24, 0.012, 8, 48]} />
                    <meshBasicMaterial color={accentHot} transparent opacity={0.65} blending={THREE.AdditiveBlending} depthWrite={false} />
                  </mesh>
                  <PulseRing position={[0, 0, 0]} radius={0.24} t={(frame % 60) / 60} color={accentHot} />
                </>
              ) : null}
              {/* 词元到第一层的垂直连接 */}
              <mesh position={[0, 0.95, 0]}>
                <cylinderGeometry args={[0.007, 0.007, 1.3, 6]} />
                <meshBasicMaterial color={heads[head]} transparent opacity={0.16 + glow * 0.3} blending={THREE.AdditiveBlending} depthWrite={false} />
              </mesh>
            </group>
          );
        })}

        {/* 堆叠的 Transformer 层：金属薄板 + 与词元对齐的发光格 */}
        {[0, 1, 2].map((layer) => {
          const y = 0.82 + layer * 0.44;
          const pulse = 0.5 + 0.5 * Math.sin(frame * 0.07 - layer * 0.9);
          const active = layer === v % 3;
          return (
            <group key={layer} position={[0, y, 0]}>
              <mesh castShadow receiveShadow>
                <boxGeometry args={[5.85, 0.045, 1.0]} />
                <meshPhysicalMaterial
                  color="#0B1220"
                  metalness={0.94}
                  roughness={0.36}
                  clearcoat={0.3}
                  envMapIntensity={1.5}
                  emissive={accent}
                  emissiveIntensity={active ? 0.06 + pulse * 0.08 : 0.03}
                />
              </mesh>
              <mesh>
                <boxGeometry args={[5.87, 0.052, 1.02]} />
                <meshBasicMaterial color={accent} wireframe transparent opacity={0.1 + (active ? 0.08 : 0)} />
              </mesh>
              {Array.from({ length: TOKENS }, (_, i) => {
                const on = active ? 0.55 + 0.45 * Math.sin(frame * 0.11 + i * 0.6) : 0.18 + 0.12 * Math.sin(frame * 0.06 + i);
                return (
                  <mesh key={i} position={[tokenX(i), 0.028, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                    <planeGeometry args={[0.22, 0.62]} />
                    <meshBasicMaterial
                      color={heads[(i + layer) % 3]}
                      transparent
                      opacity={Math.max(0.08, on)}
                      blending={THREE.AdditiveBlending}
                      depthWrite={false}
                    />
                  </mesh>
                );
              })}
            </group>
          );
        })}

        <Dust frame={frame} radius={2.8} yTop={3.2} yBottom={-0.8} color={accentHot} size={0.018} opacity={0.5} />
      </group>
      <CinemaEnv intensity={0.52} />
    </ThreeStage>
  );
};

/* ------------------------------------------------------------------ */
/* 02 · Diffusion：噪声云逐步收敛为结构                                 */
/* ------------------------------------------------------------------ */

const DIFF_N = 1100;

const shapePoint = (mode: number, i: number, n: number): [number, number, number] => {
  const r1 = rand(i * 1.31 + 0.7);
  const r2 = rand(i * 2.77 + 3.1);
  const m = mode % 6;
  if (m === 0) {
    // 球壳（斐波那契分布）
    const phi = Math.acos(1 - (2 * (i + 0.5)) / n);
    const theta = Math.PI * (1 + Math.sqrt(5)) * i;
    const rad = 1.42 + (r1 - 0.5) * 0.16;
    return [Math.cos(theta) * Math.sin(phi) * rad, 0.35 + Math.cos(phi) * rad, Math.sin(theta) * Math.sin(phi) * rad];
  }
  if (m === 1) {
    // 环面
    const u = (i / n) * Math.PI * 2 * 3;
    const w = (i / n) * Math.PI * 2 * 17 + r1 * 0.4;
    const R = 1.25;
    const rr = 0.48 + (r2 - 0.5) * 0.12;
    return [Math.cos(u) * (R + Math.cos(w) * rr), 0.45 + Math.sin(w) * rr, Math.sin(u) * (R + Math.cos(w) * rr)];
  }
  if (m === 2) {
    // 波纹曲面
    const side = 30;
    const cx = (i % side) / (side - 1) - 0.5;
    const cz = Math.floor(i / side) / (side - 1) - 0.5;
    const x = cx * 3.0;
    const z = cz * 3.0;
    const rad = Math.hypot(x, z);
    if (rad > 1.75) {
      const k = 1.75 / rad;
      return [x * k, 0.2 + Math.sin(rad * 5.2) * 0.2, z * k];
    }
    return [x, 0.2 + Math.sin(rad * 5.2) * 0.36, z];
  }
  if (m === 3) {
    // 立方晶格边框
    const edge = i % 3;
    const t = (Math.floor(i / 3) / (n / 3)) * 2 - 1;
    const s = 1.15;
    const a = Math.floor(r1 * 4) - 1.5;
    const b = Math.floor(r2 * 4) - 1.5;
    const pos: [number, number, number] = [0, 0, 0];
    pos[edge] = t * s;
    pos[(edge + 1) % 3] = (a / 1.5) * s;
    pos[(edge + 2) % 3] = (b / 1.5) * s;
    return [pos[0], 0.45 + pos[1], pos[2]];
  }
  if (m === 4) {
    // 旋臂星系盘
    const arm = i % 3;
    const t = Math.pow(i / n, 0.7);
    const ang = t * 7.5 + arm * ((Math.PI * 2) / 3) + r1 * 0.25;
    const rad = 0.25 + t * 1.55;
    return [Math.cos(ang) * rad, 0.32 + (r2 - 0.5) * 0.22 * (1 - t * 0.6), Math.sin(ang) * rad];
  }
  // 双螺旋
  const t = (i / n) * Math.PI * 5;
  const strand = i % 2 === 0 ? 0 : Math.PI;
  const rad = 0.72 + (r1 - 0.5) * 0.1;
  return [Math.cos(t * 1.6 + strand) * rad, -0.55 + (i / n) * 2.1, Math.sin(t * 1.6 + strand) * rad];
};

export const DiffusionScene: React.FC<SceneProps> = ({ frame, dur, v, accent, accentHot, accent2, shot }) => {
  const p = progress(frame, 0, dur);
  const cam = shotCam(shot, p, { r: 7.8, h: 2.55, look: [0, 0.82, 0], fov: 44 });
  const den = smooth(progress(frame, 14, dur * 0.84));
  const mode = v % 6;

  const noise = useMemo(() => {
    const arr = new Float32Array(DIFF_N * 3);
    for (let i = 0; i < DIFF_N; i += 1) {
      const ang = rand(i * 4.2 + 1.1) * Math.PI * 2;
      const rr = Math.sqrt(rand(i * 7.9 + 2.3)) * 1.9;
      arr[i * 3] = Math.cos(ang) * rr;
      arr[i * 3 + 1] = 0.45 + (rand(i * 3.7 + 5.9) - 0.5) * 2.2;
      arr[i * 3 + 2] = Math.sin(ang) * rr;
    }
    return arr;
  }, []);

  const targets = useMemo(() => {
    const arr = new Float32Array(DIFF_N * 3);
    for (let i = 0; i < DIFF_N; i += 1) {
      const [x, y, z] = shapePoint(mode, i, DIFF_N);
      arr[i * 3] = x;
      arr[i * 3 + 1] = y;
      arr[i * 3 + 2] = z;
    }
    return arr;
  }, [mode]);

  const geometry = useMemo(() => {
    const pos = new Float32Array(DIFF_N * 3);
    const col = new Float32Array(DIFF_N * 3);
    const cNoise = new THREE.Color("#2B3560");
    const cStruct = new THREE.Color(accent);
    const cHot = new THREE.Color(accentHot);
    const tmp = new THREE.Color();
    for (let i = 0; i < DIFF_N; i += 1) {
      const seed = rand(i * 3.1 + 9.7);
      const local = Math.max(0, Math.min(1, (den - seed * 0.32) / 0.68));
      const e = local * local * (3 - 2 * local);
      const jitter = (1 - e) * 0.32;
      pos[i * 3] = noise[i * 3] + (targets[i * 3] - noise[i * 3]) * e + (rand(i + frame * 0.11) - 0.5) * jitter;
      pos[i * 3 + 1] = noise[i * 3 + 1] + (targets[i * 3 + 1] - noise[i * 3 + 1]) * e + (rand(i * 2.3 + frame * 0.13) - 0.5) * jitter;
      pos[i * 3 + 2] = noise[i * 3 + 2] + (targets[i * 3 + 2] - noise[i * 3 + 2]) * e + (rand(i * 3.7 + frame * 0.17) - 0.5) * jitter;
      tmp.copy(cNoise).lerp(cStruct, e);
      if (seed > 0.72) tmp.lerp(cHot, e * 0.85);
      col[i * 3] = tmp.r;
      col[i * 3 + 1] = tmp.g;
      col[i * 3 + 2] = tmp.b;
    }
    const buffer = new THREE.BufferGeometry();
    buffer.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    buffer.setAttribute("color", new THREE.BufferAttribute(col, 3));
    return buffer;
  }, [den, noise, targets, accent, accentHot, frame]);

  const step = den * 12;
  const stepFrac = step - Math.floor(step);
  const ringT = (frame % 48) / 48;

  return (
    <ThreeStage {...SIZE} dpr={1.5} bg={BG} fog={[9, 28]} env={0.3} shadows filmic exposure={1.08} cam={cam}>
      <StudioLights keyIntensity={1.7} rimColor={accent} rimIntensity={24} fillColor={accent2} />
      <StageFloor y={-1.34} size={28} color="#05070F" />

      <points geometry={geometry}>
        <pointsMaterial
          size={0.042}
          sizeAttenuation
          vertexColors
          transparent
          opacity={0.92}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      {/* 去噪核心：每一步迭代向下投射一束光 */}
      <group position={[0, 2.42, 0]}>
        <mesh castShadow>
          <icosahedronGeometry args={[0.5, 1]} />
          <meshPhysicalMaterial
            color="#141C2E"
            metalness={0.94}
            roughness={0.24}
            clearcoat={0.5}
            clearcoatRoughness={0.18}
            envMapIntensity={1.8}
            emissive={accent}
            emissiveIntensity={0.16}
          />
        </mesh>
        <mesh>
          <icosahedronGeometry args={[0.54, 1]} />
          <meshBasicMaterial color={accentHot} wireframe transparent opacity={0.3} />
        </mesh>
        {[0, 1].map((i) => (
          <mesh key={i} rotation={[Math.PI / 2 + i * 0.9, frame * 0.02 * (i === 0 ? 1 : -1), i * 0.6]}>
            <torusGeometry args={[0.86 + i * 0.16, 0.011, 8, 72]} />
            <meshBasicMaterial
              color={i === 0 ? accent : accent2}
              transparent
              opacity={0.55}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
        ))}
        <GlowOrb position={[0, 0, 0]} radius={0.17} color={accentHot} hot={accentHot} pulse={0.5 + 0.5 * Math.sin(frame * 0.2)} />
        {/* 迭代步数珠环 */}
        {Array.from({ length: 12 }, (_, i) => {
          const ang = (i / 12) * Math.PI * 2;
          const lit = i <= Math.floor(step);
          return (
            <mesh key={i} position={[Math.cos(ang) * 1.3, Math.sin(ang) * 1.3, 0]}>
              <sphereGeometry args={[lit ? 0.05 : 0.03, 10, 8]} />
              <meshBasicMaterial
                color={lit ? accentHot : "#2A3350"}
                transparent
                opacity={lit ? 0.55 + stepFrac * 0.4 : 0.35}
                blending={lit ? THREE.AdditiveBlending : THREE.NormalBlending}
                depthWrite={false}
              />
            </mesh>
          );
        })}
        <PulseRing position={[0, 0, 0]} rotation={[Math.PI / 2, 0, 0]} radius={0.9} t={ringT} color={accentHot} />
        <Beam from={[0, 0, 0]} to={[0, -2.0, 0]} rTop={0.04} rBottom={1.35} color={accent} opacity={0.07 + den * 0.05} />
      </group>

      <Dust frame={frame} radius={3.0} yTop={3.6} yBottom={-1.2} color={accentHot} size={0.018} opacity={0.45} />
      <CinemaEnv intensity={0.5} />
    </ThreeStage>
  );
};

/* ------------------------------------------------------------------ */
/* 03 · GPU：上万核心并行计算                                           */
/* ------------------------------------------------------------------ */

const GPU_COLS = 18;
const GPU_ROWS = 13;

const GpuCores: React.FC<{
  frame: number;
  w: number;
  d: number;
  accent: string;
  accentHot: string;
  accent2: string;
  mode: number;
}> = ({ frame, w, d, accent, accentHot, accent2, mode }) => {
  const count = GPU_COLS * GPU_ROWS;
  const mesh = useMemo(() => {
    const mat = new THREE.MeshBasicMaterial({ toneMapped: false });
    const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat, count);
    m.frustumCulled = false;
    return m;
  }, [count]);
  const cBase = useMemo(() => new THREE.Color(accent), [accent]);
  const cHot = useMemo(() => new THREE.Color(accentHot), [accentHot]);
  const cAlt = useMemo(() => new THREE.Color(accent2), [accent2]);
  const tmpObj = useMemo(() => new THREE.Object3D(), []);
  const tmpCol = useMemo(() => new THREE.Color(), []);

  useLayoutEffect(() => {
    const pitchX = (w * 0.9) / GPU_COLS;
    const pitchZ = (d * 0.9) / GPU_ROWS;
    const cell = Math.min(pitchX, pitchZ) * 0.66;
    const t = frame * 0.17;
    for (let r = 0; r < GPU_ROWS; r += 1) {
      for (let c = 0; c < GPU_COLS; c += 1) {
        const idx = r * GPU_COLS + c;
        tmpObj.position.set((c - (GPU_COLS - 1) / 2) * pitchX, 0, (r - (GPU_ROWS - 1) / 2) * pitchZ);
        tmpObj.scale.set(cell, 0.032, cell);
        tmpObj.updateMatrix();
        mesh.setMatrixAt(idx, tmpObj.matrix);

        let k = 0;
        if (mode === 0) {
          k = 0.5 + 0.5 * Math.sin(c * 0.55 + r * 0.7 - t);
        } else if (mode === 1) {
          k = 0.45 + 0.55 * Math.sin(Math.hypot(c - GPU_COLS / 2, (r - GPU_ROWS / 2) * 1.2) * 0.85 - t * 1.15);
        } else if (mode === 2) {
          k = Math.pow(0.5 + 0.5 * Math.sin((c - r) * 0.62 - t * 1.3), 3);
        } else if (mode === 3) {
          const near = Math.abs(c - GPU_COLS * 0.34) < 3 && Math.abs(r - GPU_ROWS * 0.52) < 3;
          k = near ? 0.85 + 0.15 * Math.sin(t * 2 + c) : 0.1 + 0.08 * Math.sin(c + r + t * 0.8);
        } else if (mode === 4) {
          k = (c + r) % 4 === 0 ? 0.55 + 0.45 * Math.sin(t * 1.3 + r * 0.8) : 0.08;
        } else {
          k = 0.3 + 0.7 * Math.pow(0.5 + 0.5 * Math.sin(c * 0.3 + r * 0.36 - t * 0.8), 2);
        }
        k = Math.max(0, Math.min(1, k));
        tmpCol.copy(cBase).multiplyScalar(0.32 + k * 1.7);
        if (k > 0.45) tmpCol.lerp(cHot, (k - 0.45) * 1.55);
        if (mode === 2 && k > 0.4) tmpCol.lerp(cAlt, 0.45);
        mesh.setColorAt(idx, tmpCol);
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [frame, mesh, cBase, cHot, cAlt, mode, w, d, tmpObj, tmpCol]);

  return <primitive object={mesh} position={[0, 0.104, 0]} castShadow receiveShadow />;
};

const GPU_GEOM = new RoundedBoxGeometry(3.25, 0.16, 2.35, 3, 0.05);

export const GpuScene: React.FC<SceneProps> = ({ frame, dur, v, accent, accentHot, accent2, shot }) => {
  const p = progress(frame, 0, dur);
  const cam = shotCam(shot, p, { r: 7.7, h: 2.15, look: [0, 0.1, 0], fov: 42 });
  const pbr = usePbr();
  const pulse = 0.5 + 0.5 * Math.sin(frame * 0.09);

  return (
    <ThreeStage {...SIZE} dpr={1.5} bg={BG} fog={[10, 30]} env={0.3} shadows filmic exposure={1.12} cam={cam}>
      <StudioLights keyIntensity={2.1} rimColor={accent} rimIntensity={30} fillColor={accent2} />
      <StageFloor y={-0.68} size={30} color="#060912" />
      <group rotation={[0, 0.28 + Math.sin(p * 1.2) * 0.1, 0]} scale={0.68}>
        {/* 基板：深色 PCB + 细走线 */}
        <mesh position={[0, -0.36, 0]} castShadow receiveShadow>
          <boxGeometry args={[5.2, 0.09, 3.5]} />
          <meshPhysicalMaterial
            color="#131C2B"
            metalness={0.86}
            roughness={0.42}
            roughnessMap={pbr.brushedR}
            normalMap={pbr.brushedN}
            normalScale={new THREE.Vector2(0.4, 0.4)}
            clearcoat={0.3}
            envMapIntensity={1.4}
          />
        </mesh>
        {Array.from({ length: 14 }, (_, i) => (
          <mesh key={i} position={[(i - 6.5) * 0.36, -0.31, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.014, 3.2]} />
            <meshBasicMaterial color={accent} transparent opacity={0.14} depthWrite={false} />
          </mesh>
        ))}

        {/* 计算裸片 */}
        <group position={[0, -0.2, 0]}>
          <mesh geometry={GPU_GEOM} castShadow receiveShadow>
            <meshPhysicalMaterial
              color="#152033"
              metalness={0.95}
              roughness={0.32}
              roughnessMap={pbr.aluR}
              normalMap={pbr.aluN}
              normalScale={new THREE.Vector2(0.25, 0.25)}
              clearcoat={0.5}
              clearcoatRoughness={0.18}
              envMapIntensity={1.7}
              emissive={accent}
              emissiveIntensity={0.12 + pulse * 0.1}
            />
          </mesh>
          {/* 金边与顶面发光核心阵列 */}
          <mesh position={[0, -0.055, 0]}>
            <boxGeometry args={[3.3, 0.05, 2.4]} />
            <meshStandardMaterial color="#8A6A36" metalness={0.92} roughness={0.34} envMapIntensity={1.5} />
          </mesh>
          <mesh position={[0, 0.086, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[3.22, 2.32]} />
            <meshStandardMaterial color="#04070D" metalness={0.9} roughness={0.38} envMapIntensity={1.2} />
          </mesh>
          {/* 核心阵列直接铺在裸片顶面（x-z 平面），薄片法线朝上 */}
          <GpuCores frame={frame} w={3.1} d={2.2} accent={accent} accentHot={accentHot} accent2={accent2} mode={v % 6} />
        </group>

        {/* 四角 HBM 堆栈 */}
        {[
          [-2.18, -0.32, -0.72],
          [-2.18, -0.32, 0.72],
          [2.18, -0.32, -0.72],
          [2.18, -0.32, 0.72],
        ].map((pos, i) => (
          <HbmStack key={i} frame={frame} position={pos as [number, number, number]} layers={8} height={1.45} scale={0.5} />
        ))}

        {/* 环绕光环 */}
        <mesh position={[0, -0.28, 0]} rotation={[-Math.PI / 2, 0, frame * 0.004]}>
          <torusGeometry args={[2.92, 0.012, 8, 128]} />
          <meshBasicMaterial color={accent} transparent opacity={0.35} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
        <PulseRing
          position={[0, -0.24, 0]}
          radius={2.5}
          t={(frame % 64) / 64}
          color={accentHot}
          tube={0.018}
        />

        {/* 数据流：从基板四周涌入计算核心 */}
        <Stream frame={frame} from={[-3.6, 1.5, -1.6]} to={[-0.9, 0.12, -0.2]} count={40} color={accent} speed={0.02} size={0.034} arc={0.5} />
        <Stream frame={frame} from={[3.6, 1.4, 1.5]} to={[0.9, 0.12, 0.2]} count={40} color={accent2} speed={0.017} size={0.034} arc={0.5} />
        <Stream frame={frame} from={[3.4, 1.2, -1.5]} to={[0.8, 0.12, -0.3]} count={30} color={accentHot} speed={0.022} size={0.028} arc={0.4} />
      </group>
      <Dust frame={frame} radius={3.2} yTop={3.4} yBottom={-0.6} color={accentHot} size={0.018} opacity={0.45} />
      <CinemaEnv intensity={0.5} />
    </ThreeStage>
  );
};

/* ------------------------------------------------------------------ */
/* 04 · Chain-of-Thought：沿推理链攀升的节点与核心                       */
/* ------------------------------------------------------------------ */

const COT_N = 26;
const COT_POINTS = Array.from({ length: COT_N }, (_, i) => {
  const t = i / (COT_N - 1);
  const ang = t * Math.PI * 4.2 + 0.55;
  const r = 1.5 * (1 - 0.42 * t) + 0.12;
  return new THREE.Vector3(Math.cos(ang) * r, -0.82 + t * 2.86, Math.sin(ang) * r);
});
const COT_CURVE = new THREE.CatmullRomCurve3(COT_POINTS);
const COT_FULL_TUBE = new THREE.TubeGeometry(COT_CURVE, 160, 0.012, 6, false);

const COT_BRANCHES = [4, 9, 15, 20].map((node, g) => {
  const base = COT_POINTS[node];
  const nodes = [0, 1].map((j) => {
    const ang = (g * 1.7 + j * 1.1 + 0.4) * Math.PI;
    return new THREE.Vector3(
      base.x + Math.cos(ang) * 0.78,
      base.y + 0.22 + j * 0.12,
      base.z + Math.sin(ang) * 0.78,
    );
  });
  const lines = nodes.map((n, ni) =>
    new THREE.BufferGeometry().setFromPoints([ni === 0 ? base : nodes[0], n]),
  );
  return { node, nodes, lines };
});

export const CotScene: React.FC<SceneProps> = ({ frame, dur, v, accent, accentHot, accent2, shot }) => {
  const p = progress(frame, 0, dur);
  const cur = progress(frame, 16, dur * 0.88) * (COT_N - 1);
  const stepIdx = Math.min(COT_N - 1, Math.floor(cur));
  const activeBranch = v % 4;
  const lookY = 0.62 + (stepIdx / (COT_N - 1) - 0.5) * 1.15;
  const cam = shotCam(shot, p, { r: 8.1, h: 2.55, look: [0, lookY, 0], fov: 42 });

  const litCurve = useMemo(() => {
    const pts = COT_POINTS.slice(0, Math.min(COT_N, stepIdx + 2));
    if (pts.length < 2) return null;
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), Math.max(4, pts.length * 5), 0.026, 6, false);
  }, [stepIdx]);

  const activePos = COT_POINTS[stepIdx];
  const corePulse = 0.5 + 0.5 * Math.sin(frame * 0.11);

  return (
    <ThreeStage {...SIZE} dpr={1.5} bg={BG} fog={[9.5, 28]} env={0.3} shadows filmic exposure={1.07} cam={cam}>
      <StudioLights keyIntensity={1.75} rimColor={accent} rimIntensity={28} fillColor={accent2} />
      <StageFloor y={-1.28} size={28} color="#05070F" />

      <group rotation={[0, 0.1, 0]}>
        {/* 完整推理链（暗）与已推理段（亮） */}
        <mesh geometry={COT_FULL_TUBE}>
          <meshBasicMaterial color={accent} transparent opacity={0.16} depthWrite={false} blending={THREE.AdditiveBlending} />
        </mesh>
        {litCurve ? (
          <mesh geometry={litCurve}>
            <meshBasicMaterial color={accentHot} transparent opacity={0.85} depthWrite={false} blending={THREE.AdditiveBlending} />
          </mesh>
        ) : null}

        {/* 推理节点 */}
        {COT_POINTS.map((pt, i) => {
          const lit = i <= stepIdx;
          const isCurrent = i === stepIdx;
          const glow = isCurrent ? 1 : lit ? 0.55 : 0.14;
          return (
            <group key={i} position={[pt.x, pt.y, pt.z]}>
              <mesh castShadow>
                <icosahedronGeometry args={[isCurrent ? 0.115 : 0.078, 1]} />
                <meshPhysicalMaterial
                  color={isCurrent ? accentHot : lit ? accent : "#1A2236"}
                  metalness={0.8}
                  roughness={0.22}
                  clearcoat={0.7}
                  emissive={isCurrent ? accentHot : accent}
                  emissiveIntensity={glow * 1.8}
                  envMapIntensity={1.6}
                />
              </mesh>
              {isCurrent ? (
                <mesh scale={1.4 + corePulse * 0.4}>
                  <sphereGeometry args={[0.15, 16, 12]} />
                  <meshBasicMaterial color={accentHot} transparent opacity={0.22} depthWrite={false} blending={THREE.AdditiveBlending} />
                </mesh>
              ) : null}
            </group>
          );
        })}

        {/* 当前节点向上升起的推理光柱 */}
        <group position={[activePos.x, activePos.y, activePos.z]}>
          <Beam from={[0, 0, 0]} to={[0, 1.9, 0]} rTop={0.012} rBottom={0.1} color={accentHot} opacity={0.2} segments={16} />
          <PulseRing position={[0, 0, 0]} rotation={[0, 0, 0]} radius={0.26} t={(frame % 40) / 40} color={accentHot} />
        </group>

        {/* 分支推理：探索、比较与剪枝 */}
        {COT_BRANCHES.map((br, gi) => {
          const lit = stepIdx >= br.node;
          const chosen = gi === activeBranch;
          const color = chosen ? accent2 : accent;
          const op = lit ? (chosen ? 0.55 : 0.2) : 0.06;
          return (
            <group key={gi}>
              {br.nodes.map((n, ni) => (
                <group key={ni}>
                  <lineSegments geometry={br.lines[ni]}>
                    <lineBasicMaterial color={color} transparent opacity={op} depthWrite={false} blending={THREE.AdditiveBlending} />
                  </lineSegments>
                  <mesh position={[n.x, n.y, n.z]}>
                    <octahedronGeometry args={[lit ? 0.085 : 0.06, 0]} />
                    <meshBasicMaterial
                      color={lit ? color : "#2A3350"}
                      transparent
                      opacity={lit ? (chosen ? 0.95 : 0.45) : 0.3}
                    />
                  </mesh>
                </group>
              ))}
            </group>
          );
        })}

        {/* 推理核心：玻璃球 + 内部高亮核 + 交错圆环 */}
        <group position={[0, 0.72, 0]}>
          <mesh castShadow>
            <sphereGeometry args={[0.62, 40, 28]} />
            <meshPhysicalMaterial
              color="#CFD4FF"
              transmission={0.8}
              thickness={0.45}
              ior={1.42}
              roughness={0.05}
              metalness={0}
              clearcoat={1}
              clearcoatRoughness={0.05}
              envMapIntensity={1.15}
              transparent
              opacity={0.72}
            />
          </mesh>
          <mesh>
            <sphereGeometry args={[0.14, 24, 18]} />
            <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.55} roughness={0.32} metalness={0.25} />
          </mesh>
          <mesh scale={1.45 + corePulse * 0.16}>
            <sphereGeometry args={[0.14, 18, 12]} />
            <meshBasicMaterial color={accentHot} transparent opacity={0.08 + corePulse * 0.05} depthWrite={false} blending={THREE.AdditiveBlending} />
          </mesh>
          <mesh rotation={[Math.PI / 2 + 0.5, frame * 0.022, 0.3]}>
            <torusGeometry args={[0.92, 0.012, 8, 72]} />
            <meshBasicMaterial color={accent} transparent opacity={0.55} blending={THREE.AdditiveBlending} depthWrite={false} />
          </mesh>
          <mesh rotation={[Math.PI / 2 - 0.6, 0.4, -frame * 0.018]}>
            <torusGeometry args={[1.06, 0.01, 8, 72]} />
            <meshBasicMaterial color={accent2} transparent opacity={0.45} blending={THREE.AdditiveBlending} depthWrite={false} />
          </mesh>
        </group>
      </group>

      <Dust frame={frame} radius={2.8} yTop={3.4} yBottom={-0.8} color={accentHot} size={0.018} opacity={0.5} />
      <CinemaEnv intensity={0.52} />
    </ThreeStage>
  );
};
