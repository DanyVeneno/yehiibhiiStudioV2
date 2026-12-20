import assert from "node:assert/strict";
import { after, before, test } from "node:test";

import app from "../src/app.js";

let server;
let baseUrl;

before(async () => {
  server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (server) await new Promise((resolve) => server.close(resolve));
});

for (const path of [
  "/",
  "/about",
  "/servicios",
  "/inversion",
  "/disenoyartes",
  "/disenoydev",
  "/tienda",
  "/contacto",
  "/eventos",
  "/ecosistema",
  "/experiencia",
]) {
  test(`${path} renders an HTML page`, async () => {
    const response = await fetch(`${baseUrl}${path}`);
    const body = await response.text();

    assert.equal(response.status, 200);
    assert.match(response.headers.get("content-type"), /text\/html/);
    assert.match(body, /<title>[^<]*Yehiibhii Estudio[^<]*<\/title>/);
  });
}

test("static assets remain available", async () => {
  for (const asset of ["/css/main.css", "/css/tailwind.css", "/css/site-v3.css", "/js/site-v3.js"]) {
    const response = await fetch(`${baseUrl}${asset}`);
    assert.equal(response.status, 200, asset);
  }
});

test("new home links to the original visual experience and diagnostic", async () => {
  const body = await (await fetch(baseUrl)).text();
  assert.match(body, /href="\/experiencia"/);
  assert.match(body, /https:\/\/ybestudio\.com\//);
  assert.match(body, /href="\/ecosistema"/);
});

test("investment guide is linked from services and distinguishes estimates from a quote", async () => {
  const services = await (await fetch(`${baseUrl}/servicios`)).text();
  const investment = await (await fetch(`${baseUrl}/inversion`)).text();

  assert.match(services, /href="\/inversion"/);
  assert.match(investment, /Cotización personalizada/);
  assert.match(investment, /\$35,000–\$70,000/);
  assert.match(investment, /\$100,000–\$250,000\+/);
  assert.match(investment, /no es una cotización final/i);
});

test("sitemap lists canonical pages with accessible markup", async () => {
  const xml = await (await fetch(baseUrl + "/sitemap.xml")).text();
  const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
  assert.equal(new Set(urls).size, 11);
  for (const url of urls) {
    assert.equal(new URL(url).origin, "https://ybestudio.tech");
    const res = await fetch(baseUrl + new URL(url).pathname);
    const html = (await res.text()).replace(/<!--[\s\S]*?-->/g, "");
    assert.equal(res.status, 200);
    assert.ok(html.includes('rel="canonical" href="' + url + '"'), url);
    assert.equal(html.match(/<h1\b/gi)?.length, 1, url);
    assert.doesNotMatch(html, /<img\b(?![^>]*\balt\s*=)[^>]*>/i, url);
  }
});

test("staging stays out of search results, production advertises sitemap", async () => {
  const prior = process.env.SITE_ENV;
  try {
    for (const env of ["staging", "production"]) {
      process.env.SITE_ENV = env;
      const home = await fetch(baseUrl);
      assert.equal(home.headers.get("x-robots-tag"), env === "staging" ? "noindex, nofollow" : null);
      const robots = await (await fetch(baseUrl + "/robots.txt")).text();
      assert.match(robots, /User-agent: \*/);
      assert.equal(robots.includes("Sitemap: https://ybestudio.tech/sitemap.xml"), env === "production");
    }
  } finally {
    if (prior === undefined) delete process.env.SITE_ENV;
    else process.env.SITE_ENV = prior;
  }
});

test("missing pages offer navigation, missing assets stay plain text", async () => {
  const page = await fetch(baseUrl + "/pagina-inexistente");
  assert.equal(page.status, 404);
  const html = await page.text();
  assert.match(html, /Volver al inicio/);
  assert.doesNotMatch(html, /rel="canonical"/);
  const asset = await fetch(baseUrl + "/missing.css");
  assert.equal(asset.status, 404);
  assert.match(asset.headers.get("content-type"), /text\/plain/);
});

