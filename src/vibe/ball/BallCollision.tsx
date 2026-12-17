import React, { useMemo } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import * as THREE from "three";
import { StageFloor, StudioLights, ThreeStage } from "../../gpu/cinematic/three";
import { SW, SH, progress, tr } from "../../gpu/cinematic/theme";
import { FONT_CODE, useLithoFonts } from "../../lithography/shorts/fonts";
import { useLithoTextures } from "../../lithography/shorts/textures";
import { CinemaEnv } from "../../lithography/shorts/ShortsShots";
import { VibeAurora, VibeCard, VibeGrain, VibeHud, VibeIntro, VibeSubtitles, VIBE } from "../VibeKit";
import {
  ARENA_HALF_H,
  ARENA_HALF_W,
  BALL_FPS,
  BALL_TOTAL_FRAMES,
  BallState,
  Impact,
  getBallSim,
  kineticEnergy,
} from "./physics";

export const BALL_FPS_EXPORT = BALL_FPS;
export const BALL_FRAMES_EXPORT = BALL_TOTAL_FRAMES;

const W = SW;
const H = SH;

const BALL_KINDS = [
  { color: "#EAF2FF", metalness: 1, roughness: 0.05, clearcoat: 1, emissive: "#000000", emissiveIntensity: 0 },
  { color: "#F0A85C", metalness: 1, roughness: 0.1, clearcoat: 0.9, emissive: "#3A1E08", emissiveIntensity: 0.18 },
  { color: "#B9A2FF", metalness: 0, roughness: 0.02, clearcoat: 1, emissive: "#5B3FD6", emissiveIntensity: 0.12 },
  { color: "#0A0F1A", metalness: 0.92, roughness: 0.12, clearcoat: 0.8, emissive: "#000000", emissiveIntensity: 0 },
  { color: "#F1ECFF", metalness: 0.1, roughness: 0.04, clearcoat: 1, emissive: "#B9A4FF", emissiveIntensity: 1 },
];

/** 单颗球：按 kind 切换镜面 / 金铜 / 紫玻璃 / 黑曜 / 发光核材质 */
const BallMesh: React.FC<{ ball: BallState; frame: number; index: number }> = ({ ball, frame, index }) => {
  const k = BALL_KINDS[ball.kind] ?? BALL_KINDS[0];
  const spin = frame * 0.024 * (index % 2 === 0 ? 1 : -1);
  const pos: [number, number, number] = [ball.x, ball.y, ball.z];

  if (ball.kind === 2) {
    // 紫玻璃球：透射 + 色散 + 镀膜干涉 + 内部发光核
    return (
      <group position={pos} rotation={[spin * 0.6, spin, 0]}>
        <mesh castShadow>
          <sphereGeometry args={[ball.r, 48, 32]} />
          <meshPhysicalMaterial
            color="#D9CCFF"
            transmission={0.88}
            thickness={ball.r * 1.5}
            ior={1.5}
            roughness={0.03}
            metalness={0}
            clearcoat={1}
            clearcoatRoughness={0.02}
            attenuationColor="#7A5CFF"
            attenuationDistance={ball.r * 1.2}
            iridescence={0.5}
            iridescenceIOR={1.36}
            dispersion={1.2}
            envMapIntensity={1.4}
            emissive="#5B3FD6"
            emissiveIntensity={0.08}
          />
        </mesh>
        <mesh scale={0.42}>
          <sphereGeometry args={[ball.r, 24, 18]} />
          <meshBasicMaterial color="#C7B6FF" transparent opacity={0.28} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
      </group>
    );
  }

  if (ball.kind === 4) {
    // 发光核：外层玻璃壳 + 内部高亮核心
    return (
      <group position={pos} rotation={[spin * 0.5, spin, 0]}>
        <mesh castShadow>
          <sphereGeometry args={[ball.r, 48, 32]} />
          <meshPhysicalMaterial
            color="#F3EEFF"
            transmission={0.72}
            thickness={ball.r}
            ior={1.46}
            roughness={0.02}
            clearcoat={1}
            clearcoatRoughness={0.02}
            envMapIntensity={1.5}
            emissive="#9B7CFF"
            emissiveIntensity={0.35}
          />
        </mesh>
        <mesh scale={0.56 + Math.sin(frame * 0.09) * 0.03}>
          <sphereGeometry args={[ball.r, 24, 18]} />
          <meshBasicMaterial color="#E8DCFF" transparent opacity={0.9} />
        </mesh>
        <mesh scale={0.82}>
          <sphereGeometry args={[ball.r, 20, 14]} />
          <meshBasicMaterial color="#9B7CFF" transparent opacity={0.18} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
      </group>
    );
  }

  return (
    <group position={pos} rotation={[spin * 0.4, spin, 0]}>
      <mesh castShadow>
        <sphereGeometry args={[ball.r, 48, 32]} />
        <meshPhysicalMaterial
          color={k.color}
          metalness={k.metalness}
          roughness={k.roughness}
          clearcoat={k.clearcoat}
          clearcoatRoughness={0.06}
          envMapIntensity={2.0}
          emissive={k.emissive}
          emissiveIntensity={k.emissiveIntensity}
        />
      </mesh>
      {/* 赤道刻线：让球体自转与材质高光有参照 */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[ball.r * 1.002, ball.r * 0.028, 8, 64]} />
        <meshBasicMaterial
          color={ball.kind === 1 ? "#FFE7C2" : ball.kind === 3 ? VIBE.violet : VIBE.cyan}
          transparent
          opacity={ball.kind === 1 ? 0.5 : 0.32}
        />
      </mesh>
    </group>
  );
};

/** 碰撞冲击波：按事件年龄扩散的细环 + 中心闪光 */
const ImpactFx: React.FC<{ impacts: Impact[]; frame: number }> = ({ impacts, frame }) => {
  const life = 9;
  const active = impacts.filter((e) => !e.wall && frame >= e.at && frame - e.at < life);
  return (
    <>
      {active.map((e, i) => {
        const age = frame - e.at;
        const t = age / life;
        const radius = 0.07 + t * (0.16 + e.power * 0.2);
        const fade = Math.pow(1 - t, 2);
        const col = e.tint > 0.62 ? VIBE.violetHot : e.tint > 0.3 ? VIBE.cyan : "#FFFFFF";
        return (
          <group key={`${e.at}-${i}`} position={[e.x, e.y, 0.42]}>
            <mesh>
              <ringGeometry args={[radius, radius + 0.014, 48]} />
              <meshBasicMaterial color={col} transparent opacity={fade * (0.5 + e.power * 0.25)} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} />
            </mesh>
            {age < 3 ? (
              <mesh>
                <circleGeometry args={[0.06 + e.power * 0.1, 24]} />
                <meshBasicMaterial color="#FFFFFF" transparent opacity={(1 - age / 3) * 0.5} blending={THREE.AdditiveBlending} depthWrite={false} />
              </mesh>
            ) : null}
          </group>
        );
      })}
    </>
  );
};

/** 竞技场边框：四边发光细线 + 四角 L 形支架 */
const ArenaFrame: React.FC<{ frame: number }> = ({ frame }) => {
  const glow = 0.5 + Math.sin(frame * 0.045) * 0.12;
  const w = ARENA_HALF_W;
  const h = ARENA_HALF_H;
  const edgeMat = (
    <meshBasicMaterial color={VIBE.violet} transparent opacity={0.4 + glow * 0.35} blending={THREE.AdditiveBlending} depthWrite={false} />
  );
  return (
    <group position={[0, 0, -0.55]}>
      {/* 四边线 */}
      <mesh position={[0, h, 0]}>
        <boxGeometry args={[w * 2 + 0.08, 0.022, 0.022]} />
        {edgeMat}
      </mesh>
      <mesh position={[0, -h, 0]}>
        <boxGeometry args={[w * 2 + 0.08, 0.022, 0.022]} />
        {edgeMat}
      </mesh>
      <mesh position={[-w, 0, 0]}>
        <boxGeometry args={[0.022, h * 2 + 0.08, 0.022]} />
        {edgeMat}
      </mesh>
      <mesh position={[w, 0, 0]}>
        <boxGeometry args={[0.022, h * 2 + 0.08, 0.022]} />
        {edgeMat}
      </mesh>
      {/* 四角 L 形支架 */}
      {[
        [-1, 1],
        [1, 1],
        [-1, -1],
        [1, -1],
      ].map(([sx, sy], i) => (
        <group key={i} position={[sx * (w + 0.1), sy * (h + 0.1), 0.08]}>
          <mesh position={[-sx * 0.34, 0, 0]}>
            <boxGeometry args={[0.7, 0.045, 0.045]} />
            <meshStandardMaterial color="#8E84E8" metalness={0.9} roughness={0.25} emissive={VIBE.violet} emissiveIntensity={0.6} />
          </mesh>
          <mesh position={[0, -sy * 0.34, 0]}>
            <boxGeometry args={[0.045, 0.7, 0.045]} />
            <meshStandardMaterial color="#8E84E8" metalness={0.9} roughness={0.25} emissive={VIBE.violet} emissiveIntensity={0.6} />
          </mesh>
        </group>
      ))}
      {/* 内部细网格：给空间尺度参照 */}
      {Array.from({ length: 7 }, (_, i) => (
        <mesh key={`gx-${i}`} position={[(i - 3) * 0.62, 0, 0]}>
          <boxGeometry args={[0.006, h * 2, 0.006]} />
          <meshBasicMaterial color={VIBE.violet} transparent opacity={0.06} />
        </mesh>
      ))}
      {Array.from({ length: 9 }, (_, i) => (
        <mesh key={`gy-${i}`} position={[0, (i - 4) * 0.7, 0]}>
          <boxGeometry args={[w * 2, 0.006, 0.006]} />
          <meshBasicMaterial color={VIBE.violet} transparent opacity={0.06} />
        </mesh>
      ))}
    </group>
  );
};

export const BallCollision: React.FC = () => {
  const frame = useCurrentFrame();
  const fontsReady = useLithoFonts();
  const texturesReady = useLithoTextures();
  const sim = useMemo(() => getBallSim(), []);
  const safeFrame = Math.min(frame, BALL_TOTAL_FRAMES - 1);
  const state = sim.frames[safeFrame];
  const energy = kineticEnergy(state);
  const collisionsSoFar = sim.collisionsPerFrame.slice(0, safeFrame + 1).reduce((a, b) => a + b, 0);
  const push = progress(frame, 0, BALL_TOTAL_FRAMES);
  const camAngle = -0.16 + push * 0.32;
  const camZ = 11.4 - push * 0.8;
  const camPos: [number, number, number] = [
    Math.sin(camAngle) * camZ,
    0.55 + Math.sin(push * Math.PI) * 0.45,
    Math.cos(camAngle) * camZ,
  ];

  // 字幕切换（三段）
  const subOpacity = (start: number, end: number) =>
    Math.min(tr(frame, start, start + 14, 0, 1), 1 - progress(frame, end - 12, end));
  const sub1 = subOpacity(54, 150);
  const sub2 = subOpacity(152, 252);
  const sub3 = subOpacity(254, 352);
  const introOut = 1 - progress(frame, 46, 62);
  const fadeOut = 1 - progress(frame, BALL_TOTAL_FRAMES - 16, BALL_TOTAL_FRAMES);
  const fadeIn = progress(frame, 0, 10);

  if (!fontsReady || !texturesReady) {
    return <AbsoluteFill style={{ background: VIBE.bg }} />;
  }

  return (
    <AbsoluteFill style={{ background: VIBE.bg }}>
      <ThreeStage
        cam={{ pos: camPos, look: [0, 0, 0], fov: 40 }}
        width={W}
        height={H}
        dpr={1.5}
        bg="#05060E"
        fog={[16, 42]}
        env={0.4}
        shadows
        filmic
        exposure={1.08}
      >
        <StudioLights keyIntensity={1.9} rimColor={VIBE.violet} rimIntensity={30} fillColor="#6578F0" />
        <StageFloor y={-4.6} size={40} color="#04060D" />
        <group position={[0, 0.12, 0]}>
          <ArenaFrame frame={frame} />
          {/* 背面柔光板：让球体轮廓与背景分离 */}
          <mesh position={[0, 0, -1.6]}>
            <planeGeometry args={[7.2, 9.4]} />
            <meshBasicMaterial color="#2A2380" transparent opacity={0.16} blending={THREE.AdditiveBlending} depthWrite={false} />
          </mesh>
          {state.map((ball, i) => (
            <BallMesh key={i} ball={ball} frame={frame} index={i} />
          ))}
          <ImpactFx impacts={sim.impacts} frame={frame} />
        </group>
        <CinemaEnv intensity={0.58} />
      </ThreeStage>

      {/* Vibe 氛围叠加 */}
      <VibeAurora frame={frame} opacity={0.32} />
      <AbsoluteFill style={{ background: "radial-gradient(90% 70% at 50% 46%, transparent 55%, rgba(2,3,7,0.62) 100%)" }} />
      <VibeGrain frame={frame} opacity={0.055} />

      {/* 片头：下方压暗，保证标题可读 */}
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(4,5,10,0.2) 0%, rgba(4,5,10,0.62) 38%, rgba(4,5,10,0.25) 100%)", opacity: introOut, pointerEvents: "none" }} />
      <div style={{ opacity: introOut }}>
        <VibeIntro
          frame={frame}
          dur={64}
          kicker="PHYSICS · 001"
          title={"弹球碰撞\n永不停歇"}
          subtitle="ELASTIC COLLISION · CONSERVATION OF ENERGY"
          accent={VIBE.violet}
        />
      </div>

      <VibeHud frame={frame} total={BALL_TOTAL_FRAMES} label="VIBE MOTION LAB · ELASTIC COLLISION" right="9:16 · 30FPS" accent={VIBE.violet} />

      {/* 实时物理数据卡片 */}
      <div
        style={{
          position: "absolute",
          left: 72,
          top: 1118,
          opacity: (1 - progress(frame, BALL_TOTAL_FRAMES - 16, BALL_TOTAL_FRAMES)) * progress(frame, 70, 92),
        }}
      >
        <VibeCard
          frame={Math.max(0, frame - 70)}
          dur={330}
          kicker="LIVE TELEMETRY"
          title={`动能 E = ${energy.toFixed(1)}  ·  碰撞 ${collisionsSoFar}`}
          body={`完全弹性碰撞 e = 1.000 · ${state.length} 颗球\n无摩擦 · 无能量损失 · 动能恒定`}
          accent={VIBE.cyan}
        />
      </div>

      {/* 三段字幕 */}
      <VibeSubtitles zh="完全弹性碰撞：动能守恒，小球永不停歇" en="PERFECTLY ELASTIC COLLISIONS — KINETIC ENERGY IS CONSERVED" opacity={sub1} accent={VIBE.violet} />
      <VibeSubtitles zh="每一次碰撞，都在交换动量与能量" en="EVERY IMPACT EXCHANGES MOMENTUM AND ENERGY" opacity={sub2} accent={VIBE.cyan} />
      <VibeSubtitles zh="没有摩擦，也没有终点" en="NO FRICTION · NO END — PURE MOTION" opacity={sub3} accent={VIBE.violet} />

      {/* 底部品牌条 */}
      <div
        style={{
          position: "absolute",
          left: 72,
          right: 72,
          bottom: 96,
          display: "flex",
          justifyContent: "space-between",
          color: "rgba(160,170,225,0.55)",
          fontFamily: FONT_CODE,
          fontSize: 13,
          letterSpacing: 3.4,
          opacity: fadeIn * progress(frame, 70, 96),
        }}
      >
        <span>AI KNOWLEDGE STUDIO · VIBE MOTION LAB</span>
        <span>BALLS {state.length} · e = 1.000</span>
      </div>

      {/* 首尾淡入淡出 */}
      <AbsoluteFill style={{ background: "#04050A", opacity: (1 - fadeIn) + (1 - fadeOut), pointerEvents: "none" }} />
    </AbsoluteFill>
  );
};
