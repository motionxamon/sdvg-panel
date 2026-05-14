const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const outDir = path.join(root, "SDVG Panel", "assets", "gifs");
const manifestPath = path.join(outDir, "local-gifs.js");

const queries = [
  "reaction meme",
  "confused reaction",
  "shocked meme",
  "office panic",
  "computer crash",
  "deadline reaction",
  "facepalm",
  "crying laughing",
  "what reaction",
  "nope reaction",
  "angry typing",
  "loading reaction"
];

const key = process.env.TENOR_KEY || "LIVDSRZULELA";
const targetCount = Number(process.env.SDVG_GIF_COUNT || 60);

fs.mkdirSync(outDir, { recursive: true });

async function search(query) {
  const url = "https://g.tenor.com/v1/search?" + new URLSearchParams({
    key,
    q: query,
    limit: "12",
    media_filter: "minimal",
    contentfilter: "medium"
  });

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Tenor search failed ${response.status} for ${query}`);
  }

  const payload = await response.json();
  return (payload.results || [])
    .map((item) => item.media && item.media[0] && item.media[0].tinygif && item.media[0].tinygif.url)
    .filter(Boolean);
}

async function download(url, index) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`GIF download failed ${response.status}: ${url}`);
  }

  const bytes = Buffer.from(await response.arrayBuffer());
  const name = `reaction-${String(index).padStart(3, "0")}.gif`;
  fs.writeFileSync(path.join(outDir, name), bytes);
  return `./assets/gifs/${name}`;
}

async function main() {
  const urls = [];

  for (const query of queries) {
    const found = await search(query);
    for (const url of found) {
      if (!urls.includes(url)) {
        urls.push(url);
      }
      if (urls.length >= targetCount) {
        break;
      }
    }
    if (urls.length >= targetCount) {
      break;
    }
  }

  const localPaths = [];
  for (let i = 0; i < urls.length; i += 1) {
    try {
      const localPath = await download(urls[i], i + 1);
      localPaths.push(localPath);
      process.stdout.write(".");
    } catch (error) {
      process.stderr.write(`\n${error.message}\n`);
    }
  }

  const js = `window.SDVG_LOCAL_GIFS = ${JSON.stringify(localPaths, null, 2)};\n`;
  fs.writeFileSync(manifestPath, js, "utf8");

  console.log(`\nDownloaded ${localPaths.length} GIFs`);
  console.log(manifestPath);
}

main().catch((error) => {
  fs.writeFileSync(manifestPath, "window.SDVG_LOCAL_GIFS = [];\n", "utf8");
  console.error(error.stack || error.message);
  process.exit(1);
});
