import { api } from "./api.js";
import {
  labels,
  money,
  escapeHtml as esc,
  initials,
  normalize,
  sum,
  date,
  cents,
  stats,
  validateItems,
} from "./domain.js";

const icons = {
  book: '<path d="M5 4h14v17l-3-2-3 2-3-2-3 2-2-1V4Z"/><path d="M9 8h6M9 12h6"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
  users:
    '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M22 21v-2a4 4 0 0 0-3-3.87"/><circle cx="9" cy="7" r="4"/><path d="M16 3a4 4 0 0 1 0 8"/>',
  wallet:
    '<path d="M20 8V5a2 2 0 0 0-2-2H5a3 3 0 0 0 0 6h15v12H5a3 3 0 0 1-3-3V6"/><path d="M20 12h-5v5h5M16 14.5h.01"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
  chevron: '<path d="m9 6 6 6-6 6"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  refresh:
    '<path d="M20 7v5h-5M4 17v-5h5"/><path d="M6 7a7 7 0 0 1 11-2l3 7M4 12l3 7a7 7 0 0 0 11-2"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 2-3 4M12 17h.01"/>',
  lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/>',
  receipt:
    '<path d="M4 3h16v18l-4-2-4 2-4-2-4 2V3Z"/><path d="M8 7h8M8 11h8M8 15h4"/>',
  store:
    '<path d="M3 10v11h18V10M2 10l2-7h16l2 7M8 21v-7h8v7M2 10a3 3 0 0 0 5 2 3 3 0 0 0 5 0 3 3 0 0 0 5 0 3 3 0 0 0 5-2"/>',
  warning: '<path d="m12 3 10 18H2L12 3Z"/><path d="M12 9v5M12 17h.01"/>',
  trash: '<path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4"/>',
};
const icon = (name, cls = "") =>
  `<svg class="icon ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name] || icons.book}</svg>`;
const state = {
  clientes: [],
  notinhas: [],
  loading: true,
  error: "",
  view: "inicio",
  query: "",
  filter: "TODOS",
  page: 1,
  busy: false,
};
const app = document.querySelector("#app");
const modal = document.querySelector("#modal");
let returnFocus;
let toastTimer;
let loadId = 0;

const badge = (status) =>
  `<span class="badge ${status.toLowerCase()}">${icon(status === "PAGA" || status === "ATIVO" ? "check" : status === "BLOQUEADO" ? "lock" : status === "CANCELADA" ? "close" : "clock")}${labels[status] || esc(status)}</span>`;
const avatar = (cliente) =>
  `<span class="avatar tone-${Number(cliente.id) % 4}" aria-hidden="true">${esc(initials(cliente.nome))}</span>`;
const button = (label, action, options = {}) =>
  `<button type="button" class="btn ${options.class || ""}" data-action="${action}" ${options.id ? `data-id="${options.id}"` : ""} ${options.disabled ? "disabled" : ""}>${options.icon ? icon(options.icon) : ""}${label}</button>`;
const routes = {
  inicio: ["Visão geral", "Um olhar para o seu caderno."],
  clientes: ["Clientes", "Cada nome, uma relação de confiança."],
  notinhas: ["Notinhas", "As compras da mercearia, bem organizadas."],
  pagamentos: ["Pagamentos", "Confira o que entrou e o que falta receber."],
};

function getRoute() {
  const route = location.hash.slice(1) || "inicio";
  state.view = Object.hasOwn(routes, route) ? route : "inicio";
}
getRoute();
window.addEventListener("hashchange", () => {
  getRoute();
  state.query = "";
  state.filter = "TODOS";
  state.page = 1;
  render();
  document.querySelector("#page-title")?.focus();
});

function render() {
  const [title, subtitle] = routes[state.view];
  const pending = state.notinhas.filter(
    (n) => n.status === "AGUARDANDO_CONFIRMACAO",
  ).length;
  document.title = `${title} | Fiado`;
  app.innerHTML = `
    <aside class="sidebar" aria-label="Menu principal">
      <a class="brand" href="#inicio" aria-label="Fiado, início"><span class="brand-symbol">${icon("book")}</span><span>fiado<span class="brand-period">.</span></span></a>
      <button class="icon-btn mobile-help" data-action="help" aria-label="Como funciona">${icon("help")}</button>
      <div class="store-label">Seu caderno digital</div>
      <nav>${[
        ["inicio", "grid", "Visão geral"],
        ["clientes", "users", "Clientes"],
        ["notinhas", "receipt", "Notinhas"],
        ["pagamentos", "wallet", "Pagamentos"],
      ]
        .map(
          ([route, name, text]) =>
            `<a href="#${route}" class="nav-link ${state.view === route ? "active" : ""}" ${state.view === route ? 'aria-current="page"' : ""}>${icon(name)}<span>${text}</span>${route === "notinhas" && pending ? `<span class="nav-count" aria-label="${pending} a confirmar">${pending}</span>` : ""}</a>`,
        )
        .join("")}</nav>
      <div class="sidebar-bottom"><div class="sidebar-note">${icon("store")}<p>Feito para a rotina<br>da sua mercearia.</p></div><button class="nav-link" data-action="help">${icon("help")}Como funciona</button><div class="store-profile"><span class="profile-icon">${icon("store")}</span><div><strong>Minha mercearia</strong><span>Caderno de fiado</span></div></div></div>
    </aside>
    <div class="workspace">
      <header class="topbar"><div class="breadcrumb">Minha mercearia ${icon("chevron")}<span>${title}</span></div><div class="topbar-right"><span class="connection ${state.error ? "offline" : state.loading ? "connecting" : ""}"><span></span>${state.error ? "Sem conexão" : state.loading ? "Conectando" : "API conectada"}</span><button class="icon-btn" data-action="refresh" aria-label="Atualizar dados" ${state.loading ? "disabled" : ""}>${icon("refresh")}</button><span class="owner-avatar" title="Mercearia">M</span></div></header>
      <main id="main" tabindex="-1">
        <section class="page-heading"><div><div class="date-label">${esc(new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "numeric", month: "long" }).format(new Date()))}</div><h1 id="page-title" tabindex="-1">${title}</h1><p>${subtitle}</p></div>${button(state.view === "clientes" ? "Novo cliente" : "Nova notinha", state.view === "clientes" ? "new-client" : "new-note", { class: "primary", icon: "plus", disabled: state.loading || !!state.error })}</section>
        ${state.error ? errorState() : state.loading ? loadingState() : state.view === "inicio" ? dashboard() : state.view === "clientes" ? clientsPage() : notesPage()}
        <footer class="page-footer"><span>${icon("book")}Menos papel. Mais confiança.</span><span>Fiado · Caderno da mercearia</span></footer>
      </main>
    </div>`;
}

function loadingState() {
  return `<div class="loading-state" role="status"><span class="spinner"></span><p>Buscando seu caderno…</p></div>`;
}
function errorState() {
  return `<section class="connection-error" role="alert">${icon("warning")}<h2>Não conseguimos abrir o caderno</h2><p>${esc(state.error)}</p><p class="muted">Seus dados continuam na API. Depois de iniciar o servidor, atualize esta página.</p>${button("Tentar novamente", "refresh", { class: "primary", icon: "refresh" })}${button("Ver como conectar", "help")}</section>`;
}
function metric(label, value, caption, name, cls = "") {
  return `<article class="metric ${cls}"><div class="metric-label">${label}<span>${icon(name)}</span></div><strong>${value}</strong><div class="metric-caption">${caption}</div></article>`;
}
function dashboard() {
  const s = stats(state.notinhas);
  const active = state.clientes.filter((c) => c.status === "ATIVO").length;
  const pendingPin = state.clientes.filter((c) => c.status === "PENDENTE_PIN");
  const blocked = state.clientes.filter((c) => c.status === "BLOQUEADO");
  const count = state.notinhas.length;
  const percent = count ? Math.round((s.paid.length / count) * 100) : 0;
  const recent = [...state.notinhas]
    .sort((a, b) => b.dataCriacao.localeCompare(a.dataCriacao))
    .slice(0, 6);
  return `<section class="metrics" aria-label="Resumo do caderno">
    ${metric("A receber", money(s.balance), `${s.confirmed.length} notinha${s.confirmed.length === 1 ? "" : "s"} em aberto`, "wallet", "featured")}
    ${metric("Recebido", money(s.received), `${s.paid.length} notinha${s.paid.length === 1 ? "" : "s"} paga${s.paid.length === 1 ? "" : "s"} no total`, "check")}
    ${metric("A confirmar", money(s.awaiting), `${s.pending.length} aguardando o PIN do cliente`, "clock")}
    ${metric("Clientes", state.clientes.length, `${active} ativo${active === 1 ? "" : "s"} para comprar fiado`, "users")}
  </section>
  <div class="dashboard-grid"><section class="panel recent-panel"><div class="panel-heading"><div><h2>Últimas notinhas</h2><p>O movimento mais recente do balcão.</p></div><a class="text-link" href="#notinhas">Ver todas ${icon("chevron")}</a></div>
    ${recent.length ? notesTable(recent) : empty("O caderno está começando", "Cadastre o primeiro cliente e registre a primeira compra.", "new-client", "Cadastrar cliente")}
    ${recent.length ? `<div class="table-foot">${state.notinhas.length} notinha${state.notinhas.length === 1 ? "" : "s"} no caderno<span>Valores em reais (BRL)</span></div>` : ""}
  </section><aside class="right-column"><section class="ledger-summary"><div class="summary-top">${icon("receipt")}<span>Resumo do caderno</span></div><div class="summary-line"><span>Notinhas registradas</span><strong>${count}</strong></div><div class="summary-line"><span>Em aberto</span><strong>${s.confirmed.length}</strong></div><div class="summary-line"><span>Pagas</span><strong>${s.paid.length}</strong></div><div class="summary-line"><span>Canceladas</span><strong>${state.notinhas.filter((n) => n.status === "CANCELADA").length}</strong></div><div class="summary-progress"><div><span>Notinhas pagas</span><strong>${percent}%</strong></div><progress value="${s.paid.length}" max="${count || 1}" aria-label="Proporção de notinhas pagas"></progress></div><p>Uma compra de cada vez.<br>Uma conta sempre em dia.</p></section>
    <section class="panel attention-panel"><h2>Precisa de atenção</h2>${s.pending.length ? `<a class="attention-row" href="#notinhas" data-filter="AGUARDANDO_CONFIRMACAO"><span class="attention-icon amber">${icon("clock")}</span><span><strong>${s.pending.length} notinha${s.pending.length === 1 ? "" : "s"} a confirmar</strong><small>Confirme com o PIN do cliente</small></span>${icon("chevron")}</a>` : `<div class="attention-row"><span class="attention-icon green">${icon("check")}</span><span><strong>Nenhuma confirmação pendente</strong><small>As compras estão conferidas</small></span></div>`}${pendingPin.length ? `<a class="attention-row" href="#clientes" data-filter="PENDENTE_PIN"><span class="attention-icon amber">${icon("lock")}</span><span><strong>${pendingPin.length} cliente${pendingPin.length === 1 ? "" : "s"} sem PIN</strong><small>Ative para liberar novas compras</small></span>${icon("chevron")}</a>` : ""}${blocked.length ? `<a class="attention-row" href="#clientes" data-filter="BLOQUEADO"><span class="attention-icon red">${icon("lock")}</span><span><strong>${blocked.length} cliente${blocked.length === 1 ? "" : "s"} bloqueado${blocked.length === 1 ? "" : "s"}</strong><small>Desbloqueie para definir novo PIN</small></span>${icon("chevron")}</a>` : ""}</section>
    <button class="quick-client" data-action="new-client">${icon("users")}<span><strong>Chegou alguém novo?</strong><small>Cadastre um cliente só com o nome</small></span>${icon("plus")}</button>
  </aside></div>`;
}

function empty(title, description, action, label) {
  return `<div class="empty-state">${icon("book")}<h3>${title}</h3><p>${description}</p>${action ? button(label, action, { class: "secondary", icon: "plus" }) : ""}</div>`;
}
function notesTable(rows) {
  return `<div class="table-scroll"><table><caption class="sr-only">Notinhas da mercearia</caption><thead><tr><th scope="col">Cliente / Notinha</th><th scope="col">Data</th><th scope="col">Situação</th><th scope="col" class="number">Valor</th><th scope="col"><span class="sr-only">Detalhes</span></th></tr></thead><tbody>${rows.map((n) => `<tr><td><div class="person">${avatar(n.cliente)}<div><button class="name-button" data-action="note" data-id="${n.id}">${esc(n.cliente.nome)}</button><span>Notinha #${String(n.id).padStart(4, "0")} <span class="item-count">· ${n.itens.length} ${n.itens.length === 1 ? "produto" : "produtos"}</span></span></div></div></td><td class="date-cell">${date(n.dataCriacao)}</td><td>${badge(n.status)}</td><td class="number amount">${money(n.valorTotal)}</td><td><button class="icon-btn" data-action="note" data-id="${n.id}" aria-label="Abrir notinha ${n.id} de ${esc(n.cliente.nome)}">${icon("chevron")}</button></td></tr>`).join("")}</tbody></table></div>`;
}
function filters(options) {
  return `<div class="filter-tabs" role="group" aria-label="Filtrar por situação">${options.map(([key, label]) => `<button class="filter-tab ${state.filter === key ? "selected" : ""}" data-action="filter" data-value="${key}" aria-pressed="${state.filter === key}">${label}</button>`).join("")}</div>`;
}
function search(placeholder) {
  return `<div class="search-field">${icon("search")}<label class="sr-only" for="search">${placeholder}</label><input id="search" type="search" placeholder="${placeholder}" value="${esc(state.query)}" autocomplete="off"></div>`;
}
function pagination(total) {
  const pages = Math.max(1, Math.ceil(total / 10));
  return `<div class="pagination"><span role="status">${total ? `${(state.page - 1) * 10 + 1}–${Math.min(state.page * 10, total)} de ${total}` : "Nenhum resultado"}</span><div>${button("Anterior", "previous", { disabled: state.page <= 1 })}<span>Página ${state.page} de ${pages}</span>${button("Próxima", "next", { disabled: state.page >= pages })}</div></div>`;
}
function clientsPage() {
  let rows = state.clientes
    .filter(
      (c) =>
        (state.filter === "TODOS" || c.status === state.filter) &&
        normalize(`${c.nome} ${c.id}`).includes(normalize(state.query)),
    )
    .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
  const total = rows.length;
  rows = rows.slice((state.page - 1) * 10, state.page * 10);
  return `<section class="panel list-panel"><div class="list-toolbar">${search("Buscar por nome ou número do cliente")}${button("Atualizar", "refresh", { icon: "refresh" })}</div>${filters(
    [
      ["TODOS", "Todos os clientes"],
      ["ATIVO", "Ativos"],
      ["PENDENTE_PIN", "PIN pendente"],
      ["BLOQUEADO", "Bloqueados"],
    ],
  )}
    ${rows.length ? `<div class="table-scroll"><table><caption class="sr-only">Clientes cadastrados</caption><thead><tr><th scope="col">Cliente</th><th scope="col">Situação</th><th scope="col" class="number">A receber</th><th scope="col">Ação</th></tr></thead><tbody>${rows.map((c) => `<tr><td><div class="person">${avatar(c)}<div><button class="name-button" data-action="client" data-id="${c.id}">${esc(c.nome)}</button><span>Cliente #${String(c.id).padStart(4, "0")}</span></div></div></td><td>${badge(c.status)}</td><td class="number amount">${money(sum(state.notinhas.filter((n) => n.cliente.id === c.id && n.status === "CONFIRMADA")))}</td><td>${button(c.status === "PENDENTE_PIN" ? "Definir PIN" : c.status === "BLOQUEADO" ? "Desbloquear" : "Ver cliente", c.status === "PENDENTE_PIN" ? "set-pin" : c.status === "BLOQUEADO" ? "unlock" : "client", { class: "small", id: c.id })}</td></tr>`).join("")}</tbody></table></div>` : empty(total === 0 && !state.query && state.filter === "TODOS" ? "A confiança começa com um nome" : "Nenhum cliente encontrado", state.query || state.filter !== "TODOS" ? "Tente outro nome ou filtro." : "Sem CPF ou telefone. Cadastre apenas o nome do cliente.", state.query || state.filter !== "TODOS" ? null : "new-client", "Cadastrar cliente")}${pagination(total)}</section><p class="privacy-note">${icon("lock")}Seu cliente precisa informar apenas o nome. O PIN é definido por ele.</p>`;
}
function notesPage() {
  const payments = state.view === "pagamentos";
  const source = payments
    ? state.notinhas.filter((n) => ["CONFIRMADA", "PAGA"].includes(n.status))
    : state.notinhas;
  const rows = source
    .filter(
      (n) =>
        (state.filter === "TODOS" || n.status === state.filter) &&
        normalize(
          `${n.cliente.nome} ${n.id} ${n.itens.map((i) => i.descricao).join(" ")}`,
        ).includes(normalize(state.query)),
    )
    .sort((a, b) =>
      payments
        ? (b.dataPagamento || b.dataCriacao).localeCompare(
            a.dataPagamento || a.dataCriacao,
          )
        : b.dataCriacao.localeCompare(a.dataCriacao),
    );
  const s = stats(state.notinhas);
  return `${payments ? `<section class="metrics payment-metrics">${metric("A receber", money(s.balance), `${s.confirmed.length} compras confirmadas`, "wallet", "featured")}${metric("Recebido", money(s.received), `${s.paid.length} pagamentos integrais`, "check")}<article class="payment-info">${icon("help")}<p>O pagamento quita o valor total da notinha. Abra uma compra em aberto para registrar o recebimento.</p></article></section>` : ""}<section class="panel list-panel"><div class="list-toolbar">${search("Buscar cliente, produto ou número da notinha")}${button("Exportar CSV", "export", { icon: "download", disabled: !rows.length })}</div>${filters(
    payments
      ? [
          ["TODOS", "Todas"],
          ["CONFIRMADA", "Em aberto"],
          ["PAGA", "Pagas"],
        ]
      : [
          ["TODOS", "Todas as notinhas"],
          ["AGUARDANDO_CONFIRMACAO", "A confirmar"],
          ["CONFIRMADA", "Em aberto"],
          ["PAGA", "Pagas"],
          ["CANCELADA", "Canceladas"],
        ],
  )}${rows.length ? notesTable(rows.slice((state.page - 1) * 10, state.page * 10)) : empty("Nenhuma notinha por aqui", state.query || state.filter !== "TODOS" ? "Tente outro termo de busca ou situação." : payments ? "As compras confirmadas e pagas aparecerão aqui." : "Registre uma compra para começar o caderno.", !payments && !state.query && state.filter === "TODOS" ? "new-note" : null, "Criar notinha")}${pagination(rows.length)}</section>`;
}

async function load({ silent = false } = {}) {
  const id = ++loadId;
  if (!silent) {
    state.loading = true;
    state.error = "";
    render();
  }
  try {
    const [clientes, notinhas] = await Promise.all([
      api.clientes(),
      api.notinhas(),
    ]);
    if (id !== loadId) return;
    if (!Array.isArray(clientes) || !Array.isArray(notinhas))
      throw new Error(
        "A API retornou um formato inesperado. Verifique o endereço do servidor.",
      );
    state.clientes = clientes;
    state.notinhas = notinhas;
    state.error = "";
  } catch (error) {
    if (id !== loadId) return;
    state.error = error.message;
  } finally {
    if (id === loadId) {
      state.loading = false;
      render();
    }
  }
}
function toast(message) {
  const el = document.querySelector("#toast");
  clearTimeout(toastTimer);
  el.textContent = message;
  el.classList.add("visible");
  toastTimer = setTimeout(() => el.classList.remove("visible"), 5000);
}
function showModal(title, content, { wide = false } = {}) {
  if (!modal.open) returnFocus = document.activeElement;
  modal.className = wide ? "wide" : "";
  modal.innerHTML = `<div class="modal-header"><h2 id="modal-title">${title}</h2><button type="button" class="icon-btn" data-action="close" aria-label="Fechar janela">${icon("close")}</button></div>${content}`;
  if (!modal.open) modal.showModal();
  modal.querySelector("[autofocus]")?.focus();
}
function closeModal() {
  if (state.busy) return;
  modal.close();
  modal.innerHTML = "";
  if (returnFocus?.isConnected) returnFocus.focus();
  else document.querySelector(".page-heading .btn")?.focus();
}
modal.addEventListener("cancel", (event) => {
  event.preventDefault();
  closeModal();
});
modal.addEventListener("click", (event) => {
  if (event.target === modal) {
    const rect = modal.getBoundingClientRect();
    if (
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom
    )
      closeModal();
  }
});
const formError = () =>
  '<div id="form-error" class="form-error" role="alert" tabindex="-1" hidden></div>';
function displayError(message) {
  const el = modal.querySelector("#form-error");
  if (el) {
    el.hidden = false;
    el.textContent = message;
    el.focus();
  } else toast(message);
}
const formActions = (label, cls = "primary") =>
  `<div class="form-actions">${button("Voltar", "close")}<button class="btn ${cls}" type="submit">${label}</button></div>`;

function newClient() {
  showModal(
    "Novo cliente",
    `<form id="client-form"><p class="modal-description">Para começar, só precisamos de um nome. Depois, o cliente define o próprio PIN.</p>${formError()}<label for="client-name">Nome do cliente</label><input id="client-name" name="nome" placeholder="Como o cliente se chama?" required maxlength="150" autocomplete="name" autofocus><p class="field-hint">Não é necessário informar CPF, telefone ou endereço.</p>${formActions("Cadastrar cliente")}</form>`,
  );
}
function setPin(id) {
  const c = state.clientes.find((c) => c.id === id);
  showModal(
    "Definir PIN do cliente",
    `<form id="pin-form" data-id="${id}"><div class="client-banner">${avatar(c)}<div><strong>${esc(c.nome)}</strong><span>Entregue o teclado ao cliente</span></div>${icon("lock")}</div><p class="modal-description">Escolha um PIN de 6 dígitos para confirmar suas compras. Guarde-o com você.</p>${formError()}<label for="pin">Novo PIN</label><input id="pin" name="pin" type="password" inputmode="numeric" pattern="[0-9]{6}" minlength="6" maxlength="6" autocomplete="new-password" placeholder="6 dígitos" required autofocus><label for="pin-confirm">Confirme seu PIN</label><input id="pin-confirm" name="confirmacaoPin" type="password" inputmode="numeric" pattern="[0-9]{6}" minlength="6" maxlength="6" autocomplete="new-password" placeholder="Digite o PIN novamente" required><p class="field-hint">Se sua conta foi desbloqueada, escolha um PIN diferente do anterior.</p>${formActions("Ativar cliente")}</form>`,
  );
}
function unlock(id) {
  const c = state.clientes.find((c) => c.id === id);
  showModal(
    "Desbloquear cliente",
    `<form id="unlock-form" data-id="${id}">${formError()}<p class="modal-description">Desbloquear <strong>${esc(c.nome)}</strong>? O cliente precisará definir um novo PIN diferente do anterior para voltar a comprar.</p>${formActions("Desbloquear cliente")}</form>`,
  );
}
function clientDetail(id) {
  const c = state.clientes.find((c) => c.id === id);
  const rows = state.notinhas
    .filter((n) => n.cliente.id === id)
    .sort((a, b) => b.dataCriacao.localeCompare(a.dataCriacao));
  const s = stats(rows);
  showModal(
    "Ficha do cliente",
    `<div class="modal-body"><div class="client-detail-heading">${avatar(c)}<div><h3>${esc(c.nome)}</h3><span class="muted">Cliente #${String(c.id).padStart(4, "0")}</span></div>${badge(c.status)}</div><div class="client-totals"><div><span>A receber</span><strong>${money(s.balance)}</strong></div><div><span>Já pago</span><strong>${money(s.received)}</strong></div><div><span>A confirmar</span><strong>${money(s.awaiting)}</strong></div></div>${c.status === "BLOQUEADO" ? `<div class="notice warning">${icon("lock")}Bloqueado após 3 tentativas de PIN. Desbloqueie para cadastrar um novo.</div>` : c.status === "PENDENTE_PIN" ? `<div class="notice">${icon("lock")}O cliente precisa definir o PIN antes de registrar uma compra.</div>` : ""}<div class="detail-actions">${button(c.status === "ATIVO" ? "Nova notinha" : c.status === "BLOQUEADO" ? "Desbloquear cliente" : "Definir PIN", c.status === "ATIVO" ? "new-note" : c.status === "BLOQUEADO" ? "unlock" : "set-pin", { id, class: "primary", icon: c.status === "ATIVO" ? "plus" : "lock" })}</div><h3 class="section-title">Histórico de compras</h3>${rows.length ? `<div class="client-history">${rows.map((n) => `<button class="history-row" data-action="note" data-id="${n.id}"><div><strong>Notinha #${String(n.id).padStart(4, "0")}</strong><span>${date(n.dataCriacao)}</span></div>${badge(n.status)}<strong>${money(n.valorTotal)}</strong>${icon("chevron")}</button>`).join("")}</div>` : `<p class="muted">Este cliente ainda não tem notinhas.</p>`}</div>`,
    { wide: true },
  );
}
function newNote(clientId) {
  const active = state.clientes
    .filter((c) => c.status === "ATIVO")
    .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
  if (!active.length) {
    showModal(
      "Antes da primeira notinha",
      `<div class="modal-body">${empty("Vamos preparar um cliente?", "Para comprar fiado, o cliente precisa estar cadastrado e com o PIN ativo.", state.clientes.length ? null : "new-client", "Cadastrar cliente")}<div class="form-actions">${button("Fechar", "close")}${state.clientes.length ? '<a class="btn primary" href="#clientes" data-action="go-clients">Ver clientes</a>' : ""}</div></div>`,
    );
    return;
  }
  showModal(
    "Nova notinha",
    `<form id="note-form"><p class="modal-description">Anote os produtos e confira os valores. A compra será confirmada com o PIN do cliente.</p>${formError()}<label for="note-client">Cliente</label><div class="select-wrap"><select id="note-client" name="clienteId" required autofocus><option value="">Selecione um cliente ativo</option>${active.map((c) => `<option value="${c.id}" ${c.id === clientId ? "selected" : ""}>${esc(c.nome)} (#${c.id})</option>`).join("")}</select>${icon("down")}</div><div class="products-heading"><h3>Produtos da compra</h3><span>Preço do dia</span></div><div id="items"></div>${button("Adicionar produto", "add-item", { class: "add-product", icon: "plus" })}<div class="note-total"><span>Total da notinha</span><strong id="note-total" role="status" aria-live="polite">${money(0)}</strong></div><p class="field-hint">A notinha será criada como “A confirmar”. Nenhum valor é recebido nesta etapa.</p>${formActions("Criar notinha")}</form>`,
    { wide: true },
  );
  addItem();
}
let itemKey = 0;
function addItem() {
  const key = ++itemKey;
  const el = document.createElement("div");
  el.className = "product-row";
  el.innerHTML = `<div class="product-name"><label for="description-${key}">Produto</label><input id="description-${key}" name="descricao" placeholder="Ex.: Arroz 5 kg" required maxlength="200"></div><div class="product-quantity"><label for="quantity-${key}">Qtd.</label><input id="quantity-${key}" name="quantidade" type="number" min="1" max="100000" step="1" value="1" inputmode="numeric" required></div><div class="product-price"><label for="price-${key}">Preço (R$)</label><input id="price-${key}" name="valorUnitario" inputmode="decimal" placeholder="0,00" required></div><button type="button" class="icon-btn remove-item" data-action="remove-item" aria-label="Remover produto">${icon("trash")}</button>`;
  modal.querySelector("#items").append(el);
  if (modal.querySelectorAll(".product-row").length > 1)
    el.querySelector("input").focus();
  updateTotal();
}
function readItems() {
  return [...modal.querySelectorAll(".product-row")].map((row) =>
    Object.fromEntries(
      [...row.querySelectorAll("input")].map((input) => [
        input.name,
        input.value,
      ]),
    ),
  );
}
function updateTotal() {
  const total = readItems().reduce(
    (value, row) =>
      value + (cents(row.valorUnitario) || 0) * (Number(row.quantidade) || 0),
    0,
  );
  modal.querySelector("#note-total").textContent = money(total / 100);
  modal.querySelectorAll(".remove-item").forEach((btn) => {
    btn.disabled = modal.querySelectorAll(".product-row").length <= 1;
  });
}
function noteDetail(id) {
  const n = state.notinhas.find((n) => n.id === id);
  if (!n) return;
  const c = state.clientes.find((c) => c.id === n.cliente.id) || n.cliente;
  showModal(
    `Notinha #${String(id).padStart(4, "0")}`,
    `<div class="modal-body"><div class="receipt"><div class="receipt-brand">${icon("store")}Minha mercearia</div><div class="receipt-heading"><div><span>Cliente</span><h3>${esc(c.nome)}</h3></div>${badge(n.status)}</div><div class="receipt-meta">Registrada em ${date(n.dataCriacao, true)}</div><div class="receipt-products">${n.itens.map((i) => `<div><span><strong>${esc(i.descricao)}</strong><small>${i.quantidade} × ${money(i.valorUnitario)}</small></span><strong>${money((Math.round(Number(i.valorUnitario) * 100) * i.quantidade) / 100)}</strong></div>`).join("")}</div><div class="receipt-total"><span>Total da compra</span><strong>${money(n.valorTotal)}</strong></div><p>Compra anotada. Confiança preservada.</p></div><div class="timeline"><div>${icon("check")}<span>Criada em ${date(n.dataCriacao, true)}</span></div>${n.dataConfirmacao ? `<div>${icon("check")}<span>Confirmada em ${date(n.dataConfirmacao, true)}</span></div>` : ""}${n.dataPagamento ? `<div>${icon("check")}<span>Paga em ${date(n.dataPagamento, true)}</span></div>` : ""}</div>${n.status === "AGUARDANDO_CONFIRMACAO" ? `<div class="notice">${icon("lock")}${c.status === "ATIVO" ? "O cliente confirma o recebimento com o PIN de 6 dígitos." : "O cliente precisa estar ativo para confirmar a compra. Verifique o cadastro."}</div><div class="form-actions">${button("Cancelar notinha", "cancel-note", { id, class: "danger-text" })}${button("Confirmar com PIN", "confirm-note", { id, class: "primary", icon: "lock", disabled: c.status !== "ATIVO" })}</div>` : n.status === "CONFIRMADA" ? `<p class="field-hint">Confira se recebeu o valor integral antes de registrar o pagamento.</p><div class="form-actions">${button("Fechar", "close")}${button("Registrar pagamento", "pay-note", { id, class: "primary", icon: "wallet" })}</div>` : `<div class="form-actions">${button("Fechar", "close", { class: "primary" })}</div>`}</div>`,
  );
}
function confirmNote(id) {
  const n = state.notinhas.find((n) => n.id === id);
  const c = state.clientes.find((c) => c.id === n.cliente.id) || n.cliente;
  showModal(
    "Confirmar recebimento",
    `<form id="confirm-form" data-id="${id}"><div class="client-banner">${avatar(c)}<div><strong>${esc(c.nome)}</strong><span>Notinha #${String(id).padStart(4, "0")} · ${money(n.valorTotal)}</span></div></div><p class="modal-description">Entregue o teclado ao cliente. Ao informar o PIN, ele confirma que recebeu os produtos desta compra.</p>${formError()}<label for="confirm-pin">PIN do cliente</label><input id="confirm-pin" name="pinDigitado" type="password" inputmode="numeric" pattern="[0-9]{6}" minlength="6" maxlength="6" autocomplete="off" placeholder="6 dígitos" required autofocus><p class="field-hint" id="attempts-hint">Três erros consecutivos bloqueiam o cliente.${c.tentativasFalhasPin ? ` Tentativas restantes: ${Math.max(0, 3 - c.tentativasFalhasPin)}.` : ""}</p>${formActions("Confirmar compra")}</form>`,
  );
}
function payment(id) {
  const n = state.notinhas.find((n) => n.id === id);
  showModal(
    "Registrar pagamento",
    `<form id="payment-form" data-id="${id}">${formError()}<p class="modal-description">Você recebeu o valor total da notinha de <strong>${esc(n.cliente.nome)}</strong>?</p><div class="payment-amount"><span>Valor recebido</span><strong>${money(n.valorTotal)}</strong><span>Notinha #${String(id).padStart(4, "0")}</span></div><p class="field-hint">A confirmação marca a notinha como paga. A API não oferece estorno ou pagamento parcial.</p>${formActions("Confirmar pagamento")}</form>`,
  );
}
function cancelNote(id) {
  const n = state.notinhas.find((n) => n.id === id);
  showModal(
    "Cancelar notinha",
    `<form id="cancel-form" data-id="${id}">${formError()}<p class="modal-description">Cancelar a notinha #${String(id).padStart(4, "0")} de <strong>${esc(n.cliente.nome)}</strong>, no valor de <strong>${money(n.valorTotal)}</strong>?</p><p class="field-hint">Ela continuará no histórico como cancelada. Essa ação não pode ser desfeita pela API.</p>${formActions("Cancelar notinha", "danger")}</form>`,
  );
}
function help() {
  showModal(
    "Seu caderno, passo a passo",
    `<div class="modal-body help-content"><div class="help-step">${icon("users")}<div><h3>Cadastre o cliente</h3><p>Informe apenas o nome. O próprio cliente define o PIN de 6 dígitos para ativar o cadastro.</p></div></div><div class="help-step">${icon("receipt")}<div><h3>Anote a compra</h3><p>Selecione o cliente ativo e inclua os produtos, quantidades e preços do dia.</p></div></div><div class="help-step">${icon("lock")}<div><h3>Confirme com o cliente</h3><p>Confira os produtos e peça para ele digitar o PIN. Três erros seguidos bloqueiam o cadastro. Após desbloquear, é preciso definir um PIN diferente.</p></div></div><div class="help-step">${icon("wallet")}<div><h3>Registre o pagamento</h3><p>Quando receber o valor integral, abra a notinha em aberto e registre o pagamento. Só compras ainda não confirmadas podem ser canceladas.</p></div></div><details><summary>Conexão com a API</summary><p>Inicie o Spring Boot na porta 8080 e o web na porta 5173. O endereço da API pode ser configurado por FIADO_API_URL ao iniciar o web. Os dados ficam no banco da API; no H2 em memória, eles são apagados quando o backend é reiniciado.</p><p>O backend atual ainda não tem autenticação por perfis. Esta interface é para o uso local da mercearia.</p></details><div class="form-actions">${button("Entendi", "close", { class: "primary" })}</div></div>`,
  );
}

async function submitForm(event) {
  if (!event.target.matches("form")) return;
  event.preventDefault();
  if (state.busy) return;
  const form = event.target;
  if (!form.reportValidity()) return;
  const data = new FormData(form);
  const id = Number(form.dataset.id);
  let operation;
  let success;
  let next;
  try {
    switch (form.id) {
      case "client-form": {
        const nome = data.get("nome").trim();
        if (!nome) throw new Error("Informe o nome do cliente.");
        operation = () => api.cadastrar(nome);
        success = "Cliente cadastrado. Agora ele pode definir o PIN.";
        next = (c) => setPin(c.id);
        break;
      }
      case "pin-form":
        if (data.get("pin") !== data.get("confirmacaoPin")) {
          form
            .querySelector("#pin-confirm")
            .setAttribute("aria-invalid", "true");
          throw new Error(
            "O PIN e a confirmação precisam ser iguais. Confira os dois campos.",
          );
        }
        operation = () =>
          api.definirPin(id, data.get("pin"), data.get("confirmacaoPin"));
        success = "PIN definido. O cliente está ativo para comprar.";
        break;
      case "unlock-form":
        operation = () => api.desbloquear(id);
        success = "Cliente desbloqueado. Defina um novo PIN.";
        next = () => setPin(id);
        break;
      case "note-form": {
        const itens = validateItems(readItems());
        operation = () => api.criar(Number(data.get("clienteId")), itens);
        success = "Notinha criada. Falta a confirmação do cliente.";
        next = (n) => noteDetail(n.id);
        break;
      }
      case "confirm-form":
        operation = () => api.confirmar(id, data.get("pinDigitado"));
        success = "Compra confirmada pelo cliente.";
        next = () => noteDetail(id);
        break;
      case "payment-form":
        operation = () => api.pagar(id);
        success = "Pagamento registrado. Notinha paga!";
        next = () => noteDetail(id);
        break;
      case "cancel-form":
        operation = () => api.cancelar(id);
        success = "Notinha cancelada.";
        next = () => noteDetail(id);
        break;
      default:
        return;
    }
  } catch (error) {
    displayError(error.message);
    return;
  }
  state.busy = true;
  const controls = [...modal.querySelectorAll("button, input, select")];
  const originallyDisabled = new Set(controls.filter((c) => c.disabled));
  controls.forEach((control) => {
    control.disabled = true;
  });
  const submit = form.querySelector('[type="submit"]');
  const originalLabel = submit.innerHTML;
  submit.innerHTML = '<span class="spinner"></span> Salvando…';
  try {
    const result = await operation();
    await load({ silent: true });
    state.busy = false;
    closeModal();
    toast(success);
    if (state.error) {
      toast(`${success} Atualize a página para recarregar os dados.`);
      return;
    }
    next?.(result);
  } catch (error) {
    // Uma tentativa de PIN pode alterar o estado do cliente mesmo retornando HTTP 400.
    await load({ silent: true });
    state.busy = false;
    if (form.id === "confirm-form") {
      form.querySelector("input").value = "";
      const note = state.notinhas.find((n) => n.id === id);
      const client =
        note && state.clientes.find((c) => c.id === note.cliente.id);
      if (client) {
        form.querySelector("#attempts-hint").textContent =
          client.status === "BLOQUEADO"
            ? "Cliente bloqueado. Feche esta janela e desbloqueie o cadastro em Clientes."
            : `Tentativas restantes: ${Math.max(0, 3 - client.tentativasFalhasPin)}.`;
        if (client.status !== "ATIVO") originallyDisabled.add(submit);
      }
    }
    displayError(error.message);
  } finally {
    state.busy = false;
    if (form.isConnected) {
      controls.forEach((control) => {
        control.disabled = originallyDisabled.has(control);
      });
      submit.innerHTML = originalLabel;
    }
  }
}

function exportCsv() {
  const source =
    state.view === "pagamentos"
      ? state.notinhas.filter((n) => ["CONFIRMADA", "PAGA"].includes(n.status))
      : state.notinhas;
  const rows = source.filter(
    (n) =>
      (state.filter === "TODOS" || n.status === state.filter) &&
      normalize(
        `${n.cliente.nome} ${n.id} ${n.itens.map((i) => i.descricao).join(" ")}`,
      ).includes(normalize(state.query)),
  );
  const cell = (v) =>
    `"${String(v)
      .replace(/^[=+@\-\t\r]/, (char) => `'${char}`)
      .replace(/"/g, '""')}"`;
  const csv = [
    ["Notinha", "Cliente", "Situação", "Criação", "Valor (R$)"],
    ...rows.map((n) => [
      n.id,
      n.cliente.nome,
      labels[n.status],
      n.dataCriacao,
      Number(n.valorTotal).toFixed(2).replace(".", ","),
    ]),
  ]
    .map((row) => row.map(cell).join(";"))
    .join("\r\n");
  const url = URL.createObjectURL(
    new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = "fiado-notinhas.csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  toast("Caderno exportado em CSV.");
}
document.addEventListener("click", (event) => {
  const link = event.target.closest("[data-filter]");
  if (link) {
    event.preventDefault();
    const view = link.getAttribute("href").slice(1);
    history.pushState(null, "", `#${view}`);
    state.view = view;
    state.filter = link.dataset.filter;
    state.query = "";
    state.page = 1;
    render();
    return;
  }
  const target = event.target.closest("[data-action]");
  if (!target || target.disabled || state.busy) return;
  const id = Number(target.dataset.id);
  switch (target.dataset.action) {
    case "refresh":
      load();
      break;
    case "help":
      help();
      break;
    case "new-client":
      newClient();
      break;
    case "new-note":
      newNote(id || undefined);
      break;
    case "close":
      closeModal();
      break;
    case "set-pin":
      setPin(id);
      break;
    case "unlock":
      unlock(id);
      break;
    case "client":
      clientDetail(id);
      break;
    case "note":
      noteDetail(id);
      break;
    case "confirm-note":
      confirmNote(id);
      break;
    case "pay-note":
      payment(id);
      break;
    case "cancel-note":
      cancelNote(id);
      break;
    case "add-item":
      addItem();
      break;
    case "remove-item":
      target.closest(".product-row").remove();
      updateTotal();
      break;
    case "filter":
      state.filter = target.dataset.value;
      state.page = 1;
      render();
      [...document.querySelectorAll('[data-action="filter"]')]
        .find((el) => el.dataset.value === state.filter)
        ?.focus();
      break;
    case "previous":
      state.page--;
      render();
      break;
    case "next":
      state.page++;
      render();
      break;
    case "export":
      exportCsv();
      break;
    case "go-clients":
      closeModal();
      break;
  }
});
document.addEventListener("input", (event) => {
  if (event.target.id === "search") {
    const position = event.target.selectionStart;
    state.query = event.target.value;
    state.page = 1;
    render();
    const input = document.querySelector("#search");
    input.focus();
    if (position !== null) {
      try {
        input.setSelectionRange(position, position);
      } catch {}
    }
  }
  if (event.target.closest(".product-row")) updateTotal();
  event.target.removeAttribute("aria-invalid");
});
document.addEventListener("submit", submitForm);
render();
load();
