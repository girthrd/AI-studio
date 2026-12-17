import * as THREE from "three";

/**
 * 3D 齿轮几何生成工具（外齿轮 + 内齿圈）。
 * 齿形为梯形渐开线近似，足够在电影级渲染中呈现可信的机械啮合。
 */

const polar = (r: number, a: number): [number, number] => [Math.cos(a) * r, Math.sin(a) * r];

/** 外齿轮：外轮廓带齿，中心为圆孔（轮毂/辐条由组件另建） */
export const makeExternalGearGeometry = (opts: {
  teeth: number;
  module: number;
  thickness: number;
  innerRadius: number;
}) => {
  const { teeth, module, thickness, innerRadius } = opts;
  const pitchR = (teeth * module) / 2;
  const rootR = pitchR - 1.25 * module;
  const tipR = pitchR + module;
  const p = (Math.PI * 2) / teeth;
  const pts: THREE.Vector2[] = [];
  for (let k = 0; k < teeth; k += 1) {
    const a = k * p;
    const add = (r: number, ang: number) => {
      const [x, y] = polar(r, ang);
      pts.push(new THREE.Vector2(x, y));
    };
    add(rootR, a - 0.32 * p);
    add(tipR, a - 0.17 * p);
    add(tipR, a + 0.17 * p);
    add(rootR, a + 0.32 * p);
    add(rootR, a + 0.5 * p);
  }
  const shape = new THREE.Shape(pts);
  const hole = new THREE.Path();
  hole.absarc(0, 0, innerRadius, 0, Math.PI * 2, true);
  shape.holes.push(hole);
  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.014,
    bevelSegments: 2,
    curveSegments: 20,
  });
  geom.translate(0, 0, -thickness / 2);
  geom.computeVertexNormals();
  return geom;
};

/** 内齿圈：外圆为光滑圆环，内孔带齿（齿尖朝内） */
export const makeInternalRingGeometry = (opts: {
  teeth: number;
  module: number;
  thickness: number;
  outerRadius: number;
}) => {
  const { teeth, module, thickness, outerRadius } = opts;
  const pitchR = (teeth * module) / 2;
  const toothTipR = pitchR - module; // 齿尖（朝内，半径更小）
  const grooveR = pitchR + 1.25 * module; // 齿槽底（半径更大）
  const p = (Math.PI * 2) / teeth;
  const outer = new THREE.Shape();
  outer.absarc(0, 0, outerRadius, 0, Math.PI * 2, false);
  // 内齿路径按顺时针排列，作为 Shape 的孔
  const holes: THREE.Vector2[] = [];
  for (let k = teeth - 1; k >= 0; k -= 1) {
    const a = k * p;
    const add = (r: number, ang: number) => {
      const [x, y] = polar(r, ang);
      holes.push(new THREE.Vector2(x, y));
    };
    add(grooveR, a - 0.32 * p);
    add(toothTipR, a - 0.17 * p);
    add(toothTipR, a + 0.17 * p);
    add(grooveR, a + 0.32 * p);
    add(grooveR, a + 0.5 * p);
  }
  const inner = new THREE.Path(holes);
  outer.holes.push(inner);
  const geom = new THREE.ExtrudeGeometry(outer, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.016,
    bevelSegments: 2,
    curveSegments: 64,
  });
  geom.translate(0, 0, -thickness / 2);
  geom.computeVertexNormals();
  return geom;
};
