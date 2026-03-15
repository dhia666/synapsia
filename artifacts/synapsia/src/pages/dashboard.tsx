import { Link } from "wouter";
import { MessageSquareText, FileText, Library, Box, ArrowRight, Activity, Clock } from "lucide-react";
import { useGetHistory } from "@/hooks/use-history";
import { format } from "date-fns";
import { Spinner } from "@/components/ui/spinner";

export default function Dashboard() {
  const { data: historyData, isLoading } = useGetHistory();

  const actions = [
    { title: "Ask AI Tutor", desc: "Get structured explanations for any topic", icon: MessageSquareText, href: "/tutor", color: "from-blue-500 to-cyan-500" },
    { title: "Generate Case", desc: "Practice with realistic patient scenarios", icon: FileText, href: "/cases", color: "from-teal-500 to-emerald-500" },
    { title: "Study Flashcards", desc: "Active recall for high-yield facts", icon: Library, href: "/flashcards", color: "from-indigo-500 to-blue-500" },
    { title: "3D Visualizer", desc: "Explore anatomy and pathophysiology", icon: Box, href: "/visualizer", color: "from-sky-500 to-indigo-500" },
  ];

  return (
    <div className="space-y-10">
      <div>
        <h1 className="text-4xl font-display font-bold text-foreground">Welcome back, Doctor</h1>
        <p className="text-muted-foreground text-lg mt-2">What would you like to study today?</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {actions.map((action, i) => (
          <Link key={i} href={action.href} className="group block">
            <div className="bg-card rounded-3xl p-6 border border-border shadow-sm hover:shadow-xl hover:border-primary/30 transition-all duration-300 relative overflow-hidden h-full">
              <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br opacity-10 rounded-bl-full -mr-8 -mt-8 group-hover:scale-110 transition-transform duration-500" />
              
              <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${action.color} flex items-center justify-center shadow-lg text-white mb-6`}>
                <action.icon className="w-6 h-6" />
              </div>
              
              <h3 className="text-xl font-display font-bold mb-2 group-hover:text-primary transition-colors">{action.title}</h3>
              <p className="text-muted-foreground text-sm leading-relaxed">{action.desc}</p>
              
              <div className="mt-6 flex items-center text-primary font-medium text-sm">
                <span>Start</span>
                <ArrowRight className="w-4 h-4 ml-1 group-hover:translate-x-1 transition-transform" />
              </div>
            </div>
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-display font-bold flex items-center gap-2">
              <Clock className="w-6 h-6 text-primary" />
              Recent Activity
            </h2>
            <Link href="/history" className="text-primary font-medium hover:underline text-sm">
              View all
            </Link>
          </div>
          
          <div className="bg-card rounded-3xl border border-border shadow-sm overflow-hidden">
            {isLoading ? (
              <div className="p-12 flex justify-center">
                <Spinner className="w-8 h-8" />
              </div>
            ) : historyData?.items && historyData.items.length > 0 ? (
              <div className="divide-y divide-border">
                {historyData.items.slice(0, 5).map((item) => (
                  <Link key={item.id} href={`/history`} className="flex items-center gap-4 p-5 hover:bg-secondary/50 transition-colors">
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                      {item.type === 'case' ? <FileText className="w-5 h-5 text-primary" /> :
                       item.type === 'flashcards' ? <Library className="w-5 h-5 text-primary" /> :
                       item.type === 'animation' ? <Box className="w-5 h-5 text-primary" /> :
                       <MessageSquareText className="w-5 h-5 text-primary" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-foreground truncate">{item.title}</p>
                      <p className="text-sm text-muted-foreground capitalize">{item.type} • {item.topic}</p>
                    </div>
                    <div className="text-xs text-muted-foreground whitespace-nowrap">
                      {format(new Date(item.savedAt), 'MMM d, yyyy')}
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="p-12 text-center text-muted-foreground">
                <Activity className="w-12 h-12 mx-auto mb-4 opacity-20" />
                <p>No recent study history.</p>
                <p className="text-sm mt-1">Generate a case or ask the tutor to get started.</p>
              </div>
            )}
          </div>
        </div>

        <div className="space-y-6">
          <h2 className="text-2xl font-display font-bold">Study Goal</h2>
          <div className="bg-gradient-to-br from-primary to-accent rounded-3xl p-8 shadow-lg text-white">
            <h3 className="text-xl font-bold mb-2">USMLE Step 1</h3>
            <p className="opacity-90 text-sm mb-6">45 days remaining</p>
            
            <div className="space-y-2">
              <div className="flex justify-between text-sm font-medium">
                <span>Progress</span>
                <span>68%</span>
              </div>
              <div className="h-3 bg-black/20 rounded-full overflow-hidden">
                <div className="h-full bg-white rounded-full w-[68%]" />
              </div>
            </div>
            
            <div className="mt-8 pt-6 border-t border-white/20">
              <p className="text-sm font-medium opacity-90 mb-1">Recommended next topic:</p>
              <p className="font-bold text-lg">Cardiology: Arrhythmias</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
