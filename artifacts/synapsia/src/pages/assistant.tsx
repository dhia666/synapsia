import { useState, useRef, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import * as pdfjsLib from "pdfjs-dist/legacy/build/pdf.mjs";
import pdfWorkerSrc from "pdfjs-dist/legacy/build/pdf.worker.min.mjs?url";
import {
  Send, Paperclip, Plus, X, MessageSquare, Library, HelpCircle,
  Box, ChevronRight, Save, Sparkles, ArrowLeft, ArrowRight,
  RotateCcw, BookOpen, Activity, Thermometer, Search, Pill,
  Star, FileText, User, CheckCircle2, PlayCircle, ActivitySquare,
  Wand2, BrainCircuit, Loader2, AlertCircle, Link2
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Spinner } from "@/components/ui/spinner";
import { ThreeDPanel } from "@/components/ThreeDPanel";
import { useToast } from "@/hooks/use-toast";
import { useSaveHistory } from "@/hooks/use-history";
import {
  useGetPreloadedDemo,
} from "@/hooks/use-ai";
import {
  type AttachmentInput,
  askMedicalTutor,
  createClinicalCaseFromLmStudio,
  createFlashcards,
  createQuiz,
  type ClinicalCaseResponse,
  type FlashcardsResponse,
  type QuizResponse,
  type TutorResponse,
} from "@/lib/lmstudio";
import { format } from "date-fns";
import type { AnimationPlanResponse } from "@workspace/api-client-react";

// ─── Types ───────────────────────────────────────────────────────────────────

type ToolId = "tutor" | "flashcards" | "quiz" | "visualizer" | "case";

interface Attachment {
  id: string;
  name: string;
  content: string;
  type: "text" | "image" | "url";
}

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerSrc;

type MessageRole = "user" | "assistant" | "tool-result";

interface Message {
  id: string;
  role: MessageRole;
  content: string;
  tool?: ToolId;
  result?: any;
  resultType?: string;
  attachments?: Attachment[];
  isGrounded?: boolean;
  timestamp: Date;
  isLoading?: boolean;
}

// ─── Tool Config ──────────────────────────────────────────────────────────────

const TOOLS: { id: ToolId; label: string; icon: any; desc: string; color: string }[] = [
  { id: "tutor",      label: "AI Tutor",          icon: BrainCircuit,    desc: "Structured medical explanations", color: "text-blue-500" },
  { id: "flashcards", label: "Generate Flashcards", icon: Library,        desc: "Build a study deck instantly",    color: "text-teal-500" },
  { id: "quiz",       label: "Generate Quiz",      icon: HelpCircle,      desc: "MCQ questions with explanations", color: "text-indigo-500" },
  { id: "visualizer", label: "Visualize in 3D",    icon: Box,             desc: "Anatomical animation planning",   color: "text-sky-500" },
  { id: "case",       label: "Clinical Case",      icon: FileText,        desc: "Realistic patient scenario",      color: "text-emerald-500" },
];

const getToolById = (id: ToolId) => TOOLS.find(t => t.id === id)!;

// ─── Helpers ──────────────────────────────────────────────────────────────────

function uid() { return Math.random().toString(36).slice(2); }

function getAttachmentContext(attachments: Attachment[]) {
  return attachments.filter(a => a.type !== "image").map(a => `[${a.name}]:\n${a.content}`).join("\n\n");
}

async function extractPdfText(file: File) {
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  let text = "";

  for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
    const page = await pdf.getPage(pageNumber);
    const content = await page.getTextContent();
    const pageText = content.items
      .map((item) => ("str" in item ? item.str : ""))
      .join(" ");
    text += `\n[Page ${pageNumber}] ${pageText}`;
  }

  return text.trim();
}

function readFileAsText(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (event) => resolve(String(event.target?.result || ""));
    reader.onerror = () => reject(new Error(`Failed to read ${file.name}`));
    reader.readAsText(file);
  });
}

function readFileAsDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (event) => resolve(String(event.target?.result || ""));
    reader.onerror = () => reject(new Error(`Failed to read ${file.name}`));
    reader.readAsDataURL(file);
  });
}

// ─── Sub-renderers ───────────────────────────────────────────────────────────

function TutorResult({ data }: { data: TutorResponse }) {
  if (data.format === "freeform" && data.answer) {
    return (
      <div className="space-y-3 w-full">
        <div className="text-xs font-bold text-primary uppercase tracking-widest mb-1 flex items-center gap-2">
          <BrainCircuit className="w-3.5 h-3.5" /> Medical Explanation · {data.topic}
        </div>
        <div className="bg-background rounded-xl p-4 border border-border">
          <p className="text-sm text-muted-foreground whitespace-pre-wrap leading-relaxed">{data.answer}</p>
        </div>
        {data.references && data.references.length > 0 && (
          <div className="bg-secondary/50 rounded-xl p-3 border border-border">
            <p className="text-[11px] font-bold text-foreground uppercase tracking-wide mb-1">Document References</p>
            <p className="text-xs text-muted-foreground">{data.references.join(", ")}</p>
          </div>
        )}
      </div>
    );
  }

  const sections = [
    { icon: BookOpen, title: "Definition", text: data.explanation.definition },
    { icon: Activity, title: "Mechanism / Pathophysiology", text: data.explanation.mechanism },
    { icon: Thermometer, title: "Signs & Symptoms", text: data.explanation.symptoms },
    { icon: Search, title: "Diagnosis", text: data.explanation.diagnosis },
    { icon: Pill, title: "Treatment", text: data.explanation.treatment },
  ];
  return (
    <div className="space-y-3 w-full">
      <div className="text-xs font-bold text-primary uppercase tracking-widest mb-3 flex items-center gap-2">
        <BrainCircuit className="w-3.5 h-3.5" /> Medical Explanation · {data.topic}
      </div>
      {sections.map(({ icon: Icon, title, text }) => (
        <div key={title} className="bg-background rounded-xl p-4 border border-border">
          <div className="flex items-center gap-2 mb-2">
            <Icon className="w-4 h-4 text-primary" />
            <span className="font-semibold text-sm text-foreground">{title}</span>
          </div>
          <p className="text-sm text-muted-foreground leading-relaxed">{text}</p>
        </div>
      ))}
      <div className="bg-gradient-to-br from-primary to-accent rounded-xl p-4 text-white">
        <div className="flex items-center gap-2 mb-2">
          <Star className="w-4 h-4" />
          <span className="font-bold text-sm">Key Takeaway</span>
        </div>
        <p className="text-sm leading-relaxed opacity-90">{data.explanation.takeaway}</p>
      </div>
      {data.references && data.references.length > 0 && (
        <div className="bg-secondary/50 rounded-xl p-3 border border-border">
          <p className="text-[11px] font-bold text-foreground uppercase tracking-wide mb-1">Document References</p>
          <p className="text-xs text-muted-foreground">{data.references.join(", ")}</p>
        </div>
      )}
    </div>
  );
}

function FlashcardsResult({ data }: { data: FlashcardsResponse }) {
  const [idx, setIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const card = data.flashcards[idx];
  return (
    <div className="w-full space-y-4">
      <div className="text-xs font-bold text-teal-600 uppercase tracking-widest flex items-center gap-2">
        <Library className="w-3.5 h-3.5" /> Flashcards · {data.topic} · {data.flashcards.length} cards
      </div>
      <div
        className="relative w-full cursor-pointer select-none"
        style={{ perspective: "1000px" }}
        onClick={() => setFlipped(f => !f)}
      >
        <motion.div
          className="relative w-full preserve-3d"
          animate={{ rotateX: flipped ? 180 : 0 }}
          transition={{ duration: 0.55, type: "spring", stiffness: 260, damping: 22 }}
          style={{ transformStyle: "preserve-3d" }}
        >
          <div className="backface-hidden bg-card rounded-2xl border-2 border-border p-8 text-center min-h-[140px] flex flex-col items-center justify-center shadow-sm">
            <div className="text-xs font-bold text-muted-foreground uppercase tracking-widest mb-3">Front</div>
            <p className="font-semibold text-foreground text-base leading-snug">{card.front}</p>
            <div className="mt-4 text-xs text-primary flex items-center gap-1 opacity-60">
              <RotateCcw className="w-3 h-3" /> Click to flip
            </div>
          </div>
          <div
            className="absolute inset-0 backface-hidden bg-gradient-to-br from-primary to-accent rounded-2xl p-8 text-center flex flex-col items-center justify-center text-white shadow-md"
            style={{ transform: "rotateX(180deg)" }}
          >
            <div className="text-xs font-bold text-white/60 uppercase tracking-widest mb-3">Back</div>
            <p className="font-medium text-sm leading-relaxed">{card.back}</p>
          </div>
        </motion.div>
      </div>
      <div className="flex items-center justify-between">
        <button onClick={() => { setFlipped(false); setTimeout(() => setIdx(i => Math.max(0, i - 1)), 120); }}
          disabled={idx === 0} className="p-2 rounded-lg border border-border hover:border-primary/50 disabled:opacity-30 transition-colors">
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div className="flex gap-1.5">
          {data.flashcards.map((_, i) => (
            <div key={i} onClick={() => { setFlipped(false); setTimeout(() => setIdx(i), 120); }}
              className={cn("h-1.5 rounded-full cursor-pointer transition-all", i === idx ? "w-5 bg-primary" : "w-1.5 bg-border hover:bg-primary/40")} />
          ))}
        </div>
        <button onClick={() => { setFlipped(false); setTimeout(() => setIdx(i => Math.min(data.flashcards.length - 1, i + 1)), 120); }}
          disabled={idx === data.flashcards.length - 1} className="p-2 rounded-lg bg-primary text-white hover:bg-primary/90 disabled:opacity-30 transition-all">
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

function QuizResult({ data }: { data: QuizResponse }) {
  const [selected, setSelected] = useState<Record<string, string>>({});
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  return (
    <div className="w-full space-y-4">
      <div className="text-xs font-bold text-indigo-600 uppercase tracking-widest flex items-center gap-2">
        <HelpCircle className="w-3.5 h-3.5" /> Quiz · {data.topic} · {data.questions.length} questions
      </div>
      {data.warning && (
        <div className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
          {data.warning}
        </div>
      )}
      <div className="text-[10px] text-muted-foreground">
        Source: {data.source || "lmstudio"}
      </div>
      {data.questions.map((q, qi) => (
        <div key={q.id} className="bg-background rounded-xl border border-border p-5 space-y-3">
          <p className="font-semibold text-sm text-foreground">{qi + 1}. {q.question}</p>
          <div className="grid grid-cols-1 gap-2">
            {q.options.map(opt => {
              const sel = selected[q.id];
              const rev = revealed[q.id];
              const isCorrect = opt.id === q.correctAnswer;
              const isSelected = sel === opt.id;
              return (
                <button key={opt.id} disabled={!!sel}
                  onClick={() => { setSelected(s => ({ ...s, [q.id]: opt.id })); }}
                  className={cn(
                    "text-left px-4 py-2.5 rounded-lg border text-sm font-medium transition-all",
                    !sel ? "border-border hover:border-primary/50 hover:bg-primary/5" :
                    isSelected && isCorrect ? "border-emerald-500 bg-emerald-50 text-emerald-700" :
                    isSelected && !isCorrect ? "border-red-400 bg-red-50 text-red-600" :
                    isCorrect && rev ? "border-emerald-300 bg-emerald-50/50 text-emerald-600" :
                    "border-border text-muted-foreground opacity-60"
                  )}>
                  <span className="font-bold mr-2 text-muted-foreground">{opt.id}.</span>{opt.text}
                </button>
              );
            })}
          </div>
          {selected[q.id] && (
            <div className="pt-1">
              {!revealed[q.id] ? (
                <button onClick={() => setRevealed(r => ({ ...r, [q.id]: true }))}
                  className="text-xs text-primary font-semibold hover:underline">Show explanation</button>
              ) : (
                <div className="text-xs text-muted-foreground bg-secondary/50 rounded-lg p-3 border border-border leading-relaxed">
                  <span className="font-bold text-foreground">Explanation: </span>{q.explanation}
                </div>
              )}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

function VisualizerResult({ data }: { data: AnimationPlanResponse }) {
  const imgMap: Record<string, string> = {
    asthma: "lungs-3d.png", kidney_stone: "kidney-3d.png"
  };
  const img = imgMap[data.plan.scenario] ?? "heart-3d.png";
  return (
    <div className="w-full space-y-4">
      <div className="text-xs font-bold text-sky-600 uppercase tracking-widest flex items-center gap-2">
        <Box className="w-3.5 h-3.5" /> 3D Scene Plan · {data.plan.scenario.replace(/_/g, " ")}
      </div>
      <div className="grid md:grid-cols-2 gap-4">
        <div className="bg-background rounded-xl border border-border overflow-hidden flex items-center justify-center p-6 aspect-square relative">
          <div className="absolute inset-0 bg-gradient-to-br from-background to-secondary/50" />
          <motion.img
            initial={{ scale: 0.85, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.7, ease: "easeOut" }}
            src={`${import.meta.env.BASE_URL}images/${img}`}
            alt="3D Visualization" className="w-full h-full object-contain relative z-10 drop-shadow-xl"
          />
          <div className="absolute bottom-4 z-20 flex gap-2">
            <span className="px-3 py-1 bg-background/80 backdrop-blur text-xs font-semibold rounded-full border border-border/50 flex items-center gap-1.5 shadow-sm">
              <PlayCircle className="w-3.5 h-3.5 text-primary" /> Preview Ready
            </span>
          </div>
        </div>
        <div className="space-y-3">
          <div className="bg-primary/5 rounded-xl p-4 border border-primary/20">
            <h4 className="text-xs font-bold text-primary uppercase tracking-widest mb-2">Structures</h4>
            <div className="flex flex-wrap gap-1.5">
              {data.plan.structures.map((s, i) => (
                <span key={i} className="px-2 py-0.5 bg-white border border-border text-xs font-medium rounded text-foreground shadow-sm">{s}</span>
              ))}
            </div>
          </div>
          <div className="space-y-2">
            {data.plan.animationSteps.slice(0, 4).map((step, i) => (
              <motion.div key={step.step} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.08 }}
                className="flex gap-3 p-2.5 rounded-lg border border-border bg-background">
                <div className="w-6 h-6 rounded-full bg-primary text-white text-xs font-bold flex items-center justify-center shrink-0">{step.step}</div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-foreground leading-snug">{step.description}</p>
                  <span className="text-[10px] font-bold text-primary bg-primary/10 px-1.5 py-0.5 rounded mt-1 inline-block">{step.duration}</span>
                </div>
              </motion.div>
            ))}
            {data.plan.animationSteps.length > 4 && (
              <p className="text-xs text-muted-foreground pl-2">+{data.plan.animationSteps.length - 4} more steps…</p>
            )}
          </div>
        </div>
      </div>
      <div className="bg-secondary/50 rounded-xl p-4 border border-border">
        <h4 className="text-xs font-bold text-foreground mb-2">Educational Summary</h4>
        <p className="text-xs text-muted-foreground leading-relaxed">{data.plan.educationalSummary}</p>
      </div>
    </div>
  );
}

function CaseResult({ data }: { data: ClinicalCaseResponse }) {
  return (
    <div className="w-full space-y-4">
      <div className="text-xs font-bold text-emerald-600 uppercase tracking-widest flex items-center gap-2">
        <FileText className="w-3.5 h-3.5" /> Clinical Case · {data.topic}
      </div>
      <div className="bg-background rounded-xl border border-border overflow-hidden">
        <div className="p-4 bg-gradient-to-r from-primary/10 to-accent/10 border-b border-border flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-white flex items-center justify-center shadow-sm">
            <User className="text-primary w-6 h-6" />
          </div>
          <div>
            <p className="font-bold text-foreground">{data.case.patientAge}yo {data.case.patientGender}</p>
            <div className="flex gap-2 mt-1">
              {data.specialty && <span className="px-2 py-0.5 bg-primary text-white text-[10px] font-bold uppercase rounded">{data.specialty}</span>}
              {data.difficulty && <span className="px-2 py-0.5 bg-white text-primary text-[10px] font-bold uppercase rounded border border-primary/20">{data.difficulty}</span>}
            </div>
          </div>
        </div>
        <div className="p-4 space-y-3">
          {[
            ["Chief Complaint", data.case.chiefComplaint],
            ["History of Present Illness", data.case.historyOfPresentIllness],
            ["Past Medical History", data.case.pastMedicalHistory],
            ["Examination Findings", data.case.examinationFindings],
          ].map(([title, text]) => (
            <div key={title}>
              <h4 className="text-xs font-bold text-primary uppercase tracking-wide mb-1">{title}</h4>
              <p className="text-sm text-muted-foreground leading-relaxed">{text}</p>
            </div>
          ))}
          <div className="bg-primary/5 rounded-lg p-3 border border-primary/20">
            <h4 className="text-xs font-bold text-primary uppercase tracking-wide mb-1">Likely Diagnosis</h4>
            <p className="font-bold text-foreground text-sm">{data.case.likelyDiagnosis}</p>
          </div>
          {data.case.reflectionQuestions?.length > 0 && (
            <div>
              <h4 className="text-xs font-bold text-foreground uppercase tracking-wide mb-2">Reflection Questions</h4>
              <div className="space-y-1.5">
                {data.case.reflectionQuestions.map((q, i) => (
                  <div key={i} className="flex gap-2 p-2.5 rounded-lg bg-secondary/50 border border-border">
                    <CheckCircle2 className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                    <p className="text-xs text-foreground">{q}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function Assistant() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [activeTool, setActiveTool] = useState<ToolId>("tutor");
  const [showToolsMenu, setShowToolsMenu] = useState(false);
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [urlInput, setUrlInput] = useState("");
  const [showUrlInput, setShowUrlInput] = useState(false);

  const endRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const { toast } = useToast();

  const { refetch: fetchDemo } = useGetPreloadedDemo({ query: { enabled: false } });
  const { mutate: saveHistory } = useSaveHistory();

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Auto-resize textarea
  useEffect(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.style.height = "auto";
    ta.style.height = `${Math.min(ta.scrollHeight, 200)}px`;
  }, [input]);

  const addMessage = useCallback((msg: Omit<Message, "id" | "timestamp">) => {
    const full: Message = { ...msg, id: uid(), timestamp: new Date() };
    setMessages(prev => [...prev, full]);
    return full.id;
  }, []);

  const updateMessage = useCallback((id: string, updates: Partial<Message>) => {
    setMessages(prev => prev.map(m => m.id === id ? { ...m, ...updates } : m));
  }, []);

  const addAttachment = (name: string, content: string, type: Attachment["type"] = "text") => {
    setAttachments(prev => [...prev, { id: uid(), name, content, type }]);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    for (const file of Array.from(files)) {
      try {
        if (file.type.startsWith("image/")) {
          const dataUrl = await readFileAsDataUrl(file);
          addAttachment(file.name, dataUrl, "image");
        } else if (file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf")) {
          const extracted = await extractPdfText(file);
          addAttachment(file.name, extracted.slice(0, 20000), "text");
        } else {
          const text = await readFileAsText(file);
          addAttachment(file.name, text.slice(0, 20000), "text");
        }
      } catch {
        toast({
          title: "Attachment parsing issue",
          description: `Could not fully parse ${file.name}.`,
          variant: "destructive",
        });
      }
    }
    e.target.value = "";
  };

  const handleAddUrl = () => {
    if (!urlInput.trim()) return;
    addAttachment(urlInput, `[Content from URL: ${urlInput}]\nNote: URL content extraction requires the browser extension. The URL has been noted as context.`, "url");
    setUrlInput("");
    setShowUrlInput(false);
  };

  const handleLoadDemo = async () => {
    if (activeTool === "visualizer") {
      toast({
        title: "3D Demo Ready",
        description: "Use the inline Babylon panel below with one of the suggested prompts.",
      });
      return;
    }

    const { data } = await fetchDemo();
    if (!data) return;
    const demoTool = activeTool === "flashcards" ? "flashcards" : "tutor";
    addMessage({ role: "user", content: "Load MI Demo", attachments: [] });
    const loadingId = addMessage({ role: "assistant", content: "", tool: demoTool as ToolId, isLoading: true });

    setTimeout(() => {
      if (demoTool === "flashcards" && data.flashcards) {
        updateMessage(loadingId, { isLoading: false, result: data.flashcards, resultType: "flashcards", content: "" });
      } else if (data.explanation) {
        updateMessage(loadingId, { isLoading: false, result: data.explanation, resultType: "tutor", content: "" });
      }
    }, 600);
  };

  const handleSend = () => {
    if (activeTool === "visualizer") {
      toast({
        title: "Visualizer Panel Active",
        description: "Use the 3D panel above to classify and render the Babylon model.",
      });
      return;
    }

    const text = input.trim();
    if (!text && attachments.length === 0) return;

    const context = getAttachmentContext(attachments);
    const isGrounded = attachments.length > 0;
    const userContent = text || (attachments.length > 0 ? `Using ${attachments.length} attached source(s)` : "");

    addMessage({ role: "user", content: userContent, attachments: [...attachments], tool: activeTool });
    setInput("");
    setAttachments([]);

    const loadingId = addMessage({ role: "assistant", content: "", tool: activeTool, isLoading: true });

    const onError = () => {
      updateMessage(loadingId, {
        isLoading: false,
        content: "AI service is currently unavailable. If using LM Studio, please ensure it's running with MedGemma or MediPhi-Instruct loaded. Demo data was returned as a fallback.",
        resultType: "error",
      });
    };

    const lmAttachments: AttachmentInput[] = attachments.map((attachment) => ({
      name: attachment.name,
      type: attachment.type,
      content: attachment.content,
    }));

    switch (activeTool) {
      case "tutor":
        void askMedicalTutor(text, context || undefined, lmAttachments)
          .then((data) =>
            updateMessage(loadingId, { isLoading: false, result: data, resultType: "tutor", isGrounded }),
          )
          .catch(onError);
        break;

      case "flashcards":
        void createFlashcards(text, context || undefined, lmAttachments)
          .then((data) =>
            updateMessage(loadingId, { isLoading: false, result: data, resultType: "flashcards", isGrounded }),
          )
          .catch(onError);
        break;

      case "quiz":
        void createQuiz(text, context || undefined, 5, lmAttachments)
          .then((data) =>
            updateMessage(loadingId, { isLoading: false, result: data, resultType: "quiz", isGrounded }),
          )
          .catch(onError);
        break;

      case "case":
        void createClinicalCaseFromLmStudio({
          topic: text,
          specialty: "cardiology",
          difficulty: "intermediate",
          yearOfStudy: 3,
        })
          .then((data) =>
            updateMessage(loadingId, { isLoading: false, result: data, resultType: "case", isGrounded }),
          )
          .catch(onError);
        break;
    }
  };

  const handleSaveResult = (msg: Message) => {
    if (!msg.result || !msg.resultType) return;
    const typeMap: Record<string, string> = {
      tutor: "explanation", flashcards: "flashcards", quiz: "quiz",
      visualizer: "animation", case: "case"
    };
    const topic = msg.result?.topic || msg.result?.plan?.scenario || "Medical Study";
    saveHistory(
      { data: { type: typeMap[msg.resultType] || msg.resultType, topic, title: `${msg.resultType}: ${topic}`, content: msg.result } },
      { onSuccess: () => toast({ title: "Saved to history!" }) }
    );
  };

  const activeTool_ = getToolById(activeTool);

  return (
    <div className="flex flex-col h-full max-h-[calc(100vh-2rem)] md:max-h-[calc(100vh-0rem)]">
      {/* Header */}
      <div className="flex items-center justify-between pb-4 border-b border-border mb-4 shrink-0">
        <div>
          <h1 className="text-2xl font-display font-bold text-foreground flex items-center gap-2.5">
            <BrainCircuit className="w-6 h-6 text-primary" />
            Medical Assistant
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">Powered by MedGemma · All tools in one place</p>
        </div>
        <button
          onClick={handleLoadDemo}
          className="flex items-center gap-2 px-3 py-1.5 bg-secondary text-secondary-foreground text-sm font-medium rounded-xl hover:bg-secondary/80 transition-colors"
        >
          <Sparkles className="w-4 h-4" />
          Load Demo
        </button>
      </div>

      {/* Conversation */}
      <div className="flex-1 overflow-y-auto space-y-6 pr-1 pb-4">
        {activeTool === "visualizer" && <ThreeDPanel />}

        {messages.length === 0 && activeTool !== "visualizer" && (
          <div className="flex flex-col items-center justify-center h-full text-center py-16 space-y-6">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary to-accent flex items-center justify-center shadow-lg shadow-primary/20">
              <BrainCircuit className="w-8 h-8 text-white" />
            </div>
            <div>
              <h2 className="text-2xl font-display font-bold text-foreground">How can I help you learn today?</h2>
              <p className="text-muted-foreground mt-2 max-w-sm">Ask a medical question, upload study materials, or pick a tool from the <strong className="text-foreground">+</strong> menu below.</p>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3 max-w-lg w-full">
              {[
                "Explain myocardial infarction",
                "Flashcards on hypertension",
                "Quiz on ECG interpretation",
                "Visualize an asthma attack",
                "Clinical case: kidney stone",
                "Explain heart failure pathophysiology",
              ].map(s => (
                <button key={s} onClick={() => { setInput(s); textareaRef.current?.focus(); }}
                  className="text-left px-3 py-2.5 rounded-xl border border-border bg-card text-xs font-medium text-muted-foreground hover:border-primary/50 hover:text-foreground hover:bg-primary/5 transition-all leading-snug">
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg) => (
          <motion.div key={msg.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
            className={cn("flex gap-3", msg.role === "user" ? "justify-end" : "justify-start")}>
            {msg.role !== "user" && (
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-primary to-accent flex items-center justify-center shrink-0 mt-0.5 shadow-sm">
                <BrainCircuit className="w-4 h-4 text-white" />
              </div>
            )}

            <div className={cn("max-w-[85%] space-y-2", msg.role === "user" ? "items-end" : "items-start", "flex flex-col")}>
              {/* Tool badge */}
              {msg.tool && msg.role !== "user" && (
                <div className="flex items-center gap-1.5 text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
                  {(() => { const t = getToolById(msg.tool); return <t.icon className={cn("w-3 h-3", t.color)} />; })()}
                  {getToolById(msg.tool).label}
                </div>
              )}

              {/* User bubble */}
              {msg.role === "user" && (
                <div className="bg-primary text-primary-foreground rounded-2xl rounded-tr-sm px-4 py-3 max-w-full">
                  {msg.attachments && msg.attachments.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mb-2">
                      {msg.attachments.map(a => (
                        <span key={a.id} className="flex items-center gap-1 px-2 py-0.5 bg-white/20 rounded text-[10px] font-semibold">
                          <Paperclip className="w-2.5 h-2.5" /> {a.name}
                        </span>
                      ))}
                    </div>
                  )}
                  <p className="text-sm leading-relaxed">{msg.content}</p>
                </div>
              )}

              {/* Loading */}
              {msg.isLoading && (
                <div className="bg-card border border-border rounded-2xl rounded-tl-sm px-5 py-4 flex items-center gap-3">
                  <Loader2 className="w-4 h-4 text-primary animate-spin" />
                  <span className="text-sm text-muted-foreground">
                    {activeTool === "tutor" ? "Generating explanation…" :
                     activeTool === "flashcards" ? "Building flashcard deck…" :
                     activeTool === "quiz" ? "Generating quiz questions…" :
                     activeTool === "visualizer" ? "Planning 3D scene…" :
                     "Generating clinical case…"}
                  </span>
                </div>
              )}

              {/* Error */}
              {!msg.isLoading && msg.resultType === "error" && (
                <div className="bg-card border border-destructive/30 rounded-2xl rounded-tl-sm p-4 max-w-xl">
                  <div className="flex items-center gap-2 text-destructive mb-2">
                    <AlertCircle className="w-4 h-4" />
                    <span className="text-sm font-semibold">Service Unavailable</span>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">{msg.content}</p>
                </div>
              )}

              {/* Results */}
              {!msg.isLoading && msg.result && msg.resultType !== "error" && (
                <div className="bg-card border border-border rounded-2xl rounded-tl-sm p-4 w-full max-w-2xl space-y-3">
                  {msg.isGrounded && (
                    <div className="flex items-center gap-1.5 text-[10px] font-bold text-teal-600 bg-teal-50 border border-teal-200 rounded-lg px-2.5 py-1.5">
                      <BookOpen className="w-3 h-3" /> Based on your attached source
                    </div>
                  )}
                  {msg.resultType === "tutor" && <TutorResult data={msg.result} />}
                  {msg.resultType === "flashcards" && <FlashcardsResult data={msg.result} />}
                  {msg.resultType === "quiz" && <QuizResult data={msg.result} />}
                  {msg.resultType === "visualizer" && <VisualizerResult data={msg.result} />}
                  {msg.resultType === "case" && <CaseResult data={msg.result} />}
                  <div className="pt-2 border-t border-border flex justify-end">
                    <button onClick={() => handleSaveResult(msg)}
                      className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-primary font-medium px-3 py-1.5 rounded-lg hover:bg-primary/5 transition-colors">
                      <Save className="w-3.5 h-3.5" /> Save to history
                    </button>
                  </div>
                </div>
              )}

              <div className="text-[10px] text-muted-foreground px-1">
                {format(msg.timestamp, "HH:mm")}
              </div>
            </div>

            {msg.role === "user" && (
              <div className="w-8 h-8 rounded-xl bg-secondary flex items-center justify-center shrink-0 mt-0.5 text-xs font-bold text-foreground">
                MS
              </div>
            )}
          </motion.div>
        ))}
        <div ref={endRef} />
      </div>

      {/* Input Area */}
      <div className="shrink-0 pt-4 border-t border-border space-y-3">
        {/* Attachment chips */}
        <AnimatePresence>
          {attachments.length > 0 && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
              className="flex flex-wrap gap-2 pb-1">
              {attachments.map(a => (
                <div key={a.id} className="flex items-center gap-1.5 px-3 py-1.5 bg-primary/10 border border-primary/20 rounded-lg text-xs font-medium text-primary">
                  {a.type === "url" ? <Link2 className="w-3 h-3" /> : <Paperclip className="w-3 h-3" />}
                  <span className="max-w-[120px] truncate">{a.name}</span>
                  <button onClick={() => setAttachments(prev => prev.filter(x => x.id !== a.id))} className="ml-0.5 hover:text-destructive transition-colors">
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>

        {/* URL input */}
        <AnimatePresence>
          {showUrlInput && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
              className="flex gap-2">
              <input value={urlInput} onChange={e => setUrlInput(e.target.value)}
                onKeyDown={e => e.key === "Enter" && handleAddUrl()}
                placeholder="Paste a URL to add as context source…"
                className="flex-1 text-sm px-3 py-2 rounded-lg border border-border bg-background focus:outline-none focus:border-primary transition-colors" />
              <button onClick={handleAddUrl} className="px-3 py-2 bg-primary text-white text-xs font-bold rounded-lg">Add</button>
              <button onClick={() => setShowUrlInput(false)} className="px-2 py-2 text-muted-foreground hover:text-foreground">
                <X className="w-4 h-4" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Active tool chip */}
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 px-2.5 py-1 bg-primary/10 border border-primary/20 rounded-lg text-xs font-semibold text-primary">
            {(() => { const t = getToolById(activeTool); return <t.icon className="w-3.5 h-3.5" />; })()}
            {activeTool_.label}
          </div>
          <span className="text-xs text-muted-foreground">{activeTool_.desc}</span>
        </div>

        {/* Composer */}
        <div className="flex gap-2 items-end">
          {/* Tools menu */}
          <div className="relative">
            <button onClick={() => setShowToolsMenu(v => !v)}
              className="w-10 h-10 rounded-xl bg-secondary border border-border hover:border-primary/50 hover:bg-primary/5 flex items-center justify-center text-muted-foreground hover:text-primary transition-all shrink-0">
              <Plus className="w-5 h-5" />
            </button>
            <AnimatePresence>
              {showToolsMenu && (
                <motion.div initial={{ opacity: 0, y: 8, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 8, scale: 0.95 }}
                  className="absolute bottom-14 left-0 bg-card border border-border rounded-2xl shadow-2xl p-2 z-50 min-w-[220px]">
                  <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest px-3 py-1.5">Switch Tool</div>
                  {TOOLS.map(tool => (
                    <button key={tool.id} onClick={() => { setActiveTool(tool.id); setShowToolsMenu(false); }}
                      className={cn(
                        "w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left text-sm transition-all",
                        activeTool === tool.id ? "bg-primary/10 text-primary font-semibold" : "text-foreground hover:bg-secondary font-medium"
                      )}>
                      <tool.icon className={cn("w-4 h-4 shrink-0", tool.color)} />
                      <div>
                        <div className="font-semibold text-sm">{tool.label}</div>
                        <div className="text-[10px] text-muted-foreground">{tool.desc}</div>
                      </div>
                      {activeTool === tool.id && <ChevronRight className="w-3.5 h-3.5 ml-auto text-primary" />}
                    </button>
                  ))}
                  <div className="border-t border-border mt-2 pt-2">
                    <button onClick={() => { setShowUrlInput(true); setShowToolsMenu(false); }}
                      className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left text-sm font-medium text-foreground hover:bg-secondary transition-all">
                      <Link2 className="w-4 h-4 text-muted-foreground" />
                      Add URL as Source
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Attachment button */}
          <button onClick={() => fileInputRef.current?.click()}
            className="w-10 h-10 rounded-xl bg-secondary border border-border hover:border-primary/50 hover:bg-primary/5 flex items-center justify-center text-muted-foreground hover:text-primary transition-all shrink-0">
            <Paperclip className="w-5 h-5" />
          </button>
          <input ref={fileInputRef} type="file" className="hidden" multiple accept=".txt,.md,.pdf,.png,.jpg,.jpeg,.webp,.csv"
            onChange={handleFileUpload} />

          {/* Textarea */}
          <textarea
            ref={textareaRef}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(); } }}
            placeholder={
              activeTool === "tutor" ? "Ask any medical question…" :
              activeTool === "flashcards" ? "Topic or paste content to generate flashcards…" :
              activeTool === "quiz" ? "Topic or paste content to generate a quiz…" :
              activeTool === "visualizer" ? "Describe what you'd like to visualize in 3D…" :
              "Describe the clinical case topic…"
            }
            rows={1}
            className="flex-1 resize-none bg-card border-2 border-border rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all placeholder:text-muted-foreground leading-relaxed overflow-hidden"
          />

          <button onClick={handleSend} disabled={!input.trim() && attachments.length === 0}
            className="w-10 h-10 rounded-xl bg-primary text-primary-foreground flex items-center justify-center hover:bg-primary/90 disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-md shadow-primary/20 shrink-0">
            <Send className="w-4.5 h-4.5" />
          </button>
        </div>

        {/* Footer note */}
        <p className="text-[10px] text-muted-foreground text-center">
          Synapsia uses local AI (MedGemma · MediPhi-Instruct). Use <kbd className="px-1 py-0.5 rounded bg-secondary border border-border text-[9px]">Shift+Enter</kbd> for new line. <a href="#" className="text-primary hover:underline">Extension mode guide</a>
        </p>
      </div>

      {/* Click outside to close tools menu */}
      {showToolsMenu && <div className="fixed inset-0 z-40" onClick={() => setShowToolsMenu(false)} />}
    </div>
  );
}
