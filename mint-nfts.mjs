import fs from 'fs';
import dotenv from 'dotenv';
import { Keypair, Connection } from '@solana/web3.js';
import { Metaplex, keypairIdentity } from '@metaplex-foundation/js';

dotenv.config();

const SOLANA_RPC = process.env.SOLANA_RPC || 'https://api.devnet.solana.com';
const KEYPAIR_PATH = process.env.SOLANA_KEYPAIR;

const connection = new Connection(SOLANA_RPC, 'confirmed');
const secretKey = JSON.parse(fs.readFileSync(KEYPAIR_PATH));
const payer = Keypair.fromSecretKey(new Uint8Array(secretKey));

const mx = Metaplex.make(connection)
    .use(keypairIdentity(payer));

// Зареждане на uploaded.json
const uploadedData = JSON.parse(fs.readFileSync('./uploaded.json', 'utf-8'));

// Зареждане или създаване на minted.json
let mintedData = [];
if (fs.existsSync('./minted.json')) {
    mintedData = JSON.parse(fs.readFileSync('./minted.json', 'utf-8'));
}

// Проверка дали NFT вече е минтнат
function isMinted(name) {
    return mintedData.some(item => item.name === name);
}

// Главна функция за mint
async function mintNFTs() {
    for (let i = 0; i < uploadedData.length; i++) {
        const nftInfo = uploadedData[i];

        if (isMinted(nftInfo.name)) {
            console.log(`⚡ NFT #${nftInfo.name} вече е минтнат, пропускам...`);
            continue;
        }

        console.log(`🟢 Minting NFT #${nftInfo.name}...`);

        try {
            // Създаваме нов MintAccount за всяко NFT
            const mintAccount = Keypair.generate();

            // Mint на NFT
            const { nft } = await mx.nfts().create({
                uri: nftInfo.uri,
                name: `NFT #${nftInfo.name}`,
                sellerFeeBasisPoints: 500,
                mint: mintAccount, // използваме новосъздадения акаунт
            });

            console.log(`✅ NFT minted: ${nft.address.toBase58()}`);

            // Запис в minted.json
            mintedData.push({
                name: nftInfo.name,
                uri: nftInfo.uri,
                mintAddress: nft.address.toBase58(),
            });

            fs.writeFileSync('./minted.json', JSON.stringify(mintedData, null, 2));

        } catch (error) {
            console.error(`❌ Грешка при mint на NFT #${nftInfo.name}:`, error);
        }
    }

    console.log('🎉 Всички NFT-та са обработени!');
}

mintNFTs();
