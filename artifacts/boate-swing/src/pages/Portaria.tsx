import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import jsQR from "jsqr";
import {
  ScanLine, Search, LogOut, Lock, Loader2, CheckCircle2, XCircle, AlertTriangle, Flashlight, FlashlightOff,
  Camera, Users, RefreshCw, UserCheck,
} from "lucide-react";
import { LogoMark } from "@/components/brand/Logo";
import { api, ApiError, PORTARIA_TOKEN_KEY, fmtBirth, fmtDateTime } from "@/lib/api";

type ScanResult = "ok" | "usado" | "nao_pago" | "estornado" | "cancelado" | "invalido";
interface PortariaOrder {
  id: string;
  code: string;
  status: string;
  ticketName: string;
  eventName: string | null;
  eventDate: string | null;
  name: string;
  cpf: string;
  birthDate: string;
  age: number | null;
  usedAt: string | null;
  usedBy: string | null;
}
interface ValidateResponse {
  result: ScanResult;
  message: string;
  order: PortariaOrder | null;
}
interface Resumo {
  eventName: string | null;
  sold: number;
  entered: number;
  remaining: number;
  recent: PortariaOrder[];
}

// ─── Som e vibração ─────────────────────────────────────────────────────────
let audioCtx: AudioContext | null = null;
function beep(ok: boolean) {
  try {
    audioCtx = audioCtx ?? new (window.AudioContext || (window as any).webkitAudioContext)();
    const tones = ok ? [[880, 0], [1320, 0.12]] : [[220, 0], [180, 0.25]];
    for (const [freq, at] of tones) {
      const o = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      o.type = ok ? "sine" : "square";
      o.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, audioCtx.currentTime + at);
      g.gain.exponentialRampToValueAtTime(0.3, audioCtx.currentTime + at + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + at + (ok ? 0.12 : 0.3));
      o.connect(g).connect(audioCtx.destination);
      o.start(audioCtx.currentTime + at);
      o.stop(audioCtx.currentTime + at + 0.35);
    }
  } catch {
    /* sem áudio */
  }
  navigator.vibrate?.(ok ? [80, 60, 80] : [400]);
}

const RESULT_STYLE: Record<ScanResult, { bg: string; icon: typeof CheckCircle2; title: string }> = {
  ok: { bg: "bg-emerald-600", icon: CheckCircle2, title: "ENTRADA LIBERADA" },
  usado: { bg: "bg-red-700", icon: XCircle, title: "JÁ UTILIZADO" },
  nao_pago: { bg: "bg-amber-600", icon: AlertTriangle, title: "NÃO PAGO" },
  estornado: { bg: "bg-red-700", icon: XCircle, title: "ESTORNADO" },
  cancelado: { bg: "bg-red-700", icon: XCircle, title: "CANCELADO" },
  invalido: { bg: "bg-red-700", icon: XCircle, title: "QR INVÁLIDO" },
};

export default function Portaria() {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(PORTARIA_TOKEN_KEY));
  const [user, setUser] = useState<{ username: string; displayName: string | null; role: string } | null>(null);

  const logout = useCallback(() => {
    localStorage.removeItem(PORTARIA_TOKEN_KEY);
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    if (!token) return;
    api("/auth/me", { token })
      .then((u) => setUser(u))
      .catch(() => logout());
  }, [token, logout]);

  if (!token) return <PortariaLogin onLogin={(t) => setToken(t)} />;
  if (!user)
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <Loader2 className="animate-spin text-primary" />
      </div>
    );
  return <PortariaApp token={token} user={user} onLogout={logout} />;
}

function PortariaLogin({ onLogin }: { onLogin: (t: string) => void }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <div className="min-h-[100svh] bg-[#0b0b0b] flex items-center justify-center p-6">
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setErr("");
          try {
            const r = await api<{ token: string }>("/auth/login", { body: { username, password } });
            localStorage.setItem(PORTARIA_TOKEN_KEY, r.token);
            onLogin(r.token);
          } catch (ex) {
            setErr((ex as ApiError).message);
          } finally {
            setBusy(false);
          }
        }}
        className="w-full max-w-sm"
      >
        <div className="flex flex-col items-center mb-10">
          <LogoMark size={80} animated />
          <h1 className="font-display text-4xl text-gold-gradient mt-4 pb-1">Portaria</h1>
          <p className="text-[10px] uppercase tracking-[0.4em] text-foreground/40 mt-1 flex items-center gap-2">
            <Lock size={11} /> Acesso da equipe
          </p>
        </div>
        <div className="space-y-4">
          <div>
            <label className="mix-label">Usuário</label>
            <input className="mix-input" value={username} onChange={(e) => setUsername(e.target.value)} autoCapitalize="none" autoComplete="username" />
          </div>
          <div>
            <label className="mix-label">Senha</label>
            <input className="mix-input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
          </div>
          {err && <p className="text-destructive text-sm">{err}</p>}
          <button disabled={busy} className="w-full bg-gold-gradient text-black font-bold uppercase tracking-[0.3em] text-xs py-4 inline-flex items-center justify-center gap-2">
            {busy && <Loader2 size={15} className="animate-spin" />} Entrar
          </button>
        </div>
        <Link href="/" className="block text-center text-[10px] uppercase tracking-[0.3em] text-foreground/30 mt-8 hover:text-primary">
          Voltar ao site
        </Link>
      </form>
    </div>
  );
}

function PortariaApp({
  token,
  user,
  onLogout,
}: {
  token: string;
  user: { username: string; displayName: string | null; role: string };
  onLogout: () => void;
}) {
  const [tab, setTab] = useState<"scan" | "manual">("scan");
  const [result, setResult] = useState<ValidateResponse | null>(null);
  const [checking, setChecking] = useState(false);
  const [resumo, setResumo] = useState<Resumo | null>(null);

  const loadResumo = useCallback(() => {
    api<Resumo>("/portaria/resumo", { token })
      .then(setResumo)
      .catch((e) => (e as ApiError).status === 401 && onLogout());
  }, [token, onLogout]);

  useEffect(() => {
    loadResumo();
    const id = setInterval(loadResumo, 20_000);
    return () => clearInterval(id);
  }, [loadResumo]);

  const validate = useCallback(
    async (payload: { token?: string; orderId?: string }) => {
      setChecking(true);
      try {
        const r = payload.orderId
          ? await api<ValidateResponse>("/portaria/entrada-manual", { token, body: { orderId: payload.orderId } })
          : await api<ValidateResponse>("/portaria/validar", { token, body: { token: payload.token } });
        beep(r.result === "ok");
        setResult(r);
        loadResumo();
      } catch (e) {
        if ((e as ApiError).status === 401) return onLogout();
        beep(false);
        setResult({ result: "invalido", message: (e as ApiError).message || "Falha de conexão. Tente novamente.", order: null });
      } finally {
        setChecking(false);
      }
    },
    [token, onLogout, loadResumo]
  );

  const onScan = useCallback((c: string) => validate({ token: c }), [validate]);
  const closeResult = useCallback(() => setResult(null), []);

  // QR lido pela câmera do celular fora do site (abre /portaria?t=...)
  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get("t");
    if (t) {
      window.history.replaceState(null, "", window.location.pathname);
      validate({ token: t });
    }
  }, [validate]);

  return (
    <div className="min-h-[100svh] bg-[#070707] text-foreground flex flex-col">
      <header className="flex items-center justify-between px-4 py-3 border-b border-white/10 bg-[#0b0b0b]">
        <div className="flex items-center gap-3">
          <LogoMark size={34} />
          <div className="leading-tight">
            <p className="font-display text-xl text-primary">Portaria</p>
            <p className="text-[10px] text-foreground/40 uppercase tracking-widest">{user.displayName || user.username}</p>
          </div>
        </div>
        <button onClick={onLogout} className="p-2.5 border border-white/10 text-foreground/50 hover:text-primary" aria-label="Sair">
          <LogOut size={17} />
        </button>
      </header>

      {resumo && (
        <div className="grid grid-cols-3 border-b border-white/10 text-center">
          {[
            ["Vendidos", resumo.sold],
            ["Entraram", resumo.entered],
            ["Faltam", resumo.remaining],
          ].map(([l, v]) => (
            <div key={l} className="py-3 border-r last:border-r-0 border-white/10">
              <div className="font-display text-3xl text-primary leading-none tabular-nums">{v}</div>
              <div className="text-[9px] uppercase tracking-[0.3em] text-foreground/40 mt-1">{l}</div>
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-2 border-b border-white/10">
        {(
          [
            ["scan", "Ler QR Code", ScanLine],
            ["manual", "Buscar / manual", Search],
          ] as const
        ).map(([id, label, Icon]) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`py-3.5 text-[11px] uppercase tracking-[0.25em] inline-flex items-center justify-center gap-2 border-b-2 ${
              tab === id ? "border-primary text-primary bg-primary/5" : "border-transparent text-foreground/45"
            }`}
          >
            <Icon size={15} /> {label}
          </button>
        ))}
      </div>

      <div className="flex-1 flex flex-col">
        {tab === "scan" ? (
          <Scanner paused={!!result || checking} onCode={onScan} />
        ) : (
          <ManualSearch token={token} onCheckIn={(id) => validate({ orderId: id })} />
        )}
      </div>

      {resumo && resumo.recent.length > 0 && tab === "scan" && (
        <div className="border-t border-white/10 px-4 py-3 bg-[#0b0b0b]">
          <p className="text-[9px] uppercase tracking-[0.35em] text-foreground/35 mb-2 flex items-center gap-2">
            <Users size={11} /> Últimas entradas
          </p>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {resumo.recent.map((r) => (
              <span key={r.id + r.usedAt} className="shrink-0 text-xs border border-white/10 px-3 py-1.5 text-foreground/60">
                {r.name.split(" ")[0]} · {r.usedAt ? new Date(r.usedAt).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }) : ""}
              </span>
            ))}
          </div>
        </div>
      )}

      {checking && (
        <div className="fixed inset-0 z-40 bg-black/70 flex items-center justify-center">
          <Loader2 className="animate-spin text-primary" size={48} />
        </div>
      )}

      <AnimatePresence>{result && <ResultOverlay r={result} onClose={closeResult} />}</AnimatePresence>
    </div>
  );
}

function ResultOverlay({ r, onClose }: { r: ValidateResponse; onClose: () => void }) {
  const st = RESULT_STYLE[r.result];
  const Icon = st.icon;
  useEffect(() => {
    const t = setTimeout(onClose, r.result === "ok" ? 4500 : 9000);
    return () => clearTimeout(t);
  }, [r, onClose]);
  const o = r.order;
  return (
    <motion.div
      initial={{ opacity: 0, scale: 1.04 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18 }}
      className={`fixed inset-0 z-50 ${st.bg} text-white flex flex-col`}
      onClick={onClose}
      role="alertdialog"
    >
      <div className="flex-1 flex flex-col items-center justify-center text-center px-6">
        <motion.div initial={{ scale: 0.4 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 300, damping: 15 }}>
          <Icon size={110} strokeWidth={1.5} />
        </motion.div>
        <h2 className="text-4xl md:text-6xl font-black tracking-tight mt-4">{st.title}</h2>
        {!o && r.result === "invalido" && <p className="text-white/85 mt-2">{r.message}</p>}

        {o && (
          <div className="mt-8 w-full max-w-md bg-black/25 border border-white/25 p-5 text-left space-y-3">
            <div>
              <p className="text-[10px] uppercase tracking-[0.3em] text-white/60">Nome</p>
              <p className="text-2xl font-bold leading-tight">{o.name}</p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <p className="text-[10px] uppercase tracking-[0.3em] text-white/60">CPF</p>
                <p className="font-semibold">{o.cpf}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-[0.3em] text-white/60">Nascimento</p>
                <p className="font-semibold">
                  {fmtBirth(o.birthDate)} {o.age !== null && <span className="text-white/70">({o.age} anos)</span>}
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-[0.3em] text-white/60">Ingresso</p>
                <p className="font-semibold">{o.ticketName}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-[0.3em] text-white/60">Identificação</p>
                <p className="font-mono font-semibold">{o.code}</p>
              </div>
            </div>
            {r.result === "usado" && o.usedAt && (
              <p className="text-sm bg-black/30 px-3 py-2">
                Entrada registrada em <strong>{fmtDateTime(o.usedAt)}</strong>
                {o.usedBy ? <> por <strong>{o.usedBy}</strong></> : null}
              </p>
            )}
            {r.result === "ok" && <p className="text-sm text-white/80">Confira o documento com foto antes de liberar.</p>}
          </div>
        )}
      </div>
      <button className="m-5 py-5 bg-black/30 border border-white/30 uppercase tracking-[0.3em] text-sm font-bold">Próximo</button>
    </motion.div>
  );
}

function Scanner({ paused, onCode }: { paused: boolean; onCode: (code: string) => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const last = useRef<{ code: string; at: number }>({ code: "", at: 0 });
  const pausedRef = useRef(paused);
  const [state, setState] = useState<"idle" | "starting" | "on" | "denied" | "error">("idle");
  const [torch, setTorch] = useState<{ supported: boolean; on: boolean }>({ supported: false, on: false });
  const [manual, setManual] = useState("");

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  const stop = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }, []);

  const start = useCallback(async () => {
    setState("starting");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      streamRef.current = stream;
      const v = videoRef.current!;
      v.srcObject = stream;
      await v.play();
      const track = stream.getVideoTracks()[0];
      const caps = (track.getCapabilities?.() ?? {}) as any;
      setTorch({ supported: !!caps.torch, on: false });
      setState("on");
    } catch (e: any) {
      setState(e?.name === "NotAllowedError" ? "denied" : "error");
    }
  }, []);

  useEffect(() => {
    start();
    return stop;
  }, [start, stop]);

  useEffect(() => {
    if (state !== "on") return;
    let raf = 0;
    let lastScan = 0;
    const loop = (t: number) => {
      raf = requestAnimationFrame(loop);
      if (pausedRef.current || t - lastScan < 120) return;
      lastScan = t;
      const v = videoRef.current;
      const c = canvasRef.current;
      if (!v || !c || v.readyState < 2) return;
      const scale = Math.min(1, 640 / v.videoWidth);
      const w = Math.floor(v.videoWidth * scale);
      const h = Math.floor(v.videoHeight * scale);
      if (!w || !h) return;
      c.width = w;
      c.height = h;
      const ctx = c.getContext("2d", { willReadFrequently: true });
      if (!ctx) return;
      ctx.drawImage(v, 0, 0, w, h);
      const img = ctx.getImageData(0, 0, w, h);
      const qr = jsQR(img.data, w, h, { inversionAttempts: "attemptBoth" });
      if (qr?.data) {
        const now = Date.now();
        if (qr.data === last.current.code && now - last.current.at < 5000) return;
        last.current = { code: qr.data, at: now };
        onCode(qr.data);
      }
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [state, onCode]);

  async function toggleTorch() {
    const track = streamRef.current?.getVideoTracks()[0];
    if (!track) return;
    try {
      await track.applyConstraints({ advanced: [{ torch: !torch.on } as any] });
      setTorch((t) => ({ ...t, on: !t.on }));
    } catch {
      setTorch({ supported: false, on: false });
    }
  }

  return (
    <div className="flex-1 flex flex-col">
      <div className="relative flex-1 min-h-[52vh] bg-black overflow-hidden">
        <video ref={videoRef} playsInline muted className="absolute inset-0 w-full h-full object-cover" />
        <canvas ref={canvasRef} className="hidden" />

        {state === "on" && (
          <>
            <div className="absolute inset-0 bg-black/40 [mask:radial-gradient(circle_at_center,transparent_34%,black_35%)]" />
            <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[68vw] max-w-[320px] aspect-square">
              {["top-0 left-0 border-t-4 border-l-4", "top-0 right-0 border-t-4 border-r-4", "bottom-0 left-0 border-b-4 border-l-4", "bottom-0 right-0 border-b-4 border-r-4"].map((c) => (
                <span key={c} className={`absolute w-10 h-10 border-primary ${c}`} />
              ))}
              <motion.span
                className="absolute left-2 right-2 h-0.5 bg-primary shadow-[0_0_12px_#CBA54E]"
                animate={{ top: ["8%", "92%", "8%"] }}
                transition={{ repeat: Infinity, duration: 2.4, ease: "easeInOut" }}
              />
            </div>
            <p className="absolute bottom-4 left-0 right-0 text-center text-xs uppercase tracking-[0.3em] text-white/70">
              Aponte para o QR Code do ingresso
            </p>
            {torch.supported && (
              <button
                onClick={toggleTorch}
                className={`absolute top-4 right-4 p-3 border ${torch.on ? "bg-primary text-black border-primary" : "bg-black/50 text-white border-white/30"}`}
                aria-label="Lanterna"
              >
                {torch.on ? <FlashlightOff size={20} /> : <Flashlight size={20} />}
              </button>
            )}
          </>
        )}

        {state !== "on" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-8 gap-4">
            {state === "starting" ? (
              <Loader2 className="animate-spin text-primary" size={36} />
            ) : (
              <>
                <Camera className="text-primary" size={40} />
                <p className="text-foreground/70 text-sm max-w-xs">
                  {state === "denied"
                    ? "Permita o uso da câmera nas configurações do navegador para ler os QR Codes."
                    : "Não foi possível abrir a câmera. Use a busca manual ou tente novamente."}
                </p>
                <button onClick={start} className="inline-flex items-center gap-2 border border-primary/50 text-primary px-5 py-3 text-xs uppercase tracking-[0.25em]">
                  <RefreshCw size={14} /> Tentar novamente
                </button>
              </>
            )}
          </div>
        )}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (manual.trim()) onCode(manual.trim());
          setManual("");
        }}
        className="flex gap-2 p-3 border-t border-white/10 bg-[#0b0b0b]"
      >
        <input
          value={manual}
          onChange={(e) => setManual(e.target.value)}
          placeholder="Leitor USB ou colar código do QR"
          className="mix-input py-3 text-sm"
          autoCapitalize="none"
        />
        <button className="px-4 bg-primary text-black text-xs font-bold uppercase tracking-widest">OK</button>
      </form>
    </div>
  );
}

function ManualSearch({ token, onCheckIn }: { token: string; onCheckIn: (orderId: string) => void }) {
  const [q, setQ] = useState("");
  const [items, setItems] = useState<PortariaOrder[] | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (q.trim().length < 3) {
      setItems(null);
      return;
    }
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      setBusy(true);
      try {
        setItems(await api<PortariaOrder[]>(`/portaria/buscar?q=${encodeURIComponent(q.trim())}`, { token, signal: ctrl.signal }));
      } catch {
        /* ignorar */
      } finally {
        setBusy(false);
      }
    }, 350);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [q, token]);

  return (
    <div className="p-4 space-y-4">
      <div className="relative">
        <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-foreground/40" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="CPF, nome ou código MIX-…"
          className="mix-input pl-11"
          autoFocus
        />
        {busy && <Loader2 size={16} className="absolute right-4 top-1/2 -translate-y-1/2 animate-spin text-primary" />}
      </div>
      <p className="text-[11px] text-foreground/40">Use quando o QR Code não ler. Confira o documento com foto antes de dar entrada.</p>
      {items && items.length === 0 && <p className="text-foreground/50 text-sm py-6 text-center">Nenhum ingresso pago encontrado.</p>}
      <div className="space-y-3">
        {items?.map((o) => (
          <div key={o.id} className="border border-white/10 bg-[#0d0d0d] p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-semibold truncate">{o.name}</p>
                <p className="text-xs text-foreground/50 mt-0.5">
                  {o.cpf} · {fmtBirth(o.birthDate)} {o.age !== null ? `(${o.age})` : ""}
                </p>
                <p className="text-xs text-foreground/40 mt-0.5 font-mono">
                  {o.code} · {o.ticketName}
                </p>
              </div>
              {o.status !== "paid" ? (
                <span className="text-[10px] uppercase tracking-widest text-red-400 border border-red-400/40 px-2 py-1 shrink-0">
                  {o.status === "refunded" ? "Estornado" : "Cancelado"}
                </span>
              ) : o.usedAt ? (
                <span className="text-[10px] uppercase tracking-widest text-amber-300 border border-amber-300/40 px-2 py-1 shrink-0">
                  Entrou {new Date(o.usedAt).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
                </span>
              ) : (
                <button
                  onClick={() => onCheckIn(o.id)}
                  className="shrink-0 inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold uppercase tracking-widest px-3 py-2"
                >
                  <UserCheck size={14} /> Dar entrada
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
