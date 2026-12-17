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
];
