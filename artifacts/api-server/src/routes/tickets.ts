import { Router, type IRouter } from "express";
import { Ticket, connectMongo } from "../lib/mongo";

const router: IRouter = Router();

const DEFAULT_TICKETS = [
  { name: "Pista", price: 30, description: "Acesso à pista de dança" },
  { name: "VIP", price: 60, description: "Área VIP com serviço especial" },
  { name: "Camarote", price: 120, description: "Camarote exclusivo com open bar" },
];

export async function ensureTicketsExist() {
  await connectMongo();
  try {
    const count = await Ticket.countDocuments();
    if (count === 0) {
      await Ticket.insertMany(DEFAULT_TICKETS);
    }
  } catch (err) {
    // If seed fails (e.g. DB case conflict), silently continue
  }
}

function formatTicket(t: any) {
  return {
    id: t._id.toString(),
    name: t.name,
    price: t.price,
    description: t.description,
  };
}

router.get("/tickets", async (req, res): Promise<void> => {
  try {
    await ensureTicketsExist();
    const tickets = await Ticket.find().sort({ price: 1 });
    if (tickets.length === 0) {
      res.json(DEFAULT_TICKETS.map((t, i) => ({ id: String(i + 1), ...t })));
      return;
    }
    res.json(tickets.map(formatTicket));
  } catch (err: any) {
    req.log.error({ err: err?.message }, "Erro na consulta pública");
    res.status(500).json({ error: "Erro interno. Tente novamente." });
  }
});

// Edição dos ingressos: PUT /api/admin/tickets (mantém os IDs para o controle de vendas)

export default router;
