import { useEffect, useRef, useState } from "react";
import type { MedicalSceneContext } from "@/lib/babylon/createMedicalScene";
import { createMedicalScene } from "@/lib/babylon/createMedicalScene";
import { loadMedicalModel, type LoadedMedicalModel } from "@/lib/babylon/loadMedicalModel";
import { applyHeartAttackEffect, type MedicalEffectController } from "@/lib/babylon/applyHeartAttackEffect";
import { applyAsthmaEffect } from "@/lib/babylon/applyAsthmaEffect";
import { applyKidneyStoneEffect } from "@/lib/babylon/applyKidneyStoneEffect";
import { PATHOLOGY_MODEL_MAP } from "@/lib/pathologyMap";
import type { SupportedScenario } from "@/types/visualization";
import { cn } from "@/lib/utils";

interface MedicalViewerProps {
  scenario: SupportedScenario;
  className?: string;
}

export function MedicalViewer({ scenario, className }: MedicalViewerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sceneRef = useRef<MedicalSceneContext | null>(null);
  const loadedRef = useRef<LoadedMedicalModel | null>(null);
  const effectRef = useRef<MedicalEffectController | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [effectLabel, setEffectLabel] = useState<string>("");

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const context = createMedicalScene(canvas);
    sceneRef.current = context;

    return () => {
      effectRef.current?.cleanup();
      loadedRef.current?.dispose();
      context.dispose();
      sceneRef.current = null;
    };
  }, []);

  useEffect(() => {
    const context = sceneRef.current;
    if (!context) return;

    let cancelled = false;

    const run = async () => {
      setIsLoading(true);
      setError(null);

      effectRef.current?.cleanup();
      effectRef.current = null;

      loadedRef.current?.dispose();
      loadedRef.current = null;

      try {
        const config = PATHOLOGY_MODEL_MAP[scenario];
        if (!config) throw new Error(`Unsupported scenario: ${scenario}`);

        const loaded = await loadMedicalModel(context.scene, config.assetPath);
        if (cancelled) {
          loaded.dispose();
          return;
        }

        loadedRef.current = loaded;

        let effect: MedicalEffectController;
        switch (scenario) {
          case "myocardial_infarction":
            effect = applyHeartAttackEffect(context.scene, loaded.root, loaded.meshes);
            break;
          case "asthma":
            effect = applyAsthmaEffect(context.scene, loaded.root, loaded.meshes);
            break;
          case "kidney_stone":
            effect = applyKidneyStoneEffect(context.scene, loaded.root, loaded.meshes);
            break;
          default:
            throw new Error(`Unsupported scenario: ${scenario}`);
        }

        effectRef.current = effect;
        setEffectLabel(effect.label);
      } catch (e) {
        const message = e instanceof Error ? e.message : "Unknown Babylon viewer error";
        setError(
          `Unable to load 3D model (${message}). Ensure /public/models/${PATHOLOGY_MODEL_MAP[scenario].model}.glb exists.`,
        );
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    void run();

    return () => {
      cancelled = true;
    };
  }, [scenario]);

  return (
    <div className={cn("relative w-full rounded-2xl border border-border bg-background overflow-hidden", className)}>
      <canvas ref={canvasRef} className="w-full h-[420px] block" />

      {effectLabel && !error && (
        <div className="absolute left-3 top-3 px-2.5 py-1 rounded-md bg-card/90 border border-border text-xs font-semibold text-foreground backdrop-blur-sm">
          {effectLabel}
        </div>
      )}

      {isLoading && (
        <div className="absolute inset-0 bg-background/75 backdrop-blur-[1px] flex items-center justify-center text-sm text-muted-foreground">
          Loading medical model...
        </div>
      )}

      {error && (
        <div className="absolute inset-0 bg-background/90 backdrop-blur-sm flex items-center justify-center p-6">
          <p className="text-sm text-destructive text-center leading-relaxed">{error}</p>
        </div>
      )}
    </div>
  );
}
