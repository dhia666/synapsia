import type {
  PathologyModelConfig,
  SupportedScenario,
  VisualizationClassification,
} from "@/types/visualization";

export const SUPPORTED_SCENARIOS: SupportedScenario[] = [
  "myocardial_infarction",
  "asthma",
  "kidney_stone",
];

export const PATHOLOGY_MODEL_MAP: Record<SupportedScenario, PathologyModelConfig> = {
  myocardial_infarction: {
    model: "heart",
    assetPath: "/models/heart.glb",
    legendLabel: "Blocked artery",
    legendColor: "#DC2626",
    defaultFocusRegion: "coronary_artery",
  },
  asthma: {
    model: "lungs",
    assetPath: "/models/lungs.glb",
    legendLabel: "Airway narrowing",
    legendColor: "#EA580C",
    defaultFocusRegion: "airway",
  },
  kidney_stone: {
    model: "kidney",
    assetPath: "/models/kidney.glb",
    legendLabel: "Stone obstruction",
    legendColor: "#A855F7",
    defaultFocusRegion: "ureter",
  },
};

export const DEFAULT_SUMMARY_BY_SCENARIO: Record<SupportedScenario, string> = {
  myocardial_infarction:
    "Coronary artery blockage reduces blood flow to heart muscle.",
  asthma:
    "Airway inflammation and narrowing increase breathing resistance.",
  kidney_stone:
    "A urinary tract obstruction causes pressure and pain in the kidney.",
};

export function normalizeClassification(
  data: Partial<VisualizationClassification> & { scenario: SupportedScenario },
): VisualizationClassification {
  const mapped = PATHOLOGY_MODEL_MAP[data.scenario];

  return {
    scenario: data.scenario,
    model: mapped.model,
    focusRegion: data.focusRegion?.trim() || mapped.defaultFocusRegion,
    summary: data.summary?.trim() || DEFAULT_SUMMARY_BY_SCENARIO[data.scenario],
  };
}
