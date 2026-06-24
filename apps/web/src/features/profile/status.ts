import {
  CircleDot,
  Headphones,
  Video,
  Plane,
  Thermometer,
  Palmtree,
  House,
  MinusCircle,
  type LucideIcon,
} from "lucide-react";
import type { UserStatus } from "@cadence/types";
import type { Profile } from "./queries";

export const STATUS_PRESETS: Record<
  UserStatus,
  { label: string; icon: LucideIcon; color: string }
> = {
  available: { label: "Available", icon: CircleDot, color: "text-emerald-500" },
  focusing: { label: "Focusing", icon: Headphones, color: "text-violet-500" },
  meeting: { label: "In a meeting", icon: Video, color: "text-amber-500" },
  travelling: { label: "Travelling", icon: Plane, color: "text-sky-500" },
  sick: { label: "Out sick", icon: Thermometer, color: "text-rose-500" },
  vacation: { label: "On vacation", icon: Palmtree, color: "text-teal-500" },
  remote: { label: "Working remotely", icon: House, color: "text-blue-500" },
  dnd: { label: "Do not disturb", icon: MinusCircle, color: "text-red-500" },
};

// Auto-clear choices; value is minutes from now (null = never).
export const CLEAR_OPTIONS: { label: string; minutes: number | null }[] = [
  { label: "Don't clear", minutes: null },
  { label: "30 minutes", minutes: 30 },
  { label: "1 hour", minutes: 60 },
  { label: "4 hours", minutes: 240 },
  { label: "Today", minutes: 60 * 8 },
  { label: "This week", minutes: 60 * 24 * 7 },
];

// The status to actually show: null once the auto-clear time has passed, so an
// expired "Travelling" doesn't linger on a teammate's profile.
export function activeStatus(profile: Pick<Profile, "status" | "statusClearAt">) {
  if (!profile.status) return null;
  if (profile.statusClearAt && new Date(profile.statusClearAt).getTime() < Date.now()) {
    return null;
  }
  return profile.status;
}
