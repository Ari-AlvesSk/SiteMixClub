import { useEffect, useState, type ReactNode } from "react";
import { Check, Copy, Download, KeyRound, Loader2, ShieldCheck, Smartphone, Wand2, X } from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { api, ApiError } from "@/lib/api";
import { adminPasswordRules, strongEnough, suggestPassword } from "@/lib/password";
import { Btn, Notice } from "./ui";

/** Telas de acesso do painel: segunda etapa, códigos de recuperação e troca de senha. */

function Shell({ icon, title, subtitle, children, onLogout }: { icon: ReactNode; title: string; subtitle?: ReactNode; children: ReactNode; onLogout?: () => void }) {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-lg">
        <div className="flex justify-center mb-8"><Logo size={48} /></div>
        <div className="bg-card border border-border p-6 sm:p-10">
          <div className="text-primary mb-4">{icon}</div>
          <h1 className="font-display text-3xl mb-2">{title}</h1>
          {subtitle && <div className="text-foreground/55 text-sm leading-relaxed mb-6">{subtitle}</div>}
          {children}
        </div>
        {onLogout && (
          <button onClick={onLogout} className="block mx-auto mt-6 text-foreground/40 hover:text-primary text-xs uppercase tracking-widest">
            Sair e usar outro usuário
          </button>
        )}
      </div>
    </div>
  );
}

function CodeInput({ value, onChange, recovery = false }: { value: string; onChange: (v: string) => void; recovery?: boolean }) {
  return (
    <input
      value={value}
      onChange={(e) => onChange(recovery ? e.target.value.toUpperCase().slice(0, 14) : e.target.value.replace(/\D/g, "").slice(0, 6))}
      inputMode={recovery ? "text" : "numeric"}
      autoComplete="one-time-code"
      autoFocus
      aria-label={recovery ? "Código de recuperação" : "Código de 6 dígitos"}
      placeholder={recovery ? "ABCDE-FGHJK" : "000000"}
      className="mix-input text-center font-mono text-2xl tracking-[0.35em] py-4"
    />
  );
}

/** Segunda etapa do login. */
export function MfaCodeScreen({ token, onDone, onLogout }: { token: string; onDone: (token: string, notice?: string) => void; onLogout: () => void }) {
  const [code, setCode] = useState("");
  const [recovery, setRecovery] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(value: string) {
    setBusy(true);
    setError("");
    try {
      const r = await api<{ token: string; recoveryUsed: boolean; recoveryLeft: number }>("/auth/mfa/verify", { token, body: { code: value } });
      onDone(
        r.token,
        r.recoveryUsed ? `Você entrou com um código de recuperação. Restam ${r.recoveryLeft}. Gere novos na aba Segurança.` : undefined
      );
    } catch (e) {
      setError((e as ApiError).message);
      setCode("");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Shell
      icon={<Smartphone size={28} />}
      title="Confirme que é você"
      subtitle={recovery ? "Digite um dos códigos de recuperação que você guardou. Cada um funciona uma única vez." : "Abra o aplicativo autenticador no celular e digite o código de 6 dígitos do Mix Club."}
      onLogout={onLogout}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit(code);
        }}
        className="space-y-5"
      >
        <CodeInput
          key={String(recovery)}
          value={code}
          recovery={recovery}
          onChange={(v) => {
            setCode(v);
            if (!recovery && v.length === 6 && !busy) submit(v);
          }}
        />
        {error && <Notice kind="error">{error}</Notice>}
        <Btn variant="gold" type="submit" disabled={busy || code.length < 6} className="w-full py-4">
          {busy ? <Loader2 size={15} className="animate-spin" /> : <ShieldCheck size={15} />} Entrar
        </Btn>
        <button
          type="button"
          onClick={() => {
            setRecovery(!recovery);
            setCode("");
            setError("");
          }}
          className="block mx-auto text-primary/80 hover:text-primary text-sm underline underline-offset-4"
        >
          {recovery ? "Usar o aplicativo autenticador" : "Perdi o celular: usar código de recuperação"}
        </button>
      </form>
    </Shell>
  );
}

/** Lista dos códigos de recuperação, com copiar e baixar. */
export function RecoveryCodes({ codes, onDone }: { codes: string[]; onDone: () => void }) {
  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState(false);
  const text = `Códigos de recuperação — painel Mix Club\nCada código funciona uma única vez.\n\n${codes.join("\n")}\n`;
  return (
    <div className="space-y-5">
      <Notice kind="warn">
        Guarde estes códigos <b>fora do celular</b> (impressos ou num lugar seguro). Se você perder o aparelho, eles são a forma de entrar. Eles não aparecem de novo.
      </Notice>
      <ul className="grid grid-cols-2 gap-2 font-mono text-sm sm:text-base">
        {codes.map((c) => (
          <li key={c} className="border border-white/10 bg-black/30 px-2 py-2 text-center">{c}</li>
        ))}
      </ul>
      <div className="flex flex-wrap gap-2">
        <Btn
          onClick={() => {
            navigator.clipboard?.writeText(text).then(() => setCopied(true));
          }}
        >
          {copied ? <Check size={14} /> : <Copy size={14} />} {copied ? "Copiado" : "Copiar"}
        </Btn>
        <Btn
          onClick={() => {
            const url = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
            const a = document.createElement("a");
            a.href = url;
            a.download = "codigos-recuperacao-mixclub.txt";
            a.click();
            setTimeout(() => URL.revokeObjectURL(url), 2000);
          }}
        >
          <Download size={14} /> Baixar
        </Btn>
      </div>
      <label className="flex items-center gap-3 text-sm cursor-pointer">
        <input type="checkbox" checked={saved} onChange={(e) => setSaved(e.target.checked)} className="w-5 h-5 accent-[#CBA54E]" />
        Já guardei os códigos
      </label>
      <Btn variant="gold" disabled={!saved} onClick={onDone} className="w-full py-4">Continuar</Btn>
    </div>
  );
}

/** Passo a passo para ligar o aplicativo autenticador (primeiro acesso ou troca de aparelho). */
export function MfaSetup({ token, password, onDone }: { token: string; password?: string; onDone: (token: string) => void }) {
  const [data, setData] = useState<{ secret: string; qrDataUrl: string } | null>(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<{ token: string; recoveryCodes: string[] } | null>(null);

  useEffect(() => {
    let alive = true;
    api<{ secret: string; qrDataUrl: string }>("/auth/mfa/setup", { token, body: { password } })
      .then((d) => alive && setData(d))
      .catch((e) => alive && setError((e as ApiError).message));
    return () => {
      alive = false;
    };
  }, [token, password]);

  async function confirm(value: string) {
    setBusy(true);
    setError("");
    try {
      setResult(await api("/auth/mfa/enable", { token, body: { code: value } }));
    } catch (e) {
      setError((e as ApiError).message);
      setCode("");
    } finally {
      setBusy(false);
    }
  }

  if (result) return <RecoveryCodes codes={result.recoveryCodes} onDone={() => onDone(result.token)} />;
  if (!data) return error ? <Notice kind="error">{error}</Notice> : <Loader2 className="animate-spin text-primary" />;

  return (
    <div className="space-y-6">
      <ol className="space-y-5 text-sm text-foreground/75">
        <li className="flex gap-3">
          <span className="text-primary font-semibold">1.</span>
          <span>Instale no celular o <b>Google Authenticator</b> (ou Microsoft Authenticator). É grátis.</span>
        </li>
        <li className="flex gap-3">
          <span className="text-primary font-semibold">2.</span>
          <div className="min-w-0">
            <p>No aplicativo, toque em <b>+</b> e em <b>Ler código QR</b>:</p>
            <img src={data.qrDataUrl} alt="QR Code para o aplicativo autenticador" className="w-48 h-48 mt-3 bg-white" />
            <details className="mt-3 text-xs text-foreground/50">
              <summary className="cursor-pointer hover:text-primary">Está no próprio celular? Use a chave de texto</summary>
              <code className="block mt-2 break-all select-all text-foreground/80">{data.secret.match(/.{1,4}/g)?.join(" ")}</code>
            </details>
          </div>
        </li>
        <li className="flex gap-3">
          <span className="text-primary font-semibold">3.</span>
          <span>Digite o código de 6 dígitos que aparecer:</span>
        </li>
      </ol>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          confirm(code);
        }}
        className="space-y-4"
      >
        <CodeInput value={code} onChange={setCode} />
        {error && <Notice kind="error">{error}</Notice>}
        <Btn variant="gold" type="submit" disabled={busy || code.length !== 6} className="w-full py-4">
          {busy ? <Loader2 size={15} className="animate-spin" /> : <ShieldCheck size={15} />} Ativar
        </Btn>
      </form>
    </div>
  );
}

export function MfaSetupScreen({ token, onDone, onLogout }: { token: string; onDone: (token: string) => void; onLogout: () => void }) {
  return (
    <Shell
      icon={<ShieldCheck size={28} />}
      title="Proteja o seu acesso"
      subtitle="O painel mostra dados de clientes e as vendas, por isso pede uma segunda confirmação além da senha. Você configura uma vez, em cerca de 2 minutos."
      onLogout={onLogout}
    >
      <MfaSetup token={token} onDone={onDone} />
    </Shell>
  );
}

/** Troca de senha, com as regras aparecendo enquanto digita. */
export function ChangePasswordModal({
  token,
  username,
  forced,
  onDone,
  onClose,
}: {
  token: string;
  username: string;
  forced: boolean;
  onDone: (token: string) => void;
  onClose: () => void;
}) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [next2, setNext2] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const rules = adminPasswordRules(next, username);

  return (
    <div className="fixed inset-0 z-[90] overflow-y-auto bg-black/85 backdrop-blur-sm p-4 flex">
      <form
        className="m-auto w-full max-w-md bg-[#0f0f0f] border border-primary/40 p-6 sm:p-8 space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          setError("");
          if (!strongEnough(next, username)) return setError("A nova senha ainda não cumpre as regras abaixo.");
          if (next !== next2) return setError("As senhas não conferem.");
          setBusy(true);
          try {
            const r = await api<{ token: string }>("/auth/change-password", { token, body: { currentPassword: current, newPassword: next } });
            onDone(r.token);
          } catch (ex) {
            setError((ex as ApiError).message);
          } finally {
            setBusy(false);
          }
        }}
      >
        <KeyRound className="text-primary" />
        <h2 className="font-display text-3xl">{forced ? "Crie uma senha forte" : "Alterar senha"}</h2>
        <p className="text-foreground/55 text-sm">
          {forced
            ? "A senha atual é fácil de descobrir e dá acesso ao financeiro e aos dados dos clientes. Crie outra para continuar."
            : "Depois de trocar, os outros aparelhos onde você está logado saem do painel."}
        </p>
        <input type="text" name="username" value={username} readOnly hidden autoComplete="username" />
        <div>
          <label className="mix-label" htmlFor="pwd-atual">Senha atual</label>
          <input id="pwd-atual" type="password" value={current} onChange={(e) => setCurrent(e.target.value)} className="mix-input" autoComplete="current-password" />
        </div>
        <div>
          <div className="flex items-end justify-between">
            <label className="mix-label" htmlFor="pwd-nova">Nova senha</label>
            <button
              type="button"
              onClick={() => {
                const p = suggestPassword();
                setNext(p);
                setNext2(p);
                setShow(true);
              }}
              className="text-primary text-xs inline-flex items-center gap-1.5 mb-2 hover:underline"
            >
              <Wand2 size={12} /> Sugerir
            </button>
          </div>
          <input id="pwd-nova" type={show ? "text" : "password"} value={next} maxLength={128} onChange={(e) => setNext(e.target.value)} className="mix-input" autoComplete="new-password" />
          <ul className="mt-3 space-y-1.5">
            {rules.map((r) => (
              <li key={r.label} className={`flex items-center gap-2 text-xs ${r.ok ? "text-emerald-300" : "text-foreground/45"}`}>
                {r.ok ? <Check size={13} /> : <X size={13} />} {r.label}
              </li>
            ))}
          </ul>
        </div>
        <div>
          <label className="mix-label" htmlFor="pwd-nova2">Repita a nova senha</label>
          <input id="pwd-nova2" type={show ? "text" : "password"} value={next2} maxLength={128} onChange={(e) => setNext2(e.target.value)} className="mix-input" autoComplete="new-password" />
        </div>
        <label className="flex items-center gap-2 text-xs text-foreground/55 cursor-pointer">
          <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} className="accent-[#CBA54E]" /> Mostrar a nova senha
        </label>
        {error && <Notice kind="error">{error}</Notice>}
        <div className="flex gap-3 pt-2">
          <Btn variant="gold" type="submit" disabled={busy || !current} className="flex-1 py-4">
            {busy ? <Loader2 size={14} className="animate-spin" /> : "Salvar nova senha"}
          </Btn>
          {!forced && <Btn variant="ghost" type="button" onClick={onClose}>Cancelar</Btn>}
        </div>
      </form>
    </div>
  );
}
