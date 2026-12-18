import type React from "react";
import type { SceneKey } from "./types";
import type { SceneProps } from "./common";
import { AttentionScene, CotScene, DiffusionScene, GpuScene } from "./scenesIntelligence";
import { BciScene, CoolingScene, HbmScene, LidarScene, QuantumScene, SatelliteScene } from "./scenesInfra";
import { AgentScene } from "./scenesAgent";
import { GlassesScene, OnDeviceScene, RobotScene, VibeCodeScene } from "./scenesTrendsA";
import { CompanionScene, DeepfakeScene, EvtolScene, MoeScene, VideoGenScene } from "./scenesTrendsB";
import { BatteryScene, PhotonicsScene, RagScene } from "./scenesRefinedD";
import { DigitalHumanScene, E2eScene, EducationScene, RocketScene } from "./scenesNextB";
import { ProteinScene, FusionScene, AlignmentScene } from "./scenesRefinedE";
import { WorldModelScene } from "./scenesWorldModel";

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
  rag: RagScene,
  battery: BatteryScene,
  photonics: PhotonicsScene,
  protein: ProteinScene,
  fusion: FusionScene,
  alignment: AlignmentScene,
  digitalhuman: DigitalHumanScene,
  education: EducationScene,
  e2e: E2eScene,
  rocket: RocketScene,
  worldmodel: WorldModelScene,
};
