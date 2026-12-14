import React from "react";
import { AbsoluteFill } from "remotion";
import { SectionTitle } from "./primitives";
import { Arrow, C, Camera, CornerShade, FONT_SANS, Stage, TechLabel, mulberry32, progress, tr, useSafeId } from "./theme";

const MaterialStack: React.FC<{ id: string; x?: number; y?: number; width?: number }> = ({ id, x = 330, y = 450, width = 1260 }) => (
  <g>
    <defs>
      <linearGradient id={`${id}-silicon`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#314458" />
        <stop offset="12%" stopColor="#1E2E40" />
        <stop offset="100%" stopColor="#09111C" />
      </linearGradient>
      <linearGradient id={`${id}-film`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#3B4E63" />
        <stop offset="45%" stopColor="#8293A3" />
        <stop offset="100%" stopColor="#27394D" />
      </linearGradient>
      <linearGradient id={`${id}-resist`} x1="0" y1="0" x2="1" y2="0.4">
        <stop offset="0%" stopColor="#5E431A" />
        <stop offset="24%" stopColor="#D0A34D" />
        <stop offset="48%" stopColor="#A27B32" />
        <stop offset="78%" stopColor="#D6AE5A" />
        <stop offset="100%" stopColor="#503918" />
      </linearGradient>
    </defs>
    <ellipse cx={x + width / 2} cy={y + 212} rx={width * 0.56} ry="54" fill="#000" opacity="0.55" filter="blur(22px)" />
    <rect x={x} y={y} width={width} height="190" fill={`url(#${id}-silicon)`} stroke="#5A718D" strokeOpacity="0.26" />
    <rect x={x} y={y - 18} width={width} height="18" fill={`url(#${id}-film)`} />
    <line x1={x} y1={y - 18} x2={x + width} y2={y - 18} stroke="#D2E0EF" strokeOpacity="0.54" />
    <text x={x + 18} y={y + 162} fill="#7E92A9" fontSize="12" letterSpacing="3" fontFamily={FONT_SANS}>SILICON / THIN FILM</text>
  </g>
);

const ResistRect: React.FC<{ id: string; x: number; y: number; width: number; height: number; opacity?: number }> = ({ id, x, y, width, height, opacity = 1 }) => (
  <g opacity={opacity}>
    <rect x={x} y={y} width={width} height={height} fill={`url(#${id}-resist)`} />
    <line x1={x} y1={y} x2={x + width} y2={y} stroke="#FFE1A0" strokeOpacity="0.55" />
    <line x1={x} y1={y} x2={x} y2={y + height} stroke="#F2C96F" strokeOpacity="0.30" />
  </g>
);

const ExposureMolecules: React.FC<{ frame: number; active: number; bake: number }> = ({ frame, active, bake }) => {
  const molecules = React.useMemo(() => {
    const rng = mulberry32(1937);
    const windows = [[500, 680], [850, 1030], [1180, 1360]];
    return windows.flatMap(([a, b], w) => Array.from({ length: 16 }, (_, i) => ({
      x: a + 14 + rng() * (b - a - 28),
      y: 314 + rng() * 102,
      r: 1.5 + rng() * 2.5,
      phase: rng() * Math.PI * 2,
      key: `${w}-${i}`,
    })));
  }, []);
  return (
    <g opacity={active}>
      {molecules.map((m) => (
        <g key={m.key} transform={`translate(${Math.sin(frame / 25 + m.phase) * bake * 6} ${Math.cos(frame / 31 + m.phase) * bake * 5})`}>
          <circle cx={m.x} cy={m.y} r={m.r + bake * 1.2} fill={bake > 0.45 ? C.duvHot : C.gold} opacity={0.28 + bake * 0.5} />
          <path d={`M ${m.x - 8} ${m.y} L ${m.x + 8} ${m.y + Math.sin(m.phase) * 6}`} stroke={C.duv} strokeOpacity={0.16 + bake * 0.24} />
        </g>
      ))}
    </g>
  );
};

export const Shot7Latent: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const id = useSafeId("latent");
  const expose = tr(frame, 16, dur * 0.26, 0, 1);
  const bake = progress(frame, dur * 0.28, dur * 0.58);
  const maskOpacity = 1 - progress(frame, dur * 0.24, dur * 0.36);
  const windows = [[500, 680], [850, 1030], [1180, 1360]];
  const blocks = [[330, 500], [680, 850], [1030, 1180], [1360, 1590]];
  return (
    <AbsoluteFill style={{ background: C.bg }}>
      <Stage keyColor={bake > 0.45 ? "213,148,77" : "117,140,255"} keyX={52} keyY={42} strength={0.15} />
      <Camera scale={tr(frame, 0, dur, 1.035, 1.085)} y={tr(frame, 0, dur, 16, -10)}>
        <svg viewBox="0 0 1920 823" width="100%" height="100%">
          <defs>
            <linearGradient id={`${id}-exposed`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#C1CAFF" stopOpacity={0.34 + bake * 0.22} />
              <stop offset="55%" stopColor="#7D86D9" stopOpacity={0.24 + bake * 0.2} />
              <stop offset="100%" stopColor="#725538" stopOpacity="0.18" />
            </linearGradient>
            <radialGradient id={`${id}-heat`}><stop offset="0%" stopColor="#F6A756" stopOpacity="0.24" /><stop offset="100%" stopColor="#F6A756" stopOpacity="0" /></radialGradient>
            <filter id={`${id}-glow`}><feGaussianBlur stdDeviation="14" /></filter>
          </defs>

          <g opacity={maskOpacity}>
            <rect x="330" y="176" width="1260" height="50" rx="4" fill="#89A6C8" fillOpacity="0.10" stroke="#C4D8F1" strokeOpacity="0.42" />
            {blocks.map(([a, b]) => <rect key={a} x={a} y="182" width={b - a} height="38" fill="#10141B" stroke="#788494" strokeOpacity="0.25" />)}
            {windows.map(([a, b]) => (
              <g key={a} opacity={expose}>
                <polygon points={`${a},226 ${b},226 ${b + 20},300 ${a - 20},300`} fill={C.duv} opacity="0.12" filter={`url(#${id}-glow)`} />
                {[0.2, 0.5, 0.8].map((t, j) => <line key={t} x1={a + (b - a) * t} y1="226" x2={a + (b - a) * t} y2="300" stroke={j === 1 ? C.duvHot : C.duv} strokeWidth={j === 1 ? 2 : 1.2} strokeOpacity="0.72" />)}
              </g>
            ))}
          </g>

          <MaterialStack id={id} />
          {blocks.map(([a, b]) => <ResistRect key={a} id={id} x={a} y={300} width={b - a} height={132} />)}
          {windows.map(([a, b]) => (
            <g key={a} opacity={expose}>
              <rect x={a} y="300" width={b - a} height="132" fill={`url(#${id}-exposed)`} stroke={C.duv} strokeOpacity={0.18 + bake * 0.32} />
              <line x1={a} y1="300" x2={b} y2="300" stroke="#E2E6FF" strokeOpacity="0.42" />
            </g>
          ))}
          <ExposureMolecules frame={frame} active={expose} bake={bake} />

          <g opacity={bake}>
            <ellipse cx="960" cy="616" rx="760" ry="190" fill={`url(#${id}-heat)`} filter="blur(28px)" />
            <rect x="270" y="650" width="1380" height="48" rx="12" fill="#2C241D" stroke="#B18754" strokeOpacity="0.35" />
            {[0, 1, 2, 3, 4, 5].map((i) => <path key={i} d={`M ${410 + i * 220} 674 q 35 -24 70 0 t 70 0`} fill="none" stroke="#EAA056" strokeOpacity={0.28 + 0.12 * Math.sin(frame / 10 + i)} strokeWidth="3" />)}
          </g>
        </svg>
      </Camera>

      <SectionTitle index="07 / LATENT IMAGE" title="光先改变化学性质，而不是立刻刻出沟槽" subtitle="POSITIVE-TONE RESIST · EXPOSURE → POST-EXPOSURE BAKE" />
      <div style={{ position: "absolute", left: 104, top: 316, width: 250, fontFamily: FONT_SANS, opacity: progress(frame, dur * 0.18, dur * 0.30) }}>
        <div style={{ color: C.duvHot, fontSize: 30, letterSpacing: 2 }}>曝光 ≠ 刻蚀</div>
        <div style={{ width: 54, height: 1, background: C.duv, margin: "22px 0", opacity: 0.6 }} />
        <div style={{ color: C.muted, fontSize: 17, lineHeight: 1.9, letterSpacing: 1.2 }}>
          正性胶的曝光区域<br />在后烘后更易溶解。<br />硅片此刻仍保持完整。
        </div>
      </div>
      <TechLabel x={1790} y={94} en={bake > 0.30 ? "Post-exposure bake" : "Exposure"} zh={bake > 0.30 ? "化学变化继续，潜影稳定" : "曝光区发生化学变化"} align="right" size={18} />
      <CornerShade />
    </AbsoluteFill>
  );
};

const MetrologyInset: React.FC<{ opacity: number; frame: number }> = ({ opacity, frame }) => (
  <div style={{ position: "absolute", right: 104, top: 170, width: 330, opacity, fontFamily: FONT_SANS }}>
    <div style={{ color: C.muted, fontSize: 12, letterSpacing: 4 }}>METROLOGY & INSPECTION</div>
    <svg viewBox="0 0 330 190" width="330" height="190" style={{ marginTop: 12 }}>
      <rect x="8" y="8" width="314" height="174" rx="8" fill="#07101B" stroke="#536C8C" strokeOpacity="0.38" />
      <circle cx="120" cy="88" r="50" fill="none" stroke={C.duv} strokeOpacity="0.5" />
      <circle cx="120" cy="88" r="30" fill="none" stroke={C.duv} strokeOpacity="0.32" />
      <path d="M 54 88 H 186 M 120 22 V 154" stroke={C.duv} strokeOpacity="0.52" />
      <g transform={`translate(${Math.sin(frame / 40) * 1.2} 0)`}>
        <circle cx="120" cy="88" r="39" fill="none" stroke={C.gold} strokeOpacity="0.45" strokeDasharray="4 5" />
        <path d="M 72 88 H 168 M 120 40 V 136" stroke={C.gold} strokeOpacity="0.55" />
      </g>
      <text x="212" y="72" fill={C.white} fontSize="14" letterSpacing="2">OVERLAY</text>
      <text x="212" y="98" fill={C.muted} fontSize="12" letterSpacing="1">层层套刻检测</text>
      <text x="212" y="134" fill={C.gold} fontSize="12" letterSpacing="2">CD / LINEWIDTH</text>
    </svg>
  </div>
);

export const Shot8Develop: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const id = useSafeId("develop");
  const develop = progress(frame, dur * 0.16, dur * 0.58);
  const rinse = 1 - progress(frame, dur * 0.58, dur * 0.70);
  const inspect = progress(frame, dur * 0.64, dur * 0.77);
  const windows = [[500, 680], [850, 1030], [1180, 1360]];
  const blocks = [[330, 500], [680, 850], [1030, 1180], [1360, 1590]];
  const particles = React.useMemo(() => {
    const rng = mulberry32(8808);
    const resistWindows = [[500, 680], [850, 1030], [1180, 1360]];
    return resistWindows.flatMap(([a, b], w) => Array.from({ length: 12 }, (_, i) => ({
      x: a + rng() * (b - a),
      phase: rng(),
      drift: (rng() - 0.5) * 90,
      r: 1.5 + rng() * 3,
      key: `${w}-${i}`,
    })));
  }, []);
  return (
    <AbsoluteFill style={{ background: C.bg }}>
      <Stage keyColor="92,170,199" keyX={52} keyY={34} strength={0.14} />
      <Camera scale={tr(frame, 0, dur, 1.02, 1.09)} origin="52% 52%">
        <svg viewBox="0 0 1920 823" width="100%" height="100%">
          <defs>
            <linearGradient id={`${id}-liquid`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#B8F1FF" stopOpacity="0.35" /><stop offset="100%" stopColor="#5EB3C9" stopOpacity="0.04" /></linearGradient>
            <filter id={`${id}-glow`}><feGaussianBlur stdDeviation="10" /></filter>
          </defs>

          <g opacity={rinse}>
            <path d="M 400 150 H 1520 L 1470 190 H 450 Z" fill="#263C50" stroke="#94C4D8" strokeOpacity="0.35" />
            {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => <path key={i} d={`M ${480 + i * 120} 190 L ${470 + i * 120} 286`} stroke="#9CE4F4" strokeOpacity={0.22 + (i % 3) * 0.08} strokeWidth="3" strokeDasharray="4 6" strokeDashoffset={-frame * 3} />)}
            <rect x="380" y="190" width="1160" height="102" fill={`url(#${id}-liquid)`} opacity="0.18" filter={`url(#${id}-glow)`} />
          </g>

          <MaterialStack id={id} />
          {blocks.map(([a, b]) => <ResistRect key={a} id={id} x={a} y={300} width={b - a} height={132} />)}
          {windows.map(([a, b]) => {
            const remaining = 132 * (1 - develop);
            return (
              <g key={a}>
                {remaining > 0.2 ? <rect x={a} y={300 + 132 * develop} width={b - a} height={remaining} fill={`url(#${id}-resist)`} opacity={0.42 + (1 - develop) * 0.35} /> : null}
                <rect x={a} y="300" width={b - a} height={132 * develop} fill={C.cyan} opacity={0.035 * rinse} />
                <line x1={a} y1="432" x2={a} y2="300" stroke="#EBCB86" strokeOpacity={develop * 0.32} />
                <line x1={b} y1="432" x2={b} y2="300" stroke="#EBCB86" strokeOpacity={develop * 0.32} />
              </g>
            );
          })}
          <line x1="330" y1="300" x2="1590" y2="300" stroke="#FFE1A0" strokeOpacity={(1 - develop) * 0.28} />

          {particles.map((p) => {
            const t = (frame * 0.011 + p.phase) % 1;
            return <circle key={p.key} cx={p.x + p.drift * t} cy={410 - t * 190} r={p.r} fill={t > 0.5 ? C.cyan : C.gold} opacity={rinse * develop * Math.sin(t * Math.PI) * 0.55} />;
          })}

          <g opacity={inspect}>
            <Arrow x1={688} y1={278} x2={842} y2={278} color={C.white} width={1.2} />
            <Arrow x1={842} y1={288} x2={688} y2={288} color={C.white} width={1.2} />
            <line x1="688" y1="268" x2="688" y2="310" stroke={C.white} strokeOpacity="0.55" />
            <line x1="842" y1="268" x2="842" y2="310" stroke={C.white} strokeOpacity="0.55" />
            <rect x="726" y="240" width="80" height="28" fill="#050A11" opacity="0.9" />
            <text x="766" y="260" fill={C.white} fontSize="14" letterSpacing="3" textAnchor="middle" fontFamily={FONT_SANS}>CD</text>
            <path d="M 1490 444 H 1660" stroke={C.cyan} strokeOpacity="0.5" />
            <text x="1668" y="450" fill={C.cyan} fontSize="12" letterSpacing="2" fontFamily={FONT_SANS}>OPEN</text>
          </g>
        </svg>
      </Camera>
      <SectionTitle index="08 / DEVELOPMENT" title="显影，把化学潜影变成真实的胶膜图形" subtitle="SELECTIVE DISSOLUTION · POSITIVE EXPOSED REGIONS ARE REMOVED" />
      <div style={{ position: "absolute", left: 104, top: 330, width: 250, fontFamily: FONT_SANS, opacity: progress(frame, dur * 0.28, dur * 0.40) }}>
        <div style={{ color: C.cyan, fontSize: 13, letterSpacing: 4 }}>POSITIVE TONE</div>
        <div style={{ color: C.white, fontSize: 25, lineHeight: 1.6, letterSpacing: 2, marginTop: 16 }}>曝光区溶解<br />未曝光区保留</div>
        <div style={{ color: C.muted, fontSize: 16, lineHeight: 1.8, marginTop: 18 }}>得到的不是最终电路，<br />而是一层有选择性的保护模版。</div>
      </div>
      <MetrologyInset opacity={inspect} frame={frame} />
      <TechLabel x={1790} y={94} en={inspect > 0.4 ? "Critical dimension + overlay" : "Developer"} zh={inspect > 0.4 ? "显影后测量线宽，检查套刻精度" : "正性胶曝光区被选择性溶解"} align="right" size={17} opacity={0.68} />
      <CornerShade />
    </AbsoluteFill>
  );
};

const TransferPanel: React.FC<{
  frame: number;
  dur: number;
  mode: "etch" | "implant";
  x: number;
}> = ({ frame, dur, mode, x }) => {
  const id = useSafeId(`transfer-${mode}`);
  const transfer = progress(frame, dur * 0.14, dur * 0.56);
  const strip = progress(frame, dur * 0.68, dur * 0.88);
  const y = 334;
  const width = 680;
  const windows = [[x + 150, x + 260], [x + 410, x + 520]];
  const blocks = [[x, x + 150], [x + 260, x + 410], [x + 520, x + 680]];
  const particles = React.useMemo(() => {
    const rng = mulberry32(mode === "etch" ? 9001 : 9002);
    return Array.from({ length: 28 }, (_, i) => ({
      px: rng(), phase: rng(), drift: (rng() - 0.5) * 18, i,
    }));
  }, [mode]);
  return (
    <g>
      <defs>
        <linearGradient id={`${id}-silicon`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#314458" /><stop offset="100%" stopColor="#09111C" /></linearGradient>
        <linearGradient id={`${id}-film`} x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stopColor="#3B4E63" /><stop offset="48%" stopColor="#8293A3" /><stop offset="100%" stopColor="#27394D" /></linearGradient>
        <linearGradient id={`${id}-resist`} x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stopColor="#5E431A" /><stop offset="30%" stopColor="#D0A34D" /><stop offset="70%" stopColor="#A27B32" /><stop offset="100%" stopColor="#503918" /></linearGradient>
        <radialGradient id={`${id}-doped`}><stop offset="0%" stopColor={mode === "etch" ? C.duv : C.euv} stopOpacity="0.58" /><stop offset="100%" stopColor={C.violet} stopOpacity="0.08" /></radialGradient>
      </defs>
      <rect x={x - 22} y="250" width={width + 44} height="392" rx="16" fill="#07101A" fillOpacity="0.38" stroke="#4B6381" strokeOpacity="0.22" />
      <rect x={x} y="470" width={width} height="150" fill={`url(#${id}-silicon)`} stroke="#607892" strokeOpacity="0.25" />
      <rect x={x} y="450" width={width} height="20" fill={`url(#${id}-film)`} />

      {mode === "etch" ? windows.map(([a, b]) => {
        const depth = transfer * 92;
        return (
          <g key={a}>
            <rect x={a} y="450" width={b - a} height={depth + 20} fill="#03070D" />
            <path d={`M ${a} 450 V ${470 + depth} H ${b} V 450`} fill="none" stroke="#7690AE" strokeOpacity="0.55" />
            <line x1={a + 5} y1={470 + depth} x2={b - 5} y2={470 + depth} stroke={C.duv} strokeOpacity="0.28" />
          </g>
        );
      }) : windows.map(([a, b]) => (
        <g key={a} opacity={transfer}>
          <ellipse cx={(a + b) / 2} cy="500" rx={(b - a) * 0.65} ry="62" fill={`url(#${id}-doped)`} />
          {[0, 1, 2, 3, 4, 5].map((i) => <circle key={i} cx={a + 16 + (i % 3) * 36} cy={478 + Math.floor(i / 3) * 38 + (i % 2) * 8} r="3" fill={i % 2 ? C.euv : C.duvHot} opacity="0.72" />)}
        </g>
      ))}

      <g opacity={1 - strip} transform={`translate(0 ${-strip * 62})`}>
        {blocks.map(([a, b]) => <ResistRect key={a} id={id} x={a} y={y} width={b - a} height={116} />)}
      </g>

      <g opacity={transfer * (1 - strip)}>
        {particles.map((p) => {
          const t = (frame * (mode === "etch" ? 0.014 : 0.011) + p.phase) % 1;
          const w = windows[p.i % 2];
          const px = w[0] + p.px * (w[1] - w[0]) + p.drift * t;
          const py = 260 + t * 205;
          return (
            <g key={p.i}>
              <line x1={px} y1={py - 17} x2={px + (mode === "etch" ? p.drift * 0.12 : 0)} y2={py} stroke={mode === "etch" ? C.duvHot : C.euv} strokeOpacity="0.5" strokeWidth="1.5" />
              <circle cx={px} cy={py} r={p.i % 4 === 0 ? 3 : 1.8} fill={mode === "etch" ? C.duvHot : "#E4C1FF"} opacity="0.72" />
            </g>
          );
        })}
      </g>

      <text x={x + width / 2} y="606" fill={strip > 0.7 ? C.gold : C.muted} fontSize="12" letterSpacing="3" textAnchor="middle" fontFamily={FONT_SANS}>
        {strip > 0.7 ? "RESIST STRIPPED · STRUCTURE REMAINS" : mode === "etch" ? "ANISOTROPIC ETCH · OPEN AREAS" : "ION IMPLANTATION · OPEN AREAS"}
      </text>
    </g>
  );
};

export const Shot9Transfer: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const strip = progress(frame, dur * 0.68, dur * 0.88);
  return (
    <AbsoluteFill style={{ background: C.bg }}>
      <Stage keyX={50} keyY={42} strength={0.14} />
      <Camera scale={tr(frame, 0, dur, 1.02, 1.07)} y={tr(frame, 0, dur, 10, -8)}>
        <svg viewBox="0 0 1920 823" width="100%" height="100%">
          <TransferPanel frame={frame} dur={dur} mode="etch" x={150} />
          <TransferPanel frame={frame} dur={dur} mode="implant" x={1090} />
          <line x1="960" y1="280" x2="960" y2="620" stroke="#5E718C" strokeOpacity="0.24" strokeDasharray="3 8" />
          <circle cx="960" cy="434" r="34" fill="#080F19" stroke="#5C718F" strokeOpacity="0.36" />
          <text x="960" y="440" fill={C.muted} fontSize="13" letterSpacing="2" textAnchor="middle" fontFamily={FONT_SANS}>OR</text>
          <text x="490" y="230" fill={C.duvHot} fontSize="24" letterSpacing="3" textAnchor="middle" fontFamily={FONT_SANS}>路径 A · 刻蚀</text>
          <text x="1430" y="230" fill="#E2C0FF" fontSize="24" letterSpacing="3" textAnchor="middle" fontFamily={FONT_SANS}>路径 B · 离子注入</text>
        </svg>
      </Camera>
      <SectionTitle index="09 / PATTERN TRANSFER" title="光刻胶负责遮挡，真正的结构留给后续工艺" subtitle="ETCH OR ION IMPLANTATION → RESIST STRIP → PERMANENT PATTERN" />
      <div style={{ position: "absolute", left: 960, top: 650, transform: "translateX(-50%)", textAlign: "center", fontFamily: FONT_SANS }}>
        <div style={{ color: strip > 0.5 ? C.gold : C.white, fontSize: 24, letterSpacing: 3 }}>
          {strip > 0.5 ? "去胶之后，图形已经转进晶圆材料" : "有胶遮挡的位置保留，开放的位置接受处理"}
        </div>
      </div>
      <TechLabel x={1790} y={94} en="Two process routes" zh="按目标结构选择刻蚀或离子注入" align="right" size={17} opacity={0.64} />
      <CornerShade />
    </AbsoluteFill>
  );
};
