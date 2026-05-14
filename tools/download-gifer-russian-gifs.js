const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const outDir = path.join(root, "SDVG Panel", "client", "assets", "gifs");
const targetCount = Number(process.env.SDVG_GIF_COUNT || 120);
const maxBytes = Number(process.env.SDVG_MAX_GIF_BYTES || 8 * 1024 * 1024);
const sources = [
  { kind: "tag", value: "русский" },
  { kind: "category", value: "Эмоции" },
];

fs.mkdirSync(outDir, { recursive: true });

async function fetchJson(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Request failed ${response.status}: ${url}`);
  }
  return response.json();
}

async function download(url, index) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Download failed ${response.status}: ${url}`);
  }

  const bytes = Buffer.from(await response.arrayBuffer());
  if (!bytes.length || bytes.length > maxBytes) {
    return null;
  }

  const name = `gifer-rus-${String(index).padStart(3, "0")}.gif`;
  fs.writeFileSync(path.join(outDir, name), bytes);
  return { name, bytes: bytes.length };
}

async function main() {
  for (const file of fs.readdirSync(outDir)) {
    if (file.toLowerCase().endsWith(".gif")) {
      fs.unlinkSync(path.join(outDir, file));
    }
  }

  const candidates = [];
  for (const source of sources) {
    for (let skip = 0; candidates.length < targetCount * 6 && skip < 720; skip += 60) {
      const params = new URLSearchParams({
        limit: "60",
        skip: String(skip),
      });
      params.set(source.kind, source.value);

      const url = "https://gifer.com/api/media?" + params.toString();
      const media = await fetchJson(url);
      for (const item of media) {
        if (item && item.id) {
          const gifUrl = `https://i.gifer.com/embedded/download/${item.id}.gif`;
          if (!candidates.includes(gifUrl)) {
            candidates.push(gifUrl);
          }
        }
      }
    }
  }

  const downloaded = [];
  for (const url of candidates) {
    if (downloaded.length >= targetCount) {
      break;
    }

    try {
      const result = await download(url, downloaded.length + 1);
      if (!result) {
        continue;
      }
      downloaded.push(result);
      process.stdout.write(".");
    } catch (error) {
      process.stderr.write(`\n${error.message}\n`);
    }
  }

  console.log(`\nDownloaded ${downloaded.length} GIFs from Gifer`);
  console.log(`Max size: ${Math.round(maxBytes / 1024 / 1024)} MB`);
  console.log(outDir);

  if (downloaded.length < Math.min(80, targetCount)) {
    throw new Error("Downloaded too few GIFs; raise SDVG_MAX_GIF_BYTES or check Gifer source pages.");
  }
}

main().catch((error) => {
  console.error(error.stack || error.message);
  process.exit(1);
});
