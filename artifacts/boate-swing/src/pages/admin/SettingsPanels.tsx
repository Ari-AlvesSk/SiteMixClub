import { useEffect, useState } from "react";
import { Loader2, Copy, Check, PlugZap, Save, Send, Eye, EyeOff, ExternalLink } from "lucide-react";
import { api, ApiError, adminToken } from "@/lib/api";
import { Btn, Card, Field, Notice } from "./ui";

export interface PublicSettings {
  mpAccessTokenSet: boolean;
  mpAccessTokenHint: string;
  mpMode: "none" | "teste" | "producao";
  mpPublicKey: string;
  mpWebhookSecretSet: boolean;
  salesEnabled: boolean;
  smtpHost: string;
  smtpPort: number;
  smtpSecure: boolean;
  smtpUser: string;
  smtpPassSet: boolean;
  mailFromName: string;
  mailFromEmail: string;
  siteUrl: string;
  apiUrl: string;
  effectiveApiUrl: string;
  effectiveSiteUrl: string;
  webhookUrl: string;
}

function useSettings() {
  const [s, setS] = useState<PublicSettings | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    api<PublicSettings>("/admin/settings", { token: adminToken() })
      .then(setS)
      .catch((e) => setError((e as ApiError).message));
  }, []);
  const save = async (patch: Record<string, unknown>) => {
    const next = await api<PublicSettings>("/admin/settings", { method: "PUT", token: adminToken(), body: patch });
    setS(next);
    return next;
  };
  return { s, error, save };
}

function CopyBox({ value }: { value: string }) {
  const [ok, setOk] = useState(false);
  return (
    <div className="flex">
      <input readOnly value={value} className="mix-input py-2.5 text-xs font-mono" onFocus={(e) => e.target.select()} />
      <button
        type="button"
        onClick={() => {
          navigator.clipboard?.writeText(value);
          setOk(true);
          setTimeout(() => setOk(false), 1500);
        }}
        className="px-4 border border-l-0 border-white/10 text-primary hover:bg-primary/10"
        aria-label="Copiar"
      >
        {ok ? <Check size={15} /> : <Copy size={15} />}
      </button>
    </div>
  );
}

function SecretInput({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input
        type={show ? "text" : "password"}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="mix-input pr-11 font-mono text-sm"
        autoComplete="off"
        spellCheck={false}
      />
      <button type="button" onClick={() => setShow(!show)} className="absolute right-3 top-1/2 -translate-y-1/2 text-foreground/40 hover:text-primary" aria-label={show ? "Ocultar" : "Mostrar"}>
        {show ? <EyeOff size={16} /> : <Eye size={16} />}
      </button>
    </div>
  );
}

// ─── Mercado Pago ───────────────────────────────────────────────────────────
export function MercadoPagoSettings() {
  const { s, error, save } = useSettings();
  const [token, setToken] = useState("");
  const [secret, setSecret] = useState("");
  const [publicKey, setPublicKey] = useState("");
  const [siteUrl, setSiteUrl] = useState("");
  const [apiUrl, setApiUrl] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  useEffect(() => {
    if (!s) return;
    setPublicKey(s.mpPublicKey);
    setSiteUrl(s.siteUrl);
    setApiUrl(s.apiUrl);
  }, [s]);

  if (error) return <Notice kind="error">{error}</Notice>;
  if (!s) return <Loader2 className="animate-spin text-primary" />;

  async function run(action: string, fn: () => Promise<string>) {
    setBusy(action);
    setMsg(null);
    try {
      setMsg({ kind: "ok", text: await fn() });
    } catch (e) {
      setMsg({ kind: "error", text: (e as ApiError).message });
    } finally {
      setBusy(null);
    }
  }

  const modeLabel = { none: "Não configurado", teste: "Modo TESTE (sandbox)", producao: "PRODUÇÃO — recebendo de verdade" }[s.mpMode];
  const modeCls = { none: "text-foreground/50 border-white/20", teste: "text-amber-200 border-amber-300/40", producao: "text-emerald-300 border-emerald-400/40" }[s.mpMode];

  return (
    <div className="space-y-6">
      {msg && <Notice kind={msg.kind}>{msg.text}</Notice>}

      <Card
        title="Credencial do Mercado Pago"
        subtitle="É só isso que falta para começar a vender: cole o Access Token da sua conta Mercado Pago. Ele fica guardado no servidor e nunca é mostrado de novo."
        actions={<span className={`border px-3 py-1.5 text-[10px] uppercase tracking-widest ${modeCls}`}>{modeLabel}</span>}
      >
        <div className="grid lg:grid-cols-[1.2fr_1fr] gap-8">
          <div className="space-y-5">
            <Field
              label="Access Token"
              hint={s.mpAccessTokenSet ? `Token atual: ${s.mpAccessTokenHint}. Para trocar, cole um novo.` : "Começa com APP_USR- (produção) ou TEST- (testes)."}
            >
              <SecretInput value={token} onChange={setToken} placeholder={s.mpAccessTokenSet ? "•••••••• (já configurado)" : "APP_USR-0000000000000000-000000-..."} />
            </Field>
            <Field label="Public Key (opcional)" hint="Não é obrigatória para o Checkout Pro. Guarde aqui só para referência.">
              <input value={publicKey} onChange={(e) => setPublicKey(e.target.value)} className="mix-input font-mono text-sm" placeholder="APP_USR-xxxxxxxx-xxxx-..." />
            </Field>
            <Field label="Assinatura secreta do webhook (recomendado)" hint={s.mpWebhookSecretSet ? "Configurada. Cole uma nova para trocar." : "Aumenta a segurança das notificações de pagamento."}>
              <SecretInput value={secret} onChange={setSecret} placeholder={s.mpWebhookSecretSet ? "•••••••• (já configurada)" : "Cole a assinatura secreta"} />
            </Field>

            <label className="flex items-center justify-between gap-4 border border-white/10 px-4 py-3">
              <span>
                <span className="block text-sm">Venda online ativa</span>
                <span className="block text-[11px] text-foreground/40">Desligue para pausar as vendas no site (o botão vira WhatsApp).</span>
              </span>
              <input
                type="checkbox"
                checked={s.salesEnabled}
                onChange={(e) => run("sales", async () => {
                  await save({ salesEnabled: e.target.checked });
                  return e.target.checked ? "Vendas online ativadas." : "Vendas online pausadas.";
                })}
                className="w-5 h-5 accent-[#CBA54E]"
              />
            </label>

            <div className="flex flex-wrap gap-3">
              <Btn
                variant="gold"
                disabled={!!busy}
                onClick={() =>
                  run("save", async () => {
                    const patch: Record<string, unknown> = { mpPublicKey: publicKey };
                    if (token.trim()) patch.mpAccessToken = token.trim();
                    if (secret.trim()) patch.mpWebhookSecret = secret.trim();
                    await save(patch);
                    setToken("");
                    setSecret("");
                    return "Credenciais salvas. Agora clique em “Testar conexão”.";
                  })
                }
              >
                {busy === "save" ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />} Salvar
              </Btn>
              <Btn
                variant="outline"
                disabled={!!busy || !s.mpAccessTokenSet}
                onClick={() =>
                  run("test", async () => {
                    const r = await api<{ account: { nickname: string; email: string | null; id: number }; sandbox: boolean }>("/admin/settings/test-mp", {
                      method: "POST",
                      token: adminToken(),
                      body: {},
                    });
                    return `Conectado à conta ${r.account.nickname}${r.account.email ? ` (${r.account.email})` : ""}${r.sandbox ? " — modo teste" : ""}.`;
                  })
                }
              >
                {busy === "test" ? <Loader2 size={14} className="animate-spin" /> : <PlugZap size={14} />} Testar conexão
              </Btn>
              {s.mpAccessTokenSet && (
                <Btn
                  variant="danger"
                  disabled={!!busy}
                  onClick={() => {
                    if (!window.confirm("Remover o token? As vendas online param até você colar outro.")) return;
                    run("clear", async () => {
                      await save({ mpAccessTokenClear: true });
                      return "Token removido.";
                    });
                  }}
                >
                  Remover token
                </Btn>
              )}
            </div>
          </div>

          <div className="border border-primary/20 bg-primary/[0.03] p-5 text-sm text-foreground/70 space-y-3">
            <p className="text-[10px] uppercase tracking-[0.3em] text-primary">Onde pegar o token</p>
            <ol className="list-decimal pl-5 space-y-2 leading-relaxed">
              <li>
                Entre no{" "}
                <a href="https://www.mercadopago.com.br/developers/panel/app" target="_blank" rel="noopener noreferrer" className="text-primary underline inline-flex items-center gap-1">
                  painel de desenvolvedores <ExternalLink size={11} />
                </a>{" "}
                com a conta Mercado Pago que vai receber o dinheiro.
              </li>
              <li>Crie uma aplicação (tipo “Pagamentos online”, produto Checkout Pro).</li>
              <li>Abra <b>Credenciais de produção</b> e copie o <b>Access Token</b> (APP_USR-…).</li>
              <li>Cole ao lado, clique em <b>Salvar</b> e depois em <b>Testar conexão</b>.</li>
              <li>
                Opcional: em <b>Webhooks</b> da aplicação, cole a URL de notificação abaixo, marque o evento <b>Pagamentos</b> e copie a <b>assinatura secreta</b> para o campo ao lado.
              </li>
            </ol>
            <p className="text-[11px] text-foreground/45">Para testar sem cobrar ninguém, use primeiro as credenciais de teste (TEST-…).</p>
          </div>
        </div>
      </Card>

      <Card
        title="Endereços"
        subtitle="Usados no QR Code, no botão de voltar após o pagamento e nas notificações do Mercado Pago. Se ficarem em branco, o sistema detecta sozinho."
      >
        <div className="grid md:grid-cols-2 gap-5">
          <Field label="URL do site" hint={`Em uso: ${s.effectiveSiteUrl || "—"}`}>
            <input value={siteUrl} onChange={(e) => setSiteUrl(e.target.value)} className="mix-input text-sm" placeholder="https://www.seusite.com.br" />
          </Field>
          <Field label="URL da API (servidor)" hint={`Em uso: ${s.effectiveApiUrl || "—"}`}>
            <input value={apiUrl} onChange={(e) => setApiUrl(e.target.value)} className="mix-input text-sm" placeholder="https://sitemixclub-ofgk.onrender.com" />
          </Field>
          <div className="md:col-span-2">
            <Field label="URL de notificação (webhook) — copie para o Mercado Pago">
              <CopyBox value={s.webhookUrl} />
            </Field>
          </div>
        </div>
        <div className="mt-5">
          <Btn
            variant="outline"
            disabled={!!busy}
            onClick={() =>
              run("urls", async () => {
                await save({ siteUrl, apiUrl });
                return "Endereços salvos.";
              })
            }
          >
            {busy === "urls" ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />} Salvar endereços
          </Btn>
        </div>
      </Card>
    </div>
  );
}

// ─── E-mail (SMTP) ──────────────────────────────────────────────────────────
const PRESETS = [
  { name: "Gmail", host: "smtp.gmail.com", port: 465, secure: true, tip: "Use uma “senha de app” do Google (Conta Google → Segurança → Verificação em duas etapas → Senhas de app)." },
  { name: "Outlook / Hotmail", host: "smtp-mail.outlook.com", port: 587, secure: false, tip: "Use o e-mail e a senha da conta (ou senha de app, se tiver verificação em duas etapas)." },
];

export function EmailSettings() {
  const { s, error, save } = useSettings();
  const [host, setHost] = useState("");
  const [port, setPort] = useState(465);
  const [secure, setSecure] = useState(true);
  const [user, setUser] = useState("");
  const [pass, setPass] = useState("");
  const [fromName, setFromName] = useState("");
  const [fromEmail, setFromEmail] = useState("");
  const [testTo, setTestTo] = useState("");
  const [tip, setTip] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  useEffect(() => {
    if (!s) return;
    setHost(s.smtpHost);
    setPort(s.smtpPort || 465);
    setSecure(s.smtpSecure);
    setUser(s.smtpUser);
    setFromName(s.mailFromName);
    setFromEmail(s.mailFromEmail);
  }, [s]);

  if (error) return <Notice kind="error">{error}</Notice>;
  if (!s) return <Loader2 className="animate-spin text-primary" />;

  const configured = !!(s.smtpHost && s.smtpUser && s.smtpPassSet);

  async function run(action: string, fn: () => Promise<string>) {
    setBusy(action);
    setMsg(null);
    try {
      setMsg({ kind: "ok", text: await fn() });
    } catch (e) {
      setMsg({ kind: "error", text: (e as ApiError).message });
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-6">
      {msg && <Notice kind={msg.kind}>{msg.text}</Notice>}
      {!configured && (
        <Notice kind="warn">
          Sem o e-mail configurado o ingresso continua funcionando: ele aparece na tela logo após o pagamento (com QR Code para baixar). Configure abaixo para também enviar por e-mail.
        </Notice>
      )}
      <Card
        title="Conta que envia os ingressos"
        subtitle="Pode ser um Gmail da casa ou o e-mail do seu domínio. Os ingressos saem com o nome e e-mail de remetente definidos aqui."
        actions={
          <span className={`border px-3 py-1.5 text-[10px] uppercase tracking-widest ${configured ? "text-emerald-300 border-emerald-400/40" : "text-foreground/50 border-white/20"}`}>
            {configured ? "Configurado" : "Não configurado"}
          </span>
        }
      >
        <div className="flex flex-wrap gap-2 mb-6">
          <span className="text-[10px] uppercase tracking-[0.3em] text-foreground/40 self-center mr-2">Atalhos:</span>
          {PRESETS.map((p) => (
            <Btn
              key={p.name}
              variant="ghost"
              onClick={() => {
                setHost(p.host);
                setPort(p.port);
                setSecure(p.secure);
                setTip(p.tip);
              }}
            >
              {p.name}
            </Btn>
          ))}
        </div>
        {tip && <div className="mb-6"><Notice kind="info">{tip}</Notice></div>}

        <div className="grid md:grid-cols-[2fr_1fr_1fr] gap-5">
          <Field label="Servidor SMTP">
            <input value={host} onChange={(e) => setHost(e.target.value)} className="mix-input text-sm" placeholder="smtp.seuprovedor.com" />
          </Field>
          <Field label="Porta">
            <input
              type="number"
              value={port}
              onChange={(e) => {
                const v = Number(e.target.value);
                setPort(v);
                if (v === 465) setSecure(true);
                if (v === 587 || v === 25) setSecure(false);
              }}
              className="mix-input text-sm"
            />
          </Field>
          <Field label="Conexão">
            <select value={secure ? "ssl" : "tls"} onChange={(e) => setSecure(e.target.value === "ssl")} className="mix-input text-sm [color-scheme:dark]">
              <option value="ssl">SSL (465)</option>
              <option value="tls">STARTTLS (587)</option>
            </select>
          </Field>
          <Field label="Usuário (e-mail de login)">
            <input value={user} onChange={(e) => setUser(e.target.value)} className="mix-input text-sm" placeholder="ingressos@seudominio.com" autoComplete="off" />
          </Field>
          <div className="md:col-span-2">
            <Field label="Senha" hint={s.smtpPassSet ? "Já configurada. Preencha só para trocar." : undefined}>
              <SecretInput value={pass} onChange={setPass} placeholder={s.smtpPassSet ? "•••••••• (já configurada)" : "Senha ou senha de app"} />
            </Field>
          </div>
          <Field label="Nome do remetente">
            <input value={fromName} onChange={(e) => setFromName(e.target.value)} className="mix-input text-sm" placeholder="Mix Club" />
          </Field>
          <div className="md:col-span-2">
            <Field label="E-mail do remetente" hint="Em branco = usa o usuário acima. No Gmail, precisa ser o mesmo e-mail.">
              <input value={fromEmail} onChange={(e) => setFromEmail(e.target.value)} className="mix-input text-sm" placeholder="ingressos@seudominio.com" />
            </Field>
          </div>
        </div>

        <div className="flex flex-wrap gap-3 mt-6">
          <Btn
            variant="gold"
            disabled={!!busy}
            onClick={() =>
              run("save", async () => {
                const patch: Record<string, unknown> = { smtpHost: host, smtpPort: port, smtpSecure: secure, smtpUser: user, mailFromName: fromName, mailFromEmail: fromEmail };
                if (pass) patch.smtpPass = pass;
                await save(patch);
                setPass("");
                return "Configuração de e-mail salva. Envie um teste para conferir.";
              })
            }
          >
            {busy === "save" ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />} Salvar
          </Btn>
        </div>
      </Card>

      <Card title="Enviar e-mail de teste">
        <div className="flex flex-col sm:flex-row gap-3">
          <input value={testTo} onChange={(e) => setTestTo(e.target.value)} placeholder="seu@email.com" className="mix-input text-sm" />
          <Btn
            variant="outline"
            disabled={!!busy || !testTo}
            onClick={() =>
              run("test", async () => {
                await api("/admin/settings/test-email", { token: adminToken(), body: { to: testTo } });
                return `E-mail de teste enviado para ${testTo}. Confira a caixa de entrada (e o spam).`;
              })
            }
          >
            {busy === "test" ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />} Enviar teste
          </Btn>
        </div>
      </Card>
    </div>
  );
}
