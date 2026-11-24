import { connect } from './db';
import { createApp } from './app';
import { env } from './config';
import { mockProviders } from './providers/mock';
import { liveProviders } from './providers/live';
import { startJobs } from './jobs';
import { anthropicModel } from './nahl/answer';
import { seedDemo } from './seedDemo';

const db = await connect(env.databaseUrl || undefined);
const providers = env.providers === 'live' ? liveProviders() : mockProviders();
if (env.seedDemo) console.log(`Demo persona seeded: ${await seedDemo(db)} (phone 08030000000, OTP 123456)`);
const nahl = await anthropicModel(env.anthropicKey, env.nahlModel);
createApp(db, providers, nahl).listen(env.port, () => {
  console.log(`Savvy Bee API on :${env.port} · providers=${env.providers} · db=${env.databaseUrl ? 'postgres' : 'in-memory (PGlite)'} · nahl=${nahl ? nahl.name : 'rules'}`);
});
startJobs(db, providers);
