import type React from "react";
import type { SceneKey } from "./types";
import type { SceneProps } from "./common";
import { AttentionScene, CotScene, DiffusionScene, GpuScene } from "./scenesIntelligence";
import { BciScene, CoolingScene, HbmScene, LidarScene, QuantumScene, SatelliteScene } from "./scenesInfra";

export const SCENES: Record<SceneKey, React.FC<SceneProps>> = {
  attention: AttentionScene,
  diffusion: DiffusionScene,
  gpu: GpuScene,
  cot: CotScene,
  hbm: HbmScene,
  quantum: QuantumScene,
  lidar: LidarScene,
  cooling: CoolingScene,
  bci: BciScene,
  satellite: SatelliteScene,
};
