import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, Loader2, LogOut, RefreshCw, Smartphone, X } from "lucide-react";
import { api, ApiError, adminToken, fmtDateTime } from "@/lib/api";
import { Btn, Card, Field, Notice, StatTile } from "./ui";
import { MfaSetup, RecoveryCodes } from "./Access";

interface SecurityInfo {
  recoveryCodesLeft: number;
  checks: {
    https: boolean;
    secretsEncrypted: boolean;
    webhookSigned: boolean;
    adminsWithoutMfa: string[];
    adminsWeakPassword: string[];
  };
  firewall: { blocked: number; rateLimited: number; banned: number; activeBans: number; since: string };
  logs: { at: string; action: string; detail: string | null; user: string | null; ip: string | null }[];
}

const ACTIONS: Record<string, { label: string; alert?: boolean }> = {
  login: { label: "Entrou no painel" },
  login_falhou: { label: "Tentativa de login recusada", alert: true },
  mfa_falhou: { label: "Código da segunda etapa errado", alert: true },
  mfa_bloqueado: { label: "Segunda etapa bloqueada por 15 min", alert: true },
  mfa_ativado: { label: "Ativou a segunda etapa" },
  mfa_zerado: { label: "Zerou a segunda etapa de outro admin", alert: true },
  codigos_recuperacao_novos: { label: "Gerou novos códigos de recuperação" },
  senha_alterada: { label: "Trocou a senha" },
  saiu_de_todos: { label: "Saiu dos outros aparelhos" },
  configuracao_alterada: { label: "Alterou configurações" },
  ingressos_alterados: { label: "Alterou os ingressos à venda" },
  ingresso_cancelado: { label: "Cancelou um ingresso" },
  entrada_desfeita: { label: "Desfez uma entrada" },
  extrato_exportado: { label: "Exportou o extrato" },
  usuario_criado: { label: "Criou um usuário" },
  usuario_alterado: { label: "Alterou um usuário" },
  usuario_excluido: { label: "Excluiu um usuário" },
};

export default function SecurityTab({ onNewToken }: { onNewToken: (t: string) => void }) {
  const [info, setInfo] = useState<SecurityInfo | null>(null);
  const [msg, setMsg] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [dialog, setDialog] = useState<"codes" | "device" | null>(null);

  const load = useCallback(() => {
    api<SecurityInfo>("/admin/security", { token: adminToken() })
      .then(setInfo)
      .catch((e) => setMsg({ kind: "error", text: (e as ApiError).message }));
  }, []);
  useEffect(load, [load]);

  if (!info) return msg ? <Notice kind="error">{msg.text}</Notice> : <Loader2 className="animate-spin text-primary" />;

  const { checks: c } = info;
  const items = [
    { ok: c.https, good: "Site e API usam conexão segura (HTTPS)", bad: "Algum endereço está sem HTTPS. Confira em Financeiro → Mercado Pago → Endereços." },
    {
      ok: c.adminsWithoutMfa.length === 0,
      good: "Todos os admins usam verificação em duas etapas",
      bad: `Ainda sem a segunda etapa: ${c.adminsWithoutMfa.join(", ")}. Será pedida no próximo acesso.`,
    },
    {
      ok: c.adminsWeakPassword.length === 0,
      good: "Nenhum admin com troca de senha pendente",
      bad: `Precisam criar uma senha forte no próximo acesso: ${c.adminsWeakPassword.join(", ")}.`,
    },
    {
      ok: c.secretsEncrypted,
      good: "Token do Mercado Pago e chave de e-mail criptografados no banco",
      bad: "Os segredos estão sem criptografia no banco. No Render, crie a variável SESSION_SECRET (botão Generate).",
    },
    {
      ok: c.webhookSigned,
      good: "Avisos do Mercado Pago com assinatura conferida",
      bad: "Assinatura do webhook não configurada. O pagamento já é conferido direto no Mercado Pago; a assinatura é uma camada extra (Financeiro → Mercado Pago).",
    },
    {
      ok: info.recoveryCodesLeft >= 3,
      good: `Você tem ${info.recoveryCodesLeft} códigos de recuperação`,
      bad: `Você só tem ${info.recoveryCodesLeft} código(s) de recuperação. Gere novos.`,
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-4xl text-foreground">Segurança</h2>
        <p className="text-foreground/45 text-sm mt-1">Situação das proteções, seu acesso e o registro do que acontece no painel.</p>
      </div>
      {msg && <Notice kind={msg.kind}>{msg.text}</Notice>}

      <Card title="Situação">
        <ul className="space-y-3">
          {items.map((i) => (
            <li key={i.good} className="flex gap-3 text-sm">
              {i.ok ? <CheckCircle2 size={18} className="text-emerald-400 shrink-0 mt-0.5" /> : <AlertTriangle size={18} className="text-amber-300 shrink-0 mt-0.5" />}
              <span className={i.ok ? "text-foreground/75" : "text-amber-100"}>{i.ok ? i.good : i.bad}</span>
            </li>
          ))}
        </ul>
      </Card>

      <Card title="Seu acesso">
        <div className="flex flex-wrap gap-2">
          <Btn onClick={() => setDialog("codes")}><RefreshCw size={14} /> Novos códigos de recuperação</Btn>
          <Btn onClick={() => setDialog("device")}><Smartphone size={14} /> Trocar de celular</Btn>
          <Btn
            onClick={async () => {
              try {
                const r = await api<{ token: string }>("/auth/logout-all", { token: adminToken(), body: {} });
                onNewToken(r.token);
                setMsg({ kind: "ok", text: "Pronto: só este aparelho continua conectado ao seu usuário." });
                setTimeout(load, 400);
              } catch (e) {
                setMsg({ kind: "error", text: (e as ApiError).message });
              }
            }}
          >
            <LogOut size={14} /> Sair dos outros aparelhos
          </Btn>
        </div>
      </Card>

      <div>
        <p className="mix-label">Firewall da API · desde {fmtDateTime(info.firewall.since)}</p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <StatTile label="Ataques barrados" value={info.firewall.blocked} hint="Varreduras e dados maliciosos" />
          <StatTile label="Excesso de acessos" value={info.firewall.rateLimited} hint="Requisições acima do limite" />
          <StatTile label="IPs bloqueados agora" value={info.firewall.activeBans} hint="Bloqueio de 1 hora" />
        </div>
      </div>

      <Card title="Atividades recentes" subtitle="As 60 mais recentes. Os registros ficam guardados por 180 dias.">
        {info.logs.length === 0 ? (
          <p className="text-foreground/40 text-sm">Nada registrado ainda.</p>
        ) : (
          <ul className="divide-y divide-white/5">
            {info.logs.map((l, i) => {
              const a = ACTIONS[l.action] ?? { label: l.action };
              return (
                <li key={i} className="py-3 flex flex-col sm:flex-row sm:items-baseline gap-x-5 gap-y-1 text-sm">
                  <span className="text-foreground/40 text-xs tabular-nums sm:w-36 shrink-0">{fmtDateTime(l.at)}</span>
                  <span className="min-w-0 flex-1 break-words">
                    <span className={a.alert ? "text-amber-200" : "text-foreground/85"}>{a.label}</span>
                    {l.detail && <span className="text-foreground/45"> · {l.detail}</span>}
                  </span>
                  <span className="text-foreground/40 text-xs shrink-0">{l.user ?? "—"} · {l.ip}</span>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      {dialog && (
        <Dialog title={dialog === "codes" ? "Novos códigos de recuperação" : "Trocar de celular"} onClose={() => setDialog(null)}>
          {dialog === "codes" ? (
            <NewCodes onDone={() => { setDialog(null); load(); }} />
          ) : (
            <NewDevice onDone={(t) => { onNewToken(t); setDialog(null); setMsg({ kind: "ok", text: "Aplicativo trocado. O código do aparelho antigo não funciona mais." }); setTimeout(load, 400); }} />
          )}
        </Dialog>
      )}
    </div>
  );
}

function Dialog({ title, children, onClose }: { title: string; children: React.ReactNode; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-[90] overflow-y-auto bg-black/85 backdrop-blur-sm p-4 flex" role="dialog" aria-modal="true" aria-label={title}>
      <div className="m-auto w-full max-w-lg bg-[#0f0f0f] border border-primary/40 p-6 sm:p-8">
        <div className="flex items-start justify-between gap-4 mb-5">
          <h3 className="font-display text-3xl">{title}</h3>
          <button onClick={onClose} aria-label="Fechar" className="text-foreground/40 hover:text-primary p-1"><X size={20} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

function NewCodes({ onDone }: { onDone: () => void }) {
  const [code, setCode] = useState("");
  const [codes, setCodes] = useState<string[] | null>(null);
  const [error, setError] = useState("");
  if (codes) return <RecoveryCodes codes={codes} onDone={onDone} />;
  return (
    <form
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setError("");
        try {
          const r = await api<{ recoveryCodes: string[] }>("/auth/mfa/recovery-codes", { token: adminToken(), body: { code } });
          setCodes(r.recoveryCodes);
        } catch (ex) {
          setError((ex as ApiError).message);
        }
      }}
    >
      <p className="text-sm text-foreground/60">Os códigos antigos deixam de funcionar. Confirme com o código atual do aplicativo:</p>
      <Field label="Código de 6 dígitos">
        <input value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))} inputMode="numeric" autoComplete="one-time-code" className="mix-input font-mono" autoFocus />
      </Field>
      {error && <Notice kind="error">{error}</Notice>}
      <Btn variant="gold" type="submit" disabled={code.length !== 6}>Gerar códigos</Btn>
    </form>
  );
}

function NewDevice({ onDone }: { onDone: (token: string) => void }) {
  const [password, setPassword] = useState("");
  const [confirmed, setConfirmed] = useState<string | null>(null);
  if (confirmed) return <MfaSetup token={adminToken()!} password={confirmed} onDone={onDone} />;
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        setConfirmed(password);
      }}
    >
      <p className="text-sm text-foreground/60">O aparelho atual continua valendo até você confirmar o novo. Primeiro, confirme a sua senha:</p>
      <Field label="Senha">
        <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" className="mix-input" autoFocus />
      </Field>
      <Btn variant="gold" type="submit" disabled={!password}>Continuar</Btn>
    </form>
  );
}
