import { CarFront, CircleDot, Cog, Disc3, Droplets, Fan, Filter, MoveVertical, Package, Settings2, Zap, type LucideIcon } from "lucide-react";

/** Icons for the seeded top-level categories (Backend seed-catalog); anything else gets a box. */
const CATEGORY_ICONS: Record<string, LucideIcon> = {
  filters: Filter,
  brakes: Disc3,
  engine: Cog,
  suspension: MoveVertical,
  cooling: Fan,
  electrical: Zap,
  transmission: Settings2,
  "oils-fluids": Droplets,
  body: CarFront,
  tyres: CircleDot,
};

export const categoryIcon = (slug: string): LucideIcon => CATEGORY_ICONS[slug] ?? Package;
