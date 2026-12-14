import React from "react";
import { AbsoluteFill } from "remotion";
import { BeamParticles, GlassLens, ReticlePlate, SectionTitle, Wafer } from "./primitives";
import { Arrow, C, Camera, CornerShade, FONT_SANS, Stage, TechLabel, progress, tr, useSafeId } from "./theme";

export const Shot4Mask: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const id = useSafeId("duv-mask");
  const energy = tr(frame, 18, 110, 0, 1);
  const scan = (frame * 7) % 330;
  return (
    <AbsoluteFill style={{ background: C.bg }}>
      <Stage keyX={48} keyY={48} strength={0.18} />
      <Camera scale={tr(frame, 0, dur, 1.03, 1.10)} x={tr(frame, 0, dur, 32, -28)}>
        <svg viewBox="0 0 1920 823" width="100%" height="100%">
          <defs>
            <linearGradient id={`${id}-metal`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#070C13" />
              <stop offset="28%" stopColor="#2C3D53" />
              <stop offset="46%" stopColor="#53647A" />
              <stop offset="64%" stopColor="#1B2737" />
              <stop offset="100%" stopColor="#060A10" />
            </linearGradient>
            <linearGradient id={`${id}-beam`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#7185FF" stopOpacity="0.04" />
              <stop offset="45%" stopColor="#A7B5FF" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#D4DBFF" stopOpacity="0.32" />
            </linearGradient>
            <filter id={`${id}-glow`} x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="18" /></filter>
          </defs>

          {/* ArF 光源腔体 */}
          <ellipse cx="296" cy="570" rx="240" ry="56" fill="#000" opacity="0.6" filter="blur(20px)" />
          <path d="M 112 318 L 158 280 H 414 L 462 318 V 548 H 112 Z" fill={`url(#${id}-metal)`} stroke="#7790AE" strokeOpacity="0.3" />
          <rect x="142" y="342" width="196" height="124" rx="8" fill="#040810" stroke="#465D7B" />
          <rect x="164" y="365" width="118" height="5" fill={C.duv} opacity={0.25 + energy * 0.55} />
          <rect x="164" y="384" width="148" height="3" fill="#4F6582" />
          <rect x="164" y="403" width="90" height="3" fill="#4F6582" />
          <circle cx="381" cy="362" r="8" fill={C.duvHot} opacity={energy} />
          <circle cx="381" cy="362" r="28" fill={C.duv} opacity={0.16 * energy} filter={`url(#${id}-glow)`} />
          <path d="M 462 388 H 492 V 478 H 462" fill="#15243A" stroke="#8098B8" strokeOpacity="0.4" />
          <text x="160" y="510" fill={C.muted} fontSize="14" letterSpacing="4" fontFamily={FONT_SANS}>ArF EXCIMER LASER</text>

          {/* 照明光路与匀光/整形镜组 */}
          <polygon points="490,397 1080,260 1080,560 490,469" fill={`url(#${id}-beam)`} opacity={energy * 0.64} filter={`url(#${id}-glow)`} />
          <polygon points="490,416 1080,315 1080,505 490,450" fill={`url(#${id}-beam)`} opacity={energy} />
          {[0, 1, 2, 3, 4].map((i) => (
            <g key={i} opacity={energy * (0.38 + i * 0.08)}>
              <line x1="490" y1={420 + i * 7} x2="1080" y2={300 + i * 65} stroke={i === 2 ? C.duvHot : C.duv} strokeWidth={i === 2 ? 2.2 : 1.2} />
              <BeamParticles frame={frame + i * 11} points={[[490, 420 + i * 7], [1080, 300 + i * 65]]} count={5} speed={0.009} />
            </g>
          ))}
          {[650, 820, 965].map((x, i) => (
            <g key={x} transform={`rotate(90 ${x} 430)`}>
              <GlassLens cx={x} cy={430} width={310 - i * 36} thickness={18} opacity={0.84} />
            </g>
          ))}
          <rect x="540" y="260" width="520" height="340" rx="150" fill="none" stroke="#526B8C" strokeOpacity="0.18" strokeWidth="16" />

          {/* 旋转 90° 后的 DUV 透射掩模 */}
          <g transform="rotate(90 1190 430)">
            <ReticlePlate x={1000} y={400} width={380} height={60} frame={frame} active={energy} compact />
          </g>
          <rect x="1164" y="220" width="52" height="420" fill="#B9CFFF" opacity="0.035" />
          <line x1="1170" y1="230" x2="1170" y2="630" stroke="#D5E2FF" strokeOpacity="0.46" />
          <text x="1190" y="632" fill={C.white} fontSize="18" letterSpacing="3" textAnchor="middle" fontFamily={FONT_SANS}>透射式掩模</text>
          <text x="1190" y="655" fill={C.muted} fontSize="12" letterSpacing="3" textAnchor="middle" fontFamily={FONT_SANS}>QUARTZ + CHROME PATTERN</text>

          {/* 掩模后的空间光场：亮区与暗区同时可见 */}
          {[280, 344, 430, 516, 580].map((y, i) => (
            <g key={y} opacity={energy}>
              <polygon points={`1218,${y - 17} 1700,${y - 26} 1700,${y + 26} 1218,${y + 17}`} fill={C.duv} opacity="0.045" filter={`url(#${id}-glow)`} />
              <line x1="1218" y1={y} x2="1710" y2={y} stroke={i === 2 ? C.duvHot : C.duv} strokeOpacity="0.62" strokeWidth={i === 2 ? 2.4 : 1.4} />
              <BeamParticles frame={frame + i * 13} points={[[1218, y], [1710, y]]} count={5} speed={0.008} />
            </g>
          ))}
          <rect x="1460" y="250" width="5" height="360" fill={C.duvHot} opacity="0.24" transform={`translate(0 ${scan - 165})`} />
          <path d="M 1740 250 V 610" stroke="#6C83A6" strokeOpacity="0.28" strokeDasharray="3 8" />
          <text x="1740" y="628" fill={C.muted} fontSize="12" letterSpacing="3" textAnchor="middle" fontFamily={FONT_SANS}>PATTERNED LIGHT</text>
        </svg>
      </Camera>

      <SectionTitle index="04 / DUV + RETICLE" title="193 纳米深紫外光，穿过一张版图母版" subtitle="ArF LIGHT SOURCE → ILLUMINATION → TRANSMISSIVE RETICLE" />
      <TechLabel x={1780} y={92} en="λ = 193 nm" zh="不可见光 · 光路为可视化示意" align="right" size={20} color={C.duvHot} />
      <div style={{ position: "absolute", left: 1320, top: 174, opacity: progress(frame, dur * 0.42, dur * 0.58), fontFamily: FONT_SANS }}>
        <div style={{ color: C.gold, fontSize: 13, letterSpacing: 4 }}>ONE RETICLE · ONE LAYER</div>
        <div style={{ color: C.white, fontSize: 24, letterSpacing: 2, marginTop: 12 }}>透光与遮光，编码一层版图</div>
      </div>
      <CornerShade />
    </AbsoluteFill>
  );
};

const MultiPatternInset: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const show = progress(frame, dur * 0.58, dur * 0.69);
  const second = progress(frame, dur * 0.73, dur * 0.88);
  return (
    <div style={{ position: "absolute", left: 116, top: 374, width: 420, opacity: show, fontFamily: FONT_SANS }}>
      <div style={{ color: C.gold, fontSize: 12, letterSpacing: 4 }}>MULTIPLE PATTERNING</div>
      <div style={{ color: C.white, fontSize: 23, letterSpacing: 2, marginTop: 12 }}>多次图形化，协同细分周期</div>
      <svg viewBox="0 0 420 170" width="420" height="170" style={{ marginTop: 18 }}>
        <rect x="12" y="18" width="396" height="116" rx="6" fill="#070E19" stroke="#40536F" strokeOpacity="0.4" />
        {[0, 1, 2, 3].map((i) => <rect key={`a-${i}`} x={48 + i * 88} y="38" width="13" height="76" fill={C.duv} opacity={0.84} />)}
        {[0, 1, 2, 3].map((i) => <rect key={`b-${i}`} x={92 + i * 88} y="38" width="13" height="76" fill={C.gold} opacity={second * 0.84} />)}
        <text x="28" y="156" fill={C.duv} fontSize="11" letterSpacing="2">PATTERN A</text>
        <text x="392" y="156" fill={C.gold} fontSize="11" letterSpacing="2" textAnchor="end" opacity={second}>PATTERN B</text>
      </svg>
      <div style={{ color: C.dim, fontSize: 13, letterSpacing: 1.5 }}>工艺原理示意，实际流程还包含沉积与刻蚀等步骤</div>
    </div>
  );
};

export const Shot5Projection: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const id = useSafeId("projection");
  const expose = tr(frame, 20, 150, 0.05, 1);
  const focus = progress(frame, dur * 0.34, dur * 0.66);
  const maskX = [815, 900, 985, 1070, 1155, 1240, 1325, 1410];
  const waferX = maskX.map((x) => 1112.5 + (x - 1112.5) / 4);
  return (
    <AbsoluteFill style={{ background: C.bg }}>
      <Stage keyX={61} keyY={40} strength={0.20} />
      <Camera scale={tr(frame, 0, dur, 1.02, 1.11)} y={tr(frame, 0, dur, 12, -16)} origin="61% 54%">
        <svg viewBox="0 0 1920 823" width="100%" height="100%">
          <defs>
            <linearGradient id={`${id}-housing`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#04070C" />
              <stop offset="24%" stopColor="#243349" />
              <stop offset="52%" stopColor="#0D1624" />
              <stop offset="82%" stopColor="#293C55" />
              <stop offset="100%" stopColor="#03060B" />
            </linearGradient>
            <linearGradient id={`${id}-water`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#A7D9FF" stopOpacity="0.20" />
              <stop offset="100%" stopColor="#518AC8" stopOpacity="0.07" />
            </linearGradient>
            <filter id={`${id}-blur`}><feGaussianBlur stdDeviation="16" /></filter>
          </defs>

          <path d="M 724 82 H 1500 L 1540 676 H 684 Z" fill={`url(#${id}-housing)`} opacity="0.66" stroke="#536B8D" strokeOpacity="0.18" />
          {[0, 1, 2, 3, 4].map((i) => <rect key={i} x={720 + i * 18} y={240 + i * 75} width={785 - i * 36} height="20" rx="10" fill="#26384F" opacity="0.64" />)}
          <polygon points="790,182 1435,182 1250,630 975,630" fill={C.duv} opacity={0.05 * expose} filter={`url(#${id}-blur)`} />

          <g style={{ filter: `blur(${tr(frame, dur * 0.42, dur * 0.72, 0, 1.6)}px)` }}>
            <ReticlePlate x={775} y={126} width={675} height={58} frame={frame} active={expose} />
          </g>
          <GlassLens cx={1112} cy={292} width={640} thickness={35} />
          <GlassLens cx={1112} cy={382} width={540} thickness={30} />
          <GlassLens cx={1112} cy={470} width={430} thickness={25} />
          <GlassLens cx={1112} cy={548} width={310} thickness={18} />

          {maskX.map((mx, i) => {
            const mid1 = 1112 + (mx - 1112) * 0.39;
            const mid2 = 1112 + (mx - 1112) * 0.20;
            return (
              <g key={mx} opacity={expose * (0.45 + (i % 3) * 0.13)}>
                <path d={`M ${mx} 186 L ${mid1} 292 L ${mid2} 468 L ${waferX[i]} 636`} fill="none" stroke={i % 2 ? C.duv : C.duvHot} strokeWidth={i % 2 ? 1.2 : 1.9} strokeOpacity="0.62" />
                <BeamParticles frame={frame + i * 9} points={[[mx, 186], [mid1, 292], [mid2, 468], [waferX[i], 636]]} count={4} speed={0.009} />
              </g>
            );
          })}

          {/* 末级物镜与晶圆之间的超纯水浸没层 */}
          <path d="M 1000 570 Q 1112 590 1224 570 L 1190 633 Q 1112 646 1034 633 Z" fill={`url(#${id}-water)`} stroke="#9BCBFA" strokeOpacity="0.32" />
          <path d="M 1034 621 Q 1112 634 1190 621" fill="none" stroke="#C7E7FF" strokeOpacity="0.48" />
          <g opacity={0.25 + 0.1 * Math.sin(frame / 15)}>
            {[0, 1, 2, 3].map((i) => <circle key={i} cx={1060 + i * 37} cy={603 + (i % 2) * 9} r="2" fill="#D6EDFF" />)}
          </g>

          <g style={{ filter: `blur(${tr(frame, dur * 0.28, dur * 0.60, 3.8, 0)}px)` }}>
            <Wafer x={1112} y={664} rx={480} ry={118} frame={frame} exposure={expose} />
            <ellipse cx="1112" cy="644" rx="94" ry="15" fill={C.duv} opacity={0.18 * expose} filter={`url(#${id}-blur)`} />
          </g>

          {/* 4:1 图形尺寸对比，不将设备距离误作比例 */}
          <line x1="775" y1="98" x2="1450" y2="98" stroke={C.gold} strokeOpacity="0.55" />
          <line x1="775" y1="90" x2="775" y2="106" stroke={C.gold} /><line x1="1450" y1="90" x2="1450" y2="106" stroke={C.gold} />
          <text x="1112" y="82" fill={C.gold} fontSize="13" letterSpacing="3" textAnchor="middle" fontFamily={FONT_SANS}>RETICLE PATTERN · 4</text>
          <g transform="translate(-110 0)">
            <text x="1630" y="284" fill={C.muted} fontSize="12" letterSpacing="3" fontFamily={FONT_SANS}>RAYLEIGH CRITERION</text>
            <text x="1630" y="332" fill={C.white} fontSize="31" letterSpacing="2" fontFamily={FONT_SANS}>CD = k₁ λ / NA</text>
            <line x1="1630" y1="354" x2="1810" y2="354" stroke={C.duv} strokeOpacity="0.4" />
            <text x="1630" y="388" fill={C.muted} fontSize="14" letterSpacing="1.5" fontFamily={FONT_SANS}>波长、数值孔径与工艺因子</text>
            <text x="1630" y="414" fill={C.muted} fontSize="14" letterSpacing="1.5" fontFamily={FONT_SANS}>共同决定光学成像能力</text>

            <path d="M 1390 585 H 1560 L 1600 550" fill="none" stroke="#9CCDF4" strokeOpacity="0.48" />
            <text x="1614" y="544" fill="#B7DFFF" fontSize="13" letterSpacing="2" fontFamily={FONT_SANS}>ULTRAPURE WATER</text>
            <text x="1614" y="570" fill={C.muted} fontSize="14" letterSpacing="1.5" fontFamily={FONT_SANS}>浸没层提高数值孔径</text>
          </g>
        </svg>
      </Camera>

      <SectionTitle index="05 / PROJECTION OPTICS" title="把掩模图形，精确缩小四倍" subtitle="4× REDUCTION · HIGH-NA IMMERSION PROJECTION" />
      <div style={{ position: "absolute", left: 116, top: 264, fontFamily: FONT_SANS, opacity: 1 - progress(frame, dur * 0.55, dur * 0.66) }}>
        <div style={{ color: C.duvHot, fontSize: 68, fontWeight: 200, letterSpacing: 2 }}>4 : 1</div>
        <div style={{ color: C.muted, fontSize: 17, letterSpacing: 2, marginTop: 12 }}>图形尺寸缩小比例</div>
        <div style={{ color: C.dim, fontSize: 13, letterSpacing: 1.5, marginTop: 10 }}>镜头与距离为视觉化示意</div>
      </div>
      <MultiPatternInset frame={frame} dur={dur} />
      <TechLabel x={1790} y={92} en="Focus pull" zh={`焦平面：${focus > 0.55 ? "晶圆表面" : "掩模与物镜"}`} align="right" size={17} opacity={0.58} />
      <CornerShade />
    </AbsoluteFill>
  );
};

const Mirror: React.FC<{ cx: number; cy: number; rotate?: number; width?: number }> = ({ cx, cy, rotate = 0, width = 180 }) => {
  const id = useSafeId("mirror");
  return (
    <g transform={`rotate(${rotate} ${cx} ${cy})`}>
      <defs>
        <linearGradient id={`${id}-surface`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#F1E8FF" stopOpacity="0.78" />
          <stop offset="30%" stopColor="#9D8CB7" stopOpacity="0.46" />
          <stop offset="100%" stopColor="#1B2030" stopOpacity="0.7" />
        </linearGradient>
      </defs>
      <path d={`M ${cx - width / 2} ${cy} Q ${cx} ${cy + 52} ${cx + width / 2} ${cy}`} fill="none" stroke="#0A0C14" strokeWidth="22" />
      <path d={`M ${cx - width / 2} ${cy} Q ${cx} ${cy + 52} ${cx + width / 2} ${cy}`} fill="none" stroke={`url(#${id}-surface)`} strokeWidth="10" />
      {[0, 1, 2, 3].map((i) => <path key={i} d={`M ${cx - width / 2 + 5} ${cy + 7 + i * 3} Q ${cx} ${cy + 57 + i * 3} ${cx + width / 2 - 5} ${cy + 7 + i * 3}`} fill="none" stroke="#C59AF2" strokeOpacity="0.12" strokeWidth="1" />)}
    </g>
  );
};

export const Shot6Spectrum: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const id = useSafeId("spectrum");
  const revealEuv = progress(frame, dur * 0.30, dur * 0.48);
  const euvPath: Array<[number, number]> = [[1690, 185], [1550, 250], [1390, 190], [1280, 355], [1490, 480], [1380, 635]];
  return (
    <AbsoluteFill style={{ background: C.bg }}>
      <Stage keyColor="144,120,232" keyX={70} keyY={40} strength={0.15} />
      <Camera scale={tr(frame, 0, dur, 1.035, 1.075)} x={tr(frame, 0, dur, 22, -22)}>
        <svg viewBox="0 0 1920 823" width="100%" height="100%">
          <defs>
            <filter id={`${id}-glow`}><feGaussianBlur stdDeviation="15" /></filter>
            <linearGradient id={`${id}-divider`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#8394B2" stopOpacity="0" />
              <stop offset="45%" stopColor="#8394B2" stopOpacity="0.24" />
              <stop offset="100%" stopColor="#8394B2" stopOpacity="0" />
            </linearGradient>
          </defs>
          <rect x="940" y="150" width="1" height="540" fill={`url(#${id}-divider)`} />
          <rect x="84" y="138" width="790" height="548" rx="24" fill="#09111D" fillOpacity="0.30" stroke="#506784" strokeOpacity="0.17" />
          <rect x="1000" y="138" width="836" height="548" rx="24" fill="#100C1C" fillOpacity="0.28" stroke="#9475BB" strokeOpacity={0.12 + revealEuv * 0.16} strokeDasharray="4 8" />

          {/* DUV：透射掩模与折射/折反物镜 */}
          <text x="138" y="205" fill={C.duvHot} fontSize="40" fontWeight="300" letterSpacing="2" fontFamily={FONT_SANS}>193 nm</text>
          <text x="140" y="230" fill={C.duv} fontSize="11" letterSpacing="3" fontFamily={FONT_SANS}>DEEP ULTRAVIOLET · DUV</text>
          <ReticlePlate x={320} y={248} width={390} height={42} frame={frame} compact />
          <GlassLens cx={515} cy={370} width={400} thickness={25} />
          <GlassLens cx={515} cy={450} width={310} thickness={20} />
          <GlassLens cx={515} cy={520} width={230} thickness={14} />
          {[365, 435, 515, 595, 665].map((x, i) => (
            <g key={x}>
              <path d={`M ${x} 292 L ${515 + (x - 515) * 0.25} 390 L ${515 + (x - 515) * 0.13} 520 L ${505 + i * 5} 610`} fill="none" stroke={C.duv} strokeOpacity="0.56" strokeWidth="1.3" />
              <BeamParticles frame={frame + i * 8} points={[[x, 292], [515 + (x - 515) * 0.25, 390], [505 + i * 5, 610]]} count={3} speed={0.008} />
            </g>
          ))}
          <Wafer x={515} y={626} rx={270} ry={62} frame={frame} exposure={0.8} />
          <text x="160" y="644" fill={C.white} fontSize="18" letterSpacing="2" fontFamily={FONT_SANS}>透射掩模</text>
          <text x="160" y="674" fill={C.muted} fontSize="13" letterSpacing="1.5" fontFamily={FONT_SANS}>透镜 / 折反投影光学</text>
          <Arrow x1={264} y1={642} x2={308} y2={280} color={C.dim} opacity={0.5} />

          {/* EUV：反射掩模、多层反射镜与真空腔体 */}
          <g opacity={revealEuv}>
            <text x="1052" y="190" fill="#E4C6FF" fontSize="48" fontWeight="300" letterSpacing="2" fontFamily={FONT_SANS}>13.5 nm</text>
            <text x="1054" y="222" fill={C.euv} fontSize="13" letterSpacing="4" fontFamily={FONT_SANS}>EXTREME ULTRAVIOLET · EUV</text>
            <text x="1768" y="174" fill={C.muted} fontSize="11" letterSpacing="3" textAnchor="end" fontFamily={FONT_SANS}>VACUUM CHAMBER</text>
            <circle cx="1690" cy="185" r="11" fill="#F2DDFF" />
            <circle cx="1690" cy="185" r="44" fill={C.euv} opacity="0.20" filter={`url(#${id}-glow)`} />
            <Mirror cx={1550} cy={250} rotate={-28} width={150} />
            <Mirror cx={1280} cy={355} rotate={24} width={180} />
            <Mirror cx={1490} cy={480} rotate={-20} width={190} />

            {/* 反射式掩模的多层膜叠层 */}
            <g transform="rotate(12 1390 190)">
              <rect x="1305" y="170" width="170" height="24" rx="4" fill="#171626" stroke="#D6BBF1" strokeOpacity="0.55" />
              {[0, 1, 2, 3, 4].map((i) => <line key={i} x1="1310" y1={175 + i * 4} x2="1470" y2={175 + i * 4} stroke={i % 2 ? C.euv : C.silver} strokeOpacity="0.26" />)}
              {[0, 1, 2, 3].map((i) => <rect key={i} x={1322 + i * 37} y="164" width="17" height="7" fill="#07080D" />)}
            </g>
            <polyline points={euvPath.map((p) => p.join(",")).join(" ")} fill="none" stroke={C.euv} strokeOpacity="0.18" strokeWidth="18" filter={`url(#${id}-glow)`} />
            <polyline points={euvPath.map((p) => p.join(",")).join(" ")} fill="none" stroke="#E2C1FF" strokeOpacity="0.72" strokeWidth="1.8" />
            <BeamParticles frame={frame} points={euvPath} count={18} color="#F0D8FF" speed={0.007} opacity={0.85} />
            <Wafer x={1380} y={646} rx={275} ry={64} frame={frame} exposure={0.85} />
            <text x="1050" y="610" fill={C.white} fontSize="18" letterSpacing="2" fontFamily={FONT_SANS} stroke="#050810" strokeWidth="4" paintOrder="stroke">反射掩模 + 多层反射镜</text>
            <text x="1050" y="640" fill={C.muted} fontSize="13" letterSpacing="1.5" fontFamily={FONT_SANS} stroke="#050810" strokeWidth="4" paintOrder="stroke">材料强烈吸收 EUV，因此不能使用普通透镜</text>
            <text x="1050" y="668" fill={C.dim} fontSize="12" letterSpacing="1.5" fontFamily={FONT_SANS} stroke="#050810" strokeWidth="4" paintOrder="stroke">反射次数与位置为简化光路示意</text>
          </g>
        </svg>
      </Camera>
      <SectionTitle index="06 / DUV & EUV" title="两种波长，两条不同的光学路径" subtitle="" />
      <TechLabel x={1790} y={92} en="Layer-specific strategy" zh="关键层与其他层按工艺需求分工" align="right" size={17} opacity={0.66} />
      <CornerShade />
    </AbsoluteFill>
  );
};
