import { Switch, Route, Router as WouterRouter, Redirect } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AppLayout } from "@/components/layout/AppLayout";
import NotFound from "@/pages/not-found";

import Landing from "@/pages/landing";
import Assistant from "@/pages/assistant";
import Cases from "@/pages/cases";
import History from "@/pages/history";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function Router() {
  return (
    <AppLayout>
      <Switch>
        <Route path="/" component={Landing} />
        <Route path="/assistant" component={Assistant} />
        {/* Legacy redirects — keep old URLs alive */}
        <Route path="/dashboard"><Redirect to="/assistant" /></Route>
        <Route path="/tutor"><Redirect to="/assistant" /></Route>
        <Route path="/flashcards"><Redirect to="/assistant" /></Route>
        <Route path="/visualizer"><Redirect to="/assistant" /></Route>
        <Route path="/cases" component={Cases} />
        <Route path="/history" component={History} />
        <Route component={NotFound} />
      </Switch>
    </AppLayout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
