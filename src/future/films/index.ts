import type { FilmDef } from "../types";
import { ATTENTION_FILM } from "./attention";
import { DIFFUSION_FILM } from "./diffusion";
import { GPU_FILM } from "./gpu";
import { COT_FILM } from "./cot";
import { HBM_FILM } from "./hbm";
import { QUANTUM_FILM } from "./quantum";
import { LIDAR_FILM } from "./lidar";
import { COOLING_FILM } from "./cooling";
import { BCI_FILM } from "./bci";
import { SATELLITE_FILM } from "./satellite";
import { AGENT_FILM } from "./agent";
import { VIBECODE_FILM } from "./vibecode";
import { ROBOT_FILM } from "./robot";
import { GLASSES_FILM } from "./glasses";
import { ONDEVICE_FILM } from "./ondevice";
import { MOE_FILM } from "./moe";
import { VIDEOGEN_FILM } from "./videogen";
import { DEEPFAKE_FILM } from "./deepfake";
import { COMPANION_FILM } from "./companion";
import { EVTOL_FILM } from "./evtol";

export const FUTURE_FILMS: FilmDef[] = [
  ATTENTION_FILM,
  DIFFUSION_FILM,
  GPU_FILM,
  COT_FILM,
  HBM_FILM,
  QUANTUM_FILM,
  LIDAR_FILM,
  COOLING_FILM,
  BCI_FILM,
  SATELLITE_FILM,
  AGENT_FILM,
  VIBECODE_FILM,
  ROBOT_FILM,
  GLASSES_FILM,
  ONDEVICE_FILM,
  MOE_FILM,
  VIDEOGEN_FILM,
  DEEPFAKE_FILM,
  COMPANION_FILM,
  EVTOL_FILM,
];
