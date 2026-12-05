import 'dotenv/config';
import { getProfiles } from './profiles/profileRegistry.ts';
import { JobDatabase } from './db/jobDatabase.ts';
import { runRadarPipeline } from './radarPipeline.ts';

async function main() {
  const isDryRun = process.argv.includes('--dry-run') || process.env.DRY_RUN === 'true';
  const isForceDispatch = process.argv.includes('--force-dispatch') || process.env.FORCE_DISPATCH === 'true';
  const dbPath = process.env.DB_PATH || 'jobs.db';

  console.log('=====================================================');
  console.log('🚀 Multi-Profile Job Radar • Automated Scan');
  console.log(`⏰ Time: ${new Date().toISOString()}`);
  console.log(`💾 Database: ${dbPath}`);
  console.log(
    `⚙️  Mode: ${isDryRun ? 'DRY RUN (no emails sent)' : 'PRODUCTION'}${isForceDispatch ? ' [FORCE DISPATCH]' : ''}`
  );
  const hasRapidApi = Boolean(process.env.RAPIDAPI_KEY?.trim());
  console.log(
    `🔑 RapidAPI Key: ${hasRapidApi ? `Detected (${process.env.RAPIDAPI_KEY?.trim().slice(0, 5)}...)` : '❌ NOT CONFIGURED (JSearch live LinkedIn/Naukri will be skipped)'}`
  );
  console.log('=====================================================');

  const profiles = getProfiles();
  console.log(`📋 Loaded ${profiles.length} search profile(s):`);
  profiles.forEach((p, idx) => {
    const statusLabel = p.paused ? ' [PAUSED]' : '';
    console.log(`  ${idx + 1}. [${p.id}] ${p.name}${statusLabel} -> Recipient: ${p.recipientEmail}`);
  });

  const db = new JobDatabase(dbPath);

  try {
    const result = await runRadarPipeline({
      isDryRun,
      isForceDispatch,
      profiles,
      db
    });

    console.log('\n=====================================================');
    if (result.skippedBySchedule) {
      console.log('⏭️  Job Radar skipped by 3-day IST schedule guard (Mon/Wed/Fri).');
    } else {
      console.log('✅ All active Job Radar profiles completed.');
    }
    console.log('=====================================================');
  } catch (err: any) {
    console.error('❌ Critical error executing Job Radar pipeline:', err);
    process.exit(1);
  } finally {
    db.close();
  }
}

main();
