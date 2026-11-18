import { connect } from './db';
import { createApp } from './app';
import { env } from './config';
import { mockProviders } from './providers/mock';
import { liveProviders } from './providers/live';
import { startJobs } from './jobs';

const db = await connect(env.databaseUrl || undefined);
const providers = env.providers === 'live' ? liveProviders() : mockProviders();
createApp(db, providers).listen(env.port, () => {
  console.log(`Savvy Bee API on :${env.port} · providers=${env.providers} · db=${env.databaseUrl ? 'postgres' : 'in-memory (PGlite)'}`);
});
startJobs(db, providers);
