import type React from "react";
import type { SceneKey } from "./types";
import type { SceneProps } from "./common";
import { AttentionScene, CotScene, DiffusionScene, GpuScene } from "./scenesIntelligence";
import { BciScene, CoolingScene, HbmScene, LidarScene, QuantumScene, SatelliteScene } from "./scenesInfra";
import { AgentScene, GlassesScene, OnDeviceScene, RobotScene, VibeCodeScene } from "./scenesTrendsA";
import { CompanionScene, DeepfakeScene, EvtolScene, MoeScene, VideoGenScene } from "./scenesTrendsB";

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
  agent: AgentScene,
  vibecode: VibeCodeScene,
  robot: RobotScene,
  glasses: GlassesScene,
  ondevice: OnDeviceScene,
  moe: MoeScene,
  videogen: VideoGenScene,
  deepfake: DeepfakeScene,
  companion: CompanionScene,
  evtol: EvtolScene,
};
