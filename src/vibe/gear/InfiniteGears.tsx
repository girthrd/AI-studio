import React, { useMemo } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { StageFloor, StudioLights, ThreeStage } from "../../gpu/cinematic/three";
import { progress, tr } from "../../gpu/cinematic/theme";
import { FONT_CODE, useLithoFonts } from "../../lithography/shorts/fonts";
import { getLithoTextures, repeat, useLithoTextures } from "../../lithography/shorts/textures";
import { CinemaEnv } from "../../lithography/shorts/ShortsShots";
import { VibeCard, VibeIntro, VibeSubtitles, VIBE } from "../VibeKit";
import { makeExternalGearGeometry, makeInternalRingGeometry } from "./gears";

export const INFINITE_GEARS_FPS = 30;
export const INFINITE_GEARS_FRAMES = 300;

const W = 1080;
const H = 1920;

/** 齿数：内齿圈 = 太阳轮 + 2 × 行星轮，4 个行星轮可等距装配 */
const MODULE = 0.14;
const ZS = 24;
const ZP = 14;
const ZR = 52;
const RS = (ZS * MODULE) / 2; // 1.68
const RP = (ZP * MODULE) / 2; // 0.98
const RR = (ZR * MODULE) / 2; // 3.64
const CENTER_D = RS + RP; // 2.66
const PLANETS = 4;

/** 模块级几何缓存：只构建一次，所有帧复用 */
const SUN_GEOM = makeExternalGearGeometry({ teeth: ZS, module: MODULE, thickness: 0.36, innerRadius: 1.28 });
const PLANET_GEOM = makeExternalGearGeometry({ teeth: ZP, module: MODULE, thickness: 0.32, innerRadius: 0.6 });
const RING_GEOM = makeInternalRingGeometry({ teeth: ZR, module: MODULE, thickness: 0.32, outerRadius: 4.24 });
const ARM_GEOM = new RoundedBoxGeometry(CENTER_D, 0.3, 0.14, 2, 0.05);
const SPOKE_GEOM = new RoundedBoxGeometry(0.92, 0.16, 0.2, 2, 0.045);
const PLANET_SPOKE_GEOM = new RoundedBoxGeometry(0.38, 0.13, 0.2, 2, 0.04);
const AXLE_GEOM = new THREE.CylinderGeometry(0.15, 0.15, 1.05, 24);

/** 贴图按机械尺度平铺 */
const useGearPbr = () =>
  useMemo(() => {
    const t = getLithoTextures();
    return {
      brushedN: repeat(t.brushedNormal, 3, 3),
      brushedR: repeat(t.brushedRough, 3, 3),
      aluN: repeat(t.aluNormal, 2, 2),
      aluR: repeat(t.aluRough, 2, 2),
    };
  }, []);

/** 外层表盘刻线：每 15° 一根长刻度（琥珀/紫色发光），其余为细刻度 */
const DialTicks: React.FC<{ frame: number }> = ({ frame }) => {
  const ticks = useMemo(() => {
    const list: { angle: number; major: boolean; index: number }[] = [];
    const n = 72;
    for (let i = 0; i < n; i += 1) {
      list.push({ angle: (i / n) * Math.PI * 2, major: i % 6 === 0, index: i });
    }
    return list;
  }, []);
  const pulse = 0.55 + 0.35 * Math.sin((frame / INFINITE_GEARS_FRAMES) * Math.PI * 2 * 2);
  return (
    <group position={[0, 0, 0.04]}>
      {ticks.map((tk) => {
        const r = tk.major ? 4.5 : 4.46;
        const len = tk.major ? 0.24 : 0.11;
        return (
          <group key={tk.index} rotation={[0, 0, tk.angle]}>
            <mesh position={[r, 0, 0]}>
              <boxGeometry args={[len, tk.major ? 0.045 : 0.024, 0.02]} />
              <meshBasicMaterial
                color={tk.major ? VIBE.violetHot : "#7B87C8"}
                transparent
                opacity={tk.major ? 0.5 + pulse * 0.4 : 0.42}
              />
            </mesh>
          </group>
        );
      })}
    </group>
  );
};

/** 单颗行星轮：齿圈 + 轮毂 + 4 辐条 + 轴头螺栓 */
const PlanetGear: React.FC<{
  angle: number;
  dist: number;
  rotation: number;
  mats: ReturnType<typeof useGearMats>;
}> = ({ angle, dist, rotation, mats }) => {
  const pos: [number, number, number] = [Math.cos(angle) * dist, Math.sin(angle) * dist, 0];
  return (
    <group position={pos} rotation={[0, 0, rotation]}>
      <mesh geometry={PLANET_GEOM} castShadow receiveShadow>
        {mats.planet}
      </mesh>
      {/* 轮毂 */}
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.26, 0.26, 0.42, 32]} />
        {mats.hub}
      </mesh>
      {/* 4 根辐条 */}
      {[0, 1, 2, 3].map((i) => (
        <group key={i} rotation={[0, 0, (i * Math.PI) / 2 + Math.PI / 4]}>
          <mesh position={[0.44, 0, 0]} geometry={PLANET_SPOKE_GEOM} castShadow>
            {mats.planet}
          </mesh>
        </group>
      ))}
      {/* 轴头与螺栓 */}
      <mesh position={[0, 0, 0.24]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.14, 0.16, 0.12, 24]} />
        {mats.bolt}
      </mesh>
      <mesh position={[0, 0, 0.3]} rotation={[0, 0, 0]}>
        <torusGeometry args={[0.1, 0.015, 8, 32]} />
        <meshBasicMaterial color={VIBE.violet} transparent opacity={0.5} />
      </mesh>
    </group>
  );
};

/** 材质集合（跨子组件共享，保证金属一致） */
const useGearMats = () => {
  const pbr = useGearPbr();
  return useMemo(() => {
    const sun = (
      <meshPhysicalMaterial
        color="#C88A4C"
        metalness={0.96}
        roughness={0.55}
        roughnessMap={pbr.brushedR}
        normalMap={pbr.brushedN}
        normalScale={new THREE.Vector2(0.42, 0.42)}
        clearcoat={0.25}
        clearcoatRoughness={0.3}
        envMapIntensity={1.85}
        emissive="#3A1E08"
        emissiveIntensity={0.1}
      />
    );
    const planet = (
      <meshPhysicalMaterial
        color="#B9C6DA"
        metalness={0.98}
        roughness={0.52}
        roughnessMap={pbr.brushedR}
        normalMap={pbr.brushedN}
        normalScale={new THREE.Vector2(0.35, 0.35)}
        clearcoat={0.3}
        clearcoatRoughness={0.24}
        envMapIntensity={1.9}
        emissive="#1C2438"
        emissiveIntensity={0.12}
      />
    );
    const ring = (
      <meshPhysicalMaterial
        color="#2B3750"
        metalness={0.94}
        roughness={0.58}
        roughnessMap={pbr.aluR}
        normalMap={pbr.aluN}
        normalScale={new THREE.Vector2(0.35, 0.35)}
        clearcoat={0.25}
        clearcoatRoughness={0.3}
        envMapIntensity={1.65}
        emissive={VIBE.violet}
        emissiveIntensity={0.055}
      />
    );
    const dark = (
      <meshPhysicalMaterial
        color="#141C2B"
        metalness={0.92}
        roughness={0.55}
        roughnessMap={pbr.brushedR}
        normalMap={pbr.brushedN}
        normalScale={new THREE.Vector2(0.4, 0.4)}
        clearcoat={0.25}
        envMapIntensity={1.45}
      />
    );
    const bolt = (
      <meshPhysicalMaterial color="#E8BC80" metalness={0.98} roughness={0.22} clearcoat={0.4} envMapIntensity={1.9} />
    );
    const glass = (
      <meshPhysicalMaterial
        color="#E4ECFF"
        transmission={0.86}
        thickness={0.25}
        ior={1.5}
        roughness={0.02}
        metalness={0}
        clearcoat={1}
        clearcoatRoughness={0.02}
        iridescence={0.45}
        iridescenceIOR={1.36}
        dispersion={1.1}
        envMapIntensity={1.35}
        transparent
        opacity={0.95}
      />
    );
    return { sun, planet, ring, dark, hub: dark, bolt, glass };
  }, [pbr]);
};

export const InfiniteGears: React.FC = () => {
  const frame = useCurrentFrame();
  const fontsReady = useLithoFonts();
  const texturesReady = useLithoTextures();
  if (!fontsReady || !texturesReady) {
    return <AbsoluteFill style={{ background: VIBE.bg }} />;
  }
  return <GearScene frame={frame} />;
};

const GearScene: React.FC<{ frame: number }> = ({ frame }) => {
  const mats = useGearMats();
  const pbr = useGearPbr();

  // 完美循环核心：所有运动都是 2π·t 的整数倍函数（t = frame / 300）
  const t = frame / INFINITE_GEARS_FRAMES;
  const a = Math.PI * 2 * t;
  const thetaC = a; // 行星架：10 秒转一整圈
  const sunAngle = thetaC * (1 + ZR / ZS); // 太阳轮：ωs = ωc(1 + Zr/Zs) = 19/6 圈/循环
  const planetSpin = -(ZR - ZP) / ZP; // 行星轮绝对自转系数：-38/14 圈/循环
  const camPos: [number, number, number] = [
    Math.sin(a) * 1.5 + 0.2,
    3.05 + Math.sin(a) * 0.5,
    23.2 + Math.cos(a) * 1.0,
  ];

  // 叠加层时间窗（全部落在 14~288 帧内，首尾帧保持纯净循环）
  const introOut = 1 - progress(frame, 86, 104);
  const introScrim = Math.min(tr(frame, 14, 32, 0, 1), 1 - progress(frame, 86, 104));
  const cardIn = Math.min(tr(frame, 96, 114, 0, 1), 1 - progress(frame, 188, 204));
  const sub1 = Math.min(tr(frame, 112, 128, 0, 1), 1 - progress(frame, 192, 206));
  const sub2 = Math.min(tr(frame, 210, 226, 0, 1), 1 - progress(frame, 274, 288));

  return (
    <AbsoluteFill style={{ background: VIBE.bg }}>
      <ThreeStage
        cam={{ pos: camPos, look: [0, 0.25, 0], fov: 40 }}
        width={W}
        height={H}
        dpr={1.5}
        bg="#05060E"
        fog={[22, 60]}
        env={0.4}
        shadows
        filmic
        exposure={1.08}
      >
        <StudioLights keyIntensity={2.0} rimColor={VIBE.violet} rimIntensity={30} fillColor="#5E70F0" />
        <StageFloor y={-5.2} size={46} color="#04060D" />

        {/* 机械总成：整体倾斜，露出齿轮厚度与投影 */}
        <group position={[0, 0.2, 0]} rotation={[-0.66, 0, 0.06]}>
          {/* 底座：深色金属表盘 + 同心刻线 */}
          <mesh position={[0, 0, -1.04]} rotation={[Math.PI / 2, 0, 0]} receiveShadow castShadow>
            <cylinderGeometry args={[4.86, 4.96, 0.42, 96]} />
            <meshPhysicalMaterial
              color="#0B1220"
              metalness={0.94}
              roughness={0.55}
              roughnessMap={pbr.brushedR}
              normalMap={pbr.brushedN}
              normalScale={new THREE.Vector2(0.4, 0.4)}
              clearcoat={0.3}
              clearcoatRoughness={0.25}
              envMapIntensity={1.5}
            />
          </mesh>
          {[1.05, 2.0, 3.05, 4.1, 4.78].map((r, i) => (
            <mesh key={`br-${i}`} position={[0, 0, -0.82]} rotation={[0, 0, 0]}>
              <torusGeometry args={[r, i === 4 ? 0.04 : 0.022, 12, 112]} />
              {i === 4 ? (
                <meshStandardMaterial color="#3C4A68" metalness={0.95} roughness={0.32} envMapIntensity={1.6} />
              ) : (
                <meshStandardMaterial color="#1D2940" metalness={0.92} roughness={0.4} envMapIntensity={1.3} />
              )}
            </mesh>
          ))}
          {/* 底座中心轴承 */}
          <mesh position={[0, 0, -0.84]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.84, 0.94, 0.16, 48]} />
            {mats.dark}
          </mesh>

          {/* 外圈发光光晕 */}
          <mesh position={[0, 0, 0.22]}>
            <torusGeometry args={[4.29, 0.03, 10, 112]} />
            <meshBasicMaterial color={VIBE.violet} transparent opacity={0.55 + Math.sin(a * 2) * 0.18} blending={THREE.AdditiveBlending} depthWrite={false} />
          </mesh>

          {/* 内齿圈（固定） */}
          <mesh geometry={RING_GEOM} castShadow receiveShadow>
            {mats.ring}
          </mesh>
          {/* 内齿圈外缘装饰环 */}
          <mesh rotation={[0, 0, 0]}>
            <torusGeometry args={[4.27, 0.055, 14, 112]} />
            <meshStandardMaterial color="#4A5A7C" metalness={0.96} roughness={0.3} envMapIntensity={1.8} />
          </mesh>
          <DialTicks frame={frame} />
          {/* 表盘外圈玻璃罩（薄环形，增加高光与纵深） */}
          <mesh position={[0, 0, 0.5]}>
            <torusGeometry args={[4.62, 0.07, 12, 112]} />
            {mats.glass}
          </mesh>

          {/* 行星架（公转）：轮毂 + 4 根臂 + 行星轮轴 */}
          <group rotation={[0, 0, thetaC]}>
            <mesh position={[0, 0, -0.4]} rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[0.78, 0.86, 0.34, 48]} />
              {mats.dark}
            </mesh>
            <mesh position={[0, 0, -0.2]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.66, 0.045, 10, 56]} />
              <meshStandardMaterial color="#48587A" metalness={0.96} roughness={0.28} envMapIntensity={1.8} />
            </mesh>
            {Array.from({ length: PLANETS }, (_, i) => {
              const armAngle = (i / PLANETS) * Math.PI * 2;
              return (
                <group key={i} rotation={[0, 0, armAngle]}>
                  <mesh position={[CENTER_D / 2, 0, -0.36]} geometry={ARM_GEOM} castShadow receiveShadow>
                    {mats.dark}
                  </mesh>
                  {/* 行星轮轴 */}
                  <mesh position={[CENTER_D, 0, -0.16]} geometry={AXLE_GEOM} rotation={[Math.PI / 2, 0, 0]} castShadow>
                    {mats.dark}
                  </mesh>
                </group>
              );
            })}
          </group>

          {/* 行星轮：绝对旋转角 = planetSpin·θc + 初始相位，与内齿圈相位精确啮合 */}
          {Array.from({ length: PLANETS }, (_, i) => {
            const planetAngle = thetaC + (i * Math.PI * 2) / PLANETS;
            const beta0 = -((ZR - ZP) / ZP) * ((i * Math.PI) / 2);
            const beta = planetSpin * thetaC + beta0;
            return (
              <PlanetGear
                key={i}
                angle={planetAngle}
                dist={CENTER_D}
                rotation={beta}
                mats={mats}
              />
            );
          })}

          {/* 太阳轮：中心轮 + 轮毂 + 6 辐条 */}
          <group rotation={[0, 0, sunAngle]}>
            <mesh geometry={SUN_GEOM} castShadow receiveShadow>
              {mats.sun}
            </mesh>
            <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
              <cylinderGeometry args={[0.46, 0.5, 0.54, 40]} />
              {mats.sun}
            </mesh>
            {Array.from({ length: 6 }, (_, i) => (
              <group key={i} rotation={[0, 0, (i / 6) * Math.PI * 2]}>
                <mesh position={[0.88, 0, 0]} geometry={SPOKE_GEOM} castShadow>
                  {mats.sun}
                </mesh>
              </group>
            ))}
            <mesh position={[0, 0, 0.34]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.22, 0.26, 0.1, 28]} />
              {mats.bolt}
            </mesh>
            <mesh position={[0, 0, 0.4]}>
              <torusGeometry args={[0.34, 0.02, 8, 40]} />
              <meshBasicMaterial color={VIBE.violetHot} transparent opacity={0.6} />
            </mesh>
            {Array.from({ length: 6 }, (_, i) => {
              const ang = (i / 6) * Math.PI * 2;
              return (
                <mesh key={`sb-${i}`} position={[Math.cos(ang) * 0.3, Math.sin(ang) * 0.3, 0.28]} rotation={[Math.PI / 2, 0, 0]}>
                  <cylinderGeometry args={[0.035, 0.035, 0.08, 10]} />
                  {mats.bolt}
                </mesh>
              );
            })}
          </group>

          {/* 啮合接触微光：太阳轮-行星轮 + 行星轮-内齿圈 */}
          {Array.from({ length: PLANETS }, (_, i) => {
            const ang = thetaC + (i * Math.PI * 2) / PLANETS;
            const pulse = 0.45 + 0.35 * Math.sin(a * 19 + i * 1.7);
            return (
              <group key={`spark-${i}`}>
                <mesh position={[Math.cos(ang) * RS, Math.sin(ang) * RS, 0.26]}>
                  <circleGeometry args={[0.1, 20]} />
                  <meshBasicMaterial color={VIBE.violetHot} transparent opacity={pulse * 0.8} blending={THREE.AdditiveBlending} depthWrite={false} />
                </mesh>
                <mesh position={[Math.cos(ang) * RR, Math.sin(ang) * RR, 0.26]}>
                  <circleGeometry args={[0.085, 20]} />
                  <meshBasicMaterial color={VIBE.cyanHot} transparent opacity={pulse * 0.55} blending={THREE.AdditiveBlending} depthWrite={false} />
                </mesh>
              </group>
            );
          })}

          {/* 两颗轨道光标：与机械同周期循环，强化“永恒运动” */}
          {[0, Math.PI].map((off, i) => {
            const ang = a + off;
            return (
              <group key={`orb-${i}`} position={[Math.cos(ang) * 4.62, Math.sin(ang) * 4.62, 0.62]}>
                <mesh>
                  <sphereGeometry args={[0.075, 20, 16]} />
                  <meshBasicMaterial color={i === 0 ? VIBE.violetHot : VIBE.cyanHot} />
                </mesh>
                <mesh>
                  <sphereGeometry args={[0.2, 16, 12]} />
                  <meshBasicMaterial color={i === 0 ? VIBE.violet : VIBE.cyan} transparent opacity={0.2} blending={THREE.AdditiveBlending} depthWrite={false} />
                </mesh>
              </group>
            );
          })}
        </group>

        {/* 上方柔光：照出金属与玻璃轮廓 */}
        <pointLight position={[0, 4.2, 5.5]} intensity={14} color="#DCE6FF" distance={26} decay={2} />
        <CinemaEnv intensity={0.56} />
      </ThreeStage>

      {/* 暗角与胶片颗粒风（静态暗角不破坏循环） */}
      <AbsoluteFill style={{ background: "radial-gradient(92% 72% at 50% 46%, transparent 52%, rgba(2,3,7,0.72) 100%)", pointerEvents: "none" }} />

      {/* 顶部常驻 HUD（不随时间码/进度变化，保持循环纯净） */}
      <div style={{ position: "absolute", left: 72, right: 72, top: 112, display: "flex", justifyContent: "space-between", alignItems: "center", pointerEvents: "none" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <span style={{ width: 8, height: 8, borderRadius: 8, background: VIBE.violet, boxShadow: `0 0 14px ${VIBE.violet}` }} />
          <span style={{ color: VIBE.violetHot, fontFamily: FONT_CODE, fontWeight: 500, fontSize: 14, letterSpacing: 4.2 }}>
            KINEMATICS · 002 / PLANETARY GEAR
          </span>
        </div>
        <div style={{ color: VIBE.dim, fontFamily: FONT_CODE, fontSize: 13, letterSpacing: 2.6 }}>10.000s LOOP · 30FPS</div>
      </div>
      <div style={{ position: "absolute", left: 72, right: 72, top: 150, height: 1.5, background: "linear-gradient(90deg, rgba(155,140,255,0.7), rgba(111,228,245,0.35), rgba(155,140,255,0.08))", pointerEvents: "none" }} />

      {/* 片头 */}
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(4,5,10,0.15) 0%, rgba(4,5,10,0.68) 40%, rgba(4,5,10,0.2) 100%)", opacity: introScrim, pointerEvents: "none" }} />
      <div style={{ opacity: introOut }}>
        <VibeIntro
          frame={frame - 14}
          dur={90}
          kicker="KINEMATICS · 002"
          title={"无限循环\n行星齿轮"}
          subtitle="PLANETARY GEAR · 10s SEAMLESS LOOP"
          accent={VIBE.violet}
        />
      </div>

      {/* 数据卡 */}
      <div style={{ position: "absolute", left: 72, top: 1140, opacity: cardIn }}>
        <VibeCard
          frame={Math.max(0, frame - 96)}
          dur={108}
          kicker="GEAR TRAIN · TELEMETRY"
          title="太阳轮 24T · 行星轮 14T"
          body={"内齿圈 52T · 4 行星轮等距装配\n传动比 1 + 52/24 ≈ 3.17 · 10 秒一圈闭合"}
          accent={VIBE.cyan}
        />
      </div>

      {/* 字幕 */}
      <VibeSubtitles
        zh="太阳轮驱动四个行星轮，沿固定内齿圈公转"
        en="THE SUN GEAR DRIVES FOUR PLANETS INSIDE A FIXED RING"
        opacity={sub1}
        accent={VIBE.violet}
      />
      <VibeSubtitles
        zh="每转一圈，所有齿位精确回到原点"
        en="ONE REVOLUTION — EVERY TOOTH RETURNS TO PHASE"
        opacity={sub2}
        accent={VIBE.cyan}
      />
    </AbsoluteFill>
  );
};
