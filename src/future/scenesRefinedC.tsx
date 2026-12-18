import React, { useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { SH, SW } from "../gpu/cinematic/theme";
import { StageFloor, StudioLights, ThreeStage, type Cam } from "../gpu/cinematic/three";
import { CinemaEnv } from "../lithography/shorts/ShortsShots";
import { Beam, Dust, GlowOrb, PulseRing, usePbr, type SceneProps } from "./common";
import { arc3, clamp01, ease, eventT, lerp, seg } from "./refined";

const W = SW;
const H = SH;
const BG = "#04060E";
const SIZE = { width: W, height: H };

const GOLD = "#D9B36A";
const STEEL = "#2B374A";
const DARK_METAL = "#16202E";

/* ------------------------------------------------------------------ */
/* 通用小部件：螺栓、指示灯                                            */
/* ------------------------------------------------------------------ */

const Bolt: React.FC<{ position: [number, number, number]; rotation?: [number, number, number]; r?: number; h?: number }> = ({
  position,
  rotation,
  r = 0.026,
  h = 0.02,
}) => (
  <mesh position={position} rotation={rotation}>
    <cylinderGeometry args={[r, r, h, 6]} />
    <meshPhysicalMaterial color={STEEL} metalness={0.95} roughness={0.3} clearcoat={0.3} envMapIntensity={1.7} />
  </mesh>
);

const Led: React.FC<{ position: [number, number, number]; color: string; on: number; r?: number }> = ({ position, color, on, r = 0.022 }) => (
  <mesh position={position}>
    <sphereGeometry args={[r, 12, 8]} />
    <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.3 + on * 2.4} metalness={0.35} roughness={0.3} />
  </mesh>
);

/* ================================================================== */
/* EP.18 · DEEPFAKE：当眼见不再为实                                     */
/* 六幕一次因果叙事：素材采集 → 人脸拆解重组 → 冒充亲友 → 挂断核实 →     */
/* 内容标识溯源 → 保护正脸与原始来源                                    */
/* ================================================================== */

const DF_MON_FRAME = new RoundedBoxGeometry(2.0, 1.28, 0.14, 4, 0.06);
const DF_MON_SCREEN = new RoundedBoxGeometry(1.78, 1.04, 0.02, 2, 0.012);
const DF_CONSOLE = new RoundedBoxGeometry(2.36, 0.26, 0.72, 4, 0.05);
const DF_SAMPLE_CARD = new RoundedBoxGeometry(0.34, 0.42, 0.035, 2, 0.025);
const DF_CAM_BODY = new RoundedBoxGeometry(0.46, 0.3, 0.36, 4, 0.06);
const DF_PHONE_FLAT = new RoundedBoxGeometry(0.84, 0.075, 1.62, 4, 0.07);
const DF_CHIP = new RoundedBoxGeometry(0.13, 0.13, 0.13, 2, 0.03);
const DF_COIN = new RoundedBoxGeometry(0.15, 0.035, 0.15, 2, 0.018);
const DF_SCAM_BOX = new RoundedBoxGeometry(0.64, 0.56, 0.7, 4, 0.06);
const DF_BTN_BASE = new THREE.CylinderGeometry(0.34, 0.37, 0.1, 40);
const DF_BTN_CAP = new THREE.CylinderGeometry(0.22, 0.24, 0.14, 32);
const DF_PHONE_STAND = new RoundedBoxGeometry(0.54, 1.06, 0.06, 4, 0.055);
const DF_PHONE_SCREEN = new RoundedBoxGeometry(0.46, 0.92, 0.014, 2, 0.02);
const DF_TILE = new RoundedBoxGeometry(0.86, 0.56, 0.07, 4, 0.035);
const DF_LABEL = new RoundedBoxGeometry(0.3, 0.15, 0.035, 3, 0.02);
const DF_SHIELD = new RoundedBoxGeometry(1.12, 1.42, 0.05, 4, 0.06);
const DF_ID_CARD = new RoundedBoxGeometry(0.88, 1.16, 0.06, 4, 0.05);
const DF_SRC_CARD = new RoundedBoxGeometry(0.46, 0.6, 0.04, 3, 0.03);
const DF_UP_BOX = new RoundedBoxGeometry(0.5, 0.66, 0.42, 4, 0.06);

/* 人脸特征网格的 16 个关键点（v1 面部绑定：眼、眉、鼻、嘴、下颌、下巴） */
const DF_LANDMARKS: [number, number, number][] = [
  [-0.15, 0.17, 0.1],
  [0.15, 0.17, 0.1],
  [-0.24, 0.17, 0.08],
  [0.24, 0.17, 0.08],
  [-0.25, 0.24, 0.07],
  [0.25, 0.24, 0.07],
  [0, 0.2, 0.11],
  [0, 0.06, 0.13],
  [0, -0.06, 0.14],
  [-0.09, -0.24, 0.1],
  [0.09, -0.24, 0.1],
  [0, -0.24, 0.12],
  [-0.29, -0.06, 0.07],
  [0.29, -0.06, 0.07],
  [-0.22, -0.34, 0.07],
  [0.22, -0.34, 0.07],
];

/* 机位：每幕独立构图，v3 / v4 为微距特写，v2 为俯视，v0 / v5 全景，v1 中景绕行 */
const deepfakeCam = (v: number, p: number): Cam => {
  const k = ease(p);
  switch (v) {
    case 0: {
      // 建立镜头：高机位缓慢推近，交代"素材采集 → 屏幕合成"的调查台
      const a = -0.42 + k * 0.3;
      const r = 9.2 - k * 1.0;
      return { pos: [Math.sin(a) * r, 2.62 - k * 0.5, Math.cos(a) * r], look: [0, 0.59, 0], fov: 42 };
    }
    case 1: {
      // 中景绕行：围绕悬浮人脸绑定，看特征层拆开再拼回
      const a = 0.3 + k * 0.32;
      const r = 6.3 - k * 0.5;
      return { pos: [Math.sin(a) * r, 1.98 - k * 0.16, Math.cos(a) * r], look: [0, 0.94, 0.05], fov: 40 };
    }
    case 2: {
      // 俯视等距：看通话界面、钱包与骗子中转盒的资金流向
      const a = 0.24 - k * 0.06;
      const rh = 5.1 - k * 0.25;
      return { pos: [Math.sin(a) * rh, 6.0 - k * 0.3, Math.cos(a) * rh], look: [0.02, 0.34, 0.88], fov: 40 };
    }
    case 3: {
      // 微距特写：红色挂断按钮被压下，回拨核验拨盘锁定
      const a = -0.4 + k * 0.2;
      const r = 5.55 - k * 0.35;
      return { pos: [Math.sin(a) * r, 1.64 - k * 0.08, Math.cos(a) * r], look: [-0.02, 0.98, 0.12], fov: 36 };
    }
    case 4: {
      // 微距特写：激光头在内容卡片上蚀刻水印，AI 标签压印到位
      const a = 0.48 + k * 0.18;
      const r = 5.35 - k * 0.3;
      return { pos: [Math.sin(a) * r, 1.68 - k * 0.08, Math.cos(a) * r], look: [0.02, 1.0, 0.04], fov: 35 };
    }
    default: {
      // 低机位英雄镜头：防护罩升起，上传素材被挡下，放大镜找回原始来源
      const a = -0.14 - k * 0.3;
      const r = 8.0 - k * 0.7;
      return { pos: [Math.sin(a) * r, 1.68 - k * 0.12, Math.cos(a) * r], look: [0, 0.68, 0.02], fov: 42 };
    }
  }
};

/* 取证工作台：机加工圆盘，随章节推进亮起一圈刻度 */
const DfBench: React.FC<{ accent: string; p: number }> = ({ accent, p }) => {
  const pbr = usePbr();
  const trim = 0.22 + 0.3 * ease(p);
  return (
    <group position={[0, 0, 0]}>
      <mesh position={[0, 0.06, 0]} receiveShadow>
        <cylinderGeometry args={[2.05, 2.1, 0.12, 72]} />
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
      <mesh position={[0, 0.125, 0]} receiveShadow>
        <cylinderGeometry args={[1.96, 1.98, 0.02, 72]} />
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
      {[1.05, 1.62, 1.9].map((r, i) => (
        <mesh key={i} position={[0, 0.14, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[r, 0.007, 6, 96]} />
          <meshBasicMaterial
            color={i === 1 ? accent : "#5E7396"}
            transparent
            opacity={i === 1 ? 0.14 + trim * 0.22 : 0.2}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      ))}
      {Array.from({ length: 24 }, (_, i) => {
        const a = (i / 24) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.sin(a) * 1.82, 0.142, Math.cos(a) * 1.82]} rotation={[0, a, 0]}>
            <boxGeometry args={[0.085, 0.008, 0.018]} />
            <meshBasicMaterial color={accent} transparent opacity={0.14 + trim * 0.22} blending={THREE.AdditiveBlending} depthWrite={false} />
          </mesh>
        );
      })}
      {Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * Math.PI * 2 + 0.25;
        return <Bolt key={i} position={[Math.cos(a) * 1.76, 0.155, Math.sin(a) * 1.76]} r={0.034} />;
      })}
    </group>
  );
};

/* v0：监听屏幕 + 人脸"合成"过程（扫描线扫过、后半变红故障） */
const DeepfakeMonitor: React.FC<{ p: number; accent: string; accentHot: string; accent2: string }> = ({ p, accent, accentHot, accent2 }) => {
  const pbr = usePbr();
  const resolved = seg(p, 0.3, 0.6);
  const glitch = seg(p, 0.64, 0.8);
  const scan = seg(p, 0.28, 0.62);
  const scanOn = p > 0.27 && p < 0.65 ? 1 : 0;
  const alertIn = seg(p, 0.7, 0.82);
  const alertT = eventT(p, 0.7, 0.2);
  const jitter = glitch * Math.sin(p * 46);
  const alertC = new THREE.Color(accent2);

  return (
    <group position={[0, 1.42, -0.05]} rotation={[-0.04, -0.16, 0]}>
      <mesh geometry={DF_MON_FRAME} castShadow>
        <meshPhysicalMaterial
          color="#0D1626"
          metalness={0.92}
          roughness={0.28}
          normalMap={pbr.brushedN}
          normalScale={new THREE.Vector2(0.3, 0.3)}
          clearcoat={0.45}
          envMapIntensity={1.75}
          emissive={accent}
          emissiveIntensity={0.05 + resolved * 0.08}
        />
      </mesh>
      <mesh geometry={DF_MON_SCREEN} position={[0, 0, 0.06]}>
        <meshPhysicalMaterial color="#040A14" metalness={0.55} roughness={0.08} clearcoat={1} clearcoatRoughness={0.04} envMapIntensity={1.3} emissive={accent} emissiveIntensity={0.05 + resolved * 0.1} />
      </mesh>
      {/* 顶部灯带、四角螺栓、底部扬声格栅 */}
      <mesh position={[0, 0.585, 0.072]}>
        <boxGeometry args={[0.52, 0.018, 0.012]} />
        <meshBasicMaterial color={accentHot} transparent opacity={0.5 + resolved * 0.4} />
      </mesh>
      {[-0.9, 0.9].map((x) =>
        [-0.55, 0.55].map((y) => <Bolt key={`${x}-${y}`} position={[x, y, 0.075]} r={0.03} />),
      )}
      {[-0.5, -0.3, -0.1, 0.1, 0.3, 0.5].map((x) => (
        <mesh key={x} position={[x, -0.56, 0.072]}>
          <boxGeometry args={[0.14, 0.022, 0.012]} />
          <meshStandardMaterial color="#1C2A3E" metalness={0.8} roughness={0.4} />
        </mesh>
      ))}
      <Led position={[0.68, -0.56, 0.076]} color={accent2} on={0.2 + glitch} r={0.018} />
      <Led position={[0.74, -0.56, 0.076]} color={accent} on={resolved} r={0.018} />

      {/* 屏幕内的人脸：合成 / 故障 */}
      <group position={[0, 0.02, 0.075]} scale={0.9 + resolved * 0.1}>
        <mesh scale={[0.34, 0.43, 0.17]} castShadow>
          <sphereGeometry args={[1, 36, 24]} />
          <meshPhysicalMaterial
            color="#16324A"
            metalness={0.55}
            roughness={0.22}
            clearcoat={0.85}
            clearcoatRoughness={0.08}
            envMapIntensity={1.6}
            emissive={accent}
            emissiveIntensity={0.16 + resolved * 0.32}
          />
        </mesh>
        {/* 鼻子 */}
        <mesh position={[0, 0.01, 0.185]} rotation={[0.16, 0, 0]}>
          <boxGeometry args={[0.08, 0.19, 0.09]} />
          <meshPhysicalMaterial color="#1D3C56" metalness={0.5} roughness={0.26} clearcoat={0.7} envMapIntensity={1.5} emissive={accent} emissiveIntensity={0.14} />
        </mesh>
        {/* 眼窝 + 瞳孔 */}
        {[-0.14, 0.14].map((x) => (
          <group key={x} position={[x, 0.115, 0.16]}>
            <mesh scale={[0.085, 0.05, 0.03]}>
              <sphereGeometry args={[1, 20, 12]} />
              <meshStandardMaterial color="#04101C" metalness={0.4} roughness={0.35} />
            </mesh>
            <mesh position={[x * 0.12, 0, 0.026]}>
              <sphereGeometry args={[0.02, 12, 9]} />
              <meshBasicMaterial color={glitch > 0.5 ? accent2 : accentHot} />
            </mesh>
          </group>
        ))}
        {/* 眉毛 */}
        {[-0.14, 0.14].map((x) => (
          <mesh key={`b${x}`} position={[x, 0.205, 0.15]} rotation={[0, 0, x > 0 ? -0.12 : 0.12]}>
            <boxGeometry args={[0.15, 0.02, 0.03]} />
            <meshStandardMaterial color="#0A1A2A" metalness={0.4} roughness={0.4} />
          </mesh>
        ))}
        {/* 嘴 */}
        <mesh position={[0, -0.175, 0.155]}>
          <boxGeometry args={[0.17, 0.032, 0.045]} />
          <meshStandardMaterial color={glitch > 0.5 ? accent2 : "#123049"} emissive={glitch > 0.5 ? accent2 : accent} emissiveIntensity={0.3 + glitch * 0.9} metalness={0.4} roughness={0.3} />
        </mesh>
        {/* 右半脸：伪造遮罩 + 故障错位条 */}
        <mesh position={[0.19, 0.02, 0.19]} scale={[0.3, 0.4, 0.02]}>
          <sphereGeometry args={[1, 20, 14]} />
          <meshBasicMaterial color={accent2} transparent opacity={glitch * 0.3} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
        {[0.2, 0.08, -0.05, -0.18].map((y, i) => (
          <mesh key={i} position={[jitter * (i % 2 === 0 ? 0.9 : -0.7), y, 0.2]}>
            <boxGeometry args={[0.5 + i * 0.08, 0.026, 0.01]} />
            <meshBasicMaterial color={accent2} transparent opacity={glitch * (0.8 - i * 0.12)} blending={THREE.AdditiveBlending} depthWrite={false} />
          </mesh>
        ))}
      </group>

      {/* 扫描线 */}
      {scanOn ? (
        <group position={[0, lerp(0.5, -0.5, scan), 0.085]}>
          <mesh>
            <boxGeometry args={[1.7, 0.014, 0.01]} />
            <meshBasicMaterial color={accentHot} transparent opacity={0.9} blending={THREE.AdditiveBlending} depthWrite={false} />
          </mesh>
          <mesh position={[0, 0.055, 0]}>
            <planeGeometry args={[1.7, 0.1]} />
            <meshBasicMaterial color={accent} transparent opacity={0.18} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} />
          </mesh>
        </group>
      ) : null}

      {/* 红色警示牌 */}
      {alertIn > 0.001 ? (
        <group position={[0.76, 0.64, 0.1]} scale={alertIn}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.13, 0.13, 0.055, 8]} />
            <meshStandardMaterial color={"#2A0A12"} emissive={alertC} emissiveIntensity={0.5 + alertIn * 1.4} metalness={0.5} roughness={0.3} />
          </mesh>
          <mesh position={[0, 0.02, 0.036]}>
            <boxGeometry args={[0.034, 0.11, 0.014]} />
            <meshBasicMaterial color={accentHot} />
          </mesh>
          <mesh position={[0, -0.075, 0.036]}>
            <boxGeometry args={[0.034, 0.034, 0.014]} />
            <meshBasicMaterial color={accentHot} />
          </mesh>
        </group>
      ) : null}
      {alertT !== null ? <PulseRing position={[0.76, 0.64, 0.12]} rotation={[0, 0, 0]} radius={0.22} t={alertT} color={accent2} /> : null}
    </group>
  );
};

/* v0：左侧采集三脚架摄像机（可俯仰对准屏幕） */
const DfCaptureRig: React.FC<{ p: number; accent: string; accentHot: string; accent2: string }> = ({ p, accent, accentHot, accent2 }) => {
  const pbr = usePbr();
  const pan = seg(p, 0.06, 0.3);
  const live = p > 0.1 && p < 0.66 ? 1 : 0;
  const beamT = eventT(p, 0.24, 0.4);
  const beamOp = beamT === null ? 0 : Math.sin(beamT * Math.PI);
  const tilt = lerp(0.2, -0.06, pan);
  return (
    <group position={[-1.5, 0.14, 0.5]}>
      {/* 脚架 */}
      {[0, 1, 2].map((i) => (
        <group key={i} rotation={[0, (i * Math.PI * 2) / 3 + 0.4, 0]}>
          <mesh position={[0.17, 0.42, 0]} rotation={[0, 0, -0.3]} castShadow>
            <cylinderGeometry args={[0.02, 0.026, 0.86, 8]} />
            <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.3} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.2, 0.2)} envMapIntensity={1.7} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 0.8, 0]} castShadow>
        <cylinderGeometry args={[0.034, 0.042, 0.5, 12]} />
        <meshPhysicalMaterial color={DARK_METAL} metalness={0.92} roughness={0.28} clearcoat={0.4} envMapIntensity={1.7} />
      </mesh>
      <mesh position={[0, 1.06, 0]}>
        <cylinderGeometry args={[0.075, 0.075, 0.05, 16]} />
        <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} envMapIntensity={1.9} />
      </mesh>
      {/* 云台 + 机身：rotY 朝向屏幕，俯仰由 p 驱动 */}
      <group position={[0, 1.34, 0]} rotation={[0, 1.15, 0]}>
        <group rotation={[tilt, 0, 0]}>
          <mesh geometry={DF_CAM_BODY} castShadow>
            <meshPhysicalMaterial
              color="#111C2D"
              metalness={0.9}
              roughness={0.26}
              normalMap={pbr.aluN}
              normalScale={new THREE.Vector2(0.22, 0.22)}
              clearcoat={0.5}
              envMapIntensity={1.75}
              emissive={accent}
              emissiveIntensity={0.06 + live * 0.1}
            />
          </mesh>
          {/* 镜头筒 + 镜片 */}
          <mesh position={[0, 0, 0.25]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.11, 0.125, 0.18, 24]} />
            <meshPhysicalMaterial color="#0A111E" metalness={0.92} roughness={0.2} clearcoat={0.6} envMapIntensity={1.8} />
          </mesh>
          <mesh position={[0, 0, 0.35]}>
            <sphereGeometry args={[0.075, 20, 14]} />
            <meshPhysicalMaterial color="#8FE9F7" transmission={0.7} thickness={0.12} roughness={0.05} ior={1.45} clearcoat={1} envMapIntensity={1.4} />
          </mesh>
          {[-0.12, 0.12].map((x) => (
            <mesh key={x} position={[x, 0.17, -0.02]}>
              <boxGeometry args={[0.1, 0.03, 0.2]} />
              <meshStandardMaterial color="#0C1522" metalness={0.85} roughness={0.35} />
            </mesh>
          ))}
          <Led position={[0.17, 0.09, 0.185]} color={accent2} on={live} r={0.02} />
          <Bolt position={[-0.17, 0.08, 0.185]} r={0.018} />
        </group>
      </group>
      {/* 采集光束：一次点亮，扫向屏幕 */}
      {beamOp > 0.004 ? (
        <Beam from={[-0.05, 1.36, 0.4]} to={[0.92, 1.2, 0.05]} rTop={0.34} rBottom={0.03} color={accentHot} opacity={beamOp * 0.17} segments={16} />
      ) : null}
    </group>
  );
};

/* v0：右侧素材卡架（三段"几秒素材"依次点亮） */
const DfSampleRack: React.FC<{ p: number; accent: string; accentHot: string }> = ({ p, accent, accentHot }) => {
  const pbr = usePbr();
  return (
    <group position={[1.5, 0.14, 0.32]} rotation={[0, -0.55, 0]}>
      <mesh position={[0, 0.05, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.5, 0.1, 0.4]} />
        <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.3} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.25, 0.25)} clearcoat={0.35} envMapIntensity={1.75} />
      </mesh>
      <mesh position={[-0.25, 0.62, -0.08]} castShadow>
        <boxGeometry args={[0.06, 1.06, 0.12]} />
        <meshPhysicalMaterial color={DARK_METAL} metalness={0.92} roughness={0.28} clearcoat={0.4} envMapIntensity={1.7} />
      </mesh>
      {[0, 1, 2].map((i) => {
        const lit = seg(p, 0.08 + i * 0.08, 0.2 + i * 0.08);
        return (
          <group key={i} position={[0.02, 0.36 + i * 0.3 + lit * 0.035, 0.02 + i * 0.055]} rotation={[-0.16, 0.1, 0]}>
            <mesh geometry={DF_SAMPLE_CARD} castShadow>
              <meshPhysicalMaterial
                color="#0E1A2B"
                metalness={0.82}
                roughness={0.24}
                clearcoat={0.6}
                envMapIntensity={1.7}
                emissive={accent}
                emissiveIntensity={0.05 + lit * 0.4}
              />
            </mesh>
            <mesh position={[0, 0.04, 0.022]}>
              <circleGeometry args={[0.07, 20]} />
              <meshBasicMaterial color={lit > 0.5 ? accentHot : accent} transparent opacity={0.35 + lit * 0.6} />
            </mesh>
            <mesh position={[0, -0.11, 0.022]}>
              <boxGeometry args={[0.2, 0.022, 0.008]} />
              <meshBasicMaterial color="#8EA4C2" transparent opacity={0.35 + lit * 0.35} />
            </mesh>
            <Led position={[-0.17, 0.13, 0.02]} color={accent} on={lit} r={0.016} />
          </group>
        );
      })}
      {[0, 1, 2].map((i) => (
        <mesh key={i} position={[-0.2, 0.3 + i * 0.18, 0.03]}>
          <boxGeometry args={[0.06, 0.02, 0.02]} />
          <meshBasicMaterial color={seg(p, 0.1 + i * 0.08, 0.22 + i * 0.08) > 0.6 ? accentHot : "#33445C"} />
        </mesh>
      ))}
    </group>
  );
};

/* v0：屏幕下方调音台 */
const DfConsole: React.FC<{ p: number; accent: string; accentHot: string }> = ({ p, accent, accentHot }) => {
  const pbr = usePbr();
  const on = seg(p, 0.12, 0.5);
  return (
    <group position={[0, 0.3, 0.02]}>
      <mesh geometry={DF_CONSOLE} castShadow receiveShadow>
        <meshPhysicalMaterial color="#0E1828" metalness={0.92} roughness={0.3} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.3, 0.3)} clearcoat={0.4} envMapIntensity={1.72} />
      </mesh>
      <mesh position={[0, 0.135, 0.1]}>
        <boxGeometry args={[2.0, 0.012, 0.3]} />
        <meshStandardMaterial color="#0A1220" metalness={0.85} roughness={0.36} />
      </mesh>
      {[-0.75, -0.45, -0.15].map((x, i) => (
        <mesh key={x} position={[x, 0.16, 0.14]} rotation={[0.25 * (i === 1 ? 1 : -0.6), 0, 0]} castShadow>
          <boxGeometry args={[0.07, 0.05, 0.12]} />
          <meshPhysicalMaterial color="#1A2739" metalness={0.88} roughness={0.28} clearcoat={0.4} envMapIntensity={1.7} emissive={accent} emissiveIntensity={on * 0.12} />
        </mesh>
      ))}
      {[0.15, 0.45, 0.75].map((x, i) => (
        <group key={x} position={[x, 0.155, 0.14]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.075, 0.085, 0.07, 20]} />
            <meshPhysicalMaterial color="#182436" metalness={0.9} roughness={0.26} clearcoat={0.45} envMapIntensity={1.75} />
          </mesh>
          <mesh position={[0, 0.046, 0]} rotation={[0, i * 0.7 + p * 2.4, 0]}>
            <boxGeometry args={[0.11, 0.014, 0.02]} />
            <meshBasicMaterial color={accentHot} transparent opacity={0.35 + on * 0.45} />
          </mesh>
          <Led position={[0.145, 0, -0.07]} color={accent} on={on * (i === 1 ? 1 : 0.4 + i * 0.2)} r={0.015} />
        </group>
      ))}
      {/* 面板缝 */}
      {[-0.55, 0.55].map((x) => (
        <mesh key={x} position={[x, 0.135, 0.2]}>
          <boxGeometry args={[0.01, 0.012, 0.3]} />
          <meshBasicMaterial color="#050B14" />
        </mesh>
      ))}
      <Bolt position={[-1.12, 0.12, 0.32]} r={0.024} />
      <Bolt position={[1.12, 0.12, 0.32]} r={0.024} />
      <Bolt position={[-1.12, 0.12, -0.28]} r={0.024} />
      <Bolt position={[1.12, 0.12, -0.28]} r={0.024} />
    </group>
  );
};

/* v1：人脸绑定实验室 —— 关键点扫描 → 特征层拆开 → 拼回并换成目标脸 */
const DF_HEAD_BACK = new RoundedBoxGeometry(0.94, 1.06, 0.05, 4, 0.16);
const DF_EYE_PLATE = new RoundedBoxGeometry(0.6, 0.17, 0.045, 3, 0.03);
const DF_NOSE_PLATE = new RoundedBoxGeometry(0.13, 0.28, 0.06, 3, 0.03);
const DF_MOUTH_PLATE = new RoundedBoxGeometry(0.36, 0.09, 0.045, 3, 0.025);
const DF_GEN = new RoundedBoxGeometry(0.76, 0.5, 0.42, 4, 0.06);
const DF_PHOTO_FRAME = new RoundedBoxGeometry(0.44, 0.56, 0.045, 3, 0.035);
const DF_VOICE = new RoundedBoxGeometry(0.42, 0.46, 0.3, 3, 0.05);

const DfFaceLab: React.FC<{ p: number; accent: string; accentHot: string; accent2: string }> = ({ p, accent, accentHot, accent2 }) => {
  const pbr = usePbr();
  const burst = seg(p, 0.42, 0.6) * (1 - seg(p, 0.72, 0.9));
  const swapped = seg(p, 0.74, 0.9);
  const lockT = eventT(p, 0.72, 0.16);
  const featureCol = new THREE.Color(accent).lerp(new THREE.Color(accent2), swapped);
  const eyeCol = new THREE.Color(accentHot).lerp(new THREE.Color(accent2), swapped);

  /* 发电机到人脸的供能线缆 + 相框到主机的数据线 */
  const cableGeos = useMemo(() => {
    const curves = [
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.52, 1.1, -0.5),
        new THREE.Vector3(-0.42, 0.82, -0.36),
        new THREE.Vector3(-0.16, 0.98, -0.24),
        new THREE.Vector3(0.0, 1.2, -0.16),
      ]),
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.95, 0.96, 0.24),
        new THREE.Vector3(-0.64, 0.58, 0.06),
        new THREE.Vector3(-0.4, 0.62, -0.28),
        new THREE.Vector3(-0.4, 0.86, -0.52),
      ]),
    ];
    return curves.map((c) => new THREE.TubeGeometry(c, 26, 0.02, 8, false));
  }, []);

  return (
    <group>
      {/* 人脸绑定本体 */}
      <group position={[0, 1.44, 0.04]} rotation={[0, 0.42 + Math.sin(p * 2.2) * 0.06, 0]}>
        {/* 支架与立柱 */}
        <mesh position={[0, -0.86, -0.06]} castShadow receiveShadow>
          <boxGeometry args={[0.74, 0.14, 0.52]} />
          <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.3} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.25, 0.25)} clearcoat={0.35} envMapIntensity={1.75} />
        </mesh>
        <mesh position={[0, -0.64, -0.04]} castShadow>
          <cylinderGeometry args={[0.085, 0.11, 0.34, 20]} />
          <meshPhysicalMaterial color={DARK_METAL} metalness={0.92} roughness={0.26} clearcoat={0.45} envMapIntensity={1.7} />
        </mesh>
        <mesh position={[0, -0.47, -0.04]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.1, 0.022, 8, 28]} />
          <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} envMapIntensity={1.9} />
        </mesh>
        {/* 外围扫描环 */}
        <mesh position={[0, 0.0, -0.14]} rotation={[0, 0.2 + p * 0.5, 0]} scale={[0.94, 1.08, 1]}>
          <torusGeometry args={[0.62, 0.024, 10, 72]} />
          <meshPhysicalMaterial color={STEEL} metalness={0.95} roughness={0.24} clearcoat={0.4} envMapIntensity={1.85} />
        </mesh>
        <mesh position={[0, 0.0, -0.14]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.68, 0.009, 6, 72]} />
          <meshBasicMaterial color={accent} transparent opacity={0.3} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>

        {/* 头部基板 */}
        <mesh geometry={DF_HEAD_BACK} position={[0, 0.02, -0.03]} castShadow>
          <meshPhysicalMaterial
            color="#101B2C"
            metalness={0.9}
            roughness={0.28}
            normalMap={pbr.aluN}
            normalScale={new THREE.Vector2(0.24, 0.24)}
            clearcoat={0.45}
            envMapIntensity={1.72}
            emissive={accent}
            emissiveIntensity={0.06 + swapped * 0.08}
          />
        </mesh>
        <mesh position={[0, 0.02, -0.03]} scale={[0.5, 0.55, 0.18]}>
          <sphereGeometry args={[1, 26, 18]} />
          <meshBasicMaterial color={accent} wireframe transparent opacity={0.07} />
        </mesh>

        {/* 眼部特征层 */}
        <group position={[0, 0.17 + burst * 0.15, 0.045 + burst * 0.5]} rotation={[-0.32 * burst, 0, 0]}>
          <mesh geometry={DF_EYE_PLATE} castShadow>
            <meshPhysicalMaterial color="#122236" metalness={0.86} roughness={0.24} clearcoat={0.55} envMapIntensity={1.72} emissive={featureCol} emissiveIntensity={0.12 + burst * 0.3} />
          </mesh>
          {[-0.14, 0.14].map((x) => (
            <mesh key={x} position={[x, 0, 0.03]}>
              <boxGeometry args={[0.15, 0.056, 0.02]} />
              <meshStandardMaterial color="#04101C" emissive={eyeCol} emissiveIntensity={0.65 + swapped * 1.1} metalness={0.4} roughness={0.3} />
            </mesh>
          ))}
          <Bolt position={[-0.25, 0.0, 0.025]} r={0.016} h={0.016} />
          <Bolt position={[0.25, 0.0, 0.025]} r={0.016} h={0.016} />
        </group>

        {/* 鼻部特征层 */}
        <group position={[0, 0.02 + burst * 0.04, 0.03 + burst * 0.68]} rotation={[0.14 + 0.36 * burst, 0, 0]}>
          <mesh geometry={DF_NOSE_PLATE} castShadow>
            <meshPhysicalMaterial color="#1A2C42" metalness={0.84} roughness={0.24} clearcoat={0.6} envMapIntensity={1.7} emissive={featureCol} emissiveIntensity={0.1 + burst * 0.28} />
          </mesh>
          <mesh position={[0, 0.02, 0.035]}>
            <boxGeometry args={[0.024, 0.18, 0.012]} />
            <meshBasicMaterial color={accentHot} transparent opacity={0.35 + burst * 0.4} />
          </mesh>
        </group>

        {/* 嘴部特征层 */}
        <group position={[0, -0.24 - burst * 0.13, 0.045 + burst * 0.62]} rotation={[0.26 * burst, 0, 0]}>
          <mesh geometry={DF_MOUTH_PLATE} castShadow>
            <meshPhysicalMaterial color="#122236" metalness={0.86} roughness={0.24} clearcoat={0.55} envMapIntensity={1.72} emissive={featureCol} emissiveIntensity={0.12 + burst * 0.3} />
          </mesh>
          <mesh position={[0, 0, 0.03]}>
            <boxGeometry args={[0.26, 0.028, 0.018]} />
            <meshStandardMaterial color="#04101C" emissive={featureCol} emissiveIntensity={0.8 + swapped * 0.8} metalness={0.4} roughness={0.3} />
          </mesh>
        </group>

        {/* 下颌轮廓条 */}
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * (0.28 + burst * 0.22), -0.16 - burst * 0.1, 0.03 + burst * 0.42]} rotation={[0, 0, s * (0.34 + burst * 0.18)]}>
            <boxGeometry args={[0.055, 0.3, 0.05]} />
            <meshPhysicalMaterial color="#1B2B40" metalness={0.88} roughness={0.26} clearcoat={0.5} envMapIntensity={1.7} emissive={featureCol} emissiveIntensity={0.12 + burst * 0.25} />
          </mesh>
        ))}

        {/* 16 个关键点依次点亮 */}
        {DF_LANDMARKS.map((lm, i) => {
          const lit = seg(p, 0.05 + i * 0.02, 0.13 + i * 0.02) * (1 - seg(p, 0.46, 0.56) * 0.65);
          return (
            <mesh key={i} position={[lm[0], lm[1], lm[2] + 0.03 + burst * 0.18]} scale={0.65 + lit * 0.55}>
              <sphereGeometry args={[0.026, 12, 9]} />
              <meshBasicMaterial color={accentHot} transparent opacity={0.22 + lit * 0.78} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
          );
        })}

        {lockT !== null ? <PulseRing position={[0, 0.02, 0.26]} rotation={[0, 0.42, 0]} radius={0.6} t={lockT} color={accent2} /> : null}
      </group>

      {/* 生成器主机（后景） */}
      <group position={[-0.52, 1.0, -0.72]} rotation={[0, 0.42, 0]}>
        <mesh position={[0, -0.38, 0]} castShadow>
          <boxGeometry args={[0.84, 0.26, 0.5]} />
          <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.3} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.25, 0.25)} clearcoat={0.35} envMapIntensity={1.72} />
        </mesh>
        <mesh geometry={DF_GEN} castShadow>
          <meshPhysicalMaterial
            color="#0F1A2B"
            metalness={0.9}
            roughness={0.27}
            normalMap={pbr.brushedN}
            normalScale={new THREE.Vector2(0.26, 0.26)}
            clearcoat={0.45}
            envMapIntensity={1.74}
            emissive={accent}
            emissiveIntensity={0.07 + swapped * 0.1}
          />
        </mesh>
        {[-0.13, -0.05, 0.03, 0.11].map((y) => (
          <mesh key={y} position={[-0.16, y, 0.215]}>
            <boxGeometry args={[0.3, 0.028, 0.02]} />
            <meshStandardMaterial color="#060C16" metalness={0.6} roughness={0.4} />
          </mesh>
        ))}
        {[-0.22, 0.06].map((x) => (
          <group key={x} position={[x, 0.08, 0.22]}>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.055, 0.06, 0.04, 18]} />
              <meshPhysicalMaterial color="#182436" metalness={0.9} roughness={0.26} clearcoat={0.45} envMapIntensity={1.75} />
            </mesh>
            <mesh position={[0, 0, 0.024]}>
              <cylinderGeometry args={[0.042, 0.042, 0.012, 18]} />
              <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} envMapIntensity={1.9} />
            </mesh>
          </group>
        ))}
        <mesh position={[0.02, -0.2, 0.215]}>
          <boxGeometry args={[0.44, 0.022, 0.014]} />
          <meshBasicMaterial color={accent} transparent opacity={0.45 + swapped * 0.45} />
        </mesh>
        {[-0.32, 0.32].map((x) =>
          [-0.2, 0.2].map((y) => <Bolt key={`${x}-${y}`} position={[x, y, 0.215]} r={0.02} />),
        )}
      </group>

      {/* 素材相框（左） */}
      <group position={[-0.95, 1.2, 0.28]} rotation={[0, 0.6, 0]}>
        <mesh position={[0, -0.46, -0.02]} castShadow>
          <cylinderGeometry args={[0.028, 0.04, 0.32, 12]} />
          <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} envMapIntensity={1.75} />
        </mesh>
        <mesh position={[0, -0.64, -0.02]} castShadow>
          <boxGeometry args={[0.4, 0.09, 0.3]} />
          <meshPhysicalMaterial color={DARK_METAL} metalness={0.92} roughness={0.28} clearcoat={0.4} envMapIntensity={1.7} />
        </mesh>
        <mesh geometry={DF_PHOTO_FRAME} castShadow>
          <meshPhysicalMaterial color="#0E1A2B" metalness={0.88} roughness={0.26} normalMap={pbr.aluN} normalScale={new THREE.Vector2(0.22, 0.22)} clearcoat={0.5} envMapIntensity={1.72} emissive={accent} emissiveIntensity={0.1 + seg(p, 0.05, 0.25) * 0.2} />
        </mesh>
        <mesh position={[0, 0, 0.025]}>
          <boxGeometry args={[0.34, 0.45, 0.012]} />
          <meshStandardMaterial color="#071221" metalness={0.5} roughness={0.25} emissive={accent} emissiveIntensity={0.1} />
        </mesh>
        <mesh position={[0, 0.08, 0.038]}>
          <circleGeometry args={[0.075, 20]} />
          <meshBasicMaterial color={accentHot} transparent opacity={0.5} />
        </mesh>
        <mesh position={[0, -0.1, 0.038]}>
          <boxGeometry args={[0.22, 0.09, 0.01]} />
          <meshBasicMaterial color={accentHot} transparent opacity={0.3} />
        </mesh>
        <mesh position={[0, -0.26, 0.038]}>
          <boxGeometry args={[0.2, 0.024, 0.01]} />
          <meshBasicMaterial color="#8EA4C2" transparent opacity={0.4} />
        </mesh>
        <Led position={[0.17, 0.24, 0.03]} color={accent} on={seg(p, 0.05, 0.25)} r={0.016} />
        <Bolt position={[-0.18, 0.24, 0.026]} r={0.014} h={0.016} />
      </group>

      {/* 声音克隆模块（右）：麦克风 + 均衡条随克隆进度生长 */}
      <group position={[0.98, 1.16, 0.28]} rotation={[0, -0.58, 0]}>
        <mesh position={[0, -0.38, 0]} castShadow>
          <boxGeometry args={[0.52, 0.22, 0.4]} />
          <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.3} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.25, 0.25)} clearcoat={0.35} envMapIntensity={1.72} />
        </mesh>
        <mesh geometry={DF_VOICE} castShadow>
          <meshPhysicalMaterial color="#101B2C" metalness={0.9} roughness={0.27} normalMap={pbr.aluN} normalScale={new THREE.Vector2(0.22, 0.22)} clearcoat={0.5} envMapIntensity={1.74} emissive={accent} emissiveIntensity={0.08} />
        </mesh>
        {/* 麦克风 */}
        <mesh position={[0, 0.34, 0]} castShadow>
          <cylinderGeometry args={[0.07, 0.08, 0.2, 20]} />
          <meshPhysicalMaterial color="#1B2839" metalness={0.9} roughness={0.3} clearcoat={0.4} envMapIntensity={1.75} />
        </mesh>
        {[0.27, 0.33, 0.39].map((y) => (
          <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.074, 0.008, 6, 28]} />
            <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} envMapIntensity={1.9} />
          </mesh>
        ))}
        <mesh position={[0, 0.36, 0]}>
          <boxGeometry args={[0.3, 0.02, 0.012]} />
          <meshBasicMaterial color={accentHot} transparent opacity={0.35 + seg(p, 0.1, 0.6) * 0.5} />
        </mesh>
        {/* 声纹均衡条 */}
        {Array.from({ length: 7 }, (_, i) => {
          const env = seg(p, 0.06 + i * 0.02, 0.6 + i * 0.02);
          const h = 0.04 + 0.22 * env * (0.35 + 0.65 * Math.abs(Math.sin(p * 17 + i * 1.25)));
          return (
            <mesh key={i} position={[-0.15 + i * 0.05, -0.18 + h / 2, 0.155]}>
              <boxGeometry args={[0.03, h, 0.014]} />
              <meshStandardMaterial color={accentHot} emissive={accent} emissiveIntensity={0.7 + env * 1.3} metalness={0.4} roughness={0.3} />
            </mesh>
          );
        })}
        <mesh position={[0, -0.205, 0.155]}>
          <boxGeometry args={[0.36, 0.016, 0.02]} />
          <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} envMapIntensity={1.9} />
        </mesh>
        <Led position={[-0.15, 0.18, 0.155]} color={accent2} on={seg(p, 0.3, 0.6)} r={0.014} />
      </group>

      {/* 线缆 */}
      {cableGeos.map((g, i) => (
        <mesh key={i} geometry={g}>
          <meshPhysicalMaterial color="#0B1019" metalness={0.35} roughness={0.55} clearcoat={0.25} envMapIntensity={1.2} />
        </mesh>
      ))}

      {/* 从相框飞向人脸的特征芯片（一次性供料） */}
      {[0, 1, 2].map((j) => {
        const t = clamp01((p - (0.08 + j * 0.075)) / 0.16);
        if (t <= 0.01 || t >= 0.99) return null;
        const pos = arc3([-0.84, 1.24, 0.36], [0.0, 1.62, 0.2], t, 0.28);
        return (
          <mesh key={j} geometry={DF_CHIP} position={pos} scale={0.7} rotation={[p * 4 + j, p * 3, j]}>
            <meshStandardMaterial color={accentHot} emissive={accent} emissiveIntensity={1.5} metalness={0.45} roughness={0.3} />
          </mesh>
        );
      })}
    </group>
  );
};

/* v2：俯视骗局桌面 —— 冒充亲友视频通话 → 弹出转账 → 金币流向骗子中转盒 */
const DF_PHONE_GLASS = new RoundedBoxGeometry(0.74, 0.014, 1.5, 2, 0.03);
const DF_TRAY = new RoundedBoxGeometry(0.66, 0.12, 0.9, 3, 0.04);

const DfScamDesk: React.FC<{ p: number; accent: string; accentHot: string; accent2: string }> = ({ p, accent, accentHot, accent2 }) => {
  const pbr = usePbr();
  const glitch = seg(p, 0.5, 0.7);
  const popIn = seg(p, 0.24, 0.36);
  const accept = seg(p, 0.36, 0.46);
  const callT1 = eventT(p, 0.04, 0.24);
  const callT2 = eventT(p, 0.2, 0.24);
  const pressT = eventT(p, 0.4, 0.16);
  const drainT = eventT(p, 0.78, 0.16);
  const hot = 0.25 + 0.75 * seg(p, 0.5, 0.84);

  const coinCable = useMemo(
    () =>
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(0.42, 0.22, 0.24),
          new THREE.Vector3(0.72, 0.2, 0.1),
          new THREE.Vector3(0.86, 0.24, -0.04),
          new THREE.Vector3(0.7, 0.3, -0.2),
        ]),
        22,
        0.024,
        8,
        false,
      ),
    [],
  );

  return (
    <group>
      {/* 手机：平放于桌面 */}
      <group position={[0, 0.34, 0.06]} rotation={[0, 0.2, 0]}>
        <mesh geometry={DF_PHONE_FLAT} castShadow receiveShadow>
          <meshPhysicalMaterial
            color="#0C1524"
            metalness={0.92}
            roughness={0.26}
            normalMap={pbr.aluN}
            normalScale={new THREE.Vector2(0.2, 0.2)}
            clearcoat={0.6}
            envMapIntensity={1.75}
            emissive={accent}
            emissiveIntensity={0.06 + popIn * 0.1}
          />
        </mesh>
        <mesh geometry={DF_PHONE_GLASS} position={[0, 0.044, 0]}>
          <meshPhysicalMaterial color="#040B16" metalness={0.5} roughness={0.07} clearcoat={1} clearcoatRoughness={0.04} envMapIntensity={1.35} emissive={accent} emissiveIntensity={0.05 + seg(p, 0.02, 0.2) * 0.12} />
        </mesh>
        {/* 侧键与刘海 */}
        {[-0.18, 0.02].map((z) => (
          <mesh key={z} position={[0.425, 0, z]}>
            <boxGeometry args={[0.014, 0.03, 0.12]} />
            <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} envMapIntensity={1.75} />
          </mesh>
        ))}
        <mesh position={[0, 0.05, -0.68]}>
          <boxGeometry args={[0.26, 0.012, 0.06]} />
          <meshStandardMaterial color="#02060C" metalness={0.4} roughness={0.4} />
        </mesh>

        {/* 屏幕 UI（局部平面：y+ = 屏幕上方 / 世界 -z） */}
        <group position={[0, 0.056, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          {/* 视频通话头像框 */}
          <mesh position={[0, 0.36, 0.005]}>
            <circleGeometry args={[0.21, 32]} />
            <meshStandardMaterial color="#0B1E30" emissive={accent} emissiveIntensity={0.22} metalness={0.5} roughness={0.25} />
          </mesh>
          <mesh position={[0, 0.36, 0.01]} rotation={[0, 0, 0]}>
            <torusGeometry args={[0.21, 0.014, 8, 44]} />
            <meshBasicMaterial color={glitch > 0.5 ? accent2 : accent} transparent opacity={0.7 + popIn * 0.25} blending={THREE.AdditiveBlending} depthWrite={false} />
          </mesh>
          <mesh position={[0, 0.4, 0.012]}>
            <circleGeometry args={[0.078, 24]} />
            <meshBasicMaterial color={accentHot} transparent opacity={0.72} />
          </mesh>
          <mesh position={[0, 0.255, 0.012]}>
            <boxGeometry args={[0.26, 0.11, 0.008]} />
            <meshBasicMaterial color={accentHot} transparent opacity={0.42} />
          </mesh>
          {/* 头像里的故障条 */}
          {[0.4, 0.33, 0.27].map((y, i) => (
            <mesh key={i} position={[glitch * Math.sin(p * 34 + i * 1.4) * 0.1, y, 0.016]}>
              <boxGeometry args={[0.3, 0.022, 0.006]} />
              <meshBasicMaterial color={accent2} transparent opacity={glitch * (0.85 - i * 0.15)} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
          ))}
          {/* 联系人信息条 */}
          <mesh position={[0, 0.08, 0.008]}>
            <boxGeometry args={[0.3, 0.042, 0.008]} />
            <meshBasicMaterial color={accentHot} transparent opacity={0.7} />
          </mesh>
          <mesh position={[0, 0.02, 0.008]}>
            <boxGeometry args={[0.2, 0.026, 0.008]} />
            <meshBasicMaterial color="#8EA4C2" transparent opacity={0.55} />
          </mesh>

          {/* 转账弹窗 */}
          {popIn > 0.01 ? (
            <group position={[0, -0.18, 0.016]} scale={0.6 + 0.4 * popIn}>
              <mesh>
                <boxGeometry args={[0.6, 0.31, 0.018]} />
                <meshStandardMaterial color="#2A0A14" emissive={accent2} emissiveIntensity={0.55 + accept * 0.6} metalness={0.5} roughness={0.32} />
              </mesh>
              <mesh position={[-0.08, 0.055, 0.014]}>
                <boxGeometry args={[0.32, 0.05, 0.008]} />
                <meshBasicMaterial color={accentHot} transparent opacity={0.9} />
              </mesh>
              <mesh position={[-0.12, -0.02, 0.014]}>
                <boxGeometry args={[0.24, 0.026, 0.008]} />
                <meshBasicMaterial color={accentHot} transparent opacity={0.55} />
              </mesh>
              <mesh position={[0.17, 0.14, 0.014]}>
                <boxGeometry args={[0.16, 0.06, 0.012]} />
                <meshBasicMaterial color={accent2} />
              </mesh>
            </group>
          ) : null}

          {/* 接听 / 挂断键 */}
          <mesh position={[0.19, -0.58, 0.01]} scale={1 - accept * 0.18}>
            <circleGeometry args={[0.085, 28]} />
            <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.7 + accept * 1.4} metalness={0.4} roughness={0.28} />
          </mesh>
          <mesh position={[-0.19, -0.58, 0.01]}>
            <circleGeometry args={[0.085, 28]} />
            <meshStandardMaterial color="#7A1428" emissive={accent2} emissiveIntensity={0.5} metalness={0.4} roughness={0.3} />
          </mesh>
          <mesh position={[0, -0.72, 0.008]}>
            <boxGeometry args={[0.26, 0.018, 0.008]} />
            <meshBasicMaterial color="#8EA4C2" transparent opacity={0.5} />
          </mesh>
        </group>
      </group>
      {/* 来电振铃（一次性两圈） */}
      {callT1 !== null ? <PulseRing position={[0, 0.2, -0.2]} radius={0.72} t={callT1} color={accent} /> : null}
      {callT2 !== null ? <PulseRing position={[0, 0.2, -0.2]} radius={0.72} t={callT2} color={accentHot} /> : null}
      {pressT !== null ? <PulseRing position={[0.2, 0.26, 0.5]} radius={0.22} t={pressT} color={accent} tube={0.01} /> : null}

      {/* 钱包托盘（左） */}
      <group position={[-1.08, 0.14, 0.08]}>
        <mesh geometry={DF_TRAY} position={[0, 0.08, 0]} castShadow receiveShadow>
          <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.3} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.25, 0.25)} clearcoat={0.35} envMapIntensity={1.75} />
        </mesh>
        <mesh position={[0, 0.145, 0]}>
          <boxGeometry args={[0.56, 0.016, 0.8]} />
          <meshStandardMaterial color="#0B1220" metalness={0.82} roughness={0.38} />
        </mesh>
        <Bolt position={[-0.28, 0.15, 0.4]} r={0.022} />
        <Bolt position={[0.28, 0.15, 0.4]} r={0.022} />
        <Bolt position={[-0.28, 0.15, -0.4]} r={0.022} />
        <Bolt position={[0.28, 0.15, -0.4]} r={0.022} />
        {/* 银行卡 */}
        <group position={[0.02, 0.21, 0.26]} rotation={[0, 0.2, 0]}>
          <mesh castShadow>
            <boxGeometry args={[0.34, 0.035, 0.5]} />
            <meshPhysicalMaterial color="#1A2438" metalness={0.5} roughness={0.24} clearcoat={0.85} envMapIntensity={1.65} emissive={GOLD} emissiveIntensity={0.08} />
          </mesh>
          <mesh position={[-0.05, 0.022, 0.12]}>
            <boxGeometry args={[0.1, 0.012, 0.075]} />
            <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} envMapIntensity={1.9} />
          </mesh>
          <mesh position={[0, 0.022, -0.12]}>
            <boxGeometry args={[0.22, 0.01, 0.026]} />
            <meshBasicMaterial color={accentHot} transparent opacity={0.45} />
          </mesh>
        </group>
        {/* 三摞金币：随转账被抽走逐摞降低 */}
        {[
          [-0.15, -0.14, 6],
          [0.0, -0.22, 5],
          [0.14, -0.06, 4],
        ].map(([x, z, n], i) => {
          const drained = seg(p, 0.44 + i * 0.07, 0.72 + i * 0.06);
          const h = 0.032 * n * (1 - 0.88 * drained);
          return (
            <group key={i} position={[x, 0.15, z]}>
              <mesh position={[0, h / 2, 0]}>
                <cylinderGeometry args={[0.082, 0.082, h, 20]} />
                <meshPhysicalMaterial color="#D8B77A" metalness={0.97} roughness={0.2} clearcoat={0.4} envMapIntensity={1.95} emissive={accent2} emissiveIntensity={0.04 + drained * 0.16} />
              </mesh>
              <mesh position={[0, h + 0.006, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.07, 0.014, 8, 22]} />
                <meshPhysicalMaterial color={GOLD} metalness={0.97} roughness={0.18} envMapIntensity={2.0} />
              </mesh>
            </group>
          );
        })}
      </group>

      {/* 在途金币：沿弧线从钱包飞入骗子中转盒 */}
      {[0, 1, 2, 3].map((j) => {
        const t = clamp01((p - (0.44 + j * 0.075)) / 0.3);
        if (t <= 0.01 || t >= 0.99) return null;
        const pos = arc3([-0.94, 0.52, 0.02], [0.7, 0.58, -0.26], t, 0.42);
        const fade = Math.min(1, (1 - t) * 6);
        return (
          <mesh key={j} geometry={DF_COIN} position={pos} scale={fade} rotation={[0, p * 5 + j * 0.8, 0]}>
            <meshStandardMaterial color="#FFE2A8" emissive={GOLD} emissiveIntensity={1.2} metalness={0.85} roughness={0.22} />
          </mesh>
        );
      })}
      {drainT !== null ? <PulseRing position={[0.76, 0.32, -0.26]} radius={0.52} t={drainT} color={accent2} /> : null}

      {/* 骗子中转盒（右）：红色面罩标志与天线 */}
      <group position={[0.84, 0.14, -0.26]} rotation={[0, -0.35, 0]}>
        <mesh position={[0, 0.05, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.78, 0.1, 0.84]} />
          <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.3} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.25, 0.25)} clearcoat={0.35} envMapIntensity={1.75} />
        </mesh>
        <mesh geometry={DF_SCAM_BOX} position={[0, 0.44, 0]} castShadow>
          <meshPhysicalMaterial
            color="#0C121E"
            metalness={0.9}
            roughness={0.28}
            normalMap={pbr.aluN}
            normalScale={new THREE.Vector2(0.22, 0.22)}
            clearcoat={0.45}
            envMapIntensity={1.72}
            emissive={accent2}
            emissiveIntensity={0.05 + hot * 0.12}
          />
        </mesh>
        {/* 面罩眼缝 */}
        <mesh position={[0, 0.5, 0.352]}>
          <boxGeometry args={[0.46, 0.3, 0.02]} />
          <meshStandardMaterial color="#1A060C" metalness={0.5} roughness={0.35} />
        </mesh>
        {[-0.11, 0.11].map((x) => (
          <mesh key={x} position={[x, 0.53, 0.37]}>
            <boxGeometry args={[0.13, 0.045, 0.016]} />
            <meshStandardMaterial color={accent2} emissive={accent2} emissiveIntensity={0.7 + hot * 1.6} metalness={0.4} roughness={0.3} />
          </mesh>
        ))}
        <mesh position={[0, 0.41, 0.37]}>
          <boxGeometry args={[0.1, 0.03, 0.014]} />
          <meshBasicMaterial color={accentHot} transparent opacity={0.4 + hot * 0.4} />
        </mesh>
        {/* 顶部散热条 + 天线 */}
        {[-0.16, 0, 0.16].map((z) => (
          <mesh key={z} position={[0, 0.725, z]}>
            <boxGeometry args={[0.42, 0.016, 0.05]} />
            <meshStandardMaterial color="#04070E" metalness={0.6} roughness={0.4} />
          </mesh>
        ))}
        <mesh position={[-0.24, 0.86, -0.22]} castShadow>
          <cylinderGeometry args={[0.014, 0.02, 0.34, 10]} />
          <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} envMapIntensity={1.75} />
        </mesh>
        <Led position={[-0.24, 1.04, -0.22]} color={accent2} on={0.3 + hot} r={0.026} />
        {[-0.28, 0.28].map((x) =>
          [-0.28, 0.28].map((y) => <Bolt key={`${x}-${y}`} position={[x, 0.54 + y, 0.345]} r={0.02} />),
        )}
        <Led position={[0.24, 0.22, 0.355]} color={accent2} on={hot} r={0.018} />
        <Led position={[0.17, 0.22, 0.355]} color={accent} on={hot * 0.6} r={0.018} />
      </group>
      <mesh geometry={coinCable}>
        <meshPhysicalMaterial color="#0B1019" metalness={0.35} roughness={0.55} clearcoat={0.25} envMapIntensity={1.2} />
      </mesh>
    </group>
  );
};

/* v3：微距核验工位 —— 机械压杆按下红色挂断键 → 回拨核验拨盘扫过 8 个联系人 → 锁定并通过 */
const DF_RAM_SHAFT = new THREE.CylinderGeometry(0.045, 0.045, 0.4, 16);
const DF_PRESSER = new THREE.CylinderGeometry(0.16, 0.16, 0.05, 28);
const DF_DIAL_BODY = new THREE.CylinderGeometry(0.32, 0.32, 0.12, 48);
const DF_DIAL_ARM = new RoundedBoxGeometry(0.23, 0.036, 0.036, 2, 0.014);

const DfVerifyRig: React.FC<{ p: number; accent: string; accentHot: string; accent2: string }> = ({ p, accent, accentHot, accent2 }) => {
  const pbr = usePbr();
  const press = seg(p, 0.1, 0.24) * (1 - seg(p, 0.42, 0.56));
  const hanged = seg(p, 0.22, 0.34);
  const sweep = seg(p, 0.46, 0.7);
  const locked = seg(p, 0.72, 0.84);
  const lockT = eventT(p, 0.72, 0.16);
  const dialAngle = lerp(2.4, -0.6, sweep);
  const ringRedOn = 1 - hanged;
  const ringCyanOn = hanged;

  return (
    <group>
      {/* 工位底座 */}
      <mesh position={[0, 0.8, 0.02]} castShadow receiveShadow>
        <boxGeometry args={[1.72, 0.13, 0.86]} />
        <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.3} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.25, 0.25)} clearcoat={0.35} envMapIntensity={1.75} />
      </mesh>
      <mesh position={[0, 0.87, 0.02]}>
        <boxGeometry args={[1.64, 0.02, 0.78]} />
        <meshPhysicalMaterial color="#101A2A" metalness={0.9} roughness={0.34} normalMap={pbr.aluN} normalScale={new THREE.Vector2(0.22, 0.22)} clearcoat={0.4} envMapIntensity={1.7} />
      </mesh>
      {[-0.78, 0.78].map((x) =>
        [-0.36, 0.4].map((z) => <Bolt key={`${x}-${z}`} position={[x, 0.885, z]} r={0.024} />),
      )}
      {/* 面板刻线 */}
      {[0.12, 0.36, 0.6].map((x) => (
        <mesh key={x} position={[x, 0.884, 0.34]}>
          <boxGeometry args={[0.014, 0.01, 0.08]} />
          <meshBasicMaterial color={accent} transparent opacity={0.45} />
        </mesh>
      ))}

      {/* 挂断按钮总成（左前） */}
      <group position={[-0.42, 0.88, 0.26]}>
        <mesh geometry={DF_BTN_BASE} position={[0, 0.05, 0]} castShadow receiveShadow>
          <meshPhysicalMaterial color={DARK_METAL} metalness={0.93} roughness={0.28} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.25, 0.25)} clearcoat={0.4} envMapIntensity={1.75} />
        </mesh>
        <mesh position={[0, 0.105, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.27, 0.028, 10, 44]} />
          <meshPhysicalMaterial color={STEEL} metalness={0.95} roughness={0.24} clearcoat={0.4} envMapIntensity={1.8} />
        </mesh>
        {/* 状态双环：未挂断红 / 挂断后青 */}
        <mesh position={[0, 0.108, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.315, 0.013, 8, 52]} />
          <meshBasicMaterial color={accent2} transparent opacity={ringRedOn * 0.75} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
        <mesh position={[0, 0.108, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.315, 0.013, 8, 52]} />
          <meshBasicMaterial color={accent} transparent opacity={ringCyanOn * 0.85} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
        {/* 红色蘑菇按键：随下压下降 */}
        <mesh geometry={DF_BTN_CAP} position={[0, 0.17 - press * 0.055, 0]} castShadow>
          <meshPhysicalMaterial
            color="#C4203C"
            metalness={0.35}
            roughness={0.22}
            clearcoat={0.9}
            clearcoatRoughness={0.08}
            envMapIntensity={1.65}
            emissive={accent2}
            emissiveIntensity={0.24 + press * 0.5}
          />
        </mesh>
        {/* 话筒图标 */}
        <group position={[0, 0.242 - press * 0.055, 0]}>
          <mesh>
            <boxGeometry args={[0.2, 0.028, 0.06]} />
            <meshBasicMaterial color={accentHot} />
          </mesh>
          {[-0.095, 0.095].map((x) => (
            <mesh key={x} position={[x, 0, 0]}>
              <boxGeometry args={[0.055, 0.05, 0.085]} />
              <meshBasicMaterial color={accentHot} />
            </mesh>
          ))}
        </group>
      </group>

      {/* 压杆龙门（左后）：立柱 + 横梁 + 导向套 + 下压柱塞 */}
      <mesh position={[-0.84, 1.32, 0.2]} castShadow>
        <boxGeometry args={[0.1, 0.9, 0.14]} />
        <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.25, 0.25)} clearcoat={0.4} envMapIntensity={1.78} />
      </mesh>
      <mesh position={[-0.84, 0.9, 0.2]} castShadow>
        <boxGeometry args={[0.22, 0.1, 0.26]} />
        <meshPhysicalMaterial color={DARK_METAL} metalness={0.92} roughness={0.28} clearcoat={0.4} envMapIntensity={1.72} />
      </mesh>
      <mesh position={[-0.48, 1.74, 0.2]} castShadow>
        <boxGeometry args={[0.72, 0.09, 0.14]} />
        <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} normalMap={pbr.aluN} normalScale={new THREE.Vector2(0.22, 0.22)} clearcoat={0.4} envMapIntensity={1.78} />
      </mesh>
      <Bolt position={[-0.84, 1.72, 0.276]} r={0.022} />
      <Bolt position={[-0.2, 1.74, 0.276]} r={0.022} />
      <mesh position={[-0.42, 1.64, 0.26]} castShadow>
        <cylinderGeometry args={[0.085, 0.095, 0.16, 24]} />
        <meshPhysicalMaterial color="#1A2638" metalness={0.92} roughness={0.26} clearcoat={0.45} envMapIntensity={1.75} />
      </mesh>
      <group position={[-0.42, 1.29 - press * 0.22, 0.26]}>
        <mesh geometry={DF_RAM_SHAFT} position={[0, 0.2, 0]} castShadow>
          <meshPhysicalMaterial color="#C9D2E0" metalness={0.96} roughness={0.2} clearcoat={0.3} envMapIntensity={1.95} />
        </mesh>
        <mesh position={[0, 0.12, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.05, 0.012, 8, 22]} />
          <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} envMapIntensity={1.9} />
        </mesh>
        <mesh geometry={DF_PRESSER} castShadow>
          <meshPhysicalMaterial color="#1C2839" metalness={0.92} roughness={0.26} clearcoat={0.45} envMapIntensity={1.75} emissive={accent} emissiveIntensity={press * 0.25} />
        </mesh>
      </group>

      {/* 手机（右侧立放）：通话波形 → 挂断后转账卡片消失 */}
      <group position={[0.5, 1.36, 0.02]} rotation={[0, -0.22, -0.02]}>
        <mesh geometry={DF_PHONE_STAND} castShadow>
          <meshPhysicalMaterial
            color="#0C1524"
            metalness={0.92}
            roughness={0.26}
            normalMap={pbr.aluN}
            normalScale={new THREE.Vector2(0.2, 0.2)}
            clearcoat={0.6}
            envMapIntensity={1.75}
            emissive={accent}
            emissiveIntensity={0.05 + hanged * 0.08}
          />
        </mesh>
        <mesh geometry={DF_PHONE_SCREEN} position={[0, 0, 0.036]}>
          <meshPhysicalMaterial color="#040B16" metalness={0.5} roughness={0.07} clearcoat={1} clearcoatRoughness={0.04} envMapIntensity={1.35} emissive={accent} emissiveIntensity={0.05 + hanged * 0.1} />
        </mesh>
        <mesh position={[0, 0.44, 0.046]}>
          <boxGeometry args={[0.18, 0.03, 0.012]} />
          <meshStandardMaterial color="#02060C" metalness={0.4} roughness={0.4} />
        </mesh>
        {/* 头像 */}
        <mesh position={[0, 0.25, 0.048]}>
          <circleGeometry args={[0.085, 22]} />
          <meshBasicMaterial color={accentHot} transparent opacity={0.55 + hanged * 0.2} />
        </mesh>
        <mesh position={[0, 0.25, 0.05]}>
          <torusGeometry args={[0.105, 0.011, 8, 32]} />
          <meshBasicMaterial color={hanged > 0.5 ? accent : accent2} transparent opacity={0.85} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
        {/* 通话声纹 */}
        {Array.from({ length: 5 }, (_, i) => {
          const active = 1 - hanged * 0.85;
          const h = 0.03 + (0.03 + 0.075 * Math.abs(Math.sin(p * 21 + i * 1.3))) * active;
          return (
            <mesh key={i} position={[-0.1 + i * 0.05, 0.1, 0.05]}>
              <boxGeometry args={[0.028, h, 0.01]} />
              <meshStandardMaterial color={accentHot} emissive={accent} emissiveIntensity={0.4 + active * 1.2} metalness={0.4} roughness={0.3} />
            </mesh>
          );
        })}
        {/* 转账卡片：挂断后收起 */}
        {hanged < 0.98 ? (
          <group position={[0, -0.12, 0.056]} scale={1 - hanged * 0.72}>
            <mesh>
              <boxGeometry args={[0.36, 0.18, 0.014]} />
              <meshStandardMaterial color="#2A0A14" emissive={accent2} emissiveIntensity={1.05 - hanged * 0.55} metalness={0.5} roughness={0.3} />
            </mesh>
            <mesh position={[-0.03, 0.03, 0.012]}>
              <boxGeometry args={[0.2, 0.032, 0.008]} />
              <meshBasicMaterial color={accentHot} transparent opacity={0.9 - hanged * 0.7} />
            </mesh>
            <mesh position={[-0.06, -0.03, 0.012]}>
              <boxGeometry args={[0.14, 0.02, 0.008]} />
              <meshBasicMaterial color={accentHot} transparent opacity={0.55 - hanged * 0.4} />
            </mesh>
          </group>
        ) : null}
        {/* 挂断确认 */}
        {hanged > 0.15 ? (
          <group position={[0, -0.12, 0.056]} scale={locked * 0.4 + 0.6}>
            <mesh>
              <torusGeometry args={[0.1, 0.014, 8, 36]} />
              <meshBasicMaterial color={accent} transparent opacity={hanged * 0.9} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
            <mesh position={[-0.028, 0, 0.012]} rotation={[0, 0, -0.75]}>
              <boxGeometry args={[0.03, 0.085, 0.014]} />
              <meshBasicMaterial color={accentHot} transparent opacity={hanged} />
            </mesh>
            <mesh position={[0.03, 0.012, 0.012]} rotation={[0, 0, 0.72]}>
              <boxGeometry args={[0.03, 0.13, 0.014]} />
              <meshBasicMaterial color={accentHot} transparent opacity={hanged} />
            </mesh>
          </group>
        ) : null}
        {[-0.12, 0.12].map((x) => (
          <mesh key={x} position={[x, -0.4, 0.048]}>
            <circleGeometry args={[0.05, 20]} />
            <meshStandardMaterial color={x < 0 ? "#7A1428" : "#0E3A34"} emissive={x < 0 ? accent2 : accent} emissiveIntensity={0.4} metalness={0.4} roughness={0.3} />
          </mesh>
        ))}
        {/* 支架 */}
        <mesh position={[0, -0.5, -0.02]} castShadow>
          <boxGeometry args={[0.4, 0.12, 0.28]} />
          <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} clearcoat={0.4} envMapIntensity={1.75} />
        </mesh>
      </group>

      {/* 回拨核验拨盘（后景）：指针扫过 8 个联系人 → 锁定亮起对勾 */}
      <group position={[0.02, 1.62, -0.6]} rotation={[0, 0.06, 0]}>
        <mesh geometry={DF_DIAL_BODY} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <meshPhysicalMaterial color="#0F1929" metalness={0.92} roughness={0.28} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.25, 0.25)} clearcoat={0.45} envMapIntensity={1.74} emissive={accent} emissiveIntensity={0.05 + locked * 0.08} />
        </mesh>
        <mesh position={[0, 0, 0.064]}>
          <circleGeometry args={[0.285, 44]} />
          <meshStandardMaterial color="#0E1C2E" metalness={0.55} roughness={0.2} emissive={accent} emissiveIntensity={0.12 + sweep * 0.08 + locked * 0.18} />
        </mesh>
        <mesh position={[0, 0, 0.062]}>
          <torusGeometry args={[0.32, 0.02, 8, 52]} />
          <meshPhysicalMaterial color={STEEL} metalness={0.95} roughness={0.24} clearcoat={0.4} envMapIntensity={1.82} />
        </mesh>
        <mesh position={[0, 0, 0.064]}>
          <torusGeometry args={[0.342, 0.008, 6, 52]} />
          <meshBasicMaterial color={accent} transparent opacity={0.25 + sweep * 0.2 + locked * 0.45} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
        {/* 刻度 */}
        {Array.from({ length: 12 }, (_, i) => {
          const a = (i / 12) * Math.PI * 2;
          return (
            <mesh key={i} position={[Math.cos(a) * 0.245, Math.sin(a) * 0.245, 0.07]} rotation={[0, 0, a]}>
              <boxGeometry args={[0.014, 0.04, 0.008]} />
              <meshBasicMaterial color={locked > 0.5 ? accent : "#8FA3BD"} transparent opacity={0.62 + locked * 0.3} />
            </mesh>
          );
        })}
        {/* 8 个联系人节点：随指针扫过依次点亮 */}
        {Array.from({ length: 8 }, (_, k) => {
          const a = (k / 8) * Math.PI * 2 + 0.39;
          const lit = clamp01((sweep - k / 8.2) * 7) * 0.75 + locked * 0.25;
          return (
            <mesh key={k} position={[Math.cos(a) * 0.19, Math.sin(a) * 0.19, 0.076]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.036, 0.036, 0.03, 16]} />
              <meshStandardMaterial color={lit > 0.5 ? accentHot : "#2C3F5A"} emissive={accent} emissiveIntensity={0.15 + lit * 1.9} metalness={0.6} roughness={0.28} />
            </mesh>
          );
        })}
        {/* 指针 */}
        <group position={[0, 0, 0.094]} rotation={[0, 0, dialAngle]}>
          <mesh geometry={DF_DIAL_ARM} position={[0.09, 0, 0]} castShadow>
            <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} clearcoat={0.4} envMapIntensity={1.92} emissive={GOLD} emissiveIntensity={0.2} />
          </mesh>
          <mesh position={[0.19, 0, 0]}>
            <sphereGeometry args={[0.032, 14, 10]} />
            <meshBasicMaterial color={accentHot} />
          </mesh>
        </group>
        <mesh position={[0, 0, 0.088]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.07, 0.08, 0.05, 20]} />
          <meshPhysicalMaterial color={STEEL} metalness={0.95} roughness={0.24} clearcoat={0.4} envMapIntensity={1.85} />
        </mesh>
        {/* 核验通过徽章 */}
        {locked > 0.01 ? (
          <group position={[0, 0, 0.12]} scale={locked}>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.12, 0.12, 0.04, 6]} />
              <meshStandardMaterial color="#0E3B3A" emissive={accent} emissiveIntensity={1.25} metalness={0.6} roughness={0.26} />
            </mesh>
            <mesh position={[-0.028, 0, 0.028]} rotation={[0, 0, -0.75]}>
              <boxGeometry args={[0.034, 0.1, 0.014]} />
              <meshBasicMaterial color={accentHot} />
            </mesh>
            <mesh position={[0.03, 0.012, 0.028]} rotation={[0, 0, 0.72]}>
              <boxGeometry args={[0.034, 0.155, 0.014]} />
              <meshBasicMaterial color={accentHot} />
            </mesh>
          </group>
        ) : null}
        {lockT !== null ? <PulseRing position={[0, 0, 0.1]} rotation={[0, 0, 0]} radius={0.42} t={lockT} color={accent} /> : null}
      </group>
    </group>
  );
};

/* v4：微距标识工位 —— 内容卡滑入 → 激光头横移蚀刻水印网格 → AI 标签压印 */
const DF_TILE_SCREEN = new RoundedBoxGeometry(0.72, 0.42, 0.02, 2, 0.02);
const DF_CARRIAGE = new RoundedBoxGeometry(0.22, 0.24, 0.26, 3, 0.045);
const DF_RAIL = new RoundedBoxGeometry(1.46, 0.055, 0.09, 2, 0.02);

const DfLabelStation: React.FC<{ p: number; accent: string; accentHot: string; accent2: string }> = ({ p, accent, accentHot, accent2 }) => {
  const pbr = usePbr();
  const slide = seg(p, 0.02, 0.24);
  const engrave = seg(p, 0.3, 0.72);
  const laserOn = p > 0.3 && p < 0.74;
  const stamp = seg(p, 0.74, 0.88);
  const stampT = eventT(p, 0.86, 0.14);
  const tileX = lerp(-0.34, 0.0, slide);
  const carriageLocal = lerp(-0.24, 0.32, engrave);
  const carriageX = tileX + carriageLocal;
  const chainOn = seg(p, 0.84, 0.94);

  return (
    <group>
      {/* 滑轨与齿条 */}
      {[0.09, -0.02].map((z) => (
        <mesh key={z} geometry={DF_RAIL} position={[0, 1.0, z]} castShadow receiveShadow>
          <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.3} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.25, 0.25)} clearcoat={0.35} envMapIntensity={1.75} />
        </mesh>
      ))}
      {Array.from({ length: 9 }, (_, i) => (
        <mesh key={i} position={[-0.64 + i * 0.16, 1.03, 0.09]}>
          <boxGeometry args={[0.06, 0.014, 0.03]} />
          <meshStandardMaterial color="#1D2B3E" metalness={0.85} roughness={0.34} />
        </mesh>
      ))}
      {[-0.74, 0.74].map((x) => (
        <mesh key={x} position={[x, 1.06, 0.03]} castShadow>
          <boxGeometry args={[0.1, 0.16, 0.24]} />
          <meshPhysicalMaterial color={DARK_METAL} metalness={0.92} roughness={0.28} clearcoat={0.4} envMapIntensity={1.72} />
        </mesh>
      ))}
      {[-0.74, 0.74].map((x) => (
        <Led key={x} position={[x, 1.15, 0.11]} color={accent} on={slide} r={0.016} />
      ))}

      {/* 内容卡片：滑入到位后被蚀刻 */}
      <group position={[tileX, 1.32, 0.06]} rotation={[0.03, -0.14, 0]}>
        <mesh geometry={DF_TILE} castShadow>
          <meshPhysicalMaterial
            color="#0D1728"
            metalness={0.92}
            roughness={0.27}
            normalMap={pbr.brushedN}
            normalScale={new THREE.Vector2(0.28, 0.28)}
            clearcoat={0.5}
            envMapIntensity={1.75}
            emissive={accent}
            emissiveIntensity={0.06 + engrave * 0.08}
          />
        </mesh>
        <mesh geometry={DF_TILE_SCREEN} position={[0, 0, 0.04]}>
          <meshPhysicalMaterial color="#061020" metalness={0.5} roughness={0.1} clearcoat={1} clearcoatRoughness={0.05} envMapIntensity={1.4} emissive={accent} emissiveIntensity={0.08} />
        </mesh>
        {/* 画面：人脸剪影 + 信息条 */}
        <mesh position={[-0.13, 0.02, 0.054]}>
          <circleGeometry args={[0.085, 20]} />
          <meshBasicMaterial color={accentHot} transparent opacity={0.38} />
        </mesh>
        <mesh position={[-0.13, -0.12, 0.054]}>
          <boxGeometry args={[0.22, 0.12, 0.006]} />
          <meshBasicMaterial color={accentHot} transparent opacity={0.22} />
        </mesh>
        <mesh position={[0.16, 0.09, 0.054]}>
          <boxGeometry args={[0.24, 0.032, 0.006]} />
          <meshBasicMaterial color={accentHot} transparent opacity={0.5} />
        </mesh>
        <mesh position={[0.13, 0.02, 0.054]}>
          <boxGeometry args={[0.18, 0.026, 0.006]} />
          <meshBasicMaterial color="#8EA4C2" transparent opacity={0.42} />
        </mesh>
        {/* 四角螺栓与面板缝 */}
        {[-0.38, 0.38].map((x) =>
          [-0.24, 0.24].map((y) => <Bolt key={`${x}-${y}`} position={[x, y, 0.036]} r={0.016} h={0.016} />),
        )}
        {/* 水印网格：3×3 单元格，随激光头经过逐个点亮 */}
        {Array.from({ length: 9 }, (_, idx) => {
          const c = idx % 3;
          const r = Math.floor(idx / 3);
          const cx = 0.14 + c * 0.075;
          const cy = -0.24 + r * 0.075;
          const lit = clamp01((carriageLocal - (cx - 0.035)) / 0.03);
          return (
            <mesh key={idx} position={[cx, cy, 0.068]}>
              <boxGeometry args={[0.058, 0.058, 0.012]} />
              <meshStandardMaterial color={lit > 0.5 ? accentHot : "#1E3148"} emissive={accent} emissiveIntensity={lit * 1.5} metalness={0.55} roughness={0.28} transparent opacity={0.45 + lit * 0.55} />
            </mesh>
          );
        })}
        {[
          [0.105, -0.165, 0.012, 0.24],
          [0.325, -0.165, 0.012, 0.24],
          [0.215, -0.052, 0.24, 0.012],
          [0.215, -0.278, 0.24, 0.012],
        ].map(([x, y, w, h], i) => (
          <mesh key={i} position={[x, y, 0.076]}>
            <boxGeometry args={[w, h, 0.008]} />
            <meshBasicMaterial color={accentHot} transparent opacity={0.25 + engrave * 0.55} />
          </mesh>
        ))}
      </group>

      {/* 龙门：立柱 + 横梁 + 可横移激光头 */}
      <group position={[-0.84, 0, -0.12]}>
        <mesh position={[0, 0.9, 0]} castShadow>
          <boxGeometry args={[0.22, 0.1, 0.26]} />
          <meshPhysicalMaterial color={DARK_METAL} metalness={0.92} roughness={0.28} clearcoat={0.4} envMapIntensity={1.72} />
        </mesh>
        <mesh position={[0, 1.32, 0]} castShadow>
          <boxGeometry args={[0.1, 0.96, 0.14]} />
          <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.25, 0.25)} clearcoat={0.4} envMapIntensity={1.78} />
        </mesh>
        {[1.02, 1.16, 1.3, 1.44].map((y, i) => (
          <mesh key={y} position={[0.056, y, 0.02]}>
            <boxGeometry args={[0.02, 0.055, 0.06]} />
            <meshBasicMaterial color={accent} transparent opacity={0.25 + clamp01((engrave * 4 - i) / 0.6) * 0.7} />
          </mesh>
        ))}
        <Bolt position={[0, 1.76, 0.076]} r={0.024} />
      </group>
      <mesh position={[-0.22, 1.78, -0.06]} castShadow>
        <boxGeometry args={[1.34, 0.09, 0.14]} />
        <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} normalMap={pbr.aluN} normalScale={new THREE.Vector2(0.22, 0.22)} clearcoat={0.4} envMapIntensity={1.78} />
      </mesh>
      <mesh position={[-0.22, 1.725, 0.012]}>
        <boxGeometry args={[1.24, 0.022, 0.03]} />
        <meshStandardMaterial color="#0A1320" metalness={0.85} roughness={0.35} />
      </mesh>
      {[0.36, 0.18].map((x) => (
        <Bolt key={x} position={[x, 1.78, 0.016]} r={0.02} />
      ))}

      {/* 激光头滑车 */}
      <group position={[carriageX, 1.66, 0.0]}>
        <mesh geometry={DF_CARRIAGE} castShadow>
          <meshPhysicalMaterial color="#16233A" metalness={0.94} roughness={0.24} normalMap={pbr.aluN} normalScale={new THREE.Vector2(0.22, 0.22)} clearcoat={0.5} envMapIntensity={1.76} emissive={accent} emissiveIntensity={0.04 + (laserOn ? 0.07 : 0)} />
        </mesh>
        <mesh position={[0, -0.16, 0]} castShadow>
          <cylinderGeometry args={[0.075, 0.095, 0.14, 24]} />
          <meshPhysicalMaterial color="#0B1422" metalness={0.93} roughness={0.22} clearcoat={0.55} envMapIntensity={1.8} />
        </mesh>
        <mesh position={[0, -0.238, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.082, 0.014, 8, 28]} />
          <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} envMapIntensity={1.92} />
        </mesh>
        <mesh position={[0, -0.238, 0]}>
          <circleGeometry args={[0.048, 20]} />
          <meshBasicMaterial color={laserOn ? accentHot : "#23405A"} />
        </mesh>
        <mesh position={[0, 0.15, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.075, 0.016, 8, 24]} />
          <meshStandardMaterial color="#0B1019" metalness={0.35} roughness={0.55} />
        </mesh>
        <Led position={[0.09, 0.06, 0.135]} color={accent2} on={laserOn ? 1 : 0.15} r={0.016} />
        <Bolt position={[-0.08, -0.08, 0.136]} r={0.016} h={0.016} />
      </group>
      {/* 蚀刻光束与光斑 */}
      {laserOn ? (
        <>
          <Beam from={[carriageX, 1.43, 0.02]} to={[carriageX, 1.335, 0.13]} rTop={0.18} rBottom={0.03} color={accentHot} opacity={0.42} segments={14} />
          <GlowOrb position={[carriageX, 1.335, 0.14]} radius={0.02} color={accentHot} hot={accent} pulse={0.6} />
        </>
      ) : null}

      {/* AI 标识标签：从上方落下压印到卡片右上角 */}
      <group position={[tileX + 0.27, 1.49 + (1 - stamp) * 0.26, 0.16]} rotation={[0.03, -0.14, 0]} scale={0.8 + 0.2 * stamp}>
        <mesh geometry={DF_LABEL} castShadow>
          <meshPhysicalMaterial
            color="#16202E"
            metalness={0.92}
            roughness={0.24}
            clearcoat={0.55}
            envMapIntensity={1.8}
            emissive={accentHot}
            emissiveIntensity={0.1 + stamp * 0.35}
          />
        </mesh>
        {/* 迷你 "AI" 字样 */}
        <mesh position={[-0.075, 0.0, 0.02]} rotation={[0, 0, -0.34]}>
          <boxGeometry args={[0.018, 0.085, 0.008]} />
          <meshBasicMaterial color={accentHot} transparent opacity={0.4 + stamp * 0.6} />
        </mesh>
        <mesh position={[-0.03, 0.0, 0.02]} rotation={[0, 0, 0.34]}>
          <boxGeometry args={[0.018, 0.085, 0.008]} />
          <meshBasicMaterial color={accentHot} transparent opacity={0.4 + stamp * 0.6} />
        </mesh>
        <mesh position={[-0.052, -0.012, 0.021]}>
          <boxGeometry args={[0.05, 0.016, 0.008]} />
          <meshBasicMaterial color={accentHot} transparent opacity={0.4 + stamp * 0.6} />
        </mesh>
        <mesh position={[0.06, 0.0, 0.02]}>
          <boxGeometry args={[0.018, 0.085, 0.008]} />
          <meshBasicMaterial color={accentHot} transparent opacity={0.4 + stamp * 0.6} />
        </mesh>
        <mesh position={[0.105, 0.03, 0.02]}>
          <boxGeometry args={[0.034, 0.034, 0.012]} />
          <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.4 + stamp * 1.6} metalness={0.5} roughness={0.28} />
        </mesh>
      </group>
      {stampT !== null ? <PulseRing position={[tileX + 0.27, 1.49, 0.2]} rotation={[0, -0.14, 0]} radius={0.19} t={stampT} color={accentHot} tube={0.01} /> : null}

      {/* 内容溯源链：三枚账本块依次链接点亮 */}
      {[0, 1, 2].map((i) => {
        const on = clamp01((chainOn * 3 - i) / 0.45);
        return (
          <group key={i} position={[-0.62 + i * 0.17, 0.9, 0.02]}>
            <mesh geometry={DF_CHIP} scale={0.62} castShadow>
              <meshPhysicalMaterial color="#122033" metalness={0.9} roughness={0.26} clearcoat={0.5} envMapIntensity={1.75} emissive={accent} emissiveIntensity={0.05 + on * 0.85} />
            </mesh>
            <mesh position={[0, 0.1, 0]}>
              <boxGeometry args={[0.06, 0.012, 0.06]} />
              <meshBasicMaterial color={on > 0.5 ? accentHot : "#31445E"} transparent opacity={0.55 + on * 0.45} />
            </mesh>
          </group>
        );
      })}
      {[0, 1].map((i) => (
        <mesh key={i} position={[-0.535 + i * 0.17, 0.9, 0.02]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.012, 0.012, 0.1, 8]} />
          <meshBasicMaterial color={accent} transparent opacity={0.25 + chainOn * 0.55} />
        </mesh>
      ))}
    </group>
  );
};

/* v5：英雄收尾 —— 防护罩升起挡下上传素材，放大镜在素材堆里锁定原始来源 */
const DfShieldHero: React.FC<{ p: number; accent: string; accentHot: string; accent2: string }> = ({ p, accent, accentHot, accent2 }) => {
  const pbr = usePbr();
  const shieldUp = seg(p, 0.16, 0.48);
  const blocked = seg(p, 0.44, 0.58);
  const scan = seg(p, 0.58, 0.82);
  const found = seg(p, 0.82, 0.92);
  const hitT = eventT(p, 0.4, 0.2);
  const lockT = eventT(p, 0.82, 0.16);

  const cardCable = useMemo(
    () =>
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(-1.1, 0.7, 0.28),
          new THREE.Vector3(-0.7, 0.45, 0.2),
          new THREE.Vector3(-0.3, 0.55, 0.06),
          new THREE.Vector3(-0.1, 0.62, 0.0),
        ]),
        24,
        0.022,
        8,
        false,
      ),
    [],
  );

  return (
    <group>
      {/* 中心基座 */}
      <mesh position={[0, 0.3, 0.02]} castShadow receiveShadow>
        <cylinderGeometry args={[0.5, 0.56, 0.32, 40]} />
        <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.3} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.3, 0.3)} clearcoat={0.35} envMapIntensity={1.75} />
      </mesh>
      <mesh position={[0, 0.48, 0.02]} receiveShadow>
        <cylinderGeometry args={[0.56, 0.56, 0.06, 40]} />
        <meshPhysicalMaterial color="#0F1929" metalness={0.92} roughness={0.3} normalMap={pbr.aluN} normalScale={new THREE.Vector2(0.24, 0.24)} clearcoat={0.45} envMapIntensity={1.74} />
      </mesh>
      <mesh position={[0, 0.515, 0.02]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.5, 0.014, 8, 52]} />
        <meshBasicMaterial color={accent} transparent opacity={0.2 + shieldUp * 0.45} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>

      {/* 个人资料卡 */}
      <group position={[0, 1.32, 0.02]} rotation={[0, -0.18, 0]}>
        <mesh geometry={DF_ID_CARD} castShadow>
          <meshPhysicalMaterial
            color="#0E1828"
            metalness={0.92}
            roughness={0.26}
            normalMap={pbr.aluN}
            normalScale={new THREE.Vector2(0.22, 0.22)}
            clearcoat={0.5}
            envMapIntensity={1.76}
            emissive={accent}
            emissiveIntensity={0.08 + shieldUp * 0.08}
          />
        </mesh>
        <mesh position={[0, 0.2, 0.04]}>
          <boxGeometry args={[0.72, 0.62, 0.016]} />
          <meshStandardMaterial color="#071221" metalness={0.5} roughness={0.22} emissive={accent} emissiveIntensity={0.1} />
        </mesh>
        {/* 头像剪影 */}
        <mesh position={[0, 0.3, 0.054]}>
          <circleGeometry args={[0.15, 26]} />
          <meshBasicMaterial color={accentHot} transparent opacity={0.62} />
        </mesh>
        <mesh position={[0, -0.005, 0.056]}>
          <torusGeometry args={[0.152, 0.008, 6, 30]} />
          <meshBasicMaterial color={accent} transparent opacity={0.7} />
        </mesh>
        <mesh position={[0, 0.11, 0.052]}>
          <boxGeometry args={[0.42, 0.16, 0.012]} />
          <meshBasicMaterial color={accentHot} transparent opacity={0.34} />
        </mesh>
        {/* 信息条 */}
        {[
          [-0.02, -0.16, 0.5],
          [-0.07, -0.24, 0.4],
          [-0.04, -0.32, 0.46],
        ].map(([x, y, w], i) => (
          <mesh key={i} position={[x, y, 0.052]}>
            <boxGeometry args={[w, 0.034, 0.012]} />
            <meshBasicMaterial color={i === 0 ? accentHot : "#8EA4C2"} transparent opacity={0.55 - i * 0.08} />
          </mesh>
        ))}
        <mesh position={[0.25, -0.4, 0.05]}>
          <boxGeometry args={[0.16, 0.11, 0.02]} />
          <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} envMapIntensity={1.92} emissive={GOLD} emissiveIntensity={0.15} />
        </mesh>
        {[-0.38, 0.38].map((x) =>
          [-0.52, 0.52].map((y) => <Bolt key={`${x}-${y}`} position={[x, y, 0.038]} r={0.022} />),
        )}
      </group>

      {/* 玻璃防护罩：从底座向上升起罩住资料卡 */}
      <group position={[0, 0.52, 0.3]} scale={[1, 0.05 + 0.95 * shieldUp, 1]}>
        <mesh geometry={DF_SHIELD} position={[0, 0.74, 0]} castShadow>
          <meshPhysicalMaterial
            color="#E6F5FF"
            transmission={0.94}
            thickness={0.09}
            ior={1.35}
            roughness={0.08}
            metalness={0}
            clearcoat={1}
            clearcoatRoughness={0.06}
            envMapIntensity={1.05}
            emissive={accent}
            emissiveIntensity={0.012 + blocked * 0.02}
            transparent
            opacity={0.26}
          />
        </mesh>
        {/* 边框灯带 */}
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * 0.56, 0.74, 0.03]}>
            <boxGeometry args={[0.04, 1.42, 0.055]} />
            <meshStandardMaterial color={STEEL} emissive={accent} emissiveIntensity={0.1 + shieldUp * 0.45 + blocked * 0.22} metalness={0.85} roughness={0.25} />
          </mesh>
        ))}
        {[-1, 1].map((s) => (
          <mesh key={s} position={[0, 0.74 + s * 0.7, 0.03]}>
            <boxGeometry args={[1.1, 0.04, 0.055]} />
            <meshStandardMaterial color={STEEL} emissive={accent} emissiveIntensity={0.1 + shieldUp * 0.45 + blocked * 0.22} metalness={0.85} roughness={0.25} />
          </mesh>
        ))}
        <mesh position={[0, 0.74, 0.045]}>
          <boxGeometry args={[1.04, 1.34, 0.01]} />
          <meshBasicMaterial color={accent} transparent opacity={0.012 + blocked * 0.03} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
      </group>
      {hitT !== null ? <PulseRing position={[0, 1.34, 0.38]} rotation={[0, -0.18, 0]} radius={0.34} t={hitT} color={accent} /> : null}

      {/* 左侧上传源：摄像头 + 声纹条 */}
      <group position={[-1.28, 0.92, 0.28]} rotation={[0, 0.58, 0]}>
        <mesh position={[0, -0.4, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.6, 0.12, 0.5]} />
          <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.3} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.25, 0.25)} clearcoat={0.35} envMapIntensity={1.75} />
        </mesh>
        <mesh geometry={DF_UP_BOX} castShadow>
          <meshPhysicalMaterial color="#111C2D" metalness={0.9} roughness={0.27} normalMap={pbr.aluN} normalScale={new THREE.Vector2(0.22, 0.22)} clearcoat={0.5} envMapIntensity={1.74} emissive={accent2} emissiveIntensity={0.05 + (1 - blocked) * 0.08} />
        </mesh>
        {/* 镜头 */}
        <mesh position={[0, 0.14, 0.26]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.105, 0.12, 0.12, 24]} />
          <meshPhysicalMaterial color="#0A111E" metalness={0.92} roughness={0.22} clearcoat={0.6} envMapIntensity={1.8} />
        </mesh>
        <mesh position={[0, 0.14, 0.325]}>
          <sphereGeometry args={[0.07, 18, 12]} />
          <meshPhysicalMaterial color="#8FE9F7" transmission={0.65} thickness={0.1} roughness={0.05} ior={1.45} clearcoat={1} envMapIntensity={1.45} />
        </mesh>
        {/* 出声孔与状态灯 */}
        {[-0.08, -0.15, -0.22].map((y) => (
          <mesh key={y} position={[0, y, 0.215]}>
            <boxGeometry args={[0.28, 0.028, 0.014]} />
            <meshStandardMaterial color="#050B14" metalness={0.6} roughness={0.4} />
          </mesh>
        ))}
        <Led position={[0.18, 0.24, 0.215]} color={accent2} on={1 - blocked * 0.85} r={0.022} />
        <mesh position={[-0.16, 0.34, -0.08]} castShadow>
          <cylinderGeometry args={[0.012, 0.016, 0.24, 8]} />
          <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} envMapIntensity={1.75} />
        </mesh>
        <Led position={[-0.16, 0.47, -0.08]} color={accent2} on={1 - blocked * 0.85} r={0.018} />
        <Bolt position={[-0.2, 0.24, 0.215]} r={0.018} />
        <Bolt position={[0.2, -0.08, 0.215]} r={0.018} />
      </group>

      {/* 上传素材数据块：飞向资料卡，被防护罩挡下后消散 */}
      {[0, 1, 2].map((j) => {
        const t = clamp01((p - (0.06 + j * 0.075)) / 0.34);
        if (t <= 0.01 || t >= 0.99) return null;
        const flying = clamp01(t / 0.72);
        const pos = arc3([-0.98, 1.14, 0.36], [0.02, 1.32, 0.38], flying, 0.26);
        const fade = t > 0.72 ? Math.max(0, 1 - (t - 0.72) / 0.26) : 1;
        return (
          <mesh key={j} geometry={DF_CHIP} position={[pos[0] - (t > 0.72 ? (t - 0.72) * 0.8 : 0), pos[1], pos[2]]} scale={0.72 * fade} rotation={[p * 5 + j, p * 4, j]}>
            <meshStandardMaterial color={accent2} emissive={accent2} emissiveIntensity={1.5} metalness={0.5} roughness={0.28} />
          </mesh>
        );
      })}

      {/* 右侧原始来源素材架 + 放大镜扫描 */}
      <group position={[1.2, 0.92, 0.26]} rotation={[0, -0.56, 0]}>
        <mesh position={[0, -0.4, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.62, 0.12, 0.54]} />
          <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.3} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.25, 0.25)} clearcoat={0.35} envMapIntensity={1.75} />
        </mesh>
        <mesh position={[0.05, 0.16, -0.1]} castShadow>
          <boxGeometry args={[0.58, 0.68, 0.06]} />
          <meshPhysicalMaterial color={DARK_METAL} metalness={0.92} roughness={0.28} normalMap={pbr.aluN} normalScale={new THREE.Vector2(0.22, 0.22)} clearcoat={0.4} envMapIntensity={1.72} />
        </mesh>
        {[0, 1, 2].map((i) => {
          const isFound = i === 1;
          const lift = isFound ? found * 0.08 : 0;
          const glow = isFound ? found : 0.12 * seg(p, 0.6, 0.8);
          return (
            <group key={i} position={[-0.07 + i * 0.08, 0.14 - i * 0.05 + lift, 0.02 + i * 0.055]} rotation={[-0.12, -0.14 + i * 0.08, 0]}>
              <mesh geometry={DF_SRC_CARD} castShadow>
                <meshPhysicalMaterial
                  color="#0E1A2B"
                  metalness={0.86}
                  roughness={0.25}
                  clearcoat={0.55}
                  envMapIntensity={1.72}
                  emissive={accent}
                  emissiveIntensity={0.06 + glow * 0.45}
                />
              </mesh>
              <mesh position={[0, 0.12, 0.026]}>
                <circleGeometry args={[0.075, 18]} />
                <meshBasicMaterial color={isFound && found > 0.5 ? accentHot : "#7E96B6"} transparent opacity={0.5 + glow * 0.5} />
              </mesh>
              <mesh position={[-0.03, -0.02, 0.026]}>
                <boxGeometry args={[0.26, 0.03, 0.008]} />
                <meshBasicMaterial color={accentHot} transparent opacity={0.45 + glow * 0.4} />
              </mesh>
              <mesh position={[-0.05, -0.1, 0.026]}>
                <boxGeometry args={[0.2, 0.024, 0.008]} />
                <meshBasicMaterial color="#8EA4C2" transparent opacity={0.4} />
              </mesh>
              <Led position={[0.18, 0.23, 0.026]} color={isFound ? accent : accent2} on={isFound ? found : 0.2} r={0.016} />
            </group>
          );
        })}
      </group>

      {/* 放大镜：在素材架上扫描并锁定原始来源 */}
      <group position={[1.18 + lerp(-0.14, 0.08, scan), 1.42 + lerp(0.08, -0.06, scan), 0.56]} rotation={[0, -0.5, 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
          <torusGeometry args={[0.2, 0.028, 12, 44]} />
          <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.2} clearcoat={0.4} envMapIntensity={1.95} emissive={accent} emissiveIntensity={0.1 + found * 0.4} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.185, 0.185, 0.03, 36]} />
          <meshPhysicalMaterial color="#CFEFFF" transmission={0.78} thickness={0.14} ior={1.45} roughness={0.05} clearcoat={1} envMapIntensity={1.45} transparent opacity={0.72} />
        </mesh>
        <mesh position={[0.32, -0.24, 0]} rotation={[0, 0, 0.75]} castShadow>
          <cylinderGeometry args={[0.034, 0.042, 0.42, 14]} />
          <meshPhysicalMaterial color={DARK_METAL} metalness={0.9} roughness={0.28} clearcoat={0.45} envMapIntensity={1.75} />
        </mesh>
        <mesh position={[0.22, 0.15, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.05, 0.014, 8, 20]} />
          <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} envMapIntensity={1.92} />
        </mesh>
      </group>
      {lockT !== null ? <PulseRing position={[1.2, 1.38, 0.46]} rotation={[0, -0.5, 0]} radius={0.3} t={lockT} color={accent} /> : null}
      {found > 0.01 ? (
        <group position={[1.34, 1.16, 0.5]} rotation={[0, -0.5, 0]} scale={found}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.09, 0.09, 0.035, 6]} />
            <meshStandardMaterial color="#0E3B3A" emissive={accent} emissiveIntensity={1.3} metalness={0.6} roughness={0.26} />
          </mesh>
          <mesh position={[-0.022, 0, 0.024]} rotation={[0, 0, -0.75]}>
            <boxGeometry args={[0.026, 0.075, 0.012]} />
            <meshBasicMaterial color={accentHot} />
          </mesh>
          <mesh position={[0.022, 0.01, 0.024]} rotation={[0, 0, 0.72]}>
            <boxGeometry args={[0.026, 0.115, 0.012]} />
            <meshBasicMaterial color={accentHot} />
          </mesh>
        </group>
      ) : null}

      <mesh geometry={cardCable}>
        <meshPhysicalMaterial color="#0B1019" metalness={0.35} roughness={0.55} clearcoat={0.25} envMapIntensity={1.2} />
      </mesh>
    </group>
  );
};

/* ---------------------------- EP.18 主场景 ---------------------------- */

export const DeepfakeScene: React.FC<SceneProps> = ({ frame, dur, v, accent, accentHot, accent2 }) => {
  const p = clamp01(frame / (dur - 1));
  const cam = deepfakeCam(v, p);

  return (
    <ThreeStage {...SIZE} dpr={1.5} bg={BG} fog={[11, 32]} env={0.34} shadows filmic exposure={1.07} cam={cam}>
      <StudioLights keyIntensity={1.85} rimColor={accent} rimIntensity={26} fillColor={accent2} />
      <CinemaEnv intensity={0.52} />
      <StageFloor y={-0.36} size={28} color="#05070F" />

      <DfBench accent={accent} p={p} />

      {/* v0：融合媒体调查台 */}
      {v === 0 ? (
        <group>
          <DfConsole p={p} accent={accent} accentHot={accentHot} />
          <DeepfakeMonitor p={p} accent={accent} accentHot={accentHot} accent2={accent2} />
          <DfCaptureRig p={p} accent={accent} accentHot={accentHot} accent2={accent2} />
          <DfSampleRack p={p} accent={accent} accentHot={accentHot} />
        </group>
      ) : null}

      {/* v1：人脸绑定与拆解重组 */}
      {v === 1 ? <DfFaceLab p={p} accent={accent} accentHot={accentHot} accent2={accent2} /> : null}

      {/* v2：俯视冒充亲友骗局 */}
      {v === 2 ? <DfScamDesk p={p} accent={accent} accentHot={accentHot} accent2={accent2} /> : null}

      {/* v3：微距挂断与回拨核验 */}
      {v === 3 ? <DfVerifyRig p={p} accent={accent} accentHot={accentHot} accent2={accent2} /> : null}

      {/* v4：微距激光水印与 AI 标识 */}
      {v === 4 ? <DfLabelStation p={p} accent={accent} accentHot={accentHot} accent2={accent2} /> : null}

      {/* v5：防护罩与原始来源核验 */}
      {v === 5 ? <DfShieldHero p={p} accent={accent} accentHot={accentHot} accent2={accent2} /> : null}

      <Dust frame={frame} count={48} radius={3.0} yTop={3.2} yBottom={-0.1} color={accentHot} size={0.016} opacity={0.32} />
    </ThreeStage>
  );
};

/* ================================================================== */
/* EP.19 · COMPANION：AI 陪伴与情绪价值                                 */
/* 六幕：深夜陪聊 → 记忆卡插入与人设旋钮 → 俯视情绪消费 → 依赖束缚微距 → */
/* 隐私保险库 → 回归真实关系的暖灯餐桌                                   */
/* ================================================================== */

const CP_NIGHTSTAND = new RoundedBoxGeometry(1.86, 0.7, 0.92, 4, 0.05);
const CP_NIGHT_TOP = new RoundedBoxGeometry(1.98, 0.07, 1.04, 4, 0.03);
const CP_PHONE = new RoundedBoxGeometry(0.5, 0.96, 0.05, 4, 0.05);
const CP_BUBBLE = new RoundedBoxGeometry(0.46, 0.24, 0.035, 3, 0.05);
const CP_CHASSIS = new RoundedBoxGeometry(1.0, 1.08, 0.4, 5, 0.16);
const CP_CARD = new RoundedBoxGeometry(0.44, 0.34, 0.045, 3, 0.03);
const CP_TOKEN = new THREE.CylinderGeometry(0.13, 0.13, 0.06, 28);
const CP_TIER = new RoundedBoxGeometry(0.36, 0.035, 0.48, 3, 0.025);
const CP_GIFT = new RoundedBoxGeometry(0.5, 0.34, 0.5, 4, 0.04);
const CP_GIFT_LID = new RoundedBoxGeometry(0.54, 0.08, 0.54, 4, 0.03);
const CP_POD_SMALL = new RoundedBoxGeometry(0.46, 0.46, 0.26, 4, 0.12);
const CP_CHARM = new RoundedBoxGeometry(0.2, 0.2, 0.05, 3, 0.04);
const CP_SECRET = new RoundedBoxGeometry(0.5, 0.04, 0.34, 3, 0.02);
const CP_VAULT_BASE = new THREE.CylinderGeometry(0.5, 0.56, 0.16, 44);
const CP_VAULT_LID = new THREE.CylinderGeometry(0.46, 0.48, 0.14, 44);
const CP_POD_TALL = new RoundedBoxGeometry(0.42, 0.64, 0.34, 5, 0.14);
const CP_UP_CARD = new RoundedBoxGeometry(0.3, 0.42, 0.035, 3, 0.025);

const companionCam = (v: number, p: number): Cam => {
  const k = ease(p);
  switch (v) {
    case 0: {
      // 建立镜头：深夜卧室床头柜，慢慢推近陪伴灯与亮起的手机
      const a = -0.4 + k * 0.34;
      const r = 8.9 - k * 0.9;
      return { pos: [Math.sin(a) * r, 2.42 - k * 0.42, Math.cos(a) * r], look: [0, 0.56, 0.02], fov: 42 };
    }
    case 1: {
      // 微距：机身记忆卡槽与顶部人设旋钮
      const a = 0.28 + k * 0.22;
      const r = 5.6 - k * 0.35;
      return { pos: [Math.sin(a) * r, 1.64 - k * 0.08, Math.cos(a) * r], look: [0.02, 0.98, 0.04], fov: 36 };
    }
    case 2: {
      // 俯视：订阅卡、闸机、心形代币与玻璃收集罐
      const a = 0.56 - k * 0.14;
      const rh = 4.7 - k * 0.3;
      return { pos: [Math.sin(a) * rh, 5.6 - k * 0.3, Math.cos(a) * rh], look: [0, 0.34, 0.52], fov: 40 };
    }
    case 3: {
      // 微距：使用时长表盘、束缚线缆收紧、陪伴端与挂坠
      const a = -0.44 + k * 0.22;
      const r = 5.5 - k * 0.35;
      return { pos: [Math.sin(a) * r, 1.62 - k * 0.08, Math.cos(a) * r], look: [-0.02, 0.98, 0.08], fov: 35 };
    }
    case 4: {
      // 高位斜俯：玻璃记忆保险库、同意钥匙与删除拉杆
      const a = 0.34 + k * 0.22;
      const rh = 5.8 - k * 0.4;
      return { pos: [Math.sin(a) * rh, 4.5 - k * 0.3, Math.cos(a) * rh], look: [0, 0.56, 0.14], fov: 40 };
    }
    default: {
      // 低位英雄镜头：陪伴设备退后，暖灯与两杯热饮亮起
      const a = -0.34 + k * 0.24;
      const r = 8.4 - k * 0.7;
      return { pos: [Math.sin(a) * r, 1.66 - k * 0.12, Math.cos(a) * r], look: [0.1, 0.52, 0.04], fov: 42 };
    }
  }
};

/* 暖色圆桌底座（与 Deepfake 冷色工作台加以区分） */
const CpBench: React.FC<{ accent: string; accentHot: string; p: number }> = ({ accent, accentHot, p }) => {
  const pbr = usePbr();
  const trim = 0.22 + 0.3 * ease(p);
  return (
    <group>
      <mesh position={[0, 0.06, 0]} receiveShadow>
        <cylinderGeometry args={[1.98, 2.04, 0.12, 72]} />
        <meshPhysicalMaterial color="#150F1A" metalness={0.88} roughness={0.36} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.4, 0.4)} clearcoat={0.32} envMapIntensity={1.55} />
      </mesh>
      <mesh position={[0, 0.125, 0]} receiveShadow>
        <cylinderGeometry args={[1.9, 1.92, 0.02, 72]} />
        <meshPhysicalMaterial color="#221826" metalness={0.86} roughness={0.4} normalMap={pbr.aluN} normalScale={new THREE.Vector2(0.28, 0.28)} clearcoat={0.36} envMapIntensity={1.5} />
      </mesh>
      {[0.95, 1.5, 1.82].map((r, i) => (
        <mesh key={i} position={[0, 0.14, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[r, 0.007, 6, 96]} />
          <meshBasicMaterial color={i === 1 ? accent : "#6A5A76"} transparent opacity={i === 1 ? 0.16 + trim * 0.22 : 0.2} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
      ))}
      {Array.from({ length: 24 }, (_, i) => {
        const a = (i / 24) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.sin(a) * 1.74, 0.142, Math.cos(a) * 1.74]} rotation={[0, a, 0]}>
            <boxGeometry args={[0.08, 0.008, 0.018]} />
            <meshBasicMaterial color={accentHot} transparent opacity={0.12 + trim * 0.2} blending={THREE.AdditiveBlending} depthWrite={false} />
          </mesh>
        );
      })}
      {Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * Math.PI * 2 + 0.2;
        return <Bolt key={i} position={[Math.cos(a) * 1.68, 0.155, Math.sin(a) * 1.68]} r={0.032} />;
      })}
    </group>
  );
};

/* v0：深夜床头柜 —— 陪伴灯、手机聊天气泡依次弹出 */
const CpNightStand: React.FC<{ p: number; accent: string; accentHot: string; accent2: string }> = ({ p, accent, accentHot, accent2 }) => {
  const pbr = usePbr();
  const wake = seg(p, 0.06, 0.2);
  const warm = seg(p, 0.4, 0.86);
  const breath = 0.5 + 0.5 * Math.sin(p * 12);
  const bubbleIn = [0, 1, 2].map((i) => seg(p, 0.14 + i * 0.13, 0.3 + i * 0.13));

  return (
    <group>
      {/* 床头柜 */}
      <group position={[0, 0, 0]}>
        <mesh geometry={CP_NIGHTSTAND} position={[0, 0.58, 0]} castShadow receiveShadow>
          <meshPhysicalMaterial color="#241B29" metalness={0.62} roughness={0.38} normalMap={pbr.aluN} normalScale={new THREE.Vector2(0.3, 0.3)} clearcoat={0.45} envMapIntensity={1.55} />
        </mesh>
        <mesh geometry={CP_NIGHT_TOP} position={[0, 0.965, 0]} castShadow receiveShadow>
          <meshPhysicalMaterial color="#352732" metalness={0.5} roughness={0.34} normalMap={pbr.plasticN} normalScale={new THREE.Vector2(0.3, 0.3)} clearcoat={0.55} envMapIntensity={1.6} />
        </mesh>
        {/* 抽屉面板与金色拉手 */}
        <mesh position={[0, 0.62, 0.47]}>
          <boxGeometry args={[1.56, 0.44, 0.03]} />
          <meshPhysicalMaterial color="#2A1F2E" metalness={0.55} roughness={0.36} normalMap={pbr.plasticN} normalScale={new THREE.Vector2(0.25, 0.25)} clearcoat={0.5} envMapIntensity={1.55} />
        </mesh>
        <mesh position={[0, 0.62, 0.5]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.07, 0.018, 8, 24]} />
          <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} clearcoat={0.4} envMapIntensity={1.9} />
        </mesh>
        {[-0.78, 0.78].map((x) =>
          [-0.36, 0.36].map((z) => (
            <mesh key={`${x}-${z}`} position={[x, 0.2, z]} castShadow>
              <cylinderGeometry args={[0.045, 0.035, 0.16, 12]} />
              <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} envMapIntensity={1.75} />
            </mesh>
          )),
        )}
        {/* 桌面边缘暖色灯带 */}
        <mesh position={[0, 0.995, 0.5]}>
          <boxGeometry args={[1.8, 0.016, 0.02]} />
          <meshBasicMaterial color={accent} transparent opacity={0.18 + wake * 0.4 + warm * 0.25} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
      </group>

      {/* 陪伴灯：圆润陶瓷机身 + 表情屏 + 底部暖光环 */}
      <group position={[-0.58, 1.0, 0.04]} rotation={[0, 0.25 + warm * 0.35, 0]}>
        <mesh position={[0, 0.05, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.23, 0.27, 0.1, 32]} />
          <meshPhysicalMaterial color="#3A2B3A" metalness={0.8} roughness={0.32} clearcoat={0.45} envMapIntensity={1.6} />
        </mesh>
        <mesh position={[0, 0.1, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.24, 0.018, 8, 40]} />
          <meshBasicMaterial color={accent} transparent opacity={0.25 + warm * 0.6} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
        <group position={[0, 0.44, 0]} scale={[1, 1.06, 1]}>
          <mesh castShadow>
            <sphereGeometry args={[0.235, 36, 26]} />
            <meshPhysicalMaterial color="#EAD6E4" metalness={0.18} roughness={0.3} normalMap={pbr.plasticN} normalScale={new THREE.Vector2(0.18, 0.18)} clearcoat={0.8} clearcoatRoughness={0.12} envMapIntensity={1.5} emissive={accent} emissiveIntensity={0.04 + warm * 0.1} />
          </mesh>
          {/* 布艺腰环 */}
          <mesh position={[0, -0.06, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.225, 0.035, 10, 40]} />
            <meshPhysicalMaterial color="#8E5E7C" metalness={0.25} roughness={0.7} normalMap={pbr.plasticN} normalScale={new THREE.Vector2(0.4, 0.4)} envMapIntensity={1.2} />
          </mesh>
          {/* 表情屏 */}
          <mesh position={[0, 0.04, 0.19]} scale={[0.72, 0.58, 0.35]}>
            <sphereGeometry args={[0.138, 24, 18]} />
            <meshPhysicalMaterial color="#160F1C" metalness={0.5} roughness={0.08} clearcoat={1} clearcoatRoughness={0.04} envMapIntensity={1.35} emissive={accent} emissiveIntensity={0.05 + wake * 0.12} />
          </mesh>
          {[-0.055, 0.055].map((x) => (
            <mesh key={x} position={[x, 0.062, 0.213]} scale={[1, 0.5 + breath * 0.18, 1]}>
              <sphereGeometry args={[0.026, 14, 10]} />
              <meshBasicMaterial color={accentHot} />
            </mesh>
          ))}
          <mesh position={[0, 0.005, 0.215]} rotation={[0, 0, Math.PI]}>
            <torusGeometry args={[0.036, 0.009, 6, 18, Math.PI]} />
            <meshBasicMaterial color={accentHot} />
          </mesh>
          {/* 顶部小按键 */}
          <mesh position={[0, 0.235, 0]}>
            <cylinderGeometry args={[0.035, 0.045, 0.03, 16]} />
            <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} envMapIntensity={1.9} />
          </mesh>
        </group>
      </group>

      {/* 手机：支架上亮起的聊天界面 */}
      <group position={[0.46, 1.0, 0.08]}>
        <mesh position={[0, 0.08, -0.04]} castShadow>
          <boxGeometry args={[0.34, 0.16, 0.28]} />
          <meshPhysicalMaterial color="#30232F" metalness={0.72} roughness={0.34} clearcoat={0.4} envMapIntensity={1.55} />
        </mesh>
        <group position={[0, 0.56, 0.1]} rotation={[-0.14, -0.3, 0]}>
          <mesh geometry={CP_PHONE} castShadow>
            <meshPhysicalMaterial color="#120F1A" metalness={0.9} roughness={0.26} normalMap={pbr.aluN} normalScale={new THREE.Vector2(0.2, 0.2)} clearcoat={0.6} envMapIntensity={1.7} emissive={accent} emissiveIntensity={0.05 + wake * 0.1} />
          </mesh>
          <mesh position={[0, 0, 0.03]}>
            <planeGeometry args={[0.42, 0.84]} />
            <meshPhysicalMaterial color="#1A0E1C" metalness={0.4} roughness={0.08} clearcoat={1} envMapIntensity={1.25} emissive={accent} emissiveIntensity={0.06 + wake * 0.18} />
          </mesh>
          <mesh position={[0, 0.42, 0.036]}>
            <boxGeometry args={[0.16, 0.028, 0.012]} />
            <meshStandardMaterial color="#080510" metalness={0.4} roughness={0.4} />
          </mesh>
          {/* 屏幕内对话条 */}
          {[0, 1, 2].map((i) => (
            <mesh key={i} position={[i % 2 === 0 ? -0.06 : 0.06, 0.24 - i * 0.15, 0.036]}>
              <boxGeometry args={[0.26, 0.1, 0.008]} />
              <meshBasicMaterial color={i % 2 === 0 ? accentHot : accent2} transparent opacity={0.25 + bubbleIn[i] * 0.7} />
            </mesh>
          ))}
          <mesh position={[0, -0.34, 0.036]}>
            <boxGeometry args={[0.34, 0.06, 0.008]} />
            <meshBasicMaterial color="#8E7E9C" transparent opacity={0.35 + wake * 0.3} />
          </mesh>
        </group>
      </group>

      {/* 三个从手机升起的聊天气泡（一次性依次弹出） */}
      {[
        [-0.12, 1.94, 0.4, 0.16],
        [0.7, 2.08, 0.26, -0.2],
        [0.3, 2.28, 0.42, 0.04],
      ].map(([x, y, z, ry], i) => {
        const t = bubbleIn[i];
        if (t <= 0.01) return null;
        const col = i === 0 ? accentHot : i === 1 ? accent2 : accent;
        return (
          <group key={i} position={[x, lerp(y - 0.36, y, t), z]} rotation={[0, ry, 0]} scale={0.55 + 0.45 * t}>
            <mesh geometry={CP_BUBBLE} castShadow>
              <meshPhysicalMaterial color="#1B1224" metalness={0.6} roughness={0.24} clearcoat={0.7} envMapIntensity={1.55} emissive={col} emissiveIntensity={0.25 + t * 0.35} />
            </mesh>
            <mesh position={[-0.03, 0.04, 0.024]}>
              <boxGeometry args={[0.28, 0.03, 0.01]} />
              <meshBasicMaterial color={col} transparent opacity={0.85} />
            </mesh>
            <mesh position={[-0.07, -0.03, 0.024]}>
              <boxGeometry args={[0.2, 0.026, 0.01]} />
              <meshBasicMaterial color="#B9A7C8" transparent opacity={0.55} />
            </mesh>
            <mesh position={[-0.2, -0.17, 0]} rotation={[0, 0, 0.6]}>
              <boxGeometry args={[0.1, 0.09, 0.03]} />
              <meshPhysicalMaterial color="#1B1224" metalness={0.6} roughness={0.24} clearcoat={0.7} envMapIntensity={1.55} emissive={col} emissiveIntensity={0.25 + t * 0.35} />
            </mesh>
          </group>
        );
      })}

      {/* 床头马克杯 */}
      <group position={[0.86, 1.0, 0.28]}>
        <mesh position={[0, 0.075, 0]} castShadow>
          <cylinderGeometry args={[0.1, 0.085, 0.15, 24]} />
          <meshPhysicalMaterial color="#D8C4CE" metalness={0.2} roughness={0.3} clearcoat={0.8} envMapIntensity={1.45} normalMap={pbr.plasticN} normalScale={new THREE.Vector2(0.15, 0.15)} />
        </mesh>
        <mesh position={[0, 0.152, 0]}>
          <cylinderGeometry args={[0.086, 0.086, 0.01, 24]} />
          <meshStandardMaterial color="#3A2014" metalness={0.2} roughness={0.35} />
        </mesh>
        <mesh position={[0.115, 0.08, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.05, 0.013, 8, 20]} />
          <meshPhysicalMaterial color="#D8C4CE" metalness={0.2} roughness={0.3} clearcoat={0.8} envMapIntensity={1.45} />
        </mesh>
      </group>
    </group>
  );
};

/* v1：微距机身 —— 记忆卡沿导槽插入卡槽，屏幕记忆行增加，人设旋钮拧到位 */
const CpMemorySlot: React.FC<{ p: number; accent: string; accentHot: string; accent2: string }> = ({ p, accent, accentHot, accent2 }) => {
  const pbr = usePbr();
  const knob = seg(p, 0.5, 0.88);
  const rings = [eventT(p, 0.36, 0.14), eventT(p, 0.68, 0.14), eventT(p, 0.9, 0.08)];
  const rowsOn = [seg(p, 0.34, 0.46), seg(p, 0.66, 0.78), seg(p, 0.88, 0.96)];

  const cardPath = (i: number): { pos: [number, number, number]; visible: boolean } => {
    const t = clamp01((p - (0.12 + i * 0.26)) / 0.22);
    if (t <= 0.001 || t >= 0.999) return { pos: [0, 0, 0], visible: false };
    const e = ease(t);
    return {
      pos: [lerp(0.9, 0.0, e), lerp(1.36 - i * 0.04, 1.22, e), lerp(0.36, 0.25, e)],
      visible: true,
    };
  };

  return (
    <group>
      {/* 机身 */}
      <group position={[0, 1.4, 0]} rotation={[0, 0.16, 0]}>
        <mesh position={[0, -0.6, 0]} castShadow>
          <boxGeometry args={[0.86, 0.14, 0.44]} />
          <meshPhysicalMaterial color="#3A2A38" metalness={0.8} roughness={0.32} clearcoat={0.4} envMapIntensity={1.6} />
        </mesh>
        <mesh geometry={CP_CHASSIS} castShadow>
          <meshPhysicalMaterial
            color="#E4CFDD"
            metalness={0.22}
            roughness={0.3}
            normalMap={pbr.plasticN}
            normalScale={new THREE.Vector2(0.2, 0.2)}
            clearcoat={0.82}
            clearcoatRoughness={0.12}
            envMapIntensity={1.5}
            emissive={accent}
            emissiveIntensity={0.03 + knob * 0.05}
          />
        </mesh>
        {/* 布艺腰带 + 面板缝 */}
        <mesh position={[0, -0.4, 0]}>
          <boxGeometry args={[1.015, 0.12, 0.415]} />
          <meshPhysicalMaterial color="#8C5F7C" metalness={0.22} roughness={0.72} normalMap={pbr.plasticN} normalScale={new THREE.Vector2(0.45, 0.45)} envMapIntensity={1.15} />
        </mesh>
        <mesh position={[0, 0.18, 0.204]}>
          <boxGeometry args={[0.9, 0.008, 0.012]} />
          <meshStandardMaterial color="#6E5468" metalness={0.5} roughness={0.4} />
        </mesh>
        {[-0.42, 0.42].map((x) =>
          [-0.46, 0.46].map((y) => <Bolt key={`${x}-${y}`} position={[x, y, 0.204]} r={0.022} />),
        )}

        {/* 顶部表情 / 记忆显示屏 */}
        <mesh position={[0, 0.22, 0.208]}>
          <boxGeometry args={[0.74, 0.36, 0.04]} />
          <meshPhysicalMaterial color="#140E1B" metalness={0.55} roughness={0.08} clearcoat={1} clearcoatRoughness={0.04} envMapIntensity={1.35} emissive={accent} emissiveIntensity={0.09 + rowsOn[0] * 0.08 + rowsOn[2] * 0.08} />
        </mesh>
        {[-0.11, 0.11].map((x) => (
          <mesh key={x} position={[x, 0.32, 0.234]}>
            <sphereGeometry args={[0.032, 16, 12]} />
            <meshBasicMaterial color={accentHot} />
          </mesh>
        ))}
        <mesh position={[0, 0.26, 0.236]} rotation={[0, 0, Math.PI]}>
          <torusGeometry args={[0.045, 0.01, 6, 18, Math.PI]} />
          <meshBasicMaterial color={accentHot} />
        </mesh>
        {/* 三条记忆行：每插入一张卡点亮一行 */}
        {[0, 1, 2].map((i) => (
          <mesh key={i} position={[-0.16 + i * 0.02, 0.13 - i * 0.055, 0.234]}>
            <boxGeometry args={[0.42 - i * 0.06, 0.024, 0.008]} />
            <meshBasicMaterial color={i === 0 ? accentHot : accent} transparent opacity={0.14 + rowsOn[i] * 0.82} blending={THREE.AdditiveBlending} depthWrite={false} />
          </mesh>
        ))}

        {/* 卡槽 + 金手指触点 */}
        <mesh position={[0, -0.16, 0.208]}>
          <boxGeometry args={[0.58, 0.15, 0.055]} />
          <meshStandardMaterial color="#0A0710" metalness={0.55} roughness={0.35} />
        </mesh>
        {[-0.17, -0.085, 0, 0.085, 0.17].map((x, i) => (
          <mesh key={i} position={[x, -0.16, 0.238]}>
            <boxGeometry args={[0.05, 0.05, 0.012]} />
            <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} envMapIntensity={1.9} emissive={accentHot} emissiveIntensity={rowsOn[Math.min(2, Math.floor(i / 2))] * 0.35} />
          </mesh>
        ))}
        {[-0.3, 0.3].map((x) => (
          <mesh key={x} position={[x, -0.16, 0.226]}>
            <boxGeometry args={[0.02, 0.17, 0.03]} />
            <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.26} envMapIntensity={1.78} />
          </mesh>
        ))}
        {/* 导槽 */}
        {[-0.075, 0.075].map((dz) => (
          <mesh key={dz} position={[0.44, -0.16, 0.24 + dz]}>
            <boxGeometry args={[0.26, 0.028, 0.022]} />
            <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.24} clearcoat={0.4} envMapIntensity={1.88} />
          </mesh>
        ))}

        {/* 人设旋钮（右下）：带刻度与指示缺口 */}
        <group position={[0.3, -0.34, 0.21]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.1, 0.11, 0.07, 28]} />
            <meshPhysicalMaterial color="#241A26" metalness={0.86} roughness={0.26} clearcoat={0.5} envMapIntensity={1.7} />
          </mesh>
          <group rotation={[0, 0, lerp(-1.1, 0.55, knob)]}>
            <mesh position={[0, 0, 0.04]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.082, 0.092, 0.05, 24]} />
              <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} clearcoat={0.4} envMapIntensity={1.95} />
            </mesh>
            <mesh position={[0, 0.045, 0.07]}>
              <sphereGeometry args={[0.022, 12, 9]} />
              <meshBasicMaterial color={accentHot} />
            </mesh>
          </group>
          {Array.from({ length: 5 }, (_, i) => {
            const a = lerp(-1.1, 0.55, i / 4);
            return (
              <mesh key={i} position={[Math.cos(a + Math.PI / 2) * 0.155, Math.sin(a + Math.PI / 2) * 0.155, 0.0]} rotation={[0, 0, a + Math.PI / 2]}>
                <boxGeometry args={[0.014, 0.04, 0.01]} />
                <meshBasicMaterial color={i === 3 ? accentHot : "#8C7890"} transparent opacity={0.75} />
              </mesh>
            );
          })}
        </group>

        {/* 状态灯 */}
        {[0, 1, 2].map((i) => (
          <Led key={i} position={[-0.34 + i * 0.08, 0.44, 0.2]} color={i === 1 ? accent2 : accent} on={rowsOn[i]} r={0.02} />
        ))}
      </group>

      {/* 三张记忆卡依次沿导槽滑入 */}
      {[0, 1, 2].map((i) => {
        const { pos, visible } = cardPath(i);
        if (!visible) return null;
        return (
          <group key={i} position={pos} rotation={[0, 0.16, 0]}>
            <mesh geometry={CP_CARD} castShadow>
              <meshPhysicalMaterial
                color="#231A2C"
                metalness={0.82}
                roughness={0.24}
                clearcoat={0.6}
                envMapIntensity={1.72}
                emissive={i === 0 ? accentHot : i === 1 ? accent : accent2}
                emissiveIntensity={0.16 + (i === 0 ? rowsOn[0] : 0.2) * 0.25}
              />
            </mesh>
            <mesh position={[0, -0.125, 0.026]}>
              <boxGeometry args={[0.3, 0.026, 0.01]} />
              <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} envMapIntensity={1.9} />
            </mesh>
            <mesh position={[0, 0.05, 0.026]}>
              <boxGeometry args={[0.28, 0.032, 0.01]} />
              <meshBasicMaterial color={accentHot} transparent opacity={0.75} />
            </mesh>
            <mesh position={[0, -0.01, 0.026]}>
              <boxGeometry args={[0.2, 0.026, 0.01]} />
              <meshBasicMaterial color="#B9A4C8" transparent opacity={0.5} />
            </mesh>
            <Led position={[0.17, 0.12, 0.026]} color={accent} on={1} r={0.016} />
          </group>
        );
      })}

      {/* 每次插入到位的锁定光环（一次性） */}
      {rings.map((t, i) =>
        t !== null ? <PulseRing key={i} position={[0, 1.24, 0.3]} rotation={[0, 0.16, 0]} radius={0.3} t={t} color={i === 1 ? accentHot : accent} tube={0.01} /> : null,
      )}
    </group>
  );
};

/* v2：俯视情绪集市 —— 订阅卡刷卡过闸 → 心形代币沿轨道滑入玻璃罐 → 礼盒开启 */
const CP_CHUTE_CURVE = new THREE.CatmullRomCurve3([
  new THREE.Vector3(-0.72, 0.2, 0.3),
  new THREE.Vector3(-0.36, 0.2, 0.52),
  new THREE.Vector3(0.06, 0.2, 0.5),
  new THREE.Vector3(0.42, 0.2, 0.26),
]);
const CP_CHUTE_TUBE = new THREE.TubeGeometry(CP_CHUTE_CURVE, 36, 0.034, 10, false);
const CP_GATE_POST = new RoundedBoxGeometry(0.11, 0.68, 0.13, 3, 0.025);
const CP_GATE_BEAM = new RoundedBoxGeometry(0.14, 0.1, 0.64, 3, 0.025);
const CP_GATE_ARM = new RoundedBoxGeometry(0.05, 0.22, 0.44, 2, 0.02);
const CP_SUB_CARD = new RoundedBoxGeometry(0.3, 0.06, 0.42, 3, 0.02);

const CpEmotionMarket: React.FC<{ p: number; accent: string; accentHot: string; accent2: string }> = ({ p, accent, accentHot, accent2 }) => {
  const pbr = usePbr();
  const swipe = seg(p, 0.04, 0.2);
  const gateOpen = seg(p, 0.4, 0.58);
  const gateT = eventT(p, 0.44, 0.16);
  const fill = clamp01((p - 0.22) / 0.62) * 5;
  const giftOpen = seg(p, 0.78, 0.92);
  const fullT = eventT(p, 0.78, 0.16);

  return (
    <group>
      {/* 玻璃收集罐 */}
      <group position={[0.42, 0.14, 0.02]}>
        <mesh position={[0, 0.05, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.37, 0.4, 0.1, 40]} />
          <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.3} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.25, 0.25)} clearcoat={0.35} envMapIntensity={1.75} />
        </mesh>
        <mesh position={[0, 0.56, 0]}>
          <cylinderGeometry args={[0.32, 0.32, 0.9, 40]} />
          <meshPhysicalMaterial
            color="#FFE4F1"
            transmission={0.84}
            thickness={0.2}
            ior={1.45}
            roughness={0.06}
            metalness={0}
            clearcoat={1}
            clearcoatRoughness={0.05}
            envMapIntensity={1.5}
            transparent
            opacity={0.46}
          />
        </mesh>
        <mesh position={[0, 1.02, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.32, 0.028, 10, 44]} />
          <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} clearcoat={0.4} envMapIntensity={1.92} />
        </mesh>
        <mesh position={[0, 0.11, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.345, 0.014, 8, 44]} />
          <meshBasicMaterial color={accent} transparent opacity={0.3 + clamp01(fill / 5) * 0.55} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
        <Bolt position={[0.3, 0.06, 0.24]} r={0.022} />
        <Bolt position={[-0.3, 0.06, 0.24]} r={0.022} />

        {/* 罐内堆叠的心形代币 */}
        {[0, 1, 2, 3, 4].map((i) => {
          const shown = clamp01((fill - i) * 2.4);
          if (shown <= 0.001) return null;
          return (
            <group key={i} position={[Math.sin(i * 2.1) * 0.05, 0.22 + i * 0.078 + (1 - shown) * 0.12, Math.cos(i * 1.7) * 0.04]} rotation={[0, i * 0.7, 0]} scale={0.4 + 0.5 * shown}>
              <mesh geometry={CP_TOKEN} castShadow>
                <meshPhysicalMaterial
                  color={i % 2 === 0 ? "#FF9AD2" : "#B9A0FF"}
                  metalness={0.72}
                  roughness={0.2}
                  clearcoat={0.6}
                  envMapIntensity={1.7}
                  emissive={i % 2 === 0 ? accent : accent2}
                  emissiveIntensity={0.35 + shown * 0.55}
                />
              </mesh>
              <mesh position={[0, 0.036, 0]}>
                <sphereGeometry args={[0.036, 12, 9]} />
                <meshBasicMaterial color={accentHot} />
              </mesh>
            </group>
          );
        })}
        {fullT !== null ? <PulseRing position={[0, 0.96, 0]} radius={0.42} t={fullT} color={accent} /> : null}
      </group>

      {/* 付费闸机（左）：订阅卡插入读卡器 → 拦阻臂抬起 */}
      <group position={[-0.95, 0.14, 0.22]} rotation={[0, 0.14, 0]}>
        {[-0.24, 0.24].map((z) => (
          <mesh key={z} geometry={CP_GATE_POST} position={[0, 0.38, z]} castShadow receiveShadow>
            <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.3} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.25, 0.25)} clearcoat={0.35} envMapIntensity={1.75} />
          </mesh>
        ))}
        <mesh geometry={CP_GATE_BEAM} position={[0, 0.76, 0]} castShadow>
          <meshPhysicalMaterial color="#2A1E30" metalness={0.88} roughness={0.28} normalMap={pbr.aluN} normalScale={new THREE.Vector2(0.22, 0.22)} clearcoat={0.45} envMapIntensity={1.72} emissive={accent} emissiveIntensity={0.08 + gateOpen * 0.22} />
        </mesh>
        <mesh position={[0, 0.82, 0]}>
          <boxGeometry args={[0.16, 0.016, 0.4]} />
          <meshBasicMaterial color={gateOpen > 0.5 ? accentHot : accent2} transparent opacity={0.9} />
        </mesh>
        {/* 读卡器与滑动插入的订阅卡 */}
        <mesh position={[0, 0.5, 0.36]} castShadow>
          <boxGeometry args={[0.2, 0.26, 0.14]} />
          <meshPhysicalMaterial color="#1B1424" metalness={0.8} roughness={0.28} clearcoat={0.5} envMapIntensity={1.6} />
        </mesh>
        <Led position={[0, 0.58, 0.435]} color={accent} on={swipe} r={0.022} />
        <mesh geometry={CP_SUB_CARD} position={[0, 0.5, lerp(0.62, 0.44, swipe)]}>
          <meshPhysicalMaterial color="#3A1A32" metalness={0.6} roughness={0.24} clearcoat={0.8} envMapIntensity={1.7} emissive={accent} emissiveIntensity={0.2 + swipe * 0.4} />
        </mesh>
        <mesh position={[0, 0.5, lerp(0.62, 0.44, swipe) + 0.036]}>
          <boxGeometry args={[0.22, 0.02, 0.008]} />
          <meshBasicMaterial color={accentHot} transparent opacity={0.8} />
        </mesh>
        {/* 可抬起拦阻臂（pivot 在近端立柱） */}
        <group position={[0, 0.36, 0.24]} rotation={[0, lerp(0.15, 1.35, gateOpen), 0]}>
          <mesh geometry={CP_GATE_ARM} position={[0, 0, -0.22]} castShadow>
            <meshPhysicalMaterial color="#131A28" metalness={0.9} roughness={0.26} clearcoat={0.5} envMapIntensity={1.72} emissive={accent} emissiveIntensity={0.12 + gateOpen * 0.2} />
          </mesh>
          <mesh position={[0, 0, -0.2]}>
            <boxGeometry args={[0.06, 0.06, 0.3]} />
            <meshBasicMaterial color={accentHot} transparent opacity={0.35 + gateOpen * 0.5} />
          </mesh>
        </group>
        {gateT !== null ? <PulseRing position={[0, 0.2, -0.05]} radius={0.5} t={gateT} color={accent} /> : null}
      </group>

      {/* 代币轨道 + 导轨支架 */}
      <mesh geometry={CP_CHUTE_TUBE}>
        <meshPhysicalMaterial color="#6A5A76" metalness={0.94} roughness={0.26} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.3, 0.3)} clearcoat={0.5} envMapIntensity={1.78} emissive={accent} emissiveIntensity={0.1 + gateOpen * 0.12} />
      </mesh>
      {[
        [-0.32, 0.17, 0.5],
        [0.08, 0.17, 0.49],
      ].map(([x, y, z]) => (
        <mesh key={x} position={[x, y, z]} castShadow>
          <boxGeometry args={[0.12, 0.07, 0.12]} />
          <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} envMapIntensity={1.75} />
        </mesh>
      ))}

      {/* 沿轨道滑入罐中的心形代币（一次性 6 枚） */}
      {[0, 1, 2, 3, 4, 5].map((j) => {
        const t = clamp01((p - (0.14 + j * 0.09)) / 0.17);
        if (t <= 0.01 || t >= 0.99) return null;
        const pt = CP_CHUTE_CURVE.getPointAt(ease(t));
        const fade = Math.min(1, (1 - t) * 6) * Math.min(1, t * 8);
        return (
          <mesh key={j} geometry={CP_TOKEN} position={[pt.x, pt.y + 0.045, pt.z]} scale={0.62 * fade} rotation={[0, t * 3 + j, 0]}>
            <meshStandardMaterial color={j % 2 === 0 ? "#FF9AD2" : "#C6B2FF"} emissive={j % 2 === 0 ? accent : accent2} emissiveIntensity={0.95} metalness={0.7} roughness={0.24} />
          </mesh>
        );
      })}

      {/* 订阅档位卡片（左上）：依次点亮 */}
      {[0, 1, 2].map((i) => {
        const lit = seg(p, 0.08 + i * 0.08, 0.2 + i * 0.08);
        return (
          <group key={i} position={[-0.76 + i * 0.05, 0.24 + i * 0.025, -0.48 - i * 0.06]} rotation={[0, -0.32 + i * 0.32, 0]}>
            <mesh geometry={CP_TIER} castShadow>
              <meshPhysicalMaterial color="#1D1428" metalness={0.82} roughness={0.26} clearcoat={0.6} envMapIntensity={1.7} emissive={i === 1 ? accent : accent2} emissiveIntensity={0.06 + lit * 0.4} />
            </mesh>
            <mesh position={[0, 0.022, 0.06]}>
              <boxGeometry args={[0.22, 0.008, 0.04]} />
              <meshBasicMaterial color={accentHot} transparent opacity={0.3 + lit * 0.6} />
            </mesh>
            <mesh position={[0, 0.022, -0.06]}>
              <boxGeometry args={[0.16, 0.008, 0.03]} />
              <meshBasicMaterial color="#B9A4C8" transparent opacity={0.35 + lit * 0.3} />
            </mesh>
            <Led position={[0.12, 0.03, 0.17]} color={accent} on={lit} r={0.018} />
          </group>
        );
      })}

      {/* 礼盒（右后）：结尾开启，露出暖光 */}
      <group position={[-0.3, 0.14, -0.95]} rotation={[0, 0.34, 0]}>
        <mesh geometry={CP_GIFT} position={[0, 0.17, 0]} castShadow receiveShadow>
          <meshPhysicalMaterial color="#42202F" metalness={0.4} roughness={0.3} normalMap={pbr.plasticN} normalScale={new THREE.Vector2(0.25, 0.25)} clearcoat={0.7} envMapIntensity={1.55} emissive={accent} emissiveIntensity={0.05 + giftOpen * 0.12} />
        </mesh>
        {[0, 1].map((k) => (
          <mesh key={k} position={k === 0 ? [0, 0.18, 0] : [0, 0.18, 0]} rotation={[0, k === 0 ? 0 : Math.PI / 2, 0]}>
            <boxGeometry args={[0.405, 0.35, 0.11]} />
            <meshPhysicalMaterial color={GOLD} metalness={0.9} roughness={0.24} clearcoat={0.5} envMapIntensity={1.85} emissive={GOLD} emissiveIntensity={0.15} />
          </mesh>
        ))}
        {giftOpen > 0.01 ? <GlowOrb position={[0, 0.38, 0]} radius={0.1} color={accent} hot={accentHot} pulse={giftOpen * 0.8} /> : null}
        <group position={[0, 0.34, -0.25]} rotation={[-giftOpen * 0.95, 0, 0]}>
          <mesh geometry={CP_GIFT_LID} position={[0, 0.04, 0.25]} castShadow>
            <meshPhysicalMaterial color="#4E2638" metalness={0.4} roughness={0.28} clearcoat={0.75} envMapIntensity={1.58} emissive={accent} emissiveIntensity={0.06 + giftOpen * 0.16} />
          </mesh>
          <mesh position={[0, 0.04, 0.25]}>
            <boxGeometry args={[0.12, 0.02, 0.55]} />
            <meshPhysicalMaterial color={GOLD} metalness={0.9} roughness={0.24} clearcoat={0.5} envMapIntensity={1.85} />
          </mesh>
          {[-0.07, 0.07].map((x) => (
            <mesh key={x} position={[x, 0.11, 0.25]} rotation={[Math.PI / 2, 0, x > 0 ? 0.5 : -0.5]}>
              <torusGeometry args={[0.07, 0.022, 8, 22]} />
              <meshPhysicalMaterial color={GOLD} metalness={0.94} roughness={0.22} clearcoat={0.4} envMapIntensity={1.9} />
            </mesh>
          ))}
        </group>
      </group>
    </group>
  );
};

/* v3：微距依赖风险 —— 使用时长表盘逼近红线，束缚线缆收紧把挂坠拉向陪伴端 */
const CP_NEEDLE = new RoundedBoxGeometry(0.24, 0.03, 0.03, 2, 0.012);
const CP_BEACON = new THREE.CylinderGeometry(0.06, 0.07, 0.08, 20);

const CpTetherGauge: React.FC<{ p: number; accent: string; accentHot: string; accent2: string }> = ({ p, accent, accentHot, accent2 }) => {
  const pbr = usePbr();
  const usage = seg(p, 0.08, 0.8);
  const pull = seg(p, 0.18, 0.82);
  const warn = seg(p, 0.68, 0.78);
  const warnBlink = warn * (0.55 + 0.45 * Math.sin(clamp01((p - 0.68) / 0.3) * Math.PI * 6));
  const warnT = eventT(p, 0.68, 0.18);
  const pendantX = lerp(-0.68, -0.34, pull);
  const knobAngle = lerp(2.3, -0.6, usage);

  const tetherGeos = useMemo(() => {
    const mid: [number, number, number] = [lerp(0.08, -0.02, pull), 1.24 - (1 - pull) * 0.44, 0.2];
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.36, 1.32, 0.12),
      new THREE.Vector3(mid[0] - 0.1, mid[1], mid[2]),
      new THREE.Vector3(mid[0] + 0.1, mid[1] + 0.02, mid[2]),
      new THREE.Vector3(pendantX + 0.16, 1.3, 0.17),
    ]);
    return {
      outer: new THREE.TubeGeometry(curve, 32, 0.022, 8, false),
      inner: new THREE.TubeGeometry(curve, 32, 0.011, 6, false),
    };
  }, [pull, pendantX]);

  return (
    <group>
      {/* 使用时长表盘（中后） */}
      <group position={[-0.02, 1.54, -0.5]} rotation={[0, 0.06, 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.33, 0.33, 0.1, 44]} />
          <meshPhysicalMaterial color="#181020" metalness={0.92} roughness={0.28} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.25, 0.25)} clearcoat={0.45} envMapIntensity={1.74} />
        </mesh>
        <mesh position={[0, 0, 0.054]}>
          <circleGeometry args={[0.29, 44]} />
          <meshStandardMaterial color="#0B0712" metalness={0.55} roughness={0.2} emissive={usage > 0.72 ? accent2 : accent} emissiveIntensity={0.08 + usage * 0.14} />
        </mesh>
        <mesh position={[0, 0, 0.052]}>
          <torusGeometry args={[0.33, 0.02, 8, 52]} />
          <meshPhysicalMaterial color={STEEL} metalness={0.95} roughness={0.24} clearcoat={0.4} envMapIntensity={1.82} />
        </mesh>
        {/* 刻度：越靠右越红 */}
        {Array.from({ length: 12 }, (_, i) => {
          const a = lerp(2.3, -0.6, i / 11);
          const lit = clamp01((usage * 1.06 - i / 11) * 8);
          const hot = i >= 8;
          return (
            <mesh key={i} position={[Math.cos(a) * 0.235, Math.sin(a) * 0.235, 0.062]} rotation={[0, 0, a]}>
              <boxGeometry args={[0.05, 0.018, 0.008]} />
              <meshBasicMaterial color={hot ? accent2 : accentHot} transparent opacity={0.28 + lit * 0.72} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
          );
        })}
        {/* 指针 */}
        <group position={[0, 0, 0.075]} rotation={[0, 0, knobAngle]}>
          <mesh geometry={CP_NEEDLE} position={[0.09, 0, 0]} castShadow>
            <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} clearcoat={0.4} envMapIntensity={1.92} />
          </mesh>
          <mesh position={[0.2, 0, 0]}>
            <sphereGeometry args={[0.026, 12, 9]} />
            <meshBasicMaterial color={usage > 0.72 ? accent2 : accentHot} />
          </mesh>
        </group>
        <mesh position={[0, 0, 0.072]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.06, 0.072, 0.05, 20]} />
          <meshPhysicalMaterial color={STEEL} metalness={0.95} roughness={0.24} clearcoat={0.4} envMapIntensity={1.85} />
        </mesh>
        {/* 超时警示灯 */}
        <group position={[0.26, 0.32, 0.08]}>
          <mesh geometry={CP_BEACON} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <meshPhysicalMaterial color="#1C1422" metalness={0.88} roughness={0.28} envMapIntensity={1.7} />
          </mesh>
          <mesh position={[0, 0, 0.055]}>
            <sphereGeometry args={[0.05, 16, 12]} />
            <meshStandardMaterial color={accent2} emissive={accent2} emissiveIntensity={0.2 + warnBlink * 2.2} metalness={0.4} roughness={0.3} />
          </mesh>
        </group>
        {warnT !== null ? <PulseRing position={[0, 0, 0.1]} rotation={[0, 0, 0]} radius={0.44} t={warnT} color={accent2} /> : null}
      </group>

      {/* 陪伴端设备（右）：胸前心核随依赖加深而变亮 */}
      <group position={[0.62, 1.4, 0.02]} rotation={[0, -0.32, 0]}>
        <mesh position={[0, -0.34, 0]} castShadow>
          <cylinderGeometry args={[0.24, 0.28, 0.14, 32]} />
          <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.3} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.25, 0.25)} clearcoat={0.35} envMapIntensity={1.75} />
        </mesh>
        <mesh geometry={CP_POD_SMALL} castShadow>
          <meshPhysicalMaterial color="#E6D0DE" metalness={0.22} roughness={0.3} normalMap={pbr.plasticN} normalScale={new THREE.Vector2(0.2, 0.2)} clearcoat={0.82} clearcoatRoughness={0.12} envMapIntensity={1.5} emissive={accent} emissiveIntensity={0.05 + pull * 0.12} />
        </mesh>
        <mesh position={[0, 0.02, 0.132]}>
          <boxGeometry args={[0.34, 0.3, 0.02]} />
          <meshStandardMaterial color="#140D1A" metalness={0.55} roughness={0.1} emissive={accent} emissiveIntensity={0.1 + pull * 0.16} />
        </mesh>
        {/* 心形核心 */}
        <group position={[0, 0.04, 0.15]} scale={1 + 0.07 * Math.sin(p * 14)}>
          {[-0.036, 0.036].map((x) => (
            <mesh key={x} position={[x, 0.02, 0]}>
              <sphereGeometry args={[0.042, 16, 12]} />
              <meshStandardMaterial color={accentHot} emissive={accent} emissiveIntensity={0.9 + pull * 1.6} metalness={0.4} roughness={0.28} />
            </mesh>
          ))}
          <mesh position={[0, -0.022, 0]} rotation={[0, 0, Math.PI / 4]}>
            <boxGeometry args={[0.078, 0.078, 0.05]} />
            <meshStandardMaterial color={accentHot} emissive={accent} emissiveIntensity={0.9 + pull * 1.6} metalness={0.4} roughness={0.28} />
          </mesh>
        </group>
        <mesh position={[0, 0.04, 0.145]}>
          <torusGeometry args={[0.14, 0.009, 6, 36]} />
          <meshBasicMaterial color={accent} transparent opacity={0.35 + pull * 0.5} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
        {/* 顶部天线 */}
        <mesh position={[-0.13, 0.33, -0.04]} castShadow>
          <cylinderGeometry args={[0.012, 0.018, 0.2, 8]} />
          <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} envMapIntensity={1.75} />
        </mesh>
        <Led position={[-0.13, 0.44, -0.04]} color={accent2} on={0.3 + pull} r={0.02} />
        <Bolt position={[-0.17, 0.17, 0.135]} r={0.016} h={0.016} />
        <Bolt position={[0.17, -0.17, 0.135]} r={0.016} h={0.016} />
      </group>

      {/* 现实挂坠（左）：被线缆越拉越近，心形吊坠逐渐变暗 */}
      <group position={[pendantX, 1.28, 0.14]} rotation={[0.35, 0.35 + pull * 0.2, 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
          <torusGeometry args={[0.17, 0.042, 12, 36]} />
          <meshPhysicalMaterial color="#33222E" metalness={0.6} roughness={0.42} normalMap={pbr.plasticN} normalScale={new THREE.Vector2(0.3, 0.3)} clearcoat={0.45} envMapIntensity={1.45} />
        </mesh>
        <mesh position={[0, -0.02, 0.17]}>
          <boxGeometry args={[0.09, 0.05, 0.04]} />
          <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} envMapIntensity={1.9} />
        </mesh>
        <group position={[0, -0.14, 0.18]} rotation={[0, 0, Math.PI / 4]}>
          <mesh geometry={CP_CHARM} castShadow>
            <meshPhysicalMaterial color="#F0D2DE" metalness={0.35} roughness={0.24} clearcoat={0.8} envMapIntensity={1.6} emissive={accentHot} emissiveIntensity={0.5 * (1 - pull * 0.72)} />
          </mesh>
        </group>
        <mesh position={[0, -0.02, 0.17]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.035, 0.01, 6, 18]} />
          <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} envMapIntensity={1.9} />
        </mesh>
      </group>

      {/* 束缚线缆：松弛 → 收紧 */}
      <mesh geometry={tetherGeos.outer}>
        <meshPhysicalMaterial color="#1A1220" metalness={0.5} roughness={0.42} clearcoat={0.35} envMapIntensity={1.4} />
      </mesh>
      <mesh geometry={tetherGeos.inner}>
        <meshBasicMaterial color={accent} transparent opacity={0.28 + pull * 0.5} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
    </group>
  );
};

/* v4：高位斜俯隐私保险库 —— 秘密卡收入玻璃罐 → 顶盖落下锁死 → 拉杆删除一条记录 */
const CP_REUSE_BOX = new RoundedBoxGeometry(0.54, 0.58, 0.52, 4, 0.05);
const CP_LEVER_ARM = new RoundedBoxGeometry(0.07, 0.44, 0.07, 2, 0.02);
const CP_CHUTE = new RoundedBoxGeometry(0.38, 0.16, 0.34, 3, 0.035);

const CpPrivacyVault: React.FC<{ p: number; accent: string; accentHot: string; accent2: string }> = ({ p, accent, accentHot, accent2 }) => {
  const pbr = usePbr();
  const lidDrop = seg(p, 0.5, 0.68);
  const lockSpin = seg(p, 0.68, 0.82);
  const lockT = eventT(p, 0.68, 0.18);
  const keyIn = seg(p, 0.24, 0.44);
  const keyOn = seg(p, 0.38, 0.48);
  const lever = seg(p, 0.74, 0.88);
  const del = seg(p, 0.8, 0.96);
  const delT = eventT(p, 0.84, 0.14);
  const reuseOn = seg(p, 0.5, 0.75);
  const lidY = lerp(1.5, 1.24, lidDrop);

  const reuseCable = useMemo(
    () =>
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(0.52, 0.3, -0.04),
          new THREE.Vector3(0.72, 0.2, -0.14),
          new THREE.Vector3(0.9, 0.26, -0.14),
        ]),
        20,
        0.022,
        8,
        false,
      ),
    [],
  );

  return (
    <group>
      {/* 玻璃记忆保险库 */}
      <group position={[0.1, 0.14, 0.02]}>
        <mesh geometry={CP_VAULT_BASE} position={[0, 0.1, 0]} castShadow receiveShadow>
          <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.3} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.28, 0.28)} clearcoat={0.35} envMapIntensity={1.75} />
        </mesh>
        <mesh position={[0, 0.18, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.42, 0.016, 8, 48]} />
          <meshBasicMaterial color={accent} transparent opacity={0.3 + lockSpin * 0.55} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
        <mesh position={[0, 0.58, 0]}>
          <cylinderGeometry args={[0.42, 0.42, 0.86, 44, 1, true]} />
          <meshPhysicalMaterial color="#FFE4F1" transmission={0.84} thickness={0.16} ior={1.45} roughness={0.06} metalness={0} clearcoat={1} clearcoatRoughness={0.05} envMapIntensity={1.5} transparent opacity={0.4} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, 0.19, 0]}>
          <cylinderGeometry args={[0.39, 0.39, 0.06, 40]} />
          <meshPhysicalMaterial color="#1A1222" metalness={0.85} roughness={0.3} clearcoat={0.4} envMapIntensity={1.65} />
        </mesh>
        {/* 立柱刻度 */}
        {[0.34, 0.56, 0.78, 1.0].map((y) => (
          <mesh key={y} position={[0.425, y, 0]} rotation={[0, 0, 0]}>
            <boxGeometry args={[0.014, 0.12, 0.05]} />
            <meshBasicMaterial color={accentHot} transparent opacity={0.35} />
          </mesh>
        ))}
        {/* 顶盖（下落锁闭） + 旋转锁环 */}
        <group position={[0, lidY, 0]}>
          <mesh geometry={CP_VAULT_LID} castShadow>
            <meshPhysicalMaterial color="#2A1E30" metalness={0.9} roughness={0.28} normalMap={pbr.aluN} normalScale={new THREE.Vector2(0.24, 0.24)} clearcoat={0.45} envMapIntensity={1.74} emissive={accent} emissiveIntensity={0.06 + lockSpin * 0.14} />
          </mesh>
          <group rotation={[0, lockSpin * 1.2, 0]}>
            <mesh position={[0, 0.08, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.34, 0.024, 8, 44]} />
              <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} clearcoat={0.4} envMapIntensity={1.92} />
            </mesh>
            {[0, 1, 2].map((i) => {
              const a = (i / 3) * Math.PI * 2;
              return <Bolt key={i} position={[Math.cos(a) * 0.34, 0.085, Math.sin(a) * 0.34]} r={0.028} h={0.05} />;
            })}
          </group>
          <mesh position={[0, 0.11, 0]}>
            <cylinderGeometry args={[0.09, 0.11, 0.07, 20]} />
            <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.26} clearcoat={0.4} envMapIntensity={1.8} />
          </mesh>
          <mesh position={[0, 0.15, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.06, 0.014, 8, 20]} />
            <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} envMapIntensity={1.9} />
          </mesh>
        </group>
        {lockT !== null ? <PulseRing position={[0, 1.26, 0]} radius={0.58} t={lockT} color={accent} /> : null}
      </group>

      {/* 秘密消息卡：依次落入罐中，最后一条被滑出删除 */}
      {[0, 1, 2, 3].map((i) => {
        const stored = seg(p, 0.06 + i * 0.08, 0.2 + i * 0.08);
        if (stored <= 0.001) return null;
        const isDeleted = i === 0;
        const slide = isDeleted ? del : 0;
        const vanish = isDeleted ? 1 - seg(p, 0.9, 0.98) : 1;
        if (vanish <= 0.01) return null;
        const baseX = 0.1 + Math.sin(i * 1.9) * 0.04;
        const baseZ = 0.02 + Math.cos(i * 1.3) * 0.04;
        return (
          <group
            key={i}
            position={[lerp(baseX, -0.52, slide), lerp(0.34 + i * 0.15 + (1 - stored) * 0.45, 0.36, slide), lerp(baseZ, 0.16, slide)]}
            rotation={[0, i * 0.36, 0]}
            scale={(0.35 + 0.65 * stored) * vanish * (1 - slide * 0.35)}
          >
            <mesh geometry={CP_SECRET} castShadow>
              <meshPhysicalMaterial color="#2A1B2E" metalness={0.55} roughness={0.3} clearcoat={0.55} envMapIntensity={1.55} emissive={i === 0 ? accent2 : accent} emissiveIntensity={0.14 + stored * 0.18} />
            </mesh>
            <mesh position={[-0.12, 0.026, 0]}>
              <boxGeometry args={[0.2, 0.008, 0.05]} />
              <meshBasicMaterial color={accentHot} transparent opacity={0.7} />
            </mesh>
            <mesh position={[-0.15, 0.026, -0.08]}>
              <boxGeometry args={[0.14, 0.008, 0.04]} />
              <meshBasicMaterial color="#B9A4C8" transparent opacity={0.5} />
            </mesh>
            <mesh position={[0.16, 0.026, 0.08]}>
              <boxGeometry args={[0.07, 0.01, 0.07]} />
              <meshStandardMaterial color={accentHot} emissive={accent} emissiveIntensity={1.2} metalness={0.5} roughness={0.28} />
            </mesh>
          </group>
        );
      })}

      {/* 删除滑槽 + 拉杆（左前） */}
      <group position={[-0.56, 0.14, 0.14]}>
        <mesh geometry={CP_CHUTE} position={[0, 0.2, 0]} castShadow receiveShadow>
          <meshPhysicalMaterial color={DARK_METAL} metalness={0.9} roughness={0.3} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.25, 0.25)} clearcoat={0.4} envMapIntensity={1.72} />
        </mesh>
        <mesh position={[0, 0.285, 0]}>
          <boxGeometry args={[0.3, 0.014, 0.22]} />
          <meshStandardMaterial color="#07040C" metalness={0.5} roughness={0.4} />
        </mesh>
        <Led position={[0.14, 0.24, 0.176]} color={accent2} on={0.25 + del} r={0.02} />
        {delT !== null ? <PulseRing position={[0, 0.3, 0]} radius={0.3} t={delT} color={accent2} /> : null}
      </group>
      <group position={[-1.04, 0.14, -0.34]} rotation={[0, 0.3, 0]}>
        <mesh position={[0, 0.1, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.34, 0.2, 0.34]} />
          <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.3} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.25, 0.25)} clearcoat={0.35} envMapIntensity={1.75} />
        </mesh>
        <group position={[0, 0.2, 0]} rotation={[0, 0, lever]}>
          <mesh geometry={CP_LEVER_ARM} position={[0, 0.16, 0]} castShadow>
            <meshPhysicalMaterial color="#D6DDE8" metalness={0.96} roughness={0.2} clearcoat={0.35} envMapIntensity={1.95} />
          </mesh>
          <mesh position={[0, 0.38, 0]}>
            <sphereGeometry args={[0.07, 18, 14]} />
            <meshStandardMaterial color="#C4203C" emissive={accent2} emissiveIntensity={0.4 + lever * 0.9} metalness={0.5} roughness={0.26} />
          </mesh>
          <mesh position={[0, 0.02, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.05, 0.05, 0.1, 16]} />
            <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} envMapIntensity={1.9} />
          </mesh>
        </group>
      </group>

      {/* 同意钥匙控制台（左后）：金色钥匙卡插入后亮起 */}
      <group position={[-1.0, 0.14, 0.44]} rotation={[0, 0.42, 0]}>
        <mesh position={[0, 0.16, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.54, 0.32, 0.46]} />
          <meshPhysicalMaterial color="#1B1425" metalness={0.86} roughness={0.3} normalMap={pbr.aluN} normalScale={new THREE.Vector2(0.22, 0.22)} clearcoat={0.45} envMapIntensity={1.7} />
        </mesh>
        <mesh position={[0, 0.33, 0]}>
          <boxGeometry args={[0.24, 0.03, 0.056]} />
          <meshStandardMaterial color="#06040B" metalness={0.5} roughness={0.4} />
        </mesh>
        <Led position={[0.19, 0.33, 0.12]} color={accent} on={keyOn} r={0.022} />
        <Led position={[-0.19, 0.33, 0.12]} color={accent2} on={0.2} r={0.018} />
        <Bolt position={[0.2, 0.2, 0.234]} r={0.018} />
        <group position={[0, lerp(0.72, 0.46, keyIn), 0.02]} rotation={[0.12 * (1 - keyIn), 0, 0]}>
          <mesh geometry={CP_UP_CARD} castShadow>
            <meshPhysicalMaterial color="#3A2A1C" metalness={0.82} roughness={0.24} clearcoat={0.6} envMapIntensity={1.75} emissive={GOLD} emissiveIntensity={0.18 + keyOn * 0.3} />
          </mesh>
          <mesh position={[0, 0.07, 0.024]}>
            <torusGeometry args={[0.045, 0.014, 8, 20]} />
            <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} envMapIntensity={1.92} />
          </mesh>
          <mesh position={[0, -0.04, 0.024]}>
            <boxGeometry args={[0.032, 0.11, 0.014]} />
            <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} envMapIntensity={1.92} />
          </mesh>
          <mesh position={[0, -0.15, 0.024]}>
            <boxGeometry args={[0.18, 0.022, 0.01]} />
            <meshBasicMaterial color={accentHot} transparent opacity={0.6} />
          </mesh>
        </group>
      </group>

      {/* 第三方复用终端（右）：红灯表示被锁止 */}
      <group position={[1.06, 0.14, -0.14]} rotation={[0, -0.36, 0]}>
        <mesh position={[0, 0.06, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.64, 0.12, 0.6]} />
          <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.3} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.25, 0.25)} clearcoat={0.35} envMapIntensity={1.75} />
        </mesh>
        <mesh geometry={CP_REUSE_BOX} position={[0, 0.42, 0]} castShadow>
          <meshPhysicalMaterial color="#16121F" metalness={0.9} roughness={0.28} normalMap={pbr.aluN} normalScale={new THREE.Vector2(0.22, 0.22)} clearcoat={0.45} envMapIntensity={1.72} emissive={accent2} emissiveIntensity={0.05 + reuseOn * 0.1} />
        </mesh>
        {[-0.08, 0.04].map((y) => (
          <mesh key={y} position={[-0.08, 0.5 + y, 0.265]}>
            <boxGeometry args={[0.28, 0.04, 0.02]} />
            <meshStandardMaterial color="#06040C" metalness={0.6} roughness={0.4} />
          </mesh>
        ))}
        <mesh position={[0.16, 0.4, 0.268]}>
          <boxGeometry args={[0.14, 0.18, 0.03]} />
          <meshStandardMaterial color="#260C14" emissive={accent2} emissiveIntensity={0.3 + reuseOn * 0.8} metalness={0.5} roughness={0.3} />
        </mesh>
        <Led position={[0.16, 0.44, 0.288]} color={accent2} on={reuseOn} r={0.022} />
        {[-0.2, 0.2].map((x) => (
          <Bolt key={x} position={[x, 0.63, 0.265]} r={0.018} />
        ))}
      </group>
      <mesh geometry={reuseCable}>
        <meshPhysicalMaterial color="#100C18" metalness={0.5} roughness={0.5} clearcoat={0.3} envMapIntensity={1.3} />
      </mesh>
    </group>
  );
};

/* v5：宽幅英雄收尾 —— 陪伴设备退后暗下，暖灯、两杯热饮与合照亮起 */
const CP_TABLE_TOP = new THREE.CylinderGeometry(0.86, 0.86, 0.08, 56);
const CP_CUP = new THREE.CylinderGeometry(0.075, 0.062, 0.13, 28);
const CP_SAUCER = new THREE.CylinderGeometry(0.14, 0.15, 0.018, 32);
const CP_FRAME = new RoundedBoxGeometry(0.3, 0.36, 0.03, 3, 0.025);
const CP_LAMP_SHADE = new THREE.CylinderGeometry(0.12, 0.19, 0.2, 28, 1, true);

const CpWarmTable: React.FC<{ p: number; accent: string; accentHot: string }> = ({ p, accent, accentHot }) => {
  const pbr = usePbr();
  const retreat = seg(p, 0.22, 0.62);
  const lampOn = seg(p, 0.56, 0.8);
  const photoOn = seg(p, 0.62, 0.82);
  const dim = 1 - retreat * 0.82;
  const lampT = eventT(p, 0.62, 0.22);

  const bridge = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.04, 1.04, 0.14),
      new THREE.Vector3(-0.66, 1.36, 0.24),
      new THREE.Vector3(-0.24, 1.32, 0.26),
      new THREE.Vector3(0.14, 1.06, 0.3),
    ]);
    return {
      tube: new THREE.TubeGeometry(curve, 40, 0.012, 6, false),
      nodes: [0.12, 0.3, 0.48, 0.66, 0.84].map((t) => curve.getPointAt(t)),
    };
  }, []);

  return (
    <group>
      {/* 陪伴设备与边凳（左）：退后、暗下 */}
      <group position={[-1.32, 0, 0.06]}>
        <mesh position={[0, 0.16, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.3, 0.33, 0.08, 32]} />
          <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.3} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.25, 0.25)} clearcoat={0.35} envMapIntensity={1.75} />
        </mesh>
        <mesh position={[0, 0.38, 0]} castShadow>
          <cylinderGeometry args={[0.22, 0.24, 0.44, 32]} />
          <meshPhysicalMaterial color="#3A2B3A" metalness={0.78} roughness={0.32} normalMap={pbr.plasticN} normalScale={new THREE.Vector2(0.25, 0.25)} clearcoat={0.45} envMapIntensity={1.55} />
        </mesh>
        <mesh position={[0, 0.62, 0]} castShadow>
          <cylinderGeometry args={[0.27, 0.27, 0.05, 32]} />
          <meshPhysicalMaterial color="#4A3444" metalness={0.6} roughness={0.34} clearcoat={0.5} envMapIntensity={1.55} />
        </mesh>
        <group position={[0, 0.65, 0]}>
          <mesh position={[0, 0.1, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.2, 0.016, 8, 40]} />
            <meshBasicMaterial color={accent} transparent opacity={0.1 + dim * 0.55} blending={THREE.AdditiveBlending} depthWrite={false} />
          </mesh>
          <group position={[0, 0.42, 0]} rotation={[0, 0.42 + retreat * 0.22, 0]}>
            <mesh geometry={CP_POD_TALL} castShadow>
              <meshPhysicalMaterial
                color="#DCC6D4"
                metalness={0.22}
                roughness={0.31}
                normalMap={pbr.plasticN}
                normalScale={new THREE.Vector2(0.2, 0.2)}
                clearcoat={0.8}
                clearcoatRoughness={0.12}
                envMapIntensity={1.45}
                emissive={accent}
                emissiveIntensity={0.05 + dim * 0.14}
              />
            </mesh>
            <mesh position={[0, 0.06, 0.172]}>
              <boxGeometry args={[0.3, 0.26, 0.03]} />
              <meshStandardMaterial color="#150E1B" metalness={0.5} roughness={0.1} emissive={accent} emissiveIntensity={0.08 + dim * 0.3} />
            </mesh>
            {[-0.06, 0.06].map((x) => (
              <mesh key={x} position={[x, 0.1, 0.19]}>
                <sphereGeometry args={[0.026, 14, 10]} />
                <meshBasicMaterial color={accentHot} transparent opacity={0.35 + dim * 0.65} />
              </mesh>
            ))}
            <mesh position={[0, 0.04, 0.19]} rotation={[0, 0, Math.PI]}>
              <torusGeometry args={[0.04, 0.009, 6, 18, Math.PI]} />
              <meshBasicMaterial color={accentHot} transparent opacity={0.35 + dim * 0.6} />
            </mesh>
            <mesh position={[0, 0.34, 0]}>
              <cylinderGeometry args={[0.03, 0.04, 0.03, 14]} />
              <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} envMapIntensity={1.9} />
            </mesh>
          </group>
        </group>
      </group>

      {/* 真实餐桌（右）：暖灯、两杯热饮、合照 */}
      <group position={[0.62, 0, 0.04]}>
        <mesh position={[0, 0.18, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.36, 0.4, 0.07, 40]} />
          <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.3} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.25, 0.25)} clearcoat={0.35} envMapIntensity={1.75} />
        </mesh>
        <mesh position={[0, 0.54, 0]} castShadow>
          <cylinderGeometry args={[0.1, 0.13, 0.66, 28]} />
          <meshPhysicalMaterial color="#2A1C24" metalness={0.78} roughness={0.32} normalMap={pbr.plasticN} normalScale={new THREE.Vector2(0.28, 0.28)} clearcoat={0.45} envMapIntensity={1.55} />
        </mesh>
        <mesh geometry={CP_TABLE_TOP} position={[0, 0.91, 0]} castShadow receiveShadow>
          <meshPhysicalMaterial color="#38242C" metalness={0.42} roughness={0.34} normalMap={pbr.plasticN} normalScale={new THREE.Vector2(0.35, 0.35)} clearcoat={0.6} envMapIntensity={1.6} emissive={"#FFB27A"} emissiveIntensity={0.04 + lampOn * 0.14} />
        </mesh>
        <mesh position={[0, 0.95, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.86, 0.018, 8, 64]} />
          <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} clearcoat={0.4} envMapIntensity={1.9} />
        </mesh>

        {/* 两杯热饮 */}
        {[
          [-0.32, 0.28, 1],
          [0.34, -0.1, -1],
        ].map(([x, z, side], i) => (
          <group key={i} position={[x, 0.95, z]}>
            <mesh geometry={CP_SAUCER} position={[0, 0.012, 0]} castShadow receiveShadow>
              <meshPhysicalMaterial color="#E8D8DC" metalness={0.15} roughness={0.28} clearcoat={0.8} envMapIntensity={1.45} />
            </mesh>
            <mesh geometry={CP_CUP} position={[0, 0.085, 0]} castShadow>
              <meshPhysicalMaterial color="#EADADF" metalness={0.15} roughness={0.28} normalMap={pbr.plasticN} normalScale={new THREE.Vector2(0.15, 0.15)} clearcoat={0.85} envMapIntensity={1.45} emissive={"#FFB27A"} emissiveIntensity={0.02 + lampOn * 0.1} />
            </mesh>
            <mesh position={[0, 0.152, 0]}>
              <cylinderGeometry args={[0.064, 0.064, 0.01, 24]} />
              <meshStandardMaterial color="#32180E" metalness={0.2} roughness={0.32} />
            </mesh>
            <mesh position={[side * 0.088, 0.09, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.042, 0.012, 8, 20]} />
              <meshPhysicalMaterial color="#EADADF" metalness={0.15} roughness={0.28} clearcoat={0.85} envMapIntensity={1.45} />
            </mesh>
          </group>
        ))}

        {/* 合照相框 */}
        <group position={[0.06, 1.18, 0.2]} rotation={[-0.16, -0.22, 0]}>
          <mesh geometry={CP_FRAME} castShadow>
            <meshPhysicalMaterial color="#2A2028" metalness={0.85} roughness={0.26} clearcoat={0.5} envMapIntensity={1.7} emissive={"#FFB27A"} emissiveIntensity={0.04 + photoOn * 0.14} />
          </mesh>
          <mesh position={[0, 0, 0.018]}>
            <boxGeometry args={[0.23, 0.29, 0.012]} />
            <meshStandardMaterial color="#1A1018" metalness={0.4} roughness={0.3} emissive={"#FFB27A"} emissiveIntensity={0.05 + photoOn * 0.25} />
          </mesh>
          {[-0.055, 0.055].map((x) => (
            <group key={x} position={[x, 0, 0.028]}>
              <mesh position={[0, 0.07, 0]}>
                <circleGeometry args={[0.04, 18]} />
                <meshBasicMaterial color={lampOn > 0.3 ? "#FFE8CF" : "#B9A4B8"} transparent opacity={0.55 + photoOn * 0.4} />
              </mesh>
              <mesh position={[0, -0.045, 0]}>
                <boxGeometry args={[0.085, 0.13, 0.008]} />
                <meshBasicMaterial color={lampOn > 0.3 ? "#FFD2A6" : "#8C7A8C"} transparent opacity={0.4 + photoOn * 0.45} />
              </mesh>
            </group>
          ))}
          <mesh position={[0, -0.19, -0.05]} rotation={[0.45, 0, 0]} castShadow>
            <boxGeometry args={[0.24, 0.02, 0.14]} />
            <meshPhysicalMaterial color="#2A2028" metalness={0.85} roughness={0.28} envMapIntensity={1.7} />
          </mesh>
        </group>

        {/* 台灯：p 驱动点亮，暖光照亮桌面 */}
        <group position={[0.32, 0.95, -0.3]}>
          <mesh position={[0, 0.035, 0]} castShadow>
            <cylinderGeometry args={[0.085, 0.1, 0.07, 24]} />
            <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} clearcoat={0.4} envMapIntensity={1.78} />
          </mesh>
          <mesh position={[0, 0.2, 0]} castShadow>
            <cylinderGeometry args={[0.022, 0.03, 0.28, 14]} />
            <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} clearcoat={0.4} envMapIntensity={1.9} />
          </mesh>
          <mesh geometry={CP_LAMP_SHADE} position={[0, 0.42, 0]}>
            <meshPhysicalMaterial
              color="#FFE2C4"
              metalness={0.1}
              roughness={0.32}
              clearcoat={0.5}
              envMapIntensity={1.3}
              emissive="#FFB878"
              emissiveIntensity={0.12 + lampOn * 1.35}
              side={THREE.DoubleSide}
              transparent
              opacity={0.92}
            />
          </mesh>
          <mesh position={[0, 0.36, 0]}>
            <sphereGeometry args={[0.055, 16, 12]} />
            <meshStandardMaterial color="#FFF2DE" emissive="#FFC27E" emissiveIntensity={0.2 + lampOn * 2.4} metalness={0.1} roughness={0.3} />
          </mesh>
        </group>
      </group>

      {/* 连接彼此的暖光引导线：节点依次亮起 */}
      <mesh geometry={bridge.tube}>
        <meshBasicMaterial color={accentHot} transparent opacity={0.12 + retreat * 0.3} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      {bridge.nodes.map((pt, i) => {
        const lit = seg(p, 0.2 + i * 0.075, 0.32 + i * 0.075);
        return (
          <group key={i} position={[pt.x, pt.y, pt.z]} scale={0.4 + lit * 0.8}>
            <mesh>
              <sphereGeometry args={[0.045, 16, 12]} />
              <meshStandardMaterial color={accentHot} emissive={i >= 3 ? "#FFC58C" : accent} emissiveIntensity={0.2 + lit * 2.0} metalness={0.3} roughness={0.28} />
            </mesh>
            <mesh scale={1.7 + lit * 0.5}>
              <sphereGeometry args={[0.045, 14, 10]} />
              <meshBasicMaterial color={accentHot} transparent opacity={0.08 + lit * 0.16} depthWrite={false} blending={THREE.AdditiveBlending} />
            </mesh>
          </group>
        );
      })}
      {lampT !== null ? <PulseRing position={[0.62, 1.0, 0.04]} radius={0.86} t={lampT} color={accentHot} /> : null}
    </group>
  );
};

/* ---------------------------- EP.19 主场景 ---------------------------- */

export const CompanionScene: React.FC<SceneProps> = ({ frame, dur, v, accent, accentHot, accent2 }) => {
  const p = clamp01(frame / (dur - 1));
  const cam = companionCam(v, p);

  return (
    <ThreeStage {...SIZE} dpr={1.5} bg={BG} fog={[11, 32]} env={0.34} shadows filmic exposure={1.07} cam={cam}>
      <StudioLights keyIntensity={1.85} rimColor={accent} rimIntensity={26} fillColor={accent2} />
      <CinemaEnv intensity={0.52} />
      <StageFloor y={-0.36} size={28} color="#08060C" />

      <CpBench accent={accent} accentHot={accentHot} p={p} />

      {v === 0 ? <CpNightStand p={p} accent={accent} accentHot={accentHot} accent2={accent2} /> : null}
      {v === 1 ? <CpMemorySlot p={p} accent={accent} accentHot={accentHot} accent2={accent2} /> : null}
      {v === 2 ? <CpEmotionMarket p={p} accent={accent} accentHot={accentHot} accent2={accent2} /> : null}
      {v === 3 ? <CpTetherGauge p={p} accent={accent} accentHot={accentHot} accent2={accent2} /> : null}
      {v === 4 ? <CpPrivacyVault p={p} accent={accent} accentHot={accentHot} accent2={accent2} /> : null}
      {v === 5 ? <CpWarmTable p={p} accent={accent} accentHot={accentHot} /> : null}

      <Dust frame={frame} count={48} radius={3.0} yTop={3.2} yBottom={-0.1} color={accentHot} size={0.016} opacity={0.34} />
    </ThreeStage>
  );
};

/* ================================================================== */
/* EP.20 · EVTOL：低空经济与飞行出租车                                  */
/* 六幕：屋顶垂直起飞 → 微距倾转旋翼 → 环绕冗余安全 → 微距电池能量密度 →   */
/* 俯视低空航线红绿灯 → 低空全景收尾                                     */
/* ================================================================== */

const EV_FUSE = new RoundedBoxGeometry(1.85, 0.36, 0.56, 4, 0.17);
const EV_CANOPY = new RoundedBoxGeometry(0.72, 0.14, 0.38, 3, 0.06);
const EV_BOOM = new RoundedBoxGeometry(1.5, 0.09, 0.12, 2, 0.03);
const EV_BLADE = new RoundedBoxGeometry(0.34, 0.018, 0.08, 2, 0.012);
const EV_FIN = new RoundedBoxGeometry(0.34, 0.3, 0.05, 2, 0.02);
const EV_STRUT = new RoundedBoxGeometry(0.26, 0.06, 0.08, 2, 0.02);
const EV_NACELLE = new THREE.CylinderGeometry(0.055, 0.072, 0.15, 18);
const EV_HUB = new THREE.CylinderGeometry(0.04, 0.05, 0.08, 14);
const EV_SKID = new RoundedBoxGeometry(1.3, 0.035, 0.045, 2, 0.015);
const EV_MINI_FUSE = new RoundedBoxGeometry(0.9, 0.2, 0.32, 3, 0.09);
const EV_MINI_WING = new RoundedBoxGeometry(0.5, 0.06, 0.9, 2, 0.025);

/* 六个旋翼位置：左右两条翼梁各三枚 */
const EV_ROTOR_POS: [number, number, number][] = [
  [-0.48, 0.24, -0.72],
  [0, 0.24, -0.72],
  [0.48, 0.24, -0.72],
  [-0.48, 0.24, 0.72],
  [0, 0.24, 0.72],
  [0.48, 0.24, 0.72],
];

const evtolCam = (v: number, p: number): Cam => {
  const k = ease(p);
  switch (v) {
    case 0: {
      // 建立镜头：屋顶起降坪全景，飞行器垂直起飞
      const a = -0.5 + k * 0.3;
      const r = 9.0 - k * 0.9;
      return { pos: [Math.sin(a) * r, 2.88 - k * 0.42, Math.cos(a) * r], look: [0, 0.92, 0], fov: 42 };
    }
    case 1: {
      // 微距：翼尖短舱与倾转旋翼，垂直升力转向平飞推力
      const a = 0.22 + k * 0.2;
      const r = 5.5 - k * 0.35;
      return { pos: [Math.sin(a) * r, 1.74 - k * 0.08, Math.cos(a) * r], look: [0.18, 1.04, 0.04], fov: 36 };
    }
    case 2: {
      // 中景环绕：单旋翼失效后其余旋翼补偿，安静度仪表下降
      const a = 0.42 + k * 0.62;
      const r = 7.1 - k * 0.5;
      return { pos: [Math.sin(a) * r, 2.35 - k * 0.1, Math.cos(a) * r], look: [0, 1.26, 0], fov: 42 };
    }
    case 3: {
      // 微距：电池包电芯充电与续航弧表，固态电芯末尾升起
      const a = -0.5 + k * 0.22;
      const r = 5.35 - k * 0.35;
      return { pos: [Math.sin(a) * r, 1.72 - k * 0.08, Math.cos(a) * r], look: [0, 0.99, 0.06], fov: 35 };
    }
    case 4: {
      // 俯视：城市低空航线网、起降坪、信号灯与三架飞行器
      const a = 0.4 - k * 0.14;
      const rh = 5.0 - k * 0.3;
      return { pos: [Math.sin(a) * rh, 6.4 - k * 0.4, Math.cos(a) * rh], look: [0, 0.16, 0.55], fov: 40 };
    }
    default: {
      // 全域全景：飞行器升空、远景航线与信标塔
      const a = -0.46 + k * 0.28;
      const r = 8.8 - k * 0.7;
      return { pos: [Math.sin(a) * r, 2.62 - k * 0.14, Math.cos(a) * r], look: [0, 1.0, 0], fov: 42 };
    }
  }
};

/* 屋顶起降坪：圆心在原点，顶面位于 y = 0 */
const EvtolPad: React.FC<{ accent: string; accentHot: string; glow: number; top?: number }> = ({ accent, accentHot, glow, top = 0 }) => {
  const pbr = usePbr();
  return (
    <group position={[0, top, 0]}>
      <mesh position={[0, -0.16, 0]} receiveShadow>
        <cylinderGeometry args={[2.05, 2.16, 0.32, 64]} />
        <meshPhysicalMaterial color="#0B121C" metalness={0.86} roughness={0.38} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.4, 0.4)} clearcoat={0.3} envMapIntensity={1.5} />
      </mesh>
      <mesh position={[0, -0.005, 0]} receiveShadow>
        <cylinderGeometry args={[1.94, 1.96, 0.03, 64]} />
        <meshPhysicalMaterial color="#131E2C" metalness={0.88} roughness={0.38} normalMap={pbr.aluN} normalScale={new THREE.Vector2(0.3, 0.3)} clearcoat={0.35} envMapIntensity={1.55} />
      </mesh>
      {/* 停机圈与 H 标记 */}
      <mesh position={[0, 0.018, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.36, 0.022, 8, 64]} />
        <meshBasicMaterial color={accent} transparent opacity={0.22 + glow * 0.6} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      <mesh position={[0, 0.016, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.74, 0.008, 6, 72]} />
        <meshBasicMaterial color="#5C7694" transparent opacity={0.35} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.26, 0.022, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.14, 0.88]} />
          <meshBasicMaterial color={accentHot} transparent opacity={0.35 + glow * 0.5} side={THREE.DoubleSide} />
        </mesh>
      ))}
      <mesh position={[0, 0.023, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.38, 0.14]} />
        <meshBasicMaterial color={accentHot} transparent opacity={0.35 + glow * 0.5} side={THREE.DoubleSide} />
      </mesh>
      {/* 外圈跑道灯 */}
      {Array.from({ length: 16 }, (_, i) => {
        const a = (i / 16) * Math.PI * 2;
        const on = clamp01((glow * 16 - i) / 3);
        return (
          <mesh key={i} position={[Math.sin(a) * 1.86, 0.03, Math.cos(a) * 1.86]} rotation={[0, a, 0]}>
            <boxGeometry args={[0.12, 0.025, 0.06]} />
            <meshStandardMaterial color={accentHot} emissive={accent} emissiveIntensity={0.25 + on * 1.8} metalness={0.4} roughness={0.3} />
          </mesh>
        );
      })}
      {Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * Math.PI * 2 + 0.3;
        return <Bolt key={i} position={[Math.cos(a) * 1.6, 0.03, Math.sin(a) * 1.6]} r={0.03} />;
      })}
    </group>
  );
};

/* 主 eVTOL 飞行器：机身 + 客舱玻璃 + 双翼梁 + 6 个可倾转旋翼 */
const EvtolCraft: React.FC<{
  spin: number;
  spinNorm: number;
  tilt?: number;
  fault?: number;
  faultCut?: number;
  glow?: number;
  accent: string;
  accentHot: string;
  accent2: string;
}> = ({ spin, spinNorm, tilt = 0, fault = -1, faultCut = 0, glow = 0.5, accent, accentHot, accent2 }) => {
  const pbr = usePbr();
  return (
    <group>
      {/* 机身 */}
      <mesh geometry={EV_FUSE} castShadow receiveShadow>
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
      <mesh geometry={EV_CANOPY} position={[0.22, 0.17, 0]} castShadow>
        <meshPhysicalMaterial color="#0A1524" metalness={0.9} roughness={0.08} clearcoat={1} clearcoatRoughness={0.04} envMapIntensity={2.0} emissive={accent} emissiveIntensity={0.06 + glow * 0.14} />
      </mesh>
      {/* 机头灯带、腰线、尾翼 */}
      <mesh position={[0.92, 0.02, 0]}>
        <boxGeometry args={[0.03, 0.06, 0.4]} />
        <meshBasicMaterial color={accentHot} transparent opacity={0.9} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[-0.1, -0.08, s * 0.282]} rotation={[0, 0, 0]}>
          <boxGeometry args={[1.2, 0.022, 0.01]} />
          <meshBasicMaterial color={accent} transparent opacity={0.45 + glow * 0.35} />
        </mesh>
      ))}
      <mesh geometry={EV_FIN} position={[-0.82, 0.26, 0]} rotation={[0, 0, 0.25]} castShadow>
        <meshPhysicalMaterial color="#DDE4EF" metalness={0.4} roughness={0.24} clearcoat={0.8} envMapIntensity={1.5} />
      </mesh>
      <mesh position={[-0.98, 0.3, 0]} rotation={[0, 0, 0.25]}>
        <boxGeometry args={[0.1, 0.05, 0.42]} />
        <meshPhysicalMaterial color="#DDE4EF" metalness={0.4} roughness={0.24} clearcoat={0.8} envMapIntensity={1.5} />
      </mesh>
      <Led position={[-1.0, 0.38, 0]} color={accent2} on={glow} r={0.022} />
      {/* 起落滑橇 */}
      {[-1, 1].map((side) => (
        <group key={side}>
          <mesh geometry={EV_SKID} position={[0, -0.32, side * 0.24]} castShadow>
            <meshPhysicalMaterial color="#1A2434" metalness={0.92} roughness={0.3} envMapIntensity={1.6} />
          </mesh>
          {[-0.4, 0.4].map((x) => (
            <mesh key={x} position={[x, -0.22, side * 0.21]} castShadow>
              <cylinderGeometry args={[0.018, 0.018, 0.2, 8]} />
              <meshStandardMaterial color="#2A3648" metalness={0.92} roughness={0.3} envMapIntensity={1.5} />
            </mesh>
          ))}
        </group>
      ))}
      {/* 双翼梁 + 连接撑杆 */}
      {[-1, 1].map((side) => (
        <group key={side}>
          <mesh geometry={EV_BOOM} position={[0, 0.13, side * 0.72]} castShadow>
            <meshPhysicalMaterial color="#1B2536" metalness={0.94} roughness={0.28} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.25, 0.25)} clearcoat={0.4} envMapIntensity={1.8} />
          </mesh>
          {[-0.42, 0.42].map((x) => (
            <mesh key={x} geometry={EV_STRUT} position={[x, 0.1, side * 0.4]} rotation={[side * 0.42, 0, 0]} castShadow>
              <meshPhysicalMaterial color="#131C2C" metalness={0.94} roughness={0.28} clearcoat={0.4} envMapIntensity={1.78} />
            </mesh>
          ))}
          <mesh position={[0, 0.185, side * 0.72]}>
            <boxGeometry args={[1.34, 0.014, 0.03]} />
            <meshBasicMaterial color={accent} transparent opacity={0.35 + glow * 0.45} />
          </mesh>
        </group>
      ))}
      {/* 六个可倾转旋翼短舱 */}
      {EV_ROTOR_POS.map((pos, i) => {
        const isFault = i === fault;
        const rs = isFault ? spin * (1 - faultCut) : spin;
        const rNorm = isFault ? spinNorm * (1 - faultCut) : spinNorm;
        const col = isFault ? accent2 : i % 2 === 0 ? accentHot : accent;
        return (
          <group key={i} position={pos} rotation={[0, 0, -tilt]}>
            {/* 短舱壳体与散热环 */}
            <mesh geometry={EV_NACELLE} position={[0, 0.0, 0]} castShadow>
              <meshPhysicalMaterial color="#131C2C" metalness={0.95} roughness={0.25} clearcoat={0.5} envMapIntensity={1.8} emissive={isFault ? accent2 : accent} emissiveIntensity={0.18 + glow * 0.16} />
            </mesh>
            <mesh position={[0, -0.03, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.075, 0.012, 6, 22]} />
              <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} envMapIntensity={1.9} />
            </mesh>
            {/* 旋翼：三片桨叶绕短舱轴旋转 */}
            <group position={[0, 0.1, 0]} rotation={[0, rs + i * 0.8, 0]}>
              <mesh geometry={EV_HUB} castShadow>
                <meshPhysicalMaterial color="#2A3648" metalness={0.94} roughness={0.24} clearcoat={0.4} envMapIntensity={1.8} />
              </mesh>
              {[0, 1, 2].map((b) => (
                <group key={b} rotation={[0, (b * Math.PI * 2) / 3, 0]}>
                  <mesh geometry={EV_BLADE} position={[0.18, 0.01, 0]} rotation={[0, 0, 0.12]} castShadow>
                    <meshPhysicalMaterial color="#9FB0C8" metalness={0.8} roughness={0.24} clearcoat={0.7} envMapIntensity={1.6} />
                  </mesh>
                </group>
              ))}
            </group>
            {/* 高速旋转时的模糊盘与光环 */}
            <mesh position={[0, 0.1, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <circleGeometry args={[0.35, 28]} />
              <meshBasicMaterial color={col} transparent opacity={0.07 * rNorm} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
            <mesh position={[0, 0.1, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.37, 0.014, 8, 36]} />
              <meshBasicMaterial color={col} transparent opacity={0.15 + rNorm * 0.55} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
            {isFault ? (
              <mesh position={[0, 0.1, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.43, 0.022, 8, 36]} />
                <meshStandardMaterial color={accent2} emissive={accent2} emissiveIntensity={0.6 + faultCut * 1.8} metalness={0.4} roughness={0.3} />
              </mesh>
            ) : null}
          </group>
        );
      })}
    </group>
  );
};

/* 航图 / 远景用简化小飞行器 */
const EvtolMini: React.FC<{ accent: string; accentHot: string; glow: number }> = ({ accent, accentHot, glow }) => (
  <group>
    <mesh geometry={EV_MINI_FUSE} castShadow>
      <meshPhysicalMaterial color="#E4EBF4" metalness={0.4} roughness={0.24} clearcoat={0.85} envMapIntensity={1.55} />
    </mesh>
    <mesh geometry={EV_MINI_WING} position={[0, 0.06, 0]} castShadow>
      <meshPhysicalMaterial color="#1B2536" metalness={0.9} roughness={0.28} clearcoat={0.4} envMapIntensity={1.75} />
    </mesh>
    {[
      [-0.22, 0.14, -0.42],
      [0.22, 0.14, -0.42],
      [-0.22, 0.14, 0.42],
      [0.22, 0.14, 0.42],
    ].map(([x, y, z], i) => (
      <group key={i} position={[x, y, z]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.16, 0.015, 6, 24]} />
          <meshBasicMaterial color={i % 2 === 0 ? accentHot : accent} transparent opacity={0.3 + glow * 0.6} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.15, 20]} />
          <meshBasicMaterial color={accent} transparent opacity={0.12 + glow * 0.16} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
      </group>
    ))}
    <mesh position={[0.45, 0.01, 0]}>
      <boxGeometry args={[0.02, 0.04, 0.22]} />
      <meshBasicMaterial color={accentHot} />
    </mesh>
  </group>
);

/* 远景城市天际线（模块级静态布局） */
const EV_SKYLINE = [
  [-3.1, -2.6, 1.4],
  [-2.5, -3.4, 2.0],
  [-1.9, -2.2, 1.0],
  [-1.35, -3.9, 2.5],
  [-0.8, -2.9, 1.5],
  [-0.25, -4.2, 2.1],
  [0.35, -3.0, 1.2],
  [0.85, -4.0, 2.4],
  [1.4, -2.5, 1.6],
  [1.95, -3.3, 2.0],
  [2.55, -2.4, 1.2],
  [3.1, -3.4, 1.7],
] as [number, number, number][];

const EvtolSkyline: React.FC<{ accent: string; accentHot: string; on: number }> = ({ accent, accentHot, on }) => {
  const pbr = usePbr();
  return (
    <group>
      {EV_SKYLINE.map(([x, z, h], i) => {
        const lit = clamp01(on * 1.4 - i * 0.03);
        return (
          <group key={i} position={[x, 0, z]}>
            <mesh position={[0, h / 2, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.5, h, 0.5]} />
              <meshPhysicalMaterial color="#0A1220" metalness={0.86} roughness={0.36} normalMap={pbr.brushedR} normalScale={new THREE.Vector2(0.3, 0.3)} clearcoat={0.3} envMapIntensity={1.3} emissive={i % 3 === 0 ? accent : accentHot} emissiveIntensity={0.02 + lit * 0.06} />
            </mesh>
            <mesh position={[0, h * 0.72, 0.253]}>
              <boxGeometry args={[0.3, 0.03, 0.012]} />
              <meshBasicMaterial color={i % 2 === 0 ? accent : accentHot} transparent opacity={0.14 + lit * 0.5} />
            </mesh>
            <mesh position={[0, h + 0.02, 0]}>
              <boxGeometry args={[0.38, 0.025, 0.38]} />
              <meshBasicMaterial color={accent} transparent opacity={0.25 + lit * 0.5} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
};

/* v0：屋顶起降坪 —— 旋翼起转、灯光依次点亮、飞行器离地升空 */
const EvtolRooftop: React.FC<{ p: number; accent: string; accentHot: string; accent2: string }> = ({ p, accent, accentHot, accent2 }) => {
  const spinUp = seg(p, 0.04, 0.34);
  const lift = seg(p, 0.42, 0.86);
  const padGlow = seg(p, 0.02, 0.3);
  const takeoffT = eventT(p, 0.42, 0.3);
  const y = 1.06 + lift * 0.72 + Math.sin(p * 36) * 0.02 * lift;
  return (
    <group>
      <EvtolPad accent={accent} accentHot={accentHot} glow={padGlow} top={0.55} />
      <group position={[0, -0.86, 0]}>
        <EvtolSkyline accent={accent} accentHot={accentHot} on={seg(p, 0.08, 0.5)} />
      </group>
      <group position={[lerp(0, 0.12, lift), y, 0.04]} rotation={[-0.03 * lift, 0.24 - lift * 0.1, 0]}>
        <EvtolCraft spin={spinUp * 17} spinNorm={spinUp} tilt={seg(p, 0.64, 0.92) * 0.32} glow={0.35 + lift * 0.45} accent={accent} accentHot={accentHot} accent2={accent2} />
      </group>
      {takeoffT !== null ? <PulseRing position={[0, 0.6, 0.04]} radius={1.6} t={takeoffT} color={accentHot} tube={0.02} /> : null}
      {lift > 0.02 && lift < 0.92 ? <PulseRing position={[0, 0.6, 0.04]} radius={0.95} t={lift} color={accent} tube={0.014} /> : null}
      {/* 起降坪边缘风向标灯 */}
      <group position={[-1.72, 0.55, -0.5]}>
        <mesh position={[0, 0.22, 0]} castShadow>
          <cylinderGeometry args={[0.03, 0.045, 0.44, 10]} />
          <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} envMapIntensity={1.75} />
        </mesh>
        <Led position={[0, 0.46, 0]} color={accent2} on={seg(p, 0.2, 0.5)} r={0.036} />
      </group>
    </group>
  );
};

/* v1：微距倾转旋翼 —— 电机起转，短舱从垂直升力倾转 83° 进入平飞 */
const EV_MACRO_WING = new RoundedBoxGeometry(1.16, 0.14, 0.34, 4, 0.06);
const EV_MACRO_BLADE = new RoundedBoxGeometry(0.44, 0.022, 0.1, 2, 0.016);
const EV_MACRO_POINTER = new RoundedBoxGeometry(0.03, 0.38, 0.024, 2, 0.01);
const EV_MACRO_BODY = new THREE.CylinderGeometry(0.115, 0.14, 0.34, 28);
const EV_TILT_MAX = 1.445;

const EvtolTiltRig: React.FC<{ p: number; accent: string; accentHot: string; accent2: string }> = ({ p, accent, accentHot, accent2 }) => {
  const pbr = usePbr();
  const spinUp = seg(p, 0.04, 0.34);
  const spin = spinUp * 20;
  const tilt = seg(p, 0.38, 0.78) * EV_TILT_MAX;
  const tiltProg = tilt / EV_TILT_MAX;
  const completeT = eventT(p, 0.76, 0.18);
  const hubX = 0.52;
  const hubY = 1.44;
  const hx = hubX + Math.sin(tilt) * 0.32;
  const hy = hubY + Math.cos(tilt) * 0.32;
  const ex: [number, number, number] = [hx - Math.sin(tilt) * 0.62, hy - Math.cos(tilt) * 0.62, 0.02];

  const wingCable = useMemo(
    () =>
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(-0.68, 1.38, 0.06),
          new THREE.Vector3(-0.34, 1.35, 0.16),
          new THREE.Vector3(0.06, 1.36, 0.14),
          new THREE.Vector3(0.36, 1.38, 0.08),
        ]),
        22,
        0.018,
        8,
        false,
      ),
    [],
  );

  return (
    <group>
      {/* 机翼段 */}
      <mesh geometry={EV_MACRO_WING} position={[-0.14, 1.46, -0.04]} castShadow receiveShadow>
        <meshPhysicalMaterial color="#E2E8F0" metalness={0.42} roughness={0.24} normalMap={pbr.aluN} normalScale={new THREE.Vector2(0.08, 0.08)} clearcoat={0.85} clearcoatRoughness={0.1} envMapIntensity={1.6} />
      </mesh>
      <mesh position={[-0.14, 1.46, 0.132]}>
        <boxGeometry args={[1.0, 0.024, 0.016]} />
        <meshBasicMaterial color={accent} transparent opacity={0.5 + spinUp * 0.4} />
      </mesh>
      {[-0.46, -0.14, 0.18].map((x) => (
        <mesh key={x} position={[x, 1.46, 0.135]}>
          <boxGeometry args={[0.012, 0.11, 0.012]} />
          <meshStandardMaterial color="#6B7C93" metalness={0.8} roughness={0.35} />
        </mesh>
      ))}
      <Bolt position={[-0.58, 1.49, 0.13]} r={0.022} />
      <Bolt position={[-0.58, 1.42, 0.13]} r={0.022} />
      {/* 翼根接头 + 航电总线 */}
      <mesh position={[-0.74, 1.46, -0.04]} castShadow>
        <boxGeometry args={[0.16, 0.22, 0.38]} />
        <meshPhysicalMaterial color={DARK_METAL} metalness={0.92} roughness={0.28} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.25, 0.25)} clearcoat={0.4} envMapIntensity={1.74} />
      </mesh>
      {[0, 1, 2].map((i) => (
        <Led key={i} position={[-0.74, 1.53 - i * 0.06, 0.156]} color={i === 2 ? accent2 : accent} on={seg(p, 0.1 + i * 0.14, 0.28 + i * 0.14)} r={0.018} />
      ))}
      <mesh geometry={wingCable}>
        <meshPhysicalMaterial color="#8A4A2A" metalness={0.9} roughness={0.3} clearcoat={0.3} envMapIntensity={1.7} />
      </mesh>

      {/* 倾转角弧表（后方）：刻度随倾转依次点亮 */}
      <group position={[hubX, hubY, -0.3]}>
        <mesh position={[0, 0, 0]} rotation={[0, 0, 0.126]}>
          <torusGeometry args={[0.5, 0.01, 6, 44, EV_TILT_MAX]} />
          <meshBasicMaterial color={accent} transparent opacity={0.32} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
        {Array.from({ length: 7 }, (_, i) => {
          const a = Math.PI / 2 - (i / 6) * EV_TILT_MAX;
          const lit = clamp01((tiltProg - i / 6) * 7 + 0.25);
          return (
            <mesh key={i} position={[Math.cos(a) * 0.5, Math.sin(a) * 0.5, 0]} rotation={[0, 0, a - Math.PI / 2]}>
              <boxGeometry args={[0.022, 0.075, 0.012]} />
              <meshBasicMaterial color={i >= 4 ? accentHot : accent} transparent opacity={0.2 + lit * 0.8} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
          );
        })}
        <group position={[0, 0, 0.035]} rotation={[0, 0, -tilt]}>
          <mesh geometry={EV_MACRO_POINTER} position={[0, 0.25, 0]}>
            <meshPhysicalMaterial color={accentHot} metalness={0.7} roughness={0.24} clearcoat={0.5} envMapIntensity={1.7} emissive={accent} emissiveIntensity={0.35 + tiltProg * 0.7} />
          </mesh>
        </group>
        <mesh position={[0, 0, 0.02]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.06, 0.07, 0.06, 20]} />
          <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.26} clearcoat={0.4} envMapIntensity={1.8} />
        </mesh>
        <mesh position={[0, 0, 0.02]}>
          <circleGeometry args={[0.03, 16]} />
          <meshBasicMaterial color={accentHot} />
        </mesh>
      </group>

      {/* 短舱固定座 */}
      <mesh position={[hubX, hubY, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.17, 0.19, 0.16, 28]} />
        <meshPhysicalMaterial color={DARK_METAL} metalness={0.92} roughness={0.28} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.25, 0.25)} clearcoat={0.4} envMapIntensity={1.75} />
      </mesh>
      <mesh position={[hubX, hubY, 0.085]} rotation={[0, 0, 0]}>
        <torusGeometry args={[0.15, 0.02, 8, 32]} />
        <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} clearcoat={0.4} envMapIntensity={1.92} />
      </mesh>
      {[0, 1, 2, 3].map((i) => {
        const a = (i / 4) * Math.PI * 2 + 0.5;
        return <Bolt key={i} position={[hubX + Math.cos(a) * 0.155, hubY + Math.sin(a) * 0.155, 0.095]} r={0.02} />;
      })}

      {/* 可倾转短舱总成 */}
      <group position={[hubX, hubY, 0]} rotation={[0, 0, -tilt]}>
        <mesh geometry={EV_MACRO_BODY} position={[0, 0.14, 0]} castShadow>
          <meshPhysicalMaterial color="#131C2C" metalness={0.94} roughness={0.26} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.25, 0.25)} clearcoat={0.5} envMapIntensity={1.8} emissive={accent} emissiveIntensity={0.14 + spinUp * 0.16} />
        </mesh>
        {/* 散热鳍片 + 铜线圈 */}
        {[0.05, 0.1, 0.15].map((y) => (
          <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.142, 0.012, 6, 28]} />
            <meshPhysicalMaterial color={GOLD} metalness={0.95} roughness={0.24} clearcoat={0.4} envMapIntensity={1.9} />
          </mesh>
        ))}
        {[0.02, 0.3].map((y) => (
          <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.132, 0.016, 8, 28]} />
            <meshPhysicalMaterial color="#C0743A" metalness={0.92} roughness={0.28} clearcoat={0.35} envMapIntensity={1.78} emissive={accent} emissiveIntensity={0.08 + spinUp * 0.22} />
          </mesh>
        ))}
        {[-0.05, 0, 0.05].map((x) => (
          <mesh key={x} position={[x, 0.12, 0.136]}>
            <boxGeometry args={[0.022, 0.12, 0.016]} />
            <meshStandardMaterial color="#050A12" metalness={0.6} roughness={0.4} />
          </mesh>
        ))}
        {/* 旋翼：三片大桨叶 + 模糊盘 */}
        <group position={[0, 0.34, 0]} rotation={[0, spin, 0]}>
          <mesh geometry={EV_HUB} scale={1.25} castShadow>
            <meshPhysicalMaterial color="#2A3648" metalness={0.94} roughness={0.24} clearcoat={0.4} envMapIntensity={1.8} />
          </mesh>
          {[0, 1, 2].map((b) => (
            <group key={b} rotation={[0, (b * Math.PI * 2) / 3, 0]}>
              <mesh geometry={EV_MACRO_BLADE} position={[0.24, 0.01, 0]} rotation={[0, 0, 0.11]} castShadow>
                <meshPhysicalMaterial color="#A9B8CC" metalness={0.82} roughness={0.24} clearcoat={0.7} envMapIntensity={1.64} />
              </mesh>
              <mesh position={[0.44, 0.01, 0]}>
                <boxGeometry args={[0.04, 0.02, 0.082]} />
                <meshBasicMaterial color={accentHot} transparent opacity={0.5 + spinUp * 0.5} />
              </mesh>
            </group>
          ))}
        </group>
        <mesh position={[0, 0.34, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.44, 30]} />
          <meshBasicMaterial color={accent} transparent opacity={0.06 + spinUp * 0.1} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
        <mesh position={[0, 0.34, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.455, 0.016, 8, 40]} />
          <meshBasicMaterial color={accentHot} transparent opacity={0.14 + spinUp * 0.55} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
      </group>

      {/* 尾流 / 推力锥：随倾转从向下转为向后 */}
      {spinUp > 0.05 ? (
        <Beam from={[hx, hy, 0.02]} to={ex} rTop={0.26} rBottom={0.05} color={accent} opacity={0.12 + spinUp * 0.12} segments={18} />
      ) : null}
      {completeT !== null ? <PulseRing position={[hubX, hubY, 0.22]} rotation={[0, 0, 0]} radius={0.44} t={completeT} color={accentHot} /> : null}
      <mesh position={[-0.66, 1.55, 0.12]}>
        <boxGeometry args={[0.14, 0.04, 0.06]} />
        <meshPhysicalMaterial color={accent2} metalness={0.5} roughness={0.3} emissive={accent2} emissiveIntensity={0.3 + spinUp * 0.5} />
      </mesh>
    </group>
  );
};

/* v2：中景环绕 —— 4 号旋翼失效，其余五桨补偿，安静度仪表逐格回落 */
const EV_QUIET_BARS = [0.44, 0.37, 0.3, 0.22, 0.15];
const EV_QUIET_STAND = new RoundedBoxGeometry(0.42, 0.1, 0.3, 3, 0.03);
const EV_AVIONICS = new RoundedBoxGeometry(0.46, 0.34, 0.38, 4, 0.05);

const EvtolRedundancy: React.FC<{ p: number; accent: string; accentHot: string; accent2: string }> = ({ p, accent, accentHot, accent2 }) => {
  const pbr = usePbr();
  const spinUp = seg(p, 0.04, 0.3);
  const faultCut = seg(p, 0.24, 0.44);
  const faultT = eventT(p, 0.24, 0.26);
  const quiet = seg(p, 0.46, 0.84);
  const level = 5 - quiet * 4.3;
  const bob = Math.sin(p * 14) * 0.03;
  const padGlow = 0.55 + seg(p, 0.3, 0.6) * 0.3;

  const cable = useMemo(
    () =>
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(1.05, 0.5, 0.26),
          new THREE.Vector3(0.8, 0.46, 0.5),
          new THREE.Vector3(0.4, 0.48, 0.56),
          new THREE.Vector3(0.1, 0.46, 0.44),
        ]),
        22,
        0.024,
        8,
        false,
      ),
    [],
  );

  return (
    <group>
      <EvtolPad accent={accent} accentHot={accentHot} glow={padGlow} top={0.4} />

      <group position={[0, 1.96 + bob, 0]} rotation={[0.04, 0.34, 0.03]}>
        <EvtolCraft
          spin={spinUp * 16 + seg(p, 0.28, 0.6) * 2}
          spinNorm={spinUp}
          tilt={0.42}
          fault={1}
          faultCut={faultCut}
          glow={0.45 + seg(p, 0.3, 0.6) * 0.35}
          accent={accent}
          accentHot={accentHot}
          accent2={accent2}
        />
        {/* 机身故障警示灯 */}
        <Led position={[0.3, 0.24, 0]} color={accent2} on={seg(p, 0.24, 0.32)} r={0.035} />
      </group>
      {faultT !== null ? <PulseRing position={[-0.24, 2.08, -0.68]} radius={0.62} t={faultT} color={accent2} tube={0.02} /> : null}

      {/* 安静度仪表立杆（左侧抬高，避免落入数据卡区） */}
      <group position={[-1.15, 0.4, 0.35]} rotation={[0, 0.58, 0]}>
        <mesh position={[0, 0.05, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.36, 0.1, 0.3]} />
          <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.3} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.25, 0.25)} clearcoat={0.35} envMapIntensity={1.75} />
        </mesh>
        <mesh position={[0, 0.36, 0]} castShadow>
          <cylinderGeometry args={[0.04, 0.055, 0.62, 14]} />
          <meshPhysicalMaterial color={DARK_METAL} metalness={0.92} roughness={0.28} normalMap={pbr.aluN} normalScale={new THREE.Vector2(0.22, 0.22)} clearcoat={0.4} envMapIntensity={1.74} />
        </mesh>
        <group position={[0, 0.62, 0]}>
          <mesh geometry={EV_QUIET_STAND} position={[0, 0.05, 0]} castShadow>
            <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.3} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.25, 0.25)} clearcoat={0.35} envMapIntensity={1.75} />
          </mesh>
          <mesh position={[-0.16, 0.42, -0.09]} castShadow>
            <boxGeometry args={[0.06, 0.7, 0.1]} />
            <meshPhysicalMaterial color={DARK_METAL} metalness={0.92} roughness={0.28} normalMap={pbr.aluN} normalScale={new THREE.Vector2(0.22, 0.22)} clearcoat={0.4} envMapIntensity={1.74} />
          </mesh>
          <mesh position={[0, 0.79, -0.09]} castShadow>
            <boxGeometry args={[0.46, 0.07, 0.14]} />
            <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} clearcoat={0.4} envMapIntensity={1.78} />
          </mesh>
          {EV_QUIET_BARS.map((h, i) => {
            const lit = clamp01(level - i);
            return (
              <group key={i} position={[-0.16 + i * 0.08, 0.1, 0]}>
                <mesh position={[0, h / 2, 0]} castShadow>
                  <boxGeometry args={[0.05, h, 0.07]} />
                  <meshPhysicalMaterial color={lit > 0.4 ? accentHot : "#243448"} metalness={0.6} roughness={0.28} clearcoat={0.4} envMapIntensity={1.6} emissive={lit > 0.4 ? accent : accentHot} emissiveIntensity={0.1 + lit * 0.9} transparent opacity={0.95} />
                </mesh>
                <mesh position={[0, h + 0.025, 0]}>
                  <boxGeometry args={[0.06, 0.015, 0.08]} />
                  <meshBasicMaterial color={accent} transparent opacity={0.25 + lit * 0.6} />
                </mesh>
              </group>
            );
          })}
          <Led position={[0.14, 0.14, 0.145]} color={accent} on={1 - quiet * 0.6} r={0.018} />
          <Led position={[0.14, 0.08, 0.145]} color={accent2} on={seg(p, 0.24, 0.32) * (1 - seg(p, 0.5, 0.7))} r={0.018} />
        </group>
      </group>

      {/* 飞控 / 配电盒（右前）：故障后重新分配功率 */}
      <group position={[1.22, 0.4, 0.38]} rotation={[0, -0.5, 0]}>
        <mesh position={[0, 0.06, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.56, 0.12, 0.46]} />
          <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.3} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.25, 0.25)} clearcoat={0.35} envMapIntensity={1.75} />
        </mesh>
        <mesh geometry={EV_AVIONICS} position={[0, 0.26, 0]} castShadow>
          <meshPhysicalMaterial color="#111C2D" metalness={0.9} roughness={0.28} normalMap={pbr.aluN} normalScale={new THREE.Vector2(0.22, 0.22)} clearcoat={0.45} envMapIntensity={1.74} emissive={accent} emissiveIntensity={0.08 + seg(p, 0.3, 0.6) * 0.12} />
        </mesh>
        {[-0.1, 0, 0.1].map((x) => (
          <mesh key={x} position={[x, 0.445, -0.02]}>
            <boxGeometry args={[0.03, 0.03, 0.3]} />
            <meshStandardMaterial color="#070D16" metalness={0.8} roughness={0.36} />
          </mesh>
        ))}
        {[0, 1, 2].map((i) => (
          <Led key={i} position={[-0.12 + i * 0.12, 0.28, 0.195]} color={i === 1 ? accent2 : accent} on={seg(p, 0.3 + i * 0.08, 0.44 + i * 0.08)} r={0.02} />
        ))}
        <Bolt position={[-0.18, 0.4, 0.195]} r={0.018} />
        <Bolt position={[0.18, 0.4, 0.195]} r={0.018} />
        {/* “5/6 旋翼在线” 指示块：五枚亮一灭 */}
        {Array.from({ length: 6 }, (_, i) => {
          const dead = i === 1;
          return (
            <mesh key={i} position={[-0.15 + i * 0.06, 0.16, 0.196]}>
              <boxGeometry args={[0.04, 0.05, 0.014]} />
              <meshStandardMaterial color={dead ? "#3A1420" : accent} emissive={dead ? accent2 : accent} emissiveIntensity={dead ? 0.4 + faultCut * 1.5 : 0.5 + seg(p, 0.26, 0.4) * 1.2} metalness={0.5} roughness={0.28} />
            </mesh>
          );
        })}
      </group>
      <mesh geometry={cable}>
        <meshPhysicalMaterial color="#0B1019" metalness={0.4} roughness={0.5} clearcoat={0.25} envMapIntensity={1.25} />
      </mesh>
    </group>
  );
};

/* v3：微距电池包 —— 四枚电芯依次充能、续航弧表爬升、固态电芯末尾升起 */
const EV_CELL = new RoundedBoxGeometry(0.22, 0.62, 0.42, 3, 0.04);
const EV_TRAY = new RoundedBoxGeometry(1.52, 0.16, 0.66, 4, 0.05);
const EV_CRYSTAL = new RoundedBoxGeometry(0.16, 0.56, 0.3, 3, 0.035);
const EV_BUSBAR = new RoundedBoxGeometry(1.1, 0.036, 0.07, 2, 0.015);
const EV_COOL_TUBE = new THREE.TubeGeometry(
  new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.72, 0.91, 0.34),
    new THREE.Vector3(-0.34, 0.94, 0.42),
    new THREE.Vector3(0.34, 0.94, 0.42),
    new THREE.Vector3(0.72, 0.91, 0.34),
  ]),
  28,
  0.02,
  8,
  false,
);

const EvtolBattery: React.FC<{ p: number; accent: string; accentHot: string; accent2: string }> = ({ p, accent, accentHot, accent2 }) => {
  const pbr = usePbr();
  const range = seg(p, 0.08, 0.8);
  const crystal = seg(p, 0.76, 0.94);
  const crystalT = eventT(p, 0.9, 0.1);
  const cellXs = [-0.5, -0.2, 0.1, 0.4];
  const charges = cellXs.map((_, i) => seg(p, 0.06 + i * 0.12, 0.28 + i * 0.12));

  return (
    <group>
      {/* 电池托盘与冷却管 */}
      <mesh geometry={EV_TRAY} position={[0, 0.95, 0]} castShadow receiveShadow>
        <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.3} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.3, 0.3)} clearcoat={0.35} envMapIntensity={1.75} />
      </mesh>
      <mesh position={[0, 1.04, 0]}>
        <boxGeometry args={[1.44, 0.02, 0.58]} />
        <meshPhysicalMaterial color="#0F1929" metalness={0.9} roughness={0.34} normalMap={pbr.aluN} normalScale={new THREE.Vector2(0.24, 0.24)} clearcoat={0.4} envMapIntensity={1.72} />
      </mesh>
      {[-0.68, 0.68].map((x) =>
        [-0.27, 0.27].map((z) => <Bolt key={`${x}-${z}`} position={[x, 0.97, z]} r={0.026} />),
      )}
      <mesh geometry={EV_COOL_TUBE}>
        <meshPhysicalMaterial color="#B8703A" metalness={0.92} roughness={0.28} clearcoat={0.35} envMapIntensity={1.78} emissive={accent} emissiveIntensity={0.05 + range * 0.12} />
      </mesh>
      <mesh position={[-0.76, 0.94, 0.3]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.06, 0.06, 0.14, 18]} />
        <meshPhysicalMaterial color={DARK_METAL} metalness={0.92} roughness={0.28} clearcoat={0.4} envMapIntensity={1.75} />
      </mesh>
      {[-0.36, 0, 0.36].map((x) => (
        <mesh key={x} position={[x, 0.94, 0.425]}>
          <boxGeometry args={[0.05, 0.07, 0.035]} />
          <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} envMapIntensity={1.78} />
        </mesh>
      ))}

      {/* 四枚方形电芯 */}
      {cellXs.map((x, i) => {
        const ch = charges[i];
        const fh = 0.04 + 0.44 * ch;
        return (
          <group key={i} position={[x, 1.36, 0]}>
            <mesh geometry={EV_CELL} castShadow receiveShadow>
              <meshPhysicalMaterial
                color="#142235"
                metalness={0.88}
                roughness={0.27}
                normalMap={pbr.aluN}
                normalScale={new THREE.Vector2(0.22, 0.22)}
                clearcoat={0.5}
                envMapIntensity={1.74}
                emissive={accent}
                emissiveIntensity={0.06 + ch * 0.26}
              />
            </mesh>
            {[-0.055, 0.055].map((tx) => (
              <mesh key={tx} position={[tx, 0.335, 0.1]} castShadow>
                <boxGeometry args={[0.06, 0.05, 0.11]} />
                <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} clearcoat={0.4} envMapIntensity={1.9} emissive={GOLD} emissiveIntensity={0.08 + ch * 0.2} />
              </mesh>
            ))}
            <mesh position={[0, 0.265, 0.213]}>
              <boxGeometry args={[0.14, 0.022, 0.012]} />
              <meshStandardMaterial color="#050B14" metalness={0.6} roughness={0.4} />
            </mesh>
            {/* 正面电量填充条 */}
            <mesh position={[0, -0.24 + fh / 2, 0.213]}>
              <boxGeometry args={[0.1, fh, 0.014]} />
              <meshBasicMaterial color={accentHot} transparent opacity={0.25 + ch * 0.7} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
            <mesh position={[0, -0.24, 0.215]}>
              <boxGeometry args={[0.13, 0.014, 0.016]} />
              <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.26} envMapIntensity={1.78} />
            </mesh>
          </group>
        );
      })}
      {/* 汇流排 */}
      <mesh geometry={EV_BUSBAR} position={[0, 1.72, 0.06]} castShadow>
        <meshPhysicalMaterial color="#C0743A" metalness={0.93} roughness={0.26} clearcoat={0.35} envMapIntensity={1.8} emissive={accent} emissiveIntensity={0.08 + range * 0.22} />
      </mesh>
      {[-0.5, -0.2, 0.1, 0.4].map((x) => (
        <mesh key={x} position={[x, 1.68, 0.06]}>
          <boxGeometry args={[0.05, 0.07, 0.09]} />
          <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} envMapIntensity={1.9} />
        </mesh>
      ))}

      {/* 续航弧表（后景） */}
      <group position={[0, 1.42, -0.38]}>
        <mesh rotation={[0, 0, 0.44]}>
          <torusGeometry args={[0.4, 0.008, 6, 40, 2.26]} />
          <meshBasicMaterial color={accent} transparent opacity={0.32} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
        {Array.from({ length: 8 }, (_, i) => {
          const a = 2.7 - (i / 7) * 2.26;
          const lit = clamp01((range - i / 7) * 8);
          return (
            <mesh key={i} position={[Math.cos(a) * 0.4, Math.sin(a) * 0.4, 0]} rotation={[0, 0, a - Math.PI / 2]}>
              <boxGeometry args={[0.02, 0.07, 0.01]} />
              <meshBasicMaterial color={i >= 5 ? accentHot : accent} transparent opacity={0.18 + lit * 0.82} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
          );
        })}
        <mesh position={[0, 0, 0.01]}>
          <circleGeometry args={[0.028, 14]} />
          <meshBasicMaterial color={accentHot} />
        </mesh>
      </group>

      {/* 固态电芯：末尾从托盘升起并发光 */}
      <group position={[0.68, 1.05, 0]} scale={[1, 0.06 + 0.94 * crystal, 1]}>
        <mesh geometry={EV_CRYSTAL} position={[0, 0.28, 0]} castShadow>
          <meshPhysicalMaterial color="#DDF6FF" transmission={0.62} thickness={0.28} ior={1.5} roughness={0.06} metalness={0} clearcoat={1} envMapIntensity={1.5} emissive={accentHot} emissiveIntensity={0.1 + crystal * 0.5} transparent opacity={0.86} />
        </mesh>
        <mesh position={[0, 0.28, 0]}>
          <boxGeometry args={[0.07, 0.42, 0.16]} />
          <meshStandardMaterial color={accentHot} emissive={accent} emissiveIntensity={0.4 + crystal * 1.8} metalness={0.4} roughness={0.28} />
        </mesh>
        <mesh position={[0, 0.57, 0]}>
          <boxGeometry args={[0.1, 0.05, 0.16]} />
          <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} envMapIntensity={1.9} />
        </mesh>
      </group>
      {crystalT !== null ? <PulseRing position={[0.68, 1.6, 0]} rotation={[Math.PI / 2, 0, 0]} radius={0.2} t={crystalT} color={accentHot} tube={0.01} /> : null}
      <Led position={[0.68, 1.08, 0.22]} color={accent2} on={crystal} r={0.02} />
    </group>
  );
};

/* v4：俯视低空航图 —— 起降坪、空中走廊、三架飞行器与路口信号灯 */
const EV_MAP_LANE_A = new THREE.CatmullRomCurve3([
  new THREE.Vector3(-1.05, 1.02, 0.65),
  new THREE.Vector3(-0.5, 1.06, 0.32),
  new THREE.Vector3(0.15, 1.08, 0.1),
  new THREE.Vector3(0.62, 1.04, 0.28),
  new THREE.Vector3(0.98, 0.98, 0.55),
]);
const EV_MAP_LANE_B = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0.0, 1.0, -0.85),
  new THREE.Vector3(0.05, 1.05, -0.35),
  new THREE.Vector3(0.15, 1.08, 0.1),
  new THREE.Vector3(-0.1, 1.03, 0.55),
  new THREE.Vector3(-0.28, 0.98, 0.8),
]);
const EV_MAP_LANE_C = new THREE.CatmullRomCurve3([
  new THREE.Vector3(-1.05, 1.02, 0.65),
  new THREE.Vector3(-0.62, 1.06, 0.05),
  new THREE.Vector3(-0.3, 1.04, -0.5),
  new THREE.Vector3(0.0, 0.98, -0.85),
]);
const EV_MAP_LANES = [EV_MAP_LANE_A, EV_MAP_LANE_B, EV_MAP_LANE_C].map((c) => new THREE.TubeGeometry(c, 40, 0.024, 8, false));
const EV_MAP_PADS: [number, number][] = [
  [-1.05, 0.65],
  [0.98, 0.55],
  [0.0, -0.85],
];
const EV_BUILDINGS: [number, number, number, number][] = [
  [0.32, 0.52, 0.34, 0.3],
  [0.62, 0.52, 0.28, 0.42],
  [-0.5, -0.2, 0.32, 0.36],
  [0.66, -0.18, 0.3, 0.28],
  [-0.3, -0.52, 0.26, 0.44],
  [0.82, -0.62, 0.3, 0.3],
  [-0.88, -0.58, 0.28, 0.38],
  [1.22, 0.0, 0.26, 0.26],
  [-1.32, -0.08, 0.26, 0.3],
  [-0.62, 0.34, 0.22, 0.26],
  [0.4, -0.42, 0.22, 0.36],
  [1.28, 0.65, 0.22, 0.24],
];
const EV_SIGNAL_HEAD = new RoundedBoxGeometry(0.17, 0.3, 0.09, 3, 0.03);

const EvtolAirspace: React.FC<{ p: number; accent: string; accentHot: string; accent2: string }> = ({ p, accent, accentHot, accent2 }) => {
  const pbr = usePbr();
  const green = seg(p, 0.5, 0.58);
  const amber = p > 0.44 && p < 0.5 ? 1 : 0;
  const greenT = eventT(p, 0.5, 0.24);
  const glow = seg(p, 0.04, 0.3);

  const craftOn = (curve: THREE.CatmullRomCurve3, t: number, i: number): { pos: [number, number, number]; yaw: number } => {
    const pt = curve.getPointAt(t);
    const tan = curve.getTangentAt(t);
    return {
      pos: [pt.x, pt.y + 0.1 + Math.sin(p * 20 + i * 1.7) * 0.015, pt.z],
      yaw: Math.atan2(-tan.z, tan.x),
    };
  };
  const t0 = p < 0.46 ? seg(p, 0.06, 0.42) * 0.5 : 0.5 + seg(p, 0.56, 0.92) * 0.5;
  const c0 = craftOn(EV_MAP_LANE_A, t0, 0);
  const c1 = craftOn(EV_MAP_LANE_B, seg(p, 0.1, 0.88), 1);
  const c2 = craftOn(EV_MAP_LANE_C, seg(p, 0.16, 0.94), 2);
  const crafts = [c0, c1, c2];

  return (
    <group>
      {/* 城市沙盘底座 */}
      <mesh position={[0, 0.44, 0.04]} castShadow receiveShadow>
        <cylinderGeometry args={[1.98, 2.04, 0.44, 64]} />
        <meshPhysicalMaterial color="#0B121C" metalness={0.88} roughness={0.36} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.35, 0.35)} clearcoat={0.3} envMapIntensity={1.5} />
      </mesh>
      <mesh position={[0, 0.665, 0.04]} receiveShadow>
        <cylinderGeometry args={[1.9, 1.92, 0.04, 64]} />
        <meshPhysicalMaterial color="#12202F" metalness={0.82} roughness={0.38} normalMap={pbr.aluN} normalScale={new THREE.Vector2(0.3, 0.3)} clearcoat={0.32} envMapIntensity={1.55} />
      </mesh>
      <mesh position={[0, 0.69, 0.04]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.88, 0.012, 6, 72]} />
        <meshBasicMaterial color={accent} transparent opacity={0.2 + glow * 0.3} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>

      {/* 路网网格 */}
      {[-0.45, 0.1, 0.62].map((z) => (
        <mesh key={z} position={[0, 0.692, z]}>
          <boxGeometry args={[3.1, 0.006, 0.018]} />
          <meshBasicMaterial color={accent} transparent opacity={0.14} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
      ))}
      {[-0.52, 0.36, 1.1].map((x) => (
        <mesh key={x} position={[x, 0.693, 0.04]}>
          <boxGeometry args={[0.018, 0.006, 3.1]} />
          <meshBasicMaterial color={accent} transparent opacity={0.14} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
      ))}

      {/* 楼群 */}
      {EV_BUILDINGS.map(([x, z, w, h], i) => (
        <group key={i} position={[x, 0.685, z]}>
          <mesh position={[0, h / 2, 0]} castShadow receiveShadow>
            <boxGeometry args={[w, h, w * 0.85]} />
            <meshPhysicalMaterial
              color="#0D1624"
              metalness={0.86}
              roughness={0.36}
              normalMap={pbr.brushedR}
              normalScale={new THREE.Vector2(0.3, 0.3)}
              clearcoat={0.32}
              envMapIntensity={1.35}
              emissive={i % 3 === 0 ? accent : accentHot}
              emissiveIntensity={0.03 + seg(p, 0.06 + i * 0.02, 0.24 + i * 0.02) * 0.08}
            />
          </mesh>
          <mesh position={[0, h + 0.01, 0]}>
            <boxGeometry args={[w * 0.66, 0.012, w * 0.66]} />
            <meshBasicMaterial color={i % 2 === 0 ? accent : accentHot} transparent opacity={0.35 + seg(p, 0.08 + i * 0.02, 0.26 + i * 0.02) * 0.45} />
          </mesh>
        </group>
      ))}

      {/* 三个起降坪 */}
      {EV_MAP_PADS.map(([x, z], i) => (
        <group key={i} position={[x, 0.7, z]}>
          <mesh>
            <cylinderGeometry args={[0.17, 0.18, 0.025, 28]} />
            <meshPhysicalMaterial color="#17283A" metalness={0.86} roughness={0.3} clearcoat={0.45} envMapIntensity={1.7} emissive={accent} emissiveIntensity={0.25} />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.18, 0.012, 6, 30]} />
            <meshBasicMaterial color={accentHot} transparent opacity={0.45 + glow * 0.4} blending={THREE.AdditiveBlending} depthWrite={false} />
          </mesh>
          {[-0.055, 0.055].map((hx) => (
            <mesh key={hx} position={[hx, 0.02, 0]}>
              <boxGeometry args={[0.03, 0.008, 0.17]} />
              <meshBasicMaterial color={accentHot} />
            </mesh>
          ))}
          <mesh position={[0, 0.02, 0]}>
            <boxGeometry args={[0.14, 0.008, 0.03]} />
            <meshBasicMaterial color={accentHot} />
          </mesh>
        </group>
      ))}

      {/* 低空走廊 */}
      {EV_MAP_LANES.map((g, i) => (
        <mesh key={i} geometry={g}>
          <meshPhysicalMaterial color="#233349" metalness={0.86} roughness={0.3} clearcoat={0.4} envMapIntensity={1.7} emissive={i === 1 ? accent2 : accent} emissiveIntensity={0.18 + seg(p, 0.06, 0.4) * 0.22} />
        </mesh>
      ))}

      {/* 路口信号灯：红 → 绿 后首架放行 */}
      <group position={[0.52, 0.685, 0.5]} rotation={[0, 0.36, 0]}>
        <mesh position={[0, 0.03, 0]} castShadow>
          <boxGeometry args={[0.16, 0.06, 0.16]} />
          <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.3} envMapIntensity={1.75} />
        </mesh>
        <mesh position={[0, 0.26, 0]} castShadow>
          <cylinderGeometry args={[0.032, 0.042, 0.42, 12]} />
          <meshPhysicalMaterial color={DARK_METAL} metalness={0.92} roughness={0.28} clearcoat={0.4} envMapIntensity={1.72} />
        </mesh>
        <mesh geometry={EV_SIGNAL_HEAD} position={[0, 0.56, 0.02]} castShadow>
          <meshPhysicalMaterial color="#0A101A" metalness={0.86} roughness={0.3} clearcoat={0.4} envMapIntensity={1.6} />
        </mesh>
        {[
          { y: 0.1, col: accent2, on: 1 - green },
          { y: 0.0, col: "#FFB86B", on: amber },
          { y: -0.1, col: accent, on: green },
        ].map((lamp, i) => (
          <mesh key={i} position={[0, 0.56 + lamp.y, 0.072]}>
            <sphereGeometry args={[0.034, 16, 12]} />
            <meshStandardMaterial color={lamp.col} emissive={lamp.col} emissiveIntensity={0.12 + lamp.on * 2.3} metalness={0.4} roughness={0.28} />
          </mesh>
        ))}
        <Led position={[0, 0.72, 0.06]} color={accent} on={green} r={0.02} />
      </group>
      {greenT !== null ? <PulseRing position={[0.15, 1.02, 0.1]} radius={0.3} t={greenT} color={accentHot} tube={0.012} /> : null}

      {/* 三架沿走廊飞行的航班 */}
      {crafts.map((c, i) => (
        <group key={i} position={c.pos} rotation={[0, c.yaw, 0.04 * Math.sin(p * 10 + i)]} scale={0.56}>
          <EvtolMini accent={i === 1 ? accent2 : accent} accentHot={accentHot} glow={0.55 + glow * 0.35} />
        </group>
      ))}

      {/* 禁飞区 */}
      <group position={[0.64, 0.7, -0.58]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.22, 28]} />
          <meshBasicMaterial color={accent2} transparent opacity={0.13} side={THREE.DoubleSide} depthWrite={false} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.23, 0.018, 8, 32]} />
          <meshStandardMaterial color={accent2} emissive={accent2} emissiveIntensity={1.2} metalness={0.4} roughness={0.3} />
        </mesh>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[0, 0.02, 0]} rotation={[0, s * 0.78, 0]}>
            <boxGeometry args={[0.26, 0.014, 0.03]} />
            <meshBasicMaterial color={accent2} transparent opacity={0.85} />
          </mesh>
        ))}
      </group>
    </group>
  );
};

/* v5：全景收尾 —— 主飞行器离坪爬升，远景航班沿光廊穿过天际线，信标塔亮起 */
const EV_BEACON_BASE = new RoundedBoxGeometry(0.36, 0.16, 0.36, 3, 0.04);
const EvtolFinale: React.FC<{ p: number; accent: string; accentHot: string; accent2: string }> = ({ p, accent, accentHot, accent2 }) => {
  const pbr = usePbr();
  const spinUp = seg(p, 0.04, 0.28);
  const lift = seg(p, 0.18, 0.82);
  const tilt = seg(p, 0.55, 0.92) * 0.34;
  const padGlow = seg(p, 0.02, 0.28);
  const takeoffT = eventT(p, 0.2, 0.34);
  const beacon = seg(p, 0.3, 0.9);
  const blink = beacon * (0.6 + 0.4 * Math.sin(clamp01((p - 0.3) / 0.6) * Math.PI * 8));

  const backCurve = useMemo(
    () =>
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-2.6, 1.62, -1.1),
        new THREE.Vector3(-0.8, 1.92, -1.3),
        new THREE.Vector3(1.0, 2.12, -1.2),
        new THREE.Vector3(2.8, 2.0, -1.4),
      ]),
    [],
  );
  const ribbons = useMemo(
    () => [
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(-3.2, 1.2, -1.6),
          new THREE.Vector3(-1.1, 1.66, -1.25),
          new THREE.Vector3(1.0, 1.9, -1.0),
          new THREE.Vector3(3.3, 2.15, -1.2),
        ]),
        48,
        0.016,
        6,
        false,
      ),
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(-3.2, 1.52, -1.8),
          new THREE.Vector3(-1.0, 2.0, -1.5),
          new THREE.Vector3(1.2, 2.24, -1.35),
          new THREE.Vector3(3.3, 2.44, -1.5),
        ]),
        48,
        0.012,
        6,
        false,
      ),
    ],
    [],
  );
  const bt = seg(p, 0.28, 0.94);
  const bpt = backCurve.getPointAt(bt);
  const btan = backCurve.getTangentAt(bt);
  const backYaw = Math.atan2(-btan.z, btan.x);

  return (
    <group>
      {/* 屋顶起降坪 */}
      <group position={[0.05, 0, 0.2]}>
        <EvtolPad accent={accent} accentHot={accentHot} glow={padGlow} top={0.5} />
      </group>
      {/* 远景天际线 */}
      <group position={[0.35, -0.86, 0.1]}>
        <EvtolSkyline accent={accent} accentHot={accentHot} on={seg(p, 0.06, 0.7)} />
      </group>

      {/* 光廊与节点 */}
      {ribbons.map((g, i) => (
        <mesh key={i} geometry={g}>
          <meshBasicMaterial color={i === 0 ? accent : accentHot} transparent opacity={0.14 + seg(p, 0.16, 0.6) * 0.2} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
      ))}
      {[0.1, 0.3, 0.5, 0.7, 0.9].map((t, i) => {
        const pt = ribbons.length ? backCurve.getPointAt(Math.min(1, t + 0.02)) : null;
        if (!pt) return null;
        const lit = seg(p, 0.2 + i * 0.08, 0.32 + i * 0.08);
        return (
          <group key={i} position={[pt.x - 0.1, pt.y + 0.16, pt.z + 0.1]} scale={0.4 + lit * 0.8}>
            <mesh>
              <sphereGeometry args={[0.04, 12, 9]} />
              <meshStandardMaterial color={accentHot} emissive={i >= 3 ? "#FFC58C" : accent} emissiveIntensity={0.3 + lit * 1.9} metalness={0.3} roughness={0.28} />
            </mesh>
          </group>
        );
      })}

      {/* 主飞行器：离坪升空并前倾爬升 */}
      <group position={[lerp(-0.12, 0.6, lift), 1.16 + lift * 0.84 + Math.sin(p * 32) * 0.02 * lift, lerp(0.34, 0.44, lift)]} rotation={[-0.04 * lift, 0.34 - lift * 0.2, 0.02 * Math.sin(p * 18) * lift]}>
        <EvtolCraft spin={spinUp * 17} spinNorm={spinUp} tilt={tilt} glow={0.45 + lift * 0.4} accent={accent} accentHot={accentHot} accent2={accent2} />
      </group>
      {takeoffT !== null ? <PulseRing position={[0.05, 0.56, 0.2]} radius={1.68} t={takeoffT} color={accentHot} tube={0.02} /> : null}

      {/* 远景航班 */}
      <group position={[bpt.x, bpt.y, bpt.z]} rotation={[0, backYaw, 0.03]} scale={0.82}>
        <EvtolMini accent={accent} accentHot={accentHot} glow={0.55 + seg(p, 0.3, 0.7) * 0.35} />
      </group>

      {/* 低空信标塔 */}
      <group position={[1.72, 0.14, -0.28]}>
        <mesh geometry={EV_BEACON_BASE} position={[0, 0.08, 0]} castShadow receiveShadow>
          <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.3} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.25, 0.25)} clearcoat={0.35} envMapIntensity={1.75} />
        </mesh>
        <mesh position={[0, 0.86, 0]} castShadow>
          <cylinderGeometry args={[0.05, 0.075, 1.5, 16]} />
          <meshPhysicalMaterial color={DARK_METAL} metalness={0.92} roughness={0.28} normalMap={pbr.aluN} normalScale={new THREE.Vector2(0.22, 0.22)} clearcoat={0.45} envMapIntensity={1.74} />
        </mesh>
        {[-0.24, 0.24].map((z) => (
          <mesh key={z} position={[0, 1.28, z]} rotation={[0, 0, 0]}>
            <boxGeometry args={[0.14, 0.05, 0.5]} />
            <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} clearcoat={0.4} envMapIntensity={1.78} />
          </mesh>
        ))}
        <mesh position={[0, 1.64, 0]}>
          <sphereGeometry args={[0.075, 18, 14]} />
          <meshStandardMaterial color={accentHot} emissive={accentHot} emissiveIntensity={0.4 + blink * 2.4} metalness={0.35} roughness={0.28} />
        </mesh>
        <mesh position={[0, 1.64, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.16, 0.014, 8, 32]} />
          <meshBasicMaterial color={accent} transparent opacity={0.2 + blink * 0.65} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
        <Led position={[0, 1.5, 0.1]} color={accent2} on={0.3 + blink * 0.7} r={0.024} />
        <Bolt position={[0.12, 0.12, 0.12]} r={0.022} />
      </group>
    </group>
  );
};

/* ---------------------------- EP.20 主场景 ---------------------------- */

export const EvtolScene: React.FC<SceneProps> = ({ frame, dur, v, accent, accentHot, accent2 }) => {
  const p = clamp01(frame / (dur - 1));
  const cam = evtolCam(v, p);

  return (
    <ThreeStage {...SIZE} dpr={1.5} bg={BG} fog={[11, 32]} env={0.34} shadows filmic exposure={1.07} cam={cam}>
      <StudioLights keyIntensity={1.85} rimColor={accent} rimIntensity={26} fillColor={accent2} />
      <CinemaEnv intensity={0.52} />
      <StageFloor y={-0.86} size={30} color="#05070F" />

      {v === 0 ? <EvtolRooftop p={p} accent={accent} accentHot={accentHot} accent2={accent2} /> : null}
      {v === 1 ? <EvtolTiltRig p={p} accent={accent} accentHot={accentHot} accent2={accent2} /> : null}
      {v === 2 ? <EvtolRedundancy p={p} accent={accent} accentHot={accentHot} accent2={accent2} /> : null}
      {v === 3 ? <EvtolBattery p={p} accent={accent} accentHot={accentHot} accent2={accent2} /> : null}
      {v === 4 ? <EvtolAirspace p={p} accent={accent} accentHot={accentHot} accent2={accent2} /> : null}
      {v === 5 ? <EvtolFinale p={p} accent={accent} accentHot={accentHot} accent2={accent2} /> : null}

      <Dust frame={frame} count={46} radius={3.2} yTop={3.4} yBottom={-0.3} color={accentHot} size={0.016} opacity={0.3} />
    </ThreeStage>
  );
};

