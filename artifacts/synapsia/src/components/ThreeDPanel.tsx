import { useEffect, useMemo, useState, type ChangeEventHandler } from "react";
import { Upload, WandSparkles, AlertCircle, ImageIcon, Activity } from "lucide-react";
import {
  checkLmStudioHealth,
  classifyMedicalUseCase,
  lmStudioConfig,
} from "@/lib/lmstudio";
import { PATHOLOGY_MODEL_MAP, SUPPORTED_SCENARIOS } from "@/lib/pathologyMap";
import { MedicalViewer } from "@/components/MedicalViewer";
import { PathologyLegend } from "@/components/PathologyLegend";
import type { VisualizationClassificationResult } from "@/types/visualization";

const EXAMPLE_PROMPTS = [
  "Patient with chest pain and coronary artery blockage",
  "Explain airway narrowing in an asthma attack",
  "Renal colic from ureter obstruction and kidney stone",
];

const MI_CASE_STUDY = [
  "A 58-year-old man presents with sudden central chest pain radiating to the left arm for 45 minutes.",
  "He is sweaty, nauseated, and reports shortness of breath; ECG shows ST-segment elevation in anterior leads.",
  "Troponin levels are elevated and bedside echo suggests reduced anterior wall motion.",
].join("\n");

export function ThreeDPanel() {
  const [prompt, setPrompt] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [classification, setClassification] = useState<VisualizationClassificationResult | null>(null);
  const [lmStatus, setLmStatus] = useState<"checking" | "online" | "offline">("checking");
  const [lmStatusMessage, setLmStatusMessage] = useState("Checking LM Studio...");

  useEffect(() => {
    return () => {
      if (imagePreviewUrl) {
        URL.revokeObjectURL(imagePreviewUrl);
      }
    };
  }, [imagePreviewUrl]);

  useEffect(() => {
    let mounted = true;
    void checkLmStudioHealth().then((status) => {
      if (!mounted) return;
      setLmStatus(status.ok ? "online" : "offline");
      setLmStatusMessage(status.message);
    });

    return () => {
      mounted = false;
    };
  }, []);

  const imageNotice = useMemo(() => {
    if (!imageFile) return null;
    return "Image received. Current demo uses text classification and stores the image for future analysis hooks.";
  }, [imageFile]);

  const onUploadImage: ChangeEventHandler<HTMLInputElement> = (event) => {
    const file = event.target.files?.[0] || null;
    setImageFile(file);
    setError(null);

    if (imagePreviewUrl) {
      URL.revokeObjectURL(imagePreviewUrl);
    }

    if (file) {
      setImagePreviewUrl(URL.createObjectURL(file));
    } else {
      setImagePreviewUrl(null);
    }
  };


  const onAnalyze = async () => {
    if (!prompt.trim()) {
      setError("Enter a text use case so the model can classify one of the supported scenarios.");
      return;
    }

    setError(null);
    setIsLoading(true);

    try {
      const result = await classifyMedicalUseCase(prompt);
      setClassification(result);
    } catch (e) {
      const message = e instanceof Error ? e.message : "Unknown analysis error";
      setError(`Classification failed: ${message}`);
    } finally {
      setIsLoading(false);
    }
  };


  const activeModelConfig = classification ? PATHOLOGY_MODEL_MAP[classification.scenario] : null;

  return (
    <div className="bg-card border border-border rounded-2xl p-4 md:p-5 space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[11px] uppercase tracking-widest text-primary font-bold">3D Visualization Tool</p>
          <h3 className="text-lg font-semibold text-foreground">Babylon.js Medical Viewer</h3>
          <p className="text-xs text-muted-foreground mt-1">
            Supported scenarios: {SUPPORTED_SCENARIOS.join(", ")}
          </p>
        </div>
        <div className="text-right text-[11px] text-muted-foreground">
          <p className="inline-flex items-center gap-1 justify-end mb-1">
            <Activity className="w-3.5 h-3.5" />
            <span className={lmStatus === "online" ? "text-emerald-600" : lmStatus === "offline" ? "text-red-600" : "text-amber-600"}>
              {lmStatus === "online" ? "LM Studio online" : lmStatus === "offline" ? "LM Studio offline" : "LM Studio checking"}
            </span>
          </p>
          <p>LM Studio endpoint</p>
          <p className="font-medium text-foreground">{lmStudioConfig.baseUrl}</p>
          <p className="font-medium text-foreground">{lmStudioConfig.model}</p>
          <p className="font-medium text-foreground">Proxy: {lmStudioConfig.proxyBaseUrl}</p>
        </div>
      </div>
      <p className="text-xs text-muted-foreground">{lmStatusMessage}</p>

      <div className="grid md:grid-cols-[1fr_240px] gap-3">
        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Describe the pathology or anatomy use case for 3D visualization..."
          rows={4}
          className="w-full resize-none rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground focus:outline-none focus:border-primary"
        />

        <label className="rounded-xl border border-dashed border-border bg-background/50 p-3 flex flex-col items-center justify-center gap-2 text-center cursor-pointer hover:border-primary/40 transition-colors">
          <input type="file" accept="image/*" className="hidden" onChange={onUploadImage} />
          <Upload className="w-4 h-4 text-muted-foreground" />
          <p className="text-xs font-medium text-foreground">Upload image</p>
          <p className="text-[11px] text-muted-foreground">Stored locally for future analysis</p>
        </label>
      </div>

      {imagePreviewUrl && (
        <div className="rounded-xl border border-border p-2 bg-background/50 inline-flex items-center gap-3">
          <img src={imagePreviewUrl} alt="Uploaded preview" className="w-16 h-16 object-cover rounded-md border border-border" />
          <div className="text-xs text-muted-foreground">
            <p className="font-medium text-foreground flex items-center gap-1">
              <ImageIcon className="w-3.5 h-3.5" /> {imageFile?.name}
            </p>
            <p>Image preview ready</p>
          </div>
        </div>
      )}

      {imageNotice && (
        <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">{imageNotice}</p>
      )}

      <div className="flex flex-wrap gap-2">
        {EXAMPLE_PROMPTS.map((example) => (
          <button
            key={example}
            type="button"
            onClick={() => setPrompt(example)}
            className="px-3 py-1.5 text-xs rounded-lg border border-border hover:border-primary/40 hover:bg-primary/5 transition-colors"
          >
            {example}
          </button>
        ))}
        <button
          type="button"
          onClick={() => setPrompt(MI_CASE_STUDY)}
          className="px-3 py-1.5 text-xs rounded-lg border border-red-300 text-red-700 bg-red-50 hover:bg-red-100 transition-colors"
        >
          Load 3-line MI case study
        </button>
      </div>

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onAnalyze}
          disabled={isLoading}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 disabled:opacity-60"
        >
          <WandSparkles className="w-4 h-4" />
          {isLoading ? "Analyzing..." : "Classify and Visualize"}
        </button>

        {classification && (
          <span className="text-xs rounded-lg border border-border px-2 py-1 bg-secondary text-secondary-foreground font-semibold">
            Scenario: {classification.scenario}
          </span>
        )}
      </div>

      {error && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive flex items-start gap-2">
          <AlertCircle className="w-4 h-4 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {classification && (
        <div className="space-y-4">
          {classification.warning && (
            <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
              {classification.warning}
            </p>
          )}

          <div className="grid lg:grid-cols-[minmax(0,1fr)_300px] gap-4 items-start">
            <MedicalViewer scenario={classification.scenario} />
            <div className="space-y-3">
              <PathologyLegend classification={classification} />
              <div className="rounded-xl border border-border bg-card p-4 text-xs text-muted-foreground space-y-1">
                <p>
                  <strong className="text-foreground">Model asset:</strong> {activeModelConfig?.assetPath}
                </p>
                <p>
                  <strong className="text-foreground">Mapped organ:</strong> {classification.model}
                </p>
                <p>
                  <strong className="text-foreground">Source:</strong> {classification.source}
                </p>
                <p>
                  <strong className="text-foreground">Main detected problem:</strong>{" "}
                  {classification.scenario === "myocardial_infarction"
                    ? "Myocardial infarction"
                    : classification.scenario.replace(/_/g, " ")}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
