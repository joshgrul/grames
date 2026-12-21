// Rebuild the licensed games from pinned releases. Nothing from Coolmath is downloaded here.
// Keep dependency downloads out of the player's browser and never run upstream build scripts.
import { createHash } from "node:crypto";
import { copyFile, mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { unzipSync } from "fflate";

const manifest = JSON.parse(
  await readFile(new URL("archives.json", import.meta.url), "utf8")
);
const cache = "node_modules/.cache/grames-classics";
const output = "public/classics";
const sha = (bytes) => createHash("sha256").update(bytes).digest("hex");

async function download(name, { url, sha256 } = manifest[name]) {
  const file = join(cache, sha256);
  const hit = await readFile(file).catch(() => null);
  if (hit && sha(hit) === sha256) return hit;
  let bytes;
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(45000) });
      if (!r.ok) throw new Error(`HTTP ${r.status}: ${name}`);
      bytes = Buffer.from(await r.arrayBuffer());
      break;
    } catch (err) {
      if (i === 2) throw err;
      await delay(500 * 2 ** i);
    }
  }
  if (sha(bytes) !== sha256)
    throw new Error(
      `Unrecognized ${name} archive. Review the upstream source before updating its checksum.`
    );
  await writeFile(file, bytes);
  return bytes;
}

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[char]);
}

async function prepareFlashGame(game, allowLinks) {
  const bytes = await download(game.id, game);
  const swf = game.swf ? unzipSync(bytes, {
    filter: ({ name }) => name === game.swf,
  })[game.swf] : bytes;
  if (!swf || !/^[CFZ]WS$/.test(Buffer.from(swf.subarray(0, 3)).toString())) {
    throw new Error(`Invalid or missing Flash file for ${game.id}`);
  }

  const dir = join(output, game.id);
  await mkdir(dir, { recursive: true });
  await writeFile(join(dir, "game.swf"), swf);
  await writeFile(join(dir, "index.html"), `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self' https://cdn.ruffle.rs/pub/swz/; media-src 'self' blob:; worker-src 'self' blob:; object-src 'none'; base-uri 'none'; form-action 'none'">
<title>${escapeHtml(game.title)}</title>
<link rel="stylesheet" href="/classics/flash-player.css">
<script src="/classics/grames-bridge.js" data-game="${escapeHtml(game.id)}"></script>
<script defer src="/classics/ruffle/ruffle.js"></script>
<script defer src="/classics/flash-player.js"></script>
</head>
<body><main id="flash-stage" data-allow-links="${allowLinks}" aria-label="${escapeHtml(game.title)}"></main></body>
</html>`);
}

async function prepareRuffle() {
  const source = "node_modules/@ruffle-rs/ruffle";
  const dest = join(output, "ruffle");
  await mkdir(dest, { recursive: true });
  for (const name of await readdir(source)) {
    if (/^(LICENSE_|ruffle\.js$)|\.wasm$/.test(name)) {
      await copyFile(join(source, name), join(dest, name));
    }
  }
}

// Exclude authoring files, unused alternate builds and third-party fonts or sound
// effects whose licenses differ from those of the games. See public/classics/LICENSES.md.
function include(id, name) {
  if (
    !name ||
    /(^|\/)\.|\/$|\.(zip|psd|sketch|coffee|lock|sh|m4a|appcache|webapp)$|^(CNAME|package(-lock)?\.json|deploy\.sh|editor\.html)$/.test(
      name
    )
  )
    return false;
  if (/^(gruntfile.js|Gruntfile.js|min.html|gulpfile.js)$/.test(name))
    return false;
  if (id === "adarkroom" && /^(doc|tools)\//.test(name)) return false;
  if (id === "hextris" && name === "a.js") return false;
  if (id === "hexahedral") return /^(build\/|LICENSE|README)/.test(name);
  if (
    id === "hexgl" &&
    /^(bkcore\.coffee\/tests\.html|textures\.full|libs\/Editor|css\/BebasNeue)/.test(name)
  )
    return false;
  if (id === "hextris" && /^style\/fonts\//.test(name)) return false;
  if (
    id === "trust" &&
    /FuturaHandwritten|^assets\/sounds\/(machine_start|button.|bonk|scratch_.*)\.mp3/.test(
      name
    )
  )
    return false;
  if (id === "tower-game" && /^(src\/|assets\/wenxue)/.test(name)) return false;
  if (id === "particle-clicker" && /^fonts\//.test(name)) return false;
  if (id === "parity" && /^(branding|generator)\//.test(name)) return false;
  if (id === "onoff" && /^(refs|bin)\//.test(name)) return false;
  if (
    id === "underrun" &&
    /^(build\/|source\/html-template.html|shrinkit.js)/.test(name)
  )
    return false;
  if (["2048-classic", "2584"].includes(id) && name.startsWith("style/fonts/"))
    return false;
  return true;
}

function prepareHtml(id, html) {
  // Remove analytics loaders, ads, social widgets and remote font dependencies.
  html = html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, (tag) =>
      /GoogleAnalyticsObject|google-analytics\.com|googletagmanager|googlesyndication|adsbygoogle|clay_sdk|connect\.facebook|platform.twitter|flattr\.com|function gtag\(/i.test(
        tag
      )
        ? ""
        : tag
    )
    .replace(
      /<ins class="adsbygoogle"[^>]*><\/ins>|<iframe\b[^>]*>[\s\S]*?<\/iframe>|<link [^>]*fonts\.googleapis\.com[^>]*>/gi,
      ""
    )
    .replaceAll('href="/favicon.ico"', 'href="favicon.ico"')
    .replaceAll("http://hexgl.bkcore.com/favicon.png", "favicon.png")
    .replaceAll(
      "https://ajax.googleapis.com/ajax/libs/jquery/1.10.1/jquery.min.js",
      "lib/jquery.min.js"
    )
    .replaceAll(
      "//ajax.googleapis.com/ajax/libs/jquery/2.1.1/jquery.min.js",
      "js/external/jquery-2.1.1.min.js"
    )
    .replaceAll(
      "//ajax.googleapis.com/ajax/libs/angularjs/1.3.0-beta.17/angular.min.js",
      "js/external/angular-1.3.0-beta.17.min.js"
    )
    .replaceAll(
      "//maxcdn.bootstrapcdn.com/bootstrap/3.3.1/js/bootstrap.min.js",
      "js/external/bootstrap-3.3.1.min.js"
    )
    .replaceAll(
      "//maxcdn.bootstrapcdn.com/font-awesome/4.2.0/css/font-awesome.min.css",
      "../hextris/style/fa/css/font-awesome.min.css"
    )
    .replaceAll("loadTexture('/", "loadTexture('")
    .replace(/@font-face\s*\{[^}]*wenxue[^}]*\}/gi, "")
    .replace(
      /This site is the official version of 2048\.[^<]*/,
      "This is an independent installation of 2048. Original game at "
    )
    .replace(/target-densitydpi=160dpi,\s*/gi, "")
    .replace(
      " All other apps or sites are derivatives or fakes, and should be used with caution.",
      ""
    )
    .replace("JSON.Stringify(", "JSON.stringify(");
  if (id === "hextris") {
    html = html.replace(
      "</head>",
      "<style>#socialShare, .rrssb-buttons, #androidBadge, #iOSBadge {display:none!important}</style></head>"
    );
  }
  if (id === "adarkroom") {
    html = html.replace(
      "if(lang && lang != 'en')",
      "if(lang && lang != 'en' && /^[a-z]{2}(_[A-Za-z]{2})?$/.test(lang))"
    );
  }
  if (id === "0hh1" || id === "0hn0") {
    html = html.replace(
      "active: function()",
      "inactive: function(){ app.fontsLoaded(); }, active: function()"
    );
  }
  // Keep outbound content off the game origin and restrict runtime resources to the local build.
  const head = `<head>
<meta charset="utf-8">
<meta name="robots" content="noindex">
<meta http-equiv="Content-Security-Policy" content="default-src 'self' data: blob:; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; object-src 'none'; connect-src 'self' data: blob:; worker-src 'self' blob:; frame-src 'none'; base-uri 'self'; form-action 'none'">
<base href="/classics/${id}/index.html">
<!-- GRames integration, 2026-12-20. Credits, source and modifications in /classics/LICENSES.md -->
<script src="/classics/grames-bridge.js" data-game="${id}"></script>`;
  if (!html.includes("<head>")) throw new Error("Missing head in " + id);
  return html.replace("<head>", head);
}

async function prepare(id) {
  const zip = unzipSync(await download(id));
  const files = new Map();
  for (const [path, bytes] of Object.entries(zip)) {
    const name = path.slice(path.indexOf("/") + 1);
    if (/^\/|\\|(^|\/)\.\.(\/|$)|:/.test(name))
      throw new Error("Invalid archive path");
    if (!include(id, name)) continue;
    const dest =
      id === "hexahedral"
        ? name.replace(/^build\//, "")
        : id === "underrun" && name === "index-debug.html"
        ? "index.html"
        : name;
    files.set(dest, Buffer.from(bytes));
  }
  const change = (name, f) =>
    files.set(name, f(files.get(name).toString("utf8")));
  change("index.html", (html) => prepareHtml(id, html));
  if (id === "hexahedral") {
    for (const name of ["bundle.js", "bundle.css"])
      files.set(
        name,
        await readFile(new URL("hexahedral/" + name, import.meta.url))
      );
  }
  if (id === "cube-composer") {
    for (const file of ["main.js", "main.css"])
      files.set("dist/" + file, await download(file));
  }
  if (id === "particle-clicker") {
    for (const file of [
      "angular-1.3.0-beta.17.min.js",
      "bootstrap-3.3.1.min.js",
      "jquery-2.1.1.min.js",
    ])
      files.set("js/external/" + file, await download(file));
    change("css/bootstrap.min.css", (css) =>
      css.replace(/@font-face\s*\{[^}]+\}/gi, "")
    );
  }
  if (id === "trust") {
    for (const name of [
      "css/slides.css",
      "notes/notes.css",
      "peeps/peeps.css",
    ]) {
      change(name, (css) =>
        css
          .replace(/@font-face\s*\{[^}]+\}/gi, "")
          .replaceAll("FuturaHandwritten", "Arial")
      );
    }
    // Use only the game's CC0 cues. Do not redistribute the noncommercial click pack.
    for (const sound of [
      "button1",
      "button2",
      "button3",
      "machine_start",
      "bonk",
      "scratch_in",
      "scratch_out",
    ]) {
      files.set(
        "assets/sounds/" + sound + ".mp3",
        files.get(
          "assets/sounds/" +
            (sound.startsWith("scratch") ? "whoosh" : "coin_insert") +
            ".mp3"
        )
      );
    }
  }
  if (id === "hexgl") {
    files.set("css/fonts.css", "body { font-family: Arial, sans-serif }");
    change("bkcore/hexgl/HexGL.js", (js) =>
      js.replace("JSON.Stringify(", "JSON.stringify(")
    );
  }
  if (id === "hextris") {
    change("style/style.css", (css) =>
      css
        .replace(/@font-face\s*\{[^}]+\}/gi, "")
        .replace(/font-family:\s*['"]?Exo['"]?/g, "font-family: sans-serif")
    );
    const notice =
      "// GRames, 2026-12-20. Removed remote loaders. GPL-3.0-or-later.\n";
    change(
      "js/main.js",
      (js) => notice + js.slice(0, js.lastIndexOf("(function(){"))
    );
    change(
      "js/initialization.js",
      (js) =>
        notice +
        js
          .replace(
            /\(function\(i, s, o, g, r, a, m\)[\s\S]*?ga\('send', 'pageview'\);/,
            ""
          )
          .replace("$(window).unload(", '$(window).on("pagehide", ')
    );
  }
  if (id === "2048-classic" || id === "2584") {
    change(
      "style/main.css",
      (css) =>
        css.replace("@import url(fonts/clear-sans.css);", "") +
        "\nbody {margin: 12px auto} .game-container {margin-top: 12px} .game-explanation {margin-top: 12px}"
    );
  }
  for (const [name, bytes] of files) {
    const file = join(output, id, name);
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, bytes);
  }
}

await mkdir(cache, { recursive: true });
const games = Object.keys(manifest).filter((key) =>
  manifest[key].url.startsWith("https://codeload.github.com/")
);
const queue = games.slice();
const flipline = JSON.parse(
  await readFile(new URL("flipline-games.json", import.meta.url), "utf8"),
);
const gamesbutler = JSON.parse(
  await readFile(new URL("gamesbutler-games.json", import.meta.url), "utf8"),
);
const notdoppler = JSON.parse(
  await readFile(new URL("notdoppler-games.json", import.meta.url), "utf8"),
);
const flash = [
  ...flipline.map((game) => ({ game, allowLinks: false })),
  ...[...gamesbutler, ...notdoppler].map((game) => ({ game, allowLinks: true })),
];
const flashCount = flash.length;
await Promise.all(
  Array.from({ length: 4 }, async () => {
    while (queue.length) await prepare(queue.shift());
    while (flash.length) {
      const { game, allowLinks } = flash.shift();
      await prepareFlashGame(game, allowLinks);
    }
  })
);
await prepareRuffle();
console.log(`Prepared ${games.length + flashCount} games from verified downloads.`);
