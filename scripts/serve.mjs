import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { resolve, extname, sep } from "node:path";

export async function serve(directory) {
  const root = resolve(directory);
  const config = JSON.parse(await readFile(resolve(root, "vercel.json")));
  const headers = Object.fromEntries(config.headers[0].headers.map(({ key, value }) => [key, value]));
  const types = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".woff2": "font/woff2", ".svg": "image/svg+xml" };
  const server = createServer(async (req, res) => {
    const path = new URL(req.url, "http://localhost").pathname;
    const file = resolve(root, "." + (path === "/" ? "/index.html" : path));
    const type = types[extname(file)];
    try {
      if (!file.startsWith(root + sep) || !type) throw Error();
      const data = await readFile(file);
      const stamp = (await stat(file)).mtime.toUTCString();
      const cached = req.headers["if-modified-since"] === stamp;
      res.writeHead(cached ? 304 : 200, { ...headers, "Content-Type": type, "Last-Modified": stamp });
      res.end(cached ? undefined : data);
    } catch {
      res.writeHead(404).end();
    }
  });
  await new Promise((done, fail) => server.once("error", fail).listen(0, "127.0.0.1", done));
  return { url: 'http://127.0.0.1:' + server.address().port, close: () => new Promise(done => server.close(done)) };
}
