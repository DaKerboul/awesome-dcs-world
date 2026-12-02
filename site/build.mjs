// Generates site/dist/index.html from README.md (English only, no dependencies).
// Usage: node site/build.mjs
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const readme = readFileSync(join(root, "README.md"), "utf8").replaceAll("\r\n", "\n");
const body = readme.slice(readme.indexOf("\n---\n"), readme.indexOf("\n## Contributing"));

const entries = [];
let section = "", sub = "";
for (const line of body.split("\n")) {
  let m;
  if ((m = line.match(/^## (.+)/))) { section = m[1].trim(); sub = ""; continue; }
  if ((m = line.match(/^### (.+)/))) { sub = m[1].trim(); continue; }
  if (!(m = line.match(/^- \[([^\]]+)\]\(([^)]+)\)\s*((?:`\[[^\]]+\]`\s*)*)(?:—\s*(.*))?$/))) continue;
  const badges = [...m[3].matchAll(/\[(\w+)\]/g)].map((b) => b[1].toLowerCase());
  entries.push({
    name: m[1], url: m[2], desc: (m[4] || "").trim(),
    topic: section, sub, free: !badges.includes("paid"),
    active: !badges.includes("inactive"), wip: badges.includes("wip"),
  });
}
if (!entries.length) throw new Error("No entries parsed from README.md");

const data = JSON.stringify(entries).replace(/</g, "\u003c");
const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>awesome-dcs-world</title>
<meta name="description" content="A curated list of tools, resources, guides, and communities for DCS World.">
<style>
:root{color-scheme:light dark;--bg:#fff;--fg:#1b1f24;--mut:#667;--card:#f4f6f8;--acc:#2563eb;--bd:#d8dde3}
@media(prefers-color-scheme:dark){:root{--bg:#10141a;--fg:#e6e9ee;--mut:#9aa4b2;--card:#182029;--acc:#6ea0ff;--bd:#2a3541}}
*{box-sizing:border-box}body{margin:0;font:16px/1.5 system-ui,sans-serif;background:var(--bg);color:var(--fg)}
main{max-width:960px;margin:0 auto;padding:1.5rem 1rem 4rem}
h1{margin:.2rem 0}p.lead{color:var(--mut);margin-top:0}
.bar{display:flex;flex-wrap:wrap;gap:.6rem;align-items:center;position:sticky;top:0;background:var(--bg);padding:.6rem 0;border-bottom:1px solid var(--bd)}
input[type=search],select{font:inherit;padding:.5rem .7rem;border:1px solid var(--bd);border-radius:8px;background:var(--card);color:inherit}
input[type=search]{flex:1 1 240px}label{display:flex;gap:.3rem;align-items:center;font-size:.95rem}
#count{color:var(--mut);margin:.8rem 0}
ul{list-style:none;padding:0;margin:0;display:grid;gap:.6rem}
li{background:var(--card);border:1px solid var(--bd);border-radius:10px;padding:.7rem .9rem}
li a{color:var(--acc);font-weight:600;text-decoration:none}li a:hover{text-decoration:underline}
.meta{font-size:.8rem;color:var(--mut)}.tag{font-size:.7rem;border:1px solid var(--bd);border-radius:99px;padding:0 .45rem;margin-left:.3rem}
.desc{margin:.2rem 0}footer{margin-top:2rem;color:var(--mut);font-size:.9rem}footer a{color:var(--acc)}
</style></head><body><main>
<h1>awesome-dcs-world</h1>
<p class="lead">A curated list of tools, resources, guides, and communities for DCS World.</p>
<div class="bar">
<input id="q" type="search" placeholder="Search ${entries.length} entries…" aria-label="Search">
<select id="topic" aria-label="Topic"><option value="">All topics</option></select>
<label><input id="free" type="checkbox"> Free only</label>
<label><input id="active" type="checkbox"> Active only</label>
</div>
<div id="count" aria-live="polite"></div>
<ul id="list"></ul>
<footer>Generated from the <a href="https://github.com/DaKerboul/awesome-dcs-world">README</a>. Contributions welcome.</footer>
</main>
<script>
const E=${data};
const $=id=>document.getElementById(id);
const topics=[...new Set(E.map(e=>e.topic))];
for(const t of topics){const o=document.createElement("option");o.value=o.textContent=t;$("topic").append(o)}
function render(){
  const q=$("q").value.toLowerCase().trim(),t=$("topic").value,f=$("free").checked,a=$("active").checked;
  const r=E.filter(e=>(!t||e.topic===t)&&(!f||e.free)&&(!a||e.active)&&(!q||(e.name+" "+e.desc+" "+e.topic+" "+e.sub).toLowerCase().includes(q)));
  $("count").textContent=r.length+" of "+E.length+" entries";
  const ul=$("list");ul.replaceChildren(...r.map(e=>{
    const li=document.createElement("li"),h=document.createElement("div"),A=document.createElement("a");
    A.href=e.url;A.textContent=e.name;A.rel="noopener";h.append(A);
    for(const [on,l] of [[!e.free,"paid"],[!e.active,"inactive"],[e.wip,"WIP"]])if(on){const s=document.createElement("span");s.className="tag";s.textContent=l;h.append(s)}
    const d=document.createElement("p");d.className="desc";d.textContent=e.desc;
    const m=document.createElement("div");m.className="meta";m.textContent=e.topic+(e.sub?" › "+e.sub:"");
    li.append(h,d,m);return li}));
  const p=new URLSearchParams();if(q)p.set("q",q);if(t)p.set("topic",t);if(f)p.set("free","1");if(a)p.set("active","1");
  history.replaceState(null,"",p.size?"?"+p:location.pathname);
}
const p=new URLSearchParams(location.search);
$("q").value=p.get("q")||"";$("topic").value=p.get("topic")||"";$("free").checked=p.has("free");$("active").checked=p.has("active");
for(const id of ["q","topic","free","active"])$(id).addEventListener("input",render);
render();
</script></body></html>
`;
const out = join(root, "site", "dist");
mkdirSync(out, { recursive: true });
writeFileSync(join(out, "index.html"), html);
console.log(`Built ${entries.length} entries in ${topics_count(entries)} topics -> site/dist/index.html`);
function topics_count(e) { return new Set(e.map((x) => x.topic)).size; }
