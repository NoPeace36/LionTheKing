import fs from "fs";
import path from "path";
import axios from "axios";
import FormData from "form-data";
import dotenv from "dotenv";

dotenv.config();

const PINATA_JWT = process.env.PINATA_JWT;
const assetsDir = path.join(process.cwd(), "assets");
const uploadedFile = "uploaded.json";

if (!PINATA_JWT) {
  console.error("❌ Не е намерен PINATA_JWT в .env");
  process.exit(1);
}

const uploadFile = async (filePath) => {
  const url = "https://api.pinata.cloud/pinning/pinFileToIPFS";
  const data = new FormData();
  const fileStream = fs.createReadStream(filePath);
  data.append("file", fileStream);

  try {
    const res = await axios.post(url, data, {
      maxBodyLength: "Infinity",
      headers: {
        Authorization: `Bearer ${PINATA_JWT}`,
        ...data.getHeaders(),
      },
    });
    return `https://gateway.pinata.cloud/ipfs/${res.data.IpfsHash}`;
  } catch (err) {
    throw new Error(`Грешка при качване (${path.basename(filePath)}): ${err.response?.data || err.message}`);
  }
};

const main = async () => {
  const files = fs.readdirSync(assetsDir).filter(f => f.endsWith(".json"));
  const uploaded = {};

  for (const file of files) {
    const fullPath = path.join(assetsDir, file);
    console.log(`🚀 Качване на ${file}...`);
    try {
      const url = await uploadFile(fullPath);
      uploaded[file] = url;
      console.log(`✅ Качен: ${url}`);
    } catch (err) {
      console.error(`❌ ${err.message}`);
    }
  }

  fs.writeFileSync(uploadedFile, JSON.stringify(uploaded, null, 2));
  console.log("\n📦 Всички файлове са качени успешно!");
  console.log(`💾 IPFS линковете са записани в ${uploadedFile}`);
};

main();
