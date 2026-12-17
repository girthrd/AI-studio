import React, { useMemo } from "react";
import * as THREE from "three";
import type { Cam } from "../gpu/cinematic/three";
import { rand } from "../gpu/cinematic/theme";
import { getLithoTextures, repeat } from "../lithography/shorts/textures";
import type { Shot } from "./types";

export type SceneProps = {
  frame: number;
  dur: number;
  v: number;
  accent: string;
  accentHot: string;
  accent2: string;
  shot: Shot;
};

/** 与光刻短片一致的 CC0 PBR 贴图集合，按模型尺度平铺 */
export const usePbr = () =>
  useMemo(() => {
    const t = getLithoTextures();
    return {
      brushedN: repeat(t.brushedNormal, 4, 4),
      brushedR: repeat(t.brushedRough, 4, 4),
      aluN: repeat(t.aluNormal, 2, 2),
      aluR: repeat(t.aluRough, 2, 2),
      plasticN: repeat(t.plasticNormal, 3, 3),
      plasticR: repeat(t.plasticRough, 3, 3),
    };
  }, []);

/** 统一的镜头预设：不同镜头承担推进、环绕、俯视与微距观察 */
export const shotCam = (
  shot: Shot,
  p: number,
  cfg: {
    r?: number;
    h?: number;
    look?: [number, number, number];
    fov?: number;
    a0?: number;
  } = {},
): Cam => {
  const r = cfg.r ?? 7.4;
  const h = cfg.h ?? 2.4;
  const look = cfg.look ?? [0, 0.3, 0];
  const fov = cfg.fov ?? 42;
  const a0 = cfg.a0 ?? -0.55;
  switch (shot) {
    case "wide": {
      const k = 1.16 - p * 0.14;
      return {
        pos: [Math.sin(a0 + p * 0.2) * r * k, h * k + 0.4, Math.cos(a0 + p * 0.2) * r * k],
        look,
        fov,
      };
    }
    case "mid": {
      const k = 0.96 - p * 0.06;
      return {
        pos: [Math.sin(a0 + p * 0.34) * r * k, h * 0.86 * k, Math.cos(a0 + p * 0.34) * r * k],
        look,
        fov,
      };
    }
    case "macro": {
      const k = 0.78 - p * 0.04;
      return {
        pos: [Math.sin(a0 + 0.25 + p * 0.3) * r * k, h * 0.62 + 0.3, Math.cos(a0 + 0.25 + p * 0.3) * r * k],
        look: [look[0], look[1] + 0.1, look[2]],
        fov: fov - 3,
      };
    }
    case "orbit": {
      return {
        pos: [
          Math.sin(a0 + 0.4 + p * 1.2) * r,
          h + Math.sin(p * 2.4) * 0.3,
          Math.cos(a0 + 0.4 + p * 1.2) * r,
        ],
        look,
        fov,
      };
    }
    case "top": {
      const k = 0.96 - p * 0.05;
      return {
        pos: [
          Math.sin(a0 + 0.35 + p * 0.26) * r * k,
          h * 2.15,
          Math.cos(a0 + 0.35 + p * 0.26) * r * k,
        ],
        look,
        fov,
      };
    }
    default: {
      return {
        pos: [Math.sin(a0 + p * 0.5) * r + p * 0.7, h * 0.94, Math.cos(a0 + p * 0.32) * r],
        look,
        fov,
      };
    }
  }
};

/** 体积光束：上细下宽的圆锥叠层，加色混合 */
export const Beam: React.FC<{
  from: [number, number, number];
  to: [number, number, number];
  rTop: number;
  rBottom: number;
  color?: string;
  opacity?: number;
  segments?: number;
}> = ({ from, to, rTop, rBottom, color = "#9B8CFF", opacity = 0.16, segments = 28 }) => {
  const { position, quaternion, height } = useMemo(() => {
    const a = new THREE.Vector3(...from);
    const b = new THREE.Vector3(...to);
    const dir = b.clone().sub(a);
    const len = dir.length();
    const mid = a.clone().add(b).multiplyScalar(0.5);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    return { position: [mid.x, mid.y, mid.z] as [number, number, number], quaternion: q, height: len };
  }, [from, to]);
  return (
    <group position={position} quaternion={quaternion}>
      <mesh>
        <cylinderGeometry args={[rTop, rBottom, height, segments, 1, true]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={opacity}
          depthWrite={false}
          side={THREE.DoubleSide}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
      <mesh scale={[0.55, 1, 0.55]}>
        <cylinderGeometry args={[rTop, rBottom, height, segments, 1, true]} />
        <meshBasicMaterial
          color="#FFFFFF"
          transparent
          opacity={opacity * 0.5}
          depthWrite={false}
          side={THREE.DoubleSide}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
    </group>
  );
};

/** 漂浮尘埃：增加空气感与景深层次 */
export const Dust: React.FC<{
  frame: number;
  count?: number;
  radius?: number;
  yTop?: number;
  yBottom?: number;
  color?: string;
  speed?: number;
  size?: number;
  opacity?: number;
}> = ({ frame, count = 90, radius = 2.4, yTop = 3.4, yBottom = -0.6, color = "#DCD4FF", speed = 0.004, size = 0.02, opacity = 0.6 }) => {
  const geometry = useMemo(() => {
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      const ang = rand(i * 2.1 + 0.4) * Math.PI * 2;
      const rad = Math.sqrt(rand(i * 5.7 + 1.3)) * radius;
      const span = yTop - yBottom;
      const y = yTop - ((rand(i * 3.3 + 7.1) + frame * speed) % 1) * span;
      positions.set([Math.cos(ang + frame * 0.0012) * rad, y, Math.sin(ang + frame * 0.0012) * rad], i * 3);
    }
    const buffer = new THREE.BufferGeometry();
    buffer.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    return buffer;
  }, [frame, count, radius, yTop, yBottom, speed]);
  return (
    <points geometry={geometry}>
      <pointsMaterial
        color={color}
        size={size}
        sizeAttenuation
        transparent
        depthWrite={false}
        opacity={opacity}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
};

/** 发光核心：实体发射球 + 加色光晕壳 */
export const GlowOrb: React.FC<{
  position: [number, number, number];
  radius: number;
  color: string;
  hot?: string;
  pulse?: number;
}> = ({ position, radius, color, hot = "#FFFFFF", pulse = 0 }) => (
  <group position={position}>
    <mesh>
      <sphereGeometry args={[radius, 28, 20]} />
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={2.2} metalness={0.2} roughness={0.28} />
    </mesh>
    <mesh scale={1.7 + pulse * 0.24}>
      <sphereGeometry args={[radius, 20, 14]} />
      <meshBasicMaterial color={hot} transparent opacity={0.16 + pulse * 0.14} depthWrite={false} blending={THREE.AdditiveBlending} />
    </mesh>
  </group>
);

/** 沿直线运动的粒子流（输入 → 输出） */
export const Stream: React.FC<{
  frame: number;
  from: [number, number, number];
  to: [number, number, number];
  count?: number;
  color?: string;
  speed?: number;
  spread?: number;
  size?: number;
  arc?: number;
  opacity?: number;
}> = ({ frame, from, to, count = 40, color = "#6FE4F5", speed = 0.018, spread = 0.12, size = 0.03, arc = 0.25, opacity = 0.9 }) => {
  const geometry = useMemo(() => {
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      const t = (frame * speed + rand(i * 1.7 + 0.3)) % 1;
      const ease = t * t * (3 - 2 * t);
      const jitter = (rand(i * 5.3 + 2.1) - 0.5) * spread;
      positions.set(
        [
          from[0] + (to[0] - from[0]) * ease + jitter * 0.5,
          from[1] + (to[1] - from[1]) * ease + Math.sin(ease * Math.PI) * arc + jitter * 0.6,
          from[2] + (to[2] - from[2]) * ease + jitter * 0.5,
        ],
        i * 3,
      );
    }
    const buffer = new THREE.BufferGeometry();
    buffer.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    return buffer;
  }, [frame, from, to, count, speed, spread, arc]);
  return (
    <points geometry={geometry}>
      <pointsMaterial
        color={color}
        size={size}
        sizeAttenuation
        transparent
        depthWrite={false}
        opacity={opacity}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
};

/** 环形冲击波：由 t 驱动扩散并淡出 */
export const PulseRing: React.FC<{
  position?: [number, number, number];
  rotation?: [number, number, number];
  radius: number;
  t: number;
  color: string;
  tube?: number;
}> = ({ position = [0, 0, 0], rotation = [Math.PI / 2, 0, 0], radius, t, color, tube = 0.014 }) => {
  const p = Math.max(0, Math.min(1, t));
  if (p <= 0 || p >= 1) return null;
  return (
    <mesh position={position} rotation={rotation} scale={0.4 + p * 1.1}>
      <torusGeometry args={[radius, tube, 8, 72]} />
      <meshBasicMaterial color={color} transparent opacity={(1 - p) * 0.55} depthWrite={false} blending={THREE.AdditiveBlending} />
    </mesh>
  );
};

/** 曲线管道：用于注意力弧、神经连接、星间链路等 */
export const ArcTube: React.FC<{
  curve: THREE.Curve<THREE.Vector3>;
  radius?: number;
  color: string;
  opacity?: number;
  segments?: number;
}> = ({ curve, radius = 0.014, color, opacity = 0.5, segments = 28 }) => {
  const geometry = useMemo(() => new THREE.TubeGeometry(curve, segments, radius, 6, false), [curve, radius, segments]);
  return (
    <mesh geometry={geometry}>
      <meshBasicMaterial color={color} transparent opacity={opacity} depthWrite={false} blending={THREE.AdditiveBlending} />
    </mesh>
  );
};
