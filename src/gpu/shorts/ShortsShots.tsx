import React from "react";
import { AbsoluteFill } from "remotion";
import { C, FONT_MONO, FONT_SANS, SH, SW, progress, tr } from "../cinematic/theme";
import { DataStream, Die, HbmStack, StageFloor, StudioLights, ThreeStage, Wafer } from "../cinematic/three";
import { VCallout, VChapter, VStat, VTitle } from "./ShortsOverlays";

type ShotProps = { frame: number; dur: number };
const SIZE = { width: SW, height: SH };

const Shell: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <AbsoluteFill style={{ background: C.bg }}>{children}</AbsoluteFill>
);

export const S1Hook: React.FC<ShotProps> = ({ frame, dur }) => {
  const push = progress(frame, 0, dur);
  const lit = progress(frame, 12, dur * 0.6);
  const titleIn = tr(frame, 10, 40, 0, 1);
  return (
    <Shell>
      <ThreeStage {...SIZE} cam={{ pos: [0.6 + push * 0.35, 1.5 - push * 0.1, 6.05 - push * 0.65], look: [0, 0.16, 0], fov: 42 }}>
        <StudioLights keyIntensity={1.9} rimIntensity={26} />
        <StageFloor y={-0.5} />
        <group rotation={[0.05, -0.46 + push * 0.06, 0.015]}>
          <Die frame={frame} w={3.4} d={2.0} t={0.2} cols={22} rows={12} lit={lit} glow={0.9} />
        </group>
      </ThreeStage>
      <div style={{ position: "absolute", left: 72, top: 210, width: 940, opacity: titleIn, fontFamily: FONT_SANS, pointerEvents: "none" }}>
        <div style={{ color: C.cyan, fontSize: 15, letterSpacing: 6, fontFamily: FONT_MONO }}>EP.09 · GPU</div>
        <div style={{ color: C.white, fontSize: 78, lineHeight: 1.22, fontWeight: 700, marginTop: 26, letterSpacing: 1, textShadow: "0 6px 40px rgba(0,0,0,0.85)" }}>
          每一帧画面
          <br />
          都是几十亿次运算
        </div>
        <div style={{ color: C.muted, fontSize: 17, letterSpacing: 2.4, marginTop: 24 }}>EVERY FRAME · BILLIONS OF OPERATIONS</div>
      </div>
      <div style={{ position: "absolute", left: 72, top: 1310, opacity: tr(frame, 26, 50, 0, 1), fontFamily: FONT_SANS }}>
        <div style={{ color: C.cyanHot, fontFamily: FONT_MONO, fontSize: 26, letterSpacing: 2 }}>GPU</div>
        <div style={{ color: C.muted, fontSize: 15, letterSpacing: 1.6, marginTop: 8 }}>图形处理器 · 屏幕背后的算力核心</div>
      </div>
    </Shell>
  );
};

export const S2Chain: React.FC<ShotProps> = ({ frame, dur }) => {
  const push = progress(frame, 0, dur);
  const beam = progress(frame, dur * 0.06, dur * 0.26);
  const rise = progress(frame, dur * 0.3, dur * 0.64);
  const scan = progress(frame, dur * 0.12, dur * 0.58);
  return (
    <Shell>
      <ThreeStage {...SIZE} cam={{ pos: [0.75 - push * 0.2, 3.4 - push * 0.4, 4.15 - push * 0.3], look: [0, -0.42, 0], fov: 45 }}>
        <StudioLights keyIntensity={2.1} rimColor={C.cyan} rimIntensity={16} />
        <directionalLight position={[0.4, 4.2, 1.2]} intensity={1.5} color="#DCEBFF" />
        <pointLight position={[0, 3.4, 1.4]} intensity={16} color="#CFE6FF" distance={10} />
        <StageFloor y={-0.5} />
        <group rotation={[0, frame * 0.0015, 0]}>
          <Wafer frame={frame} radius={1.95} position={[0, -0.26, 0]} reveal={scan} />
          <mesh position={[0, 0.52, 0]}>
            <cylinderGeometry args={[0.006, 0.02, 1.3, 12]} />
            <meshBasicMaterial color={C.cyanHot} transparent opacity={0.1 + beam * 0.28} />
          </mesh>
          <group position={[0, 0.26 + rise * 0.46, 0]} rotation={[0.08, rise * 0.6, 0]}>
            <Die frame={frame} w={1.0} d={1.0} t={0.08} cols={12} rows={12} lit={rise} glow={1.0} accent={C.gold} />
          </group>
        </group>
      </ThreeStage>
      <VTitle index="02 / FROM WAFER TO GPU" title="硅片上的图形，最终变成一颗芯片" subtitle="LITHO · ETCH · IMPLANT → TRANSISTORS" opacity={tr(frame, 8, 30, 0, 1)} />
      {[
        { label: "光刻", note: "把版图印进光刻胶", at: 0.1 },
        { label: "刻蚀", note: "把图形转进硅材料", at: 0.34 },
        { label: "注入", note: "改变导电类型，形成晶体管", at: 0.56 },
      ].map((step, index) => (
        <div key={step.label} style={{ position: "absolute", left: 72, top: 470 + index * 96, opacity: progress(frame, dur * step.at, dur * (step.at + 0.1)), fontFamily: FONT_SANS, display: "flex", alignItems: "baseline", gap: 16 }}>
          <span style={{ color: C.cyan, fontSize: 14, letterSpacing: 3, fontFamily: FONT_MONO, width: 40 }}>0{index + 1}</span>
          <div>
            <div style={{ color: C.white, fontSize: 26, letterSpacing: 2 }}>{step.label}</div>
            <div style={{ color: C.muted, fontSize: 14, letterSpacing: 1, marginTop: 5 }}>{step.note}</div>
          </div>
        </div>
      ))}
      <div style={{ position: "absolute", left: 72, top: 1300, opacity: tr(frame, dur * 0.62, dur * 0.76, 0, 1), color: C.muted, fontSize: 14, letterSpacing: 1.4, fontFamily: FONT_SANS }}>
        一片 300 mm 晶圆，可切出数百颗裸片
      </div>
    </Shell>
  );
};

export const S3Arch: React.FC<ShotProps> = ({ frame, dur }) => {
  const push = progress(frame, 0, dur);
  const lit = progress(frame, 10, dur * 0.7);
  return (
    <Shell>
      <ThreeStage {...SIZE} cam={{ pos: [0.3 + push * 0.3, 4.9 - push * 1.1, 3.9 - push * 0.4], look: [0, 0, 0], fov: 48 }}>
        <StudioLights keyIntensity={2.2} rimIntensity={24} />
        <StageFloor y={-0.5} />
        <group rotation={[0, -0.06 + push * 0.12, 0]}>
          <Die frame={frame} w={4.3} d={2.5} cols={26} rows={16} lit={lit} glow={1.15} />
        </group>
      </ThreeStage>
      <div style={{ position: "absolute", left: 0, top: 404, width: 620, height: 400, background: "radial-gradient(ellipse at 26% 46%, rgba(2,6,10,0.9) 0%, rgba(2,6,10,0.66) 56%, transparent 80%)", pointerEvents: "none" }} />
      <VTitle index="03 / PARALLEL BY DESIGN" title="算力来自数量，而不是单核频率" subtitle="STREAMING MULTIPROCESSORS · THOUSANDS OF CORES" opacity={tr(frame, 6, 28, 0, 1)} />
      <VStat y={462} value="132 SM" note="流式多处理器阵列" opacity={progress(frame, dur * 0.2, dur * 0.32)} />
      <VStat y={560} value="16,896" note="FP32 计算核心" color={C.goldHot} opacity={progress(frame, dur * 0.38, dur * 0.5)} />
      <VStat y={658} value="80 GB HBM3" note="高带宽显存" opacity={progress(frame, dur * 0.56, dur * 0.68)} />
      <div style={{ position: "absolute", left: 72, top: 1300, opacity: progress(frame, dur * 0.66, dur * 0.8), color: C.dim, fontSize: 13, letterSpacing: 1.4, fontFamily: FONT_SANS }}>
        以旗舰数据中心 GPU 为参照 · 不同型号规格不同
      </div>
    </Shell>
  );
};

export const S4Cores: React.FC<ShotProps> = ({ frame, dur }) => {
  const push = progress(frame, 0, dur);
  const warp = ((frame * 0.011) % 1) * 2.4 - 1.2;
  const pulse = Math.sin(frame * 0.16) * 0.5 + 0.5;
  return (
    <Shell>
      <ThreeStage {...SIZE} cam={{ pos: [1.0 - push * 0.2, 1.2 - push * 0.1, 3.45 - push * 0.3], look: [0.02, 0.08, 0], fov: 36 }}>
        <StudioLights keyIntensity={1.9} rimColor={C.gold} rimIntensity={16} />
        <StageFloor y={-0.42} size={12} />
        <Die frame={frame} w={1.85} d={1.5} t={0.14} cols={16} rows={14} lit={1} glow={1.0} />
        {[[-0.5, 0.24], [-0.26, 0.24], [-0.5, 0.0], [-0.26, 0.0]].map(([x, z], index) => (
          <group key={index} position={[x, 0.1, z]}>
            <mesh>
              <boxGeometry args={[0.19, 0.06, 0.19]} />
              <meshStandardMaterial color="#3A2A18" emissive={C.gold} emissiveIntensity={0.06 + pulse * 0.14} metalness={0.94} roughness={0.28} />
            </mesh>
            <mesh position={[0, 0.035, 0]}>
              <boxGeometry args={[0.195, 0.004, 0.195]} />
              <meshBasicMaterial color={C.gold} transparent opacity={0.1 + pulse * 0.2} />
            </mesh>
          </group>
        ))}
        <mesh position={[warp, 0.13, 0]}>
          <boxGeometry args={[0.01, 0.004, 1.05]} />
          <meshBasicMaterial color={C.cyanHot} transparent opacity={0.16} />
        </mesh>
      </ThreeStage>
      <VTitle index="04 / CORES & TENSOR CORES" title="一颗核心做乘法，一万颗核心做矩阵" subtitle="WARP EXECUTION · FUSED MULTIPLY-ADD" opacity={tr(frame, 6, 26, 0, 1)} />
      <VCallout x={72} y={1150} label="CUDA CORE" note="通用浮点 / 整数运算" opacity={progress(frame, dur * 0.16, dur * 0.28)} />
      <VCallout x={72} y={1268} label="TENSOR CORE" note="乘加融合，一步完成矩阵运算" color={C.gold} opacity={progress(frame, dur * 0.36, dur * 0.48)} />
      <div style={{ position: "absolute", left: 72, top: 1400, opacity: tr(frame, dur * 0.6, dur * 0.72, 0, 1), fontFamily: FONT_SANS }}>
        <div style={{ color: C.cyanHot, fontFamily: FONT_MONO, fontSize: 22, letterSpacing: 2 }}>WARP · 32 THREADS</div>
        <div style={{ color: C.muted, fontSize: 14, letterSpacing: 1.2, marginTop: 8 }}>同一条指令，同时作用于整组线程</div>
      </div>
    </Shell>
  );
};

export const S5Feed: React.FC<ShotProps> = ({ frame, dur }) => {
  const push = progress(frame, 0, dur);
  return (
    <Shell>
      <ThreeStage {...SIZE} cam={{ pos: [-2.0 + push * 1.4, 3.0 - push * 0.5, 5.6 - push * 0.6], look: [-1.0 + push * 1.3, 0.08, 0], fov: 46 }}>
        <StudioLights keyIntensity={1.9} rimColor={C.cyan} rimIntensity={16} />
        <StageFloor y={-0.44} />
        <mesh position={[0, -0.12, 0]}>
          <boxGeometry args={[4.8, 0.05, 1.9]} />
          <meshStandardMaterial color="#1A2833" metalness={0.94} roughness={0.3} />
        </mesh>
        <mesh position={[0, -0.09, 0]}>
          <boxGeometry args={[4.72, 0.004, 1.82]} />
          <meshStandardMaterial color={C.copper} metalness={0.9} roughness={0.28} transparent opacity={0.32} />
        </mesh>
        <HbmStack frame={frame} position={[-2.05, 0.0, 0.5]} layers={8} height={1.0} scale={0.88} />
        <HbmStack frame={frame} position={[-2.05, 0.0, -0.5]} layers={8} height={1.0} scale={0.88} />
        <HbmStack frame={frame} position={[-1.3, 0.0, 0.5]} layers={8} height={1.0} scale={0.88} />
        <HbmStack frame={frame} position={[-1.3, 0.0, -0.5]} layers={8} height={1.0} scale={0.88} />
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
        <group position={[1.5, 0, 0]}>
          <Die frame={frame} w={1.25} d={1.5} t={0.11} cols={8} rows={10} lit={1} glow={1.0} />
        </group>
        {[0.5, -0.5].map((z, i) => (
          <React.Fragment key={z}>
            <DataStream frame={frame + i * 9} from={[-2.05, 0.75, z]} to={[-0.05, 0.18, z * 0.5]} count={70} spread={0.26} color={C.cyan} speed={0.013} size={0.018} />
            <DataStream frame={frame + i * 9} from={[-1.3, 0.75, z]} to={[-0.05, 0.18, z * 0.5]} count={60} spread={0.24} color={C.cyan} speed={0.015} size={0.018} />
            <DataStream frame={frame + i * 13} from={[0.2, 0.16, z * 0.4]} to={[1.5, 0.12, z * 0.6]} count={80} spread={0.2} color={C.gold} speed={0.016} lift={0.26} size={0.016} />
          </React.Fragment>
        ))}
      </ThreeStage>
      <div style={{ position: "absolute", left: 0, top: 404, width: 620, height: 400, background: "radial-gradient(ellipse at 26% 46%, rgba(2,6,10,0.9) 0%, rgba(2,6,10,0.66) 56%, transparent 80%)", pointerEvents: "none" }} />
      <VTitle index="05 / FEEDING THE COMPUTE" title="算得快，还要喂得饱" subtitle="HBM → L2 → SHARED MEMORY → CORES" opacity={tr(frame, 6, 26, 0, 1)} />
      <VStat y={470} value="3.35 TB/s" note="HBM3 带宽 · 旗舰示例" opacity={progress(frame, dur * 0.18, dur * 0.3)} />
      <VCallout x={72} y={1120} label="L2 CACHE" note="片上缓存，缓和显存延迟" opacity={progress(frame, dur * 0.34, dur * 0.46)} />
      <VCallout x={72} y={1240} label="SM" note="数据在这里被真正计算" color={C.gold} opacity={progress(frame, dur * 0.5, dur * 0.62)} />
      <div style={{ position: "absolute", left: 72, top: 1380, opacity: progress(frame, dur * 0.64, dur * 0.76), color: C.dim, fontSize: 13, letterSpacing: 1.3, fontFamily: FONT_SANS }}>
        数据通路为示意 · 带宽数值随型号变化
      </div>
    </Shell>
  );
};

export const S6Chiplet: React.FC<ShotProps> = ({ frame, dur }) => {
  const push = progress(frame, 0, dur);
  const link = Math.sin(frame * 0.12) * 0.5 + 0.5;
  const arc = tr(frame, 0, dur, -0.55, 0.45);
  return (
    <Shell>
      <ThreeStage {...SIZE} cam={{ pos: [Math.sin(arc) * 4.1, 2.5 - push * 0.4, Math.cos(arc) * 3.9], look: [0, 0.06, 0], fov: 46 }}>
        <StudioLights keyIntensity={2.1} rimColor={C.gold} rimIntensity={20} />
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
      <div style={{ position: "absolute", left: 0, top: 404, width: 620, height: 400, background: "radial-gradient(ellipse at 26% 46%, rgba(2,6,10,0.9) 0%, rgba(2,6,10,0.66) 56%, transparent 80%)", pointerEvents: "none" }} />
      <VTitle index="06 / DIES INTO ONE" title="一块不够大，就用两块拼起来" subtitle="CHIPLET · RETICLE-LIMITED DIE" opacity={tr(frame, 6, 26, 0, 1)} />
      <VStat y={474} value="2 × DIE" note="两颗逼近掩模极限的裸片" color={C.goldHot} opacity={progress(frame, dur * 0.16, dur * 0.3)} />
      <VStat y={590} value="10 TB/s" note="片间互连带宽 · 旗舰示例" color={C.goldHot} opacity={progress(frame, dur * 0.4, dur * 0.54)} />
      <VCallout x={72} y={1240} label="DIE-TO-DIE" note="封装内互连，功耗远低于板级总线" color={C.gold} opacity={progress(frame, dur * 0.52, dur * 0.64)} />
      <div style={{ position: "absolute", left: 72, top: 1380, opacity: progress(frame, dur * 0.66, dur * 0.78), color: C.dim, fontSize: 13, letterSpacing: 1.3, fontFamily: FONT_SANS }}>
        互连结构与带宽随架构不同 · 此处为原理示意
      </div>
    </Shell>
  );
};

export const S7Pinnacle: React.FC<ShotProps> = ({ frame, dur }) => {
  const push = progress(frame, 0, dur);
  const spin = 0.35 + frame * 0.0022;
  const rise = progress(frame, 0, dur * 0.5);
  return (
    <Shell>
      <ThreeStage {...SIZE} cam={{ pos: [1.35 + push * 0.5, 1.55 + push * 0.2, 4.5 + push * 0.5], look: [0, 0.06, 0], fov: 42 }}>
        <StudioLights keyIntensity={2.0} rimColor={C.gold} rimIntensity={10} />
        <StageFloor y={-0.5} />
        <group rotation={[0.02, spin, 0]}>
          <mesh position={[0, -0.08, 0]}>
            <boxGeometry args={[2.5, 0.09, 1.75]} />
            <meshStandardMaterial color="#15222D" metalness={0.94} roughness={0.28} />
          </mesh>
          <Die frame={frame} w={1.95} d={1.35} t={0.1} cols={24} rows={16} lit={rise} glow={1.1} position={[0, 0.03, 0]} />
          {[[0, 0.09, 0.76, 2.2, 0.03, 0.05], [0, 0.09, -0.76, 2.2, 0.03, 0.05], [-1.08, 0.09, 0, 0.05, 0.03, 1.57], [1.08, 0.09, 0, 0.05, 0.03, 1.57]].map(([x, y, z, w, h, d], i) => (
            <mesh key={i} position={[x, y, z]}>
              <boxGeometry args={[w, h, d]} />
              <meshStandardMaterial color="#1A232C" metalness={0.72} roughness={0.5} />
            </mesh>
          ))}
        </group>
        <DataStream frame={frame} from={[-1.1, 0.1, 0.7]} to={[1.1, 0.12, 0.7]} count={60} spread={0.18} color={C.goldHot} speed={0.009} lift={0.36} size={0.014} />
      </ThreeStage>
      <VTitle index="07 / THE PINNACLE" title="从硅片到光刻，从晶体管到并行架构" subtitle="A GPU CONCENTRATES AN ENTIRE INDUSTRY" opacity={tr(frame, 8, 30, 0, 1)} />
      <div style={{ position: "absolute", left: 72, top: 1180, opacity: progress(frame, dur * 0.46, dur * 0.62), fontFamily: FONT_SANS }}>
        <div style={{ color: C.cyan, fontSize: 15, letterSpacing: 6, fontFamily: FONT_MONO }}>NEXT · HBM</div>
        <div style={{ color: C.white, fontSize: 34, lineHeight: 1.4, letterSpacing: 1.4, marginTop: 16, width: 820 }}>下一期：拆开显存，看带宽如何逼近极限</div>
      </div>
    </Shell>
  );
};

export { VChapter };
