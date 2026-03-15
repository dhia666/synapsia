import { useState } from "react";
import { useGetPreloadedDemo } from "@/hooks/use-ai";
import { useSaveHistory } from "@/hooks/use-history";
import { useToast } from "@/hooks/use-toast";
import { Spinner } from "@/components/ui/spinner";
import { FileText, User, Save, Sparkles, CheckCircle2 } from "lucide-react";
import { createClinicalCaseFromLmStudio, type ClinicalCaseResponse } from "@/lib/lmstudio";

export default function Cases() {
  const [topic, setTopic] = useState("");
  const [specialty, setSpecialty] = useState("cardiology");
  const [difficulty, setDifficulty] = useState<"beginner" | "intermediate" | "advanced">("intermediate");
  const [yearOfStudy, setYearOfStudy] = useState("3");
  const [caseResult, setCaseResult] = useState<ClinicalCaseResponse | null>(null);
  const [isPending, setIsPending] = useState(false);
  
  const { toast } = useToast();
  const { mutate: saveHistory, isPending: isSaving } = useSaveHistory();
  const { refetch: fetchDemo, isFetching: isDemoLoading } = useGetPreloadedDemo({ query: { enabled: false } });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim()) return;

    setIsPending(true);
    try {
      const data = await createClinicalCaseFromLmStudio({
        topic,
        specialty,
        difficulty,
        yearOfStudy: parseInt(yearOfStudy, 10),
      });
      setCaseResult(data);
    } catch (err) {
      toast({ title: "Generation Failed", description: "Error connecting to LM Studio.", variant: "destructive" });
    } finally {
      setIsPending(false);
    }
  };

  const handleLoadDemo = async () => {
    setTopic("Myocardial Infarction");
    const { data } = await fetchDemo();
    if (data?.clinicalCase) setCaseResult(data.clinicalCase);
  };

  const handleSave = () => {
    if (!caseResult) return;
    saveHistory({
      data: {
        type: "case",
        topic: caseResult.topic,
        title: `Case: ${caseResult.topic}`,
        content: caseResult as any
      }
    }, {
      onSuccess: () => toast({ title: "Case saved!" })
    });
  };

  return (
    <div className="h-full overflow-y-auto max-w-5xl mx-auto space-y-8 pb-20 pr-1">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-display font-bold text-foreground">Clinical Cases</h1>
          <p className="text-muted-foreground text-lg mt-2">Generate realistic patient scenarios for active practice.</p>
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

      <form onSubmit={handleSubmit} className="bg-card rounded-3xl p-8 border border-border shadow-sm">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <label className="text-sm font-semibold text-foreground">Topic</label>
            <input
              type="text"
              required
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g. Asthma exacerbation"
              className="w-full bg-background border-2 border-border rounded-xl px-4 py-3 focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all"
            />
          </div>
          
          <div className="space-y-2">
            <label className="text-sm font-semibold text-foreground">Specialty</label>
            <select
              value={specialty}
              onChange={(e) => setSpecialty(e.target.value)}
              className="w-full bg-background border-2 border-border rounded-xl px-4 py-3 focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all"
            >
              <option value="cardiology">Cardiology</option>
              <option value="pulmonology">Pulmonology</option>
              <option value="nephrology">Nephrology</option>
              <option value="neurology">Neurology</option>
              <option value="gastroenterology">Gastroenterology</option>
            </select>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-semibold text-foreground">Difficulty</label>
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as any)}
              className="w-full bg-background border-2 border-border rounded-xl px-4 py-3 focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all"
            >
              <option value="beginner">Beginner (Pre-clinical)</option>
              <option value="intermediate">Intermediate (Clinical)</option>
              <option value="advanced">Advanced (Resident)</option>
            </select>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-semibold text-foreground">Year of Study</label>
            <input
              type="number"
              min="1" max="6"
              value={yearOfStudy}
              onChange={(e) => setYearOfStudy(e.target.value)}
              className="w-full bg-background border-2 border-border rounded-xl px-4 py-3 focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all"
            />
          </div>
        </div>

        <div className="mt-8 flex justify-end">
          <button 
            type="submit"
            disabled={isPending}
            className="flex items-center gap-2 px-8 py-3 bg-gradient-to-r from-primary to-accent text-white font-bold rounded-xl shadow-lg shadow-primary/25 hover:shadow-xl hover:-translate-y-0.5 transition-all disabled:opacity-50 disabled:transform-none"
          >
            {isPending ? <Spinner className="w-5 h-5 text-white" /> : <FileText className="w-5 h-5" />}
            {isPending ? "Generating Case..." : "Generate Case"}
          </button>
        </div>
      </form>

      {caseResult && (
        <div className="bg-card rounded-3xl shadow-lg border border-border overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="p-8 bg-gradient-to-r from-primary/10 to-accent/10 border-b border-border flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex items-center gap-5">
              <div className="w-16 h-16 rounded-2xl bg-white flex items-center justify-center shadow-sm">
                <User className="text-primary w-8 h-8" />
              </div>
              <div>
                <h2 className="text-2xl font-display font-bold text-foreground">
                  {caseResult.case.patientAge}yo {caseResult.case.patientGender}
                </h2>
                <div className="flex gap-2 mt-1">
                  <span className="px-3 py-1 bg-primary text-white text-xs font-bold uppercase tracking-wider rounded-md">{caseResult.specialty}</span>
                  <span className="px-3 py-1 bg-white text-primary text-xs font-bold uppercase tracking-wider rounded-md border border-primary/20">{caseResult.difficulty}</span>
                </div>
              </div>
            </div>
            
            <button 
              onClick={handleSave}
              disabled={isSaving}
              className="flex items-center gap-2 px-6 py-2.5 bg-white border border-border hover:border-primary text-foreground font-semibold rounded-xl shadow-sm transition-all"
            >
              {isSaving ? <Spinner className="w-4 h-4" /> : <Save className="w-4 h-4 text-primary" />}
              Save Case
            </button>
          </div>
          
          <div className="p-8 space-y-8">
            <div className="grid md:grid-cols-2 gap-8">
              <div className="space-y-6">
                <div>
                  <h3 className="text-lg font-bold text-primary mb-2 flex items-center gap-2">
                    <div className="w-1.5 h-5 bg-primary rounded-full" />
                    Chief Complaint
                  </h3>
                  <p className="text-foreground font-medium pl-3">{caseResult.case.chiefComplaint}</p>
                </div>
                <div>
                  <h3 className="text-lg font-bold text-primary mb-2 flex items-center gap-2">
                    <div className="w-1.5 h-5 bg-primary rounded-full" />
                    History of Present Illness
                  </h3>
                  <p className="text-muted-foreground leading-relaxed pl-3">{caseResult.case.historyOfPresentIllness}</p>
                </div>
                <div>
                  <h3 className="text-lg font-bold text-primary mb-2 flex items-center gap-2">
                    <div className="w-1.5 h-5 bg-primary rounded-full" />
                    Past Medical History
                  </h3>
                  <p className="text-muted-foreground leading-relaxed pl-3">{caseResult.case.pastMedicalHistory}</p>
                </div>
              </div>
              
              <div className="space-y-6">
                <div className="bg-secondary/50 rounded-2xl p-6 border border-border">
                  <h3 className="text-lg font-bold text-foreground mb-3">Examination Findings</h3>
                  <p className="text-muted-foreground leading-relaxed">{caseResult.case.examinationFindings}</p>
                </div>
                
                <div className="bg-primary/5 rounded-2xl p-6 border border-primary/20">
                  <h3 className="text-lg font-bold text-primary mb-2">Likely Diagnosis</h3>
                  <p className="text-foreground font-bold text-xl">{caseResult.case.likelyDiagnosis}</p>
                </div>
              </div>
            </div>

            <div className="pt-8 border-t border-border">
              <h3 className="text-xl font-display font-bold text-foreground mb-4">Reflection Questions</h3>
              <div className="grid gap-3">
                {caseResult.case.reflectionQuestions.map((q, i) => (
                  <div key={i} className="flex items-start gap-3 p-4 rounded-xl bg-background border border-border hover:border-primary/30 transition-colors">
                    <CheckCircle2 className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                    <p className="font-medium text-foreground">{q}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
