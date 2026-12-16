import { useEffect, useState } from "react";
import { continueRender, delayRender, staticFile } from "remotion";
import * as THREE from "three";
import { RGBELoader } from "three/examples/jsm/loaders/RGBELoader.js";

/** 全部为 CC0 素材：Poly Haven HDRI + ambientCG PBR 贴图（512px 精简版） */
export type LithoTextures = {
  hdr: THREE.DataTexture;
  brushedNormal: THREE.Texture;
  brushedRough: THREE.Texture;
  aluNormal: THREE.Texture;
  aluRough: THREE.Texture;
  plasticNormal: THREE.Texture;
  plasticRough: THREE.Texture;
};

const loadJpg = (file: string) =>
  new Promise<THREE.Texture>((resolve, reject) => {
    new THREE.TextureLoader().load(
      staticFile(`textures/pbr/${file}`),
      (tex) => {
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.colorSpace = THREE.NoColorSpace;
        tex.anisotropy = 4;
        resolve(tex);
      },
      undefined,
      reject,
    );
  });

const loadHdr = () =>
  new Promise<THREE.DataTexture>((resolve, reject) => {
    new RGBELoader().load(
      staticFile("textures/hdri/studio_small_08_2k.hdr"),
      (tex) => {
        tex.mapping = THREE.EquirectangularReflectionMapping;
        resolve(tex);
      },
      undefined,
      reject,
    );
  });

let cache: LithoTextures | null = null;
let loading: Promise<LithoTextures> | null = null;

const loadAll = (): Promise<LithoTextures> => {
  if (cache) return Promise.resolve(cache);
  if (!loading) {
    loading = Promise.all([
      loadHdr(),
      loadJpg("brushed_normal.jpg"),
      loadJpg("brushed_rough.jpg"),
      loadJpg("alu_normal.jpg"),
      loadJpg("alu_rough.jpg"),
      loadJpg("plastic_normal.jpg"),
      loadJpg("plastic_rough.jpg"),
    ]).then(([hdr, brushedNormal, brushedRough, aluNormal, aluRough, plasticNormal, plasticRough]) => {
      cache = { hdr, brushedNormal, brushedRough, aluNormal, aluRough, plasticNormal, plasticRough };
      return cache;
    });
  }
  return loading;
};

/** 预加载全部贴图；加载完成后场景组件可同步读取 */
export const useLithoTextures = (): boolean => {
  const [ready, setReady] = useState(Boolean(cache));
  const [handle] = useState(() => (cache ? null : delayRender("加载光刻短片 HDRI 与 PBR 贴图")));
  useEffect(() => {
    if (cache) return;
    let alive = true;
    loadAll()
      .then(() => {
        if (alive) setReady(true);
      })
      .catch((err) => {
        console.error("贴图加载失败，场景将退回无贴图材质", err);
        if (alive) setReady(true);
      });
    return () => {
      alive = false;
    };
  }, []);
  useEffect(() => {
    if (ready && handle !== null) continueRender(handle);
  }, [ready, handle]);
  return ready;
};

export const getLithoTextures = (): LithoTextures => {
  if (!cache) {
    throw new Error("Litho textures not loaded yet");
  }
  return cache;
};

/** 克隆贴图并设置平铺次数，用于不同尺度的模型 */
export const repeat = (tex: THREE.Texture, rx: number, ry: number): THREE.Texture => {
  const t = tex.clone();
  t.needsUpdate = true;
  t.repeat.set(rx, ry);
  return t;
};
