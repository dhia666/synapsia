import { useState } from "react";
import { useGenerateFlashcards, useGetPreloadedDemo } from "@/hooks/use-ai";
import { useSaveHistory } from "@/hooks/use-history";
import { useToast } from "@/hooks/use-toast";
import { Spinner } from "@/components/ui/spinner";
import { Library, ArrowRight, ArrowLeft, RotateCcw, Save, Sparkles } from "lucide-react";
import { motion } from "framer-motion";
import type { FlashcardsResponse } from "@workspace/api-client-react";

export default function Flashcards() {
  const [topic, setTopic] = useState("");
  const [deck, setDeck] = useState<FlashcardsResponse | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);

  const { toast } = useToast();
  const { mutate: generate, isPending } = useGenerateFlashcards();
  const { mutate: saveHistory, isPending: isSaving } = useSaveHistory();
  const { refetch: fetchDemo, isFetching: isDemoLoading } = useGetPreloadedDemo({ query: { enabled: false } });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim()) return;
    
    generate({ data: { topic } }, {
      onSuccess: (data) => {
        setDeck(data);
        setCurrentIndex(0);
        setIsFlipped(false);
      },
      onError: (err) => {
        toast({ title: "Failed", description: err.error?.error || "Error", variant: "destructive" });
      }
    });
  };

  const handleLoadDemo = async () => {
    setTopic("Myocardial Infarction");
    const { data } = await fetchDemo();
    if (data?.flashcards) {
      setDeck(data.flashcards);
      setCurrentIndex(0);
      setIsFlipped(false);
    }
  };

  const handleSave = () => {
    if (!deck) return;
    saveHistory({
      data: {
        type: "flashcards",
        topic: deck.topic,
        title: `Flashcards: ${deck.topic}`,
        content: deck as any
      }
    }, {
      onSuccess: () => toast({ title: "Deck saved!" })
    });
  };

  const handleNext = () => {
    if (deck && currentIndex < deck.flashcards.length - 1) {
      setIsFlipped(false);
      setTimeout(() => setCurrentIndex(c => c + 1), 150);
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      setIsFlipped(false);
      setTimeout(() => setCurrentIndex(c => c - 1), 150);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-20">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-display font-bold text-foreground">Flashcards</h1>
          <p className="text-muted-foreground text-lg mt-2">Generate smart decks for active recall.</p>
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

      <form onSubmit={handleSubmit} className="flex gap-4">
        <input
          type="text"
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          placeholder="Topic to generate flashcards for..."
          className="flex-1 bg-card border-2 border-border rounded-xl px-5 py-4 text-lg focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all"
        />
        <button 
          type="submit"
          disabled={isPending || !topic.trim()}
          className="px-8 py-4 bg-gradient-to-r from-primary to-accent text-white font-bold rounded-xl shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition-all disabled:opacity-50 disabled:transform-none flex items-center gap-2"
        >
          {isPending ? <Spinner className="w-5 h-5 text-white" /> : <Library className="w-5 h-5" />}
          Generate
        </button>
      </form>

      {deck && deck.flashcards.length > 0 && (
        <div className="pt-8 animate-in fade-in duration-500">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h2 className="text-2xl font-bold text-foreground capitalize">{deck.topic}</h2>
              <p className="text-muted-foreground font-medium">Card {currentIndex + 1} of {deck.flashcards.length}</p>
            </div>
            <button 
              onClick={handleSave}
              disabled={isSaving}
              className="flex items-center gap-2 px-4 py-2 bg-card border border-border hover:border-primary text-foreground font-medium rounded-xl shadow-sm transition-all"
            >
              {isSaving ? <Spinner className="w-4 h-4" /> : <Save className="w-4 h-4 text-primary" />}
              Save Deck
            </button>
          </div>

          <div className="flex flex-col items-center">
            {/* Flashcard 3D Flipper */}
            <div 
              className="relative w-full max-w-2xl aspect-[4/3] md:aspect-[2/1] cursor-pointer perspective-1000 group" 
              onClick={() => setIsFlipped(!isFlipped)}
            >
              <motion.div
                className="w-full h-full relative preserve-3d"
                initial={false}
                animate={{ rotateX: isFlipped ? 180 : 0 }}
                transition={{ duration: 0.6, type: "spring", stiffness: 260, damping: 20 }}
              >
                {/* Front */}
                <div className="absolute inset-0 backface-hidden bg-card border-2 border-border rounded-3xl shadow-xl flex flex-col items-center justify-center p-8 md:p-12 text-center group-hover:border-primary/50 transition-colors">
                  <div className="absolute top-6 left-6 text-sm font-bold text-muted-foreground tracking-widest uppercase">Front</div>
                  <h3 className="text-2xl md:text-4xl font-display font-medium text-foreground leading-tight">
                    {deck.flashcards[currentIndex].front}
                  </h3>
                  <div className="absolute bottom-6 text-sm text-primary font-medium flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <RotateCcw className="w-4 h-4" /> Click to flip
                  </div>
                </div>
                
                {/* Back */}
                <div className="absolute inset-0 backface-hidden bg-gradient-to-br from-primary to-accent rounded-3xl shadow-2xl flex flex-col items-center justify-center p-8 md:p-12 text-center text-white [transform:rotateX(180deg)]">
                  <div className="absolute top-6 left-6 text-sm font-bold text-white/60 tracking-widest uppercase">Back</div>
                  <p className="text-xl md:text-3xl font-medium leading-relaxed">
                    {deck.flashcards[currentIndex].back}
                  </p>
                </div>
              </motion.div>
            </div>

            {/* Controls */}
            <div className="flex items-center gap-6 mt-12">
              <button 
                onClick={handlePrev}
                disabled={currentIndex === 0}
                className="p-4 rounded-full bg-card border border-border shadow-sm text-foreground hover:text-primary hover:border-primary/50 disabled:opacity-50 disabled:hover:border-border transition-all"
              >
                <ArrowLeft className="w-6 h-6" />
              </button>
              
              <div className="flex gap-2">
                {deck.flashcards.map((_, idx) => (
                  <div 
                    key={idx} 
                    className={`w-2 h-2 rounded-full transition-all ${idx === currentIndex ? 'bg-primary w-6' : 'bg-border'}`} 
                  />
                ))}
              </div>

              <button 
                onClick={handleNext}
                disabled={currentIndex === deck.flashcards.length - 1}
                className="p-4 rounded-full bg-primary text-white shadow-lg shadow-primary/20 hover:shadow-xl hover:bg-primary/90 disabled:opacity-50 disabled:hover:bg-primary transition-all"
              >
                <ArrowRight className="w-6 h-6" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
