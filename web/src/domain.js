export const labels = {
  ATIVO: "Ativo",
  PENDENTE_PIN: "PIN pendente",
  BLOQUEADO: "Bloqueado",
  AGUARDANDO_CONFIRMACAO: "A confirmar",
  CONFIRMADA: "Em aberto",
  PAGA: "Paga",
  CANCELADA: "Cancelada",
};
export const money = (value) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(
    Number(value) || 0,
  );
export const escapeHtml = (value = "") =>
  String(value).replace(
    /[&<>"']/g,
    (char) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        char
      ],
  );
export const initials = (name = "") =>
  name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0])
    .filter((_, index, all) => index === 0 || index === all.length - 1)
    .join("")
    .toUpperCase();
export const normalize = (value) =>
  String(value)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
export const sum = (rows) =>
  rows.reduce(
    (total, row) => total + Math.round(Number(row.valorTotal) * 100),
    0,
  ) / 100;
export const date = (value, withTime = false) =>
  value
    ? new Intl.DateTimeFormat("pt-BR", {
        day: "2-digit",
        month: "short",
        ...(withTime
          ? { hour: "2-digit", minute: "2-digit" }
          : { year: "numeric" }),
      }).format(new Date(value))
    : "—";
export function cents(value) {
  const text = String(value).trim().replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(text)) return null;
  const [whole, fraction = ""] = text.split(".");
  const result = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  return Number.isSafeInteger(result) && result > 0 ? result : null;
}
export function stats(notinhas) {
  const confirmed = notinhas.filter((n) => n.status === "CONFIRMADA");
  const pending = notinhas.filter((n) => n.status === "AGUARDANDO_CONFIRMACAO");
  const paid = notinhas.filter((n) => n.status === "PAGA");
  return {
    confirmed,
    pending,
    paid,
    balance: sum(confirmed),
    awaiting: sum(pending),
    received: sum(paid),
  };
}
export function validateItems(items) {
  if (!items.length) throw new Error("Adicione pelo menos um produto.");
  return items.map((item) => {
    const price = cents(item.valorUnitario);
    const quantity = Number(item.quantidade);
    if (!item.descricao.trim())
      throw new Error("Informe a descrição de todos os produtos.");
    if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > 100000)
      throw new Error(
        "A quantidade deve ser um número inteiro entre 1 e 100.000.",
      );
    if (price === null || !Number.isSafeInteger(price * quantity))
      throw new Error("Informe um preço positivo com até duas casas decimais.");
    return {
      descricao: item.descricao.trim(),
      quantidade: quantity,
      valorUnitario: price / 100,
    };
  });
}
