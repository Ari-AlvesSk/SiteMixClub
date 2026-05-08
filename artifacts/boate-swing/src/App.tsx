import { useState, useEffect } from "react";
import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import Home from "@/pages/Home";
import AdminPanel from "@/pages/AdminPanel";
import LoadingScreen from "@/components/LoadingScreen";

const queryClient = new QueryClient();

const RENDER_KEEPALIVE_URL = "https://sitemixclub.onrender.com/";
const KEEPALIVE_INTERVAL_MS = 10 * 60 * 1000;

function useKeepAlive() {
  useEffect(() => {
    const ping = () => {
      fetch(RENDER_KEEPALIVE_URL, { method: "GET", mode: "no-cors" }).catch(() => {});
    };
    ping();
    const id = setInterval(ping, KEEPALIVE_INTERVAL_MS);
    return () => clearInterval(id);
  }, []);
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/admin" component={AdminPanel} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  const [ready, setReady] = useState(false);
  useKeepAlive();

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        {!ready && <LoadingScreen onReady={() => setReady(true)} />}
        <div
          style={{
            opacity: ready ? 1 : 0,
            transition: "opacity 0.6s ease",
            pointerEvents: ready ? "auto" : "none",
          }}
        >
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <Router />
          </WouterRouter>
        </div>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
