import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { load, renderIndex, renderSitemap, renderRobots, renderLlms, esc, unir, ICONOS, iconoPara } from "../scripts/build.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => readFileSync(join(ROOT, f), "utf8");
const data = load();

// ---- contraste WCAG 2.x ----
function lum(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const f = (c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}
const contrast = (a, b) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
const cssVar = (name) => read("styles.css").match(new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})`))[1];

// ---- datos (las referencias viven en el JSON y en llms.txt, no en la página) ----
test("cada referencia tiene fecha ISO válida, título, fuente, tipo y URL https", () => {
  assert.ok(data.references.length >= 16);
  for (const r of data.references) {
    assert.match(r.date, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(!Number.isNaN(Date.parse(r.date)), `fecha inválida: ${r.date}`);
    assert.ok(r.title && r.source && r.kind, `campos vacíos en ${r.url}`);
    assert.match(r.url, /^https:\/\//);
  }
});

test("las URLs de referencias no se repiten", () => {
  const urls = data.references.map((r) => r.url);
  assert.equal(new Set(urls).size, urls.length);
});

test("Medium conserva el dominio manualdecampo.medium.com (Manual de campo no se migra)", () => {
  const medium = data.references.filter((r) => r.source === "Medium");
  assert.ok(medium.length >= 13);
  for (const r of medium) assert.ok(r.url.startsWith("https://manualdecampo.medium.com/"), r.url);
  assert.ok(data.profiles.some((p) => p.url === "https://manualdecampo.medium.com/"));
  assert.ok(data.site.cta.url.startsWith("https://manualdecampo.medium.com/"));
});

test("Portal Socialista apunta a portalsocialista.cl", () => {
  const ps = data.references.filter((r) => r.source === "Portal Socialista");
  assert.equal(ps.length, 3);
  for (const r of ps) assert.ok(r.url.startsWith("https://www.portalsocialista.cl/"), r.url);
});

test("el poema más reciente está indexado solo como referencia", () => {
  const poema = data.references.find((r) => r.kind === "Poema");
  assert.ok(poema);
  assert.equal(poema.url, "https://manualdecampo.medium.com/p-1e29e6c8ba2c");
  assert.equal(poema.date, "2026-11-27");
  assert.deepEqual(Object.keys(poema).sort(), ["date", "kind", "source", "title", "url"]);
});

test("bio corta: máximo 300 caracteres y 3 frases", () => {
  assert.ok(data.bio.length <= 300, `bio de ${data.bio.length} caracteres`);
  assert.ok(data.bio.split(/(?<=\.)\s/).length <= 3);
});

// ---- salida generada ----
test("los archivos versionados coinciden con lo que genera el build", () => {
  assert.equal(read("index.html"), renderIndex(data));
  assert.equal(read("sitemap.xml"), renderSitemap(data));
  assert.equal(read("robots.txt"), renderRobots(data));
  assert.equal(read("llms.txt"), renderLlms(data));
});

test("el dominio canónico es dezerializer.github.io y no queda el antiguo", () => {
  const files = ["index.html", "sitemap.xml", "robots.txt", "llms.txt"].map(read).join("\n");
  assert.ok(read("index.html").includes('<link rel="canonical" href="https://dezerializer.github.io/" />'));
  assert.ok(!files.includes("manualdecampo.github.io"));
  assert.ok(read("robots.txt").includes("Sitemap: https://dezerializer.github.io/sitemap.xml"));
});

test("llms.txt conserva las referencias, ordenadas de la más nueva a la más antigua", () => {
  const llms = read("llms.txt");
  for (const r of data.references) assert.ok(llms.includes(`[${r.title}](${r.url})`), r.url);
  const fechas = [...llms.matchAll(/, (\d{4}-\d{2}-\d{2}) \(/g)].map((m) => m[1]);
  assert.equal(fechas.length, data.references.length);
  assert.deepEqual(fechas, [...fechas].sort().reverse());
});

test("llms.txt declara cargo y experiencia", () => {
  const llms = read("llms.txt");
  assert.ok(llms.includes("Cargo: CEO y Chief Architect, Lemmia Technologies"));
  assert.ok(llms.includes("Experiencia: arquitectura de sistemas, ciberseguridad, datos e inteligencia artificial"));
});

test("JSON-LD es válido, con cargo, empresa y perfiles", () => {
  const raw = read("index.html").match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1];
  const p = JSON.parse(raw).mainEntity;
  assert.equal(p.alternateName, "dezerializer");
  assert.equal(p.jobTitle, "CEO y Chief Architect");
  assert.equal(p.worksFor.name, "Lemmia Technologies");
  assert.deepEqual(p.knowsAbout, data.experience);
  assert.deepEqual(p.sameAs, data.profiles.map((x) => x.url));
});

// ---- página: solo el hero ----
test("la página es solo el hero: sin sección Escritura ni buscador", () => {
  const html = read("index.html");
  assert.equal((html.match(/<section/g) || []).length, 1);
  assert.ok(!/id="escritura"|id="buscar"|id="q"|abrir-buscar|type="search"|class="refs"/.test(html));
});

test("el hero muestra nombre, @usuario, cargo, empresa y bio", () => {
  const html = read("index.html");
  assert.ok(html.includes(`<p class="nombre">${esc(data.site.name)}</p>`));
  assert.ok(html.includes(`@${data.site.handle}</span></h1>`));
  assert.ok(html.includes('<p class="cargo">CEO y Chief Architect</p>'));
  assert.ok(html.includes('<p class="org">Lemmia Technologies</p>'));
  assert.ok(html.includes(`<p class="bio">${esc(data.bio)}</p>`));
});

test("la experiencia se redacta con la conjunción correcta", () => {
  assert.equal(unir(data.experience), "arquitectura de sistemas, ciberseguridad, datos e inteligencia artificial");
  assert.equal(unir(["a", "b"]), "a y b");
  assert.equal(unir(["a", "hierro"]), "a y hierro");
  assert.ok(read("index.html").includes("Uso mi experiencia en arquitectura de sistemas, ciberseguridad, datos e inteligencia artificial, para construir sistemas robustos y escalables."));
});

test("intereses: exactamente tres, en orden: Política, Tecnología y P. (P. enlaza al poema)", () => {
  assert.deepEqual(data.interests.map((i) => i.label), ["Política", "Tecnología", "P."]);
  const html = read("index.html");
  const lista = html.match(/<h2 class="h-menor">Intereses<\/h2>\s*<ul class="lista">([\s\S]*?)<\/ul>/)[1];
  assert.equal((lista.match(/<li>/g) || []).length, 3);
  assert.ok(lista.indexOf("Política") < lista.indexOf("Tecnología") && lista.indexOf("Tecnología") < lista.indexOf(">P.<"));
  assert.ok(lista.includes('<a href="https://manualdecampo.medium.com/p-1e29e6c8ba2c">P.</a>'));
  const poema = data.references.find((r) => r.kind === "Poema");
  assert.equal(data.interests[2].url, poema.url);
  assert.ok(!/<a /.test(lista.replace(/<li><a href="https:\/\/manualdecampo[^>]*>P\.<\/a><\/li>/, "")), "solo P. lleva enlace");
});

test("«Escribo en»: lista numerada 1 En El Camarín, 2 Manual de campo (Medium), 3 Portal Socialista", () => {
  assert.deepEqual(data.writes_in.map((v) => v.label), ["En El Camarín", "Manual de campo (Medium)", "Portal Socialista"]);
  const html = read("index.html");
  const ol = html.match(/<h2 class="h-menor">Escribo en<\/h2>\s*<ol class="lista">([\s\S]*?)<\/ol>/)[1];
  const items = [...ol.matchAll(/<li><a href="([^"]+)">([^<]+)<\/a><\/li>/g)].map((m) => [m[2], m[1]]);
  assert.deepEqual(items, data.writes_in.map((v) => [v.label, v.url]));
  assert.ok(data.writes_in.every((v) => v.url.startsWith("https://")));
  assert.ok(data.writes_in[1].url.startsWith("https://manualdecampo.medium.com/"));
});

test("el botón lleva a Manual de campo", () => {
  assert.ok(read("index.html").includes(`class="boton" href="${data.site.cta.url}"`));
});

test("cada perfil tiene ícono, enlace rel=me y etiqueta accesible", () => {
  const html = read("index.html");
  for (const p of data.profiles) {
    assert.ok(ICONOS[iconoPara(p.url)], p.url);
    assert.ok(html.includes(`href="${esc(p.url)}" rel="me" aria-label="${esc(p.label)}"`), p.label);
  }
  assert.equal(iconoPara("https://github.com/dezerializer"), "github");
  assert.equal(iconoPara("https://enelcamarin.cl/author/descobar/"), "globe");
});

test("sin foto usa monograma; con foto usa imagen con texto alternativo", () => {
  const sinFoto = renderIndex({ ...data, site: { ...data.site, avatar: null } });
  assert.ok(sinFoto.includes('class="monograma"'));
  const conFoto = renderIndex({ ...data, site: { ...data.site, avatar: "/avatar.jpg" } });
  assert.match(conFoto, /<img src="\/avatar\.jpg" alt="Retrato de Daniel Escobar Rodríguez"/);
});

test("el retrato publicado es la foto de GitHub y existe en el repo", () => {
  assert.equal(data.site.avatar, "/avatar.jpg");
  assert.ok(readFileSync(join(ROOT, "avatar.jpg")).length > 0);
  assert.match(read("index.html"), /<img src="\/avatar\.jpg" alt="Retrato de Daniel Escobar Rodríguez" width="184" height="184" \/>/);
  assert.ok(!read("index.html").includes('class="monograma"'));
});

test("modo oscuro: botón oculto hasta que el script lo activa", () => {
  const html = read("index.html");
  assert.match(html, /id="tema"[^>]*hidden/);
  assert.ok(html.includes('<meta name="color-scheme" content="light dark" />'));
});

test("sin recursos externos y el script en línea no hace peticiones ni usa eval", () => {
  const html = read("index.html");
  const css = read("styles.css");
  assert.ok(!/<script[^>]+src=/i.test(html));
  assert.ok(!/<link[^>]+href="https?:/i.test(html.replace(/<link rel="canonical"[^>]*>/, "")));
  assert.ok(!/@import|url\(\s*["']?https?:/i.test(css));
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]).join("\n");
  assert.ok(scripts.length > 100);
  assert.ok(!/fetch\(|XMLHttpRequest|eval\(|new Function|document\.write|https?:\/\//.test(scripts));
});

// ---- diseño ----
test("tipografía Helvetica primero en la pila", () => {
  assert.match(read("styles.css"), /font-family:\s*"Helvetica Neue",\s*Helvetica,\s*Arial,\s*sans-serif/);
});

test("contraste: texto blanco y suave sobre ambos extremos del degradado, claro y oscuro", () => {
  for (const fondo of ["hero-1", "hero-2", "hero-1-dark", "hero-2-dark"]) {
    for (const t of ["hero-text", "hero-soft"]) assert.ok(contrast(cssVar(t), cssVar(fondo)) >= 4.5, `${t} sobre ${fondo}`);
  }
  assert.ok(contrast(cssVar("ink"), cssVar("green")) >= 7, "tinta sobre verde (resaltado) bajo 7:1");
  assert.ok(contrast(cssVar("green"), cssVar("hero-2")) >= 3, "anillo verde sobre el degradado (gráfico, ≥ 3:1)");
});

test("sin franjas blancas: el fondo es el degradado verde y ninguna regla pinta blanco", () => {
  const css = read("styles.css");
  assert.match(css, /body \{[^}]*background: linear-gradient\(180deg, var\(--fondo-1\)/);
  assert.ok(!/background(-color)?:\s*(#fff\b|#ffffff|white)/i.test(css));
  assert.ok(!/--paper|--bg\b/.test(css));
  assert.match(read("index.html"), /<meta name="theme-color" content="#002b1a" \/>/);
});

test("el verde matrix nunca se usa como color de texto", () => {
  assert.ok(!/(^|[^-])color:\s*var\(--green\)/m.test(read("styles.css")));
});

test("el CSS no arrastra reglas de secciones eliminadas", () => {
  const css = read("styles.css");
  for (const muerta of [".refs", ".escritura", ".buscar", ".secciones", ".solo-lectores"]) {
    assert.ok(!css.includes(muerta), `regla muerta: ${muerta}`);
  }
});

test("sin fecha de actualización ni pie de página", () => {
  const html = read("index.html");
  assert.ok(!/<footer|Actualizado|class="pie"/.test(html));
  assert.ok(!("updated" in data.site));
  assert.ok(!read("styles.css").includes(".pie"));
});

test("helper de escape", () => {
  assert.equal(esc('a & <b> "c"'), "a &amp; &lt;b&gt; &quot;c&quot;");
});
