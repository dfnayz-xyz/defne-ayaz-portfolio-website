// Writes the search-engine and AI-crawler copies of the site from works.js:
//   - the project list inside index.html (between the SEO-ROWS markers), so crawlers that
//     don't run JavaScript still read every project; the site's script replaces it on load
//   - llms.txt, a plain-text summary for AI tools
//   - sitemap.xml
// Run after adding or editing a project:  node seo/build.js
const fs = require("fs");
const path = require("path");
const root = path.join(__dirname, "..");
const SITE = "https://defneayaz.com/";

const ctx = {};
new Function("out", fs.readFileSync(path.join(root, "works.js"), "utf8") +
  ";out.WORKS = WORKS; out.AWARDS = AWARDS;")(ctx);
const { WORKS, AWARDS } = ctx;
WORKS.forEach((w, i) => (w.no = WORKS.length - i));

const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const pad2 = n => String(n).padStart(2, "0");
const fgOn = hex => {
  const n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  return 0.299 * r + 0.587 * g + 0.114 * b > 150 ? "#000" : "#fff";
};

// same markup as the rows app.js draws, plus a screen-reader description
const rows = WORKS.map(w => `<li style="--a:${w.a};--b:${w.b};--t:${w.t};--t2:${fgOn(w.b)}" id="w-${w.slug}">
      <a class="row" href="#${w.slug}">
        <span class="no">${pad2(w.no)}</span>
        <span class="t"><span class="nm">${esc(w.title)}</span><span class="sub">${w.year}</span></span>
        <span class="x">${esc(w.ctx || "")}</span>
        <span class="y">${w.year}</span>
        <span class="tab">+</span>
      </a>
      <p class="sr">${esc(w.text)} Work: ${esc(w.tags.join(", "))}.${w.made ? ` Made with: ${esc(w.made)}.` : ""}</p>
    </li>`).join("\n    ");

const idx = path.join(root, "index.html");
let html = fs.readFileSync(idx, "utf8");
const re = /(<!-- SEO-ROWS -->)[\s\S]*?(<!-- \/SEO-ROWS -->)/;
if (!re.test(html)) throw new Error("index.html is missing the <!-- SEO-ROWS --> markers");
html = html.replace(re, `$1\n    ${rows}\n    $2`);
fs.writeFileSync(idx, html);

// llms.txt
const byTag = {};
WORKS.forEach(w => w.tags.forEach(t => (byTag[t] = byTag[t] || []).push(w.title)));
const llms = `# Defne Ayaz

> Defne Ayaz is a freelance graphic designer based in New York and Los Angeles. She works across branding and visual identity, editorial and book design, motion graphics, event flyers and posters, guerrilla marketing and web design, with a practice focused on visual identity, publishing and contemporary culture. BFA in Design, School of Visual Arts (2026).

Contact: info@defneayaz.com · +1 917 257 6413 · ${SITE}
Available for: freelance and contract graphic design in New York, Los Angeles and remotely.

## Services

- Branding and visual identity: logotypes, identity systems, social media design, stationery
- Editorial design: books, magazines, zines, publications
- Motion graphics: animated flyers, trailers, social content
- Flyers and posters: events, nightlife, film, music
- Guerrilla marketing: wheatpasting, street campaigns
- Web design: portfolio, publication and brand websites, designed and built in code
- Print and packaging: Riso printing, album and vinyl packaging, product packaging

## Selected clients and collaborators

Stanford University (SILICON), Turtle Conservancy, Consumer Aesthetics Research Institute, Not That Deep Gallery, Center for Book Arts, Meanwhile Getting Meaner, Kenopro79.

## Experience

- Junior Designer, For Good Measure, New York (2026)
- Junior Designer, FAREWELL NYC, New York (2026)
- Creative Production Assistant, Adam Lippes, New York (2024–2025)

## Projects

${WORKS.map(w => `- ${w.title} (${w.year}${w.ctx ? `, ${w.ctx}` : ""}): ${w.text} [${w.tags.join(", ")}]`).join("\n")}

## Recognition

${AWARDS.map(([a, y]) => `- ${a}${String(a).includes(String(y)) ? "" : `, ${y}`}`).join("\n")}
`;
fs.writeFileSync(path.join(root, "llms.txt"), llms);

const today = new Date().toISOString().slice(0, 10);
fs.writeFileSync(path.join(root, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${SITE}</loc><lastmod>${today}</lastmod></url>
  <url><loc>${SITE}llms.txt</loc><lastmod>${today}</lastmod></url>
</urlset>
`);
console.log(`wrote ${WORKS.length} rows, llms.txt, sitemap.xml`);
