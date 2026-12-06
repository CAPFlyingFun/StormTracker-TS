import { pagesWeather } from "@/lib/public-weather";
import { Router as WouterRouter, Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { LanguageProvider } from "@/hooks/use-language";
import StormTracker from "@/pages/storm-tracker";
import MessageInbox from "@/pages/message-inbox";
import NotFound from "@/pages/not-found";

function Router() {
  return (
    <Switch>
      <Route path="/" component={StormTracker} />
      <Route path="/messages" component={MessageInbox} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <LanguageProvider>
        <TooltipProvider>
          {pagesWeather && (
            <aside className="bg-slate-900 px-3 py-1 text-center text-xs text-slate-200">TypeScript preview · Public radar and US forecasts · Server-backed features have limited availability.</aside>
          )}
          <Toaster />
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <Router />
          </WouterRouter>
        </TooltipProvider>
      </LanguageProvider>
    </QueryClientProvider>
  );
}

export default App;
