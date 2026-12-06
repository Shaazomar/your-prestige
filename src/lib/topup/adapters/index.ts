import { artize } from "./artize";
import { essco } from "./essco";
import { jaquar } from "./jaquar";
import { motto } from "./motto";
import type { Adapter, BrandKey } from "../types";

export const ADAPTERS: Record<BrandKey, Adapter> = { jaquar, artize, essco, motto };
export const BRAND_KEYS = Object.keys(ADAPTERS) as BrandKey[];
