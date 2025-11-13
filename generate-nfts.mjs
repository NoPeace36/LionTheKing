// generate-nfts.mjs
import fs from "fs-extra";
import path from "path";
import dotenv from "dotenv";
import { createCanvas, loadImage } from "canvas";

dotenv.config();

const ASSETS_DIR = path.resolve("./assets");
const OUTPUT_DIR = path.join(ASSETS_DIR, "output");

// --- Конфигурация: избрани комбинации за 5 теста ---
// Всяка entry: базово име (без разширение) и списък от слоеве (in draw order)
const SPEC = [
  {
    id: "LTK001",
    name: "LionTheKing #001",
    type: "Common",
    layers: [
      "base/base.png",
      "crowns/crown_bronze.png",
      "gems/gem_ruby.png",
      "cloaks/cloak_red_gold.png",
      "scepters/scepter.png"
    ],
    description: "Common Lion — bronze crown, ruby, red-gold cloak."
  },
  {
    id: "LTK002",
    name: "LionTheKing #002",
    type: "Rare",
    layers: [
      "base/base.png",
      "crowns/crown_silver.png",
      "gems/gem_sapphire.png",
      "cloaks/cloak_blue_silver.png",
      "scepters/scepter.png"
    ],
    description: "Rare Lion — silver crown, sapphire, blue-silver cloak."
  },
  {
    id: "LTK003",
    name: "LionTheKing #003",
    type: "Epic",
    layers: [
      "base/base.png",
      "crowns/crown_gold.png",
      "gems/gem_diamond.png",
      "cloaks/cloak_green_bronze.png", // ако нямаш - сложи друг
      "orb.png" // ако използваш orb вместо scepter
    ],
    description: "Epic Lion — gold crown, diamond, premium cloak."
  },
  {
    id: "LTK004",
    name: "LionTheKing #004",
    type: "Legendary",
    layers: [
      "base/base.png",
      "crowns/crown_gold.png",
      "gems/gem_diamond.png",
      "cloaks/cloak_black_gold.png",
      "scepters/scepter.png"
    ],
    description: "Legendary Lion — gold crown, diamond, black-gold cloak."
  },
  {
    id: "LTK005",
    name: "LionTheKing #005",
    type: "Ultra Rare",
    layers: [
      "base/base.png",
      "crowns/crown_eternal.png",
      "gems/gem_cosmic.png",
      "cloaks/cloak_cosmic.png",
      "orb.png"
    ],
    description: "Ultra Rare — eternal crown, cosmic gem & cloak."
  }
];

// --- Helper: create output dir
await fs.ensureDir(OUTPUT_DIR);

async function loadAndDrawLayers(layers, outFile) {
  // first load images to get size
  const images = [];
  for (const rel of layers) {
    const p = path.join(ASSETS_DIR, rel);
    if (!(await fs.pathExists(p))) {
      throw new Error(`Missing layer file: ${p}`);
    }
    images.push(await loadImage(p));
  }
  // use size of first image (base)
  const width = images[0].width;
  const height = images[0].height;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext("2d");

  // draw in order
  for (const img of images) {
    ctx.drawImage(img, 0, 0, width, height);
  }

  const outStream = fs.createWriteStream(outFile);
  const stream = canvas.createPNGStream();
  await new Promise((resolve, reject) => {
    stream.pipe(outStream);
    outStream.on("finish", resolve);
    outStream.on("error", reject);
  });
}

function makeMetadata(specEntry, imageUriPlaceholder) {
  const attributes = [
    { trait_type: "Type", value: specEntry.type }
    // Допълни с други traits ако искаш (Crown, Gem, Cloak...) — можем да парснем имената на файловете
  ];

  // опит за екстракция на trait стойности от имена на файлове
  const crown = specEntry.layers.find(l => l.startsWith("crowns/"));
  if (crown) attributes.push({ trait_type: "Crown", value: path.basename(crown, ".png").replace("crown_", "") });

  const gem = specEntry.layers.find(l => l.startsWith("gems/"));
  if (gem) attributes.push({ trait_type: "Gem", value: path.basename(gem, ".png").replace("gem_", "") });

  const cloak = specEntry.layers.find(l => l.startsWith("cloaks/"));
  if (cloak) attributes.push({ trait_type: "Cloak", value: path.basename(cloak, ".png").replace("cloak_", "") });

  return {
    name: specEntry.name,
    symbol: "LTK",
    description: specEntry.description,
    image: imageUriPlaceholder || `output/${specEntry.id}.png`,
    external_url: "",
    attributes,
    seller_fee_basis_points: 500, // пример 5%
    properties: {
      files: [{ uri: imageUriPlaceholder || `output/${specEntry.id}.png`, type: "image/png" }],
      category: "image"
    }
  };
}

async function main() {
  console.log("Generating NFTs...");
  for (const spec of SPEC) {
    try {
      const pngOut = path.join(OUTPUT_DIR, `${spec.id}.png`);
      const jsonOut = path.join(OUTPUT_DIR, `${spec.id}.json`);

      console.log(`- Generating ${spec.id} -> ${pngOut}`);
      await loadAndDrawLayers(spec.layers, pngOut);

      // metadata: image field left as local path — later upload-to-ipfs will replace with ipfs://...
      const metadata = makeMetadata(spec, null);
      await fs.writeJson(jsonOut, metadata, { spaces: 2 });
      console.log(`  ✔ Created ${spec.id}.png and ${spec.id}.json`);
    } catch (err) {
      console.error(`  ❌ Failed to generate ${spec.id}:`, err.message);
    }
  }
  console.log("Done. Check assets/output for PNG and JSON files.");
}

main().catch(err => {
  console.error("Fatal:", err);
  process.exit(1);
});
