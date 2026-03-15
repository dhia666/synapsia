import { useState } from "react";
import { useGetHistory, useDeleteHistoryItem, getGetHistoryQueryKey } from "@/hooks/use-history";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Spinner } from "@/components/ui/spinner";
import { format } from "date-fns";
import { MessageSquareText, FileText, Library, Box, Trash2, Calendar } from "lucide-react";
import type { HistoryItem } from "@workspace/api-client-react";

export default function History() {
  const [filter, setFilter] = useState<string>("all");
  const { data, isLoading } = useGetHistory();
  const { mutate: deleteItem, isPending: isDeleting } = useDeleteHistoryItem();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const tabs = [
    { id: "all", label: "All Items" },
    { id: "explanation", label: "Tutor Q&A" },
    { id: "case", label: "Clinical Cases" },
    { id: "flashcards", label: "Flashcards" },
    { id: "animation", label: "Animations" }
  ];

  const handleDelete = (id: string) => {
    deleteItem({ id }, {
      onSuccess: () => {
        toast({ title: "Item deleted" });
        queryClient.invalidateQueries({ queryKey: getGetHistoryQueryKey() });
      }
    });
  };

  const getIcon = (type: string) => {
    switch(type) {
      case 'case': return <FileText className="w-5 h-5 text-emerald-500" />;
      case 'flashcards': return <Library className="w-5 h-5 text-indigo-500" />;
      case 'animation': return <Box className="w-5 h-5 text-sky-500" />;
      default: return <MessageSquareText className="w-5 h-5 text-blue-500" />;
    }
  };

  const getBg = (type: string) => {
    switch(type) {
      case 'case': return "bg-emerald-500/10";
      case 'flashcards': return "bg-indigo-500/10";
      case 'animation': return "bg-sky-500/10";
      default: return "bg-blue-500/10";
    }
  };

  const filteredItems = data?.items?.filter(item => filter === "all" || item.type === filter) || [];

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-20">
      <div>
        <h1 className="text-4xl font-display font-bold text-foreground">Study History</h1>
        <p className="text-muted-foreground text-lg mt-2">Review your past generated content and cases.</p>
      </div>

      <div className="flex overflow-x-auto gap-2 pb-2 scrollbar-hide">
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setFilter(tab.id)}
            className={`px-5 py-2.5 rounded-xl font-medium whitespace-nowrap transition-all ${
              filter === tab.id 
                ? "bg-primary text-white shadow-md" 
                : "bg-card border border-border text-muted-foreground hover:border-primary/50 hover:text-foreground"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="flex justify-center p-20">
          <Spinner className="w-10 h-10" />
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="bg-card rounded-3xl border border-border border-dashed p-20 text-center">
          <Calendar className="w-16 h-16 text-muted-foreground/30 mx-auto mb-4" />
          <h3 className="text-xl font-bold text-foreground mb-2">No history found</h3>
          <p className="text-muted-foreground">You haven't saved any {filter !== 'all' ? filter : 'study'} items yet.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredItems.map((item: HistoryItem) => (
            <div key={item.id} className="bg-card rounded-2xl p-6 border border-border shadow-sm hover:shadow-md transition-all group relative">
              <div className="flex items-start justify-between mb-4">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${getBg(item.type)}`}>
                  {getIcon(item.type)}
                </div>
                <button 
                  onClick={() => handleDelete(item.id)}
                  disabled={isDeleting}
                  className="p-2 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-lg transition-colors opacity-0 group-hover:opacity-100"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              
              <h3 className="text-xl font-bold text-foreground mb-1 truncate">{item.title}</h3>
              <p className="text-primary text-sm font-medium capitalize mb-4">{item.topic}</p>
              
              <div className="pt-4 border-t border-border flex items-center justify-between text-sm text-muted-foreground">
                <span className="flex items-center gap-1.5">
                  <Calendar className="w-4 h-4" />
                  {format(new Date(item.savedAt), 'MMM d, yyyy')}
                </span>
                <span className="capitalize">{item.type}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
