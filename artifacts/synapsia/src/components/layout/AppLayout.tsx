import { Link, useLocation } from "wouter";
import {
  BrainCircuit,
  MessageSquareText,
  FileText,
  History,
  Menu,
  X,
  Plus,
  Library,
  HelpCircle,
  Box,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

export function AppLayout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  if (location === "/") return <>{children}</>;

  const primaryNav = [
    { href: "/assistant", label: "Assistant", icon: MessageSquareText, primary: true },
    { href: "/cases",     label: "Clinical Cases", icon: FileText },
    { href: "/history",   label: "Study History",  icon: History },
  ];

  const quickTools = [
    { label: "Tutor",       icon: BrainCircuit, desc: "Medical explanations", color: "text-blue-500" },
    { label: "Flashcards",  icon: Library,      desc: "Study decks",          color: "text-teal-500" },
    { label: "Quiz",        icon: HelpCircle,   desc: "MCQ practice",         color: "text-indigo-500" },
    { label: "3D Visualizer", icon: Box,         desc: "Anatomy animations",   color: "text-sky-500" },
  ];

  const isAssistant = location === "/assistant" || location === "/dashboard" ||
    location === "/tutor" || location === "/flashcards" || location === "/visualizer";

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className="p-5 flex items-center gap-3 border-b border-border shrink-0">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary to-accent flex items-center justify-center shadow-md shadow-primary/20">
          <BrainCircuit className="w-5 h-5 text-white" />
        </div>
        <span className="font-display font-bold text-xl tracking-tight text-foreground">Synapsia</span>
      </div>

      {/* New conversation button */}
      <div className="px-4 pt-4 pb-2 shrink-0">
        <Link
          href="/assistant"
          onClick={() => setMobileMenuOpen(false)}
          className="flex items-center gap-2 w-full px-4 py-2.5 bg-primary text-primary-foreground font-semibold text-sm rounded-xl hover:bg-primary/90 transition-all shadow-sm shadow-primary/20"
        >
          <Plus className="w-4 h-4" />
          New Conversation
        </Link>
      </div>

      {/* Primary nav */}
      <nav className="flex-1 px-3 py-2 space-y-1 overflow-y-auto">
        {primaryNav.map((item) => {
          const isActive = item.href === "/assistant" ? isAssistant : location === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileMenuOpen(false)}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 group relative",
                isActive
                  ? "bg-primary/10 text-primary font-semibold"
                  : "text-muted-foreground hover:bg-secondary hover:text-foreground font-medium"
              )}
            >
              <item.icon className={cn("w-4.5 h-4.5 transition-colors shrink-0", isActive ? "text-primary" : "group-hover:text-foreground")} />
              <span className="text-sm">{item.label}</span>
              {isActive && (
                <motion.div
                  layoutId="activeNav"
                  className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 bg-primary rounded-r-full"
                />
              )}
            </Link>
          );
        })}

        {/* Tools section */}
        <div className="pt-4 pb-1">
          <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest px-3 mb-2 flex items-center gap-1.5">
            <Sparkles className="w-3 h-3" /> Quick Tools
          </div>
          <div className="space-y-0.5">
            {quickTools.map((tool) => (
              <Link
                key={tool.label}
                href="/assistant"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-3 px-3 py-2 rounded-lg text-muted-foreground hover:bg-secondary hover:text-foreground transition-all group"
              >
                <tool.icon className={cn("w-4 h-4 shrink-0", tool.color)} />
                <div>
                  <p className="text-xs font-semibold text-foreground group-hover:text-primary transition-colors">{tool.label}</p>
                  <p className="text-[10px] text-muted-foreground">{tool.desc}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </nav>

      {/* Model indicator + user */}
      <div className="p-4 border-t border-border shrink-0 space-y-2">
        <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-secondary/60 border border-border/50">
          <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <div className="min-w-0">
            <p className="text-[10px] font-bold text-foreground truncate">MedGemma 1.5 4B IT</p>
            <p className="text-[9px] text-muted-foreground">Local AI · Private</p>
          </div>
        </div>
        <div className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-secondary/50">
          <div className="w-7 h-7 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold text-xs shrink-0">
            MS
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-foreground truncate">Med Student</p>
            <p className="text-[10px] text-muted-foreground">Tunisia · Pro Plan</p>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen bg-background font-sans text-foreground overflow-hidden">
      {/* Desktop Sidebar */}
      <div className="w-64 bg-card border-r border-border shadow-sm z-10 hidden md:flex flex-col">
        <SidebarContent />
      </div>

      {/* Mobile Header */}
      <div className="md:hidden fixed top-0 left-0 right-0 h-14 bg-card border-b border-border flex items-center justify-between px-4 z-50 shadow-sm">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-primary to-accent flex items-center justify-center">
            <BrainCircuit className="w-4 h-4 text-white" />
          </div>
          <span className="font-display font-bold text-lg tracking-tight text-foreground">Synapsia</span>
        </div>
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="p-2 text-muted-foreground hover:text-foreground bg-secondary rounded-lg"
        >
          {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Menu Overlay */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="md:hidden fixed inset-0 top-14 bg-card z-40 flex flex-col border-r border-border overflow-y-auto"
          >
            <SidebarContent />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden bg-gradient-to-br from-background to-secondary/20 pt-14 md:pt-0">
        <div className="flex-1 w-full max-w-5xl mx-auto p-4 md:p-6 lg:p-8 flex flex-col overflow-hidden">
          <motion.div
            key={location}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
            className="flex-1 flex flex-col overflow-hidden"
          >
            {children}
          </motion.div>
        </div>
      </main>
    </div>
  );
}
