import React from "react";
import { AbsoluteFill } from "remotion";
import { C, FONT_SANS, progress, tr } from "./theme";
import { DataStream, Die, HbmStack, StageFloor, StudioLights, ThreeStage, Wafer } from "./three";
import { Callout, HookTitle, SectionTitle, TechLabel } from "./overlays";

type ShotProps = { frame: number; dur: number };

const Shell: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <AbsoluteFill style={{ background: C.bg }}>{children}</AbsoluteFill>
);

/* ---------------------------------- 01 ---------------------------------- */

export const Shot1Hook: React.FC<ShotProps> = ({ frame, dur }) => {
  const push = progress(frame, 0, dur);
  const lit = progress(frame, 14, dur * 0.62);
  return (
    <Shell>
      <ThreeStage
        cam={{
          pos: [1.45 + push * 0.35, 1.32 - push * 0.18, 3.75 - push * 0.75],
          look: [0, 0.08, 0],
          fov: 38,
        }}
      >
        <StudioLights keyIntensity={1.5} rimIntensity={30} />
        <StageFloor y={-0.52} />
        <group rotation={[0.05, -0.42 + push * 0.06, 0.015]}>
          <Die frame={frame} w={3.4} d={2.0} t={0.2} cols={22} rows={12} lit={lit} glow={0.85} />
        </group>
      </ThreeStage>
      <HookTitle frame={frame} dur={dur} zh="每一帧画面，都是几十亿次运算" en="EVERY FRAME · BILLIONS OF OPERATIONS" />
      <TechLabel x={1816} y={92} en="GPU" zh="图形处理器 · 算力核心" align="right" size={22} color={C.cyanHot} opacity={tr(frame, 20, 46, 0, 1)} />
      <div style={{ position: "absolute", left: 96, top: 84, opacity: tr(frame, 12, 38, 0, 0.85), fontFamily: FONT_SANS }}>
        <div style={{ color: C.muted, fontSize: 11, letterSpacing: 4 }}>AI KNOWLEDGE STUDIO · 09</div>
      </div>
    </Shell>
  );
};

/* ---------------------------------- 02 ---------------------------------- */

export const Shot2Chain: React.FC<ShotProps> = ({ frame, dur }) => {
  const push = progress(frame, 0, dur);
  const beam = progress(frame, dur * 0.06, dur * 0.28);
  const rise = progress(frame, dur * 0.3, dur * 0.66);
  const scan = progress(frame, dur * 0.58, dur * 0.9);
  return (
    <Shell>
      <ThreeStage
        cam={{
          pos: [1.0 - push * 0.3, 2.95 - push * 0.4, 3.45 - push * 0.3],
          look: [0, 0.02 + rise * 0.08, 0],
          fov: 41,
        }}
      >
        <StudioLights keyIntensity={2.1} rimColor={C.cyan} rimIntensity={18} />
        <directionalLight position={[0.4, 4.2, 1.2]} intensity={1.1} color="#DCEBFF" />
        <StageFloor y={-0.5} />
        <group rotation={[0, frame * 0.0015, 0]}>
          <Wafer frame={frame} radius={1.72} position={[0, -0.2, 0]} reveal={scan} />
          {/* 光刻光束：一条极细的光轴，避免遮挡主体 */}
          <mesh position={[0, 0.5, 0]}>
            <cylinderGeometry args={[0.006, 0.02, 1.35, 12]} />
            <meshBasicMaterial color={C.cyanHot} transparent opacity={0.1 + beam * 0.28} />
          </mesh>
          <group position={[0, 0.26 + rise * 0.5, 0]} rotation={[0.08, rise * 0.6, 0]}>
            <Die frame={frame} w={1.05} d={1.05} t={0.08} cols={12} rows={12} lit={rise} glow={1.0} accent={C.gold} />
          </group>
        </group>
      </ThreeStage>
      <SectionTitle index="02 / FROM WAFER TO GPU" title="硅片上的图形，最终变成一颗芯片" subtitle="LITHOGRAPHY · ETCH · IMPLANT → TRANSISTORS → DIE" opacity={tr(frame, 8, 30, 0, 1)} />
      <Callout x={1430} y={310} label="光刻 / LITHO" note="上一期：把版图印进光刻胶" opacity={progress(frame, dur * 0.1, dur * 0.2)} />
      <Callout x={1470} y={430} label="刻蚀 / ETCH" note="把图形转进硅材料" opacity={progress(frame, dur * 0.32, dur * 0.42)} />
      <Callout x={1470} y={545} label="注入 / IMPLANT" note="改变导电类型，形成晶体管" opacity={progress(frame, dur * 0.52, dur * 0.62)} color={C.gold} />
      <TechLabel x={1816} y={710} en="ONE WAFER · HUNDREDS OF DIES" zh="一片 300 mm 晶圆，可切出数百颗裸片" align="right" size={17} opacity={tr(frame, dur * 0.6, dur * 0.75, 0, 1)} />
    </Shell>
  );
};

/* ---------------------------------- 03 ---------------------------------- */

export const Shot3Arch: React.FC<ShotProps> = ({ frame, dur }) => {
  const push = progress(frame, 0, dur);
  const lit = progress(frame, 10, dur * 0.7);
  return (
    <Shell>
      <ThreeStage
        cam={{
          pos: [0.15 + push * 0.5, 3.55 - push * 1.0, 3.15 - push * 0.5],
          look: [0.05, 0, 0],
          fov: 41,
        }}
      >
        <StudioLights keyIntensity={2.3} rimIntensity={26} />
        <StageFloor y={-0.5} />
        <group rotation={[0, -0.06 + push * 0.1, 0]}>
          <Die frame={frame} w={4.3} d={2.5} cols={26} rows={16} lit={lit} glow={1.25} />
        </group>
      </ThreeStage>
      <SectionTitle index="03 / PARALLEL BY DESIGN" title="算力来自数量，而不是单核频率" subtitle="STREAMING MULTIPROCESSORS · THOUSANDS OF CORES" opacity={tr(frame, 6, 28, 0, 1)} />
      <TechLabel x={1816} y={206} en="132 SM" zh="流式多处理器阵列" align="right" size={26} color={C.cyanHot} opacity={progress(frame, dur * 0.2, dur * 0.34)} />
      <TechLabel x={1816} y={300} en="16,896" zh="FP32 计算核心" align="right" size={26} color={C.goldHot} opacity={progress(frame, dur * 0.38, dur * 0.52)} />
      <TechLabel x={1816} y={394} en="80 GB HBM3" zh="高带宽显存" align="right" size={26} color={C.cyanHot} opacity={progress(frame, dur * 0.56, dur * 0.7)} />
      <div style={{ position: "absolute", left: 96, bottom: 96, opacity: progress(frame, dur * 0.66, dur * 0.8), color: C.dim, fontSize: 12, letterSpacing: 2, fontFamily: FONT_SANS }}>
        以旗舰数据中心 GPU 为参照 · 不同型号规格不同
      </div>
    </Shell>
  );
};

/* ---------------------------------- 04 ---------------------------------- */

export const Shot4Cores: React.FC<ShotProps> = ({ frame, dur }) => {
  const push = progress(frame, 0, dur);
  const warp = ((frame * 0.011) % 1) * 2.4 - 1.2;
  const tensorPulse = Math.sin(frame * 0.16) * 0.5 + 0.5;
  return (
    <Shell>
      <ThreeStage
        cam={{
          pos: [1.05 - push * 0.25, 1.02 - push * 0.18, 2.55 - push * 0.45],
          look: [0.02, 0.04, 0],
          fov: 33,
        }}
      >
        <StudioLights keyIntensity={1.8} rimColor={C.gold} rimIntensity={18} />
        <StageFloor y={-0.42} size={12} />
        <Die frame={frame} w={1.85} d={1.5} t={0.14} cols={16} rows={14} lit={1} glow={1.0} />
        {/* 张量核心：4 颗金色单元 */}
        {[[-0.5, 0.24], [-0.26, 0.24], [-0.5, 0.0], [-0.26, 0.0]].map(([x, z], index) => (
          <group key={index} position={[x, 0.1, z]}>
            <mesh>
              <boxGeometry args={[0.19, 0.06, 0.19]} />
              <meshStandardMaterial color="#3A2A18" emissive={C.gold} emissiveIntensity={0.06 + tensorPulse * 0.14} metalness={0.94} roughness={0.28} />
            </mesh>
            <mesh position={[0, 0.035, 0]}>
              <boxGeometry args={[0.195, 0.004, 0.195]} />
              <meshBasicMaterial color={C.gold} transparent opacity={0.1 + tensorPulse * 0.2} />
            </mesh>
          </group>
        ))}
        {/* 指令波前横扫 */}
        <mesh position={[warp, 0.13, 0]}>
          <boxGeometry args={[0.014, 0.005, 1.3]} />
          <meshBasicMaterial color={C.cyanHot} transparent opacity={0.4} />
        </mesh>
      </ThreeStage>
      <SectionTitle index="04 / CORES & TENSOR CORES" title="一颗核心做乘法，一万颗核心做矩阵" subtitle="WARP EXECUTION · FUSED MULTIPLY-ADD" opacity={tr(frame, 6, 26, 0, 1)} />
      <Callout x={1545} y={402} label="CUDA CORE" note="通用浮点 / 整数运算" opacity={progress(frame, dur * 0.16, dur * 0.28)} />
      <Callout x={1545} y={500} label="TENSOR CORE" note="乘加融合，一步完成矩阵运算" color={C.gold} opacity={progress(frame, dur * 0.36, dur * 0.48)} />
      <TechLabel x={1816} y={690} en="WARP · 32 THREADS" zh="同一条指令，同时作用于整组线程" align="right" size={17} opacity={tr(frame, dur * 0.58, dur * 0.7, 0, 1)} />
    </Shell>
  );
};

/* ---------------------------------- 05 ---------------------------------- */

export const Shot5Feed: React.FC<ShotProps> = ({ frame, dur }) => {
  const push = progress(frame, 0, dur);
  return (
    <Shell>
      <ThreeStage
        cam={{
          pos: [-2.2 + push * 1.65, 2.05 - push * 0.4, 4.15 - push * 0.45],
          look: [-1.3 + push * 1.6, 0.12, 0],
          fov: 38,
        }}
      >
        <StudioLights keyIntensity={1.9} rimColor={C.cyan} rimIntensity={18} />
        <StageFloor y={-0.44} />
        {/* 中介层 */}
        <mesh position={[0, -0.12, 0]}>
          <boxGeometry args={[4.8, 0.05, 1.9]} />
          <meshStandardMaterial color="#1A2833" metalness={0.94} roughness={0.3} />
        </mesh>
        <mesh position={[0, -0.09, 0]}>
          <boxGeometry args={[4.72, 0.004, 1.82]} />
          <meshStandardMaterial color={C.copper} metalness={0.9} roughness={0.28} transparent opacity={0.32} />
        </mesh>
        {/* HBM 堆栈 */}
        <HbmStack frame={frame} position={[-2.05, 0.0, 0.5]} layers={8} height={1.0} scale={0.88} />
        <HbmStack frame={frame} position={[-2.05, 0.0, -0.5]} layers={8} height={1.0} scale={0.88} />
        <HbmStack frame={frame} position={[-1.3, 0.0, 0.5]} layers={8} height={1.0} scale={0.88} />
        <HbmStack frame={frame} position={[-1.3, 0.0, -0.5]} layers={8} height={1.0} scale={0.88} />
        {/* L2 缓存 */}
        <group position={[-0.05, 0.04, 0]}>
          <mesh>
            <boxGeometry args={[0.5, 0.12, 1.25]} />
            <meshStandardMaterial color="#0A1720" emissive={C.cyan} emissiveIntensity={0.04} metalness={0.9} roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.068, 0]}>
            <boxGeometry args={[0.51, 0.004, 1.25]} />
            <meshBasicMaterial color={C.cyanHot} transparent opacity={0.1 + Math.sin(frame * 0.13) * 0.05} />
          </mesh>
          {Array.from({ length: 9 }, (_, index) => (
            <mesh key={index} position={[0, 0.07, -0.5 + index * 0.125]}>
              <boxGeometry args={[0.5, 0.002, 0.006]} />
              <meshBasicMaterial color={C.cyan} transparent opacity={0.16 + Math.sin(frame * 0.2 + index) * 0.06} />
            </mesh>
          ))}
        </group>
        {/* 计算裸片 */}
        <group position={[1.5, 0.0, 0]}>
          <Die frame={frame} w={1.25} d={1.5} t={0.11} cols={8} rows={10} lit={1} glow={1.0} />
        </group>
        {/* 数据流 */}
        {[0.5, -0.5].map((z, i) => (
          <React.Fragment key={z}>
            <DataStream frame={frame + i * 9} from={[-2.05, 0.75, z]} to={[-0.05, 0.18, z * 0.5]} count={70} spread={0.26} color={C.cyan} speed={0.013} size={0.018} />
            <DataStream frame={frame + i * 9} from={[-1.3, 0.75, z]} to={[-0.05, 0.18, z * 0.5]} count={60} spread={0.24} color={C.cyan} speed={0.015} size={0.018} />
            <DataStream frame={frame + i * 13} from={[0.2, 0.16, z * 0.4]} to={[1.5, 0.12, z * 0.6]} count={80} spread={0.2} color={C.gold} speed={0.016} lift={0.26} size={0.016} />
          </React.Fragment>
        ))}
      </ThreeStage>
      <SectionTitle index="05 / FEEDING THE COMPUTE" title="算得快，还要喂得饱" subtitle="HBM → L2 CACHE → SHARED MEMORY → CORES" opacity={tr(frame, 6, 26, 0, 1)} />
      <TechLabel x={1816} y={250} en="3.35 TB/s" zh="HBM3 带宽 · 旗舰示例" align="right" size={28} color={C.cyanHot} opacity={progress(frame, dur * 0.18, dur * 0.32)} />
      <Callout x={905} y={296} label="L2 CACHE" note="片上缓存，缓和显存延迟" opacity={progress(frame, dur * 0.34, dur * 0.46)} />
      <Callout x={1520} y={520} label="SM" note="数据在这里被真正计算" color={C.gold} opacity={progress(frame, dur * 0.5, dur * 0.62)} />
      <div style={{ position: "absolute", left: 96, bottom: 96, opacity: progress(frame, dur * 0.62, dur * 0.74), color: C.dim, fontSize: 12, letterSpacing: 2, fontFamily: FONT_SANS }}>
        数据通路为示意 · 带宽数值随型号变化
      </div>
    </Shell>
  );
};

/* ---------------------------------- 06 ---------------------------------- */

export const Shot6Chiplet: React.FC<ShotProps> = ({ frame, dur }) => {
  const push = progress(frame, 0, dur);
  const link = Math.sin(frame * 0.12) * 0.5 + 0.5;
  const arc = tr(frame, 0, dur, -0.5, 0.42);
  return (
    <Shell>
      <ThreeStage
        cam={{
          pos: [Math.sin(arc) * 3.0, 1.55 - push * 0.4, Math.cos(arc) * 2.9],
          look: [0, 0.06, 0],
          fov: 40,
        }}
      >
        <StudioLights keyIntensity={2.2} rimColor={C.gold} rimIntensity={24} />
        <StageFloor y={-0.46} />
        <mesh position={[0, -0.14, 0]}>
          <boxGeometry args={[3.7, 0.06, 1.9]} />
          <meshStandardMaterial color="#17242F" metalness={0.94} roughness={0.3} />
        </mesh>
        <mesh position={[0, -0.1, 0]}>
          <boxGeometry args={[3.62, 0.004, 1.82]} />
          <meshStandardMaterial color={C.copper} metalness={0.88} roughness={0.3} transparent opacity={0.34} />
        </mesh>
        <group position={[-0.86, 0, 0]}>
          <Die frame={frame} w={1.5} d={1.5} t={0.11} cols={16} rows={16} lit={1} glow={1.0} />
        </group>
        <group position={[0.86, 0, 0]}>
          <Die frame={frame + 7} w={1.5} d={1.5} t={0.11} cols={16} rows={16} lit={1} glow={1.0} accent={C.ice} />
        </group>
        {/* 片间互连桥 */}
        <mesh position={[0, 0.035, 0]}>
          <boxGeometry args={[0.17, 0.022, 1.05]} />
          <meshStandardMaterial color="#241A0F" emissive={C.gold} emissiveIntensity={0.35 + link * 0.75} metalness={0.92} roughness={0.3} />
        </mesh>
        <mesh position={[0, 0.048, 0]}>
          <boxGeometry args={[0.05, 0.004, 1.05]} />
          <meshBasicMaterial color={C.goldHot} transparent opacity={0.35 + link * 0.4} />
        </mesh>
        <DataStream frame={frame} from={[-0.8, 0.1, 0.35]} to={[0.8, 0.1, 0.35]} count={80} spread={0.1} color={C.goldHot} speed={0.02} lift={0.14} size={0.018} />
        <DataStream frame={frame + 12} from={[0.8, 0.1, -0.35]} to={[-0.8, 0.1, -0.35]} count={80} spread={0.1} color={C.goldHot} speed={0.018} lift={0.14} size={0.018} />
      </ThreeStage>
      <SectionTitle index="06 / DIES INTO ONE" title="一块不够大，就用两块拼起来" subtitle="CHIPLET · RETICLE-LIMITED DIE · DIE-TO-DIE LINK" opacity={tr(frame, 6, 26, 0, 1)} />
      <TechLabel x={1816} y={252} en="2 × DIE" zh="两颗逼近掩模极限的裸片" align="right" size={26} color={C.goldHot} opacity={progress(frame, dur * 0.16, dur * 0.3)} />
      <TechLabel x={1816} y={348} en="10 TB/s" zh="片间互连带宽 · 旗舰示例" align="right" size={26} color={C.goldHot} opacity={progress(frame, dur * 0.4, dur * 0.54)} />
      <Callout x={1520} y={556} label="DIE-TO-DIE" note="封装内互连，功耗远低于走板级总线" color={C.gold} opacity={progress(frame, dur * 0.5, dur * 0.62)} width={110} />
      <div style={{ position: "absolute", left: 96, bottom: 96, opacity: progress(frame, dur * 0.64, dur * 0.76), color: C.dim, fontSize: 12, letterSpacing: 2, fontFamily: FONT_SANS }}>
        互连结构与带宽随架构不同 · 此处为原理示意
      </div>
    </Shell>
  );
};

/* ---------------------------------- 07 ---------------------------------- */

export const Shot7Pinnacle: React.FC<ShotProps> = ({ frame, dur }) => {
  const push = progress(frame, 0, dur);
  const spin = 0.35 + frame * 0.0022;
  const rise = progress(frame, 0, dur * 0.5);
  return (
    <Shell>
      <ThreeStage
        cam={{
          pos: [1.25 + push * 0.6, 1.12 + push * 0.22, 3.6 + push * 0.6],
          look: [0, 0.06, 0],
          fov: 39,
        }}
      >
        <StudioLights keyIntensity={2.0} rimColor={C.gold} rimIntensity={11} />
        <StageFloor y={-0.5} />
        <group rotation={[0.02, spin, 0]}>
          <mesh position={[0, -0.08, 0]}>
            <boxGeometry args={[2.5, 0.09, 1.75]} />
            <meshStandardMaterial color="#15222D" metalness={0.94} roughness={0.28} />
          </mesh>
          <Die frame={frame} w={1.95} d={1.35} t={0.1} cols={24} rows={16} lit={rise} glow={1.15} position={[0, 0.03, 0]} />
          {/* 金属框 */}
          {[[0, 0.09, 0.76, 2.2, 0.03, 0.05], [0, 0.09, -0.76, 2.2, 0.03, 0.05], [-1.08, 0.09, 0, 0.05, 0.03, 1.57], [1.08, 0.09, 0, 0.05, 0.03, 1.57]].map(([x, y, z, w, h, d], i) => (
            <mesh key={i} position={[x, y, z]}>
              <boxGeometry args={[w, h, d]} />
              <meshStandardMaterial color="#1A232C" metalness={0.72} roughness={0.5} />
            </mesh>
          ))}
          {Array.from({ length: 22 }, (_, index) => {
            const side = index % 4;
            const t = (Math.floor(index / 4) / 5.5 - 0.5) * 2;
            const pos: [number, number, number] = side === 0 ? [t, -0.03, 0.94] : side === 1 ? [t, -0.03, -0.94] : side === 2 ? [-1.28, -0.03, t * 0.8] : [1.28, -0.03, t * 0.8];
            return (
              <mesh key={index} position={pos}>
                <boxGeometry args={[0.1, 0.03, 0.1]} />
                <meshStandardMaterial color="#6E5230" metalness={0.9} roughness={0.42} />
              </mesh>
            );
          })}
        </group>
        <DataStream frame={frame} from={[-1.1, 0.1, 0.7]} to={[1.1, 0.12, 0.7]} count={60} spread={0.18} color={C.goldHot} speed={0.009} lift={0.36} size={0.014} />
      </ThreeStage>
      <SectionTitle index="07 / THE PINNACLE" title="从硅片到光刻，从晶体管到并行架构" subtitle="A GPU CONCENTRATES AN ENTIRE INDUSTRY" opacity={tr(frame, 8, 30, 0, 1)} />
      <div style={{ position: "absolute", left: 96, bottom: 150, opacity: progress(frame, dur * 0.5, dur * 0.66), fontFamily: FONT_SANS }}>
        <div style={{ color: C.cyan, fontSize: 13, letterSpacing: 5 }}>NEXT · HBM</div>
        <div style={{ color: C.white, fontSize: 27, letterSpacing: 2, marginTop: 12 }}>下一期：拆开显存，看带宽如何逼近极限</div>
      </div>
    </Shell>
  );
};
