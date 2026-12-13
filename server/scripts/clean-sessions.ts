import 'dotenv/config';
import { createClient } from 'redis';

const redis = createClient({ url: process.env.REDIS_URL });

async function cleanSessions() {
  await redis.connect();
  console.log('🧹 Suppression des sessions Redis...');

  let cursor = '0';
  let deleted = 0;

  do {
    const result = await redis.scan(cursor, { MATCH: 'session:*', COUNT: 100 });
    cursor = result.cursor;
    if (result.keys.length > 0) {
      await redis.del(result.keys);
      deleted += result.keys.length;
    }
  } while (cursor !== '0');

  console.log(`✅ ${deleted} sessions supprimées.`);
  await redis.disconnect();
}

cleanSessions().catch((e) => {
  console.error('❌ Erreur :', e);
  process.exit(1);
});