import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { getProfiles } from '../src/profiles/profileRegistry.ts';
import { JobDatabase } from '../src/db/jobDatabase.ts';
import { getIstWeekday, shouldExecuteRadarRun } from '../src/utils/scheduleGuard.ts';
import { runRadarPipeline } from '../src/radarPipeline.ts';
import type { Job, JobProfile } from '../src/types.ts';

describe('[HF-065, HF-066, HF-067, NF-012, EC-028, EC-029, REG-005] Paused Profiles & 3-Day IST Schedule Guard', () => {
  describe('[HF-065, REG-005] Profile Pause Configuration & Registry Preservation', () => {
    it('keeps all 6 profiles in getProfiles() while marking java-backend, plsql-developer, financial-analyst, and food-tech-intern as paused (HF-065, REG-008)', () => {
      const profiles = getProfiles({ RECIPIENT_EMAIL: 'test@example.com' });
      assert.strictEqual(profiles.length, 6, 'All 6 profiles must remain registered');

      const pp = profiles.find((p) => p.id === 'power-platform');
      const fsProfile = profiles.find((p) => p.id === 'full-stack');
      const java = profiles.find((p) => p.id === 'java-backend');
      const plsql = profiles.find((p) => p.id === 'plsql-developer');
      const finance = profiles.find((p) => p.id === 'financial-analyst');
      const foodTech = profiles.find((p) => p.id === 'food-tech-intern');

      assert.ok(pp && fsProfile && java && plsql && finance && foodTech, 'All 6 profile IDs must exist');
      assert.strictEqual(Boolean(pp.paused), false, 'power-platform must remain active');
      assert.strictEqual(Boolean(fsProfile.paused), false, 'full-stack must remain active');
      assert.strictEqual(finance.paused, true, 'financial-analyst must be paused');
      assert.strictEqual(foodTech.paused, true, 'food-tech-intern must be paused');
      assert.strictEqual(java.paused, true, 'java-backend must be paused');
      assert.strictEqual(plsql.paused, true, 'plsql-developer must be paused');
    });

    it('fetches jobs and sends emails ONLY for power-platform and full-stack in pipeline (REG-008)', async () => {
      const profiles = getProfiles({ RECIPIENT_EMAIL: 'default@example.com' });
      const db = new JobDatabase(':memory:');
      const scrapedIds: string[] = [];
      const emailedIds: string[] = [];
      const portalDir = path.resolve('test-portal-only-pp-fs-temp');

      try {
        const result = await runRadarPipeline({
          now: new Date('2026-12-07T03:05:00Z'), // Monday IST
          isDryRun: false,
          isForceDispatch: false,
          profiles,
          db,
          portalOutputDir: portalDir,
          fetchJobs: async (profile) => {
            scrapedIds.push(profile.id);
            return [];
          },
          sendEmail: async (subject) => {
            emailedIds.push(subject);
          }
        });

        assert.deepStrictEqual(scrapedIds, ['power-platform', 'full-stack']);
        assert.deepStrictEqual(result.processedProfiles, ['power-platform', 'full-stack']);
        assert.deepStrictEqual(result.skippedPausedProfiles, [
          'java-backend',
          'plsql-developer',
          'financial-analyst',
          'food-tech-intern'
        ]);
        assert.strictEqual(emailedIds.length, 2);
        assert.ok(emailedIds[0].includes('Power Platform'));
        assert.ok(emailedIds[1].includes('Full Stack'));
      } finally {
        db.close();
        if (fs.existsSync(portalDir)) {
          fs.rmSync(portalDir, { recursive: true, force: true });
        }
      }
    });
  });

  describe('[HF-066, HF-067, NF-012, EC-028] IST Schedule Guard (Mon, Wed, Fri)', () => {
    it('allows execution on Monday, Wednesday, and Friday IST (HF-066)', () => {
      // 2026-12-07 is Monday, 2026-12-09 is Wednesday, 2026-12-11 is Friday (08:35 IST = 03:05 UTC)
      const monIst = new Date('2026-12-07T03:05:00Z');
      const wedIst = new Date('2026-12-09T03:05:00Z');
      const friIst = new Date('2026-12-11T03:05:00Z');

      for (const [label, date] of [
        ['Mon', monIst],
        ['Wed', wedIst],
        ['Fri', friIst]
      ] as const) {
        const decision = shouldExecuteRadarRun(date, { isForceDispatch: false });
        assert.strictEqual(decision.istWeekday, label);
        assert.strictEqual(decision.shouldRun, true, `${label} IST must execute`);
        assert.strictEqual(decision.reason, 'scheduled-day');
      }
    });

    it('skips execution on Tuesday, Thursday, Saturday, and Sunday IST without force dispatch (NF-012)', () => {
      // 2026-12-08 Tue, 2026-12-10 Thu, 2026-12-05 Sat, 2026-12-06 Sun (08:35 IST = 03:05 UTC)
      const tueIst = new Date('2026-12-08T03:05:00Z');
      const thuIst = new Date('2026-12-10T03:05:00Z');
      const satIst = new Date('2026-12-05T03:05:00Z');
      const sunIst = new Date('2026-12-06T03:05:00Z');

      for (const [label, date] of [
        ['Tue', tueIst],
        ['Thu', thuIst],
        ['Sat', satIst],
        ['Sun', sunIst]
      ] as const) {
        const decision = shouldExecuteRadarRun(date, { isForceDispatch: false });
        assert.strictEqual(decision.istWeekday, label);
        assert.strictEqual(decision.shouldRun, false, `${label} IST must skip`);
        assert.strictEqual(decision.reason, 'off-day');
      }
    });

    it('allows execution on off-days when isForceDispatch is true (HF-067)', () => {
      const satIst = new Date('2026-12-05T13:10:00Z'); // Saturday 18:40 IST
      const decision = shouldExecuteRadarRun(satIst, { isForceDispatch: true });
      assert.strictEqual(decision.istWeekday, 'Sat');
      assert.strictEqual(decision.shouldRun, true);
      assert.strictEqual(decision.reason, 'force-dispatch');
    });

    it('resolves IST weekday accurately across UTC midnight boundaries (EC-028)', () => {
      // Sunday 20:00 UTC = Monday 01:30 IST
      const sunUtcMonIst = new Date('2026-12-06T20:00:00Z');
      assert.strictEqual(getIstWeekday(sunUtcMonIst), 'Mon');
      assert.strictEqual(shouldExecuteRadarRun(sunUtcMonIst, { isForceDispatch: false }).shouldRun, true);

      // Monday 19:00 UTC = Tuesday 00:30 IST
      const monUtcTueIst = new Date('2026-12-07T19:00:00Z');
      assert.strictEqual(getIstWeekday(monUtcTueIst), 'Tue');
      assert.strictEqual(shouldExecuteRadarRun(monUtcTueIst, { isForceDispatch: false }).shouldRun, false);
    });
  });

  describe('[HF-065, HF-067, NF-012, EC-029] Pipeline Runner Execution Behavior', () => {
    let db: JobDatabase;

    const makeProfile = (id: string, paused = false): JobProfile => ({
      id,
      name: `${id} Radar`,
      recipientEmail: `${id}@example.com`,
      paused,
      queryTerms: [id],
      keywords: [id],
      skills: [{ tag: `[${id}]`, patterns: [id] }],
      defaultTag: `[${id}]`
    });

    beforeEach(() => {
      db = new JobDatabase(':memory:');
    });

    it('scrapes and emails active profiles only, skips paused profiles, and preserves all profiles in portal (HF-065)', async () => {
      const profiles = [
        makeProfile('power-platform', false),
        makeProfile('full-stack', false),
        makeProfile('java-backend', true),
        makeProfile('plsql-developer', true)
      ];

      // Seed existing historical job for paused profile so we verify it stays in portal
      const existingJavaJob: Job = {
        id: 'java-cached-1',
        title: 'Java Developer',
        company: 'Acme',
        location: 'Kochi, India',
        url: 'https://example.com/java-cached-1',
        tags: ['[Java]'],
        source: 'jsearch',
        description: 'Java Spring Boot role',
        scrapedAt: new Date().toISOString()
      };
      db.filterAndSaveNewJobs([existingJavaJob], 'java-backend');

      const scrapedProfileIds: string[] = [];
      const emailedProfileIds: string[] = [];
      const portalDir = path.resolve('test-portal-paused-temp');

      try {
        const result = await runRadarPipeline({
          now: new Date('2026-12-07T03:05:00Z'), // Monday IST
          isDryRun: false,
          isForceDispatch: false,
          profiles,
          db,
          portalOutputDir: portalDir,
          fetchJobs: async (profile) => {
            scrapedProfileIds.push(profile.id);
            return [];
          },
          sendEmail: async (_subject, _html, config) => {
            emailedProfileIds.push(config.recipientEmail);
          }
        });

        assert.strictEqual(result.skippedBySchedule, false);
        assert.deepStrictEqual(scrapedProfileIds, ['power-platform', 'full-stack']);
        assert.deepStrictEqual(emailedProfileIds, ['power-platform@example.com', 'full-stack@example.com']);

        const portalJobs = JSON.parse(fs.readFileSync(path.join(portalDir, 'jobs.json'), 'utf-8'));
        assert.strictEqual(portalJobs.profiles.length, 4, 'Paused profiles must NOT be hidden from portal');
        assert.strictEqual(portalJobs.jobsByProfile['java-backend'].length, 1, 'Existing paused profile jobs must remain in portal');
      } finally {
        db.close();
        if (fs.existsSync(portalDir)) {
          fs.rmSync(portalDir, { recursive: true, force: true });
        }
      }
    });

    it('skips all scraping, emailing, and portal generation on off-days without forceDispatch (NF-012)', async () => {
      const profiles = [makeProfile('power-platform', false)];
      let scrapeCount = 0;
      let emailCount = 0;
      const portalDir = path.resolve('test-portal-offday-temp');

      try {
        const result = await runRadarPipeline({
          now: new Date('2026-12-08T03:05:00Z'), // Tuesday IST
          isDryRun: false,
          isForceDispatch: false,
          profiles,
          db,
          portalOutputDir: portalDir,
          fetchJobs: async () => {
            scrapeCount++;
            return [];
          },
          sendEmail: async () => {
            emailCount++;
          }
        });

        assert.strictEqual(result.skippedBySchedule, true);
        assert.strictEqual(scrapeCount, 0);
        assert.strictEqual(emailCount, 0);
        assert.strictEqual(fs.existsSync(portalDir), false, 'Should not regenerate portal on skipped off-day');
      } finally {
        db.close();
        if (fs.existsSync(portalDir)) {
          fs.rmSync(portalDir, { recursive: true, force: true });
        }
      }
    });

    it('runs active profiles on off-day when forceDispatch is true, while still skipping paused profiles (HF-067)', async () => {
      const profiles = [makeProfile('power-platform', false), makeProfile('java-backend', true)];
      const scrapedProfileIds: string[] = [];
      const emailedRecipients: string[] = [];
      const portalDir = path.resolve('test-portal-force-temp');

      try {
        const result = await runRadarPipeline({
          now: new Date('2026-12-05T13:10:00Z'), // Saturday IST
          isDryRun: false,
          isForceDispatch: true,
          profiles,
          db,
          portalOutputDir: portalDir,
          fetchJobs: async (profile) => {
            scrapedProfileIds.push(profile.id);
            return [];
          },
          sendEmail: async (_subject, _html, config) => {
            emailedRecipients.push(config.recipientEmail);
          }
        });

        assert.strictEqual(result.skippedBySchedule, false);
        assert.deepStrictEqual(scrapedProfileIds, ['power-platform']);
        assert.deepStrictEqual(emailedRecipients, ['power-platform@example.com']);
      } finally {
        db.close();
        if (fs.existsSync(portalDir)) {
          fs.rmSync(portalDir, { recursive: true, force: true });
        }
      }
    });

    it('completes gracefully and generates portal when all profiles are paused on a scheduled day (EC-029)', async () => {
      const profiles = [makeProfile('java-backend', true), makeProfile('plsql-developer', true)];
      let scrapeCount = 0;
      let emailCount = 0;
      const portalDir = path.resolve('test-portal-allpaused-temp');

      try {
        const result = await runRadarPipeline({
          now: new Date('2026-12-09T03:05:00Z'), // Wednesday IST
          isDryRun: false,
          isForceDispatch: false,
          profiles,
          db,
          portalOutputDir: portalDir,
          fetchJobs: async () => {
            scrapeCount++;
            return [];
          },
          sendEmail: async () => {
            emailCount++;
          }
        });

        assert.strictEqual(result.skippedBySchedule, false);
        assert.strictEqual(scrapeCount, 0);
        assert.strictEqual(emailCount, 0);
        assert.ok(fs.existsSync(path.join(portalDir, 'index.html')), 'Portal should still be generated');
      } finally {
        db.close();
        if (fs.existsSync(portalDir)) {
          fs.rmSync(portalDir, { recursive: true, force: true });
        }
      }
    });
  });
});
