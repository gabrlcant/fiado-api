import { test, expect } from "@playwright/test";

test("ciclo real: cadastro, PIN, bloqueio, novo PIN, compra, pagamento e cancelamento", async ({
  page,
}) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const nome = `Cliente teste ${Date.now()}`;
  await page.goto("/");
  await expect(page.getByText("API conectada")).toBeVisible();
  await page.getByRole("link", { name: "Clientes", exact: true }).click();
  await page.getByRole("button", { name: "Novo cliente", exact: true }).click();
  await page.getByLabel("Nome do cliente", { exact: true }).fill(nome);
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Cadastrar cliente", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Definir PIN do cliente" }),
  ).toBeVisible();
  await page.getByLabel("Novo PIN", { exact: true }).fill("123456");
  await page.getByLabel("Confirme seu PIN", { exact: true }).fill("111111");
  await page.getByRole("button", { name: "Ativar cliente" }).click();
  await expect(page.getByRole("alert")).toContainText("precisam ser iguais");
  await page.getByLabel("Confirme seu PIN", { exact: true }).fill("123456");
  await page.getByRole("button", { name: "Ativar cliente" }).click();
  await expect(page.getByRole("dialog")).not.toBeVisible();
  await page.getByRole("button", { name: nome, exact: true }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Nova notinha" })
    .click();
  await page.getByLabel("Produto", { exact: true }).fill("Arroz 5 kg");
  await page.getByLabel("Qtd.", { exact: true }).fill("2");
  await page.getByLabel("Preço (R$)", { exact: true }).fill("25,90");
  await page.getByRole("button", { name: "Adicionar produto" }).click();
  await page.getByLabel("Produto", { exact: true }).nth(1).fill("Feijão 1 kg");
  await page.getByLabel("Preço (R$)", { exact: true }).nth(1).fill("8,20");
  await expect(page.locator("#note-total")).toContainText("60,00");
  await page
    .getByRole("button", { name: "Criar notinha", exact: true })
    .click();
  await expect(
    page.getByRole("dialog").getByText("A confirmar", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Confirmar com PIN" }).click();
  for (let attempt = 1; attempt <= 3; attempt++) {
    await page.getByLabel("PIN do cliente", { exact: true }).fill("000000");
    await page.getByRole("button", { name: "Confirmar compra" }).click();
    await expect(page.locator("#attempts-hint")).toContainText(
      attempt === 3
        ? "Cliente bloqueado"
        : `Tentativas restantes: ${3 - attempt}`,
    );
  }
  await expect(
    page.getByRole("button", { name: "Confirmar compra" }),
  ).toBeDisabled();
  await page.getByRole("button", { name: "Fechar janela" }).click();
  await page.getByRole("button", { name: "Desbloquear", exact: true }).click();
  await page
    .getByRole("button", { name: "Desbloquear cliente", exact: true })
    .click();
  await page.getByLabel("Novo PIN", { exact: true }).fill("123456");
  await page.getByLabel("Confirme seu PIN", { exact: true }).fill("123456");
  await page.getByRole("button", { name: "Ativar cliente" }).click();
  await expect(page.getByRole("alert")).toContainText("não pode ser igual");
  await page.getByLabel("Novo PIN", { exact: true }).fill("654321");
  await page.getByLabel("Confirme seu PIN", { exact: true }).fill("654321");
  await page.getByRole("button", { name: "Ativar cliente" }).click();
  await expect(page.getByRole("dialog")).not.toBeVisible();
  await page
    .getByRole("link", { name: /Notinhas/, exact: false })
    .first()
    .click();
  await page.getByRole("button", { name: nome, exact: true }).click();
  await page.getByRole("button", { name: "Confirmar com PIN" }).click();
  await page.getByLabel("PIN do cliente", { exact: true }).fill("654321");
  await page.getByRole("button", { name: "Confirmar compra" }).click();
  await expect(
    page.getByRole("dialog").getByText("Em aberto", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Registrar pagamento" }).click();
  await page.getByRole("button", { name: "Confirmar pagamento" }).click();
  await expect(
    page.getByRole("dialog").getByText("Paga", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Fechar", exact: true }).click();
  await page.getByRole("button", { name: "Nova notinha", exact: true }).click();
  await page
    .getByLabel("Cliente", { exact: true })
    .selectOption({
      label: (
        await page
          .getByLabel("Cliente", { exact: true })
          .locator("option")
          .allTextContents()
      ).find((text) => text.startsWith(nome)),
    });
  await page.getByLabel("Produto", { exact: true }).fill("Café");
  await page.getByLabel("Preço (R$)", { exact: true }).fill("12,50");
  await page
    .getByRole("button", { name: "Criar notinha", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Cancelar notinha", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Cancelar notinha", exact: true })
    .click();
  await expect(
    page.getByRole("dialog").getByText("Cancelada", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Fechar", exact: true }).click();
  await page
    .getByLabel("Buscar cliente, produto ou número da notinha")
    .fill(nome);
  await expect(page.locator("tbody tr")).toHaveCount(2);
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Exportar CSV" }).click();
  expect((await download).suggestedFilename()).toBe("fiado-notinhas.csv");
  expect(
    await page.evaluate(() =>
      JSON.stringify({
        local: { ...localStorage },
        session: { ...sessionStorage },
      }),
    ),
  ).not.toContain("654321");
  expect(errors).toEqual([]);
});

const clientes = [
  { id: 1, nome: "Maria de Oliveira", status: "ATIVO", tentativasFalhasPin: 0 },
  { id: 2, nome: "João Santos", status: "ATIVO", tentativasFalhasPin: 0 },
  {
    id: 3,
    nome: "Ana Paula Ferreira",
    status: "PENDENTE_PIN",
    tentativasFalhasPin: 0,
  },
  {
    id: 4,
    nome: "José Carlos Lima",
    status: "BLOQUEADO",
    tentativasFalhasPin: 3,
  },
  { id: 5, nome: "Pedro Almeida", status: "ATIVO", tentativasFalhasPin: 0 },
  { id: 6, nome: "Lúcia Costa", status: "ATIVO", tentativasFalhasPin: 0 },
];
const notinhas = [
  [1, 0, 89.8, "CONFIRMADA"],
  [2, 1, 42.5, "PAGA"],
  [3, 4, 127.9, "AGUARDANDO_CONFIRMACAO"],
  [4, 5, 65, "CONFIRMADA"],
  [5, 0, 38.4, "PAGA"],
  [6, 1, 154.7, "AGUARDANDO_CONFIRMACAO"],
].map(([id, cliente, valorTotal, status]) => ({
  id,
  cliente: clientes[cliente],
  valorTotal,
  status,
  dataCriacao: `2026-11-${String(28 - id).padStart(2, "0")}T10:30:00`,
  dataConfirmacao:
    status !== "AGUARDANDO_CONFIRMACAO" ? "2026-11-27T10:35:00" : null,
  dataPagamento: status === "PAGA" ? "2026-11-27T11:00:00" : null,
  itens: [
    {
      id,
      descricao: "Compra de mercearia",
      quantidade: 1,
      valorUnitario: valorTotal,
    },
  ],
}));

test("layout desktop e celular, filtros, navegação e teclado com dados isolados", async ({
  page,
}) => {
  await page.route("**/api/**", (route) =>
    route.fulfill({
      json: route.request().url().endsWith("/clientes") ? clientes : notinhas,
    }),
  );
  await page.goto("/");
  await expect(page.getByText("API conectada")).toBeVisible();
  await expect(page.locator("tbody tr")).toHaveCount(6);
  await page.screenshot({
    path: "test-results/visao-geral-desktop.png",
    fullPage: true,
  });
  await page.getByRole("link", { name: /cliente sem PIN/ }).click();
  await expect(page.locator("tbody tr")).toHaveCount(1);
  await expect(
    page.getByRole("button", { name: "PIN pendente", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Todos os clientes" }).click();
  await page.getByLabel("Buscar por nome ou número do cliente").fill("joao");
  await expect(
    page.getByRole("button", { name: "João Santos", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Novo cliente", exact: true }).click();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).not.toBeVisible();
  for (const width of [375, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const view of ["inicio", "clientes", "notinhas", "pagamentos"]) {
      await page.goto(`/#${view}`);
      await expect(page.getByText("API conectada")).toBeVisible();
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
        `${view} at ${width}px`,
      ).toBe(true);
    }
  }
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/#inicio");
  await expect(page.getByText("API conectada")).toBeVisible();
  await page.screenshot({
    path: "test-results/visao-geral-mobile.png",
    fullPage: true,
  });
  await page.getByRole("button", { name: "Nova notinha", exact: true }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  expect(
    await page
      .getByRole("dialog")
      .evaluate((el) => el.scrollWidth <= el.clientWidth),
  ).toBe(true);
  await page.screenshot({
    path: "test-results/nova-notinha-mobile.png",
    fullPage: true,
  });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(
    page.getByRole("button", { name: "Criar notinha", exact: true }),
  ).toBeVisible();
});

test("falha de conexão tem recuperação e não apresenta totais falsos", async ({
  page,
}) => {
  await page.route("**/api/**", (route) =>
    route.fulfill({
      status: 502,
      json: { erro: "API indisponível para teste" },
    }),
  );
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Não conseguimos abrir o caderno" }),
  ).toBeVisible();
  await expect(page.locator(".metrics")).toHaveCount(0);
  await page.unroute("**/api/**");
  await page.route("**/api/**", (route) => route.fulfill({ json: [] }));
  await page.getByRole("button", { name: "Tentar novamente" }).click();
  await expect(page.getByText("API conectada")).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "O caderno está começando" }),
  ).toBeVisible();
});
