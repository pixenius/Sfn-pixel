const fs = require("fs");
const http = require("http");
const path = require("path");

const repoRoot = path.resolve(__dirname, "../..");
const appRoot = path.join(repoRoot, "app.inkseps.com");
const port = Number(process.env.PORT || 4180);
const apiUrl = process.env.SFN_API_URL || "http://127.0.0.1:4310";
const productName = "SFN Ink-Suite";

const mimeTypes = {
  ".css": "text/css",
  ".eot": "application/vnd.ms-fontobject",
  ".gif": "image/gif",
  ".html": "text/html",
  ".ico": "image/x-icon",
  ".js": "application/javascript",
  ".json": "application/json",
  ".map": "application/json",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".ttf": "font/ttf",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
};

const server = http.createServer((request, response) => {
  let requestPath = decodeURIComponent((request.url || "/").split("?")[0] || "/");

  if (requestPath.includes("/static/")) {
    requestPath = requestPath.slice(requestPath.indexOf("/static/"));
  } else if (requestPath.includes("/media/")) {
    requestPath = requestPath.slice(requestPath.indexOf("/media/"));
  } else if (requestPath.includes("/css/")) {
    requestPath = requestPath.slice(requestPath.indexOf("/css/"));
  }

  if (requestPath === "/" || requestPath === "/editor" || requestPath === "/download" || requestPath.startsWith("/auth")) {
    requestPath = "/index.html";
  }

  const filePath = path.resolve(appRoot, `.${requestPath}`);
  const appRootWithSeparator = `${path.resolve(appRoot)}${path.sep}`;

  if (filePath !== path.resolve(appRoot, "index.html") && !filePath.startsWith(appRootWithSeparator)) {
    response.writeHead(403);
    response.end("Forbidden");
    return;
  }

  fs.readFile(filePath, (error, data) => {
    if (error) {
      response.writeHead(404);
      response.end(`Not found: ${requestPath}`);
      return;
    }

    const contentType = mimeTypes[path.extname(filePath)] || "application/octet-stream";
    const body = rewriteBrandingAndApi(filePath, data);

    response.writeHead(200, {
      "connection": "close",
      "content-type": contentType,
    });
    response.end(body);
  });
});

server.listen(port, "127.0.0.1", () => {
  console.log(`${productName} legacy visual app: http://127.0.0.1:${port}/`);
  console.log(`${productName} API target: ${apiUrl}`);
});

function rewriteBrandingAndApi(filePath, data) {
  const extension = path.extname(filePath);

  if (extension === ".html") {
    return data
      .toString("utf8")
      .replaceAll("InkSeps | The Art of Color Separation Technology", productName);
  }

  if (extension === ".js") {
    return data
      .toString("utf8")
      .replaceAll("https://admin.inkseps.com/api/v1", apiUrl);
  }

  return data;
}
