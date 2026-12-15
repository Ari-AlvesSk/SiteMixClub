import { useCallback, useEffect, useState } from "react";
import { Link } from "wouter";
import { Loader2, UserPlus, KeyRound, Trash2, ScanLine, ShieldCheck, Power, Smartphone, Wand2 } from "lucide-react";
import { api, ApiError, adminToken, fmtDateTime } from "@/lib/api";
import { strongEnough, suggestPassword } from "@/lib/password";
import { Btn, Card, Field, Notice } from "./ui";

interface StaffUser {
  id: string;
  username: string;
  displayName: string | null;
  role: "admin" | "portaria";
  active: boolean;
  mfaEnabled: boolean;
  lastLoginAt: string | null;
}

export default function TeamTab({ currentUserId }: { currentUserId: string | null }) {
  const [users, setUsers] = useState<StaffUser[] | null>(null);
  const [msg, setMsg] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [form, setForm] = useState({ username: "", displayName: "", password: "", role: "portaria" as "admin" | "portaria" });
  const [busy, setBusy] = useState(false);
  const passwordOk = form.role === "admin" ? strongEnough(form.password, form.username) : form.password.length >= 8;

  const load = useCallback(() => {
    api<StaffUser[]>("/admin/users", { token: adminToken() })
      .then(setUsers)
      .catch((e) => setMsg({ kind: "error", text: (e as ApiError).message }));
  }, []);
  useEffect(load, [load]);

  async function call(fn: () => Promise<unknown>, ok: string) {
    setMsg(null);
    try {
      await fn();
      setMsg({ kind: "ok", text: ok });
      load();
    } catch (e) {
      setMsg({ kind: "error", text: (e as ApiError).message });
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-4xl text-foreground">Equipe e portaria</h2>
          <p className="text-foreground/45 text-sm mt-1">
            Usuários de <b>portaria</b> só conseguem ler QR Codes. Usuários <b>admin</b> acessam todo o painel, com senha forte e verificação em duas etapas.
          </p>
        </div>
        <Link href="/portaria" className="inline-flex items-center gap-2 border border-primary/40 text-primary hover:bg-primary/10 px-4 py-2.5 text-[11px] uppercase tracking-[0.2em]">
          <ScanLine size={14} /> Abrir portaria
        </Link>
      </div>

      {msg && <Notice kind={msg.kind}>{msg.text}</Notice>}

      <Card title="Novo usuário">
        <form
          className="grid md:grid-cols-[1fr_1fr_1fr_auto_auto] gap-4 items-end"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            await call(() => api("/admin/users", { token: adminToken(), body: form }), `Usuário ${form.username} criado.`);
            setForm({ username: "", displayName: "", password: "", role: "portaria" });
            setBusy(false);
          }}
        >
          <Field label="Usuário (login)">
            <input value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value.toLowerCase() })} className="mix-input text-sm" placeholder="porteiro1" autoComplete="off" />
          </Field>
          <Field label="Nome que aparece">
            <input value={form.displayName} onChange={(e) => setForm({ ...form, displayName: e.target.value })} className="mix-input text-sm" placeholder="João" />
          </Field>
          <Field label={form.role === "admin" ? "Senha (mín. 12, forte)" : "Senha (mín. 8)"}>
            <input value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} type="text" className="mix-input text-sm font-mono" autoComplete="new-password" />
          </Field>
          <Field label="Acesso">
            <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as any })} className="mix-input text-sm [color-scheme:dark]">
              <option value="portaria">Portaria</option>
              <option value="admin">Admin</option>
            </select>
          </Field>
          <Btn variant="gold" type="submit" disabled={busy || !form.username || !passwordOk} className="py-3.5">
            {busy ? <Loader2 size={14} className="animate-spin" /> : <UserPlus size={14} />} Criar
          </Btn>
        </form>
        {form.role === "admin" && (
          <p className="mt-4 text-xs text-foreground/50 flex flex-wrap items-center gap-x-4 gap-y-2">
            <button type="button" onClick={() => setForm({ ...form, password: suggestPassword() })} className="text-primary inline-flex items-center gap-1.5 hover:underline">
              <Wand2 size={12} /> Sugerir senha forte
            </button>
            12 caracteres ou mais, misturando letras maiúsculas, minúsculas, números ou símbolos. No primeiro acesso a pessoa ativa a segunda etapa no celular.
          </p>
        )}
      </Card>

      <Card title="Usuários">
        {!users ? (
          <Loader2 className="animate-spin text-primary" />
        ) : (
          <div className="divide-y divide-white/5">
            {users.map((u) => (
              <div key={u.id} className={`flex flex-wrap items-center justify-between gap-4 py-4 ${u.active ? "" : "opacity-50"}`}>
                <div className="flex items-center gap-4 min-w-0">
                  <div className={`w-10 h-10 border flex items-center justify-center ${u.role === "admin" ? "border-primary/60 text-primary" : "border-white/20 text-foreground/60"}`}>
                    {u.role === "admin" ? <ShieldCheck size={17} /> : <ScanLine size={17} />}
                  </div>
                  <div className="min-w-0">
                    <p className="text-foreground">
                      {u.displayName || u.username} <span className="text-foreground/40 text-xs font-mono">@{u.username}</span>
                      {u.id === currentUserId && <span className="ml-2 text-[10px] uppercase tracking-widest text-primary">você</span>}
                    </p>
                    <p className="text-[11px] text-foreground/40">
                      {u.role === "admin" ? `Admin · duas etapas ${u.mfaEnabled ? "ativadas" : "pendentes"}` : "Portaria"} · último acesso {fmtDateTime(u.lastLoginAt)}
                      {!u.active && " · desativado"}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {u.id !== currentUserId && (
                    <>
                      <Btn
                        variant="ghost"
                        onClick={() => {
                          const rule = u.role === "admin" ? "mínimo 12 caracteres, misturando maiúsculas, minúsculas, números ou símbolos" : "mínimo 8 caracteres";
                          const pwd = window.prompt(`Nova senha para ${u.username} (${rule}):`, u.role === "admin" ? suggestPassword() : "");
                          if (pwd)
                            call(
                              () => api(`/admin/users/${u.id}`, { method: "PATCH", token: adminToken(), body: { password: pwd } }),
                              u.role === "admin" ? "Senha alterada. A pessoa vai criar a própria senha no próximo acesso." : "Senha alterada."
                            );
                        }}
                      >
                        <KeyRound size={13} /> Senha
                      </Btn>
                      {u.role === "admin" && u.mfaEnabled && (
                        <Btn
                          variant="ghost"
                          onClick={() => {
                            if (window.confirm(`Zerar a verificação em duas etapas de ${u.username}? Use quando a pessoa perdeu o celular. Ela configura de novo no próximo acesso.`))
                              call(() => api(`/admin/users/${u.id}/reset-mfa`, { token: adminToken(), body: {} }), "Segunda etapa zerada.");
                          }}
                        >
                          <Smartphone size={13} /> Perdeu o celular
                        </Btn>
                      )}
                      <Btn
                        variant="ghost"
                        onClick={() =>
                          call(
                            () => api(`/admin/users/${u.id}`, { method: "PATCH", token: adminToken(), body: { active: !u.active } }),
                            u.active ? "Usuário desativado (perde o acesso na hora)." : "Usuário reativado."
                          )
                        }
                      >
                        <Power size={13} /> {u.active ? "Desativar" : "Ativar"}
                      </Btn>
                      <Btn
                        variant="danger"
                        onClick={() => {
                          if (window.confirm(`Excluir o usuário ${u.username}?`))
                            call(() => api(`/admin/users/${u.id}`, { method: "DELETE", token: adminToken() }), "Usuário excluído.");
                        }}
                        aria-label={`Excluir ${u.username}`}
                      >
                        <Trash2 size={13} />
                      </Btn>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
