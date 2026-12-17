import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";

const port = Number(process.env.PORT || 4173);
const root = new URL("../dist/", import.meta.url);
const mimeTypes = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
};

createServer(async (request, response) => {
  const pathname = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
  const relativePath = normalize(pathname === "/" ? "index.html" : pathname.slice(1));

  if (relativePath.startsWith("..")) {
    response.writeHead(400).end("Bad request");
    return;
  }

  try {
    const body = await readFile(join(new URL(root).pathname, relativePath));
    response.writeHead(200, {
      "Content-Type": mimeTypes[extname(relativePath)] || "application/octet-stream",
      "Cache-Control": "no-store",
    });
    response.end(body);
  } catch {
    response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    response.end("Not found");
  }
}).listen(port, "0.0.0.0", () => {
  console.log(`ĐỎ NHẠY FF preview: http://localhost:${port}`);
});
