import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { getListTicketsQueryKey } from "@workspace/api-client-react";
import { Loader2, Plus, Save, Trash2, Ticket } from "lucide-react";
import { api, ApiError, adminToken } from "@/lib/api";
import { Btn, Card, Field, Notice } from "./ui";

interface AdminTicket {
  id?: string;
  name: string;
  price: number | string;
  description: string;
  onlineSale: boolean;
  capacity: number | string | null;
  sold?: number;
}

export default function TicketsAdminTab() {
  const qc = useQueryClient();
  const [items, setItems] = useState<AdminTicket[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  const load = () =>
    api<AdminTicket[]>("/admin/tickets", { token: adminToken() })
      .then(setItems)
      .catch((e) => setMsg({ kind: "error", text: (e as ApiError).message }));
  useEffect(() => {
    load();
  }, []);

  const set = (i: number, patch: Partial<AdminTicket>) => setItems((list) => list!.map((t, j) => (j === i ? { ...t, ...patch } : t)));

  async function saveAll() {
    if (!items) return;
    setBusy(true);
    setMsg(null);
    try {
      await api("/admin/tickets", {
        method: "PUT",
        token: adminToken(),
        body: items.map((t) => ({
          id: t.id,
          name: t.name,
          price: Number(String(t.price).replace(",", ".")),
          description: t.description,
          onlineSale: t.onlineSale,
          capacity: t.capacity === "" || t.capacity === null ? null : Number(t.capacity),
        })),
      });
      qc.invalidateQueries({ queryKey: getListTicketsQueryKey() });
      setMsg({ kind: "ok", text: "Ingressos salvos." });
      load();
    } catch (e) {
      setMsg({ kind: "error", text: (e as ApiError).message });
    } finally {
      setBusy(false);
    }
  }

  if (!items) return msg ? <Notice kind="error">{msg.text}</Notice> : <Loader2 className="animate-spin text-primary" />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-4xl text-foreground">Ingressos</h2>
          <p className="text-foreground/45 text-sm mt-1">Tipos de ingresso, preços, venda online e limite de vagas.</p>
        </div>
        <div className="flex gap-2">
          <Btn variant="ghost" onClick={() => setItems([...items, { name: "", price: "", description: "", onlineSale: true, capacity: null }])}>
            <Plus size={14} /> Novo tipo
          </Btn>
          <Btn variant="gold" onClick={saveAll} disabled={busy}>
            {busy ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />} Salvar ingressos
          </Btn>
        </div>
      </div>
      {msg && <Notice kind={msg.kind}>{msg.text}</Notice>}

      {items.map((t, i) => (
        <Card key={t.id ?? `new-${i}`}>
          <div className="flex items-center justify-between mb-5">
            <p className="text-primary text-[11px] uppercase tracking-[0.3em] flex items-center gap-2">
              <Ticket size={13} /> {t.name || "Novo ingresso"}
              {typeof t.sold === "number" && <span className="text-foreground/40 normal-case tracking-normal">· {t.sold} vendido(s) online</span>}
            </p>
            <button
              onClick={() => {
                if (t.sold && !window.confirm(`“${t.name}” já tem vendas. Remover só tira da vitrine; os ingressos vendidos continuam válidos. Continuar?`)) return;
                setItems(items.filter((_, j) => j !== i));
              }}
              className="text-foreground/35 hover:text-red-300 p-1"
              aria-label="Remover ingresso"
            >
              <Trash2 size={16} />
            </button>
          </div>
          <div className="grid md:grid-cols-[1.2fr_0.7fr_2fr] gap-4">
            <Field label="Nome">
              <input value={t.name} onChange={(e) => set(i, { name: e.target.value })} className="mix-input text-sm" placeholder="Ex.: Casal" />
            </Field>
            <Field label="Preço (R$)">
              <input value={t.price} onChange={(e) => set(i, { price: e.target.value })} inputMode="decimal" className="mix-input text-sm" placeholder="0,00" />
            </Field>
            <Field label="Descrição">
              <input value={t.description} onChange={(e) => set(i, { description: e.target.value })} className="mix-input text-sm" placeholder="O que inclui" />
            </Field>
          </div>
          <div className="grid md:grid-cols-2 gap-4 mt-4">
            <label className="flex items-center justify-between gap-4 border border-white/10 px-4 py-3">
              <span className="text-sm">
                Vender online
                <span className="block text-[11px] text-foreground/40">Desligado = só reserva pelo WhatsApp</span>
              </span>
              <input type="checkbox" checked={t.onlineSale} onChange={(e) => set(i, { onlineSale: e.target.checked })} className="w-5 h-5 accent-[#CBA54E]" />
            </label>
            <Field label="Limite de vendas online" hint="Em branco = sem limite. Pedidos aguardando pagamento seguram a vaga por 30 min.">
              <input
                value={t.capacity ?? ""}
                onChange={(e) => set(i, { capacity: e.target.value.replace(/\D/g, "") })}
                inputMode="numeric"
                className="mix-input text-sm"
                placeholder="Sem limite"
              />
            </Field>
          </div>
        </Card>
      ))}
    </div>
  );
}
