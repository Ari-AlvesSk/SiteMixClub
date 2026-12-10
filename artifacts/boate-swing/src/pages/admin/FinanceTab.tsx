import { useCallback, useEffect, useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import {
  Download, Search, RefreshCw, Mail, X, Loader2, ChevronLeft, ChevronRight, Ban, Undo2, BarChart3, Landmark, AtSign,
} from "lucide-react";
import { api, ApiError, adminToken, brl, downloadWithToken, fmtBirth, fmtDateTime } from "@/lib/api";
import { Btn, Card, Notice, StatTile, StatusBadge } from "./ui";
import { MercadoPagoSettings, EmailSettings } from "./SettingsPanels";

interface Summary {
  gross: number;
  net: number;
  fees: number;
  paidCount: number;
  usedCount: number;
  averageTicket: number;
  pendingCount: number;
  refundedCount: number;
  refundedTotal: number;
  cancelledCount: number;
  byTicket: { name: string; count: number; total: number }[];
  byMethod: { method: string; count: number; total: number }[];
  daily: { date: string; count: number; total: number }[];
}
export interface AdminOrder {
  id: string;
  code: string;
  status: string;
  statusLabel: string;
  ticketName: string;
  amount: number;
  eventName: string;
  eventDate: string | null;
  buyer: { name: string; cpf: string; birthDate: string; email: string; phone: string | null };
  payment: {
    paymentId: string | null;
    status: string | null;
    statusDetail: string | null;
    method: string | null;
    installments: number | null;
    grossAmount: number | null;
    netAmount: number | null;
    feeAmount: number | null;
    paidAt: string | null;
    sandbox: boolean;
  };
  emailSentAt: string | null;
  emailCount: number;
  emailError: string | null;
  usedAt: string | null;
  usedBy: string | null;
  scanLog: { at: string; by: string | null; result: string }[];
  cancelledAt: string | null;
  createdAt: string;
}

function isoDay(d: Date) {
  const tz = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return tz.toISOString().slice(0, 10);
}

const PRESETS: { id: string; label: string; days: number | null }[] = [
  { id: "today", label: "Hoje", days: 0 },
  { id: "7", label: "7 dias", days: 6 },
  { id: "30", label: "30 dias", days: 29 },
  { id: "all", label: "Tudo", days: null },
];

export default function FinanceTab() {
  const [sub, setSub] = useState<"extrato" | "mp" | "email">("extrato");
  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
        <div>
          <h2 className="font-display text-4xl text-foreground">Financeiro</h2>
          <p className="text-foreground/45 text-sm mt-1">Vendas online, extrato e integração com o Mercado Pago.</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2 mb-8">
        {(
          [
            ["extrato", "Resumo e extrato", BarChart3],
            ["mp", "Mercado Pago", Landmark],
            ["email", "E-mail dos ingressos", AtSign],
          ] as const
        ).map(([id, label, Icon]) => (
          <button
            key={id}
            onClick={() => setSub(id)}
            className={`inline-flex items-center gap-2 px-4 py-2.5 text-[11px] uppercase tracking-[0.2em] border transition-colors ${
              sub === id ? "border-primary bg-primary/10 text-primary" : "border-white/10 text-foreground/50 hover:text-foreground"
            }`}
          >
            <Icon size={14} /> {label}
          </button>
        ))}
      </div>
      {sub === "extrato" && <Extrato />}
      {sub === "mp" && <MercadoPagoSettings />}
      {sub === "email" && <EmailSettings />}
    </div>
  );
}

function Extrato() {
  const [preset, setPreset] = useState("30");
  const [from, setFrom] = useState(isoDay(new Date(Date.now() - 29 * 86400000)));
  const [to, setTo] = useState(isoDay(new Date()));
  const [status, setStatus] = useState("");
  const [q, setQ] = useState("");
  const [qDebounced, setQDebounced] = useState("");
  const [page, setPage] = useState(1);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [orders, setOrders] = useState<{ items: AdminOrder[]; total: number; pageSize: number } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<AdminOrder | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setQDebounced(q), 350);
    return () => clearTimeout(t);
  }, [q]);

  const applyPreset = (id: string) => {
    setPreset(id);
    const p = PRESETS.find((x) => x.id === id)!;
    if (p.days === null) {
      setFrom("");
      setTo("");
    } else {
      setFrom(isoDay(new Date(Date.now() - p.days * 86400000)));
      setTo(isoDay(new Date()));
    }
    setPage(1);
  };

  const qs = useMemo(() => {
    const p = new URLSearchParams();
    if (from) p.set("from", from);
    if (to) p.set("to", to);
    if (status) p.set("status", status);
    if (qDebounced) p.set("q", qDebounced);
    return p;
  }, [from, to, status, qDebounced]);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const token = adminToken();
      const pageQs = new URLSearchParams(qs);
      pageQs.set("page", String(page));
      const [s, o] = await Promise.all([
        api<Summary>(`/admin/finance/summary?${qs}`, { token }),
        api<{ items: AdminOrder[]; total: number; pageSize: number }>(`/admin/orders?${pageQs}`, { token }),
      ]);
      setSummary(s);
      setOrders(o);
    } catch (e) {
      setError((e as ApiError).message);
    } finally {
      setLoading(false);
    }
  }, [qs, page]);

  useEffect(() => {
    load();
  }, [load]);

  const pages = orders ? Math.max(1, Math.ceil(orders.total / orders.pageSize)) : 1;
  const maxTicket = Math.max(1, ...(summary?.byTicket.map((t) => t.total) ?? [1]));

  return (
    <div className="space-y-6">
      {/* Filtros: uma linha acima de tudo */}
      <div className="flex flex-wrap items-end gap-3 border border-white/10 bg-[#0f0f0f] p-4">
        <div className="flex border border-white/10">
          {PRESETS.map((p) => (
            <button
              key={p.id}
              onClick={() => applyPreset(p.id)}
              className={`px-3.5 py-2.5 text-[11px] uppercase tracking-widest ${preset === p.id ? "bg-primary text-black font-bold" : "text-foreground/55 hover:text-foreground"}`}
            >
              {p.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <input type="date" value={from} onChange={(e) => { setFrom(e.target.value); setPreset("custom"); setPage(1); }} className="mix-input py-2 text-sm w-auto [color-scheme:dark]" aria-label="De" />
          <span className="text-foreground/30 text-xs">até</span>
          <input type="date" value={to} onChange={(e) => { setTo(e.target.value); setPreset("custom"); setPage(1); }} className="mix-input py-2 text-sm w-auto [color-scheme:dark]" aria-label="Até" />
        </div>
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="mix-input py-2.5 text-sm w-auto [color-scheme:dark]" aria-label="Status">
          <option value="">Todos os status</option>
          <option value="paid">Pagos</option>
          <option value="used">Pagos e já usados</option>
          <option value="pending">Aguardando pagamento</option>
          <option value="refunded">Estornados</option>
          <option value="cancelled">Cancelados</option>
        </select>
        <div className="relative flex-1 min-w-[200px]">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-foreground/35" />
          <input value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="Nome, CPF, e-mail ou código" className="mix-input py-2.5 pl-9 text-sm" />
        </div>
        <Btn variant="ghost" onClick={load} disabled={loading} aria-label="Atualizar">
          <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
        </Btn>
        <Btn
          variant="outline"
          onClick={() => downloadWithToken(`/admin/orders/export.csv?${qs}`, adminToken()!, `extrato-mixclub-${isoDay(new Date())}.csv`).catch(() => setError("Falha ao exportar"))}
        >
          <Download size={14} /> Exportar Excel (CSV)
        </Btn>
      </div>

      {error && <Notice kind="error">{error}</Notice>}

      {summary && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <StatTile accent label="Faturamento bruto" value={brl(summary.gross)} hint={`${summary.paidCount} ingresso(s) pago(s)`} />
            <StatTile label="Líquido a receber" value={brl(summary.net)} hint={`Taxas do Mercado Pago: ${brl(summary.fees)}`} />
            <StatTile label="Ticket médio" value={brl(summary.averageTicket)} />
            <StatTile
              label="Entraram na casa"
              value={`${summary.usedCount} / ${summary.paidCount}`}
              hint={summary.paidCount ? `${Math.round((summary.usedCount / summary.paidCount) * 100)}% dos pagos` : undefined}
            />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <StatTile label="Aguardando pagamento" value={summary.pendingCount} />
            <StatTile label="Estornados" value={summary.refundedCount} hint={summary.refundedTotal ? brl(summary.refundedTotal) : undefined} />
            <StatTile label="Cancelados" value={summary.cancelledCount} />
          </div>

          <div className="grid lg:grid-cols-[1.6fr_1fr] gap-6">
            <Card title="Vendas pagas por dia (R$)" subtitle="Valor bruto dos ingressos aprovados, pela data do pagamento.">
              {summary.daily.length === 0 ? (
                <p className="text-foreground/40 text-sm py-16 text-center">Nenhuma venda paga no período.</p>
              ) : (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={summary.daily} margin={{ top: 8, right: 8, bottom: 0, left: 0 }} barCategoryGap={2}>
                      <CartesianGrid vertical={false} stroke="rgba(255,255,255,0.06)" />
                      <XAxis
                        dataKey="date"
                        tickFormatter={(d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}`}
                        tick={{ fill: "rgba(255,255,255,0.45)", fontSize: 11 }}
                        axisLine={{ stroke: "rgba(255,255,255,0.15)" }}
                        tickLine={false}
                        minTickGap={12}
                      />
                      <YAxis
                        tickFormatter={(v: number) => (v >= 1000 ? `${(v / 1000).toFixed(1).replace(".", ",")} mil` : String(v))}
                        tick={{ fill: "rgba(255,255,255,0.45)", fontSize: 11 }}
                        axisLine={false}
                        tickLine={false}
                        width={52}
                      />
                      <Tooltip
                        cursor={{ fill: "rgba(203,165,78,0.08)" }}
                        contentStyle={{ background: "#141414", border: "1px solid rgba(203,165,78,0.4)", borderRadius: 0, color: "#eee", fontSize: 12 }}
                        itemStyle={{ color: "#eee" }}
                        labelFormatter={(d: string) => new Date(`${d}T12:00:00`).toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "short" })}
                        formatter={(v: number, _n, item: any) => [`${brl(v)} · ${item.payload.count} ingresso(s)`, "Vendas"]}
                      />
                      <Bar dataKey="total" fill="#CBA54E" radius={[4, 4, 0, 0]} maxBarSize={36} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </Card>

            <Card title="Por tipo de ingresso">
              {summary.byTicket.length === 0 ? (
                <p className="text-foreground/40 text-sm py-10 text-center">Sem vendas pagas.</p>
              ) : (
                <ul className="space-y-4">
                  {summary.byTicket.map((t) => (
                    <li key={t.name} title={`${t.name}: ${brl(t.total)} (${t.count})`}>
                      <div className="flex justify-between text-sm mb-1.5">
                        <span className="text-foreground/85">{t.name}</span>
                        <span className="tabular-nums text-foreground/70">
                          {brl(t.total)} <span className="text-foreground/40">· {t.count}</span>
                        </span>
                      </div>
                      <div className="h-2 bg-white/5">
                        <div className="h-full bg-[#CBA54E] rounded-r-[4px]" style={{ width: `${(t.total / maxTicket) * 100}%` }} />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
              {summary.byMethod.length > 0 && (
                <div className="mt-6 pt-5 border-t border-white/10">
                  <p className="text-[10px] uppercase tracking-[0.3em] text-foreground/40 mb-3">Formas de pagamento</p>
                  <ul className="space-y-1.5 text-sm">
                    {summary.byMethod.map((m) => (
                      <li key={m.method} className="flex justify-between">
                        <span className="text-foreground/70">{m.method}</span>
                        <span className="tabular-nums text-foreground/60">{brl(m.total)} · {m.count}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </Card>
          </div>
        </>
      )}

      <Card
        title="Extrato de vendas"
        subtitle={orders ? `${orders.total} pedido(s) no filtro atual. Clique em uma linha para ver detalhes e ações.` : undefined}
      >
        <div className="overflow-x-auto -mx-6">
          <table className="w-full text-sm min-w-[960px]">
            <thead>
              <tr className="text-left text-[10px] uppercase tracking-[0.25em] text-foreground/40 border-b border-white/10">
                <th className="px-6 py-3 font-medium">Data</th>
                <th className="px-3 py-3 font-medium">Comprador</th>
                <th className="px-3 py-3 font-medium">CPF</th>
                <th className="px-3 py-3 font-medium">Ingresso</th>
                <th className="px-3 py-3 font-medium text-right">Valor</th>
                <th className="px-3 py-3 font-medium">Pagamento</th>
                <th className="px-3 py-3 font-medium">Status</th>
                <th className="px-6 py-3 font-medium">Entrada</th>
              </tr>
            </thead>
            <tbody>
              {orders?.items.map((o) => (
                <tr
                  key={o.id}
                  onClick={() => setSelected(o)}
                  className="border-b border-white/5 hover:bg-primary/[0.05] cursor-pointer transition-colors"
                >
                  <td className="px-6 py-3 whitespace-nowrap text-foreground/60">{fmtDateTime(o.createdAt)}</td>
                  <td className="px-3 py-3">
                    <p className="text-foreground/90">{o.buyer.name}</p>
                    <p className="text-foreground/40 text-xs">{o.buyer.email}</p>
                  </td>
                  <td className="px-3 py-3 whitespace-nowrap text-foreground/70 tabular-nums">{o.buyer.cpf}</td>
                  <td className="px-3 py-3">
                    <p>{o.ticketName}</p>
                    <p className="text-foreground/40 text-xs font-mono">{o.code}</p>
                  </td>
                  <td className="px-3 py-3 text-right tabular-nums whitespace-nowrap">{brl(o.amount)}</td>
                  <td className="px-3 py-3 text-foreground/60 text-xs whitespace-nowrap">{o.payment.method ?? "—"}</td>
                  <td className="px-3 py-3"><StatusBadge status={o.status} /></td>
                  <td className="px-6 py-3 text-xs whitespace-nowrap text-foreground/60">{o.usedAt ? fmtDateTime(o.usedAt) : "—"}</td>
                </tr>
              ))}
              {orders && orders.items.length === 0 && (
                <tr>
                  <td colSpan={8} className="text-center text-foreground/40 py-14">
                    Nenhum pedido encontrado.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        {orders && pages > 1 && (
          <div className="flex items-center justify-end gap-3 pt-5">
            <Btn variant="ghost" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} aria-label="Página anterior"><ChevronLeft size={14} /></Btn>
            <span className="text-xs text-foreground/50">Página {page} de {pages}</span>
            <Btn variant="ghost" disabled={page >= pages} onClick={() => setPage((p) => p + 1)} aria-label="Próxima página"><ChevronRight size={14} /></Btn>
          </div>
        )}
      </Card>

      {selected && (
        <OrderDrawer
          order={selected}
          onClose={() => setSelected(null)}
          onChange={(o) => {
            setSelected(o);
            load();
          }}
        />
      )}
    </div>
  );
}

function OrderDrawer({ order, onClose, onChange }: { order: AdminOrder; onClose: () => void; onChange: (o: AdminOrder) => void }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [newEmail, setNewEmail] = useState(order.buyer.email);

  useEffect(() => setNewEmail(order.buyer.email), [order.buyer.email]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function act(action: string, path: string, body: unknown, ok: string, confirmText?: string) {
    if (confirmText && !window.confirm(confirmText)) return;
    setBusy(action);
    setMsg(null);
    try {
      const o = await api<AdminOrder>(path, { token: adminToken(), body });
      onChange(o);
      setMsg({ kind: "ok", text: ok });
    } catch (e) {
      setMsg({ kind: "error", text: (e as ApiError).message });
    } finally {
      setBusy(null);
    }
  }

  const row = (l: string, v: React.ReactNode) => (
    <div className="grid grid-cols-[130px_1fr] gap-3 py-2 border-b border-white/5 text-sm">
      <span className="text-foreground/40 text-[11px] uppercase tracking-widest pt-0.5">{l}</span>
      <span className="text-foreground/85 break-words">{v}</span>
    </div>
  );

  return (
    <div className="fixed inset-0 z-[80] flex justify-end bg-black/70 backdrop-blur-sm" onClick={onClose}>
      <aside className="w-full max-w-lg h-full overflow-y-auto bg-[#0e0e0e] border-l border-primary/30" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <header className="sticky top-0 bg-[#0e0e0e] border-b border-white/10 px-6 py-5 flex items-start justify-between">
          <div>
            <p className="font-mono text-primary">{order.code}</p>
            <h3 className="font-display text-3xl mt-1">{order.buyer.name}</h3>
            <div className="mt-2"><StatusBadge status={order.status} /></div>
          </div>
          <button onClick={onClose} className="p-2 text-foreground/50 hover:text-primary" aria-label="Fechar"><X size={20} /></button>
        </header>

        <div className="p-6 space-y-6">
          {msg && <Notice kind={msg.kind}>{msg.text}</Notice>}

          <div>
            <p className="text-[10px] uppercase tracking-[0.3em] text-primary mb-2">Comprador</p>
            {row("Nome", order.buyer.name)}
            {row("CPF", order.buyer.cpf)}
            {row("Nascimento", fmtBirth(order.buyer.birthDate))}
            {row("E-mail", order.buyer.email)}
            {row("Telefone", order.buyer.phone || "—")}
          </div>

          <div>
            <p className="text-[10px] uppercase tracking-[0.3em] text-primary mb-2">Pedido e pagamento</p>
            {row("Ingresso", `${order.ticketName} — ${brl(order.amount)}`)}
            {row("Evento", order.eventName)}
            {row("Criado em", fmtDateTime(order.createdAt))}
            {row("Pago em", fmtDateTime(order.payment.paidAt))}
            {row("Forma", order.payment.method ? `${order.payment.method}${order.payment.installments && order.payment.installments > 1 ? ` em ${order.payment.installments}x` : ""}` : "—")}
            {row("Líquido", order.payment.netAmount !== null ? `${brl(order.payment.netAmount)} (taxa ${brl(order.payment.feeAmount)})` : "—")}
            {row("Status MP", order.payment.status ? `${order.payment.status} (${order.payment.statusDetail ?? "—"})` : "—")}
            {row("ID MP", order.payment.paymentId ? <span className="font-mono">{order.payment.paymentId}</span> : "—")}
            {order.payment.sandbox && row("Ambiente", "Teste (sandbox)")}
          </div>

          <div>
            <p className="text-[10px] uppercase tracking-[0.3em] text-primary mb-2">Ingresso</p>
            {row("E-mail enviado", order.emailSentAt ? `${fmtDateTime(order.emailSentAt)} (${order.emailCount}x)` : "Não")}
            {order.emailError && row("Erro de e-mail", <span className="text-red-300">{order.emailError}</span>)}
            {row("Entrada", order.usedAt ? `${fmtDateTime(order.usedAt)} por ${order.usedBy ?? "—"}` : "Ainda não entrou")}
            {order.scanLog.length > 0 &&
              row(
                "Leituras",
                <ul className="space-y-1 text-xs">
                  {order.scanLog.slice().reverse().map((s, i) => (
                    <li key={i} className="text-foreground/60">
                      {fmtDateTime(s.at)} · {s.result} · {s.by ?? "—"}
                    </li>
                  ))}
                </ul>
              )}
          </div>

          <div className="space-y-3 border-t border-white/10 pt-6">
            {order.status === "paid" && (
              <div className="flex gap-2">
                <input value={newEmail} onChange={(e) => setNewEmail(e.target.value)} className="mix-input py-2.5 text-sm" aria-label="E-mail para reenvio" />
                <Btn
                  variant="gold"
                  disabled={!!busy}
                  onClick={() =>
                    act("resend", `/admin/orders/${order.id}/resend`, newEmail !== order.buyer.email ? { email: newEmail } : {}, "Ingresso reenviado por e-mail.")
                  }
                >
                  {busy === "resend" ? <Loader2 size={14} className="animate-spin" /> : <Mail size={14} />} Reenviar
                </Btn>
              </div>
            )}
            <div className="flex flex-wrap gap-2">
              <Btn variant="outline" disabled={!!busy} onClick={() => act("sync", `/admin/orders/${order.id}/sync`, {}, "Status consultado no Mercado Pago.")}>
                {busy === "sync" ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />} Consultar Mercado Pago
              </Btn>
              {order.usedAt && (
                <Btn
                  variant="ghost"
                  disabled={!!busy}
                  onClick={() => act("undo", `/admin/orders/${order.id}/undo-checkin`, {}, "Entrada desfeita: o QR volta a valer.", "Desfazer a entrada? O QR Code volta a ser válido para uma entrada.")}
                >
                  <Undo2 size={14} /> Desfazer entrada
                </Btn>
              )}
              {(order.status === "paid" || order.status === "pending") && (
                <Btn
                  variant="danger"
                  disabled={!!busy}
                  onClick={() =>
                    act(
                      "cancel",
                      `/admin/orders/${order.id}/cancel`,
                      {},
                      "Ingresso cancelado. O QR Code não vale mais.",
                      "Cancelar este ingresso? O QR Code deixa de valer na portaria. Se houve pagamento, faça o estorno também no painel do Mercado Pago."
                    )
                  }
                >
                  <Ban size={14} /> Cancelar ingresso
                </Btn>
              )}
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}
