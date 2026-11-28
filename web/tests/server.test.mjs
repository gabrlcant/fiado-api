import { test } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { createServer } from "../server.mjs";

test("servidor entrega o web, limita arquivos e encaminha o contrato sem alterar payload", async () => {
  let received;
  const backend = http.createServer(async (req, res) => {
    let body = "";
    for await (const chunk of req) body += chunk;
    received = { path: req.url, method: req.method, body };
    res
      .writeHead(400, { "Content-Type": "application/json" })
      .end('{"erro":"PIN incorreto."}');
  });
  await new Promise((resolve) => backend.listen(0, "127.0.0.1", resolve));
  const web = createServer(
    new URL(`http://127.0.0.1:${backend.address().port}`),
  );
  await new Promise((resolve) => web.listen(0, "127.0.0.1", resolve));
  const base = `http://127.0.0.1:${web.address().port}`;
  try {
    const home = await fetch(base);
    assert.equal(home.status, 200);
    assert.match(await home.text(), /lang="pt-BR"/);
    assert.equal((await fetch(`${base}/src/app.js`)).status, 200);
    assert.equal((await fetch(`${base}/package.json`)).status, 404);
    assert.equal((await fetch(`${base}/api//example.com`)).status, 404);
    const response = await fetch(`${base}/api/notinhas/3/confirmar`, {
      method: "POST",
      body: JSON.stringify({ pinDigitado: "123456" }),
    });
    assert.equal(response.status, 400);
    assert.deepEqual(await response.json(), { erro: "PIN incorreto." });
    assert.deepEqual(received, {
      path: "/notinhas/3/confirmar",
      method: "POST",
      body: '{"pinDigitado":"123456"}',
    });
  } finally {
    web.closeAllConnections();
    backend.closeAllConnections();
    await Promise.all([
      new Promise((resolve) => web.close(resolve)),
      new Promise((resolve) => backend.close(resolve)),
    ]);
  }
});
