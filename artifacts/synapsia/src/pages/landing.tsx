import { Link } from "wouter";
import { BrainCircuit, ArrowRight, Stethoscope, Microscope, Activity } from "lucide-react";
import { motion } from "framer-motion";

export default function Landing() {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="fixed top-0 left-0 right-0 h-20 bg-background/80 backdrop-blur-lg border-b border-border/50 z-50 px-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <img src={`${import.meta.env.BASE_URL}images/logo.png`} alt="Synapsia" className="w-8 h-8 rounded-lg" />
          <span className="font-display font-bold text-2xl text-foreground">Synapsia</span>
        </div>
        <Link 
          href="/assistant" 
          className="px-5 py-2.5 bg-primary text-primary-foreground font-semibold rounded-xl hover:bg-primary/90 transition-colors shadow-md shadow-primary/20"
        >
          Go to Dashboard
        </Link>
      </header>

      {/* Hero */}
      <main className="flex-1 pt-20 flex flex-col">
        <section className="relative flex-1 flex items-center justify-center overflow-hidden py-20 px-6">
          {/* Background image */}
          <div className="absolute inset-0 z-0 opacity-40 mix-blend-multiply">
            <img 
              src={`${import.meta.env.BASE_URL}images/hero-bg.png`} 
              alt="Medical abstract background" 
              className="w-full h-full object-cover object-center"
            />
          </div>
          
          <div className="absolute inset-0 bg-gradient-to-b from-background/0 via-background/80 to-background z-0" />

          <div className="relative z-10 max-w-4xl mx-auto text-center space-y-8">
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary font-medium border border-primary/20"
            >
              <BrainCircuit className="w-4 h-4" />
              <span>The #1 AI Platform for Medical Students</span>
            </motion.div>
            
            <motion.h1 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="text-5xl md:text-7xl font-display font-bold text-foreground leading-tight"
            >
              Master Medicine with <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-accent">Intelligent Learning</span>
            </motion.h1>
            
            <motion.p 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed"
            >
              Synapsia accelerates your medical education with personalized AI tutors, dynamic clinical cases, smart flashcards, and interactive 3D visualizations.
            </motion.p>
            
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="flex items-center justify-center gap-4 pt-4"
            >
              <Link 
                href="/assistant"
                className="flex items-center gap-2 px-8 py-4 bg-gradient-to-r from-primary to-accent text-white font-bold rounded-2xl shadow-xl shadow-primary/25 hover:shadow-2xl hover:shadow-primary/30 hover:-translate-y-1 transition-all duration-300 text-lg"
              >
                Start Learning Now
                <ArrowRight className="w-5 h-5" />
              </Link>
            </motion.div>
          </div>
        </section>

        {/* Features */}
        <section className="py-24 px-6 bg-card border-t border-border/50 relative z-10">
          <div className="max-w-6xl mx-auto">
            <div className="text-center mb-16">
              <h2 className="text-3xl md:text-4xl font-display font-bold text-foreground">Everything you need to excel</h2>
              <p className="mt-4 text-muted-foreground text-lg">Four powerful tools integrated into one seamless workflow.</p>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {[
                {
                  icon: Stethoscope,
                  title: "Clinical Cases",
                  desc: "Generate realistic patient cases tailored to your specialty and year of study.",
                  color: "text-blue-500",
                  bg: "bg-blue-500/10"
                },
                {
                  icon: Microscope,
                  title: "Active Recall",
                  desc: "Instantly turn any topic or case into a deck of high-yield flashcards.",
                  color: "text-teal-500",
                  bg: "bg-teal-500/10"
                },
                {
                  icon: Activity,
                  title: "3D Anatomy",
                  desc: "Visualize complex pathophysiologies with our AI-planned 3D scene renderer.",
                  color: "text-indigo-500",
                  bg: "bg-indigo-500/10"
                }
              ].map((f, i) => (
                <motion.div 
                  key={i}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.1 }}
                  className="bg-background rounded-3xl p-8 border border-border/50 shadow-sm hover:shadow-xl transition-all duration-300 group"
                >
                  <div className={`w-14 h-14 rounded-2xl ${f.bg} flex items-center justify-center mb-6 group-hover:scale-110 transition-transform`}>
                    <f.icon className={`w-7 h-7 ${f.color}`} />
                  </div>
                  <h3 className="text-2xl font-display font-bold mb-3">{f.title}</h3>
                  <p className="text-muted-foreground leading-relaxed">{f.desc}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
