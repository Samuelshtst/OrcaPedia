import {
  handleListLevel3Units,
  handleUpdateLevel3PreviewConfig,
} from "@/modules/advanced_learning/api/level3";

export const dynamic = "force-dynamic";

export const GET = handleListLevel3Units;
export const PATCH = handleUpdateLevel3PreviewConfig;
