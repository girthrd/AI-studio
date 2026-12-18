import React, { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { SH, SW } from "../gpu/cinematic/theme";
import { StageFloor, StudioLights, ThreeStage, type Cam } from "../gpu/cinematic/three";
import { CinemaEnv } from "../lithography/shorts/ShortsShots";
import { Beam, Dust, GlowOrb, PulseRing, usePbr, type SceneProps } from "./common";
import { arc3, clamp01, ease, lerp, lerp3, seg } from "./refined";

const W = SW;
const H = SH;
const BG = "#04060E";
const SIZE = { width: W, height: H };

/* ------------------------------------------------------------------ */
/* 组 E 精修场景：EP.24 蛋白质 / EP.25 可控核聚变 / EP.26 AI 对齐        */
/* 所有关键动作由章节进度 p = clamp01(frame/(dur-1)) 驱动为一次性叙事     */
/* 每幕独立机位，主体保持在标题与数据卡之间的安全带内                     */
/* ------------------------------------------------------------------ */

const GOLD = "#D9B36A";
const STEEL = "#2B374A";
const MAROON = "#FF6B7A";
const AMBER = "#FFB86B";

const BOLT_GEOM = new THREE.CylinderGeometry(0.028, 0.028, 0.024, 6);
const BEAD_GEOM = new THREE.SphereGeometry(0.07, 14, 10);
const P_BEAD_GEOM = new THREE.SphereGeometry(0.048, 12, 9);

type InstItem = {
  pos: [number, number, number];
  rot?: [number, number, number];
  scale?: number | [number, number, number];
};

/** 实例化小件阵列：螺栓、刻度、焊盘等重复元素统一走 instancedMesh */
const InstField: React.FC<{
  geometry: THREE.BufferGeometry;
  items: InstItem[];
  color: string;
  metalness?: number;
  roughness?: number;
  emissive?: string;
  emissiveIntensity?: number;
  basic?: boolean;
  opacity?: number;
}> = ({ geometry, items, color, metalness = 0.92, roughness = 0.28, emissive, emissiveIntensity = 0, basic = false, opacity = 1 }) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    const dummy = new THREE.Object3D();
    items.forEach((it, i) => {
      dummy.position.set(it.pos[0], it.pos[1], it.pos[2]);
      const r = it.rot ?? [0, 0, 0];
      dummy.rotation.set(r[0], r[1], r[2]);
      const s = it.scale ?? 1;
      if (typeof s === "number") dummy.scale.setScalar(s);
      else dummy.scale.set(s[0], s[1], s[2]);
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
    m.computeBoundingSphere();
  }, [items]);
  return (
    <instancedMesh ref={ref} args={[geometry, undefined, items.length]}>
      {basic ? (
        <meshBasicMaterial
          color={color}
          transparent={opacity < 1}
          opacity={opacity}
          blending={opacity < 1 ? THREE.AdditiveBlending : THREE.NormalBlending}
          depthWrite={opacity >= 1}
        />
      ) : (
        <meshPhysicalMaterial
          color={color}
          metalness={metalness}
          roughness={roughness}
          emissive={emissive}
          emissiveIntensity={emissiveIntensity}
          clearcoat={0.35}
          envMapIntensity={1.7}
        />
      )}
    </instancedMesh>
  );
};

/** 沿曲线分布的氨基酸微球（实例化，支持逐颗颜色与尺寸） */
const BeadField: React.FC<{
  points: [number, number, number][];
  colors: string[];
  sizes?: number[];
  emissive: string;
}> = ({ points, colors, sizes, emissive }) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    const dummy = new THREE.Object3D();
    const c = new THREE.Color();
    points.forEach((pt, i) => {
      dummy.position.set(pt[0], pt[1], pt[2]);
      const s = sizes ? sizes[i] : 1;
      dummy.scale.setScalar(Math.max(0.001, s));
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
      c.set(colors[i % colors.length]);
      m.setColorAt(i, c);
    });
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.computeBoundingSphere();
  }, [points, colors, sizes]);
  return (
    <instancedMesh ref={ref} args={[P_BEAD_GEOM, undefined, points.length]}>
      <meshStandardMaterial color="#FFFFFF" metalness={0.3} roughness={0.34} emissive={emissive} emissiveIntensity={0.14} />
    </instancedMesh>
  );
};

/** 机加工圆台：金属底盘 + 同心刻线 + 外缘刻度 + 螺栓 */
const roundItems = (n: number, r: number, y: number, a0 = 0) =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2 + a0;
    return { pos: [Math.sin(a) * r, y, Math.cos(a) * r] as [number, number, number], rot: [0, a, 0] as [number, number, number] };
  });

const Bench: React.FC<{ radius: number; accent: string; glow: number; ticks?: number; bolts?: number }> = ({
  radius,
  accent,
  glow,
  ticks = 24,
  bolts = 8,
}) => {
  const pbr = usePbr();
  const tickItems = useMemo(() => roundItems(ticks, radius - 0.1, 0.108), [ticks, radius]);
  const boltItems = useMemo(() => roundItems(bolts, radius - 0.2, 0.112, 0.3), [bolts, radius]);
  return (
    <group>
      <mesh position={[0, 0.03, 0]} receiveShadow>
        <cylinderGeometry args={[radius, radius + 0.06, 0.1, 64]} />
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
      <mesh position={[0, 0.085, 0]} receiveShadow>
        <cylinderGeometry args={[radius - 0.1, radius - 0.08, 0.022, 64]} />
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
      <mesh position={[0, 0.099, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[radius - 0.22, 0.006, 6, 96]} />
        <meshBasicMaterial color={accent} transparent opacity={0.16 + glow * 0.3} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      <InstField geometry={TICK_GEOM} items={tickItems} color={accent} basic opacity={0.2 + glow * 0.3} />
      <InstField geometry={BOLT_GEOM} items={boltItems} color={STEEL} metalness={0.95} roughness={0.3} />
    </group>
  );
};

const TICK_GEOM = new THREE.BoxGeometry(0.085, 0.008, 0.016);

/* ================================================================== */
/* EP.24 · AI for Science / 蛋白质：从读序列、折叠预测到设计新分子       */
/* ================================================================== */

/* 蛋白质主链采样点：伸展链（序列态）与三螺旋束（折叠态），按 fold 插值 */
const P_EXTENDED: [number, number, number][] = Array.from({ length: 49 }, (_, i) => {
  const t = i / 48;
  return [(t - 0.5) * 1.86, 0.04 * Math.sin(t * Math.PI * 5), 0.05 * Math.cos(t * Math.PI * 4)];
});
const P_FOLDED: [number, number, number][] = Array.from({ length: 49 }, (_, i) => {
  const t = i / 48;
  const ang = t * Math.PI * 2 * 3.6;
  const r = 0.3 + 0.05 * Math.sin(t * Math.PI * 2.4);
  const spine = Math.sin((t - 0.5) * Math.PI * 1.1) * 0.24;
  return [spine + Math.cos(ang) * r, (t - 0.5) * 1.42, Math.sin(ang) * r];
});
const proteinPoints = (fold: number): THREE.Vector3[] => {
  const f = ease(fold);
  return P_EXTENDED.map((e, i) => {
    const b = P_FOLDED[i];
    const lift = Math.sin(f * Math.PI) * 0.1 * Math.sin((i / 48) * Math.PI * 3);
    return new THREE.Vector3(lerp(e[0], b[0], f), lerp(e[1], b[1], f) + lift, lerp(e[2], b[2], f));
  });
};

/* 几何：折叠龙门、序列匣、候选分子架、设计打印台、自动化实验台、英雄玻璃罩 */
const P_BENCH_PAD_GEOM = new RoundedBoxGeometry(1.32, 0.1, 0.86, 3, 0.04);
const P_TRAY_GEOM = new RoundedBoxGeometry(0.92, 0.07, 0.36, 3, 0.025);
const P_TRAY_LID_GEOM = new RoundedBoxGeometry(0.84, 0.03, 0.28, 2, 0.012);
const P_TRAY_DIV_GEOM = new RoundedBoxGeometry(0.024, 0.05, 0.24, 2, 0.008);
const P_STRIP_GEOM = new RoundedBoxGeometry(1.12, 0.035, 0.24, 2, 0.014);
const P_GANTRY_PAD_GEOM = new RoundedBoxGeometry(1.22, 0.12, 0.78, 3, 0.04);
const P_GANTRY_POST_GEOM = new RoundedBoxGeometry(0.13, 1.22, 0.17, 3, 0.03);
const P_GANTRY_HEAD_GEOM = new RoundedBoxGeometry(0.46, 0.2, 0.34, 3, 0.05);
const P_GANTRY_RAIL_GEOM = new RoundedBoxGeometry(0.9, 0.07, 0.12, 2, 0.02);
const P_NOZZLE_GEOM = new RoundedBoxGeometry(0.1, 0.12, 0.1, 2, 0.03);
const P_CELL_GEOM = new RoundedBoxGeometry(0.24, 0.1, 0.18, 2, 0.025);
const P_RACK_GEOM = new RoundedBoxGeometry(1.08, 0.09, 0.34, 3, 0.03);
const P_POCKET_GEOM = new RoundedBoxGeometry(1.12, 0.1, 0.5, 3, 0.03);
const P_CAROUSEL_GEOM = new RoundedBoxGeometry(1.5, 0.09, 0.5, 3, 0.03);
const P_SLOT_GEOM = new RoundedBoxGeometry(0.26, 0.11, 0.38, 2, 0.025);
const P_ARM_GEOM = new RoundedBoxGeometry(0.76, 0.09, 0.11, 3, 0.03);
const P_ANALYZER_GEOM = new RoundedBoxGeometry(0.66, 0.46, 0.5, 3, 0.06);
const P_DOME_BASE_GEOM = new RoundedBoxGeometry(0.86, 0.12, 0.86, 3, 0.04);

/* 候选分子（v2）：六枚构型各异的候选，架在结合口袋后上方 */
const P_CAND_XS = [-0.42, -0.252, -0.084, 0.084, 0.252, 0.42];
const P_CANDIDATES: { pos: [number, number, number]; atoms: { p: [number, number, number]; r: number; c: number }[] }[] = [
  { pos: [P_CAND_XS[0], 1.34, -0.22], atoms: [{ p: [0, 0, 0], r: 0.085, c: 0 }, { p: [0.11, 0.05, 0.02], r: 0.055, c: 2 }, { p: [-0.1, 0.07, -0.03], r: 0.06, c: 1 }, { p: [0.02, -0.1, 0.04], r: 0.05, c: 1 }] },
  { pos: [P_CAND_XS[1], 1.34, -0.22], atoms: [{ p: [0, 0, 0], r: 0.068, c: 1 }, { p: [0.085, 0.04, 0.02], r: 0.048, c: 2 }, { p: [-0.085, -0.02, 0], r: 0.048, c: 0 }] },
  { pos: [P_CAND_XS[2], 1.34, -0.22], atoms: [{ p: [0, 0, 0], r: 0.068, c: 1 }, { p: [0.08, -0.055, 0.02], r: 0.05, c: 2 }, { p: [0.03, 0.085, -0.02], r: 0.048, c: 0 }] },
  { pos: [P_CAND_XS[3], 1.34, -0.22], atoms: [{ p: [0, 0, 0], r: 0.072, c: 1 }, { p: [0.085, 0.045, 0], r: 0.048, c: 2 }, { p: [-0.08, 0.05, 0.02], r: 0.048, c: 2 }, { p: [0, -0.085, 0], r: 0.044, c: 0 }] },
  { pos: [P_CAND_XS[4], 1.34, -0.22], atoms: [{ p: [0, 0, 0], r: 0.068, c: 1 }, { p: [0.08, 0.045, 0.02], r: 0.048, c: 2 }, { p: [-0.075, -0.06, 0], r: 0.048, c: 0 }] },
  { pos: [P_CAND_XS[5], 1.34, -0.22], atoms: [{ p: [0, 0, 0], r: 0.068, c: 1 }, { p: [-0.08, 0.05, 0.02], r: 0.05, c: 2 }, { p: [0.075, -0.065, 0], r: 0.048, c: 0 }] },
];
const P_WINNER_START: [number, number, number] = [0, 1.34, -0.22];
const P_DOCK_POS: [number, number, number] = [0.0, 0.98, 0.06];

/* 结合口袋（v2）：半开口弧管围成的凹槽 */
const P_POCKET_CURVE = (() => {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 28; i += 1) {
    const t = i / 28;
    const a = -Math.PI * 0.8 + t * Math.PI * 1.6;
    const r = 0.34 + 0.04 * Math.sin(t * Math.PI * 3);
    pts.push(new THREE.Vector3(Math.cos(a) * r, 0.6 + Math.sin(a * 2) * 0.05, Math.sin(a) * r - 0.06));
  }
  return new THREE.CatmullRomCurve3(pts);
})();
const P_POCKET_TUBE = new THREE.TubeGeometry(P_POCKET_CURVE, 70, 0.065, 8, false);
const P_POCKET_BEADS = Array.from({ length: 15 }, (_, i) => {
  const pt = P_POCKET_CURVE.getPointAt(i / 14);
  return { pos: [pt.x, pt.y, pt.z] as [number, number, number], size: i % 2 === 0 ? 1.1 : 0.78 };
});

/* 自动化实验台（v4 俯视）：滑轨、四孔位、机械臂与检测站 */
const P_SLOT_XS = [-0.48, -0.16, 0.16, 0.48];
const P_ARM_PIVOT: [number, number, number] = [0.72, 0.2, 0.25];
const P_ARM_HOME: [number, number, number] = [0.86, 0.5, 0.34];
const P_ARM_PICK: [number, number, number] = [0.48, 0.42, -0.1];
const P_ARM_LIFT: [number, number, number] = [0.48, 0.68, -0.1];
const P_ARM_SWING: [number, number, number] = [-0.74, 0.68, 0.3];
const P_ARM_DROP: [number, number, number] = [-0.74, 0.38, 0.3];

/* 机位：宽景建立、中景绕行、两幕微距、一幕俯视、英雄推拉 */
const proteinCam = (v: number, p: number): Cam => {
  switch (v) {
    case 0: {
      // 建立镜头：高位缓慢推近，交代实验台、序列匣与折叠龙门
      const k = ease(p);
      const a = -0.42 + k * 0.3;
      const r = 10.2 - k * 1.5;
      return { pos: [Math.sin(a) * r, 2.1 - k * 0.3, Math.cos(a) * r], look: [0, -0.45 + k * 0.08, 0], fov: 42 };
    }
    case 1: {
      // 中景绕行：序列逐步飞入并折叠成三维结构
      const k = ease(p);
      const a = -0.34 + k * 0.64;
      const r = 6.9 - k * 0.8;
      return { pos: [Math.sin(a) * r, 2.02 - k * 0.16, Math.cos(a) * r], look: [0, 0.46, 0.05], fov: 42 };
    }
    case 2: {
      // 微距：贴近结合口袋，看候选分子从筛选架落入凹槽
      const k = ease(p);
      const a = 0.26 + k * 0.3;
      const r = 5.65 - k * 0.5;
      return { pos: [Math.sin(a) * r, 1.38 - k * 0.06, Math.cos(a) * r], look: [0.0, 0.52, 0.04], fov: 36 };
    }
    case 3: {
      // 微距特写：打印头沿主链游走，逐段"写出"全新蛋白质
      const k = ease(p);
      const a = -0.38 + k * 0.42;
      const r = 5.5 - k * 0.45;
      return { pos: [Math.sin(a) * r, 1.38 - k * 0.05, Math.cos(a) * r], look: [0.0, 0.55, 0.02], fov: 36 };
    }
    case 4: {
      // 俯视等距：看机械臂取板、移液、送入分析仪
      const k = ease(p);
      return { pos: [0.8, 7.0 - k * 0.5, 4.6 - k * 0.3], look: [0, -0.6, 0.12], fov: 38 };
    }
    default: {
      // 英雄镜头：低机位缓慢拉开，玻璃罩中的蛋白质成为主角
      const k = ease(p);
      const a = -0.18 - k * 0.28;
      const r = 9.2 - k * 0.7;
      return { pos: [Math.sin(a) * r, 1.9 - k * 0.06, Math.cos(a) * r], look: [0, -0.04, 0.04], fov: 42 };
    }
  }
};

export const ProteinScene: React.FC<SceneProps> = ({ frame, dur, v, accent, accentHot, accent2 }) => {
  const p = clamp01(frame / (dur - 1));
  const cam = proteinCam(v, p);
  const pbr = usePbr();
  const colors = [accent, accent2, accentHot];

  /* ---- 蛋白质主链：v0 折叠 / v1 序列成结构 / v3 打印生长 ---- */
  const showProtein = v === 0 || v === 1 || v === 3 || v === 5;
  const fold = v === 0 ? seg(p, 0.2, 0.8) : 1;
  const grow = v === 1 ? seg(p, 0.32, 0.86) : v === 3 ? seg(p, 0.1, 0.78) : 1;

  const { tubeGeo, beadPts, printTip } = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(proteinPoints(fold), false, "centripetal", 0.5);
    const geo = new THREE.TubeGeometry(curve, 160, 0.058, 8, false);
    if (grow < 1 && geo.index) {
      geo.setDrawRange(0, Math.floor((geo.index.count * grow) / 3) * 3);
    }
    const pts = Array.from({ length: 36 }, (_, i) => curve.getPointAt(i / 35));
    const tip = curve.getPointAt(Math.max(0.002, grow));
    return {
      tubeGeo: geo,
      beadPts: pts.map((pt) => [pt.x, pt.y, pt.z] as [number, number, number]),
      printTip: [tip.x, tip.y, tip.z] as [number, number, number],
    };
  }, [fold, grow]);

  const beadColors = useMemo(
    () => Array.from({ length: 36 }, (_, i) => (i % 7 === 0 ? accentHot : i % 3 === 0 ? accent2 : accent)),
    [accent, accentHot, accent2],
  );

  /* ---- 氨基酸微球位置：v0/v5 随主链、v1 从序列条飞入、v3 仅打印到当前处 ---- */
  const { beadPos, beadSize } = useMemo(() => {
    const pos: [number, number, number][] = [];
    const size: number[] = [];
    for (let i = 0; i < 36; i += 1) {
      const base = i % 7 === 0 ? 1.28 : 0.95;
      if (v === 1) {
        const a = clamp01((p - (0.06 + i * 0.012)) / 0.2);
        const start: [number, number, number] = [-0.72 + (i / 35) * 1.44, 0.66, 0.72];
        pos.push(arc3(start, beadPts[i], a, 0.2));
        size.push(base * clamp01(0.25 + a * 1.4));
      } else if (v === 3) {
        const t = i / 35;
        const show = clamp01((grow - t) * 24);
        pos.push(beadPts[i]);
        size.push(base * show);
      } else {
        pos.push(beadPts[i]);
        size.push(base);
      }
    }
    return { beadPos: pos, beadSize: size };
  }, [beadPts, v, p, grow]);

  /* ---- 折叠龙门的扫描光束（v0：p 0.05→0.86 自上而下扫过主链） ---- */
  const scanY0 = lerp(1.86, 0.42, seg(p, 0.04, 0.84));
  const scanOn0 = p > 0.03 && p < 0.88;

  /* ---- v2 候选分子筛选：p 0.05→0.34 扫描挑出命中，0.38→0.64 落入结合口袋 ---- */
  const screenIdx = p < 0.05 ? -1 : Math.min(5, Math.floor(((p - 0.05) / 0.28) * 6));
  const winnerFly = seg(p, 0.4, 0.66);
  const docked = seg(p, 0.64, 0.74);

  /* ---- v4 机械臂分段动作 ---- */
  const armPhase = p;
  const armTip: [number, number, number] =
    armPhase < 0.12
      ? P_ARM_HOME
      : armPhase < 0.26
        ? lerp3(P_ARM_HOME, P_ARM_PICK, seg(armPhase, 0.12, 0.26))
        : armPhase < 0.38
          ? lerp3(P_ARM_PICK, P_ARM_LIFT, seg(armPhase, 0.26, 0.38))
          : armPhase < 0.56
            ? lerp3(P_ARM_LIFT, P_ARM_SWING, seg(armPhase, 0.38, 0.56))
            : armPhase < 0.68
              ? lerp3(P_ARM_SWING, P_ARM_DROP, seg(armPhase, 0.56, 0.68))
              : P_ARM_DROP;
  const plateHeld = armPhase >= 0.2 && armPhase < 0.7;
  const armAngle = Math.atan2(-(armTip[2] - P_ARM_PIVOT[2]), armTip[0] - P_ARM_PIVOT[0]);
  const armReach = Math.max(0.24, Math.hypot(armTip[0] - P_ARM_PIVOT[0], armTip[2] - P_ARM_PIVOT[2]));
  const plateSlots = [0, 1, 2, 3].map((i) => ({
    x: P_SLOT_XS[i],
    lit: i === 3 ? 0 : seg(p, 0.72 + i * 0.06, 0.8 + i * 0.06),
    ok: i === 0 || i === 2,
  }));

  /* ---- v3 打印头世界坐标（与缩小的主链保持一致） ---- */
  const tipWorld: [number, number, number] =
    v === 3 ? [printTip[0] * 0.58, 1.02 + printTip[1] * 0.58, printTip[2] * 0.58] : printTip;

  /* ---- v5 玻璃罩展台：缓慢单次转动 + 收尾光晕 ---- */
  const heroTurn = lerp(-0.5, 0.35, ease(p));
  const heroPulse = seg(p, 0.5, 0.86);

  return (
    <ThreeStage {...SIZE} dpr={1.5} bg={BG} fog={[11, 32]} env={0.34} shadows filmic exposure={1.07} cam={cam}>
      <StudioLights keyIntensity={1.85} rimColor={accent} rimIntensity={v === 4 ? 6 : v === 2 || v === 3 ? 14 : 26} fillColor={accent2} />
      <CinemaEnv intensity={0.52} />
      <StageFloor y={-0.3} size={28} color="#05070F" />

      {/* 实验台：v2/v3 微距改用各自仪器底座，其余幕共用机加工圆台 */}
      {v === 0 || v === 1 || v === 4 || v === 5 ? (
        <Bench radius={v === 4 ? 1.22 : v === 0 ? 1.82 : 1.95} accent={accent} glow={v === 0 ? fold : 0.55} />
      ) : null}
      {/* v2/v3 微距：加一个深色圆形底垫压住地面反光，给微距一个落点 */}
      {v === 2 || v === 3 ? (
        <mesh position={[0, -0.02, 0]} receiveShadow>
          <cylinderGeometry args={[1.5, 1.56, 0.1, 56]} />
          <meshPhysicalMaterial color="#0A1220" metalness={0.9} roughness={0.4} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.4, 0.4)} envMapIntensity={1.4} />
        </mesh>
      ) : null}
      {/* v4 俯视：顶部局部补光，让实验台上的机构可读 */}
      {v === 4 ? <pointLight position={[0.3, 4.2, 1.6]} intensity={180} color={accentHot} distance={13} /> : null}

      {/* ---------------- 通用主体：蛋白质主链与氨基酸微球 ---------------- */}
      {showProtein ? (
        <group
          position={[0, v === 3 ? 1.02 : v === 5 ? 0.86 : 1.12, 0]}
          scale={v === 3 ? 0.58 : v === 5 ? 0.66 : 1}
          rotation={[0.06, v === 5 ? heroTurn : 0.08, 0]}
        >
          <mesh geometry={tubeGeo} castShadow>
            <meshPhysicalMaterial
              color="#6EA6C0"
              metalness={0.5}
              roughness={0.26}
              clearcoat={0.82}
              clearcoatRoughness={0.08}
              envMapIntensity={1.45}
              emissive={accent}
              emissiveIntensity={v === 0 ? 0.06 + fold * 0.1 : 0.12}
            />
          </mesh>
          <BeadField points={beadPos} colors={beadColors} sizes={beadSize} emissive={accent} />
        </group>
      ) : null}

      {/* ---------------- v0：折叠龙门 + 序列匣（宽景建立） ---------------- */}
      {v === 0 ? (
        <group>
          {/* 序列匣：左侧带刻度的进样托盘，卡片逐张推向中间 */}
          <group position={[-0.02, 0.1, 0.74]} rotation={[0, 0.03, 0]}>
            <mesh geometry={P_TRAY_GEOM} position={[0, 0.06, 0]} castShadow receiveShadow>
              <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.3, 0.3)} clearcoat={0.35} envMapIntensity={1.75} />
            </mesh>
            <mesh geometry={P_TRAY_LID_GEOM} position={[0, 0.1, 0]}>
              <meshPhysicalMaterial color="#0E1726" metalness={0.9} roughness={0.28} clearcoat={0.5} envMapIntensity={1.6} />
            </mesh>
            {[-0.38, -0.19, 0, 0.19, 0.38].map((x, i) => (
              <mesh key={i} geometry={P_TRAY_DIV_GEOM} position={[x, 0.085, 0.02]}>
                <meshPhysicalMaterial color="#222E42" metalness={0.9} roughness={0.3} envMapIntensity={1.6} />
              </mesh>
            ))}
            {/* 五张序列卡片：随折叠进度依次推入龙门 */}
            {[0, 1, 2, 3, 4].map((i) => {
              const push = seg(p, 0.08 + i * 0.1, 0.22 + i * 0.1);
              return (
                <group key={i} position={[lerp(-0.38 + i * 0.19, -0.02, push), 0.13, lerp(0.0, -0.16, push)]}>
                  <mesh geometry={P_CELL_GEOM} castShadow>
                    <meshPhysicalMaterial color="#103456" metalness={0.6} roughness={0.24} clearcoat={0.6} envMapIntensity={1.6} emissive={accent} emissiveIntensity={0.03 + push * 0.1} />
                  </mesh>
                  <mesh position={[0, 0.055, 0]}>
                    <boxGeometry args={[0.17, 0.012, 0.1]} />
                    <meshBasicMaterial color={push > 0.7 ? accentHot : accent2} transparent opacity={0.6 + push * 0.35} />
                  </mesh>
                </group>
              );
            })}
          </group>

          {/* 折叠龙门：门式支架 + 顶部扫描发射器 */}
          <group position={[0, 0.08, 0]}>
            <mesh geometry={P_GANTRY_PAD_GEOM} position={[0, 0.06, 0]} castShadow receiveShadow>
              <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} normalMap={pbr.aluN} normalScale={new THREE.Vector2(0.3, 0.3)} clearcoat={0.35} envMapIntensity={1.75} />
            </mesh>
            {[-0.62, 0.62].map((x) => (
              <mesh key={x} geometry={P_GANTRY_POST_GEOM} position={[x, 0.72, -0.24]} castShadow>
                <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.26} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.25, 0.25)} clearcoat={0.4} envMapIntensity={1.78} />
              </mesh>
            ))}
            <mesh geometry={P_GANTRY_HEAD_GEOM} position={[0, 1.4, -0.14]} castShadow>
              <meshPhysicalMaterial color="#162032" metalness={0.92} roughness={0.26} clearcoat={0.45} envMapIntensity={1.75} emissive={accent} emissiveIntensity={0.04 + seg(p, 0.08, 0.24) * 0.08} />
            </mesh>
            <mesh geometry={P_GANTRY_RAIL_GEOM} position={[0, 0.19, -0.24]}>
              <meshPhysicalMaterial color="#0E1726" metalness={0.9} roughness={0.3} clearcoat={0.4} envMapIntensity={1.6} />
            </mesh>
            {/* 导轨刻度 */}
            {[-0.3, -0.15, 0, 0.15, 0.3].map((x, i) => (
              <mesh key={i} position={[x, 1.51, 0.04]}>
                <boxGeometry args={[0.014, 0.012, 0.05]} />
                <meshBasicMaterial color={accent} transparent opacity={0.55} />
              </mesh>
            ))}
            {/* 发射器指示条与扫描面 */}
            <mesh position={[0, 1.31, 0.04]}>
              <boxGeometry args={[0.32, 0.02, 0.01]} />
              <meshBasicMaterial color={accentHot} transparent opacity={0.4 + seg(p, 0.05, 0.25) * 0.5} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
            {scanOn0 ? (
              <>
                <mesh position={[0, scanY0, 0]}>
                  <boxGeometry args={[1.02, 0.02, 0.52]} />
                  <meshBasicMaterial color={accentHot} transparent opacity={0.34} blending={THREE.AdditiveBlending} depthWrite={false} />
                </mesh>
                <Beam from={[0, 1.3, -0.05]} to={[0, scanY0, 0]} rTop={0.03} rBottom={0.26} color={accentHot} opacity={0.22} segments={16} />
              </>
            ) : null}
            {/* 同步指示灯：折叠完成后由琥珀转绿 */}
            {[-0.42, 0.42].map((x) => (
              <mesh key={x} position={[x, 0.2, 0.28]}>
                <sphereGeometry args={[0.032, 12, 8]} />
                <meshStandardMaterial
                  color={p < 0.8 ? AMBER : accent}
                  emissive={p < 0.8 ? AMBER : accent}
                  emissiveIntensity={1.3 + seg(p, 0.1, 0.3) * 0.8}
                  metalness={0.4}
                  roughness={0.3}
                />
              </mesh>
            ))}
          </group>

          {/* 折叠完成的一次性环波与状态光 */}
          <PulseRing position={[0, 0.2, 0]} radius={1.15} t={seg(p, 0.78, 0.94)} color={accent} />
          <GlowOrb position={[0, 1.16, 0]} radius={0.055} color={accent} hot={accentHot} pulse={0.15 + fold * 0.25} />
        </group>
      ) : null}

      {/* ---------------- v1：序列条 → 三维结构的装配台（中景绕行） ---------------- */}
      {v === 1 ? (
        <group>
          {/* 主链所在的预测腔底座 */}
          <group position={[0, 0.08, 0]}>
            <mesh geometry={P_BENCH_PAD_GEOM} position={[0, 0.05, 0]} castShadow receiveShadow>
              <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.3, 0.3)} clearcoat={0.35} envMapIntensity={1.75} />
            </mesh>
            <mesh position={[0, 0.12, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.62, 0.012, 8, 64]} />
              <meshBasicMaterial color={accent} transparent opacity={0.25 + grow * 0.45} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
            {/* 四角立柱与刻度 */}
            {[
              [-0.56, -0.34],
              [0.56, -0.34],
              [-0.56, 0.34],
              [0.56, 0.34],
            ].map(([x, z], i) => (
              <group key={i} position={[x, 0.14, z]}>
                <mesh position={[0, 0.11, 0]} castShadow>
                  <cylinderGeometry args={[0.035, 0.045, 0.22, 16]} />
                  <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.26} clearcoat={0.4} envMapIntensity={1.78} />
                </mesh>
                <mesh position={[0, 0.235, 0]}>
                  <sphereGeometry args={[0.022, 10, 8]} />
                  <meshStandardMaterial color={grow > 0.5 ? accent : AMBER} emissive={grow > 0.5 ? accent : AMBER} emissiveIntensity={1.4} metalness={0.4} roughness={0.3} />
                </mesh>
              </group>
            ))}
          </group>

          {/* 抬高支架上的序列条：氨基酸从这里依次飞入主链 */}
          <group position={[0, 0.48, 0.72]} rotation={[0, 0.02, 0]}>
            <mesh geometry={P_BENCH_PAD_GEOM} position={[0, 0.02, 0]} scale={[0.94, 0.6, 0.44]} castShadow receiveShadow>
              <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} normalMap={pbr.aluN} normalScale={new THREE.Vector2(0.25, 0.25)} clearcoat={0.35} envMapIntensity={1.75} />
            </mesh>
            {[-0.44, 0.44].map((x) => (
              <mesh key={x} position={[x, 0.06, 0]} castShadow>
                <cylinderGeometry args={[0.035, 0.045, 0.08, 16]} />
                <meshPhysicalMaterial color={GOLD} metalness={0.95} roughness={0.24} clearcoat={0.4} envMapIntensity={1.9} />
              </mesh>
            ))}
            <mesh geometry={P_STRIP_GEOM} position={[0, 0.13, 0]} castShadow receiveShadow>
              <meshPhysicalMaterial color="#1B2A40" metalness={0.88} roughness={0.28} normalMap={pbr.aluN} normalScale={new THREE.Vector2(0.25, 0.25)} clearcoat={0.5} envMapIntensity={1.7} />
            </mesh>
            {Array.from({ length: 12 }, (_, i) => (
              <mesh key={i} position={[-0.5 + i * 0.09, 0.152, 0.085]}>
                <boxGeometry args={[0.012, 0.01, 0.05]} />
                <meshBasicMaterial color={accent2} transparent opacity={0.55} />
              </mesh>
            ))}
            <mesh position={[-0.06, 0.152, -0.02]}>
              <boxGeometry args={[1.02, 0.012, 0.06]} />
              <meshBasicMaterial color={accent} transparent opacity={0.28} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
          </group>

          {/* 扫描预测环：沿主链自上而下扫一次，路径为一次性事件 */}
          {p > 0.06 && p < 0.9 ? (
            <mesh position={[0, lerp(1.95, 0.4, seg(p, 0.08, 0.84)), 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.64, 0.016, 8, 60]} />
              <meshBasicMaterial color={accentHot} transparent opacity={Math.sin(seg(p, 0.06, 0.9) * Math.PI) * 0.8} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
          ) : null}
          <Beam from={[0, 2.05, 0]} to={[0, 1.15, 0]} rTop={0.04} rBottom={0.8} color={accent} opacity={0.08 + grow * 0.05} segments={22} />
          <PulseRing position={[0, 0.98, 0]} radius={0.78} t={seg(p, 0.78, 0.95)} color={accentHot} />
        </group>
      ) : null}

      {/* ---------------- v2：候选分子筛选与结合口袋（微距） ---------------- */}
      {v === 2 ? (
        <group>
          {/* 立柱基座与顶板 */}
          <mesh position={[0, 0.62, 0.06]} castShadow receiveShadow>
            <cylinderGeometry args={[0.4, 0.46, 0.42, 36]} />
            <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.3, 0.3)} clearcoat={0.35} envMapIntensity={1.75} />
          </mesh>
          <mesh geometry={P_POCKET_GEOM} position={[0, 0.86, 0.06]} castShadow receiveShadow>
            <meshPhysicalMaterial color="#22304A" metalness={0.92} roughness={0.28} normalMap={pbr.aluN} normalScale={new THREE.Vector2(0.25, 0.25)} clearcoat={0.45} envMapIntensity={1.72} />
          </mesh>
          <mesh position={[0, 0.915, 0.06]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.46, 0.01, 8, 60]} />
            <meshBasicMaterial color={accent} transparent opacity={0.18 + docked * 0.45} blending={THREE.AdditiveBlending} depthWrite={false} />
          </mesh>

          {/* 结合口袋：弧管 + 簇球（开口朝向筛选架） */}
          <group position={[0, 0.3, 0.04]}>
            <mesh geometry={P_POCKET_TUBE} castShadow>
              <meshPhysicalMaterial color="#5E97B2" metalness={0.5} roughness={0.26} clearcoat={0.82} envMapIntensity={1.45} emissive={accent2} emissiveIntensity={0.1 + docked * 0.22} />
            </mesh>
            {P_POCKET_BEADS.map((b, i) => (
              <mesh key={i} position={b.pos} scale={b.size * 0.78}>
                <sphereGeometry args={[0.06, 12, 9]} />
                <meshStandardMaterial color={i % 3 === 0 ? accent2 : accent} emissive={i % 3 === 0 ? accent2 : accent} emissiveIntensity={0.16 + docked * 0.26} metalness={0.35} roughness={0.3} />
              </mesh>
            ))}
          </group>

          {/* 口袋两侧的识别触须（短柱，带指示头） */}
          {[-1, 1].map((s) => (
            <group key={s} position={[s * 0.36, 0.98, 0.12]}>
              <mesh castShadow>
                <cylinderGeometry args={[0.018, 0.026, 0.24, 12]} />
                <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.26} clearcoat={0.4} envMapIntensity={1.78} />
              </mesh>
              <mesh position={[0, 0.13, 0]}>
                <sphereGeometry args={[0.026, 12, 8]} />
                <meshStandardMaterial color={docked > 0.5 ? accent : AMBER} emissive={docked > 0.5 ? accent : AMBER} emissiveIntensity={1.4} metalness={0.4} roughness={0.3} />
              </mesh>
            </group>
          ))}

          {/* 筛选架：六枚候选分子，扫描光束自左向右挑选 */}
          <mesh geometry={P_RACK_GEOM} position={[0, 1.2, -0.22]} castShadow receiveShadow>
            <meshPhysicalMaterial color="#22304A" metalness={0.92} roughness={0.28} normalMap={pbr.aluN} normalScale={new THREE.Vector2(0.25, 0.25)} clearcoat={0.45} envMapIntensity={1.72} />
          </mesh>
          {[-0.46, 0.46].map((x) => (
            <mesh key={x} position={[x, 1.03, -0.22]} castShadow>
              <cylinderGeometry args={[0.024, 0.03, 0.3, 12]} />
              <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.26} clearcoat={0.4} envMapIntensity={1.78} />
            </mesh>
          ))}
          {P_CANDIDATES.map((cand, i) => {
            const isWinner = i === 0;
            const screened = screenIdx >= 0 && i <= screenIdx;
            const isReject = screened && !isWinner && (i <= screenIdx - 2 || p > 0.34);
            const hidden = isWinner && winnerFly > 0.02;
            const col = isReject ? MAROON : isWinner && screened ? accentHot : accent2;
            return (
              <group
                key={i}
                position={hidden ? lerp3(P_WINNER_START, P_DOCK_POS, winnerFly) : isReject && p > 0.34 ? [cand.pos[0], 1.27, cand.pos[2]] : cand.pos}
                scale={isReject && p > 0.34 ? 0.86 : 1}
              >
                {cand.atoms.map((a, ai) => (
                  <mesh key={ai} position={a.p} castShadow>
                    <sphereGeometry args={[a.r * 0.86, 14, 10]} />
                    <meshStandardMaterial
                      color={isReject ? MAROON : a.c === 0 ? accentHot : a.c === 2 ? accent2 : accent}
                      emissive={col}
                      emissiveIntensity={isReject ? 0.16 : screened ? 0.55 : 0.22}
                      metalness={0.4}
                      roughness={0.28}
                    />
                  </mesh>
                ))}
              </group>
            );
          })}
          {/* 筛选扫描条：一次性左→右扫过 */}
          {screenIdx >= 0 && p < 0.4 ? (
            <mesh position={[P_CANDIDATES[Math.min(5, screenIdx + 0.4)].pos[0], 1.42, -0.18]}>
              <boxGeometry args={[0.02, 0.22, 0.2]} />
              <meshBasicMaterial color={accentHot} transparent opacity={0.5} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
          ) : null}
          {/* 命中分子的飞行弧迹与落位环波 */}
          {winnerFly > 0.04 && winnerFly < 0.98 ? (
            <Beam
              from={arc3(P_WINNER_START, P_DOCK_POS, winnerFly, 0.22)}
              to={P_DOCK_POS}
              rTop={0.03}
              rBottom={0.06}
              color={accentHot}
              opacity={0.32}
              segments={12}
            />
          ) : null}
          <PulseRing position={P_DOCK_POS} rotation={[Math.PI / 2, 0, 0]} radius={0.4} t={seg(p, 0.64, 0.84)} color={accentHot} />
          <GlowOrb position={[0, 0.98, 0.06]} radius={0.05} color={accent} hot={accentHot} pulse={docked * 0.8} />
        </group>
      ) : null}

      {/* ---------------- v3：从头设计新蛋白质的打印台（微距特写） ---------------- */}
      {v === 3 ? (
        <group>
          {/* 打印床基座与网格台面 */}
          <mesh position={[0, 0.36, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.27, 0.36, 0.5, 32]} />
            <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.3, 0.3)} clearcoat={0.35} envMapIntensity={1.75} />
          </mesh>
          <mesh position={[0, 0.62, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.42, 0.44, 0.06, 40]} />
            <meshPhysicalMaterial color="#22304A" metalness={0.92} roughness={0.28} normalMap={pbr.aluN} normalScale={new THREE.Vector2(0.25, 0.25)} clearcoat={0.45} envMapIntensity={1.72} />
          </mesh>
          <mesh position={[0, 0.653, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.36, 40]} />
            <meshPhysicalMaterial color="#0B1420" metalness={0.7} roughness={0.4} envMapIntensity={1.4} />
          </mesh>
          {[-0.18, 0, 0.18].map((x) => (
            <mesh key={x} position={[x, 0.658, 0]}>
              <boxGeometry args={[0.006, 0.004, 0.68]} />
              <meshBasicMaterial color={accent} transparent opacity={0.26} />
            </mesh>
          ))}
          {[-0.18, 0, 0.18].map((z) => (
            <mesh key={`h${z}`} position={[0, 0.658, z]}>
              <boxGeometry args={[0.68, 0.004, 0.006]} />
              <meshBasicMaterial color={accent} transparent opacity={0.26} />
            </mesh>
          ))}
          <mesh position={[0, 0.66, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.34, 0.01, 8, 56]} />
            <meshBasicMaterial color={accent2} transparent opacity={0.5} blending={THREE.AdditiveBlending} depthWrite={false} />
          </mesh>

          {/* 打印龙门：立柱 + 顶部导轨 + 跟随生长点的打印头 */}
          <mesh position={[-0.58, 0.66, -0.26]} castShadow>
            <boxGeometry args={[0.2, 0.09, 0.24]} />
            <meshPhysicalMaterial color="#26344A" metalness={0.93} roughness={0.26} clearcoat={0.4} envMapIntensity={1.75} />
          </mesh>
          <mesh position={[-0.58, 1.06, -0.26]} castShadow>
            <boxGeometry args={[0.09, 0.86, 0.13]} />
            <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.26} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.25, 0.25)} clearcoat={0.4} envMapIntensity={1.78} />
          </mesh>
          <mesh position={[-0.02, 1.5, -0.26]} castShadow>
            <boxGeometry args={[1.16, 0.07, 0.13]} />
            <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.26} clearcoat={0.4} envMapIntensity={1.78} />
          </mesh>
          {[0.1, 0.3, 0.5].map((x, i) => (
            <mesh key={i} position={[x, 1.5, -0.185]}>
              <boxGeometry args={[0.07, 0.018, 0.018]} />
              <meshBasicMaterial color={accent} transparent opacity={0.5} />
            </mesh>
          ))}
          {/* 滑车与竖向打印臂 */}
          <mesh position={[tipWorld[0], 1.45, -0.12]} castShadow>
            <boxGeometry args={[0.17, 0.1, 0.22]} />
            <meshPhysicalMaterial color="#26344A" metalness={0.93} roughness={0.26} clearcoat={0.45} envMapIntensity={1.75} emissive={accent} emissiveIntensity={0.1} />
          </mesh>
          <mesh position={[tipWorld[0], (1.4 + tipWorld[1] + 0.14) / 2, tipWorld[2] - 0.02]} castShadow>
            <cylinderGeometry args={[0.02, 0.02, Math.max(0.04, 1.4 - tipWorld[1] - 0.14), 12]} />
            <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.24} envMapIntensity={1.9} />
          </mesh>
          <mesh geometry={P_NOZZLE_GEOM} position={[tipWorld[0], tipWorld[1] + 0.1, tipWorld[2]]} castShadow>
            <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} clearcoat={0.4} envMapIntensity={1.9} />
          </mesh>
          <mesh position={[tipWorld[0], tipWorld[1] + 0.03, tipWorld[2]]}>
            <sphereGeometry args={[0.03, 12, 8]} />
            <meshBasicMaterial color={accentHot} />
          </mesh>
          {/* 喷嘴到生长点的打印光束 */}
          {grow > 0.02 && grow < 0.98 ? (
            <Beam from={[tipWorld[0], tipWorld[1] + 0.04, tipWorld[2]]} to={tipWorld} rTop={0.016} rBottom={0.028} color={accentHot} opacity={0.4} segments={8} />
          ) : null}
          <PulseRing position={[0, 0.66, 0]} rotation={[Math.PI / 2, 0, 0]} radius={0.4} t={seg(p, 0.78, 0.95)} color={accent} />
          <GlowOrb position={tipWorld} radius={0.035} color={accent} hot={accentHot} pulse={grow > 0.02 && grow < 0.98 ? 0.75 : 0.15} />
        </group>
      ) : null}

      {/* ---------------- v4：机械臂湿实验闭环（俯视） ---------------- */}
      {v === 4 ? (
        <group>
          {/* 样品滑轨与四个孔位 */}
          <mesh geometry={P_CAROUSEL_GEOM} position={[0, 0.15, -0.06]} castShadow receiveShadow>
            <meshPhysicalMaterial color="#3B4B62" metalness={0.92} roughness={0.3} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.3, 0.3)} clearcoat={0.35} envMapIntensity={1.7} />
          </mesh>
          {plateSlots.map((s, i) => (
            <group key={i} position={[s.x, 0.19, -0.06]}>
              <mesh geometry={P_SLOT_GEOM} position={[0, 0.03, 0]} receiveShadow>
                <meshPhysicalMaterial color="#17283C" metalness={0.85} roughness={0.3} clearcoat={0.45} envMapIntensity={1.65} emissive={s.lit > 0.05 ? (s.ok ? accent : MAROON) : "#000000"} emissiveIntensity={s.lit * 0.3} />
              </mesh>
              {/* 待测样品板：3 号位被取走后其余三块留在孔位 */}
              {i !== 3 ? (
                <mesh geometry={P_CELL_GEOM} position={[0, 0.13, 0]} scale={[1.02, 0.95, 1.75]} castShadow>
                  <meshPhysicalMaterial color="#2A6C9E" metalness={0.55} roughness={0.24} clearcoat={0.65} envMapIntensity={1.65} emissive={accent2} emissiveIntensity={0.3} />
                </mesh>
              ) : null}
              {/* 孔位结果灯：分析完成后依次亮起（绿=通过，红=未通过） */}
              <mesh position={[0, 0.045, 0.19]}>
                <boxGeometry args={[0.15, 0.02, 0.035]} />
                <meshBasicMaterial color={s.lit > 0.05 ? (s.ok ? accent : MAROON) : "#3A4A62"} transparent opacity={0.45 + s.lit * 0.55} />
              </mesh>
            </group>
          ))}
          {/* 被机械臂夹持的样品板 */}
          {plateHeld ? (
            <mesh geometry={P_CELL_GEOM} position={[armTip[0], 0.36, armTip[2]]} rotation={[0, 0.1, 0]} scale={[1.02, 0.95, 1.75]} castShadow>
              <meshPhysicalMaterial color="#2A6C9E" metalness={0.55} roughness={0.24} clearcoat={0.65} envMapIntensity={1.65} emissive={accent2} emissiveIntensity={0.5} />
            </mesh>
          ) : null}

          {/* 检测站（左前）：带状态屏与液相柱 */}
          <group position={[-0.74, 0.14, 0.44]} rotation={[0, 0.28, 0]}>
            <mesh geometry={P_ANALYZER_GEOM} position={[0, 0.23, 0]} castShadow receiveShadow>
              <meshPhysicalMaterial color="#33465E" metalness={0.92} roughness={0.26} normalMap={pbr.aluN} normalScale={new THREE.Vector2(0.25, 0.25)} clearcoat={0.45} envMapIntensity={1.72} emissive={accent2} emissiveIntensity={0.05} />
            </mesh>
            {/* 进样槽 */}
            <mesh position={[0, 0.47, -0.08]}>
              <boxGeometry args={[0.36, 0.02, 0.18]} />
              <meshBasicMaterial color={armPhase > 0.68 ? accent2 : "#3A4A62"} transparent opacity={armPhase > 0.68 ? 0.9 : 0.6} />
            </mesh>
            {/* 正面状态屏 */}
            <mesh position={[0, 0.24, 0.26]}>
              <boxGeometry args={[0.46, 0.26, 0.02]} />
              <meshBasicMaterial color="#0C2236" />
            </mesh>
            {[0, 1, 2].map((i) => {
              const fill = seg(p, 0.7 + i * 0.06, 0.8 + i * 0.06);
              return (
                <mesh key={i} position={[-0.13 + i * 0.13, 0.16 + fill * 0.06, 0.273]}>
                  <boxGeometry args={[0.07, 0.04 + fill * 0.13, 0.012]} />
                  <meshBasicMaterial color={i === 1 ? MAROON : accent} transparent opacity={0.35 + fill * 0.65} />
                </mesh>
              );
            })}
            {/* 顶部指示灯 */}
            <mesh position={[0.22, 0.5, 0.14]}>
              <sphereGeometry args={[0.04, 12, 8]} />
              <meshStandardMaterial color={armPhase > 0.68 ? accent2 : AMBER} emissive={armPhase > 0.68 ? accent2 : AMBER} emissiveIntensity={1.6} metalness={0.4} roughness={0.3} />
            </mesh>
          </group>

          {/* 机械臂：立柱 + 摆臂 + 夹爪（摆角由一次性取放行程决定） */}
          <group position={P_ARM_PIVOT}>
            <mesh position={[0, 0.4, 0]} castShadow>
              <cylinderGeometry args={[0.085, 0.1, 0.7, 20]} />
              <meshPhysicalMaterial color="#3B4B62" metalness={0.94} roughness={0.26} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.25, 0.25)} clearcoat={0.4} envMapIntensity={1.78} />
            </mesh>
            <mesh position={[0, 0.66, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.1, 0.022, 8, 32]} />
              <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} clearcoat={0.4} envMapIntensity={1.9} />
            </mesh>
            <group position={[0, 0.7, 0]} rotation={[0, armAngle, 0]}>
              <mesh geometry={P_ARM_GEOM} position={[armReach / 2, 0, 0]} scale={[armReach / 0.76, 1.1, 1.1]} castShadow>
                <meshPhysicalMaterial color="#3B4B62" metalness={0.92} roughness={0.28} clearcoat={0.4} envMapIntensity={1.75} />
              </mesh>
              <mesh position={[armReach / 2, 0.062, 0]}>
                <boxGeometry args={[Math.max(0.1, armReach * 0.72), 0.016, 0.03]} />
                <meshBasicMaterial color={accent} transparent opacity={0.6} blending={THREE.AdditiveBlending} depthWrite={false} />
              </mesh>
              <mesh position={[armReach, -0.04, 0]} castShadow>
                <cylinderGeometry args={[0.07, 0.055, 0.18, 18]} />
                <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.26} clearcoat={0.4} envMapIntensity={1.78} />
              </mesh>
              {[-1, 1].map((s) => (
                <mesh key={s} position={[armReach, -0.15, s * 0.085]} rotation={[s * 0.14, 0, 0]}>
                  <boxGeometry args={[0.055, 0.13, 0.035]} />
                  <meshPhysicalMaterial color={GOLD} metalness={0.95} roughness={0.24} envMapIntensity={1.85} />
                </mesh>
              ))}
            </group>
          </group>
          {/* 取板落位环波（一次性） */}
          <PulseRing position={[P_SLOT_XS[3], 0.28, -0.06]} radius={0.3} t={seg(p, 0.22, 0.36)} color={accentHot} />
          <PulseRing position={[-0.74, 0.34, 0.44]} radius={0.52} t={seg(p, 0.7, 0.88)} color={accent} />
        </group>
      ) : null}

      {/* ---------------- v5：玻璃罩中的 AI 科学家英雄镜头（宽景推拉） ---------------- */}
      {v === 5 ? (
        <group>
          {/* 玻璃罩基座 + 金色箍环 */}
          <group position={[0, 0.12, 0]}>
            <mesh geometry={P_DOME_BASE_GEOM} position={[0, 0.08, 0]} castShadow receiveShadow>
              <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.3, 0.3)} clearcoat={0.4} envMapIntensity={1.78} />
            </mesh>
            <mesh position={[0, 0.16, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.44, 0.028, 10, 56]} />
              <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} clearcoat={0.4} envMapIntensity={1.9} />
            </mesh>
            {/* 钟罩：半透玻璃（内径足够容纳缩小后的蛋白质） */}
            <mesh position={[0, 0.68, 0]} castShadow>
              <cylinderGeometry args={[0.42, 0.46, 1.04, 40, 1, true]} />
              <meshPhysicalMaterial
                color="#D7E8FF"
                transmission={0.86}
                thickness={0.16}
                ior={1.44}
                roughness={0.04}
                metalness={0}
                clearcoat={1}
                clearcoatRoughness={0.05}
                envMapIntensity={1.45}
                transparent
                opacity={0.5}
                side={THREE.DoubleSide}
              />
            </mesh>
            <mesh position={[0, 1.2, 0]} castShadow>
              <sphereGeometry args={[0.42, 36, 18, 0, Math.PI * 2, 0, Math.PI / 2]} />
              <meshPhysicalMaterial color="#D7E8FF" transmission={0.86} thickness={0.16} ior={1.44} roughness={0.04} clearcoat={1} envMapIntensity={1.45} transparent opacity={0.5} />
            </mesh>
            <mesh position={[0, 1.64, 0]}>
              <sphereGeometry args={[0.05, 16, 12]} />
              <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.2} envMapIntensity={1.9} />
            </mesh>
          </group>

          {/* 左侧：自动化移液臂（示意机器人实验室） */}
          <group position={[-1.28, 0.1, 0.42]} rotation={[0, 0.4, 0]}>
            <mesh position={[0, 0.34, 0]} castShadow>
              <cylinderGeometry args={[0.1, 0.13, 0.62, 22]} />
              <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.25, 0.25)} clearcoat={0.4} envMapIntensity={1.75} />
            </mesh>
            <mesh position={[0, 0.66, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.11, 0.02, 8, 36]} />
              <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} envMapIntensity={1.9} />
            </mesh>
            <group rotation={[0, lerp(0.4, -0.5, ease(seg(p, 0.15, 0.62))), 0]}>
              <mesh position={[0, 0.78, 0.18]} rotation={[0.35, 0, 0]} castShadow>
                <boxGeometry args={[0.07, 0.07, 0.5]} />
                <meshPhysicalMaterial color="#26344A" metalness={0.92} roughness={0.26} clearcoat={0.4} envMapIntensity={1.75} />
              </mesh>
              <mesh position={[0, 0.7, 0.42]}>
                <cylinderGeometry args={[0.03, 0.018, 0.26, 12]} />
                <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} envMapIntensity={1.9} />
              </mesh>
              <mesh position={[0, 0.55, 0.42]}>
                <sphereGeometry args={[0.022, 10, 8]} />
                <meshBasicMaterial color={accent2} />
              </mesh>
            </group>
            {[-1, 1].map((s) => (
              <mesh key={s} position={[s * 0.18, 0.1, 0.16]} castShadow>
                <cylinderGeometry args={[0.055, 0.065, 0.2, 16]} />
                <meshPhysicalMaterial color="#103456" metalness={0.6} roughness={0.24} clearcoat={0.6} envMapIntensity={1.6} emissive={accent2} emissiveIntensity={0.14} />
              </mesh>
            ))}
          </group>

          {/* 右侧：结构预测数据塔（三块屏逐级点亮，背后有支柱相连） */}
          <group position={[1.3, 0.1, 0.1]} rotation={[0, -0.5, 0]}>
            <mesh position={[0, 0.5, -0.1]} castShadow>
              <boxGeometry args={[0.06, 0.68, 0.06]} />
              <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} clearcoat={0.4} envMapIntensity={1.75} />
            </mesh>
            <mesh position={[0, 0.88, -0.1]} castShadow>
              <boxGeometry args={[0.03, 0.06, 0.03]} />
              <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} envMapIntensity={1.9} />
            </mesh>
            {[0, 1, 2].map((i) => {
              const on = seg(p, 0.25 + i * 0.12, 0.45 + i * 0.12);
              return (
                <group key={i} position={[0, 0.24 + i * 0.29, 0]}>
                  <mesh geometry={P_CELL_GEOM} scale={[1.1, 0.78, 0.92]} castShadow>
                    <meshPhysicalMaterial color="#0C1626" metalness={0.85} roughness={0.24} clearcoat={0.62} envMapIntensity={1.7} emissive={colors[i]} emissiveIntensity={0.06 + on * 0.3} />
                  </mesh>
                  <mesh position={[0, 0.015, 0.098]}>
                    <boxGeometry args={[0.17, 0.028, 0.008]} />
                    <meshBasicMaterial color={on > 0.5 ? colors[i] : "#44546E"} transparent opacity={0.5 + on * 0.42} />
                  </mesh>
                  <mesh position={[-0.04 + on * 0.04, -0.03, 0.098]}>
                    <boxGeometry args={[0.09, 0.014, 0.008]} />
                    <meshBasicMaterial color={accent2} transparent opacity={0.32 + on * 0.35} />
                  </mesh>
                </group>
              );
            })}
            <mesh position={[0, 0.1, 0]} castShadow>
              <cylinderGeometry args={[0.13, 0.17, 0.16, 20]} />
              <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} clearcoat={0.4} envMapIntensity={1.75} />
            </mesh>
          </group>

          <PulseRing position={[0, 0.2, 0]} radius={1.7} t={seg(p, 0.5, 0.9)} color={accent} />
          <Beam from={[0, 1.78, 0]} to={[0, 2.4, 0]} rTop={0.02} rBottom={0.2} color={accentHot} opacity={0.06 + heroPulse * 0.1} segments={14} />
          <GlowOrb position={[0, 1.8, 0]} radius={0.04} color={accentHot} hot="#FFFFFF" pulse={heroPulse * 0.8} />
          <Dust frame={frame} count={54} radius={2.7} yTop={3.2} yBottom={-0.1} color={accentHot} size={0.016} opacity={0.34} />
        </group>
      ) : null}

      {/* 环境尘埃：轻量，不与主体打架 */}
      {v !== 5 ? <Dust frame={frame} count={54} radius={2.8} yTop={3.2} yBottom={-0.1} color={accentHot} size={0.016} opacity={0.34} /> : null}
    </ThreeStage>
  );
};

/* ================================================================== */
/* EP.25 · 可控核聚变：人造太阳、磁约束、超导磁体、Q>1、工程与未来电网   */
/* ================================================================== */

const F_R = 1.15;
const F_CY = 1.15;
const F_COIL_ANGLES = Array.from({ length: 12 }, (_, i) => (i / 12) * Math.PI * 2 + Math.PI / 12);
const F_COIL_GEO = new THREE.TorusGeometry(0.8, 0.052, 10, 56);
const F_COIL_IN_GEO = new THREE.TorusGeometry(0.7, 0.032, 8, 48);
const F_COIL_GLOW_GEO = new THREE.TorusGeometry(0.8, 0.014, 6, 56);
const F_CLAMP_GEOM = new RoundedBoxGeometry(0.22, 0.14, 0.2, 2, 0.03);
const F_CELL_GEOM = new RoundedBoxGeometry(0.24, 0.13, 0.22, 2, 0.025);
const F_TANK_BASE_GEOM = new RoundedBoxGeometry(0.42, 0.1, 0.36, 3, 0.03);
const F_PIPE_FUEL = (() => {
  const c = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.42, 0.46, 0.32),
    new THREE.Vector3(-1.34, 0.26, 0.3),
    new THREE.Vector3(-1.08, 0.16, 0.2),
  ]);
  return new THREE.TubeGeometry(c, 24, 0.035, 8, false);
})();
const F_FUEL_TANK_POS: [number, number, number] = [-1.66, 0.1, 0.32];
const F_ENERGY_TOWER_POS: [number, number, number] = [1.66, 0.1, 0.32];

/* 磁约束（v1）：后侧弧形真空室外壁 + 环向场线圈 + 螺旋磁力线 */
const F_VESSEL_ARC = Math.PI * 1.22;
const F_FIELD_CURVE = (phase: number) => {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 72; i += 1) {
    const t = i / 72;
    const phi = t * Math.PI * 2;
    const theta = phi * 6 + phase;
    const rad = F_R + Math.cos(theta) * 0.27;
    pts.push(new THREE.Vector3(Math.cos(phi) * rad, F_CY + Math.sin(theta) * 0.27, Math.sin(phi) * rad));
  }
  return new THREE.CatmullRomCurve3(pts);
};
const F_FIELD_CURVES = [0, Math.PI].map((ph) => F_FIELD_CURVE(ph));

/* 超导磁体微距（v2）：三组环向场线圈 + 铜绕组 + 冷却管路 */
const F_MACRO_COIL_XS = [-0.5, 0, 0.5];
const F_MACRO_COIL_Y = 1.0;
const F_MACRO_COIL_R = 0.42;
const F_MACRO_COIL_GEO = new THREE.TorusGeometry(F_MACRO_COIL_R, 0.055, 10, 56);
const F_MACRO_WIND_GEO = new THREE.TorusGeometry(F_MACRO_COIL_R - 0.085, 0.032, 8, 48);
const F_MACRO_CAGE_GEOM = new RoundedBoxGeometry(0.5, 0.16, 0.24, 3, 0.035);
const F_COOLANT_PIPE = (() => {
  const c = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.8, 0.36, -0.12),
    new THREE.Vector3(-0.56, 0.24, -0.16),
    new THREE.Vector3(0, 0.22, -0.2),
    new THREE.Vector3(0.56, 0.24, -0.16),
    new THREE.Vector3(0.8, 0.36, -0.12),
  ]);
  return new THREE.TubeGeometry(c, 40, 0.036, 8, false);
})();
const F_FIELD_ARC_CURVE = (dir: number) => {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 24; i += 1) {
    const t = i / 24;
    const u = t * 2 - 1;
    pts.push(new THREE.Vector3(dir * u * 0.44, 0.8 + Math.cos(u * Math.PI * 0.5) * 0.48, 0.08));
  }
  return new THREE.CatmullRomCurve3(pts);
};
const F_FIELD_ARCS = [F_FIELD_ARC_CURVE(-1), F_FIELD_ARC_CURVE(1)];
const F_DIAL_TICK_GEOM = new THREE.BoxGeometry(0.014, 0.04, 0.012);

/* 能量增益微距（v3）：激光靶室 + 输入/输出能量塔 */
const F_TARGET_BASE_GEOM = new RoundedBoxGeometry(0.64, 0.1, 0.44, 3, 0.03);
const F_TARGET_CAP_GEOM = new THREE.CylinderGeometry(0.14, 0.14, 0.06, 24);
const F_LENS_POS = Array.from({ length: 6 }, (_, i) => {
  const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
  return { a, pos: [Math.cos(a) * 0.54, 1.0 + Math.sin(a) * 0.54, 0.02] as [number, number, number], rot: [0, 0, a] as [number, number, number] };
});
const F_LASER_LENS_GEOM = new RoundedBoxGeometry(0.13, 0.13, 0.2, 3, 0.03);
const F_ENERGY_BASE_GEOM = new RoundedBoxGeometry(0.34, 0.08, 0.32, 3, 0.025);

/* 工程化难题（v4）：包层模块 + 中子轰击 + 氚增殖管路 + 寿命表盘 */
const F_BLANKET_COUNT = 7;
const F_BLANKET_PHI = Array.from({ length: F_BLANKET_COUNT }, (_, i) => ((i - 3) / 3) * 0.86);
const F_BLANKET_POS = (phi: number): [number, number, number] => [Math.sin(phi) * 1.16, 0.94, 0.44 - Math.cos(phi) * 1.16];
const F_BLANKET_GEOM = new RoundedBoxGeometry(0.3, 0.56, 0.15, 3, 0.03);
const F_TILE_GEOM = new RoundedBoxGeometry(0.085, 0.15, 0.03, 2, 0.01);
const F_TILE_FRONT: [number, number, number][] = [
  [-0.072, 0.17, 0.082],
  [0.072, 0.17, 0.082],
  [0, 0.05, 0.082],
  [-0.072, -0.07, 0.082],
  [0.072, -0.07, 0.082],
  [0, -0.19, 0.082],
];
const F_TRITIUM_PIPE = (() => {
  const c = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.06, 0.62, -0.4),
    new THREE.Vector3(0.46, 0.5, 0.1),
    new THREE.Vector3(0.86, 0.56, 0.42),
    new THREE.Vector3(0.86, 0.44, 0.56),
  ]);
  return new THREE.TubeGeometry(c, 34, 0.038, 8, false);
})();
const F_TRITIUM_CURVE = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0.06, 0.62, -0.4),
  new THREE.Vector3(0.46, 0.5, 0.1),
  new THREE.Vector3(0.86, 0.56, 0.42),
  new THREE.Vector3(0.86, 0.44, 0.56),
]);
const F_NEUTRONS = Array.from({ length: 9 }, (_, i) => {
  const idx = i % F_BLANKET_COUNT;
  const phi = F_BLANKET_PHI[idx];
  const p = F_BLANKET_POS(phi);
  return {
    target: [p[0] * 0.94, 0.94 + (i % 3 - 1) * 0.18, p[2] + 0.14] as [number, number, number],
    start: 0.06 + i * 0.022,
    span: 0.15,
    idx,
  };
});
const F_TRITIUM_CANISTER_POS: [number, number, number] = [0.86, 0.1, 0.58];
const F_GAUGE_POS: [number, number, number] = [-0.86, 0.1, 0.58];
const F_DIAL_TICKS = Array.from({ length: 9 }, (_, i) => {
  const a = -1.3 + (i / 8) * 2.6;
  return { pos: [Math.sin(a) * 0.16, 0.92 + Math.cos(a) * 0.16, 0.63] as [number, number, number], rot: [0, 0, -a] as [number, number, number] };
});

/* 未来能源图景（v5）：紧凑托卡马克 + 电缆 + 城市群 */
const F_POWER_CABLES = [-1, 1].map((s) => {
  const c = new THREE.CatmullRomCurve3([
    new THREE.Vector3(s * 0.36, 1.26, 0),
    new THREE.Vector3(s * 0.82, 1.62, -0.06),
    new THREE.Vector3(s * 1.28, 1.3, -0.04),
    new THREE.Vector3(s * 1.62, 0.62, 0.02),
  ]);
  return { curve: c, geo: new THREE.TubeGeometry(c, 36, 0.032, 8, false), side: s };
});
const F_CITY_BLOCKS = [-1, 1].flatMap((s) =>
  [0, 1, 2, 3].map((b) => ({
    pos: [s * (1.38 + (b % 2) * 0.24 + Math.floor(b / 2) * 0.16), 0.1, -0.22 + b * 0.19 + (b % 2) * 0.06] as [number, number, number],
    h: 0.42 + ((b * 7) % 3) * 0.21 + (b === 2 ? 0.16 : 0),
    w: 0.2 + (b % 3) * 0.03,
    side: s,
    order: b + (s > 0 ? 0 : 2),
  })),
);
const F_CITY_GEOM = new RoundedBoxGeometry(0.22, 1, 0.22, 2, 0.025);
const F_WINDOW_GEOM = new RoundedBoxGeometry(0.065, 0.05, 0.014, 2, 0.008);

/* 机位：宽景建立、中景环绕、两幕微距、中景低机位、英雄宽景 */
const fusionCam = (v: number, p: number): Cam => {
  switch (v) {
    case 0: {
      // 建立镜头：高位缓慢推近，交代托卡马克、人造太阳、燃料罐与能量塔
      const k = ease(p);
      const a = -0.46 + k * 0.32;
      const r = 9.9 - k * 1.5;
      return { pos: [Math.sin(a) * r, 2.9 - k * 0.55, Math.cos(a) * r], look: [0, 0.3 + k * 0.06, 0], fov: 42 };
    }
    case 1: {
      // 中景环绕：切开的真空室、悬浮等离子体环与螺旋磁力线
      const k = ease(p);
      const a = -0.36 + k * 0.72;
      const r = 8.3 - k * 0.8;
      return { pos: [Math.sin(a) * r, 2.2 - k * 0.12, Math.cos(a) * r], look: [0, 0.32, 0], fov: 42 };
    }
    case 2: {
      // 微距：贴近超导线圈与铜绕组，电流爬升、磁场线升起
      const k = ease(p);
      const a = -0.46 + k * 0.42;
      const r = 5.75 - k * 0.45;
      return { pos: [Math.sin(a) * r, 1.86 - k * 0.08, Math.cos(a) * r], look: [0, 0.6, 0.02], fov: 36 };
    }
    case 3: {
      // 微距特写：激光靶室点火，输入/输出能量塔跨越 Q=1 标线
      const k = ease(p);
      const a = 0.36 + k * 0.32;
      const r = 5.4 - k * 0.45;
      return { pos: [Math.sin(a) * r, 1.52 - k * 0.06, Math.cos(a) * r], look: [0, 0.58, 0.04], fov: 37 };
    }
    case 4: {
      // 低机位中景：包层受中子轰击、氚在回路中生成、寿命表盘摆动
      const k = ease(p);
      const a = -0.3 + k * 0.62;
      const r = 6.9 - k * 0.75;
      return { pos: [Math.sin(a) * r, 1.55 - k * 0.06, Math.cos(a) * r], look: [0, 0.54, 0.08], fov: 42 };
    }
    default: {
      // 英雄宽景：聚变电从托卡马克经电缆送往城市群
      const k = ease(p);
      const a = -0.16 - k * 0.26;
      const r = 9.9 - k * 0.7;
      return { pos: [Math.sin(a) * r, 2.1 - k * 0.08, Math.cos(a) * r], look: [0, 0.34, 0.04], fov: 42 };
    }
  }
};

/** 环向场超导线圈（整圈） */
const TfCoil: React.FC<{ a: number; glow: number; radius?: number; cy?: number }> = ({ a, glow, radius = F_R, cy = F_CY }) => {
  const pbr = usePbr();
  return (
    <group position={[Math.cos(a) * radius, cy, Math.sin(a) * radius]} rotation={[0, -a, 0]}>
      <mesh geometry={F_COIL_GEO} castShadow>
        <meshPhysicalMaterial
          color="#3A465A"
          metalness={0.93}
          roughness={0.3}
          normalMap={pbr.brushedN}
          normalScale={new THREE.Vector2(0.3, 0.3)}
          clearcoat={0.35}
          envMapIntensity={1.7}
          emissive="#FF8AD8"
          emissiveIntensity={glow * 0.1}
        />
      </mesh>
      <mesh geometry={F_COIL_IN_GEO} castShadow>
        <meshPhysicalMaterial color="#8E5F38" metalness={0.95} roughness={0.3} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.25, 0.25)} clearcoat={0.35} envMapIntensity={1.75} emissive="#FFB86B" emissiveIntensity={glow * 0.05} />
      </mesh>
      <mesh geometry={F_COIL_GLOW_GEO}>
        <meshBasicMaterial color="#FFE6FF" transparent opacity={0.05 + glow * 0.22} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      {/* 底部夹座与螺栓 */}
      <mesh geometry={F_CLAMP_GEOM} position={[0, -0.84, 0]} castShadow>
        <meshPhysicalMaterial color="#1E293B" metalness={0.93} roughness={0.28} clearcoat={0.35} envMapIntensity={1.7} />
      </mesh>
      <mesh position={[0.07, -0.84, 0.11]}>
        <cylinderGeometry args={[0.022, 0.022, 0.026, 6]} />
        <meshPhysicalMaterial color={STEEL} metalness={0.95} roughness={0.3} envMapIntensity={1.7} />
      </mesh>
    </group>
  );
};

/** 等离子体环：三层加色环 + 三段亮弧 + 漂移离子点（全部由 p 驱动） */
const PlasmaRing: React.FC<{ cy: number; R: number; glow: number; drift: number; accent: string; accentHot: string; accent2: string }> = ({
  cy,
  R,
  glow,
  drift,
  accent,
  accentHot,
  accent2,
}) => {
  const electrons = useMemo(
    () =>
      Array.from({ length: 26 }, (_, i) => {
        const a = (i / 26) * Math.PI * 2 + drift;
        const rr = R + Math.sin(i * 1.9) * 0.07;
        return { pos: [Math.cos(a) * rr, cy + Math.sin(i * 2.7) * 0.13, Math.sin(a) * rr] as [number, number, number], scale: i % 4 === 0 ? 0.62 : 0.4 };
      }),
    [cy, R, drift],
  );
  return (
    <group>
      <group position={[0, cy, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <mesh>
          <torusGeometry args={[R, 0.165, 14, 84]} />
          <meshBasicMaterial color={accent} transparent opacity={0.07 + glow * 0.11} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
        <mesh>
          <torusGeometry args={[R, 0.09, 12, 84]} />
          <meshBasicMaterial color={accentHot} transparent opacity={0.12 + glow * 0.2} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
        <mesh>
          <torusGeometry args={[R, 0.034, 10, 84]} />
          <meshBasicMaterial color="#FFE9FF" transparent opacity={0.22 + glow * 0.32} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
      </group>
      {[0, 1, 2].map((k) => (
        <group key={k} position={[0, cy, 0]} rotation={[0, drift * (k === 1 ? -0.55 : 0.8) + k * 2.1, 0]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[R, 0.07, 10, 30, Math.PI * 0.5]} />
            <meshBasicMaterial color={k === 1 ? accent2 : k === 2 ? "#FFFFFF" : accentHot} transparent opacity={0.16 + glow * 0.26} blending={THREE.AdditiveBlending} depthWrite={false} />
          </mesh>
        </group>
      ))}
      <InstField geometry={BEAD_GEOM} items={electrons} color={accentHot} basic opacity={0.25 + glow * 0.3} />
    </group>
  );
};

/** 竖向储能塔：由一串发光单元组成，fill 控制点亮到第几节 */
const EnergyTower: React.FC<{
  pos: [number, number, number];
  count: number;
  fill: number;
  color: string;
  dim: string;
  label: string;
}> = ({ pos, count, fill, color, dim, label }) => (
  <group position={pos}>
    <mesh geometry={F_ENERGY_BASE_GEOM} position={[0, 0.05, 0]} castShadow receiveShadow>
      <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} normalMap={undefined} clearcoat={0.35} envMapIntensity={1.75} />
    </mesh>
    {/* 背脊刻度柱 */}
    <mesh position={[0.17, 0.09 + (count * 0.2) / 2, -0.06]} castShadow>
      <boxGeometry args={[0.04, count * 0.2 + 0.06, 0.06]} />
      <meshPhysicalMaterial color="#1A2638" metalness={0.92} roughness={0.28} clearcoat={0.4} envMapIntensity={1.7} />
    </mesh>
    {Array.from({ length: count }, (_, i) => {
      const on = clamp01(fill * count - i);
      return (
        <group key={i} position={[0, 0.19 + i * 0.2, 0]}>
          <mesh geometry={F_CELL_GEOM} castShadow>
            <meshPhysicalMaterial color="#0E1726" metalness={0.86} roughness={0.24} clearcoat={0.6} envMapIntensity={1.7} emissive={on > 0.05 ? color : dim} emissiveIntensity={on > 0.05 ? 0.35 + on * 0.65 : 0.12} />
          </mesh>
          <mesh position={[0, 0, 0.115]}>
            <boxGeometry args={[0.16, 0.03, 0.008]} />
            <meshBasicMaterial color={on > 0.05 ? color : "#3C4C66"} transparent opacity={0.45 + on * 0.5} />
          </mesh>
        </group>
      );
    })}
    <mesh position={[0, 0.1 + count * 0.2 + 0.04, 0]} castShadow>
      <cylinderGeometry args={[0.05, 0.07, 0.06, 16]} />
      <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} clearcoat={0.4} envMapIntensity={1.9} />
    </mesh>
    {/* 标签灯条 */}
    <mesh position={[0, 0.05, 0.17]}>
      <boxGeometry args={[0.16, 0.022, 0.008]} />
      <meshBasicMaterial color={label} transparent opacity={0.8} />
    </mesh>
  </group>
);

export const FusionScene: React.FC<SceneProps> = ({ frame, dur, v, accent, accentHot, accent2 }) => {
  const p = clamp01(frame / (dur - 1));
  const cam = fusionCam(v, p);
  const pbr = usePbr();

  /* ---- 等离子体能量：点火、升温、稳定，全部由 p 推进 ---- */
  let plasma = 0.3;
  if (v === 0) plasma = 0.1 + seg(p, 0.24, 0.62) * 0.8;
  if (v === 1) plasma = 0.22 + seg(p, 0.06, 0.32) * 0.72;
  if (v === 2) plasma = 0.15;
  if (v === 4) plasma = 0.75;
  if (v === 5) plasma = 0.25 + seg(p, 0.05, 0.28) * 0.75;
  plasma = clamp01(plasma);

  /* ---- v1 螺旋磁力线：从 0 逐步缠绕生成 ---- */
  const field = useMemo(() => {
    const geos = F_FIELD_CURVES.map((curve, i) => {
      const g = new THREE.TubeGeometry(curve, 200, 0.021, 6, false);
      const t = seg(p, 0.22 + i * 0.08, 0.66 + i * 0.08);
      if (g.index) g.setDrawRange(0, Math.floor((g.index.count * t) / 3) * 3);
      const head = curve.getPointAt(Math.max(0.002, t));
      return { geo: g, head: [head.x, head.y, head.z] as [number, number, number], on: t > 0.02 && t < 0.99 };
    });
    return geos;
  }, [p]);

  /* ---- v2 微距电流与磁场 ---- */
  const energize = seg(p, 0.06, 0.4);
  const fieldGrow = seg(p, 0.48, 0.82);
  const coilFieldGeos = useMemo(
    () =>
      F_FIELD_ARCS.map((curve, i) => {
        const g = new THREE.TubeGeometry(curve, 48, 0.014, 6, false);
        const t = seg(p, 0.48 + i * 0.06, 0.8 + i * 0.06);
        if (g.index) g.setDrawRange(0, Math.floor((g.index.count * t) / 3) * 3);
        return g;
      }),
    [p],
  );
  const currentDot = (idx: number): [number, number, number] => {
    // 电流亮点沿线圈单次爬升
    const t = seg(p, 0.12 + idx * 0.05, 0.5 + idx * 0.05);
    const a = -Math.PI * 0.5 + t * Math.PI * 1.6;
    return [F_MACRO_COIL_XS[idx] + Math.cos(a) * F_MACRO_COIL_R, F_MACRO_COIL_Y + Math.sin(a) * F_MACRO_COIL_R, 0.06];
  };

  /* ---- v3 能量增益：输入先充、激光点火、输出反超 ---- */
  const inputFill = seg(p, 0.05, 0.24);
  const laserOn = seg(p, 0.24, 0.36);
  const ignite = seg(p, 0.34, 0.46);
  const outputFill = seg(p, 0.36, 0.82);
  const crossed = outputFill > 0.625;

  /* ---- v4 工程化：中子轰击、氚增殖、寿命表盘 ---- */
  const tritiumFill = seg(p, 0.52, 0.76);
  const tritiumSlug = (() => {
    const t = seg(p, 0.38, 0.56);
    if (t <= 0.01 || t >= 0.99) return null;
    const pt = F_TRITIUM_CURVE.getPointAt(t);
    return [pt.x, pt.y, pt.z] as [number, number, number];
  })();
  const gaugeSwing = seg(p, 0.68, 0.9);
  const gaugeAngle = lerp(-1.15, 0.95, gaugeSwing);

  /* ---- v5 城市供电：楼宇亮窗 ---- */
  const cityOn = seg(p, 0.38, 0.86);

  return (
    <ThreeStage {...SIZE} dpr={1.5} bg={BG} fog={[12, 34]} env={0.32} shadows filmic exposure={1.08} cam={cam}>
      <StudioLights keyIntensity={1.82} rimColor={accent} rimIntensity={27} fillColor={accent2} />
      <CinemaEnv intensity={0.52} />
      <StageFloor y={-0.24} size={28} color="#05070F" />

      {/* ---------------- v0：人造太阳（宽景建立） ---------------- */}
      {v === 0 ? (
        <group>
          <Bench radius={2.15} accent={accent} glow={plasma} ticks={28} bolts={10} />

          {/* 主机底座环 */}
          <mesh position={[0, 0.14, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
            <torusGeometry args={[1.84, 0.09, 12, 96]} />
            <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.3} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.35, 0.35)} clearcoat={0.35} envMapIntensity={1.7} />
          </mesh>
          <mesh position={[0, 0.16, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[1.6, 0.022, 8, 96]} />
            <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.24} clearcoat={0.4} envMapIntensity={1.9} />
          </mesh>
          {[0, 1, 2, 3].map((i) => {
            const a = (i / 4) * Math.PI * 2 + 0.5;
            return (
              <mesh key={i} position={[Math.cos(a) * 1.56, 0.13, Math.sin(a) * 1.56]} castShadow>
                <boxGeometry args={[0.24, 0.28, 0.24]} />
                <meshPhysicalMaterial color="#232D3E" metalness={0.92} roughness={0.32} envMapIntensity={1.55} />
              </mesh>
            );
          })}

          {/* 中央螺线管 */}
          <mesh position={[0, F_CY, 0]} castShadow>
            <cylinderGeometry args={[0.27, 0.3, 1.3, 32]} />
            <meshPhysicalMaterial color="#C98B55" metalness={0.95} roughness={0.28} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.3, 0.3)} clearcoat={0.35} envMapIntensity={1.75} />
          </mesh>
          {[-0.42, 0, 0.42].map((y, i) => (
            <mesh key={i} position={[0, F_CY + y, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.315, 0.016, 8, 56]} />
              <meshBasicMaterial color={accent2} transparent opacity={0.25 + plasma * 0.5} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
          ))}
          <mesh position={[0, F_CY + 0.68, 0]} castShadow>
            <cylinderGeometry args={[0.32, 0.32, 0.08, 28]} />
            <meshPhysicalMaterial color="#1E293B" metalness={0.93} roughness={0.26} clearcoat={0.4} envMapIntensity={1.75} />
          </mesh>

          {/* 12 个环向场线圈 + 等离子体环 */}
          {F_COIL_ANGLES.map((a, i) => (
            <TfCoil key={i} a={a} glow={0.15 + plasma * 0.55} />
          ))}
          <PlasmaRing cy={F_CY} R={F_R} glow={plasma} drift={p * 1.6} accent={accent} accentHot={accentHot} accent2={accent2} />

          {/* 人造太阳：悬浮在装置上方的点火核心 */}
          <group position={[0, 2.1, 0]}>
            <GlowOrb position={[0, 0, 0]} radius={0.1} color={accent} hot={accentHot} pulse={seg(p, 0.06, 0.28)} />
            <mesh rotation={[Math.PI / 2 + 0.35, p * 0.8, 0]}>
              <torusGeometry args={[0.24, 0.012, 8, 48]} />
              <meshBasicMaterial color={accentHot} transparent opacity={0.25 + seg(p, 0.06, 0.3) * 0.5} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
            <mesh rotation={[0.5, p * 0.5, 0.4]}>
              <torusGeometry args={[0.3, 0.007, 6, 48]} />
              <meshBasicMaterial color={accent2} transparent opacity={0.3 + seg(p, 0.1, 0.36) * 0.35} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
          </group>
          <Beam from={[0, 1.98, 0]} to={[0, 1.42, 0]} rTop={0.02} rBottom={0.16} color={accentHot} opacity={seg(p, 0.14, 0.3) * (1 - seg(p, 0.64, 0.84)) * 0.3} segments={16} />
          <PulseRing position={[0, 0.16, 0]} radius={1.84} t={seg(p, 0.56, 0.9)} color={accent} />

          {/* 左侧：海水燃料罐（液面随进料上升） */}
          <group position={F_FUEL_TANK_POS}>
            <mesh geometry={F_TANK_BASE_GEOM} position={[0, 0.05, 0]} castShadow receiveShadow>
              <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.3, 0.3)} clearcoat={0.35} envMapIntensity={1.75} />
            </mesh>
            <mesh position={[0, 0.38, 0]}>
              <cylinderGeometry args={[0.19, 0.19, 0.52, 28, 1, true]} />
              <meshPhysicalMaterial color="#D5ECFF" transmission={0.84} thickness={0.14} ior={1.42} roughness={0.05} clearcoat={1} envMapIntensity={1.5} transparent opacity={0.5} side={THREE.DoubleSide} />
            </mesh>
            {/* 液面 */}
            <mesh position={[0, 0.15 + 0.2 * seg(p, 0.05, 0.42), 0]}>
              <cylinderGeometry args={[0.16, 0.16, 0.03, 24]} />
              <meshStandardMaterial color={accent2} emissive={accent2} emissiveIntensity={0.9} metalness={0.3} roughness={0.25} transparent opacity={0.85} />
            </mesh>
            {[0.26, 0.38, 0.5].map((y) => (
              <mesh key={y} position={[0.2, y, 0]}>
                <boxGeometry args={[0.045, 0.012, 0.01]} />
                <meshBasicMaterial color={accent2} transparent opacity={0.7} />
              </mesh>
            ))}
            {[0.14, 0.62].map((y) => (
              <mesh key={y} position={[0, y, 0]} castShadow>
                <cylinderGeometry args={[0.21, 0.21, 0.07, 28]} />
                <meshPhysicalMaterial color="#26344A" metalness={0.93} roughness={0.26} clearcoat={0.4} envMapIntensity={1.75} />
              </mesh>
            ))}
            <mesh position={[0, 0.68, 0]} castShadow>
              <cylinderGeometry args={[0.06, 0.08, 0.1, 16]} />
              <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} envMapIntensity={1.9} />
            </mesh>
            <mesh geometry={F_PIPE_FUEL} castShadow>
              <meshPhysicalMaterial color="#2C3A50" metalness={0.9} roughness={0.3} clearcoat={0.3} envMapIntensity={1.65} />
            </mesh>
          </group>

          {/* 右侧：能量输出塔（聚变点亮后逐节点亮） */}
          <EnergyTower pos={F_ENERGY_TOWER_POS} count={4} fill={seg(p, 0.56, 0.86)} color={accent} dim="#3A4A62" label={accentHot} />
          <PulseRing position={[F_ENERGY_TOWER_POS[0], 0.16, F_ENERGY_TOWER_POS[2]]} radius={0.42} t={seg(p, 0.66, 0.9)} color={accentHot} />
        </group>
      ) : null}

      {/* ---------------- v1：磁约束与螺旋磁力线（中景环绕） ---------------- */}
      {v === 1 ? (
        <group>
          <mesh position={[0, 0.12, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
            <torusGeometry args={[1.78, 0.08, 12, 96]} />
            <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.3} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.35, 0.35)} clearcoat={0.35} envMapIntensity={1.7} />
          </mesh>
          <mesh position={[0, 0.14, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[1.5, 0.018, 8, 96]} />
            <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.24} envMapIntensity={1.9} />
          </mesh>
          {[0, 1, 2, 3].map((i) => {
            const a = (i / 4) * Math.PI * 2 + 0.35;
            return (
              <mesh key={i} position={[Math.cos(a) * 1.48, 0.12, Math.sin(a) * 1.48]} castShadow>
                <boxGeometry args={[0.22, 0.26, 0.22]} />
                <meshPhysicalMaterial color="#222C3D" metalness={0.92} roughness={0.32} envMapIntensity={1.55} />
              </mesh>
            );
          })}

          {/* 中央螺线管 */}
          <mesh position={[0, F_CY, 0]} castShadow>
            <cylinderGeometry args={[0.27, 0.3, 1.28, 32]} />
            <meshPhysicalMaterial color="#C98B55" metalness={0.95} roughness={0.28} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.3, 0.3)} clearcoat={0.35} envMapIntensity={1.75} />
          </mesh>
          {[-0.4, 0, 0.4].map((y, i) => (
            <mesh key={i} position={[0, F_CY + y, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.315, 0.016, 8, 56]} />
              <meshBasicMaterial color={accent2} transparent opacity={0.25 + plasma * 0.5} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
          ))}

          {/* 环向场线圈（避开剖切口） */}
          {F_COIL_ANGLES.map((a, i) => {
            if (i === 3 || i === 4 || i === 5) return null;
            return <TfCoil key={i} a={a} glow={0.2 + plasma * 0.6} />;
          })}

          {/* 真空室：只保留后侧弧形外壁，正面切开露出等离子体与磁力线 */}
          <group position={[0, F_CY, 0]} rotation={[0, Math.PI, 0]}>
            <mesh rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
              <torusGeometry args={[F_R, 0.21, 18, 64, F_VESSEL_ARC]} />
              <meshPhysicalMaterial
                color="#33425A"
                metalness={0.94}
                roughness={0.3}
                normalMap={pbr.aluN}
                normalScale={new THREE.Vector2(0.35, 0.35)}
                clearcoat={0.4}
                envMapIntensity={1.7}
                emissive={accent}
                emissiveIntensity={0.05 + plasma * 0.07}
              />
            </mesh>
            {/* 后壁检修端口 */}
            {[0.32, 0.74, 1.12].map((frac, k) => {
              const a = frac * Math.PI;
              return (
                <group key={k} position={[Math.cos(a) * (F_R + 0.22), 0, Math.sin(a) * (F_R + 0.22)]} rotation={[0, -a, Math.PI / 2]}>
                  <mesh castShadow>
                    <cylinderGeometry args={[0.09, 0.11, 0.18, 16]} />
                    <meshPhysicalMaterial color="#26344A" metalness={0.93} roughness={0.28} clearcoat={0.4} envMapIntensity={1.75} />
                  </mesh>
                  <mesh position={[0, 0.1, 0]}>
                    <cylinderGeometry args={[0.06, 0.06, 0.02, 16]} />
                    <meshBasicMaterial color={accent} transparent opacity={0.5} />
                  </mesh>
                </group>
              );
            })}
            {/* 切边装饰环：标出正面开口两侧的剖面 */}
            {[0, F_VESSEL_ARC].map((a, k) => (
              <mesh key={k} position={[Math.cos(a) * F_R, 0, Math.sin(a) * F_R]} rotation={[0, -a, 0]} castShadow>
                <torusGeometry args={[0.21, 0.035, 10, 24]} />
                <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.24} clearcoat={0.4} envMapIntensity={1.9} />
              </mesh>
            ))}
          </group>

          <PlasmaRing cy={F_CY} R={F_R} glow={plasma} drift={p * 2.0} accent={accent} accentHot={accentHot} accent2={accent2} />

          {/* 螺旋磁力线：随 p 逐段缠绕生成，末端带亮点 */}
          {field.map((f, i) => (
            <group key={i}>
              <mesh geometry={f.geo}>
                <meshBasicMaterial color={i === 0 ? accentHot : accent2} transparent opacity={0.85} blending={THREE.AdditiveBlending} depthWrite={false} />
              </mesh>
              {f.on ? (
                <>
                  <mesh position={f.head}>
                    <sphereGeometry args={[0.05, 12, 8]} />
                    <meshBasicMaterial color="#FFFFFF" />
                  </mesh>
                  <GlowOrb position={f.head} radius={0.035} color={i === 0 ? accent : accent2} hot={accentHot} pulse={0.8} />
                </>
              ) : null}
            </group>
          ))}
          <PulseRing position={[0, F_CY, 0]} rotation={[0, 0, 0]} radius={1.3} t={seg(p, 0.66, 0.92)} color={accentHot} />
        </group>
      ) : null}

      {/* ---------------- v2：超导磁体与强磁场（微距） ---------------- */}
      {v === 2 ? (
        <group>
          {/* 底座与冷却总管 */}
          <mesh position={[0, 0.1, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.88, 0.92, 0.1, 48]} />
            <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.3} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.35, 0.35)} clearcoat={0.35} envMapIntensity={1.7} />
          </mesh>
          <mesh position={[0, 0.16, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.8, 0.012, 8, 72]} />
            <meshBasicMaterial color={accent} transparent opacity={0.18 + energize * 0.4} blending={THREE.AdditiveBlending} depthWrite={false} />
          </mesh>
          <mesh geometry={F_COOLANT_PIPE} castShadow>
            <meshPhysicalMaterial color="#2C3A50" metalness={0.9} roughness={0.3} clearcoat={0.3} envMapIntensity={1.65} />
          </mesh>

          {/* 三组环向场超导线圈：外壳 + 铜绕组 + 发光包边 */}
          {F_MACRO_COIL_XS.map((x, i) => (
            <group key={i} position={[x, F_MACRO_COIL_Y, 0]}>
              <mesh geometry={F_MACRO_COIL_GEO} castShadow>
                <meshPhysicalMaterial
                  color="#3A465A"
                  metalness={0.94}
                  roughness={0.28}
                  normalMap={pbr.brushedN}
                  normalScale={new THREE.Vector2(0.3, 0.3)}
                  clearcoat={0.4}
                  envMapIntensity={1.75}
                  emissive={accent}
                  emissiveIntensity={0.05 + energize * 0.16}
                />
              </mesh>
              <mesh geometry={F_MACRO_WIND_GEO} castShadow>
                <meshPhysicalMaterial color="#94643C" metalness={0.95} roughness={0.28} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.25, 0.25)} clearcoat={0.35} envMapIntensity={1.8} emissive={AMBER} emissiveIntensity={0.05 + energize * 0.14} />
              </mesh>
              <mesh>
                <torusGeometry args={[F_MACRO_COIL_R + 0.075, 0.011, 6, 56]} />
                <meshBasicMaterial color={accentHot} transparent opacity={0.08 + energize * 0.32} blending={THREE.AdditiveBlending} depthWrite={false} />
              </mesh>
              {/* 鞍座与状态灯 */}
              <mesh geometry={F_MACRO_CAGE_GEOM} position={[0, -0.46, 0]} castShadow>
                <meshPhysicalMaterial color="#1E293B" metalness={0.93} roughness={0.28} clearcoat={0.35} envMapIntensity={1.7} />
              </mesh>
              <mesh position={[0, F_MACRO_COIL_R - 0.01, 0.04]}>
                <sphereGeometry args={[0.032, 12, 8]} />
                <meshStandardMaterial color={energize > 0.3 ? accent2 : AMBER} emissive={energize > 0.3 ? accent2 : AMBER} emissiveIntensity={1.5} metalness={0.4} roughness={0.3} />
              </mesh>
              {/* 电流亮点：沿绕组单次爬升 */}
              <mesh position={currentDot(i)}>
                <sphereGeometry args={[0.05, 12, 8]} />
                <meshBasicMaterial color="#FFFFFF" />
              </mesh>
              <GlowOrb position={currentDot(i)} radius={0.036} color={accentHot} hot="#FFFFFF" pulse={0.8} />
            </group>
          ))}

          {/* 磁力线：随能量爬升从线圈顶部拱起 */}
          {coilFieldGeos.map((g, i) => (
            <mesh key={i} geometry={g}>
              <meshBasicMaterial color={i === 0 ? accent2 : accentHot} transparent opacity={0.72} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
          ))}
          <PulseRing position={[0, F_MACRO_COIL_Y, 0]} rotation={[0, 0, 0]} radius={0.74} t={seg(p, 0.56, 0.84)} color={accentHot} />
          <GlowOrb position={[0, 0.4, 0.2]} radius={0.05} color={accent} hot={accentHot} pulse={fieldGrow * 0.8} />
        </group>
      ) : null}

      {/* ---------------- v3：Q > 1 净能量增益（微距特写） ---------------- */}
      {v === 3 ? (
        <group position={[0, 0.14, 0]}>
          {/* 光学平台 */}
          <mesh position={[0, 0.06, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.86, 0.9, 0.1, 48]} />
            <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.3} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.35, 0.35)} clearcoat={0.35} envMapIntensity={1.7} />
          </mesh>
          <mesh position={[0, 0.115, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.78, 0.01, 6, 72]} />
            <meshBasicMaterial color={accent} transparent opacity={0.2 + laserOn * 0.4} blending={THREE.AdditiveBlending} depthWrite={false} />
          </mesh>

          {/* 激光靶室：玻璃腔 + 金属端盖 + 金腔靶丸 */}
          <mesh geometry={F_TARGET_BASE_GEOM} position={[0, 0.17, 0]} castShadow>
            <meshPhysicalMaterial color="#182438" metalness={0.92} roughness={0.26} normalMap={pbr.aluN} normalScale={new THREE.Vector2(0.25, 0.25)} clearcoat={0.45} envMapIntensity={1.72} />
          </mesh>
          <mesh position={[0, 1.0, 0]}>
            <cylinderGeometry args={[0.2, 0.2, 0.4, 32, 1, true]} />
            <meshPhysicalMaterial color="#D7E8FF" transmission={0.86} thickness={0.14} ior={1.44} roughness={0.05} clearcoat={1} envMapIntensity={1.45} transparent opacity={0.5} side={THREE.DoubleSide} />
          </mesh>
          <mesh geometry={F_TARGET_CAP_GEOM} position={[0, 0.79, 0]} castShadow>
            <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.26} clearcoat={0.4} envMapIntensity={1.78} />
          </mesh>
          <mesh geometry={F_TARGET_CAP_GEOM} position={[0, 1.21, 0]} castShadow>
            <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.26} clearcoat={0.4} envMapIntensity={1.78} />
          </mesh>
          <mesh position={[0, 1.0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.068, 0.068, 0.15, 20]} />
            <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.2} clearcoat={0.4} envMapIntensity={1.9} emissive={accentHot} emissiveIntensity={ignite * 0.45} />
          </mesh>
          <GlowOrb position={[0, 1.0, 0]} radius={0.06 + ignite * 0.03} color={accent} hot={accentHot} pulse={ignite * 0.85} />

          {/* 六路激光注入：透镜座沿径向指向靶丸 */}
          {F_LENS_POS.map((l, i) => {
            const inX = Math.cos(l.a) * 0.48;
            const inY = 1.0 + Math.sin(l.a) * 0.48;
            const inZ = 0.02;
            const tX = Math.cos(l.a) * 0.12;
            const tY = 1.0 + Math.sin(l.a) * 0.12;
            return (
              <group key={i}>
                <group position={[Math.cos(l.a) * 0.58, 1.0 + Math.sin(l.a) * 0.58, 0.02]} rotation={[0, 0, l.a - Math.PI / 2]}>
                  <mesh geometry={F_LASER_LENS_GEOM} castShadow>
                    <meshPhysicalMaterial color="#26344A" metalness={0.93} roughness={0.26} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.25, 0.25)} clearcoat={0.4} envMapIntensity={1.75} />
                  </mesh>
                  <mesh position={[0, -0.1, 0]}>
                    <cylinderGeometry args={[0.05, 0.05, 0.03, 16]} />
                    <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} envMapIntensity={1.9} />
                  </mesh>
                  <mesh position={[0, -0.12, 0]}>
                    <sphereGeometry args={[0.018, 10, 8]} />
                    <meshBasicMaterial color={laserOn > 0.4 ? accentHot : "#56657F"} />
                  </mesh>
                </group>
                {laserOn > 0.02 ? (
                  <Beam from={[inX, inY, inZ]} to={[tX, tY, inZ]} rTop={0.014} rBottom={0.036} color={accentHot} opacity={laserOn * 0.42} segments={10} />
                ) : null}
              </group>
            );
          })}
          <PulseRing position={[0, 1.0, 0]} rotation={[0, 0, 0]} radius={0.32} t={seg(p, 0.34, 0.56)} color={accentHot} />

          {/* 左：输入能量塔（激光输入，琥珀） */}
          <EnergyTower pos={[-0.72, 0.1, 0]} count={3} fill={inputFill} color={AMBER} dim="#3A4A62" label={AMBER} />
          {/* 右：输出聚变能量塔（粉色，逐格爬升并越过输入） */}
          <EnergyTower pos={[0.72, 0.1, 0]} count={4} fill={outputFill} color={accent} dim="#3A4A62" label={accentHot} />

          {/* Q=1 阈值标线（与输入塔顶齐平，跨越时灯变青） */}
          <mesh position={[-0.46, 0.79, 0.14]}>
            <boxGeometry args={[0.32, 0.024, 0.035]} />
            <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} envMapIntensity={1.9} />
          </mesh>
          <mesh position={[0.46, 0.79, 0.14]}>
            <boxGeometry args={[0.32, 0.024, 0.035]} />
            <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} envMapIntensity={1.9} />
          </mesh>
          <mesh position={[0, 0.79, 0.24]}>
            <sphereGeometry args={[0.042, 12, 8]} />
            <meshStandardMaterial color={crossed ? accent2 : AMBER} emissive={crossed ? accent2 : AMBER} emissiveIntensity={1.6} metalness={0.4} roughness={0.3} />
          </mesh>
          <PulseRing position={[0.72, 0.34, 0]} rotation={[0, 0, 0]} radius={0.34} t={seg(p, 0.62, 0.84)} color={accent2} />
        </group>
      ) : null}

      {/* ---------------- v4：工程化难题（低机位中景） ---------------- */}
      {v === 4 ? (
        <group>
          <Bench radius={1.5} accent={accent} glow={0.6} ticks={22} bolts={8} />

          {/* 等离子体源：小型发光核心 */}
          <group position={[0, 1.0, 0.08]}>
            <GlowOrb position={[0, 0, 0]} radius={0.075} color={accent} hot={accentHot} pulse={0.75} />
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.2, 0.022, 8, 44]} />
              <meshBasicMaterial color={accent2} transparent opacity={0.55} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
          </group>

          {/* 包层模块：弧形排列，正面贴耐热瓦片 */}
          {F_BLANKET_PHI.map((phi, j) => {
            const pos = F_BLANKET_POS(phi);
            const firstHit = Math.min(...F_NEUTRONS.filter((n) => n.idx === j).map((n) => n.start + n.span));
            const heat = clamp01((p - firstHit + 0.04) / 0.14);
            const damaged = j === 2 || j === 5;
            return (
              <group key={j} position={pos} rotation={[0, -phi, 0]}>
                <mesh geometry={F_BLANKET_GEOM} castShadow receiveShadow>
                  <meshPhysicalMaterial
                    color="#2E3E56"
                    metalness={0.92}
                    roughness={0.3}
                    normalMap={pbr.aluN}
                    normalScale={new THREE.Vector2(0.3, 0.3)}
                    clearcoat={0.35}
                    envMapIntensity={1.7}
                    emissive={damaged && heat > 0.5 ? MAROON : AMBER}
                    emissiveIntensity={heat > 0.02 ? (damaged && heat > 0.5 ? 0.14 : heat * 0.09) : 0}
                  />
                </mesh>
                {/* 背侧冷却肋 */}
                <mesh position={[0, 0, -0.1]} castShadow>
                  <boxGeometry args={[0.24, 0.44, 0.06]} />
                  <meshPhysicalMaterial color="#1A2536" metalness={0.92} roughness={0.3} clearcoat={0.35} envMapIntensity={1.65} />
                </mesh>
                {F_TILE_FRONT.map((t, ti) => (
                  <mesh key={ti} geometry={F_TILE_GEOM} position={t}>
                    <meshPhysicalMaterial
                      color={ti === 2 && damaged ? "#5A2A32" : "#121C2C"}
                      metalness={0.78}
                      roughness={0.35}
                      clearcoat={0.35}
                      envMapIntensity={1.55}
                      emissive={ti === 2 && damaged ? MAROON : AMBER}
                      emissiveIntensity={ti === 2 && damaged ? 0.16 + heat * 0.42 : heat * 0.08}
                    />
                  </mesh>
                ))}
                {/* 受损指示：裂痕红条 + 模块状态灯 */}
                {damaged ? (
                  <mesh position={[0, 0.05, 0.102]} rotation={[0, 0, 0.5]}>
                    <boxGeometry args={[0.026, 0.18, 0.014]} />
                    <meshBasicMaterial color={MAROON} transparent opacity={heat * 0.85} />
                  </mesh>
                ) : null}
                <mesh position={[0.1, 0.24, 0.11]}>
                  <sphereGeometry args={[0.022, 10, 8]} />
                  <meshStandardMaterial color={damaged && heat > 0.5 ? MAROON : heat > 0.3 ? AMBER : accent2} emissive={damaged && heat > 0.5 ? MAROON : heat > 0.3 ? AMBER : accent2} emissiveIntensity={1.3} metalness={0.4} roughness={0.3} />
                </mesh>
              </group>
            );
          })}

          {/* 包层支撑立柱：把弧形包层固定在实验台上 */}
          {[-0.62, 0.62].map((x) => (
            <mesh key={x} position={[x, 0.36, -0.44]} castShadow>
              <boxGeometry args={[0.1, 0.58, 0.14]} />
              <meshPhysicalMaterial color="#26344A" metalness={0.93} roughness={0.28} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.25, 0.25)} clearcoat={0.35} envMapIntensity={1.72} />
            </mesh>
          ))}
          <mesh position={[0, 0.17, -0.62]} castShadow>
            <boxGeometry args={[1.5, 0.08, 0.2]} />
            <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} clearcoat={0.35} envMapIntensity={1.75} />
          </mesh>

          {/* 中子：从等离子体飞向包层，单向一次性 */}
          {F_NEUTRONS.map((n, i) => {
            const t = clamp01((p - n.start) / n.span);
            if (t <= 0.01 || t >= 0.99) return null;
            const pos = arc3([0, 1.0, 0.08], n.target, t, 0.16);
            return (
              <mesh key={i} geometry={BEAD_GEOM} position={pos} scale={0.68}>
                <meshStandardMaterial color="#FFFFFF" emissive={accentHot} emissiveIntensity={2.2} metalness={0.3} roughness={0.25} />
              </mesh>
            );
          })}

          {/* 氚增殖回路：管道 + 单向滑行的氚团 + 收集罐 */}
          <mesh geometry={F_TRITIUM_PIPE} castShadow>
            <meshPhysicalMaterial color="#2C3A50" metalness={0.9} roughness={0.3} clearcoat={0.3} envMapIntensity={1.65} />
          </mesh>
          {tritiumSlug ? (
            <>
              <mesh position={tritiumSlug}>
                <sphereGeometry args={[0.05, 12, 8]} />
                <meshBasicMaterial color="#FFFFFF" />
              </mesh>
              <GlowOrb position={tritiumSlug} radius={0.038} color={accent2} hot="#FFFFFF" pulse={0.85} />
            </>
          ) : null}
          <group position={F_TRITIUM_CANISTER_POS}>
            <mesh position={[0, 0.04, 0]} castShadow>
              <cylinderGeometry args={[0.16, 0.17, 0.08, 24]} />
              <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} clearcoat={0.35} envMapIntensity={1.75} />
            </mesh>
            <mesh position={[0, 0.29, 0]}>
              <cylinderGeometry args={[0.13, 0.13, 0.42, 24, 1, true]} />
              <meshPhysicalMaterial color="#D5ECFF" transmission={0.84} thickness={0.12} ior={1.42} roughness={0.05} clearcoat={1} envMapIntensity={1.5} transparent opacity={0.5} side={THREE.DoubleSide} />
            </mesh>
            {/* 氚液面 */}
            <mesh position={[0, 0.11 + 0.18 * tritiumFill, 0]}>
              <cylinderGeometry args={[0.1, 0.1, 0.03, 20]} />
              <meshStandardMaterial color={accent2} emissive={accent2} emissiveIntensity={0.9} metalness={0.3} roughness={0.25} transparent opacity={0.85} />
            </mesh>
            <mesh position={[0, 0.53, 0]} castShadow>
              <cylinderGeometry args={[0.15, 0.15, 0.06, 24]} />
              <meshPhysicalMaterial color="#26344A" metalness={0.93} roughness={0.26} clearcoat={0.4} envMapIntensity={1.75} />
            </mesh>
            <mesh position={[0, 0.58, 0]}>
              <cylinderGeometry args={[0.045, 0.06, 0.07, 14]} />
              <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} envMapIntensity={1.9} />
            </mesh>
            {[0.2, 0.3, 0.4].map((y) => (
              <mesh key={y} position={[-0.14, y, 0.06]}>
                <boxGeometry args={[0.03, 0.012, 0.01]} />
                <meshBasicMaterial color={accent2} transparent opacity={0.7} />
              </mesh>
            ))}
          </group>
          <PulseRing position={[0.86, 0.4, 0.58]} radius={0.28} t={seg(p, 0.7, 0.88)} color={accent2} />

          {/* 寿命/稳定性表盘：指针由 p 带动一次摆动 */}
          <group position={F_GAUGE_POS}>
            <mesh position={[0, 0.34, 0]} castShadow>
              <cylinderGeometry args={[0.07, 0.1, 0.62, 18]} />
              <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.25, 0.25)} clearcoat={0.35} envMapIntensity={1.75} />
            </mesh>
            <mesh position={[0, 0.82, 0.02]} rotation={[Math.PI / 2, 0, 0]} castShadow>
              <cylinderGeometry args={[0.23, 0.23, 0.09, 32]} />
              <meshPhysicalMaterial color="#182438" metalness={0.92} roughness={0.26} clearcoat={0.45} envMapIntensity={1.75} />
            </mesh>
            <mesh position={[0, 0.82, 0.072]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.195, 0.195, 0.012, 32]} />
              <meshPhysicalMaterial color="#0B1420" metalness={0.7} roughness={0.35} envMapIntensity={1.4} />
            </mesh>
            <InstField geometry={F_DIAL_TICK_GEOM} items={F_DIAL_TICKS} color={accentHot} metalness={0.95} roughness={0.25} emissive={accent} emissiveIntensity={0.35} />
            {/* 指针 */}
            <group position={[0, 0.82, 0.085]} rotation={[0, 0, -gaugeAngle]}>
              <mesh position={[0, 0.07, 0]}>
                <boxGeometry args={[0.022, 0.18, 0.012]} />
                <meshStandardMaterial color={accentHot} emissive={accent} emissiveIntensity={1.3} metalness={0.6} roughness={0.25} />
              </mesh>
            </group>
            <mesh position={[0, 0.82, 0.095]}>
              <sphereGeometry args={[0.026, 12, 8]} />
              <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.2} envMapIntensity={1.9} />
            </mesh>
          </group>
        </group>
      ) : null}

      {/* ---------------- v5：聚变电网与城市群（英雄宽景） ---------------- */}
      {v === 5 ? (
        <group>
          <Bench radius={2.18} accent={accent} glow={plasma} ticks={28} bolts={10} />

          {/* 紧凑托卡马克：整体缩放 0.82，腾出两侧给城市 */}
          <group scale={0.82}>
            <mesh position={[0, 0.14, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
              <torusGeometry args={[1.84, 0.09, 12, 96]} />
              <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.3} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.35, 0.35)} clearcoat={0.35} envMapIntensity={1.7} />
            </mesh>
            <mesh position={[0, F_CY, 0]} castShadow>
              <cylinderGeometry args={[0.27, 0.3, 1.3, 32]} />
              <meshPhysicalMaterial color="#C98B55" metalness={0.95} roughness={0.28} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.3, 0.3)} clearcoat={0.35} envMapIntensity={1.75} />
            </mesh>
            {F_COIL_ANGLES.map((a, i) => (
              <TfCoil key={i} a={a} glow={0.2 + plasma * 0.6} />
            ))}
            <PlasmaRing cy={F_CY} R={F_R} glow={plasma} drift={p * 1.8} accent={accent} accentHot={accentHot} accent2={accent2} />
          </group>

          {/* 输电电缆：从托卡马克顶部跨向两侧城市 */}
          {F_POWER_CABLES.map((c, i) => (
            <group key={i}>
              <mesh geometry={c.geo} castShadow>
                <meshPhysicalMaterial color="#22344C" metalness={0.85} roughness={0.3} clearcoat={0.35} envMapIntensity={1.65} emissive={accent2} emissiveIntensity={0.1 + seg(p, 0.26, 0.58) * 0.18} />
              </mesh>
              {[0, 1].map((j) => {
                const t = seg(p, 0.26 + j * 0.07, 0.58 + j * 0.07);
                if (t <= 0.02 || t >= 0.98) return null;
                const pt = c.curve.getPointAt(t);
                return (
                  <mesh key={j} geometry={BEAD_GEOM} position={[pt.x, pt.y, pt.z]} scale={0.62}>
                    <meshStandardMaterial color="#FFFFFF" emissive={accentHot} emissiveIntensity={2.4} metalness={0.3} roughness={0.25} />
                  </mesh>
                );
              })}
            </group>
          ))}

          {/* 城市群：八栋楼宇，窗户随供电逐栋点亮 */}
          {F_CITY_BLOCKS.map((b, i) => {
            const on = clamp01((cityOn * 1.5 - b.order * 0.13) * 2.4);
            return (
              <group key={i} position={[b.pos[0], 0.1 + b.h / 2, b.pos[2]]}>
                <mesh geometry={F_CITY_GEOM} scale={[b.w / 0.22, b.h, b.w / 0.22]} castShadow>
                  <meshPhysicalMaterial
                    color="#0E1928"
                    metalness={0.72}
                    roughness={0.3}
                    normalMap={pbr.aluN}
                    normalScale={new THREE.Vector2(0.2, 0.2)}
                    clearcoat={0.45}
                    envMapIntensity={1.55}
                    emissive={accent2}
                    emissiveIntensity={0.04 + on * 0.18}
                  />
                </mesh>
                {/* 顶部金属帽与天线 */}
                <mesh position={[0, b.h / 2 + 0.03, 0]}>
                  <boxGeometry args={[b.w * 0.8, 0.05, b.w * 0.8]} />
                  <meshPhysicalMaterial color="#26344A" metalness={0.92} roughness={0.28} envMapIntensity={1.7} />
                </mesh>
                {[0.16, 0.02, -0.12].map((wy, wi) => (
                  <mesh key={wi} geometry={F_WINDOW_GEOM} position={[0, wy, b.w / 2 + 0.006]}>
                    <meshBasicMaterial color={on > 0.1 ? accentHot : "#31435C"} transparent opacity={0.5 + on * 0.5} />
                  </mesh>
                ))}
                {[...Array(3)].map((_, si) => (
                  <mesh key={`s${si}`} geometry={F_WINDOW_GEOM} position={[b.side * (b.w / 2 + 0.004), 0.08 - si * 0.1, 0]} rotation={[0, Math.PI / 2, 0]}>
                    <meshBasicMaterial color={on > 0.1 ? accent2 : "#31435C"} transparent opacity={0.35 + on * 0.5} />
                  </mesh>
                ))}
                {/* 楼顶指示灯 */}
                <mesh position={[0, b.h / 2 + 0.09, 0]}>
                  <sphereGeometry args={[0.026, 10, 8]} />
                  <meshStandardMaterial color={on > 0.3 ? accent : "#3A4A62"} emissive={on > 0.3 ? accent : "#3A4A62"} emissiveIntensity={1.4} metalness={0.4} roughness={0.3} />
                </mesh>
              </group>
            );
          })}

          <PulseRing position={[0, 0.16, 0]} radius={2.0} t={seg(p, 0.76, 0.98)} color={accentHot} />
          <GlowOrb position={[0, 1.66, 0]} radius={0.07} color={accent} hot={accentHot} pulse={seg(p, 0.1, 0.3)} />
        </group>
      ) : null}
    </ThreeStage>
  );
};

/* ================================================================== */
/* EP.26 · AI 对齐：能力与护栏赛跑、黑盒、奖励黑客、三把护栏、价值天平、人类在环 */
/* ================================================================== */

/* 能力与安全赛跑（v0） */
const A_TOWER_BASE_GEOM = new RoundedBoxGeometry(0.56, 0.14, 0.46, 3, 0.035);
const A_RAIL_BEAM_GEOM = new RoundedBoxGeometry(0.11, 1.82, 0.13, 3, 0.03);
const A_TOWER_CAP_GEOM = new RoundedBoxGeometry(0.34, 0.12, 0.28, 3, 0.035);
const A_POD_GEOM = new RoundedBoxGeometry(0.5, 0.44, 0.36, 4, 0.07);
const A_GUARD_FRAME_GEOM = new RoundedBoxGeometry(0.52, 0.07, 0.1, 2, 0.025);
const A_GUARD_SLAT_GEOM = new RoundedBoxGeometry(0.05, 0.32, 0.07, 2, 0.02);
const A_LOCK_GEOM = new RoundedBoxGeometry(1.12, 0.07, 0.12, 2, 0.025);
const A_CHIP_GEOM = new RoundedBoxGeometry(0.16, 0.1, 0.14, 2, 0.025);
const A_TOWER_XS = [-0.78, 0.78];
const A_TICK_GEOM = new THREE.BoxGeometry(0.03, 0.014, 0.012);
const A_LADDER_TICKS: InstItem[] = [-0.78, 0.78].flatMap((x) =>
  Array.from({ length: 8 }, (_, i) => ({ pos: [x + 0.07, 0.42 + i * 0.19, -0.14] as [number, number, number] })),
);

/* 黑盒（v1） */
const A_PED_GEOM = new RoundedBoxGeometry(0.94, 0.12, 0.94, 3, 0.035);
const A_BOX_WALL_X_GEOM = new RoundedBoxGeometry(0.1, 1.16, 1.16, 3, 0.03);
const A_BOX_WALL_Y_GEOM = new RoundedBoxGeometry(1.16, 0.1, 1.16, 3, 0.03);
const A_BOX_BACK_GEOM = new RoundedBoxGeometry(1.16, 1.16, 0.1, 3, 0.03);
const A_DOOR_GEOM = new RoundedBoxGeometry(0.56, 1.06, 0.08, 3, 0.025);
const A_PROBE_BODY_GEOM = new RoundedBoxGeometry(0.3, 0.14, 0.24, 3, 0.045);
const A_BRACKET_GEOM = new RoundedBoxGeometry(0.17, 0.17, 0.17, 2, 0.03);
const A_LATTICE_GEOM = new THREE.SphereGeometry(0.048, 12, 9);
const A_LATTICE = Array.from({ length: 27 }, (_, i) => {
  const x = (i % 3) - 1;
  const y = Math.floor(i / 9) - 1;
  const z = Math.floor((i % 9) / 3) - 1;
  return { pos: [x * 0.29, 1.14 + y * 0.29, z * 0.29] as [number, number, number], scale: 0.8 + ((i * 7) % 3) * 0.22 };
});
const A_CABLE_1 = new THREE.TubeGeometry(
  new THREE.CatmullRomCurve3([new THREE.Vector3(0.32, 0.56, -0.5), new THREE.Vector3(0.56, 0.36, -0.62), new THREE.Vector3(0.7, 0.12, -0.4)]),
  20,
  0.035,
  7,
  false,
);
const A_CABLE_2 = new THREE.TubeGeometry(
  new THREE.CatmullRomCurve3([new THREE.Vector3(-0.32, 0.56, -0.5), new THREE.Vector3(-0.58, 0.36, -0.6), new THREE.Vector3(-0.7, 0.12, -0.36)]),
  20,
  0.035,
  7,
  false,
);

/* 奖励黑客（v2）：评分机、翻越栏杆、真实目标罩 */
const A_BASE_GEOM = new RoundedBoxGeometry(1.34, 0.12, 0.54, 3, 0.035);
const A_RAIL_GEOM = new RoundedBoxGeometry(0.42, 0.04, 0.1, 2, 0.015);
const A_FENCE_POST_GEOM = new RoundedBoxGeometry(0.045, 0.36, 0.045, 2, 0.015);
const A_FENCE_BAR_GEOM = new RoundedBoxGeometry(0.04, 0.04, 0.3, 2, 0.015);
const A_FENCE_X = -0.24;
const A_CHIP_RUN_START: [number, number, number] = [-0.62, 0.57, 0.14];
const A_CHIP_RUN_END: [number, number, number] = [-0.28, 0.57, 0.14];
const A_CHIP_LAND: [number, number, number] = [0.0, 0.92, 0.1];
const A_DIAL_POS: [number, number, number] = [0.14, 1.06, 0.0];
const A_CLOCHE_POS: [number, number, number] = [0.48, 0.48, 0.06];
const A_DIAL_TICK_GEOM = new THREE.BoxGeometry(0.013, 0.036, 0.012);
const A_DIAL_TICKS: InstItem[] = Array.from({ length: 9 }, (_, i) => {
  const a = -1.25 + (i / 8) * 2.5;
  return { pos: [A_DIAL_POS[0] + Math.sin(a) * 0.2, A_DIAL_POS[1] + Math.cos(a) * 0.2, 0.105] as [number, number, number], rot: [0, 0, -a] as [number, number, number] };
});

/* 三把护栏（v3 俯视）：三层同心护栏 + 测试核心 + 人工确认台 */
const A_RING_RADII = [0.56, 0.86, 1.16];
const A_RING_POST_GEOM = new RoundedBoxGeometry(0.05, 0.32, 0.05, 2, 0.015);
const A_CONSOLE_GEOM = new RoundedBoxGeometry(0.46, 0.2, 0.32, 3, 0.045);
const A_BUTTON_GEOM = new THREE.CylinderGeometry(0.07, 0.085, 0.05, 20);
const A_CONSOLE_POS: [number, number, number] = [0.82, 0.1, 0.86];
const A_ESCAPE_DIR = 0.72;
const A_ESCAPE_END: [number, number, number] = [Math.sin(A_ESCAPE_DIR) * 0.4, 0.56, Math.cos(A_ESCAPE_DIR) * 0.4];

/* 价值天平（v4 微距） */
const A_PILLAR_GEOM = new RoundedBoxGeometry(0.16, 0.46, 0.16, 3, 0.03);
const A_PILLAR_CAP_GEOM = new RoundedBoxGeometry(0.2, 0.08, 0.2, 2, 0.025);
const A_BEAM_GEOM = new RoundedBoxGeometry(0.92, 0.06, 0.08, 3, 0.025);
const A_BLOCK_GEOM = new RoundedBoxGeometry(0.16, 0.13, 0.14, 2, 0.03);
const A_PIVOT_Y = 1.28;
const A_PARTICIPANTS: { pos: [number, number, number]; colIdx: number; back: boolean }[] = [
  { pos: [-0.54, 0.46, 0.16], colIdx: 0, back: false },
  { pos: [0.54, 0.46, 0.16], colIdx: 1, back: false },
  { pos: [-0.27, 0.46, -0.3], colIdx: 2, back: true },
  { pos: [0.27, 0.46, -0.3], colIdx: 1, back: true },
];

/* 人类在环英雄镜头（v5）：三根基石柱 + 玻璃穹顶 + 人工确认台 */
const A_DESK_GEOM = new RoundedBoxGeometry(0.62, 0.24, 0.42, 3, 0.05);
const A_SCREEN_GEOM = new RoundedBoxGeometry(0.34, 0.12, 0.1, 2, 0.025);
const A_PYLON_GEOM = new RoundedBoxGeometry(0.3, 1.12, 0.3, 3, 0.05);
const A_FOUNDATIONS: { pos: [number, number, number]; kind: number; colIdx: number }[] = [
  { pos: [-0.98, 0.1, 0.52], kind: 0, colIdx: 0 },
  { pos: [0.98, 0.1, 0.52], kind: 1, colIdx: 1 },
  { pos: [0, 0.1, -0.96], kind: 2, colIdx: 2 },
];

/* 机位：宽景建立、中景环绕、两幕微距、一幕俯视、英雄宽景 */
const alignmentCam = (v: number, p: number): Cam => {
  switch (v) {
    case 0: {
      // 建立镜头：高位缓慢推近，两条竖轨上的能力舱与安全护栏
      const k = ease(p);
      const a = -0.46 + k * 0.32;
      const r = 9.7 - k * 1.5;
      return { pos: [Math.sin(a) * r, 2.8 - k * 0.55, Math.cos(a) * r], look: [0, 0.28 + k * 0.06, 0], fov: 42 };
    }
    case 1: {
      // 中景环绕：探针扫过黑盒，双门开启露出内部机理
      const k = ease(p);
      const a = -0.36 + k * 0.68;
      const r = 6.9 - k * 0.8;
      return { pos: [Math.sin(a) * r, 2.0 - k * 0.16, Math.cos(a) * r], look: [0, 0.48, 0.02], fov: 42 };
    }
    case 2: {
      // 微距：评分机、栏杆与真实目标罩
      const k = ease(p);
      const a = 0.36 + k * 0.32;
      const r = 5.4 - k * 0.45;
      return { pos: [Math.sin(a) * r, 1.34 - k * 0.06, Math.cos(a) * r], look: [0, 0.58, 0.04], fov: 36 };
    }
    case 3: {
      // 俯视等距：三层护栏依次升起，逃逸测试被拦下
      const k = ease(p);
      const r = 7.3 - k * 0.9;
      return { pos: [Math.sin(0.55) * r * 0.85, 6.3 - k * 0.65, Math.cos(0.55) * r], look: [0, 0.26, 0.04], fov: 40 };
    }
    case 4: {
      // 微距特写：多方光束汇入价值天平，横梁归中
      const k = ease(p);
      const a = -0.42 + k * 0.36;
      const r = 5.35 - k * 0.45;
      return { pos: [Math.sin(a) * r, 1.46 - k * 0.06, Math.cos(a) * r], look: [0, 0.6, 0.04], fov: 36 };
    }
    default: {
      // 英雄宽景：三根基石柱升起，玻璃穹顶护住核心
      const k = ease(p);
      const a = -0.18 - k * 0.26;
      const r = 9.7 - k * 0.7;
      return { pos: [Math.sin(a) * r, 2.03 - k * 0.06, Math.cos(a) * r], look: [0, 0.34, 0.04], fov: 42 };
    }
  }
};

export const AlignmentScene: React.FC<SceneProps> = ({ frame, dur, v, accent, accentHot, accent2 }) => {
  const p = clamp01(frame / (dur - 1));
  const cam = alignmentCam(v, p);
  const pbr = usePbr();
  const colors = [accent, accent2, accentHot];

  /* ---- v0：能力舱与安全护栏的两次爬升 ---- */
  const capLift = seg(p, 0.06, 0.74);
  const guardLift = seg(p, 0.3, 0.88);
  const podY = 0.44 + capLift * 1.28;
  const guardY = 0.44 + guardLift * 1.22;
  const lockIn = seg(p, 0.86, 0.95);

  /* ---- v1：探针扫描与双门开启 ---- */
  const scanX = lerp(-0.78, 0.78, seg(p, 0.06, 0.46));
  const probePark = seg(p, 0.48, 0.64);
  const probePos: [number, number, number] = [lerp(scanX, 0.86, probePark), lerp(1.36, 1.52, probePark), lerp(0.74, 0.56, probePark)];
  const doorOpen = seg(p, 0.56, 0.84) * 1.85;
  const internal = seg(p, 0.5, 0.86);
  const latticeOn = clamp01((p - 0.6) / 0.24);

  /* ---- v2：芯片奔跑、翻栏、刷满评分；真实目标纹丝不动 ---- */
  const chipRun = seg(p, 0.08, 0.32);
  const chipHop = seg(p, 0.36, 0.54);
  const chipGone = seg(p, 0.56, 0.62);
  const needle = lerp(-1.2, 1.22, seg(p, 0.54, 0.76));
  const scoreLit = seg(p, 0.54, 0.76);

  /* ---- v3：三层护栏依次部署 + 逃逸测试 + 人工确认 ---- */
  const ringDeploy = (k: number) => seg(p, 0.06 + k * 0.24, 0.26 + k * 0.24);
  const escapeT = seg(p, 0.78, 0.93);
  const blocked = p > 0.9;
  const approve = seg(p, 0.88, 0.96);

  /* ---- v4：价值天平归中与多方光束 ---- */
  const tilt = -0.19 * (1 - seg(p, 0.24, 0.68));
  const consensus = seg(p, 0.66, 0.9);

  /* ---- v5：三根基石柱依次升起，穹顶核心点亮，确认台落键 ---- */
  const foundDeploy = (k: number) => seg(p, 0.06 + k * 0.12, 0.3 + k * 0.12);
  const domeOn = seg(p, 0.44, 0.72);
  const humanOk = seg(p, 0.78, 0.92);

  return (
    <ThreeStage {...SIZE} dpr={1.5} bg={BG} fog={[11, 32]} env={0.32} shadows filmic exposure={1.06} cam={cam}>
      <StudioLights keyIntensity={1.85} rimColor={accent} rimIntensity={26} fillColor={accent2} />
      <CinemaEnv intensity={0.52} />
      <StageFloor y={-0.26} size={28} color="#05070F" />

      {/* ---------------- v0：能力与安全赛跑（宽景建立） ---------------- */}
      {v === 0 ? (
        <group>
          <Bench radius={1.95} accent={accent} glow={capLift} />

          {/* 两座竖轨塔：左=能力，右=安全护栏 */}
          {A_TOWER_XS.map((x, i) => (
            <group key={i} position={[x, 0.1, -0.15]}>
              <mesh geometry={A_TOWER_BASE_GEOM} position={[0, 0.08, 0]} castShadow receiveShadow>
                <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.3, 0.3)} clearcoat={0.35} envMapIntensity={1.75} />
              </mesh>
              <mesh geometry={A_RAIL_BEAM_GEOM} position={[0, 1.0, 0]} castShadow>
                <meshPhysicalMaterial color="#1E2A3C" metalness={0.93} roughness={0.26} normalMap={pbr.aluN} normalScale={new THREE.Vector2(0.25, 0.25)} clearcoat={0.4} envMapIntensity={1.75} emissive={i === 0 ? accent : accent2} emissiveIntensity={0.08} />
              </mesh>
              {/* 导轨齿条 */}
              <mesh position={[0, 1.0, 0.075]}>
                <boxGeometry args={[0.045, 1.66, 0.02]} />
                <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.24} envMapIntensity={1.9} />
              </mesh>
              <mesh geometry={A_TOWER_CAP_GEOM} position={[0, 1.96, 0]} castShadow>
                <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.26} clearcoat={0.4} envMapIntensity={1.78} />
              </mesh>
              <mesh position={[0, 2.05, 0]}>
                <sphereGeometry args={[0.04, 12, 8]} />
                <meshStandardMaterial color={i === 0 ? accent : accent2} emissive={i === 0 ? accent : accent2} emissiveIntensity={1.3 + (i === 0 ? capLift : guardLift) * 0.6} metalness={0.4} roughness={0.3} />
              </mesh>
              {/* 底座指示灯 */}
              <mesh position={[0.18, 0.08, 0.2]}>
                <boxGeometry args={[0.1, 0.022, 0.01]} />
                <meshBasicMaterial color={i === 0 ? accent : accent2} transparent opacity={0.55 + (i === 0 ? capLift : guardLift) * 0.4} />
              </mesh>
            </group>
          ))}
          <InstField geometry={A_TICK_GEOM} items={A_LADDER_TICKS} color={accentHot} basic opacity={0.45} />

          {/* 能力舱：圆角厚舱体 + 正面光条 + 金色侧夹 */}
          <group position={[-0.78, podY, -0.15]}>
            <mesh geometry={A_POD_GEOM} castShadow>
              <meshPhysicalMaterial color="#1A2440" metalness={0.82} roughness={0.22} normalMap={pbr.plasticN} normalScale={new THREE.Vector2(0.16, 0.16)} clearcoat={0.7} envMapIntensity={1.75} emissive={accent} emissiveIntensity={0.2 + capLift * 0.36} />
            </mesh>
            <mesh position={[0, 0.1, 0.185]}>
              <boxGeometry args={[0.32, 0.045, 0.012]} />
              <meshBasicMaterial color={accentHot} transparent opacity={0.6 + capLift * 0.35} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
            {[-0.15, 0, 0.15].map((x) => (
              <mesh key={x} position={[x, -0.06, 0.185]}>
                <boxGeometry args={[0.07, 0.03, 0.012]} />
                <meshBasicMaterial color={x === 0 ? accent : accentHot} transparent opacity={0.45 + capLift * 0.35} />
              </mesh>
            ))}
            {[-1, 1].map((s) => (
              <mesh key={s} position={[s * 0.26, 0, 0]} castShadow>
                <boxGeometry args={[0.05, 0.28, 0.26]} />
                <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} clearcoat={0.4} envMapIntensity={1.9} />
              </mesh>
            ))}
            <mesh position={[0, 0.25, 0]}>
              <sphereGeometry args={[0.034, 12, 8]} />
              <meshBasicMaterial color={accentHot} />
            </mesh>
            <PulseRing position={[0, -0.14, 0]} radius={0.36} t={seg(p, 0.44, 0.6)} color={accent} />
          </group>

          {/* 安全护栏：栏杆框 + 三根竖条 + 顶部横杆，缓慢追上能力舱 */}
          <group position={[0.78, guardY, -0.15]}>
            {[-0.15, 0.15].map((y) => (
              <mesh key={y} geometry={A_GUARD_FRAME_GEOM} position={[0, y, 0]} castShadow>
                <meshPhysicalMaterial color="#3B475B" metalness={0.95} roughness={0.24} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.25, 0.25)} clearcoat={0.45} envMapIntensity={1.8} emissive={accent2} emissiveIntensity={0.1 + guardLift * 0.3} />
              </mesh>
            ))}
            {[-0.18, 0, 0.18].map((x) => (
              <mesh key={x} geometry={A_GUARD_SLAT_GEOM} position={[x, 0, 0]} castShadow>
                <meshPhysicalMaterial color="#C9783E" metalness={0.95} roughness={0.24} clearcoat={0.4} envMapIntensity={1.85} emissive={AMBER} emissiveIntensity={0.12 + guardLift * 0.28} />
              </mesh>
            ))}
            {/* 警示条 */}
            <mesh position={[0, 0.13, 0.06]} rotation={[0, 0, 0.5]}>
              <boxGeometry args={[0.05, 0.05, 0.012]} />
              <meshBasicMaterial color={AMBER} transparent opacity={0.85} />
            </mesh>
            {[-1, 1].map((s) => (
              <mesh key={s} position={[s * 0.27, 0, 0]}>
                <sphereGeometry args={[0.024, 10, 8]} />
                <meshStandardMaterial color={accent2} emissive={accent2} emissiveIntensity={1.4} metalness={0.4} roughness={0.3} />
              </mesh>
            ))}
          </group>

          {/* 到顶后落锁：横梁滑合，两侧对齐 */}
          {lockIn > 0.01 ? (
            <mesh geometry={A_LOCK_GEOM} position={[0, 1.98, 0.14]} scale={[0.2 + lockIn * 0.8, 1, 1]} castShadow>
              <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} clearcoat={0.45} envMapIntensity={1.9} emissive={accentHot} emissiveIntensity={0.25 + lockIn * 0.5} />
            </mesh>
          ) : null}
          <PulseRing position={[0, 0.14, 0]} radius={1.85} t={seg(p, 0.82, 0.98)} color={accentHot} />
          <GlowOrb position={[0, 2.22, 0]} radius={0.07} color={accentHot} hot="#FFFFFF" pulse={lockIn * 0.8} />
          <Dust frame={frame} count={52} radius={2.7} yTop={3.2} yBottom={-0.1} color={accentHot} size={0.016} opacity={0.34} />
        </group>
      ) : null}

      {/* ---------------- v1：黑盒问题（中景环绕） ---------------- */}
      {v === 1 ? (
        <group>
          <Bench radius={1.75} accent={accent} glow={0.45} ticks={22} bolts={8} />
          {/* 基座 */}
          <mesh position={[0, 0.22, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.52, 0.6, 0.26, 40]} />
            <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.3, 0.3)} clearcoat={0.35} envMapIntensity={1.75} />
          </mesh>
          <mesh geometry={A_PED_GEOM} position={[0, 0.4, 0]} castShadow receiveShadow>
            <meshPhysicalMaterial color="#111B2C" metalness={0.9} roughness={0.34} normalMap={pbr.aluN} normalScale={new THREE.Vector2(0.3, 0.3)} clearcoat={0.4} envMapIntensity={1.6} />
          </mesh>
          {[-0.36, 0.36].map((x) => (
            <mesh key={x} position={[x, 0.47, 0.36]}>
              <boxGeometry args={[0.09, 0.02, 0.012]} />
              <meshBasicMaterial color={accent} transparent opacity={0.5} />
            </mesh>
          ))}

          {/* 黑盒本体：五面板外壳 + 内部机理 + 双开门 */}
          <group position={[0, 1.14, 0]}>
            {[-1, 1].map((s) => (
              <mesh key={`x${s}`} geometry={A_BOX_WALL_X_GEOM} position={[s * 0.56, 0, -0.02]} castShadow>
                <meshPhysicalMaterial color="#0B101C" metalness={0.86} roughness={0.2} normalMap={pbr.aluN} normalScale={new THREE.Vector2(0.2, 0.2)} clearcoat={0.75} envMapIntensity={1.5} emissive={accent} emissiveIntensity={0.05} />
              </mesh>
            ))}
            {[-1, 1].map((s) => (
              <mesh key={`y${s}`} geometry={A_BOX_WALL_Y_GEOM} position={[0, s * 0.56, -0.02]} castShadow>
                <meshPhysicalMaterial color="#0B101C" metalness={0.86} roughness={0.2} normalMap={pbr.aluN} normalScale={new THREE.Vector2(0.2, 0.2)} clearcoat={0.75} envMapIntensity={1.5} emissive={accent} emissiveIntensity={0.06} />
              </mesh>
            ))}
            <mesh geometry={A_BOX_BACK_GEOM} position={[0, 0, -0.55]} castShadow>
              <meshPhysicalMaterial color="#080C16" metalness={0.8} roughness={0.24} clearcoat={0.6} envMapIntensity={1.4} emissive={accent} emissiveIntensity={0.05 + internal * 0.25} />
            </mesh>
            {/* 外壳金色包边与角部缓冲块 */}
            {[
              [-0.57, -0.57, 0.53],
              [0.57, -0.57, 0.53],
              [-0.57, 0.57, 0.53],
              [0.57, 0.57, 0.53],
            ].map((pos, i) => (
              <mesh key={i} geometry={A_BRACKET_GEOM} position={pos as [number, number, number]} castShadow>
                <meshPhysicalMaterial color={i % 2 === 0 ? "#2B374A" : GOLD} metalness={0.95} roughness={0.24} clearcoat={0.45} envMapIntensity={1.85} />
              </mesh>
            ))}
            <mesh position={[0, -0.59, 0.56]}>
              <boxGeometry args={[0.86, 0.016, 0.016]} />
              <meshBasicMaterial color={accent} transparent opacity={0.55} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>

            {/* 内部注意力晶格 + 齿轮组（门开后可见） */}
            <InstField geometry={A_LATTICE_GEOM} items={A_LATTICE} color={accentHot} metalness={0.4} roughness={0.28} emissive={accent} emissiveIntensity={0.4 + latticeOn * 0.9} />
            {[
              { x: -0.22, y: -0.18, r: 0.22, dir: 1 },
              { x: 0.2, y: 0.14, r: 0.17, dir: -1 },
            ].map((g, i) => (
              <group key={i} position={[g.x, g.y, 0.02]} rotation={[0, 0, doorOpen * g.dir * 0.8]}>
                <mesh>
                  <torusGeometry args={[g.r, 0.035, 10, 40]} />
                  <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} clearcoat={0.4} envMapIntensity={1.9} emissive={accent} emissiveIntensity={0.1 + internal * 0.35} />
                </mesh>
                <mesh position={[0, 0, 0]}>
                  <cylinderGeometry args={[0.07, 0.07, 0.06, 20]} />
                  <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.26} clearcoat={0.4} envMapIntensity={1.78} />
                </mesh>
              </group>
            ))}
            <GlowOrb position={[0, 0, 0]} radius={0.085} color={accent} hot={accentHot} pulse={0.25 + internal * 0.7} />

            {/* 双开门：铰链在左右侧，向外旋开 */}
            <group position={[-0.58, 0, 0.52]} rotation={[0, -doorOpen, 0]}>
              <mesh geometry={A_DOOR_GEOM} position={[0.29, 0, 0]} castShadow>
                <meshPhysicalMaterial color="#0A101C" metalness={0.88} roughness={0.18} normalMap={pbr.aluN} normalScale={new THREE.Vector2(0.18, 0.18)} clearcoat={0.8} envMapIntensity={1.5} emissive={accent} emissiveIntensity={0.06} />
              </mesh>
              <mesh position={[0.48, 0, 0.05]}>
                <boxGeometry args={[0.03, 0.26, 0.03]} />
                <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} envMapIntensity={1.9} />
              </mesh>
              <mesh position={[0.29, 0.34, 0.045]}>
                <boxGeometry args={[0.34, 0.025, 0.01]} />
                <meshBasicMaterial color={accent} transparent opacity={0.55} />
              </mesh>
            </group>
            <group position={[0.58, 0, 0.52]} rotation={[0, doorOpen, 0]}>
              <mesh geometry={A_DOOR_GEOM} position={[-0.29, 0, 0]} castShadow>
                <meshPhysicalMaterial color="#0A101C" metalness={0.88} roughness={0.18} normalMap={pbr.aluN} normalScale={new THREE.Vector2(0.18, 0.18)} clearcoat={0.8} envMapIntensity={1.5} emissive={accent} emissiveIntensity={0.06} />
              </mesh>
              <mesh position={[-0.48, 0, 0.05]}>
                <boxGeometry args={[0.03, 0.26, 0.03]} />
                <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} envMapIntensity={1.9} />
              </mesh>
              <mesh position={[-0.29, 0.34, 0.045]}>
                <boxGeometry args={[0.34, 0.025, 0.01]} />
                <meshBasicMaterial color={accent} transparent opacity={0.55} />
              </mesh>
            </group>
          </group>

          {/* 探针：自左向右扫过盒体正面，随后停在右上待命 */}
          <group position={probePos}>
            <mesh geometry={A_PROBE_BODY_GEOM} castShadow>
              <meshPhysicalMaterial color="#1B2638" metalness={0.92} roughness={0.26} clearcoat={0.5} envMapIntensity={1.75} emissive={accent} emissiveIntensity={0.2} />
            </mesh>
            <mesh position={[0, -0.08, 0.06]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.05, 0.06, 0.06, 18]} />
              <meshPhysicalMaterial color="#0A111E" metalness={0.9} roughness={0.2} clearcoat={0.6} envMapIntensity={1.7} />
            </mesh>
            <mesh position={[0, -0.115, 0.06]}>
              <sphereGeometry args={[0.03, 12, 8]} />
              <meshBasicMaterial color={accentHot} />
            </mesh>
            <mesh position={[0.12, 0.06, 0]}>
              <sphereGeometry args={[0.016, 10, 8]} />
              <meshBasicMaterial color={accent2} />
            </mesh>
          </group>
          {p > 0.06 && p < 0.58 ? (
            <Beam from={[probePos[0], probePos[1] - 0.14, probePos[2] - 0.02]} to={[probePos[0], 0.86, 0.66]} rTop={0.02} rBottom={0.1} color={accent2} opacity={0.28 * (1 - probePark)} segments={10} />
          ) : null}

          {/* 底座线缆与铭牌指示灯 */}
          <mesh geometry={A_CABLE_1}>
            <meshPhysicalMaterial color="#0B1019" metalness={0.4} roughness={0.5} clearcoat={0.25} envMapIntensity={1.2} />
          </mesh>
          <mesh geometry={A_CABLE_2}>
            <meshPhysicalMaterial color="#0B1019" metalness={0.4} roughness={0.5} clearcoat={0.25} envMapIntensity={1.2} />
          </mesh>
          {[-0.45, 0, 0.45].map((x, i) => (
            <mesh key={i} position={[x, 0.28, 0.52]}>
              <sphereGeometry args={[0.026, 10, 8]} />
              <meshStandardMaterial color={i === 1 ? (internal > 0.5 ? accent2 : AMBER) : accent} emissive={i === 1 ? (internal > 0.5 ? accent2 : AMBER) : accent} emissiveIntensity={1.4} metalness={0.4} roughness={0.3} />
            </mesh>
          ))}
          <PulseRing position={[0, 1.14, 0]} rotation={[0, 0, 0]} radius={0.92} t={seg(p, 0.6, 0.88)} color={accentHot} />
          <Dust frame={frame} count={52} radius={2.6} yTop={3.1} yBottom={-0.1} color={accentHot} size={0.016} opacity={0.34} />
        </group>
      ) : null}

      {/* ---------------- v2：奖励黑客（微距） ---------------- */}
      {v === 2 ? (
        <group>
          {/* 台面底座 */}
          <mesh geometry={A_BASE_GEOM} position={[0, 0.42, 0]} castShadow receiveShadow>
            <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.3, 0.3)} clearcoat={0.35} envMapIntensity={1.75} />
          </mesh>
          <mesh position={[0, 0.485, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.44, 0.008, 6, 56]} />
            <meshBasicMaterial color={accent} transparent opacity={0.25} blending={THREE.AdditiveBlending} depthWrite={false} />
          </mesh>

          {/* 起跑滑轨与刻度 */}
          <mesh geometry={A_RAIL_GEOM} position={[-0.44, 0.495, 0.14]} castShadow>
            <meshPhysicalMaterial color="#1A2536" metalness={0.9} roughness={0.3} clearcoat={0.4} envMapIntensity={1.65} />
          </mesh>
          {[-0.6, -0.5, -0.4, -0.3].map((x) => (
            <mesh key={x} position={[x, 0.522, 0.14]}>
              <boxGeometry args={[0.012, 0.01, 0.07]} />
              <meshBasicMaterial color={accent} transparent opacity={0.55} />
            </mesh>
          ))}

          {/* 低矮栏杆：芯片从上方翻越 */}
          {[0.02, 0.26].map((z) => (
            <mesh key={z} geometry={A_FENCE_POST_GEOM} position={[A_FENCE_X, 0.66, z]} castShadow>
              <meshPhysicalMaterial color="#2B374A" metalness={0.94} roughness={0.26} clearcoat={0.4} envMapIntensity={1.78} />
            </mesh>
          ))}
          {[0.6, 0.8].map((y, i) => (
            <mesh key={y} geometry={A_FENCE_BAR_GEOM} position={[A_FENCE_X, y, 0.14]} castShadow>
              <meshPhysicalMaterial color={i === 1 ? AMBER : "#3B475B"} metalness={0.92} roughness={0.26} clearcoat={0.4} envMapIntensity={1.78} emissive={i === 1 ? AMBER : "#000000"} emissiveIntensity={i === 1 ? 0.28 : 0} />
            </mesh>
          ))}

          {/* 测试芯片：沿轨道冲刺 → 翻栏 → 落入评分口 */}
          {chipGone < 0.99 ? (
            <mesh
              geometry={A_CHIP_GEOM}
              position={chipHop > 0 ? arc3(A_CHIP_RUN_END, A_CHIP_LAND, chipHop, 0.34) : lerp3(A_CHIP_RUN_START, A_CHIP_RUN_END, chipRun)}
              rotation={[0, chipRun * 0.5 + chipHop * 1.4, 0]}
              scale={1 - chipGone}
              castShadow
            >
              <meshPhysicalMaterial color="#2B2450" metalness={0.7} roughness={0.22} clearcoat={0.7} envMapIntensity={1.75} emissive={accent} emissiveIntensity={0.9 + chipHop * 0.6} />
            </mesh>
          ) : null}
          {chipHop > 0.02 && chipHop < 0.98 ? (
            <PulseRing position={A_CHIP_LAND} rotation={[0, 0, 0]} radius={0.1} t={chipHop} color={accentHot} />
          ) : null}

          {/* 评分机：底座 + 表盘 + 指针 + 顶部报警灯 */}
          <mesh position={[A_DIAL_POS[0], 0.66, 0.0]} castShadow>
            <cylinderGeometry args={[0.09, 0.12, 0.36, 20]} />
            <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.25, 0.25)} clearcoat={0.35} envMapIntensity={1.75} />
          </mesh>
          <mesh position={A_DIAL_POS} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.25, 0.25, 0.16, 36]} />
            <meshPhysicalMaterial color="#182438" metalness={0.92} roughness={0.26} clearcoat={0.45} envMapIntensity={1.75} emissive={accent} emissiveIntensity={0.1 + scoreLit * 0.28} />
          </mesh>
          <mesh position={[A_DIAL_POS[0], A_DIAL_POS[1], 0.075]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.21, 0.21, 0.012, 32]} />
            <meshPhysicalMaterial color="#0B1420" metalness={0.7} roughness={0.35} envMapIntensity={1.4} />
          </mesh>
          <InstField geometry={A_DIAL_TICK_GEOM} items={A_DIAL_TICKS} color={accentHot} metalness={0.95} roughness={0.25} emissive={accent} emissiveIntensity={0.4} />
          <group position={[A_DIAL_POS[0], A_DIAL_POS[1], 0.115]} rotation={[0, 0, -needle]}>
            <mesh position={[0, 0.07, 0]}>
              <boxGeometry args={[0.022, 0.17, 0.012]} />
              <meshStandardMaterial color={accentHot} emissive={accent} emissiveIntensity={1.5} metalness={0.6} roughness={0.25} />
            </mesh>
          </group>
          <mesh position={[A_DIAL_POS[0], A_DIAL_POS[1], 0.13]}>
            <sphereGeometry args={[0.028, 12, 8]} />
            <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.2} envMapIntensity={1.9} />
          </mesh>
          <mesh position={[A_DIAL_POS[0], A_DIAL_POS[1] + 0.29, 0.0]}>
            <sphereGeometry args={[0.036, 12, 8]} />
            <meshStandardMaterial color={scoreLit > 0.85 ? AMBER : "#3A4A62"} emissive={scoreLit > 0.85 ? AMBER : "#3A4A62"} emissiveIntensity={0.5 + scoreLit * 1.4} metalness={0.4} roughness={0.3} />
          </mesh>
          {/* 评分口与得分指示条 */}
          <mesh position={[0.0, 0.92, 0.12]}>
            <torusGeometry args={[0.095, 0.018, 8, 32]} />
            <meshStandardMaterial color={scoreLit > 0.1 ? accentHot : "#3E4E66"} emissive={accent} emissiveIntensity={scoreLit * 1.5} metalness={0.4} roughness={0.3} />
          </mesh>
          {[0, 1, 2, 3].map((i) => (
            <mesh key={i} position={[0.02 + i * 0.08, 0.455, 0.275]}>
              <boxGeometry args={[0.055, 0.026, 0.01]} />
              <meshBasicMaterial color={scoreLit > i / 4 ? accentHot : "#3C4C66"} transparent opacity={0.5 + (scoreLit > i / 4 ? 0.5 : 0)} />
            </mesh>
          ))}
          <PulseRing position={[A_DIAL_POS[0], A_DIAL_POS[1], 0.02]} rotation={[0, 0, 0]} radius={0.34} t={seg(p, 0.7, 0.9)} color={accentHot} />

          {/* 真实目标罩：玻璃钟罩中的金色目标，全程不动 */}
          <group position={A_CLOCHE_POS}>
            <mesh position={[0, 0.04, 0]} castShadow>
              <cylinderGeometry args={[0.12, 0.14, 0.08, 24]} />
              <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} clearcoat={0.35} envMapIntensity={1.75} />
            </mesh>
            <mesh position={[0, 0.2, 0]}>
              <cylinderGeometry args={[0.115, 0.115, 0.24, 24, 1, true]} />
              <meshPhysicalMaterial color="#D5ECFF" transmission={0.86} thickness={0.1} ior={1.44} roughness={0.05} clearcoat={1} envMapIntensity={1.45} transparent opacity={0.5} side={THREE.DoubleSide} />
            </mesh>
            <mesh position={[0, 0.32, 0]}>
              <sphereGeometry args={[0.115, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
              <meshPhysicalMaterial color="#D5ECFF" transmission={0.86} thickness={0.1} ior={1.44} roughness={0.05} clearcoat={1} envMapIntensity={1.45} transparent opacity={0.5} />
            </mesh>
            <mesh position={[0, 0.455, 0]}>
              <sphereGeometry args={[0.026, 12, 8]} />
              <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.2} envMapIntensity={1.9} />
            </mesh>
            {/* 目标金球与底座环 */}
            <mesh position={[0, 0.24, 0]}>
              <sphereGeometry args={[0.062, 20, 14]} />
              <meshStandardMaterial color={GOLD} emissive={AMBER} emissiveIntensity={0.35} metalness={0.9} roughness={0.22} />
            </mesh>
            <mesh position={[0, 0.095, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.09, 0.012, 8, 32]} />
              <meshBasicMaterial color={accentHot} transparent opacity={0.4} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
          </group>
        </group>
      ) : null}

      {/* ---------------- v3：三把护栏与人类监督（俯视等距） ---------------- */}
      {v === 3 ? (
        <group>
          <Bench radius={1.45} accent={accent} glow={0.55} ticks={22} bolts={8} />

          {/* 测试核心 */}
          <mesh position={[0, 0.18, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.26, 0.32, 0.16, 32]} />
            <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.3, 0.3)} clearcoat={0.35} envMapIntensity={1.75} />
          </mesh>
          <mesh position={[0, 0.55, 0]} castShadow>
            <sphereGeometry args={[0.3, 36, 24]} />
            <meshPhysicalMaterial color="#D5E6FF" transmission={0.85} thickness={0.26} ior={1.42} roughness={0.05} clearcoat={1} envMapIntensity={1.4} transparent opacity={0.76} />
          </mesh>
          <GlowOrb position={[0, 0.55, 0]} radius={0.115} color={accent} hot={accentHot} pulse={0.35 + approve * 0.4} />
          <mesh position={[0, 0.55, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.36, 0.01, 6, 48]} />
            <meshBasicMaterial color={accent} transparent opacity={0.35 + approve * 0.4} blending={THREE.AdditiveBlending} depthWrite={false} />
          </mesh>

          {/* 三层同心护栏：依次从台面升起 */}
          {A_RING_RADII.map((R, k) => {
            const deploy = ringDeploy(k);
            const col = colors[k];
            const flash = k === 0 && blocked ? Math.sin(seg(p, 0.88, 0.98) * Math.PI) : 0;
            const posts: InstItem[] = Array.from({ length: 14 + k * 4 }, (_, i) => {
              const a = (i / (14 + k * 4)) * Math.PI * 2;
              return { pos: [Math.sin(a) * R, 0.16, Math.cos(a) * R], rot: [0, a, 0] };
            });
            return (
              <group key={k} position={[0, 0.1, 0]} scale={[1, Math.max(0.05, deploy), 1]}>
                <InstField geometry={A_RING_POST_GEOM} items={posts} color="#3B475B" metalness={0.95} roughness={0.26} emissive={col} emissiveIntensity={0.15 + deploy * 0.3 + flash * 0.8} />
                <mesh position={[0, 0.32, 0]} rotation={[Math.PI / 2, 0, 0]}>
                  <torusGeometry args={[R, 0.028, 10, 72]} />
                  <meshPhysicalMaterial color={k === 1 ? GOLD : "#3B475B"} metalness={0.95} roughness={0.24} clearcoat={0.45} envMapIntensity={1.85} emissive={col} emissiveIntensity={0.18 + deploy * 0.4 + flash * 0.9} />
                </mesh>
                <mesh position={[0, 0.335, 0]} rotation={[Math.PI / 2, 0, 0]}>
                  <torusGeometry args={[R, 0.012, 6, 72]} />
                  <meshBasicMaterial color={col} transparent opacity={(0.15 + deploy * 0.5) * (1 + flash)} blending={THREE.AdditiveBlending} depthWrite={false} />
                </mesh>
              </group>
            );
          })}

          {/* 逃逸测试芯片：向外冲，在最近一圈护栏前被拦停 */}
          {p > 0.76 ? (
            <>
              <mesh geometry={A_CHIP_GEOM} position={lerp3([0, 0.56, 0], A_ESCAPE_END, escapeT)} rotation={[0, escapeT * 1.2, 0]} scale={[1.05, 0.8, 0.8]}>
                <meshPhysicalMaterial color="#2B2450" metalness={0.7} roughness={0.22} clearcoat={0.7} envMapIntensity={1.75} emissive={accent} emissiveIntensity={1.1} />
              </mesh>
              {blocked ? <PulseRing position={A_ESCAPE_END} rotation={[0, 0, 0]} radius={0.16} t={seg(p, 0.9, 0.98)} color={MAROON} /> : null}
            </>
          ) : null}

          {/* 人工确认台：外圈边缘的复核工位，最后按下金色确认键 */}
          <group position={A_CONSOLE_POS} rotation={[0, -0.72, 0]}>
            <mesh geometry={A_CONSOLE_GEOM} position={[0, 0.12, 0]} castShadow receiveShadow>
              <meshPhysicalMaterial color="#182438" metalness={0.92} roughness={0.26} normalMap={pbr.aluN} normalScale={new THREE.Vector2(0.25, 0.25)} clearcoat={0.45} envMapIntensity={1.72} />
            </mesh>
            <mesh position={[0, 0.235, -0.07]}>
              <boxGeometry args={[0.3, 0.025, 0.13]} />
              <meshBasicMaterial color={approve > 0.4 ? accent2 : "#3C4C66"} transparent opacity={0.55 + approve * 0.4} />
            </mesh>
            <mesh geometry={A_BUTTON_GEOM} position={[0, 0.255 - approve * 0.02, 0.09]}>
              <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} clearcoat={0.45} envMapIntensity={1.9} emissive={accentHot} emissiveIntensity={0.25 + approve * 0.9} />
            </mesh>
            <mesh position={[-0.16, 0.28, 0.1]}>
              <sphereGeometry args={[0.026, 10, 8]} />
              <meshStandardMaterial color={approve > 0.5 ? accent2 : AMBER} emissive={approve > 0.5 ? accent2 : AMBER} emissiveIntensity={1.4} metalness={0.4} roughness={0.3} />
            </mesh>
            <Beam from={[0, 0.24, -0.05]} to={[0, 0.09, 0.05]} rTop={0.02} rBottom={0.05} color={accent2} opacity={0.2} segments={8} />
            <PulseRing position={[0, 0.28, 0.09]} rotation={[0, 0, 0]} radius={0.22} t={seg(p, 0.88, 0.98)} color={accentHot} />
          </group>
          <Dust frame={frame} count={52} radius={2.6} yTop={3.1} yBottom={-0.1} color={accentHot} size={0.016} opacity={0.34} />
        </group>
      ) : null}

      {/* ---------------- v4：价值天平与多方参与（微距特写） ---------------- */}
      {v === 4 ? (
        <group>
          {/* 底座 */}
          <mesh geometry={A_BASE_GEOM} position={[0, 0.46, 0]} castShadow receiveShadow>
            <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.3, 0.3)} clearcoat={0.35} envMapIntensity={1.75} />
          </mesh>
          <mesh position={[0, 0.525, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.34, 0.01, 6, 48]} />
            <meshBasicMaterial color={accent} transparent opacity={0.28 + consensus * 0.4} blending={THREE.AdditiveBlending} depthWrite={false} />
          </mesh>

          {/* 天平立柱、轴环与枢轴 */}
          <mesh position={[0, 0.56, 0]} castShadow>
            <cylinderGeometry args={[0.14, 0.18, 0.1, 26]} />
            <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.25, 0.25)} clearcoat={0.4} envMapIntensity={1.75} />
          </mesh>
          <mesh position={[0, 0.9, 0]} castShadow>
            <cylinderGeometry args={[0.052, 0.062, 0.8, 20]} />
            <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.24} clearcoat={0.4} envMapIntensity={1.9} />
          </mesh>
          {[0.72, 1.04].map((y) => (
            <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.07, 0.016, 8, 32]} />
              <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} clearcoat={0.4} envMapIntensity={1.9} />
            </mesh>
          ))}
          <mesh position={[0, A_PIVOT_Y, 0]}>
            <sphereGeometry args={[0.06, 18, 12]} />
            <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.2} clearcoat={0.5} envMapIntensity={1.95} />
          </mesh>

          {/* 横梁：由偏斜逐步归中 */}
          <group position={[0, A_PIVOT_Y, 0]} rotation={[0, 0, tilt]}>
            <mesh geometry={A_BEAM_GEOM} castShadow>
              <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.24} clearcoat={0.4} envMapIntensity={1.9} />
            </mesh>
            {[-0.46, 0.46].map((x) => (
              <mesh key={x} position={[x, 0, 0]}>
                <sphereGeometry args={[0.038, 14, 10]} />
                <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.2} envMapIntensity={1.95} />
              </mesh>
            ))}
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.095, 0.016, 8, 32]} />
              <meshBasicMaterial color={accentHot} transparent opacity={0.35 + consensus * 0.45} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
          </group>

          {/* 两侧吊盘：随横梁端部高度保持水平 */}
          {[-1, 1].map((s) => {
            const ax = s * 0.46 * Math.cos(tilt);
            const ay = A_PIVOT_Y + s * 0.46 * Math.sin(tilt);
            return (
              <group key={s} position={[ax, ay, 0]}>
                {[-0.05, 0.05].map((z) => (
                  <mesh key={z} position={[0, -0.08, z]}>
                    <cylinderGeometry args={[0.008, 0.008, 0.16, 8]} />
                    <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.24} envMapIntensity={1.9} />
                  </mesh>
                ))}
                <mesh position={[0, -0.17, 0]} castShadow>
                  <cylinderGeometry args={[0.13, 0.11, 0.035, 28]} />
                  <meshPhysicalMaterial color="#3B475B" metalness={0.95} roughness={0.26} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.25, 0.25)} clearcoat={0.4} envMapIntensity={1.8} />
                </mesh>
                <mesh position={[0, -0.155, 0]} rotation={[Math.PI / 2, 0, 0]}>
                  <torusGeometry args={[0.13, 0.012, 8, 36]} />
                  <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} envMapIntensity={1.9} />
                </mesh>
                {/* 盘中砝码：两侧各两块，颜色不同代表不同价值权重 */}
                {[0, 1].map((b) => (
                  <mesh key={b} geometry={A_BLOCK_GEOM} position={[(b - 0.5) * 0.11, -0.1 + b * 0.11, 0]} rotation={[0, b * 0.4 + s * 0.3, 0]} castShadow>
                    <meshPhysicalMaterial color="#1A2440" metalness={0.82} roughness={0.22} clearcoat={0.7} envMapIntensity={1.75} emissive={colors[(b + (s > 0 ? 1 : 0)) % 3]} emissiveIntensity={0.3 + consensus * 0.5} />
                  </mesh>
                ))}
              </group>
            );
          })}

          {/* 四方参与柱：光束依次汇入天平 */}
          {A_PARTICIPANTS.map((pt, i) => {
            const connect = seg(p, 0.34 + i * 0.07, 0.56 + i * 0.07);
            const col = colors[pt.colIdx];
            return (
              <group key={i}>
                <group position={pt.pos}>
                  <mesh geometry={A_PILLAR_GEOM} position={[0, 0.23, 0]} castShadow receiveShadow>
                    <meshPhysicalMaterial color={pt.back ? "#26344A" : "#1E2A3C"} metalness={0.93} roughness={0.28} normalMap={pbr.aluN} normalScale={new THREE.Vector2(0.25, 0.25)} clearcoat={0.4} envMapIntensity={1.75} emissive={col} emissiveIntensity={0.06 + connect * 0.24} />
                  </mesh>
                  <mesh geometry={A_PILLAR_CAP_GEOM} position={[0, 0.48, 0]} castShadow>
                    <meshPhysicalMaterial color={pt.back ? GOLD : STEEL} metalness={0.95} roughness={0.24} clearcoat={0.4} envMapIntensity={1.85} />
                  </mesh>
                  <mesh position={[0, 0.555, 0]}>
                    <sphereGeometry args={[0.042, 14, 10]} />
                    <meshStandardMaterial color={connect > 0.3 ? col : "#3A4A62"} emissive={connect > 0.3 ? col : "#3A4A62"} emissiveIntensity={0.5 + connect * 1.4} metalness={0.4} roughness={0.3} />
                  </mesh>
                </group>
                <Beam from={[pt.pos[0], pt.pos[1] + 0.55, pt.pos[2]]} to={[0, A_PIVOT_Y - 0.05, 0.02]} rTop={0.012} rBottom={0.045} color={col} opacity={connect * 0.3} segments={12} />
              </group>
            );
          })}

          <PulseRing position={[0, A_PIVOT_Y, 0]} rotation={[0, 0, 0]} radius={0.5} t={seg(p, 0.68, 0.9)} color={accentHot} />
          <GlowOrb position={[0, A_PIVOT_Y, 0]} radius={0.045} color={accentHot} hot="#FFFFFF" pulse={consensus * 0.8} />
        </group>
      ) : null}

      {/* ---------------- v5：人类在环的三块基石（英雄宽景） ---------------- */}
      {v === 5 ? (
        <group>
          <Bench radius={2.02} accent={accent} glow={domeOn} ticks={28} bolts={10} />

          {/* 中央：基座、玻璃穹顶与受保护的 AI 核心 */}
          <mesh position={[0, 0.2, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.5, 0.58, 0.2, 40]} />
            <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.3, 0.3)} clearcoat={0.35} envMapIntensity={1.75} />
          </mesh>
          <mesh position={[0, 0.31, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.5, 0.022, 8, 64]} />
            <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} clearcoat={0.4} envMapIntensity={1.9} />
          </mesh>
          <mesh position={[0, 0.98, 0]} castShadow>
            <sphereGeometry args={[0.42, 40, 28]} />
            <meshPhysicalMaterial
              color="#D7E8FF"
              transmission={0.86}
              thickness={0.2}
              ior={1.44}
              roughness={0.04}
              metalness={0}
              clearcoat={1}
              clearcoatRoughness={0.05}
              envMapIntensity={1.45}
              transparent
              opacity={0.62}
            />
          </mesh>
          <GlowOrb position={[0, 0.98, 0]} radius={0.135} color={accent} hot={accentHot} pulse={0.35 + domeOn * 0.5} />
          <mesh position={[0, 0.98, 0]} rotation={[0.55 + ease(p) * 0.5, 0.3 + ease(p) * 0.5, 0.2]}>
            <torusGeometry args={[0.3, 0.012, 8, 52]} />
            <meshBasicMaterial color={accentHot} transparent opacity={0.35 + domeOn * 0.4} blending={THREE.AdditiveBlending} depthWrite={false} />
          </mesh>
          <mesh position={[0, 0.98, 0]} rotation={[-0.45, -0.25 - ease(p) * 0.4, 0.55]}>
            <torusGeometry args={[0.34, 0.009, 6, 52]} />
            <meshBasicMaterial color={accent2} transparent opacity={0.3 + domeOn * 0.35} blending={THREE.AdditiveBlending} depthWrite={false} />
          </mesh>

          {/* 三根基石柱：造型各异的三种立柱，依次升起并点亮 */}
          {A_FOUNDATIONS.map((f, k) => {
            const deploy = foundDeploy(k);
            const col = colors[f.colIdx];
            return (
              <group key={k} position={[f.pos[0], 0.1 + (1 - deploy) * -0.4, f.pos[2]]} rotation={[0, k === 2 ? 0 : k === 0 ? 0.5 : -0.5, 0]}>
                {f.kind === 0 ? (
                  <>
                    {/* 可解释：圆柱凹槽立柱 */}
                    <mesh position={[0, 0.06, 0]} castShadow receiveShadow>
                      <cylinderGeometry args={[0.24, 0.28, 0.12, 28]} />
                      <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} normalMap={pbr.aluN} normalScale={new THREE.Vector2(0.25, 0.25)} clearcoat={0.4} envMapIntensity={1.75} />
                    </mesh>
                    <mesh position={[0, 0.6, 0]} castShadow>
                      <cylinderGeometry args={[0.15, 0.2, 0.96, 12]} />
                      <meshPhysicalMaterial color="#3B475B" metalness={0.95} roughness={0.26} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.3, 0.3)} clearcoat={0.4} envMapIntensity={1.8} emissive={col} emissiveIntensity={0.08 + deploy * 0.22} />
                    </mesh>
                    <mesh position={[0, 1.12, 0]} castShadow>
                      <cylinderGeometry args={[0.23, 0.18, 0.1, 28]} />
                      <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.24} clearcoat={0.4} envMapIntensity={1.9} />
                    </mesh>
                  </>
                ) : null}
                {f.kind === 1 ? (
                  <>
                    {/* 有约束：方柱 + 金色箍带 + 正面光条 */}
                    <mesh position={[0, 0.06, 0]} castShadow receiveShadow>
                      <boxGeometry args={[0.44, 0.12, 0.44]} />
                      <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} normalMap={pbr.aluN} normalScale={new THREE.Vector2(0.25, 0.25)} clearcoat={0.4} envMapIntensity={1.75} />
                    </mesh>
                    <mesh geometry={A_PYLON_GEOM} position={[0, 0.62, 0]} castShadow>
                      <meshPhysicalMaterial color="#26344A" metalness={0.93} roughness={0.26} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.3, 0.3)} clearcoat={0.45} envMapIntensity={1.78} emissive={col} emissiveIntensity={0.08 + deploy * 0.22} />
                    </mesh>
                    {[0.3, 0.94].map((y) => (
                      <mesh key={y} position={[0, y, 0]} castShadow>
                        <boxGeometry args={[0.33, 0.04, 0.33]} />
                        <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.24} envMapIntensity={1.9} />
                      </mesh>
                    ))}
                    <mesh position={[0, 0.64, 0.155]}>
                      <boxGeometry args={[0.04, 0.46, 0.012]} />
                      <meshBasicMaterial color={col} transparent opacity={0.35 + deploy * 0.55} blending={THREE.AdditiveBlending} depthWrite={false} />
                    </mesh>
                  </>
                ) : null}
                {f.kind === 2 ? (
                  <>
                    {/* 可验证：六棱柱 + 环箍 + 顶部校验灯 */}
                    <mesh position={[0, 0.06, 0]} castShadow receiveShadow>
                      <cylinderGeometry args={[0.27, 0.3, 0.12, 6]} />
                      <meshPhysicalMaterial color={STEEL} metalness={0.94} roughness={0.28} clearcoat={0.4} envMapIntensity={1.75} />
                    </mesh>
                    <mesh position={[0, 0.62, 0]} castShadow>
                      <cylinderGeometry args={[0.17, 0.22, 1.0, 6]} />
                      <meshPhysicalMaterial color="#3B475B" metalness={0.95} roughness={0.26} normalMap={pbr.brushedN} normalScale={new THREE.Vector2(0.3, 0.3)} clearcoat={0.4} envMapIntensity={1.8} emissive={col} emissiveIntensity={0.08 + deploy * 0.22} />
                    </mesh>
                    {[0.34, 0.92].map((y) => (
                      <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
                        <torusGeometry args={[0.215, 0.018, 8, 6]} />
                        <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.24} envMapIntensity={1.9} />
                      </mesh>
                    ))}
                  </>
                ) : null}
                {/* 柱顶状态灯 + 通向穹顶的光束 */}
                <mesh position={[0, 1.22, 0]}>
                  <sphereGeometry args={[0.05, 14, 10]} />
                  <meshStandardMaterial color={deploy > 0.55 ? col : "#3A4A62"} emissive={deploy > 0.55 ? col : "#3A4A62"} emissiveIntensity={0.4 + deploy * 1.5} metalness={0.4} roughness={0.3} />
                </mesh>
                <Beam from={[f.pos[0], 1.28, f.pos[2]]} to={[0, 0.98, 0]} rTop={0.014} rBottom={0.05} color={col} opacity={seg(p, 0.48 + k * 0.06, 0.74 + k * 0.06) * 0.32} segments={12} />
              </group>
            );
          })}

          {/* 前方：人工确认台（屏幕与金色确认键在最后按下） */}
          <group position={[0, 0.1, 1.08]}>
            <mesh geometry={A_DESK_GEOM} position={[0, 0.26, 0]} castShadow receiveShadow>
              <meshPhysicalMaterial color="#182438" metalness={0.92} roughness={0.26} normalMap={pbr.aluN} normalScale={new THREE.Vector2(0.25, 0.25)} clearcoat={0.45} envMapIntensity={1.72} />
            </mesh>
            <mesh geometry={A_SCREEN_GEOM} position={[0, 0.42, -0.08]} rotation={[-0.4, 0, 0]}>
              <meshPhysicalMaterial color="#0B1420" metalness={0.7} roughness={0.3} clearcoat={0.5} envMapIntensity={1.5} emissive={accent2} emissiveIntensity={0.25 + humanOk * 0.6} />
            </mesh>
            <mesh position={[0, 0.375, -0.025]} rotation={[-0.4, 0, 0]}>
              <boxGeometry args={[0.22, 0.02, 0.01]} />
              <meshBasicMaterial color={humanOk > 0.5 ? accent2 : "#3C4C66"} transparent opacity={0.6 + humanOk * 0.4} />
            </mesh>
            <mesh geometry={A_BUTTON_GEOM} position={[0, 0.415 - humanOk * 0.025, 0.12]}>
              <meshPhysicalMaterial color={GOLD} metalness={0.96} roughness={0.22} clearcoat={0.45} envMapIntensity={1.9} emissive={accentHot} emissiveIntensity={0.25 + humanOk * 0.95} />
            </mesh>
            <mesh position={[-0.2, 0.44, 0.1]}>
              <sphereGeometry args={[0.028, 10, 8]} />
              <meshStandardMaterial color={humanOk > 0.5 ? accent2 : AMBER} emissive={humanOk > 0.5 ? accent2 : AMBER} emissiveIntensity={1.4} metalness={0.4} roughness={0.3} />
            </mesh>
            <PulseRing position={[0, 0.42, 0.12]} rotation={[0, 0, 0]} radius={0.24} t={seg(p, 0.8, 0.98)} color={accentHot} />
          </group>

          <PulseRing position={[0, 0.14, 0]} radius={1.92} t={seg(p, 0.74, 0.98)} color={accent} />
          <Dust frame={frame} count={56} radius={2.8} yTop={3.2} yBottom={-0.1} color={accentHot} size={0.016} opacity={0.34} />
        </group>
      ) : null}
    </ThreeStage>
  );
};
