import { Connection, Keypair, clusterApiUrl } from '@solana/web3.js';
import { createNft, fetchDigitalAsset, mplCore } from '@metaplex-foundation/mpl-core';
import { createUmi } from '@metaplex-foundation/umi-bundle-defaults';
import fs from 'fs';

// === Конфигурация ===
const walletPath = '/home/nopeace/.config/solana/id.json';
const assetsPath = '/home/nopeace/LionTheKing/assets';
const cluster = 'devnet';

// === Зареждаме keypair ===
const secretKey = Uint8Array.from(JSON.parse(fs.readFileSync(walletPath, 'utf8')));
const keypair = Keypair.fromSecretKey(secretKey);

// === Създаваме връзка към Solana ===
const umi = createUmi(clusterApiUrl(cluster)).use(mplCore());
umi.use(keypair);

// === Основна функция ===
async function main() {
  console.log('🚀 Свързване с Solana Devnet...');
  const connection = new Connection(clusterApiUrl(cluster), 'confirmed');
  const balance = await connection.getBalance(keypair.publicKey);
  console.log('💰 Wallet баланс:', balance / 1e9, 'SOL');
  console.log('Public Key:', keypair.publicKey.toBase58());

  const files = fs.readdirSync(assetsPath).filter(f => f.endsWith('.json'));

  for (const file of files) {
    const metadata = JSON.parse(fs.readFileSync(`${assetsPath}/${file}`, 'utf8'));
    const name = metadata.name || file.replace('.json', '');
    const symbol = metadata.symbol || 'LTK';
    const uri = metadata.image || 'https://placehold.co/300x300'; // placeholder image URI

    console.log(`\n🪙 Създаване на NFT: ${name}`);

    try {
      const nft = await createNft(umi, {
        name,
        uri,
        sellerFeeBasisPoints: 500,
        symbol,
        creators: [{ address: keypair.publicKey, verified: true, share: 100 }],
      }).sendAndConfirm(umi);

      console.log(`✅ NFT '${name}' създаден успешно!`);
      console.log('🆔 Address:', nft.publicKey.toBase58());

      const fetched = await fetchDigitalAsset(umi, nft.publicKey);
      console.log('📦 Проверка:', fetched.name);
    } catch (err) {
      console.error(`❌ Грешка при създаване на ${name}:`, err.message);
    }
  }
}

main().catch(err => console.error('❌ Глобална грешка:', err));
