import type { IconId } from "#/engine/view.ts";
import type { DrawInk } from "#/ui/ink/draw.ts";
import { COURT } from "#/ui/ink/icons/court.ts";
import { ERRANDS } from "#/ui/ink/icons/errands.ts";
import { GOODS } from "#/ui/ink/icons/goods.ts";
import { MOMENTS } from "#/ui/ink/icons/moments.ts";
import { SUPPLIES } from "#/ui/ink/icons/supplies.ts";
import { THRONE } from "#/ui/ink/icons/throne.ts";

export const ICONS: Record<IconId, DrawInk> = { ...GOODS, ...THRONE, ...ERRANDS, ...COURT, ...MOMENTS, ...SUPPLIES };
