import React, { useLayoutEffect, useMemo } from "react";
import { AbsoluteFill } from "remotion";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { C, SH, SW, progress, rand, tr } from "../../gpu/cinematic/theme";
import { DataStream, StageFloor, StudioLights, ThreeStage } from "../../gpu/cinematic/three";
import { FONT_BODY, FONT_CODE, FONT_DISPLAY } from "./fonts";
import { GRID, LithoCallout, LithoGradient, LithoScrim, LithoStat, LithoTitle } from "./ShortsOverlays";
import { getLithoTextures, repeat } from "./textures";

type ShotProps = { frame: number; dur: number };
const SIZE = { width: SW, height: SH };

/** 光刻专属配色：深紫外紫 + 冷蓝高光 + 铜金互连 */
export const L = {
  bg: "#04060E",
  violet: "#8B7BE8",
  violetHot: "#DCD4FF",
  violetDeep: "#5B4BD6",
  cyan: "#6FD8F0",
  cyanHot: "#CFEFFA",
  ice: "#AFC4EE",
  resist: "#7C5CE0",
  water: "#5FA8E8",
  copper: C.copper,
  gold: C.gold,
  goldHot: C.goldHot,
  steel: "#16202E",
};

const Shell: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <AbsoluteFill style={{ background: L.bg }}>{children}</AbsoluteFill>
);

/** CC0 影棚 HDRI（Poly Haven studio_small_08）作为 IBL：给金属与玻璃真实的环境反射 */
export const CinemaEnv: React.FC<{ intensity?: number }> = ({ intensity = 0.85 }) => {
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);
  useLayoutEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const hdr = getLithoTextures().hdr;
    const env = pmrem.fromEquirectangular(hdr);
    scene.environment = env.texture;
    scene.environmentIntensity = intensity;
    return () => {
      scene.environment = null;
      env.dispose();
      pmrem.dispose();
    };
  }, [gl, scene, intensity]);
  return null;
};

/** PBR 贴图（ambientCG CC0，512px 精简版）按模型尺度平铺 */
const usePbr = () => {
  return useMemo(() => {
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
};

/** 晶圆：圆形硅片 + 芯片网格；pattern 控制表面是否亮起精细图形 */
const WaferDisc: React.FC<{
  frame: number;
  radius?: number;
  position?: [number, number, number];
  rotation?: [number, number, number];
  reveal?: number;
  pattern?: number;
  accent?: string;
  gloss?: number;
  spin?: number;
}> = ({
  frame,
  radius = 1.7,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  reveal = 1,
  pattern = 1,
  accent = L.violet,
  gloss = 0.75,
  spin = 0,
}) => {
  const cells = useMemo(() => {
    const list: { x: number; z: number; order: number }[] = [];
    const step = radius * 0.115;
    const count = Math.floor(radius / step);
    for (let ix = -count; ix <= count; ix += 1) {
      for (let iz = -count; iz <= count; iz += 1) {
        const x = ix * step;
        const z = iz * step;
        if (Math.hypot(x, z) < radius * 0.88) {
          list.push({ x, z, order: (ix + count + (iz + count) * 0.62) / (count * 2.62 + 1) });
        }
      }
    }
    return { list, step };
  }, [radius]);

  const glint = 0.3 + Math.sin(frame * 0.035) * 0.1;
  const pbr = usePbr();

  return (
    <group position={position} rotation={rotation}>
      <group rotation={[0, spin, 0]}>
        {/* 硅片侧壁：拉丝金属 PBR */}
        <mesh>
          <cylinderGeometry args={[radius, radius, 0.045, 128]} />
          <meshPhysicalMaterial
            color="#1B2634"
            metalness={0.96}
            roughness={0.5}
            roughnessMap={pbr.brushedR}
            normalMap={pbr.brushedN}
            normalScale={new THREE.Vector2(0.35, 0.35)}
            clearcoat={0.4}
            clearcoatRoughness={0.22}
            envMapIntensity={1.7}
          />
        </mesh>
        {/* 硅片正面：镜面抛光 + 细微表面起伏 */}
        <mesh position={[0, 0.026, 0]}>
          <cylinderGeometry args={[radius * 0.995, radius * 0.995, 0.004, 128]} />
          <meshPhysicalMaterial
            color="#070D18"
            metalness={0.98}
            roughness={0.3}
            roughnessMap={pbr.aluR}
            normalMap={pbr.aluN}
            normalScale={new THREE.Vector2(0.1, 0.1)}
            clearcoat={0.55}
            clearcoatRoughness={0.14}
            envMapIntensity={1.9}
          />
        </mesh>
        {/* 上下倒角边缘：让晶圆轮廓有真实厚度 */}
        <mesh position={[0, 0.0225, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[radius * 0.998, 0.006, 10, 128]} />
          <meshStandardMaterial color="#2A3A50" metalness={0.95} roughness={0.32} envMapIntensity={1.4} />
        </mesh>
        <mesh position={[0, -0.0225, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[radius * 0.998, 0.006, 10, 128]} />
          <meshStandardMaterial color="#16202E" metalness={0.95} roughness={0.38} envMapIntensity={1.2} />
        </mesh>
        {cells.list.map((cell, index) => {
          const on = Math.max(0, Math.min(1, (reveal - cell.order) * 5));
          const shimmer = 0.55 + Math.sin(cell.x * 9 + cell.z * 7 - frame * 0.14) * 0.45;
          return (
            <mesh key={index} position={[cell.x, 0.031, cell.z]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[cells.step * 0.84, cells.step * 0.84]} />
              <meshStandardMaterial
                color={accent}
                emissive={accent}
                emissiveIntensity={(0.12 + pattern * shimmer * 1.1) * on}
                metalness={0.86}
                roughness={0.22}
                envMapIntensity={1.5}
                transparent
                opacity={0.18 + on * 0.55}
              />
            </mesh>
          );
        })}
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[radius * 1.002, 0.007, 8, 128]} />
          <meshBasicMaterial color={L.ice} transparent opacity={glint * gloss} />
        </mesh>
        <mesh position={[0, 0.028, radius * 0.93]}>
          <boxGeometry args={[radius * 0.2, 0.006, 0.02]} />
          <meshBasicMaterial color={L.violetHot} transparent opacity={0.55} />
        </mesh>
      </group>
    </group>
  );
};

/** 体积光束：上细下宽（或相反）的圆锥体叠层，加色混合 */
const Beam: React.FC<{
  from: [number, number, number];
  to: [number, number, number];
  rTop: number;
  rBottom: number;
  color?: string;
  opacity?: number;
  segments?: number;
}> = ({ from, to, rTop, rBottom, color = L.violet, opacity = 0.2, segments = 32 }) => {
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
        <meshBasicMaterial color={color} transparent opacity={opacity} depthWrite={false} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} />
      </mesh>
      <mesh scale={[0.55, 1, 0.55]}>
        <cylinderGeometry args={[rTop, rBottom, height, segments, 1, true]} />
        <meshBasicMaterial color={L.violetHot} transparent opacity={opacity * 0.6} depthWrite={false} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} />
      </mesh>
    </group>
  );
};

/** 沿垂直光轴向下漂移的尘埃粒子，体现光场与空气感 */
const DustField: React.FC<{
  frame: number;
  count?: number;
  radius?: number;
  yTop?: number;
  yBottom?: number;
  color?: string;
  speed?: number;
  size?: number;
  opacity?: number;
}> = ({ frame, count = 90, radius = 1.6, yTop = 3.2, yBottom = -1.2, color = L.violetHot, speed = 0.004, size = 0.016, opacity = 0.75 }) => {
  const geometry = useMemo(() => {
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      const ang = rand(i * 2.1 + 0.4) * Math.PI * 2;
      const rad = Math.sqrt(rand(i * 5.7 + 1.3)) * radius;
      const span = yTop - yBottom;
      const y = yTop - ((rand(i * 3.3 + 7.1) + frame * speed) % 1) * span;
      positions.set([Math.cos(ang + frame * 0.001) * rad, y, Math.sin(ang + frame * 0.001) * rad], i * 3);
    }
    const buffer = new THREE.BufferGeometry();
    buffer.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    return buffer;
  }, [frame, count, radius, yTop, yBottom, speed]);
  return (
    <points geometry={geometry}>
      <pointsMaterial color={color} size={size} sizeAttenuation transparent depthWrite={false} opacity={opacity} blending={THREE.AdditiveBlending} />
    </points>
  );
};

/** 光学透镜：扁球面玻璃 + 金属镜座环 */
const LensElement: React.FC<{
  y: number;
  radius: number;
  thickness?: number;
  opacity?: number;
  color?: string;
  frame?: number;
  highlight?: number;
}> = ({ y, radius, thickness = 0.26, opacity = 0.32, frame = 0, highlight = 0 }) => {
  const sheen = 0.5 + Math.sin(frame * 0.06 + y * 3) * 0.15;
  const pbr = usePbr();
  const notchAngles = Array.from({ length: 6 }, (_, i) => (i / 6) * Math.PI * 2 + 0.2);
  return (
    <group position={[0, y, 0]}>
      <mesh scale={[1, thickness / radius, 1]}>
        <sphereGeometry args={[radius, 64, 40]} />
        <meshPhysicalMaterial
          color="#E8F0FF"
          transmission={0.9}
          thickness={thickness * (1.4 + opacity * 1.2)}
          ior={1.52}
          roughness={0.015}
          metalness={0}
          clearcoat={1}
          clearcoatRoughness={0.02}
          attenuationColor="#8E7BFF"
          attenuationDistance={0.9 + opacity * 1.4}
          emissive={L.violet}
          emissiveIntensity={0.02 + highlight * 0.06}
          envMapIntensity={1.15}
          specularIntensity={1}
          /* 镀膜干涉色 + 真实色散，让高光边缘出现细微紫青分离 */
          iridescence={0.55}
          iridescenceIOR={1.38}
          iridescenceThicknessRange={[180, 520]}
          dispersion={1.4}
        />
      </mesh>
      {/* 镜片边缘的镀膜反光：紫、青双色分离 */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, thickness * 0.12, 0]}>
        <torusGeometry args={[radius * 0.93, 0.006, 8, 96]} />
        <meshBasicMaterial color={L.cyan} transparent opacity={0.14 + sheen * 0.1 + highlight * 0.12} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      {/* 主镜座环：拉丝金属 PBR */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[radius * 1.004, 0.016, 14, 112]} />
        <meshPhysicalMaterial
          color="#2B3A52"
          metalness={0.95}
          roughness={0.55}
          roughnessMap={pbr.brushedR}
          normalMap={pbr.brushedN}
          normalScale={new THREE.Vector2(0.45, 0.45)}
          clearcoat={0.4}
          envMapIntensity={1.8}
          emissive={L.violet}
          emissiveIntensity={0.08 + highlight * 0.25}
        />
      </mesh>
      {/* 压圈台阶与挡光环：体现真实镜头的多层机械结构 */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[radius * 1.028, 0.008, 12, 112]} />
        <meshStandardMaterial color="#1A2434" metalness={0.95} roughness={0.38} envMapIntensity={1.5} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, thickness * 0.2, 0]}>
        <torusGeometry args={[radius * 0.955, 0.005, 8, 96]} />
        <meshStandardMaterial color="#111827" metalness={0.9} roughness={0.42} envMapIntensity={1.2} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, -thickness * 0.16, 0]}>
        <torusGeometry args={[radius * 0.78, 0.004, 8, 96]} />
        <meshStandardMaterial color="#0D1420" metalness={0.9} roughness={0.45} envMapIntensity={1.1} />
      </mesh>
      {/* 镜座外缘的扳手卡槽 */}
      {notchAngles.map((ang, i) => (
        <mesh
          key={i}
          position={[Math.cos(ang) * radius * 1.022, 0, Math.sin(ang) * radius * 1.022]}
          rotation={[0, -ang, 0]}
        >
          <boxGeometry args={[0.014, 0.032, 0.036]} />
          <meshStandardMaterial color="#0F1724" metalness={0.92} roughness={0.4} envMapIntensity={1.3} />
        </mesh>
      ))}
      {/* 镀膜高光细环 */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[radius * 0.99, 0.008, 8, 96]} />
        <meshBasicMaterial color={L.violetHot} transparent opacity={0.18 + sheen * 0.22 + highlight * 0.2} />
      </mesh>
    </group>
  );
};

/** 掩模：透明石英基板 + 铬吸收层图形（明暗相间的版图） */
const Reticle: React.FC<{
  y: number;
  half?: number;
  frame: number;
  reveal?: number;
  tilt?: number;
}> = ({ y, half = 1.05, frame, reveal = 1, tilt = 0 }) => {
  const pbr = usePbr();
  const bars = useMemo(() => {
    const out: { x: number; z: number; w: number; d: number; order: number }[] = [];
    let idx = 0;
    for (let row = 0; row < 9; row += 1) {
      for (let col = 0; col < 9; col += 1) {
        const x = (col - 4) * (half * 0.19);
        const z = (row - 4) * (half * 0.19);
        if (Math.hypot(x, z) > half * 0.8) continue;
        const horizontal = (col + row) % 3 === 0;
        const w = horizontal ? half * 0.15 : half * 0.045;
        const d = horizontal ? half * 0.045 : half * 0.15;
        out.push({ x, z, w, d, order: idx / 80 });
        idx += 1;
      }
    }
    return out;
  }, [half]);
  const frameW = 0.07;
  return (
    <group position={[0, y, 0]} rotation={[tilt, 0, 0]}>
      <mesh>
        <boxGeometry args={[half * 2, 0.05, half * 2]} />
        <meshPhysicalMaterial color="#C4D6F5" transmission={0.78} thickness={0.2} ior={1.46} roughness={0.02} metalness={0} clearcoat={1} clearcoatRoughness={0.02} envMapIntensity={2} depthWrite={false} />
      </mesh>
      <mesh position={[0, 0.028, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[half * 2, half * 2]} />
        <meshBasicMaterial color={L.violet} transparent opacity={0.06 + reveal * 0.06} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      {bars.map((bar, i) => {
        const on = Math.max(0, Math.min(1, (reveal - bar.order) * 8));
        return (
          <mesh key={i} position={[bar.x, 0.036, bar.z]}>
            <boxGeometry args={[bar.w, 0.012, bar.d]} />
            <meshStandardMaterial color="#0B0F1A" metalness={0.9} roughness={0.3} emissive={L.violet} emissiveIntensity={0.35 + on * 0.25} />
          </mesh>
        );
      })}
      {/* 掩模铝合金边框：四边 + 四角压块，PBR 拉丝金属 */}
      {[
        { pos: [0, 0.008, half - frameW / 2] as [number, number, number], size: [half * 2, 0.06, frameW] as [number, number, number] },
        { pos: [0, 0.008, -half + frameW / 2] as [number, number, number], size: [half * 2, 0.06, frameW] as [number, number, number] },
        { pos: [half - frameW / 2, 0.008, 0] as [number, number, number], size: [frameW, 0.06, half * 2] as [number, number, number] },
        { pos: [-half + frameW / 2, 0.008, 0] as [number, number, number], size: [frameW, 0.06, half * 2] as [number, number, number] },
      ].map((edge, i) => (
        <mesh key={`edge-${i}`} position={edge.pos}>
          <boxGeometry args={edge.size} />
          <meshPhysicalMaterial
            color="#3C4A62"
            metalness={0.95}
            roughness={0.55}
            roughnessMap={pbr.aluR}
            normalMap={pbr.aluN}
            normalScale={new THREE.Vector2(0.4, 0.4)}
            clearcoat={0.3}
            envMapIntensity={1.7}
          />
        </mesh>
      ))}
      {[
        [half - 0.16, half - 0.16],
        [half - 0.16, -half + 0.16],
        [-half + 0.16, half - 0.16],
        [-half + 0.16, -half + 0.16],
      ].map(([x, z], i) => (
        <group key={`clamp-${i}`} position={[x, 0.045, z]}>
          <mesh>
            <boxGeometry args={[0.2, 0.05, 0.2]} />
            <meshStandardMaterial color="#243044" metalness={0.95} roughness={0.35} envMapIntensity={1.5} />
          </mesh>
          <mesh position={[0, 0.03, 0]}>
            <cylinderGeometry args={[0.032, 0.032, 0.02, 16]} />
            <meshStandardMaterial color="#9AA8C0" metalness={0.98} roughness={0.22} envMapIntensity={1.9} />
          </mesh>
        </group>
      ))}
      {/* 掩模对准标记：四边十字刻度 */}
      {[
        [half * 0.62, 0.038, half * 0.62],
        [-half * 0.62, 0.038, half * 0.62],
        [half * 0.62, 0.038, -half * 0.62],
        [-half * 0.62, 0.038, -half * 0.62],
      ].map(([x, yy, z], i) => (
        <group key={`mark-${i}`} position={[x, yy, z]}>
          <mesh>
            <boxGeometry args={[0.11, 0.006, 0.018]} />
            <meshBasicMaterial color={L.cyanHot} transparent opacity={0.5} />
          </mesh>
          <mesh>
            <boxGeometry args={[0.018, 0.006, 0.11]} />
            <meshBasicMaterial color={L.cyanHot} transparent opacity={0.5} />
          </mesh>
        </group>
      ))}
      <mesh>
        <boxGeometry args={[half * 2.04, 0.02, half * 2.04]} />
        <meshBasicMaterial color={L.ice} wireframe transparent opacity={0.12 + Math.sin(frame * 0.05) * 0.04} />
      </mesh>
    </group>
  );
};

export const S1Hook: React.FC<ShotProps> = ({ frame, dur }) => {
  const push = progress(frame, 0, dur);
  const reveal = progress(frame, 14, dur * 0.62);
  const scan = tr(frame, 10, dur * 0.7, 1.35, -1.25);
  const titleIn = tr(frame, 8, 34, 0, 1);
  return (
    <Shell>
      <ThreeStage
        {...SIZE}
        dpr={1.5}
        bg={L.bg}
        env={0.34}
        shadows
        filmic
        exposure={1.05}
        cam={{ pos: [Math.sin(-0.55 + push * 0.32) * (5.9 - push * 0.8) + 0.45, 2.15 - push * 0.25, Math.cos(-0.55 + push * 0.32) * (5.9 - push * 0.8)], look: [0, 0.05, 0], fov: 43 }}
      >
        <StudioLights keyIntensity={1.6} rimColor={L.violet} rimIntensity={28} fillColor={L.violetDeep} />
        <StageFloor y={-0.62} color="#05070F" />
        <group rotation={[0.04, -0.5 + push * 0.07, 0]}>
          <WaferDisc frame={frame} radius={1.72} position={[0, -0.12, 0]} reveal={reveal} pattern={0.95} accent={L.violet} />
          {/* 扫描紫光带 */}
          <mesh position={[0, 0.09, scan]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[3.1, 0.16]} />
            <meshBasicMaterial color={L.violetHot} transparent opacity={0.5} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} />
          </mesh>
          <Beam from={[0, 3.4, 0]} to={[0, 0.06, 0]} rTop={0.03} rBottom={1.15} opacity={0.11} color={L.violet} />
          <Beam from={[0, 3.4, 0]} to={[0, 0.06, 0]} rTop={0.015} rBottom={0.55} opacity={0.16} color={L.violetHot} />
          <DustField frame={frame} radius={1.5} yTop={3.0} yBottom={0.1} speed={0.0045} />
        </group>
        <CinemaEnv intensity={0.42} />
      </ThreeStage>
      <LithoGradient />
      <div
        style={{
          position: "absolute",
          left: GRID.margin,
          top: GRID.titleTop,
          width: GRID.contentWidth,
          opacity: titleIn,
          transform: `translateY(${(1 - titleIn) * 16}px)`,
          fontFamily: FONT_BODY,
          pointerEvents: "none",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <span style={{ width: 28, height: 1.5, background: "#9B8CFF", opacity: 0.8 }} />
          <span style={{ color: "#DCD4FF", fontFamily: FONT_CODE, fontWeight: 500, fontSize: 15, letterSpacing: 4.2, lineHeight: 1, textTransform: "uppercase" }}>
            EP.10 · LITHOGRAPHY
          </span>
        </div>
        <div
          style={{
            color: "#F6F8FD",
            fontFamily: FONT_DISPLAY,
            fontSize: 58,
            lineHeight: 1.34,
            letterSpacing: 2.5,
            marginTop: 26,
            fontWeight: 600,
            textShadow: "0 3px 0 rgba(0,0,0,0.22), 0 12px 40px rgba(0,0,0,0.86)",
            whiteSpace: "pre-line",
          }}
        >
          {"三纳米\n不是刻出来的\n是光印出来的"}
        </div>
        <div style={{ color: "rgba(182,200,226,0.76)", fontFamily: FONT_CODE, fontWeight: 400, fontSize: 12.5, letterSpacing: 3.6, lineHeight: 1.4, marginTop: 20, textTransform: "uppercase" }}>
          PRINTED WITH LIGHT · 193 nm DUV
        </div>
      </div>
      <LithoStat y={1336} value="3 nm" note="先进制程节点的图形尺度 · 以光刻为起点" color="#DCD4FF" opacity={tr(frame, dur * 0.34, dur * 0.56, 0, 1)} />
      <LithoCallout x={GRID.margin} y={1192} label="SILICON · PHOTORESIST" note="硅片与光刻胶，是光的画布" opacity={tr(frame, dur * 0.18, dur * 0.34, 0, 1)} />
    </Shell>
  );
};

export const S2Chain: React.FC<ShotProps> = ({ frame, dur }) => {
  const push = progress(frame, 0, dur);
  const steps = [
    { at: 0.06, color: L.cyan, label: "沉积", en: "DEPOSITION", note: "在晶圆上生长薄膜" },
    { at: 0.28, color: L.violetHot, label: "光刻", en: "LITHOGRAPHY", note: "用光把版图印进光刻胶" },
    { at: 0.5, color: L.ice, label: "刻蚀", en: "ETCH", note: "把图形转进材料" },
    { at: 0.68, color: L.gold, label: "注入", en: "IMPLANT", note: "改变导电类型，形成晶体管" },
  ];
  return (
    <Shell>
      <ThreeStage
        {...SIZE}
        dpr={1.5}
        bg={L.bg}
        env={0.34}
        shadows
        filmic
        exposure={1.05}
        cam={{ pos: [Math.sin(-0.6 + push * 0.42) * (5.8 - push * 0.45) + 0.35, 2.55 - push * 0.35, Math.cos(-0.6 + push * 0.42) * (5.8 - push * 0.45)], look: [0, 0.32, 0], fov: 43 }}
      >
        <StudioLights keyIntensity={1.8} rimColor={L.violet} rimIntensity={22} fillColor={L.violetDeep} />
        <StageFloor y={-0.62} color="#05070F" />
        <group rotation={[0.02, -0.42 + push * 0.12, 0]}>
          <WaferDisc frame={frame} radius={1.62} position={[0, -0.2, 0]} reveal={1} pattern={0.5} accent={L.violet} />
          {steps.map((step, index) => {
            const on = progress(frame, dur * step.at, dur * (step.at + 0.14));
            const lift = (1 - on) * 1.4;
            const y = 0.02 + index * 0.5 + lift;
            const isLitho = index === 1;
            return (
              <group key={step.label} position={[0, y, 0]} rotation={[0, (index - 1.5) * 0.08, 0]}>
                <mesh>
                  <boxGeometry args={[2.2, 0.07, 2.2]} />
                  <meshStandardMaterial
                    color={isLitho ? "#1E1A3C" : "#0E1622"}
                    metalness={0.92}
                    roughness={0.2}
                    emissive={step.color}
                    emissiveIntensity={0.04 + on * (isLitho ? 0.16 : 0.07)}
                    transparent
                    opacity={0.3 + on * 0.46}
                  />
                </mesh>
                <mesh>
                  <boxGeometry args={[2.22, 0.076, 2.22]} />
                  <meshBasicMaterial color={step.color} wireframe transparent opacity={0.12 * on} />
                </mesh>
                {/* 层上的版图图形 */}
                {Array.from({ length: 9 }, (_, i) => (
                  <mesh key={i} position={[0, 0.042, (i - 4) * 0.22]} rotation={[-Math.PI / 2, 0, 0]}>
                    <planeGeometry args={[1.7, i % 3 === 0 ? 0.035 : 0.06]} />
                    <meshBasicMaterial color={step.color} transparent opacity={(isLitho ? 0.55 : 0.25) * on} depthWrite={false} />
                  </mesh>
                ))}
                <mesh position={[0, 0.044, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                  <planeGeometry args={[2.24, 0.02]} />
                  <meshBasicMaterial color={step.color} transparent opacity={0.18 * on} depthWrite={false} />
                </mesh>
              </group>
            );
          })}
          <Beam from={[0, 3.3, 0]} to={[0, 0.6, 0]} rTop={0.03} rBottom={0.7} opacity={progress(frame, dur * 0.26, dur * 0.4) * 0.13} color={L.violetHot} />
          <DustField frame={frame} radius={1.2} yTop={2.7} yBottom={0.5} color={L.violetHot} speed={0.006} size={0.015} />
        </group>
        <CinemaEnv intensity={0.42} />
      </ThreeStage>
      <LithoGradient />
      <LithoScrim />
      <LithoTitle
        index="02 / THE PATTERNING ANCHOR"
        title={"每一层结构\n都先由光刻画出图形"}
        subtitle="DEPOSITION · LITHOGRAPHY · ETCH · IMPLANT"
        opacity={tr(frame, 6, 28, 0, 1)}
      />
      {steps.map((step, index) => {
        const on = progress(frame, dur * step.at, dur * (step.at + 0.1));
        return (
          <div
            key={step.label}
            style={{
              position: "absolute",
              left: GRID.margin,
              top: 1168 + index * 80,
              display: "flex",
              alignItems: "baseline",
              gap: 18,
              opacity: on,
              transform: `translateX(${(1 - on) * 22}px)`,
              fontFamily: FONT_BODY,
              pointerEvents: "none",
            }}
          >
            <span style={{ color: step.color, fontFamily: FONT_CODE, fontWeight: 500, fontSize: 13, letterSpacing: 2, width: 32 }}>0{index + 1}</span>
            <span style={{ color: "#F6F8FD", fontFamily: FONT_BODY, fontWeight: 500, fontSize: 27, letterSpacing: 2.5 }}>{step.label}</span>
            <span style={{ color: "rgba(214,227,244,0.86)", fontFamily: FONT_BODY, fontWeight: 400, fontSize: 15, letterSpacing: 1.2 }}>{step.note}</span>
          </div>
        );
      })}
      <div style={{ position: "absolute", left: GRID.margin, top: 1504, opacity: progress(frame, dur * 0.76, dur * 0.88), color: "rgba(182,200,226,0.6)", fontFamily: FONT_BODY, fontWeight: 400, fontSize: 13.5, letterSpacing: 1.6 }}>
        四大工艺循环往复 · 光刻决定每一层的图形基准
      </div>
    </Shell>
  );
};

export const S3Coat: React.FC<ShotProps> = ({ frame, dur }) => {
  const push = progress(frame, 0, dur);
  const spinUp = progress(frame, dur * 0.08, dur * 0.46);
  const spread = progress(frame, dur * 0.1, dur * 0.56);
  const bake = progress(frame, dur * 0.58, dur * 0.9);
  const spinAngle = frame * 0.02 + spinUp * (frame - dur * 0.08) * 0.085;
  const streamOn = progress(frame, 0, dur * 0.06) * (1 - progress(frame, dur * 0.38, dur * 0.5));
  const filmRadius = 0.35 + spread * 1.5;
  const pbr = usePbr();
  return (
    <Shell>
      <ThreeStage
        {...SIZE}
        dpr={1.5}
        bg={L.bg}
        env={0.34}
        shadows
        filmic
        exposure={1.05}
        cam={{ pos: [Math.sin(0.35 - push * 0.25) * (5.6 - push * 0.4) + 0.5, 2.65 - push * 0.3, Math.cos(0.35 - push * 0.25) * (5.6 - push * 0.4)], look: [0, 0.42, 0], fov: 43 }}
      >
        <StudioLights keyIntensity={1.7} rimColor={bake > 0.1 ? L.copper : L.violet} rimIntensity={20 + bake * 14} fillColor={L.violetDeep} />
        <StageFloor y={-0.7} color="#05070F" />
        {/* 匀胶机转盘：金属卡盘、同心导流槽、碗沿与电机轴 */}
        <group position={[0, 0, 0]}>
          <mesh position={[0, -0.46, 0]}>
            <cylinderGeometry args={[1.3, 1.5, 0.42, 96]} />
            <meshPhysicalMaterial
              color="#141C2A"
              metalness={0.9}
              roughness={0.55}
              roughnessMap={pbr.brushedR}
              normalMap={pbr.brushedN}
              normalScale={new THREE.Vector2(0.4, 0.4)}
              clearcoat={0.3}
              envMapIntensity={1.5}
            />
          </mesh>
          {/* 卡盘顶面同心导流环 */}
          {[0.55, 0.9, 1.2].map((r, i) => (
            <mesh key={`groove-${i}`} position={[0, -0.248, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[r, 0.01, 8, 72]} />
              <meshStandardMaterial color="#2B3A52" metalness={0.95} roughness={0.3} envMapIntensity={1.3} />
            </mesh>
          ))}
          <mesh position={[0, -0.25, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[1.32, 0.018, 10, 80]} />
            <meshBasicMaterial color={L.violet} transparent opacity={0.22 + spinUp * 0.2} />
          </mesh>
          {/* 防溅碗沿与底部电机轴 */}
          <mesh position={[0, -0.52, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[1.56, 0.032, 12, 96]} />
            <meshStandardMaterial color="#22304A" metalness={0.94} roughness={0.34} envMapIntensity={1.5} />
          </mesh>
          <mesh position={[0, -0.86, 0]}>
            <cylinderGeometry args={[0.24, 0.28, 0.4, 40]} />
            <meshStandardMaterial color="#1B2638" metalness={0.92} roughness={0.36} envMapIntensity={1.3} />
          </mesh>
        </group>
        <group rotation={[0, spinAngle, 0]}>
          <WaferDisc frame={frame} radius={1.62} position={[0, -0.2, 0]} rotation={[0, 0, 0]} reveal={1} pattern={0.35} accent={L.violet} />
          <group position={[0, -0.16, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <mesh>
              <circleGeometry args={[Math.min(1.6, filmRadius), 80]} />
              <meshPhysicalMaterial
                color={L.resist}
                transparent
                opacity={0.3 + spread * 0.42}
                roughness={0.35}
                roughnessMap={pbr.plasticR}
                normalMap={pbr.plasticN}
                normalScale={new THREE.Vector2(0.22, 0.22)}
                metalness={0.25}
                clearcoat={1}
                clearcoatRoughness={0.02}
                envMapIntensity={1.8}
                side={THREE.DoubleSide}
                emissive={L.violet}
                emissiveIntensity={0.18 + bakedGlow(bake)}
              />
            </mesh>
            {Array.from({ length: 5 }, (_, i) => (
              <mesh key={i} rotation={[0, 0, frame * 0.14 + i * 1.26]} position={[0, 0.005, 0]}>
                <ringGeometry args={[Math.min(1.58, filmRadius * (0.24 + i * 0.17)), Math.min(1.6, filmRadius * (0.24 + i * 0.17) + 0.03), 72]} />
                <meshBasicMaterial color={L.violetHot} transparent opacity={(0.12 + spinUp * 0.18) * (1 - bake * 0.5)} side={THREE.DoubleSide} depthWrite={false} blending={THREE.AdditiveBlending} />
              </mesh>
            ))}
          </group>
        </group>
        {/* 喷嘴与光刻胶液柱 */}
        <mesh position={[0.25, 2.35, 0.1]}>
          <cylinderGeometry args={[0.06, 0.11, 0.5, 32]} />
          <meshPhysicalMaterial color="#4C5F7C" metalness={0.92} roughness={0.55} roughnessMap={pbr.brushedR} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.4, 0.4)} clearcoat={0.3} envMapIntensity={1.5} />
        </mesh>
        <mesh position={[0.25, 2.11, 0.1]}>
          <torusGeometry args={[0.085, 0.014, 10, 40]} />
          <meshStandardMaterial color="#2A3648" metalness={0.95} roughness={0.35} envMapIntensity={1.4} />
        </mesh>
        <mesh position={[0.25, 2.06, 0.1]}>
          <cylinderGeometry args={[0.035, 0.02, 0.08, 24]} />
          <meshStandardMaterial color="#9BB4D8" metalness={0.9} roughness={0.2} />
        </mesh>
        <Beam from={[0.25, 2.02, 0.1]} to={[0.0, -0.12, 0.0]} rTop={0.03} rBottom={0.02} color={L.resist} opacity={streamOn * 0.55} />
        {/* 旋涂甩出的胶滴 */}
        {Array.from({ length: 26 }, (_, i) => {
          const phase = (rand(i * 2.7) + frame * 0.03) % 1;
          const ang = rand(i * 5.1) * Math.PI * 2 + spinAngle * 0.4;
          const rad = 1.6 + phase * 1.5;
          return (
            <mesh key={i} position={[Math.cos(ang) * rad, -0.1 - phase * phase * 0.5, Math.sin(ang) * rad]}>
              <sphereGeometry args={[0.016, 8, 8]} />
              <meshBasicMaterial color={L.violetHot} transparent opacity={spinUp * (1 - phase) * 0.55} />
            </mesh>
          );
        })}
        {/* 软烘热流 */}
        {bake > 0.01
          ? Array.from({ length: 18 }, (_, i) => {
              const phase = (rand(i * 3.7) + frame * 0.012) % 1;
              const rad = 0.4 + rand(i * 7.3) * 1.1;
              const ang = rand(i * 4.9) * Math.PI * 2;
              return (
                <mesh key={i} position={[Math.cos(ang) * rad, -0.1 + phase * 1.4, Math.sin(ang) * rad]}>
                  <sphereGeometry args={[0.012, 6, 6]} />
                  <meshBasicMaterial color={L.copper} transparent opacity={bake * Math.sin(phase * Math.PI) * 0.6} blending={THREE.AdditiveBlending} depthWrite={false} />
                </mesh>
              );
            })
          : null}
        <DustField frame={frame} radius={1.4} yTop={2.8} yBottom={0.0} color={bake > 0.4 ? L.copper : L.violetHot} speed={0.004} size={0.013} />
        <CinemaEnv intensity={0.42} />
      </ThreeStage>
      <LithoGradient />
      <LithoTitle index="03 / SPIN COATING" title={"旋转涂覆\n百纳米厚的均匀薄膜"} subtitle="SPIN COAT · SOFT BAKE" opacity={tr(frame, 6, 28, 0, 1)} />
      <LithoStat y={1184} value="~100 nm" note="光刻胶膜厚量级 · 随工艺与胶种不同" opacity={progress(frame, dur * 0.3, dur * 0.42)} />
      <LithoCallout x={GRID.margin} y={1312} label="SOFT BAKE" note="加热让溶剂挥发，薄膜定型" color={L.copper} opacity={progress(frame, dur * 0.6, dur * 0.72)} />
    </Shell>
  );
};

const bakedGlow = (bake: number) => bake * 0.22;

export const S4Duv: React.FC<ShotProps> = ({ frame, dur }) => {
  const push = progress(frame, 0, dur);
  const retIn = progress(frame, 0, dur * 0.2);
  const lightOn = progress(frame, dur * 0.04, dur * 0.24);
  const field = progress(frame, dur * 0.3, dur * 0.64);
  const rays = [-0.76, -0.57, -0.38, -0.19, 0, 0.19, 0.38, 0.57, 0.76];
  const pbr = usePbr();
  return (
    <Shell>
      <ThreeStage
        {...SIZE}
        dpr={1.5}
        bg={L.bg}
        env={0.34}
        shadows
        filmic
        exposure={1.05}
        cam={{ pos: [Math.sin(0.42 - push * 0.18) * (5.05 - push * 0.85), 1.75 - push * 1.05, Math.cos(0.42 - push * 0.18) * (5.05 - push * 0.85)], look: [0, 0.34 - push * 0.27, 0], fov: 43 }}
      >
        <StudioLights keyIntensity={1.6} rimColor={L.violet} rimIntensity={24} fillColor={L.violetDeep} />
        <StageFloor y={-1.25} color="#05070F" />
        {/* 193 nm 深紫外光源 */}
        <group position={[0, 2.4, 0]}>
          <mesh>
            <cylinderGeometry args={[0.36, 0.5, 0.3, 64]} />
            <meshPhysicalMaterial
              color="#182238"
              metalness={0.92}
              roughness={0.5}
              roughnessMap={pbr.brushedR}
              normalMap={pbr.brushedN}
              normalScale={new THREE.Vector2(0.4, 0.4)}
              clearcoat={0.35}
              envMapIntensity={1.6}
            />
          </mesh>
          {/* 光源外壳散热环：三层阶梯金属环 */}
          {[
            { y: -0.1, r: 0.485 },
            { y: -0.01, r: 0.445 },
            { y: 0.08, r: 0.405 },
          ].map((ring, i) => (
            <mesh key={`fin-${i}`} position={[0, ring.y, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[ring.r, 0.022, 10, 64]} />
              <meshStandardMaterial color="#2C3A52" metalness={0.95} roughness={0.32} envMapIntensity={1.5} />
            </mesh>
          ))}
          <mesh position={[0, 0.17, 0]}>
            <cylinderGeometry args={[0.22, 0.3, 0.06, 40]} />
            <meshStandardMaterial color="#101a2b" metalness={0.9} roughness={0.38} envMapIntensity={1.2} />
          </mesh>
          <mesh position={[0, -0.17, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.44, 0.028, 10, 64]} />
            <meshBasicMaterial color={L.violetHot} transparent opacity={0.55 * lightOn} />
          </mesh>
          <mesh position={[0, -0.18, 0]}>
            <cylinderGeometry args={[0.42, 0.42, 0.02, 40]} />
            <meshBasicMaterial color={L.violetHot} transparent opacity={0.35 * lightOn} blending={THREE.AdditiveBlending} depthWrite={false} />
          </mesh>
        </group>
        <Beam from={[0, 2.24, 0]} to={[0, 0.84, 0]} rTop={0.4} rBottom={0.95} opacity={0.13 * lightOn} color={L.violet} />
        <Beam from={[0, 2.24, 0]} to={[0, 0.84, 0]} rTop={0.18} rBottom={0.48} opacity={0.16 * lightOn} color={L.violetHot} />
        <group rotation={[0, 0.34 - push * 0.16, 0]}>
          <Reticle y={0.72} half={1.0} frame={frame} reveal={retIn} />
          {/* 掩模处的横向变形光斑：模拟镜头眩光 */}
          <group position={[0, 0.82, 0]} rotation={[0, 0.5 - push * 0.45, 0]}>
            <mesh>
              <planeGeometry args={[3.8, 0.05]} />
              <meshBasicMaterial color={L.violetHot} transparent opacity={0.34 * lightOn} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} />
            </mesh>
            <mesh rotation={[0, 0, Math.PI / 2]}>
              <planeGeometry args={[1.5, 0.035]} />
              <meshBasicMaterial color={L.violetHot} transparent opacity={0.26 * lightOn} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} />
            </mesh>
          </group>
          {/* 掩模下方的空间光场：明暗相间的平行光束 */}
          {rays.map((x, i) => {
            const bright = 0.45 + 0.55 * Math.abs(Math.sin(i * 1.9 + 0.7));
            return (
              <Beam
                key={i}
                from={[x, 0.64, 0]}
                to={[x * 0.86, -0.62, 0]}
                rTop={0.042}
                rBottom={0.055}
                opacity={lightOn * field * bright * 0.3}
                color={i % 3 === 1 ? L.violetHot : L.violet}
              />
            );
          })}
          <group position={[0, -0.82, 0]}>
            <WaferDisc frame={frame} radius={1.3} reveal={1} pattern={0.2 + field * 0.9} accent={L.violet} gloss={1} />
          </group>
        </group>
        <DustField frame={frame} radius={1.25} yTop={2.3} yBottom={-0.5} color={L.violetHot} speed={0.005} size={0.015} />
        <CinemaEnv intensity={0.42} />
      </ThreeStage>
      <LithoGradient />
      <LithoScrim />
      <LithoTitle index="04 / DUV & RETICLE" title={"193 纳米深紫外光\n穿过透射式掩模"} subtitle="TRANSMISSIVE RETICLE · AERIAL IMAGE" opacity={tr(frame, 6, 28, 0, 1)} />
      <LithoStat y={1152} value="193 nm" note="ArF 深紫外准分子激光波长" color="#DCD4FF" opacity={progress(frame, dur * 0.12, dur * 0.26)} />
      <LithoCallout x={GRID.margin} y={1296} label="RETICLE · 掩模" note="透明石英 + 铬吸收层，把设计版图编码成明暗光场" opacity={progress(frame, dur * 0.42, dur * 0.56)} />
    </Shell>
  );
};

export const S5Optics: React.FC<ShotProps> = ({ frame, dur }) => {
  const push = progress(frame, 0, dur);
  const focus = progress(frame, dur * 0.08, dur * 0.5);
  const immerse = progress(frame, dur * 0.5, dur * 0.78);
  const waterFill = progress(frame, dur * 0.54, dur * 0.72);
  const camY = 2.15 - push * 2.0;
  const lookY = 0.9 - push * 1.6;
  const lenses = [
    { y: 2.0, r: 0.92, o: 0.3 },
    { y: 1.36, r: 0.8, o: 0.32 },
    { y: 0.74, r: 0.66, o: 0.34 },
    { y: 0.16, r: 0.52, o: 0.36 },
    { y: -0.34, r: 0.36, o: 0.4 },
  ];
  return (
    <Shell>
      <ThreeStage
        {...SIZE}
        dpr={1.5}
        bg={L.bg}
        env={0.34}
        shadows
        filmic
        exposure={1.05}
        cam={{ pos: [Math.sin(0.36 - push * 0.25) * (4.75 - push * 0.7), camY, Math.cos(0.36 - push * 0.25) * (4.75 - push * 0.7)], look: [0, lookY, 0], fov: 43 }}
      >
        <StudioLights keyIntensity={1.5} rimColor={L.violet} rimIntensity={18} fillColor={L.water} />
        <StageFloor y={-1.5} color="#05070F" />
        <group rotation={[0, 0.3 + push * 0.25, 0]}>
          {/* 入射光：宽束，经镜头组逐级收窄 */}
          <Beam from={[0, 3.2, 0]} to={[0, 1.95, 0]} rTop={0.2} rBottom={0.86} opacity={0.13} color={L.violet} />
          <Beam from={[0, 3.2, 0]} to={[0, 1.95, 0]} rTop={0.08} rBottom={0.42} opacity={0.16} color={L.violetHot} />
          {lenses.map((lens, i) => (
            <LensElement key={i} y={lens.y} radius={lens.r} opacity={lens.o} frame={frame} highlight={focus * (1 - i * 0.12)} />
          ))}
          {/* 镜筒导轨与上下固定环：把独立镜片连接成真实投影物镜模组 */}
          {Array.from({ length: 3 }, (_, i) => {
            const ang = (i / 3) * Math.PI * 2 + 0.55;
            return (
              <mesh key={`rod-${i}`} position={[Math.cos(ang) * 1.0, 0.82, Math.sin(ang) * 1.0]}>
                <cylinderGeometry args={[0.018, 0.018, 2.78, 16]} />
                <meshPhysicalMaterial color="#56657E" metalness={0.98} roughness={0.32} clearcoat={0.4} envMapIntensity={1.9} />
              </mesh>
            );
          })}
          {[2.22, -0.58].map((y, i) => (
            <mesh key={`cage-${i}`} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[1.0, 0.024, 12, 96]} />
              <meshPhysicalMaterial color="#3E4C64" metalness={0.96} roughness={0.35} clearcoat={0.3} envMapIntensity={1.8} />
            </mesh>
          ))}
          {/* 4:1 缩束光锥 */}
          <Beam from={[0, 1.95, 0]} to={[0, -0.58, 0]} rTop={0.82} rBottom={0.055} opacity={0.11 * focus} color={L.violet} />
          <Beam from={[0, 1.95, 0]} to={[0, -0.58, 0]} rTop={0.5} rBottom={0.03} opacity={0.14 * focus} color={L.violetHot} />
          {/* 浸没水膜：末片透镜与晶圆之间 */}
          <group position={[0, -0.74, 0]}>
            <mesh scale={[1, 0.3, 1]}>
              <sphereGeometry args={[0.34, 40, 24]} />
              <meshPhysicalMaterial
                color={L.water}
                transparent
                opacity={0.16 + waterFill * 0.4}
                roughness={0.02}
                metalness={0.05}
                clearcoat={1}
                emissive={L.water}
                emissiveIntensity={0.1 + immerse * 0.28}
                depthWrite={false}
              />
            </mesh>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.31, 0.012, 8, 56]} />
              <meshBasicMaterial color={L.cyanHot} transparent opacity={waterFill * 0.55} />
            </mesh>
            {Array.from({ length: 14 }, (_, i) => {
              const ang = rand(i * 3.1) * Math.PI * 2 + frame * 0.02;
              const rad = 0.12 + rand(i * 7.7) * 0.2;
              const lift = ((rand(i * 2.3) + frame * 0.01) % 1) * 0.26;
              return (
                <mesh key={i} position={[Math.cos(ang) * rad, -0.1 + lift, Math.sin(ang) * rad]}>
                  <sphereGeometry args={[0.01, 6, 6]} />
                  <meshBasicMaterial color={L.cyanHot} transparent opacity={waterFill * Math.sin(lift / 0.26 * Math.PI) * 0.6} blending={THREE.AdditiveBlending} depthWrite={false} />
                </mesh>
              );
            })}
          </group>
          {/* 晶圆与焦面光斑 */}
          <WaferDisc frame={frame} radius={1.35} position={[0, -1.02, 0]} reveal={1} pattern={0.3 + focus * 0.8} accent={L.violet} gloss={1} />
          <mesh position={[0, -0.98, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.09 + focus * 0.05 + Math.sin(frame * 0.25) * 0.008, 32]} />
            <meshBasicMaterial color={L.violetHot} transparent opacity={0.45 + focus * 0.35} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} />
          </mesh>
          {/* 焦面光晕 */}
          <mesh position={[0, -0.965, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[1.05 * (0.4 + focus * 0.6), 0.018]} />
            <meshBasicMaterial color={L.cyanHot} transparent opacity={focus * 0.34} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[0, -0.965, 0]} rotation={[-Math.PI / 2, 0.6, 0]}>
            <planeGeometry args={[0.8 * (0.4 + focus * 0.6), 0.016]} />
            <meshBasicMaterial color={L.violetHot} transparent opacity={focus * 0.36} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} />
          </mesh>
          {[-0.3, 0, 0.3].map((z, i) => (
            <mesh key={i} position={[0, -0.97, z]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[1.5, 0.05]} />
              <meshBasicMaterial color={L.violetHot} transparent opacity={focus * (0.14 + 0.08 * Math.sin(frame * 0.2 + i))} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} />
            </mesh>
          ))}
        </group>
        <DustField frame={frame} radius={1.1} yTop={3.0} yBottom={-0.4} color={L.violetHot} speed={0.006} size={0.013} />
        <CinemaEnv intensity={0.42} />
      </ThreeStage>
      <LithoGradient />
      <LithoScrim />
      <LithoTitle index="05 / PROJECTION OPTICS" title={"高精度镜头组\n按 4:1 缩小成像"} subtitle="PROJECTION LENS · IMMERSION" opacity={tr(frame, 6, 28, 0, 1)} />
      <LithoStat y={1128} value="4 : 1" note="掩模图形经投影物镜缩小四倍" opacity={progress(frame, dur * 0.1, dur * 0.24)} />
      <LithoStat y={1240} value="NA 1.35" note="浸没式光刻 · 以水替代空气提高数值孔径" color={L.cyanHot} opacity={progress(frame, dur * 0.54, dur * 0.68)} />
      <LithoCallout x={GRID.margin} y={1384} label="IMMERSION WATER" note="水折射率约 1.44 · 让更细的线条成为可能" color={L.water} opacity={progress(frame, dur * 0.62, dur * 0.76)} />
      <div style={{ position: "absolute", left: GRID.margin, top: 1488, opacity: tr(frame, dur * 0.8, dur * 0.9, 0, 1), color: "rgba(182,200,226,0.6)", fontFamily: FONT_BODY, fontWeight: 400, fontSize: 13.5, letterSpacing: 1.6 }}>
        数值孔径示意 · 实际光学系统由数十片镜片组成
      </div>
    </Shell>
  );
};

export const S6Develop: React.FC<ShotProps> = ({ frame, dur }) => {
  const push = progress(frame, 0, dur);
  const flow = progress(frame, dur * 0.12, dur * 0.72);
  const dissolve = progress(frame, dur * 0.24, dur * 0.7);
  const lines = Array.from({ length: 7 }, (_, i) => (i - 3) * 0.34);
  const frontX = -2.3 + flow * 4.6;
  const liquidOn = progress(frame, dur * 0.05, dur * 0.18);
  return (
    <Shell>
      <ThreeStage
        {...SIZE}
        dpr={1.5}
        bg={L.bg}
        env={0.34}
        shadows
        filmic
        exposure={1.05}
        cam={{ pos: [Math.sin(0.28 - push * 0.2) * (5.15 - push * 0.65), 1.95 - push * 0.35, Math.cos(0.28 - push * 0.2) * (5.15 - push * 0.65)], look: [0, -0.3, 0], fov: 42 }}
      >
        <StudioLights keyIntensity={1.8} rimColor={L.violet} rimIntensity={22} fillColor={L.water} />
        <StageFloor y={-0.85} color="#05070F" />
        <group rotation={[0, 0.14 + push * 0.16, 0]}>
          <WaferDisc frame={frame} radius={1.95} position={[0, -0.52, 0]} reveal={1} pattern={0.3 + dissolve * 0.85} accent={L.violet} gloss={1} />
          {/* 留存的未曝光光刻胶线条 */}
          {lines.map((x, i) => {
            const h = 0.07;
            const settle = Math.min(1, dissolve * 1.3);
            return (
              <mesh key={i} position={[x, -0.47 + h / 2, 0]}>
                <boxGeometry args={[0.12, h, 2.4]} />
                <meshStandardMaterial
                  color="#4B3A9E"
                  emissive={L.violet}
                  emissiveIntensity={0.25 + settle * 0.5}
                  metalness={0.55}
                  roughness={0.25}
                  transparent
                  opacity={0.55 + settle * 0.4}
                />
              </mesh>
            );
          })}
          {/* 被曝光、可溶解的区域：显影液扫过后逐渐消失 */}
          {lines.map((x, i) => {
            const gap = x + 0.17;
            const gone = progress(flow, 0.12 + (i / lines.length) * 0.35, 0.42 + (i / lines.length) * 0.35);
            const remain = 1 - gone;
            if (remain <= 0.02) return null;
            const h = Math.max(0.001, 0.05 * remain);
            return (
              <group key={`ex-${i}`} position={[gap, -0.45, 0]}>
                <mesh position={[0, h / 2, 0]}>
                  <boxGeometry args={[0.13, h, 2.3]} />
                  <meshStandardMaterial color="#6E58CC" emissive={L.violet} emissiveIntensity={0.35 * remain} metalness={0.25} roughness={0.3} transparent opacity={remain * 0.78} />
                </mesh>
                {gone > 0.05
                  ? Array.from({ length: 4 }, (_, k) => {
                      const t = (rand(i * 3.3 + k * 1.7) + gone * 1.3) % 1;
                      return (
                        <mesh key={k} position={[Math.sin(i + k) * 0.04, 0.02 + t * 0.75, (rand(i + k * 4.1) - 0.5) * 1.9]}>
                          <sphereGeometry args={[0.013, 6, 6]} />
                          <meshBasicMaterial color={L.violetHot} transparent opacity={(1 - t) * gone * 0.6} blending={THREE.AdditiveBlending} depthWrite={false} />
                        </mesh>
                      );
                    })
                  : null}
              </group>
            );
          })}
          {/* 显影液波前 */}
          <mesh position={[frontX, -0.42, 0]} rotation={[-Math.PI / 2, 0, 0]} visible={liquidOn > 0.02 && flow < 1}>
            <planeGeometry args={[0.34, 3.7]} />
            <meshBasicMaterial color={L.cyanHot} transparent opacity={0.8 * liquidOn * (1 - flow * 0.45)} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[frontX - 0.3, -0.425, 0]} rotation={[-Math.PI / 2, 0, 0]} visible={liquidOn > 0.02 && flow < 1}>
            <planeGeometry args={[0.85, 3.7]} />
            <meshBasicMaterial color={L.water} transparent opacity={0.34 * liquidOn} depthWrite={false} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} />
          </mesh>
          <Beam from={[frontX, 1.4, 0]} to={[frontX, -0.4, 0]} rTop={0.05} rBottom={0.28} opacity={0.1 * liquidOn * (1 - flow)} color={L.cyanHot} />
          <DustField frame={frame} radius={1.5} yTop={1.6} yBottom={-0.3} color={L.violetHot} speed={0.006} size={0.014} />
        </group>
        <CinemaEnv intensity={0.42} />
      </ThreeStage>
      <LithoGradient />
      <LithoScrim />
      <LithoTitle index="06 / DEVELOPMENT" title={"显影之后\n图形留在硅片上"} subtitle="POST-EXPOSURE BAKE · DEVELOP" opacity={tr(frame, 6, 28, 0, 1)} />
      <LithoStat y={1128} value="PEB → DEVELOP" note="后烘后送入显影液，曝光区域溶解" opacity={progress(frame, dur * 0.1, dur * 0.24)} />
      <LithoCallout x={GRID.margin} y={1304} label="POSITIVE RESIST" note="正性光刻胶：见光分解，显影后留下未曝光图形" opacity={progress(frame, dur * 0.42, dur * 0.56)} />
    </Shell>
  );
};

export const S7Stack: React.FC<ShotProps> = ({ frame, dur }) => {
  const push = progress(frame, 0, dur);
  const etch = progress(frame, dur * 0.04, dur * 0.2);
  const strip = progress(frame, dur * 0.18, dur * 0.3);
  const layers = 8;
  const towerStart = 0.28;
  const reveal = progress(frame, dur * 0.84, dur * 0.96);
  const camAngle = -0.62 + push * 0.74;
  const camY = 2.75 - push * 0.32;
  const lookY = -0.1 + progress(frame, dur * towerStart, dur * 0.92) * 0.26;
  const grid = Array.from({ length: 5 }, (_, i) => (i - 2) * 0.37);
  const dist = 5.65 * (1 - reveal * 0.13);
  const pbr = usePbr();
  // 倒角几何：让铜布线与介质层边缘有真实高光过渡，而不是生硬直角
  const copperGeom = useMemo(() => new RoundedBoxGeometry(0.075, 0.024, 1.9, 2, 0.009), []);
  const dielGeom = useMemo(() => new RoundedBoxGeometry(2.05, 0.03, 2.05, 2, 0.011), []);
  const viaGeom = useMemo(() => new THREE.CylinderGeometry(0.026, 0.026, 0.14, 16), []);
  const baseGeom = useMemo(() => new RoundedBoxGeometry(2.6, 0.34, 2.6, 3, 0.025), []);
  return (
    <Shell>
      <ThreeStage
        {...SIZE}
        dpr={1.5}
        bg={L.bg}
        env={0.34}
        shadows
        filmic
        exposure={1.05}
        cam={{ pos: [Math.sin(camAngle) * dist, camY, Math.cos(camAngle) * dist], look: [0, lookY, 0], fov: 43 }}
      >
        <StudioLights keyIntensity={1.7} rimColor={L.copper} rimIntensity={22} fillColor={L.violetDeep} />
        <StageFloor y={-0.95} color="#05070F" />
        {/* 衬底与已完成刻蚀的图形 */}
        <group position={[0, -0.76, 0]}>
          <mesh geometry={baseGeom}>
            <meshStandardMaterial color="#16243A" metalness={0.85} roughness={0.55} roughnessMap={pbr.brushedR} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.3, 0.3)} />
          </mesh>
          {grid.map((x, i) => (
            <mesh key={i} position={[x, 0.19 - etch * 0.035, 0]}>
              <boxGeometry args={[0.18, 0.05 + etch * 0.07, 2.2]} />
              <meshStandardMaterial color="#2A3B54" emissive={L.violet} emissiveIntensity={0.14 + etch * 0.4} metalness={0.8} roughness={0.3} />
            </mesh>
          ))}
          {/* 剩余光刻胶：去胶后淡出 */}
          {grid.map((x, i) => (
            <mesh key={`r-${i}`} position={[x, 0.34, 0]} visible={strip < 0.98}>
              <boxGeometry args={[0.18, 0.1 * (1 - strip) + 0.004, 2.2]} />
              <meshStandardMaterial color="#5B48B8" emissive={L.violet} emissiveIntensity={0.5 * (1 - strip)} transparent opacity={0.75 * (1 - strip)} />
            </mesh>
          ))}
        </group>
        {/* 多层互连堆叠：每层介质 + 铜互连线 + 通孔 */}
        <group position={[0, -0.56, 0]}>
          {Array.from({ length: layers }, (_, layer) => {
            const at = towerStart + (layer / layers) * 0.52;
            const on = progress(frame, dur * at, dur * (at + 0.06));
            if (on <= 0.005) return null;
            const y = layer * 0.135 + (1 - on) * 0.35;
            const alongZ = layer % 2 === 0;
            const yaw = alongZ ? 0 : Math.PI / 2;
            return (
              <group key={layer} position={[0, y, 0]} rotation={[0, yaw, 0]}>
                <mesh geometry={dielGeom}>
                  <meshPhysicalMaterial
                    color="#22335C"
                    transparent
                    opacity={0.24 * on}
                    roughness={0.4}
                    roughnessMap={pbr.plasticR}
                    normalMap={pbr.plasticN}
                    normalScale={new THREE.Vector2(0.18, 0.18)}
                    metalness={0.25}
                    clearcoat={1}
                    clearcoatRoughness={0.04}
                    envMapIntensity={2}
                    depthWrite={false}
                    emissive={L.violet}
                    emissiveIntensity={0.07 * on}
                  />
                </mesh>
                <mesh>
                  <boxGeometry args={[2.07, 0.036, 2.07]} />
                  <meshBasicMaterial color={L.violet} wireframe transparent opacity={0.15 * on} />
                </mesh>
                {grid.map((x, i) => {
                  const pulse = 0.5 + 0.5 * Math.sin(frame * 0.1 + layer * 0.9 + i * 0.7);
                  return (
                    <mesh key={i} position={[x, 0.026, 0]} geometry={copperGeom}>
                      <meshStandardMaterial
                        color="#B57A50"
                        emissive={L.gold}
                        emissiveIntensity={(0.015 + pulse * 0.06) * on}
                        metalness={0.98}
                        roughness={0.45}
                        roughnessMap={pbr.brushedR}
                        normalMap={pbr.brushedN}
                        normalScale={new THREE.Vector2(0.3, 0.3)}
                        envMapIntensity={1.9}
                        transparent
                        opacity={on}
                      />
                    </mesh>
                  );
                })}
                {/* 通孔：连接上下两层 */}
                {layer > 0
                  ? [grid[1], grid[3], grid[0]].map((x, k) => (
                      <mesh key={`v-${k}`} position={[k === 2 ? 1.65 : x, -0.068, grid[(k * 2 + layer) % grid.length]]} geometry={viaGeom}>
                        <meshStandardMaterial color={L.goldHot} emissive={L.goldHot} emissiveIntensity={(0.18 + 0.16 * Math.sin(frame * 0.14 + k + layer)) * on} metalness={0.96} roughness={0.18} envMapIntensity={2.2} transparent opacity={on} />
                      </mesh>
                    ))
                  : null}
              </group>
            );
          })}
          {/* 顶部循环光刻的光环，呼应“上百次循环” */}
          {progress(frame, dur * 0.6, dur * 0.72) > 0.01 ? (
            <group position={[0, layers * 0.135 + 0.55, 0]}>
              <Beam from={[0, 1.1, 0]} to={[0, 0.0, 0]} rTop={0.04} rBottom={0.85 * progress(frame, dur * 0.6, dur * 0.72)} opacity={0.13 * progress(frame, dur * 0.6, dur * 0.72)} color={L.violetHot} />
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.86, 0.012, 8, 80]} />
                <meshBasicMaterial color={L.violetHot} transparent opacity={0.4 * progress(frame, dur * 0.6, dur * 0.72) * (1 - reveal)} blending={THREE.AdditiveBlending} />
              </mesh>
            </group>
          ) : null}
        </group>
        <DataStream frame={frame} from={[-0.2, 1.7, 1.9]} to={[1.1, 1.3, -0.6]} count={50} spread={0.5} color={L.goldHot} speed={0.007} lift={0.7} size={0.015} />
        <DustField frame={frame} radius={1.4} yTop={2.6} yBottom={-0.5} color={L.violetHot} speed={0.005} size={0.012} />
        <CinemaEnv intensity={0.42} />
      </ThreeStage>
      <LithoGradient />
      <LithoScrim />
      <LithoTitle index="07 / TRANSFER & STACK" title={"图形转移，循环百次\n堆叠出多层互连"} subtitle="ETCH · IMPLANT · STRIP · REPEAT" opacity={tr(frame, 6, 28, 0, 1) * (1 - progress(frame, dur * 0.74, dur * 0.84))} />
      <LithoCallout x={GRID.margin} y={1080} label="ETCH / IMPLANT" note="把图形转移到材料里" opacity={progress(frame, dur * 0.05, dur * 0.15) * (1 - progress(frame, dur * 0.2, dur * 0.26))} />
      <LithoCallout x={GRID.margin} y={1080} label="STRIP · 去胶" note="光刻胶移除，结构保留下来" color={L.ice} opacity={progress(frame, dur * 0.22, dur * 0.3) * (1 - progress(frame, dur * 0.38, dur * 0.44))} />
      <LithoCallout x={GRID.margin} y={1080} label="MULTI-LAYER INTERCONNECT" note="介质层与铜布线逐层堆叠，通孔垂直互连" color={L.copper} opacity={progress(frame, dur * 0.44, dur * 0.54) * (1 - progress(frame, dur * 0.68, dur * 0.74))} />
      <div
        style={{
          position: "absolute",
          left: 0,
          bottom: 0,
          width: 1080,
          height: 660,
          background: "linear-gradient(0deg, rgba(4,6,14,0.94) 0%, rgba(4,6,14,0.72) 46%, transparent 100%)",
          opacity: progress(frame, dur * 0.74, dur * 0.84),
          pointerEvents: "none",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: GRID.margin,
          right: GRID.margin,
          top: 1264,
          opacity: progress(frame, dur * 0.74, dur * 0.84),
          transform: `translateY(${(1 - progress(frame, dur * 0.74, dur * 0.84)) * 18}px)`,
          fontFamily: FONT_BODY,
          pointerEvents: "none",
        }}
      >
        <div style={{ width: 56, height: 1.5, background: "#9B8CFF", opacity: 0.8 }} />
        <div style={{ color: "#F6F8FD", fontFamily: FONT_DISPLAY, fontWeight: 600, fontSize: 40, lineHeight: 1.46, letterSpacing: 2, marginTop: 20, textShadow: "0 12px 40px rgba(0,0,0,0.86)" }}>
          光刻，决定集成度与良率
          <br />
          的核心环节
        </div>
        <div style={{ color: "rgba(182,200,226,0.72)", fontFamily: FONT_CODE, fontWeight: 400, fontSize: 12, letterSpacing: 3, marginTop: 18, lineHeight: 1.4 }}>LITHOGRAPHY · THE HEART OF SEMICONDUCTOR MANUFACTURING</div>
      </div>
    </Shell>
  );
};

