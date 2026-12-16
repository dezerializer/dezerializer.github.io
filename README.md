# dezerializer.github.io

Sitio personal estático de **dezerializer** (Daniel Escobar Rodríguez).
Sin frameworks, sin analítica y sin recursos de terceros.

## Qué es

Una sola pantalla (el hero): retrato, nombre, @dezerializer, cargo, experiencia, bio breve, tres intereses y
enlaces a perfiles. No guarda copias de textos.

Las 16 referencias a publicaciones (Portal Socialista y Medium) siguen en `data/references.json` y se publican
en `llms.txt`, pero ya no se muestran en la página.

Los ensayos de Medium siguen en **Manual de campo** (`manualdecampo.medium.com`). Esas URLs no se
modifican.

## Estructura

| Archivo | Función |
|---|---|
| `data/references.json` | Única fuente de datos: sitio, bio, perfiles y referencias |
| `scripts/build.mjs` | Genera `index.html`, `sitemap.xml`, `robots.txt` y `llms.txt` |
| `styles.css` | Diseño: blanco, negro y grises; azul rey en enlaces; verde matrix solo como resaltado |
| `test/site.test.mjs` | 28 pruebas: datos, enlaces, estructura de página, dominio, salida al día, contraste (claro, oscuro y hero) y cero recursos externos |

## Agregar una referencia (queda en `llms.txt`)

1. Añade un objeto a `references` en `data/references.json` (`date`, `title`, `source`, `kind`, `url`).
2. Ejecuta `npm test` (genera el sitio y corre las pruebas).
3. Haz commit de todo, incluidos los archivos generados.

Requiere Node 20 o superior. No hay dependencias que instalar.

## Diseño

- Tipografía: `"Helvetica Neue", Helvetica, Arial, sans-serif`. En Windows y Android cae a Arial.
- Azul rey `#2448D8`: 7,0:1 sobre blanco.
- Verde matrix `#00FF41`: solo como fondo (marca del nombre, selección y foco de enlaces) con tinta
  negra encima, 13,8:1. Nunca como color de texto; una prueba lo exige.

## Publicación

El dominio `dezerializer.github.io` existe cuando el usuario de GitHub se llama `dezerializer` y el
repositorio se llama exactamente `dezerializer.github.io`. Orden:

1. Cambiar el usuario de GitHub (Settings, Account, Change username).
2. Renombrar `manualdecampo.github.io` a `dezerializer.github.io`.
3. Reemplazar el contenido del repo por el de este paquete, `npm test` y push a `main`.
4. Corregir a mano los enlaces externos que apuntaban al dominio antiguo (perfiles, firmas, CV).

El dominio `manualdecampo.github.io` y sus URLs `/escritura/...` dejan de existir.

## Pendiente de confirmar

- Texto de la bio (es un borrador).
- Instagram: no está enlazado porque aún no hay cuenta `dezerializer`.
- Enlace de LinkedIn: se mantiene `in/manualdecampo`.
- No se verificó el sitio publicado en Pages: solo la versión local.
