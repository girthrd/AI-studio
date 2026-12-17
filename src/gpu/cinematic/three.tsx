import React, { useLayoutEffect, useMemo } from "react";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import * as THREE from "three";
import { C, FRAME_H, W, rand } from "./theme";

export type Cam = {
  pos: [number, number, number];
  look: [number, number, number];
  fov?: number;
};

const CameraRig: React.FC<{ cam: Cam }> = ({ cam }) => {
  const { camera } = useThree();
  useLayoutEffect(() => {
    camera.position.set(cam.pos[0], cam.pos[1], cam.pos[2]);
    camera.lookAt(cam.look[0], cam.look[1], cam.look[2]);
    if (camera instanceof THREE.PerspectiveCamera) {
      const fov = cam.fov ?? 38;
      if (camera.fov !== fov) {
        camera.fov = fov;
        camera.updateProjectionMatrix();
      }
    }
  });
  return null;
};

/** 环境反射：让金属有真实的渐变与高光，而不是死黑 */
export const EnvLight: React.FC<{ intensity?: number }> = ({ intensity = 0.5 }) => {
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);
  useLayoutEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04);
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

/** 渲染器配置：可选 ACES 色调映射 + 真实阴影贴图 */
const RendererConfig: React.FC<{ shadows?: boolean; exposure?: number; filmic?: boolean }> = ({
  shadows = false,
  exposure = 1,
  filmic = false,
}) => {
  const gl = useThree((state) => state.gl);
  useLayoutEffect(() => {
    gl.toneMapping = filmic ? THREE.ACESFilmicToneMapping : THREE.NoToneMapping;
    gl.toneMappingExposure = exposure;
    gl.outputColorSpace = THREE.SRGBColorSpace;
    gl.shadowMap.enabled = shadows;
    gl.shadowMap.type = THREE.PCFSoftShadowMap;
  }, [gl, shadows, exposure, filmic]);
  return null;
};

/** 自动为实体材质开启投射/接收阴影，跳过光束、粒子与透射玻璃 */
const ShadowSetup: React.FC<{ enabled?: boolean }> = ({ enabled = false }) => {
  const scene = useThree((state) => state.scene);
  useLayoutEffect(() => {
    if (!enabled) return;
    scene.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh || !mesh.material) return;
      const mat = (Array.isArray(mesh.material) ? mesh.material[0] : mesh.material) as THREE.Material & {
        opacity?: number;
        transmission?: number;
        wireframe?: boolean;
      };
      const additive = mat.blending === THREE.AdditiveBlending;
      const seeThrough = (mat.transmission ?? 0) > 0.2 || (Boolean(mat.transparent) && (mat.opacity ?? 1) < 0.08);
      mesh.castShadow = !additive && !seeThrough && !mat.wireframe;
      mesh.receiveShadow = !additive;
    });
  });
  return null;
};

export const ThreeStage: React.FC<{
  cam: Cam;
  children: React.ReactNode;
  bg?: string;
  fog?: [number, number];
  width?: number;
  height?: number;
  env?: number;
  shadows?: boolean;
  exposure?: number;
  filmic?: boolean;
  dpr?: number;
}> = ({
  cam,
  children,
  bg = C.bg,
  fog = [14, 34],
  width = W,
  height = FRAME_H,
  env = 0.16,
  shadows = false,
  exposure = 1,
  filmic = false,
  dpr = 1,
}) => (
  <ThreeCanvas
    width={width}
    height={height}
    dpr={dpr}
    camera={{ fov: cam.fov ?? 38, position: cam.pos, near: 0.1, far: 120 }}
    gl={{ antialias: true }}
    style={{ width: "100%", height: "100%", backgroundColor: bg }}
  >
    <color attach="background" args={[bg]} />
    <fog attach="fog" args={[bg, fog[0], fog[1]]} />
    <RendererConfig shadows={shadows} exposure={exposure} filmic={filmic} />
    <CameraRig cam={cam} />
    <EnvLight intensity={env} />
    {children}
    <ShadowSetup enabled={shadows} />
  </ThreeCanvas>
);

/** 工业影棚光：冷主光 + 暖轮廓光 + 极弱环境光 */
export const StudioLights: React.FC<{
  keyIntensity?: number;
  rimColor?: string;
  rimIntensity?: number;
  fillColor?: string;
}> = ({ keyIntensity = 2.1, rimColor = C.gold, rimIntensity = 26, fillColor = C.blue }) => (
  <>
    <ambientLight intensity={0.14} />
    <directionalLight
      castShadow
      position={[4.2, 6.5, 5.4]}
      intensity={keyIntensity}
      color="#DCEBFF"
      shadow-mapSize-width={2048}
      shadow-mapSize-height={2048}
      shadow-camera-left={-5.5}
      shadow-camera-right={5.5}
      shadow-camera-top={5.5}
      shadow-camera-bottom={-5.5}
      shadow-camera-near={0.5}
      shadow-camera-far={26}
      shadow-bias={-0.0004}
      shadow-normalBias={0.035}
    />
    <directionalLight position={[-5.2, 2.4, 3.2]} intensity={0.65} color={fillColor} />
    <pointLight position={[-3.6, 1.1, -3.4]} intensity={rimIntensity} color={rimColor} distance={16} />
    <pointLight position={[2.9, -1.3, 3.1]} intensity={3} color={C.cyan} distance={11} />
  </>
);

/** 地面：极暗的反射台面，给画面一个落点 */
export const StageFloor: React.FC<{ y?: number; size?: number; color?: string }> = ({
  y = -0.62,
  size = 26,
  color = "#070C13",
}) => (
  <>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, y, 0]}>
      <planeGeometry args={[size, size]} />
      <meshStandardMaterial color={color} metalness={0.45} roughness={0.58} />
    </mesh>
    <GridLines y={y + 0.002} />
  </>
);

const GridLines: React.FC<{ y: number }> = ({ y }) => {
  const geometry = useMemo(() => {
    const points: number[] = [];
    for (let i = -10; i <= 10; i += 1) {
      points.push(i, y, -10, i, y, 10);
      points.push(-10, y, i, 10, y, i);
    }
    const buffer = new THREE.BufferGeometry();
    buffer.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
    return buffer;
  }, [y]);
  return (
    <lineSegments geometry={geometry}>
      <lineBasicMaterial color={C.cyan} transparent opacity={0.05} />
    </lineSegments>
  );
};

type DieProps = {
  frame: number;
  w?: number;
  d?: number;
  t?: number;
  cols?: number;
  rows?: number;
  position?: [number, number, number];
  rotation?: [number, number, number];
  glow?: number;
  /** 0..1：核心点亮的进度 */
  lit?: number;
  accent?: string;
  coreScale?: number;
};

/** 裸片：金属基底 + 计算核心阵列 + 边缘高光 */
export const Die: React.FC<DieProps> = ({
  frame,
  w = 3.2,
  d = 1.9,
  t = 0.16,
  cols = 14,
  rows = 8,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  glow = 1,
  lit = 1,
  accent = C.cyan,
  coreScale = 1,
}) => {
  const cores: { x: number; z: number; value: number; order: number }[] = [];
  // SM 集群间距：每 4 列 / 3 行留出更大的走线间隙，避免读成键盘
  const clusterCols = 4;
  const clusterRows = 3;
  const clusterGap = 0.95;
  const spanCols = cols + (Math.ceil(cols / clusterCols) - 1) * clusterGap;
  const spanRows = rows + (Math.ceil(rows / clusterRows) - 1) * clusterGap;
  const pitchX = (w * 0.86) / spanCols;
  const pitchZ = (d * 0.8) / spanRows;
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      const gx = col + Math.floor(col / clusterCols) * clusterGap;
      const gz = row + Math.floor(row / clusterRows) * clusterGap;
      const x = (gx - (spanCols - 1) / 2) * pitchX;
      const z = (gz - (spanRows - 1) / 2) * pitchZ;
      const order = (col + row) / (cols + rows - 2);
      const wave = Math.sin(col * 0.55 + row * 0.42 - frame * 0.12) * 0.5 + 0.5;
      cores.push({ x, z, value: 0.28 + wave * 0.72, order });
    }
  }
  const cell = Math.min(pitchX, pitchZ) * 0.58 * coreScale;

  return (
    <group position={position} rotation={rotation}>
      <mesh>
        <boxGeometry args={[w, t, d]} />
        <meshStandardMaterial color="#0D1721" metalness={0.9} roughness={0.36} />
      </mesh>
      {/* 晶粒封边：只从侧面露出一线暗金 */}
      <mesh position={[0, -t * 0.06, 0]}>
        <boxGeometry args={[w * 1.015, t * 0.9, d * 1.015]} />
        <meshStandardMaterial color="#4A3B22" metalness={0.85} roughness={0.5} />
      </mesh>
      <mesh position={[0, t / 2 + 0.004, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[w * 0.985, d * 0.985]} />
        <meshStandardMaterial color="#060C12" metalness={0.88} roughness={0.44} />
      </mesh>
      <mesh position={[0, t / 2 + 0.006, 0]}>
        <boxGeometry args={[w * 1.002, t * 0.06, d * 1.002]} />
        <meshBasicMaterial color={C.ice} transparent opacity={0.1} />
      </mesh>
      {cores.map((core, index) => {
        const on = Math.max(0, Math.min(1, (lit - core.order) / 0.18));
        return (
          <mesh key={index} position={[core.x, t / 2 + 0.012, core.z]}>
            <boxGeometry args={[cell, 0.01, cell]} />
            <meshStandardMaterial
              color={accent}
              emissive={accent}
              emissiveIntensity={(0.08 + core.value * 0.42) * on * glow}
              metalness={0.5}
              roughness={0.4}
              transparent
              opacity={0.16 + on * 0.5}
            />
          </mesh>
        );
      })}
      <mesh>
        <boxGeometry args={[w * 1.006, t * 1.03, d * 1.006]} />
        <meshBasicMaterial color={C.silver} wireframe transparent opacity={0.05} />
      </mesh>
    </group>
  );
};

/** 300 mm 晶圆：圆盘 + 裸片网格 + 切边 */
export const Wafer: React.FC<{ frame: number; radius?: number; position?: [number, number, number]; rotation?: [number, number, number]; reveal?: number; opacity?: number }> = ({
  frame,
  radius = 2.3,
  position = [0, 0, 0],
  rotation = [-Math.PI / 2, 0, 0],
  reveal = 1,
  opacity = 1,
}) => {
  const dies: { x: number; z: number; rot: number }[] = [];
  const glint = 0.3 + Math.sin(frame * 0.02) * 0.08;
  const step = 0.34;
  const count = Math.floor(radius / step);
  for (let ix = -count; ix <= count; ix += 1) {
    for (let iz = -count; iz <= count; iz += 1) {
      const x = ix * step;
      const z = iz * step;
      if (Math.hypot(x, z) < radius * 0.9) {
        dies.push({ x, z, rot: Math.sin(ix * 3.1 + iz * 1.7) * 0.01 });
      }
    }
  }
  return (
    <group position={position} rotation={rotation}>
      <mesh>
        <cylinderGeometry args={[radius, radius, 0.05, 96]} />
        <meshStandardMaterial color="#33424F" emissive="#0C1822" emissiveIntensity={0.35} metalness={0.6} roughness={0.54} transparent opacity={opacity} />
      </mesh>
      <mesh position={[0, 0.028, 0]}>
        <cylinderGeometry args={[radius * 0.995, radius * 0.995, 0.004, 96]} />
        <meshStandardMaterial color="#16222C" metalness={0.72} roughness={0.5} transparent opacity={opacity} />
      </mesh>
      {dies.map((die, index) => {
        const local = Math.max(0, Math.min(1, (reveal - index / dies.length) * 6));
        return (
          <mesh key={index} position={[die.x, 0.032, die.z]} rotation={[0, die.rot, 0]}>
            <boxGeometry args={[step * 0.82, 0.012, step * 0.82]} />
            <meshStandardMaterial
              color={C.gold}
              emissive={C.copper}
              emissiveIntensity={0.4 + local * 0.9}
              metalness={0.8}
              roughness={0.35}
              transparent
              opacity={0.3 + local * 0.55}
            />
          </mesh>
        );
      })}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[radius * 1.002, 0.006, 8, 128]} />
        <meshBasicMaterial color={C.ice} transparent opacity={glint} />
      </mesh>
      <mesh position={[0, 0.026, radius * 0.94]}>
        <boxGeometry args={[0.34, 0.006, 0.02]} />
        <meshBasicMaterial color={C.cyanHot} transparent opacity={0.5} />
      </mesh>
    </group>
  );
};

/** HBM 堆栈：DRAM 叠层 + TSV 垂直互连 */
export const HbmStack: React.FC<{
  frame: number;
  position?: [number, number, number];
  layers?: number;
  height?: number;
  scale?: number;
}> = ({ frame, position = [0, 0, 0], layers = 8, height = 1.5, scale = 1 }) => (
  <group position={position} scale={scale}>
    <mesh position={[0, height / 2, 0]}>
      <boxGeometry args={[0.52, height, 0.62]} />
      <meshStandardMaterial color="#101B25" metalness={0.9} roughness={0.34} />
    </mesh>
    {Array.from({ length: layers }, (_, index) => {
      const y = (index / (layers - 1)) * (height - 0.12) + 0.06;
      const pulse = Math.sin(index * 0.9 - frame * 0.16) * 0.5 + 0.5;
      return (
        <group key={index}>
          <mesh position={[0, y, 0]}>
            <boxGeometry args={[0.54, 0.036, 0.64]} />
            <meshStandardMaterial color="#1A2731" metalness={0.86} roughness={0.38} />
          </mesh>
          <mesh position={[0, y + 0.02, 0]}>
            <boxGeometry args={[0.545, 0.004, 0.645]} />
            <meshBasicMaterial color={C.cyan} transparent opacity={0.03 + pulse * 0.08} />
          </mesh>
        </group>
      );
    })}
    {[-0.17, 0, 0.17].map((x) =>
      [-0.2, 0.2].map((z) => (
        <mesh key={`${x}-${z}`} position={[x, height / 2, z]}>
          <cylinderGeometry args={[0.012, 0.012, height, 8]} />
          <meshBasicMaterial color={C.goldHot} transparent opacity={0.36} />
        </mesh>
      )),
    )}
    <mesh position={[0, -0.01, 0]}>
      <boxGeometry args={[0.78, 0.02, 0.86]} />
      <meshStandardMaterial color="#2A3A46" metalness={0.92} roughness={0.36} />
    </mesh>
  </group>
);

/** 数据流：沿参数曲线运动的粒子云，全部由 frame 推导 */
export const DataStream: React.FC<{
  frame: number;
  from: [number, number, number];
  to: [number, number, number];
  count?: number;
  spread?: number;
  color?: string;
  speed?: number;
  size?: number;
  lift?: number;
}> = ({ frame, from, to, count = 90, spread = 0.3, color = C.cyan, speed = 0.012, size = 0.022, lift = 0.55 }) => {
  const geometry = useMemo(() => {
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const base = new THREE.Color(color);
    for (let index = 0; index < count; index += 1) {
      const seed = rand(index + 1.7);
      const offset = rand(index + 9.3);
      const t = (frame * speed + offset) % 1;
      const ease = t * t * (3 - 2 * t);
      const arc = Math.sin(ease * Math.PI) * lift;
      const jitter = (seed - 0.5) * spread;
      positions.set(
        [
          from[0] + (to[0] - from[0]) * ease + jitter * 0.6,
          from[1] + (to[1] - from[1]) * ease + arc + jitter * 0.8,
          from[2] + (to[2] - from[2]) * ease + jitter * 0.5,
        ],
        index * 3,
      );
      const fade = 0.35 + Math.sin(t * Math.PI) * 0.65;
      colors.set([base.r * fade, base.g * fade, base.b * fade], index * 3);
    }
    const buffer = new THREE.BufferGeometry();
    buffer.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    buffer.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    return buffer;
  }, [frame, from, to, count, spread, color, speed, lift]);

  return (
    <points geometry={geometry}>
      <pointsMaterial size={size} sizeAttenuation vertexColors transparent depthWrite={false} opacity={0.9} />
    </points>
  );
};

/** 悬浮科技标注线（3D 里只画几何，文字交给 HTML 叠加层） */
export const Marker: React.FC<{
  from: [number, number, number];
  to: [number, number, number];
  color?: string;
  opacity?: number;
  dot?: boolean;
}> = ({ from, to, color = C.cyan, opacity = 0.5, dot = true }) => {
  const geometry = useMemo(() => {
    const buffer = new THREE.BufferGeometry();
    buffer.setAttribute(
      "position",
      new THREE.Float32BufferAttribute([...from, ...to], 3),
    );
    return buffer;
  }, [from, to]);
  return (
    <group>
      <lineSegments geometry={geometry}>
        <lineBasicMaterial color={color} transparent opacity={opacity} />
      </lineSegments>
      {dot ? (
        <mesh position={from}>
          <sphereGeometry args={[0.028, 12, 12]} />
          <meshBasicMaterial color={color} transparent opacity={Math.min(1, opacity + 0.3)} />
        </mesh>
      ) : null}
    </group>
  );
};
