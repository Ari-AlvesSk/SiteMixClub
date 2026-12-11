import { useState, useEffect, lazy, Suspense } from "react";
import { Switch, Route, Router as WouterRouter, useLocation } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import Home from "@/pages/Home";
// Telas carregadas só quando abertas (deixa a página inicial mais leve)
const AdminPanel = lazy(() => import("@/pages/AdminPanel"));
const Ingressos = lazy(() => import("@/pages/Ingressos"));
const IngressoStatus = lazy(() => import("@/pages/IngressoStatus"));
const Portaria = lazy(() => import("@/pages/Portaria"));

function PageLoader() {
  return (
    <div className="min-h-screen bg-[#0b0b0b] flex items-center justify-center">
      <div className="w-10 h-10 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
    </div>
  );
}
import LoadingScreen from "@/components/LoadingScreen";

const queryClient = new QueryClient({
  defaultOptions: { queries: { refetchOnWindowFocus: false, retry: 1 } },
});

// Mantém a API do Render acordada enquanto o site está aberto (mesmo endereço usado nas chamadas)
const API_BASE_URL = ((import.meta.env.VITE_API_BASE_URL as string | undefined) ?? "").replace(/\/+$/, "");
const KEEPALIVE_INTERVAL_MS = 10 * 60 * 1000;

function useKeepAlive() {
  useEffect(() => {
    if (!API_BASE_URL) return;
    const ping = () => {
      fetch(`${API_BASE_URL}/api/healthz`, { method: "GET", mode: "no-cors" }).catch(() => {});
    };
    ping();
    const id = setInterval(ping, KEEPALIVE_INTERVAL_MS);
    return () => clearInterval(id);
  }, []);
}

function ScrollToTop() {
  const [location] = useLocation();
  useEffect(() => {
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  }, []);
  useEffect(() => {
    if (!window.location.hash) window.scrollTo(0, 0);
  }, [location]);
  return null;
}

function Router() {
  return (
    <>
      <ScrollToTop />
      <Suspense fallback={<PageLoader />}>
      <Switch>
        <Route path="/" component={Home} />
        <Route path="/ingressos" component={Ingressos} />
        <Route path="/ingresso/status" component={IngressoStatus} />
        <Route path="/portaria" component={Portaria} />
        <Route path="/admin" component={AdminPanel} />
        <Route component={NotFound} />
      </Switch>
      </Suspense>
    </>
  );
}

function App() {
  // A tela de abertura só aparece na página inicial
  const base = import.meta.env.BASE_URL.replace(/\/$/, "");
  const path = window.location.pathname.slice(base.length) || "/";
  const [ready, setReady] = useState(path !== "/");
  useKeepAlive();

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        {!ready && <LoadingScreen onReady={() => setReady(true)} />}
        {ready && (
          <WouterRouter base={base}>
            <Router />
          </WouterRouter>
        )}
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
