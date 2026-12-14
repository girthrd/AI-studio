import React from "react";
import { AbsoluteFill } from "remotion";
import { SectionTitle, Wafer } from "./primitives";
import { C, Camera, CornerShade, FONT_SANS, Layer, Stage, TechLabel, mulberry32, progress, tr, useSafeId } from "./theme";

const SpinCoater: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const id = useSafeId("coater");
  const coat = tr(frame, 25, dur * 0.34, 0, 1);
  const spin = tr(frame, 80, 180, 0, 1) * (1 - tr(frame, dur * 0.24, dur * 0.34, 0, 1));
  const nozzleExit = tr(frame, dur * 0.20, dur * 0.30, 0, -160);
  const puddle = tr(frame, 30, dur * 0.32, 12, 440);
  const droplets = React.useMemo(() => {
    const rng = mulberry32(19303);
    return Array.from({ length: 24 }, (_, i) => ({
      angle: (i / 24) * Math.PI * 2 + rng() * 0.18,
      phase: rng(),
      speed: 0.55 + rng() * 0.7,
      r: 1.8 + rng() * 3,
    }));
  }, []);

  return (
    <g opacity={1 - tr(frame, dur * 0.28, dur * 0.40, 0, 1)}>
      <defs>
        <linearGradient id={`${id}-bowl`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#080D15" />
          <stop offset="18%" stopColor="#344357" />
          <stop offset="34%" stopColor="#111A27" />
          <stop offset="66%" stopColor="#27374C" />
          <stop offset="100%" stopColor="#05090F" />
        </linearGradient>
        <radialGradient id={`${id}-resist`} cx="42%" cy="34%" r="70%">
          <stop offset="0%" stopColor="#F5D787" stopOpacity="0.68" />
          <stop offset="35%" stopColor="#C99B43" stopOpacity="0.42" />
          <stop offset="76%" stopColor="#76531E" stopOpacity="0.26" />
          <stop offset="100%" stopColor="#4B351B" stopOpacity="0.12" />
        </radialGradient>
        <linearGradient id={`${id}-nozzle`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#263449" />
          <stop offset="35%" stopColor="#C1D0E0" />
          <stop offset="54%" stopColor="#5D7087" />
          <stop offset="100%" stopColor="#172232" />
        </linearGradient>
        <clipPath id={`${id}-clip`}><ellipse cx="850" cy="454" rx="500" ry="161" /></clipPath>
      </defs>

      {/* 涂胶腔体与旋转吸盘 */}
      <ellipse cx="850" cy="616" rx="630" ry="116" fill="#000" opacity="0.52" filter="blur(24px)" />
      <path d="M 238 436 L 282 648 Q 850 780 1418 648 L 1462 436 Z" fill={`url(#${id}-bowl)`} stroke="#607894" strokeOpacity="0.24" />
      <ellipse cx="850" cy="446" rx="612" ry="202" fill="#080F1A" stroke="#6B829F" strokeOpacity="0.32" strokeWidth="3" />
      <ellipse cx="850" cy="454" rx="552" ry="181" fill="#03060C" stroke="#2F435D" strokeWidth="18" />
      <ellipse cx="850" cy="480" rx="235" ry="64" fill="#111E2D" />
      <path d="M 690 480 L 710 584 Q 850 630 990 584 L 1010 480 Z" fill="#101B28" stroke="#4A607B" strokeOpacity="0.35" />

      <g transform="translate(0 -2)">
        <Wafer x={850} y={454} rx={500} ry={161} frame={frame} exposure={0.08} grid={false} />
        <g clipPath={`url(#${id}-clip)`}>
          <ellipse cx="850" cy="450" rx={Math.max(1, puddle)} ry={Math.max(1, puddle * 0.322)} fill={`url(#${id}-resist)`} opacity={0.2 + coat * 0.72} />
          <ellipse cx="850" cy="454" rx="500" ry="161" fill={`url(#${id}-resist)`} opacity={coat * 0.48} />
          {Array.from({ length: 11 }, (_, i) => (
            <ellipse
              key={i}
              cx="850"
              cy="454"
              rx={70 + i * 39}
              ry={23 + i * 12.5}
              fill="none"
              stroke={i % 2 ? "#FFE0A0" : "#7D5D2B"}
              strokeOpacity={0.06 + coat * 0.08}
              strokeWidth="1.4"
              strokeDasharray={`${28 + i * 3} ${18 + i * 2}`}
              strokeDashoffset={-frame * (4 + i * 0.2)}
            />
          ))}
        </g>
      </g>

      {/* 胶滴与径向甩胶，所有颗粒由帧数确定 */}
      {frame < dur * 0.24 ? (
        <g>
          <line x1="850" y1={236 + nozzleExit} x2="850" y2={tr(frame, 10, 70, 260, 398)} stroke="#D9AE55" strokeOpacity="0.5" strokeWidth="3" />
          <ellipse cx="850" cy={tr(frame, 10, 70, 250, 408)} rx="10" ry="17" fill="#E3BB65" opacity="0.82" />
          <ellipse cx="846" cy={tr(frame, 10, 70, 245, 402)} rx="3" ry="6" fill="#FFF1C7" opacity="0.58" />
        </g>
      ) : null}
      {droplets.map((d, i) => {
        const p = ((frame * 0.014 * d.speed + d.phase) % 1);
        const radiusX = 500 + p * 180;
        const radiusY = 161 + p * 56;
        const x = 850 + Math.cos(d.angle) * radiusX;
        const y = 454 + Math.sin(d.angle) * radiusY - Math.sin(p * Math.PI) * 38;
        return <ellipse key={i} cx={x} cy={y} rx={d.r * 1.5} ry={d.r * 0.7} fill="#D8AC55" opacity={spin * Math.sin(p * Math.PI) * 0.52} />;
      })}

      {/* 点胶机械臂 */}
      <g transform={`translate(0 ${nozzleExit})`}>
        <rect x="818" y="46" width="64" height="162" rx="16" fill={`url(#${id}-nozzle)`} stroke="#A3B5C9" strokeOpacity="0.28" />
        <path d="M 831 202 H 869 L 858 245 H 842 Z" fill="#70869E" />
        <rect x="860" y="62" width="280" height="32" rx="12" fill={`url(#${id}-nozzle)`} />
        <circle cx="850" cy="75" r="9" fill={C.duv} opacity="0.5" />
      </g>

      <g fontFamily={FONT_SANS}>
        <text x="290" y="664" fill={C.muted} fontSize="13" letterSpacing="4">SPIN COATER · 300 mm WAFER</text>
        <text x="1388" y="664" fill={C.gold} fontSize="13" letterSpacing="3" textAnchor="end">UNIFORM RESIST FILM</text>
      </g>
    </g>
  );
};

const SoftBake: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const id = useSafeId("bake");
  const local = Math.max(0, frame - dur * 0.28);
  const active = progress(frame, dur * 0.28, dur * 0.40);
  const vapor = React.useMemo(() => {
    const rng = mulberry32(8319);
    return Array.from({ length: 28 }, (_, i) => ({
      x: 530 + rng() * 650,
      phase: rng(),
      drift: (rng() - 0.5) * 80,
      r: 1 + rng() * 2.8,
      speed: 0.5 + rng(),
      i,
    }));
  }, []);

  return (
    <g opacity={active}>
      <defs>
        <linearGradient id={`${id}-plate`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#7E6B53" />
          <stop offset="15%" stopColor="#332C28" />
          <stop offset="100%" stopColor="#090A0D" />
        </linearGradient>
        <radialGradient id={`${id}-heat`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFB565" stopOpacity="0.32" />
          <stop offset="100%" stopColor="#FF9B4B" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="850" cy="520" rx="610" ry="230" fill={`url(#${id}-heat)`} filter="blur(30px)" />
      <path d="M 270 500 L 310 640 Q 850 736 1390 640 L 1430 500 Z" fill={`url(#${id}-plate)`} stroke="#A58B6B" strokeOpacity="0.25" />
      <ellipse cx="850" cy="500" rx="580" ry="176" fill="#17191E" stroke="#8A806F" strokeOpacity="0.36" strokeWidth="3" />
      <g opacity={0.18 + 0.16 * Math.sin(local / 12)}>
        {[0, 1, 2, 3, 4].map((i) => <ellipse key={i} cx="850" cy="502" rx={130 + i * 83} ry={38 + i * 25} fill="none" stroke="#E59A51" strokeWidth="3" />)}
      </g>
      <Wafer x={850} y={462} rx={500} ry={161} frame={frame} exposure={0.12} grid={false} />
      <ellipse cx="850" cy="462" rx="497" ry="158" fill="#C79A4A" opacity="0.22" />
      <path d="M 430 385 Q 850 270 1270 385" fill="none" stroke="#F4D394" strokeOpacity="0.15" strokeWidth="3" />

      {vapor.map((v) => {
        const p = (local * 0.006 * v.speed + v.phase) % 1;
        return (
          <g key={v.i} opacity={Math.sin(p * Math.PI) * active * 0.55}>
            <circle cx={v.x + v.drift * p + Math.sin(p * 8 + v.i) * 10} cy={420 - p * 270} r={v.r} fill="#F4D8A1" filter="blur(0.6px)" />
            <path d={`M ${v.x + v.drift * p} ${426 - p * 250} q 10 -16 0 -32`} fill="none" stroke="#F4D8A1" strokeOpacity="0.24" />
          </g>
        );
      })}
      <text x="850" y="676" textAnchor="middle" fill={C.gold} fontSize="14" letterSpacing="5" fontFamily={FONT_SANS}>SOFT BAKE · SOLVENT OUTDIFFUSION</text>
    </g>
  );
};

const FilmInset: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const coat = tr(frame, 20, dur * 0.34, 0, 1);
  const bake = progress(frame, dur * 0.30, dur * 0.62);
  return (
    <div style={{ position: "absolute", right: 88, top: 238, width: 320, fontFamily: FONT_SANS, opacity: progress(frame, 80, 150) }}>
      <div style={{ color: C.muted, fontSize: 12, letterSpacing: 4, marginBottom: 20 }}>FILM CROSS-SECTION</div>
      <svg viewBox="0 0 320 230" width="320" height="230">
        <defs>
          <linearGradient id="s3-inset-resist" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#E7C371" stopOpacity="0.84" />
            <stop offset="100%" stopColor="#694A1D" stopOpacity="0.68" />
          </linearGradient>
        </defs>
        <rect x="20" y="132" width="280" height="58" fill="#182636" stroke="#7B91AA" strokeOpacity="0.35" />
        <rect x="20" y={132 - coat * 54 + bake * 9} width="280" height={coat * 54 - bake * 9} fill="url(#s3-inset-resist)" />
        <line x1="20" y1={132 - coat * 54 + bake * 9} x2="300" y2={132 - coat * 54 + bake * 9} stroke="#FFE4A8" strokeOpacity="0.62" />
        <text x="20" y="213" fill={C.muted} fontSize="12" letterSpacing="2">Si / THIN FILM</text>
        <text x="300" y="46" fill={C.gold} fontSize="12" letterSpacing="2" textAnchor="end">PHOTORESIST</text>
        <path d="M 272 54 L 272 78 L 250 78" fill="none" stroke={C.gold} strokeOpacity="0.5" />
      </svg>
      <div style={{ color: C.white, fontSize: 20, letterSpacing: 2, marginTop: 6 }}>
        {bake < 0.05 ? "旋转后：膜厚趋于均匀" : bake < 0.75 ? "软烘中：溶剂逸出" : "软烘后：胶膜稳定"}
      </div>
      <div style={{ color: C.dim, fontSize: 14, letterSpacing: 1.5, marginTop: 12 }}>剖面厚度为示意，未按比例</div>
    </div>
  );
};

export const Shot3Coat: React.FC<{ frame: number; dur: number }> = ({ frame, dur }) => {
  const bake = progress(frame, dur * 0.28, dur * 0.40);
  return (
    <AbsoluteFill style={{ background: C.bg }}>
      <Stage keyColor={bake > 0.5 ? "224,157,83" : "117,140,255"} keyX={42} keyY={38} strength={0.17} />
      <Camera scale={tr(frame, 0, dur, 1.08, 1.01)} x={tr(frame, 0, dur, 30, -12)} origin="45% 52%">
        <svg viewBox="0 0 1920 823" width="100%" height="100%">
          <SpinCoater frame={frame} dur={dur} />
          <SoftBake frame={frame} dur={dur} />
        </svg>
      </Camera>
      <SectionTitle index="03 / PHOTORESIST" title="先铺一层会回应光的薄膜" subtitle="SPIN COATING → SOFT BAKE → UNIFORM PHOTORESIST" />
      <FilmInset frame={frame} dur={dur} />
      <Layer opacity={0.82}>
        <TechLabel x={1800} y={94} en={bake > 0.5 ? "Soft bake" : "Spin coating"} zh={bake > 0.5 ? "部分溶剂逸出，胶膜稳定" : "离心力驱动径向铺展"} align="right" size={18} />
      </Layer>
      <div style={{ position: "absolute", left: 112, bottom: 104, display: "flex", gap: 18, alignItems: "center", fontFamily: FONT_SANS }}>
        {["DISPENSE", "SPIN", "SOFT BAKE"].map((name, i) => {
          const active = bake > 0.25 ? i === 2 : i === (frame < dur * 0.16 ? 0 : 1);
          return (
            <React.Fragment key={name}>
              {i > 0 ? <div style={{ width: 48, height: 1, background: active ? C.gold : C.dim, opacity: 0.5 }} /> : null}
              <div style={{ color: active ? (i === 2 ? C.gold : C.duvHot) : C.dim, fontSize: 12, letterSpacing: 3 }}>{name}</div>
            </React.Fragment>
          );
        })}
      </div>
      <CornerShade />
    </AbsoluteFill>
  );
};
