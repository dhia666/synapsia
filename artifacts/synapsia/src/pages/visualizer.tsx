import { useState } from "react";
import { usePlanAnimation, useGetPreloadedDemo } from "@/hooks/use-ai";
import { useSaveHistory } from "@/hooks/use-history";
import { useToast } from "@/hooks/use-toast";
import { Spinner } from "@/components/ui/spinner";
import { Box, Save, Sparkles, Wand2, ActivitySquare, PlayCircle } from "lucide-react";
import { motion } from "framer-motion";
import type { AnimationPlanResponse } from "@workspace/api-client-react";

export default function Visualizer() {
  const [prompt, setPrompt] = useState("");
  const [plan, setPlan] = useState<AnimationPlanResponse | null>(null);

  const { toast } = useToast();
  const { mutate: planAnim, isPending } = usePlanAnimation();
  const { mutate: saveHistory, isPending: isSaving } = useSaveHistory();
  const { refetch: fetchDemo, isFetching: isDemoLoading } = useGetPreloadedDemo({ query: { enabled: false } });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim()) return;
    
    planAnim({ data: { prompt } }, {
      onSuccess: (data) => setPlan(data),
      onError: (err) => {
        toast({ title: "Failed", description: err.error?.error || "Error", variant: "destructive" });
      }
    });
  };

  const handleLoadDemo = async () => {
    setPrompt("Show how a heart attack happens");
    const { data } = await fetchDemo();
    if (data?.animationPlan) setPlan(data.animationPlan);
  };

  const handleSave = () => {
    if (!plan) return;
    saveHistory({
      data: {
        type: "animation",
        topic: plan.plan.scenario,
        title: `Visualizer: ${plan.plan.scenario}`,
        content: plan as any
      }
    }, {
      onSuccess: () => toast({ title: "Animation Plan saved!" })
    });
  };

  const getImageUrl = (scenario: string) => {
    const s = scenario.toLowerCase();
    if (s.includes("asthma") || s.includes("lung")) return "lungs-3d.png";
    if (s.includes("kidney") || s.includes("renal") || s.includes("stone")) return "kidney-3d.png";
    return "heart-3d.png";
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8 pb-20">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-display font-bold text-foreground">3D Visualizer</h1>
          <p className="text-muted-foreground text-lg mt-2">Generate dynamic anatomical scene plans from natural language.</p>
        </div>
        <button 
          onClick={handleLoadDemo}
          disabled={isDemoLoading}
          className="flex items-center gap-2 px-4 py-2 bg-secondary text-secondary-foreground font-medium rounded-xl hover:bg-secondary/80 transition-colors"
        >
          {isDemoLoading ? <Spinner className="w-4 h-4" /> : <Sparkles className="w-4 h-4" />}
          Load MI Demo
        </button>
      </div>

      <div className="bg-card rounded-3xl p-6 md:p-8 border border-border shadow-sm">
        <div className="flex flex-wrap gap-2 mb-6">
          <span className="text-sm font-semibold text-muted-foreground mr-2 py-1">Supported Models:</span>
          {['myocardial_infarction', 'asthma', 'kidney_stone'].map(tag => (
            <span key={tag} className="px-3 py-1 bg-secondary text-secondary-foreground text-xs font-bold rounded-lg border border-border">
              {tag}
            </span>
          ))}
        </div>
        <form onSubmit={handleSubmit} className="flex gap-4">
          <input
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="e.g. Show how an asthma attack restricts airways..."
            className="flex-1 bg-background border-2 border-border rounded-xl px-5 py-4 text-lg focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all"
          />
          <button 
            type="submit"
            disabled={isPending || !prompt.trim()}
            className="px-8 py-4 bg-gradient-to-r from-primary to-accent text-white font-bold rounded-xl shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition-all disabled:opacity-50 disabled:transform-none flex items-center gap-2"
          >
            {isPending ? <Spinner className="w-5 h-5 text-white" /> : <Wand2 className="w-5 h-5" />}
            Render Scene
          </button>
        </form>
      </div>

      {plan && (
        <div className="animate-in fade-in slide-in-from-bottom-8 duration-700">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-display font-bold text-foreground flex items-center gap-3">
              <ActivitySquare className="text-primary" />
              Scene Plan: <span className="capitalize text-primary">{plan.plan.scenario.replace('_', ' ')}</span>
            </h2>
            <button 
              onClick={handleSave}
              disabled={isSaving}
              className="flex items-center gap-2 px-4 py-2 bg-card border border-border hover:border-primary text-foreground font-medium rounded-xl shadow-sm transition-all"
            >
              {isSaving ? <Spinner className="w-4 h-4" /> : <Save className="w-4 h-4 text-primary" />}
              Save Plan
            </button>
          </div>

          <div className="grid lg:grid-cols-12 gap-8">
            <div className="lg:col-span-5 space-y-6">
              <div className="bg-card rounded-3xl border border-border shadow-sm overflow-hidden flex flex-col items-center justify-center p-12 aspect-square relative">
                <div className="absolute inset-0 bg-gradient-to-br from-background to-secondary/50 z-0" />
                <motion.img 
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ duration: 0.8, ease: "easeOut" }}
                  src={`${import.meta.env.BASE_URL}images/${getImageUrl(plan.plan.scenario)}`}
                  alt="3D Visualization"
                  className="w-full h-full object-contain relative z-10 drop-shadow-2xl"
                />
                <div className="absolute bottom-6 flex gap-3 z-20">
                  <div className="px-4 py-2 bg-background/80 backdrop-blur-md rounded-full border border-border/50 text-sm font-semibold flex items-center gap-2 shadow-lg">
                    <PlayCircle className="w-4 h-4 text-primary" />
                    Preview Ready
                  </div>
                </div>
              </div>
              
              <div className="bg-primary/5 rounded-2xl p-6 border border-primary/20">
                <h3 className="font-bold text-primary mb-3">Structures to Highlight</h3>
                <div className="flex flex-wrap gap-2">
                  {plan.plan.structures.map((s, i) => (
                    <span key={i} className="px-3 py-1 bg-white text-foreground text-sm font-medium rounded-md shadow-sm border border-border">
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 space-y-6">
              <div className="bg-card rounded-3xl p-8 border border-border shadow-sm h-full">
                <h3 className="text-xl font-display font-bold mb-6">Animation Timeline</h3>
                
                <div className="space-y-6 relative before:absolute before:inset-0 before:ml-5 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-primary/50 before:to-border">
                  {plan.plan.animationSteps.map((step, i) => (
                    <motion.div 
                      key={step.step}
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.2 }}
                      className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active"
                    >
                      <div className="flex items-center justify-center w-10 h-10 rounded-full border-4 border-card bg-primary text-white font-bold shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 shadow-md z-10">
                        {step.step}
                      </div>
                      <div className="w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] bg-background p-5 rounded-2xl border border-border shadow-sm hover:border-primary/40 transition-colors">
                        <div className="flex justify-between items-center mb-1">
                          <span className="font-bold text-foreground">Step {step.step}</span>
                          <span className="text-xs font-bold text-primary bg-primary/10 px-2 py-1 rounded">{step.duration}</span>
                        </div>
                        <p className="text-sm text-muted-foreground leading-relaxed">{step.description}</p>
                      </div>
                    </motion.div>
                  ))}
                </div>

                <div className="mt-12 p-6 bg-secondary/50 rounded-2xl border border-border">
                  <h4 className="font-bold text-foreground mb-2">Educational Summary</h4>
                  <p className="text-muted-foreground text-sm leading-relaxed">{plan.plan.educationalSummary}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
