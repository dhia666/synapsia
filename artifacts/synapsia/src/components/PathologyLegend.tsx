import { PATHOLOGY_MODEL_MAP } from "@/lib/pathologyMap";
import type { VisualizationClassificationResult } from "@/types/visualization";

interface PathologyLegendProps {
  classification: VisualizationClassificationResult;
}

export function PathologyLegend({ classification }: PathologyLegendProps) {
  const mapped = PATHOLOGY_MODEL_MAP[classification.scenario];

  return (
    <div className="rounded-xl border border-border bg-card p-4 space-y-2">
      <div className="flex items-center justify-between gap-4">
        <p className="text-xs uppercase tracking-widest text-muted-foreground font-semibold">Legend</p>
        <span className="text-xs font-semibold text-foreground">
          {classification.scenario.replace(/_/g, " ")}
        </span>
      </div>

      <div className="flex items-center gap-2 text-sm text-foreground">
        <span
          className="inline-block h-2.5 w-2.5 rounded-full"
          style={{ backgroundColor: mapped.legendColor }}
          aria-hidden
        />
        <span>{mapped.legendLabel}</span>
      </div>
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <span className="inline-block h-2.5 w-2.5 rounded-full bg-blue-500" aria-hidden />
        <span>Anatomy reference label</span>
      </div>

      <p className="text-xs text-muted-foreground">
        Focus region: <strong className="text-foreground font-semibold">{classification.focusRegion}</strong>
      </p>
      <p className="text-sm text-muted-foreground leading-relaxed">{classification.summary}</p>
    </div>
  );
}
