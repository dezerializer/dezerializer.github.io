#!/usr/bin/env node
// Genera index.html, sitemap.xml, robots.txt y llms.txt desde data/references.json.
// Sin dependencias. Uso: node scripts/build.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

export const esc = (s) =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function load() {
  return JSON.parse(readFileSync(join(ROOT, "data/references.json"), "utf8"));
}

const SVG = (inner, extra = "") =>
  `<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false" ${extra}>${inner}</svg>`;

export const ICONOS = {
  github: SVG(
    '<path transform="translate(1 1) scale(1.375)" d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"/>',
    'fill="currentColor"',
  ),
  linkedin: SVG(
    '<rect x="2.5" y="2.5" width="19" height="19" rx="3" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="8" cy="8" r="1.5"/><rect x="6.5" y="10.5" width="3" height="7"/><path d="M11.5 10.5h2.9v1c.5-.8 1.4-1.2 2.6-1.2 2.4 0 3 1.6 3 3.7v3.5h-3v-3.2c0-.9-.2-1.6-1.2-1.6-1 0-1.4.7-1.4 1.7v3.1h-2.9z"/>',
    'fill="currentColor"',
  ),
  medium: SVG(
    '<ellipse cx="7.5" cy="12" rx="5" ry="5.5"/><ellipse cx="16.5" cy="12" rx="2.6" ry="5.2"/><rect x="21" y="7" width="1.6" height="10" rx=".8"/>',
    'fill="currentColor"',
  ),
  globe: SVG(
    '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.6 2.4 4 5.6 4 9s-1.4 6.6-4 9c-2.6-2.4-4-5.6-4-9s1.4-6.6 4-9z"/>',
    'fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"',
  ),
  moon: SVG('<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/>', 'fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"'),
  note: SVG('<path d="M9 17.5V6l10-2v11.5"/><circle cx="6.5" cy="17.5" r="2.5" fill="currentColor"/><circle cx="16.5" cy="15.5" r="2.5" fill="currentColor"/>', 'fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"'),
};

export function iconoPara(url) {
  const host = new URL(url).hostname;
  if (host.endsWith("github.com")) return "github";
  if (host.endsWith("linkedin.com")) return "linkedin";
  if (host.endsWith("medium.com")) return "medium";
  return "globe";
}

const TEMA_INICIAL = `try{var t=localStorage.getItem("tema");if(t==="dark"||t==="light")document.documentElement.dataset.theme=t}catch(e){}`;

const SCRIPT = `(function(){
  var d=document,root=d.documentElement,tema=d.getElementById("tema");
  tema.hidden=false;
  tema.setAttribute("aria-pressed",String(root.dataset.theme==="dark"));
  tema.addEventListener("click",function(){
    var oscuro=root.dataset.theme==="dark";
    root.dataset.theme=oscuro?"light":"dark";
    tema.setAttribute("aria-pressed",String(!oscuro));
    try{localStorage.setItem("tema",root.dataset.theme)}catch(e){}
  });
})();`;

/** "a, b, c e d": une con coma y la conjunción correcta ("e" antes de i). */
export function unir(items) {
  if (items.length < 2) return items.join("");
  const ultimo = items[items.length - 1];
  const y = /^h?i(?!e|a|o|u)/i.test(ultimo) ? "e" : "y";
  return `${items.slice(0, -1).join(", ")} ${y} ${ultimo}`;
}

export function renderIndex(data) {
  const { site, bio, profiles, interests, experience, writes_in } = data;

  const iconos = profiles
    .map(
      (p) =>
        `<li><a class="icono" href="${esc(p.url)}" rel="me" aria-label="${esc(p.label)}" title="${esc(p.label)}">${ICONOS[iconoPara(p.url)]}</a></li>`,
    )
    .join("\n            ");

  const intereses = interests
    .map((i) => `<li>${i.url ? `<a href="${esc(i.url)}">${esc(i.label)}</a>` : esc(i.label)}</li>`)
    .join("\n              ");

  const escribo = writes_in
    .map((v) => `<li><a href="${esc(v.url)}">${esc(v.label)}</a></li>`)
    .join("\n                ");

  const avatar = site.avatar
    ? `<img src="${esc(site.avatar)}" alt="Retrato de ${esc(site.name)}" width="184" height="184" />`
    : `<span class="monograma" aria-hidden="true">${esc(site.handle[0])}</span>`;

  const ld = {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    "@id": `${site.url}#perfil`,
    url: site.url,
    name: `${site.handle}, ${site.name}`,
    inLanguage: site.lang,
    mainEntity: {
      "@type": "Person",
      "@id": `${site.url}#persona`,
      name: site.name,
      alternateName: site.handle,
      url: site.url,
      description: bio,
      jobTitle: site.role,
      worksFor: { "@type": "Organization", name: site.org },
      knowsAbout: experience,
      homeLocation: { "@type": "Country", name: "Chile" },
      sameAs: profiles.map((p) => p.url),
    },
  };

  return `<!doctype html>
<html lang="${esc(site.lang)}">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${esc(site.handle)} · ${esc(site.name)}</title>
    <meta name="description" content="${esc(bio)}" />
    <meta name="author" content="${esc(site.name)}" />
    <meta name="robots" content="index,follow" />
    <meta name="color-scheme" content="light dark" />
    <meta name="theme-color" content="#002b1a" />
    <link rel="canonical" href="${esc(site.url)}" />
    <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
    <link rel="stylesheet" href="/styles.css" />
    <meta property="og:type" content="profile" />
    <meta property="og:locale" content="es_CL" />
    <meta property="og:title" content="${esc(site.handle)} · ${esc(site.name)}" />
    <meta property="og:description" content="${esc(bio)}" />
    <meta property="og:url" content="${esc(site.url)}" />
    <meta property="profile:username" content="${esc(site.handle)}" />
    <meta name="twitter:card" content="summary" />
    <script>${TEMA_INICIAL}</script>
    <script type="application/ld+json">
${JSON.stringify(ld, null, 2)}
    </script>
  </head>
  <body>
    <header class="barra">
      <nav class="nav" aria-label="Principal">
        <a class="marca" href="${esc(site.url)}">@${esc(site.handle)}</a>
        <button type="button" id="tema" class="boton-icono" aria-label="Cambiar entre modo claro y oscuro" aria-pressed="false" hidden>${ICONOS.moon}</button>
      </nav>
    </header>

    <main>
      <section id="bio" class="hero" aria-label="Presentación">
        <div class="hero-grid">
          <div class="perfil">
            <div class="avatar">
              ${avatar}
              <span class="insignia" title="Música">${ICONOS.note}</span>
            </div>
            <p class="nombre">${esc(site.name)}</p>
            <h1 class="handle"><span class="mark">@${esc(site.handle)}</span></h1>
            <p class="cargo">${esc(site.role)}</p>
            <p class="org">${esc(site.org)}</p>
            <p class="lugar">${esc(site.place)}</p>
            <ul class="iconos">
            ${iconos}
            </ul>
          </div>
          <div class="sobre-mi">
            <h2>Sobre mí</h2>
            <p class="bio">${esc(bio)}</p>
            <p class="experiencia">Uso mi experiencia en ${esc(unir(experience))}, para construir sistemas robustos y escalables.</p>
            <p><a class="boton" href="${esc(site.cta.url)}">${esc(site.cta.label)}</a></p>
            <div class="dos-col">
              <div>
                <h2 class="h-menor">Intereses</h2>
                <ul class="lista">
                ${intereses}
                </ul>
              </div>
              <div>
                <h2 class="h-menor">Escribo en</h2>
                <ol class="lista">
                ${escribo}
                </ol>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>

    <script>${SCRIPT}</script>
  </body>
</html>
`;
}

export function renderSitemap(data) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${esc(data.site.url)}</loc></url>
</urlset>
`;
}

export function renderRobots(data) {
  return `User-agent: *
Allow: /

Sitemap: ${data.site.url}sitemap.xml
`;
}

export function renderLlms(data) {
  const { site, bio, profiles, references } = data;
  return `# ${site.handle}

> ${bio}

Nombre: ${site.name}
Usuario público: @${site.handle}
Cargo: ${site.role}, ${site.org}
Experiencia: ${unir(data.experience)}
Ubicación: ${site.place}
Idioma: español (Chile)

## Perfil canónico
- ${site.url}

## Perfiles
${profiles.map((p) => `- ${p.label}: ${p.url}`).join("\n")}

## Escritura publicada
${[...references]
  .sort((a, b) => b.date.localeCompare(a.date))
  .map((r) => `- [${r.title}](${r.url}), ${r.source}, ${r.date} (${r.kind.toLowerCase()})`)
  .join("\n")}
`;
}

function main() {
  const data = load();
  writeFileSync(join(ROOT, "index.html"), renderIndex(data));
  writeFileSync(join(ROOT, "sitemap.xml"), renderSitemap(data));
  writeFileSync(join(ROOT, "robots.txt"), renderRobots(data));
  writeFileSync(join(ROOT, "llms.txt"), renderLlms(data));
  console.log(`Sitio generado: ${data.references.length} referencias`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
