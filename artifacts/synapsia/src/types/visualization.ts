export type SupportedScenario =
  | "myocardial_infarction"
  | "asthma"
  | "kidney_stone";

export type SupportedModel = "heart" | "lungs" | "kidney";

export interface VisualizationClassification {
  scenario: SupportedScenario;
  model: SupportedModel;
  focusRegion: string;
  summary: string;
}

export interface VisualizationClassificationResult extends VisualizationClassification {
  source: "lmstudio" | "keyword_fallback";
  warning?: string;
}

export interface PathologyModelConfig {
  model: SupportedModel;
  assetPath: string;
  legendLabel: string;
  legendColor: string;
  defaultFocusRegion: string;
}
