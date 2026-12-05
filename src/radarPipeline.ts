import fs from 'node:fs';
import path from 'node:path';
import { fetchJobsForProfile } from './scrapers/scraperCoordinator.ts';
import { JobDatabase } from './db/jobDatabase.ts';
import { generateEmailDigestHtml } from './email/emailTemplate.ts';
import { sendDigestEmail } from './email/mailer.ts';
import { isTargetCompany } from './filters/companyFilter.ts';
import { generateWebPortal } from './portal/index.ts';
import { shouldExecuteRadarRun, type ScheduleDecision } from './utils/scheduleGuard.ts';
import type { Job, JobProfile } from './types.ts';

export interface RadarPipelineOptions {
  now?: Date;
  isDryRun: boolean;
  isForceDispatch: boolean;
  profiles: JobProfile[];
  db: JobDatabase;
  portalOutputDir?: string;
  fetchJobs?: (profile: JobProfile) => Promise<Job[]>;
  sendEmail?: (
    subject: string,
    html: string,
    options: { recipientEmail: string },
    text?: string
  ) => Promise<unknown>;
}

export interface RadarPipelineResult {
  skippedBySchedule: boolean;
  decision: ScheduleDecision;
  processedProfiles: string[];
  skippedPausedProfiles: string[];
}

/**
 * Runs the multi-profile Job Radar scan, dispatch, and portal export pipeline.
 * Respects the Mon/Wed/Fri IST schedule guard and skips scraping/emailing for paused profiles
 * while preserving all profiles in the generated Web Portal.
 */
export async function runRadarPipeline(
  options: RadarPipelineOptions
): Promise<RadarPipelineResult> {
  const {
    now = new Date(),
    isDryRun,
    isForceDispatch,
    profiles,
    db,
    portalOutputDir = 'docs',
    fetchJobs = fetchJobsForProfile,
    sendEmail = sendDigestEmail
  } = options;

  const decision = shouldExecuteRadarRun(now, { isForceDispatch });
  if (!decision.shouldRun) {
    console.log(
      `[ScheduleGuard] Today (${decision.istWeekday} IST) is not a scheduled run day (Mon, Wed, Fri). Skipping scan & dispatch. (Pass --force-dispatch or set FORCE_DISPATCH=true to override)`
    );
    return {
      skippedBySchedule: true,
      decision,
      processedProfiles: [],
      skippedPausedProfiles: []
    };
  }

  if (decision.reason === 'force-dispatch') {
    console.log(
      `[ScheduleGuard] Force dispatch enabled on ${decision.istWeekday} IST; running active profiles.`
    );
  } else {
    console.log(`[ScheduleGuard] Scheduled run day verified (${decision.istWeekday} IST).`);
  }

  const processedProfiles: string[] = [];
  const skippedPausedProfiles: string[] = [];
  const activeIndices = profiles
    .map((p, idx) => (!p.paused ? idx : -1))
    .filter((idx) => idx !== -1);
  const lastActiveIndex = activeIndices.length > 0 ? activeIndices[activeIndices.length - 1] : -1;

  for (let i = 0; i < profiles.length; i++) {
    const profile = profiles[i];

    if (profile.paused) {
      skippedPausedProfiles.push(profile.id);
      console.log(
        `\n⏸️  [ProfilePause] Skipping paused profile [${profile.id}] (${profile.name}); preserving existing Web Portal history.`
      );
      continue;
    }

    console.log(`\n-----------------------------------------------------`);
    console.log(`🎯 Profile [${profile.id}]: ${profile.name}`);
    console.log(`📬 Target Recipient: ${profile.recipientEmail}`);
    console.log(`🔍 Search Queries: ${profile.queryTerms.join(', ')}`);
    console.log(`-----------------------------------------------------`);

    try {
      console.log('[1/4] Scanning free feeds (Remotive, Jobicy, Arbeitnow, RSS)...');
      const scrapedJobs = await fetchJobs(profile);
      console.log(`[1/4] Found ${scrapedJobs.length} candidate listing(s).`);

      console.log(`[2/4] Updating persistent SQLite queue for profile "${profile.id}"...`);
      let unemailedJobs: Job[];

      if (isDryRun) {
        const existingUnemailed = db.getUnemailedJobs(profile.id);
        const newScraped = db.filterNewJobs(scrapedJobs, profile.id);
        const combined = [...newScraped, ...existingUnemailed];
        const seen = new Set<string>();
        unemailedJobs = combined.filter((j) => {
          if (seen.has(j.url)) return false;
          seen.add(j.url);
          return true;
        });
      } else {
        const expiredCount = db.expireOldUnemailedJobs(48, profile.id);
        if (expiredCount > 0) {
          console.log(
            `[Queue] Archived ${expiredCount} stale role(s) older than 48 hours for profile "${profile.id}".`
          );
        }

        const prunedCount = db.pruneHistoricalJobs(60, profile.id);
        if (prunedCount > 0) {
          console.log(
            `[Retention] Pruned ${prunedCount} historical role(s) older than 60 days for profile "${profile.id}".`
          );
        }

        db.filterAndSaveNewJobs(scrapedJobs, profile.id);
        unemailedJobs = db.getUnemailedJobs(profile.id);
      }

      unemailedJobs.forEach((job) => {
        if (job.isTargetCompany === undefined) {
          job.isTargetCompany = isTargetCompany(job.company, profile);
        }
      });

      console.log(
        `[2/4] Found ${unemailedJobs.length} total un-sent role(s) (new + queue backlog).`
      );

      console.log('[3/4] Generating responsive HTML email digest (Top 15 priority)...');
      const { subject, html, text, displayedJobs } = generateEmailDigestHtml(
        unemailedJobs,
        profile.name,
        profile.accentColor,
        profile.candidateName
      );

      if (isDryRun) {
        const previewFile = path.resolve(`preview_${profile.id}.html`);
        fs.writeFileSync(previewFile, html, 'utf-8');
        console.log(`[DryRun] Wrote digest preview to: ${previewFile}`);
        console.log(`[DryRun] Subject: "${subject}"`);
        console.log(
          `[DryRun] Total queue: ${unemailedJobs.length} role(s) | Displayed in email: ${displayedJobs.length} role(s)`
        );
        if (displayedJobs.length > 0) {
          displayedJobs.forEach((job, idx) => {
            const priority = job.isTargetCompany ? ' [⭐ Priority Target]' : '';
            console.log(`  ${idx + 1}. [${job.company}] ${job.title} (${job.location})${priority}`);
            console.log(`     Tags: ${job.tags.join(' ')}`);
            console.log(`     URL: ${job.url}`);
          });
        }
        processedProfiles.push(profile.id);
        continue;
      }

      const todayStr = db.getTodayDateString();
      const alreadyDispatched = db.hasDispatchedToday(profile.id, todayStr);

      if (alreadyDispatched && !isForceDispatch) {
        console.log(
          `[DispatchGuard] Morning digest already dispatched for [${profile.id}] today (${todayStr}).`
        );
        console.log(
          `[DispatchGuard] Skipping email to prevent duplicate delivery. (Pass --force-dispatch to override)`
        );
        processedProfiles.push(profile.id);
        continue;
      }

      console.log(`[4/4] Dispatching digest to ${profile.recipientEmail}: "${subject}"...`);
      await sendEmail(subject, html, { recipientEmail: profile.recipientEmail }, text);
      db.recordDispatch(profile.id, todayStr, displayedJobs.length);

      if (displayedJobs.length > 0) {
        const urlsToMark = displayedJobs.map((j) => j.url);
        db.markJobsAsEmailed(urlsToMark, profile.id);
        const remainingInQueue = unemailedJobs.length - displayedJobs.length;
        console.log(
          `[4/4] Successfully marked ${displayedJobs.length} displayed job(s) as sent. ${remainingInQueue} role(s) remain in queue for next dispatch.`
        );
      }

      processedProfiles.push(profile.id);

      if (i < lastActiveIndex) {
        console.log(
          `[Throttler] Waiting 2s before next profile dispatch to prevent SMTP burst flags...`
        );
        await new Promise((resolve) => setTimeout(resolve, 2000));
      }
    } catch (profileError: any) {
      console.error(
        `❌ [${profile.id}] Error executing profile pipeline:`,
        profileError.message || profileError
      );
    }
  }

  // Generate static Web Portal dashboard into docs/ (including paused profiles so history stays visible)
  console.log(`\n[Portal] Generating static web dashboard into ${portalOutputDir}/...`);
  const { portalData } = generateWebPortal(db, profiles, portalOutputDir);
  console.log(
    `[Portal] Generated dashboard for ${portalData.totalJobsCount} active role(s) across ${portalData.profiles.length} profile(s).`
  );

  if (!isDryRun) {
    db.vacuum();
  }

  return {
    skippedBySchedule: false,
    decision,
    processedProfiles,
    skippedPausedProfiles
  };
}
