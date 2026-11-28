import { test } from "node:test";
import assert from "node:assert/strict";
import {
  cents,
  validateItems,
  stats,
  escapeHtml,
  normalize,
} from "../src/domain.js";

test("preço aceita centavos brasileiros sem arredondamento silencioso", () => {
  assert.equal(cents("12,90"), 1290);
  assert.equal(cents("0.01"), 1);
  for (const invalid of ["-1", "0", "12.999", "abc", "1e3", "Infinity"])
    assert.equal(cents(invalid), null);
});
test("itens respeitam descrição, quantidade inteira e preço positivo", () => {
  assert.deepEqual(
    validateItems([
      { descricao: " Arroz ", quantidade: "2", valorUnitario: "29,90" },
    ]),
    [{ descricao: "Arroz", quantidade: 2, valorUnitario: 29.9 }],
  );
  assert.throws(() => validateItems([]));
  for (const quantidade of ["0", "-1", "1.5", "100001"])
    assert.throws(() =>
      validateItems([{ descricao: "Arroz", quantidade, valorUnitario: "1" }]),
    );
  assert.throws(() =>
    validateItems([{ descricao: " ", quantidade: 1, valorUnitario: "1" }]),
  );
});
test("saldo inclui somente compras confirmadas e separa pendentes, pagas e canceladas", () => {
  const result = stats([
    { status: "CONFIRMADA", valorTotal: 0.1 },
    { status: "CONFIRMADA", valorTotal: 0.2 },
    { status: "PAGA", valorTotal: 20 },
    { status: "AGUARDANDO_CONFIRMACAO", valorTotal: 5 },
    { status: "CANCELADA", valorTotal: 99 },
  ]);
  assert.equal(result.balance, 0.3);
  assert.equal(result.received, 20);
  assert.equal(result.awaiting, 5);
});
test("conteúdo de clientes é escapado e a busca ignora acentos", () => {
  assert.equal(
    escapeHtml('<script>"x"</script>'),
    "&lt;script&gt;&quot;x&quot;&lt;/script&gt;",
  );
  assert.equal(normalize("João"), "joao");
});
