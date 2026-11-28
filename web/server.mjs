import http from "node:http";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(fileURLToPath(new URL(".", import.meta.url)));
const port = Number(process.env.PORT || 5173);
const backend = new URL(process.env.FIADO_API_URL || "http://127.0.0.1:8080");
const mime = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
};

export function createServer(apiUrl = backend) {
  return http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url, "http://localhost");
      if (url.pathname.startsWith("/api/")) {
        if (
          !/^\/api\/(clientes(?:\/\d+(?:\/(?:definir-pin|validar-pin|desbloquear-pin))?)?|notinhas(?:\/\d+(?:\/(?:confirmar|pagar|cancelar))?|\/cliente\/\d+)?)$/.test(
            url.pathname,
          ) ||
          !["GET", "POST"].includes(req.method)
        ) {
          res.writeHead(404).end();
          return;
        }
        const upstream = new URL(url.pathname.slice(4) + url.search, apiUrl);
        const chunks = [];
        for await (const chunk of req) {
          chunks.push(chunk);
          if (
            chunks.reduce((size, item) => size + item.length, 0) > 1_000_000
          ) {
            res.writeHead(413).end();
            return;
          }
        }
        const response = await fetch(upstream, {
          method: req.method,
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: ["GET", "HEAD"].includes(req.method)
            ? undefined
            : Buffer.concat(chunks),
          signal: AbortSignal.timeout(12000),
          redirect: "error",
        });
        res.writeHead(response.status, {
          "Content-Type":
            response.headers.get("content-type") || "application/json",
          "Cache-Control": "no-store",
        });
        res.end(Buffer.from(await response.arrayBuffer()));
        return;
      }
      const pathname = decodeURIComponent(url.pathname);
      if (
        pathname !== "/" &&
        !/^\/(src|assets)\/[\w./-]+$/.test(pathname) &&
        pathname !== "/index.html"
      ) {
        res.writeHead(404).end("Não encontrado");
        return;
      }
      const filename = path.resolve(
        root,
        "." + (pathname === "/" ? "/index.html" : pathname),
      );
      if (
        !filename.startsWith(root + path.sep) ||
        pathname.split("/").includes("..")
      ) {
        res.writeHead(403).end();
        return;
      }
      const content = await readFile(filename);
      res.writeHead(200, {
        "Content-Type":
          mime[path.extname(filename)] || "application/octet-stream",
        "X-Content-Type-Options": "nosniff",
      });
      res.end(content);
    } catch (error) {
      if (req.url.startsWith("/api/")) {
        res.writeHead(502, { "Content-Type": "application/json" });
        res.end(
          JSON.stringify({
            erro: "Não foi possível conectar à API. Verifique se ela está em execução e tente novamente.",
          }),
        );
      } else {
        res
          .writeHead(error.code === "ENOENT" ? 404 : 500)
          .end("Não foi possível carregar o arquivo.");
      }
    }
  });
}

if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  createServer().listen(port, "127.0.0.1", () => {
    console.log(`Fiado web: http://localhost:${port}\nAPI: ${backend.origin}`);
  });
}
