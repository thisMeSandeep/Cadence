import type { TaskSize } from "./enums";

// Story-point value of each task size, used for sprint capacity and workload math.
export const SIZE_POINTS: Record<TaskSize, number> = {
  S: 1,
  M: 2,
  L: 3,
  XL: 5,
};
