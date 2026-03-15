import { useState } from "react";
import { useAskMedicalQuestion, useGetPreloadedDemo } from "@/hooks/use-ai";
import { useSaveHistory } from "@/hooks/use-history";
import { useToast } from "@/hooks/use-toast";
import { Spinner } from "@/components/ui/spinner";
import { Send, Book, Activity, Thermometer, Search, Pill, Star, Save, Sparkles } from "lucide-react";
import type { AskResponse } from "@workspace/api-client-react";

export default function Tutor() {
  const [topic, setTopic] = useState("");
  const [response, setResponse] = useState<AskResponse | null>(null);
  const { toast } = useToast();

  const { mutate: askAI, isPending } = useAskMedicalQuestion();
  const { mutate: saveHistory, isPending: isSaving } = useSaveHistory();
  const { refetch: fetchDemo, isFetching: isDemoLoading } = useGetPreloadedDemo({ query: { enabled: false } });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim()) return;
    
    askAI({ data: { topic } }, {
      onSuccess: (data) => setResponse(data),
      onError: (err) => {
        toast({
          title: "AI Service Error",
          description: err.error?.error || "Failed to connect to LM Studio.",
          variant: "destructive"
        });
      }
    });
  };

  const handleLoadDemo = async () => {
    setTopic("Myocardial Infarction");
    const { data } = await fetchDemo();
    if (data?.explanation) {
      setResponse(data.explanation);
    }
  };

  const handleSave = () => {
    if (!response) return;
    saveHistory({
      data: {
        type: "explanation",
        topic: response.topic,
        title: `Tutor: ${response.topic}`,
        content: response as any
      }
    }, {
      onSuccess: () => toast({ title: "Saved to history!" })
    });
  };

  const Section = ({ title, icon: Icon, content }: { title: string, icon: any, content: string }) => (
    <div className="bg-card rounded-2xl p-6 shadow-sm border border-border">
      <div className="flex items-center gap-3 mb-4">
        <div className="p-2.5 rounded-xl bg-primary/10 text-primary">
          <Icon className="w-5 h-5" />
        </div>
        <h3 className="text-xl font-display font-bold text-foreground">{title}</h3>
      </div>
      <p className="text-muted-foreground leading-relaxed whitespace-pre-wrap">{content}</p>
    </div>
  );

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-20">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-display font-bold text-foreground">AI Tutor</h1>
          <p className="text-muted-foreground text-lg mt-2">Ask any medical question for a structured breakdown.</p>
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

      <form onSubmit={handleSubmit} className="relative">
        <input
          type="text"
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          placeholder="e.g., Explain the pathophysiology of heart failure..."
          className="w-full bg-card border-2 border-border rounded-2xl py-5 pl-6 pr-16 text-lg shadow-sm focus:outline-none focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all placeholder:text-muted-foreground"
        />
        <button 
          type="submit"
          disabled={isPending || !topic.trim()}
          className="absolute right-3 top-1/2 -translate-y-1/2 w-12 h-12 bg-primary text-primary-foreground rounded-xl flex items-center justify-center hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-md"
        >
          {isPending ? <Spinner className="w-5 h-5 text-white" /> : <Send className="w-5 h-5" />}
        </button>
      </form>

      {response && (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="flex items-center justify-between bg-gradient-to-r from-primary/10 to-accent/10 border border-primary/20 rounded-2xl p-6">
            <h2 className="text-2xl font-display font-bold text-primary capitalize">{response.topic}</h2>
            <button 
              onClick={handleSave}
              disabled={isSaving}
              className="flex items-center gap-2 px-4 py-2 bg-card border border-border hover:border-primary/50 text-foreground font-medium rounded-xl shadow-sm transition-all"
            >
              {isSaving ? <Spinner className="w-4 h-4" /> : <Save className="w-4 h-4 text-primary" />}
              Save
            </button>
          </div>

          <div className="grid gap-6">
            <Section icon={Book} title="Definition" content={response.explanation.definition} />
            <Section icon={Activity} title="Mechanism / Pathophysiology" content={response.explanation.mechanism} />
            <Section icon={Thermometer} title="Signs & Symptoms" content={response.explanation.symptoms} />
            <div className="grid md:grid-cols-2 gap-6">
              <Section icon={Search} title="Diagnosis" content={response.explanation.diagnosis} />
              <Section icon={Pill} title="Treatment" content={response.explanation.treatment} />
            </div>
            <div className="bg-gradient-to-br from-primary to-accent rounded-2xl p-6 shadow-lg text-white">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2.5 rounded-xl bg-white/20">
                  <Star className="w-5 h-5" />
                </div>
                <h3 className="text-xl font-display font-bold">Key Takeaway</h3>
              </div>
              <p className="leading-relaxed font-medium text-lg opacity-90">{response.explanation.takeaway}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
