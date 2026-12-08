import { describe, it } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import {
  getProfiles,
  extractProfileSkillTags,
  isJobMatchingProfile
} from '../src/profiles/profileRegistry.ts';
import { processCandidateJob } from '../src/scrapers/scraperUtils.ts';
import { generateEmailDigestHtml } from '../src/email/emailTemplate.ts';
import type { RawJobListing } from '../src/types.ts';

describe('[HF-068, HF-069, NF-013, EC-030, REG-006] Financial Analyst & Audit Support Profile (Devendu)', () => {
  it('registers active financial-analyst profile with env-driven RECIPIENT_EMAIL_FINANCE and zero hardcoded email (HF-068, EC-030)', async () => {
    const emptyProfiles = getProfiles({});
    const financeEmpty = emptyProfiles.find((p) => p.id === 'financial-analyst');
    assert.ok(financeEmpty, 'financial-analyst profile must be registered in getProfiles()');
    assert.strictEqual(financeEmpty.recipientEmail, '', 'Must NOT hardcode any personal email');
    assert.strictEqual(financeEmpty.recipientEmail.includes('devendu14'), false);
    assert.strictEqual(financeEmpty.candidateName, 'Devendu');
    assert.strictEqual(financeEmpty.name, 'Financial Analyst & Audit Support Job Radar');
    assert.strictEqual(Boolean(financeEmpty.paused), false, 'financial-analyst must be active');
    assert.strictEqual(financeEmpty.accentColor, '#15803d');
    assert.strictEqual(financeEmpty.experience?.minYears, 0);
    assert.strictEqual(financeEmpty.experience?.maxYears, 2);

    const customProfiles = getProfiles({
      RECIPIENT_EMAIL: 'admin@company.com',
      RECIPIENT_EMAIL_FINANCE: 'devendu-secret@test.com'
    });
    const financeCustom = customProfiles.find((p) => p.id === 'financial-analyst');
    assert.strictEqual(
      financeCustom?.recipientEmail,
      'admin@company.com, devendu-secret@test.com'
    );

    const dedupProfiles = getProfiles({
      RECIPIENT_EMAIL: 'Admin@Company.com',
      RECIPIENT_EMAIL_FINANCE: ' admin@company.com '
    });
    const financeDedup = dedupProfiles.find((p) => p.id === 'financial-analyst');
    assert.strictEqual(financeDedup?.recipientEmail, 'Admin@Company.com');

    const { getFinanceAnalystProfile } = await import('../src/profiles/financeAnalystProfile.ts');
    const direct = getFinanceAnalystProfile({ RECIPIENT_EMAIL_FINANCE: 'direct@test.com' });
    assert.strictEqual(direct.id, 'financial-analyst');
    assert.strictEqual(direct.recipientEmail, 'direct@test.com');
  });

  it('matches entry-level Financial Analyst, Audit Support, and Finance Executive roles and tags CV skills (HF-068)', () => {
    const finance = getProfiles().find((p) => p.id === 'financial-analyst')!;
    assert.ok(finance, 'financial-analyst profile must exist');

    const analystJob: RawJobListing = {
      title: 'Junior Financial Analyst (Fresher / 0-2 Years)',
      company: 'Deloitte',
      location: 'Kochi, Kerala, India',
      description:
        'Entry-level Financial Analyst for FP&A, budgeting, variance analysis, cash flow reporting, Microsoft Excel, Power BI, Python, and MySQL.',
      url: 'https://example.com/finance-1'
    };
    const processedAnalyst = processCandidateJob(analystJob, 'jsearch', undefined, finance);
    assert.ok(processedAnalyst, 'Entry-level Financial Analyst at Deloitte must match');
    assert.strictEqual(processedAnalyst.isTargetCompany, true);
    assert.ok(processedAnalyst.tags.includes('[Financial Analysis]'));
    assert.ok(processedAnalyst.tags.includes('[Bank Reconciliation]'));
    assert.ok(processedAnalyst.tags.includes('[Excel (MOS)]'));
    assert.ok(processedAnalyst.tags.includes('[Power BI]'));
    assert.ok(processedAnalyst.tags.includes('[Python]'));
    assert.ok(processedAnalyst.tags.includes('[MySQL / SQL]'));

    const auditJob: RawJobListing = {
      title: 'Audit Support Associate - Assurance',
      company: 'KPMG',
      location: 'Bengaluru, India',
      description:
        'Support internal audit, statutory compliance, document review, bank reconciliation, and accounting standards verification.',
      url: 'https://example.com/finance-2'
    };
    const processedAudit = processCandidateJob(auditJob, 'jsearch', undefined, finance);
    assert.ok(processedAudit, 'Audit Support Associate at KPMG must match');
    assert.strictEqual(processedAudit.isTargetCompany, true);
    assert.ok(processedAudit.tags.includes('[Audit & Compliance]'));
    assert.ok(processedAudit.tags.includes('[Bank Reconciliation]'));

    const accountsJob: RawJobListing = {
      title: 'Accounts & Finance Executive',
      company: 'Kerala Exports Pvt Ltd',
      location: 'Kochi, India',
      description:
        'Manage daily accounting in Tally Prime, monthly bank reconciliation, payroll support, GST/TDS, and SPSS reporting. 1-2 years experience.',
      url: 'https://example.com/finance-3'
    };
    const processedAccounts = processCandidateJob(accountsJob, 'jsearch', undefined, finance);
    assert.ok(processedAccounts, 'Accounts & Finance Executive with Tally Prime must match');
    assert.ok(processedAccounts.tags.includes('[Tally Prime]'));
    assert.ok(processedAccounts.tags.includes('[Payroll Support]'));
    assert.ok(processedAccounts.tags.includes('[SPSS / Analytics]'));

    const marketsJob: RawJobListing = {
      title: 'Financial Markets Research Associate',
      company: 'Geojit',
      location: 'Kochi, Kerala',
      description:
        'Mutual fund distribution and equity research analysis. NISM-Series-V-A certification preferred.',
      url: 'https://example.com/finance-4'
    };
    const processedMarkets = processCandidateJob(marketsJob, 'jsearch', undefined, finance);
    assert.ok(processedMarkets, 'Financial Markets role with NISM must match');
    assert.ok(processedMarkets.tags.includes('[NISM / Markets]'));

    const financeBaJob: RawJobListing = {
      title: 'Business Analyst - Finance Operations',
      company: 'FinCorp',
      location: 'Remote - India',
      description:
        'Analyze financial reporting cycles, cash flow dashboards in Power BI, and valuation metrics.',
      url: 'https://example.com/finance-5'
    };
    assert.strictEqual(isJobMatchingProfile(financeBaJob, finance), true);

    const fallbackTags = extractProfileSkillTags(
      'Finance Associate',
      'General corporate finance operations.',
      finance
    );
    assert.ok(fallbackTags.length >= 1);
  });

  it('rejects coding/developer roles, senior/manager/intern titles, overqualified experience, and non-finance roles (NF-013, EC-030)', () => {
    const finance = getProfiles().find((p) => p.id === 'financial-analyst')!;
    assert.ok(finance, 'financial-analyst profile must exist');

    const codingFinTechJob: RawJobListing = {
      title: 'Python Backend Developer - FinTech',
      company: 'Razorpay',
      location: 'Bangalore, India',
      description: 'Build financial APIs using Python, MySQL, and Power BI dashboards.',
      url: 'https://example.com/reject-1'
    };
    assert.strictEqual(processCandidateJob(codingFinTechJob, 'jsearch', undefined, finance), null);

    const powerBiDevJob: RawJobListing = {
      title: 'Power BI Developer',
      company: 'Analytics Co',
      location: 'Hyderabad, India',
      description: 'Develop Power BI dashboards for finance team.',
      url: 'https://example.com/reject-2'
    };
    assert.strictEqual(processCandidateJob(powerBiDevJob, 'jsearch', undefined, finance), null);

    const seniorJob: RawJobListing = {
      title: 'Senior Financial Analyst',
      company: 'EY',
      location: 'Mumbai, India',
      description: 'Lead financial planning and audit reviews.',
      url: 'https://example.com/reject-3'
    };
    assert.strictEqual(processCandidateJob(seniorJob, 'jsearch', undefined, finance), null);

    const srDotJob: RawJobListing = {
      title: 'Sr. Audit Associate',
      company: 'PwC',
      location: 'Chennai, India',
      description: 'External audit assurance.',
      url: 'https://example.com/reject-4'
    };
    assert.strictEqual(processCandidateJob(srDotJob, 'jsearch', undefined, finance), null);

    const managerJob: RawJobListing = {
      title: 'Finance Manager',
      company: 'Acme Corp',
      location: 'Pune, India',
      description: 'Manage FP&A and statutory audit.',
      url: 'https://example.com/reject-5'
    };
    assert.strictEqual(processCandidateJob(managerJob, 'jsearch', undefined, finance), null);

    const internJob: RawJobListing = {
      title: 'Finance Intern',
      company: 'Startup',
      location: 'Kochi, India',
      description: '3-month finance internship for Tally and Excel.',
      url: 'https://example.com/reject-6'
    };
    assert.strictEqual(processCandidateJob(internJob, 'jsearch', undefined, finance), null);

    const overqualifiedExpJob: RawJobListing = {
      title: 'Financial Analyst',
      company: 'Global Bank',
      location: 'Mumbai, India',
      description: 'Requires 4-6 years of experience in financial analysis and Power BI.',
      url: 'https://example.com/reject-7'
    };
    assert.strictEqual(processCandidateJob(overqualifiedExpJob, 'jsearch', undefined, finance), null);

    const nonFinanceBaJob: RawJobListing = {
      title: 'Business Analyst',
      company: 'Logistics Co',
      location: 'Bangalore, India',
      description: 'Supply chain warehouse route optimization using Power BI and Excel.',
      url: 'https://example.com/reject-8'
    };
    assert.strictEqual(processCandidateJob(nonFinanceBaJob, 'jsearch', undefined, finance), null);

    const spamJob: RawJobListing = {
      title: 'Financial Data Entry Clerk',
      company: 'SpamCo',
      location: 'India',
      description: 'Unpaid data entry and excel only typing work.',
      url: 'https://example.com/reject-9'
    };
    assert.strictEqual(processCandidateJob(spamJob, 'jsearch', undefined, finance), null);
  });

  it('renders personalized email digest for Devendu with finance branding and tags (HF-069)', () => {
    const finance = getProfiles().find((p) => p.id === 'financial-analyst')!;
    const sampleJob = processCandidateJob(
      {
        title: 'Financial Analyst',
        company: 'Deloitte',
        location: 'Kochi, India',
        description: 'Financial analysis, Excel, Power BI, and bank reconciliation.',
        url: 'https://example.com/digest-fin-1'
      },
      'jsearch',
      'jsearch-fin-1',
      finance
    )!;

    const digest = generateEmailDigestHtml(
      [sampleJob],
      finance.name,
      finance.accentColor,
      finance.candidateName
    );
    assert.ok(digest.subject.includes('Financial Analyst & Audit Support Job Radar'));
    assert.ok(digest.html.includes('Hey Devendu!'));
    assert.ok(digest.text.includes('Hey Devendu!'));
    assert.ok(digest.html.includes('#15803d'));
    assert.ok(digest.html.includes('[Financial Analysis]'));

    const emptyDigest = generateEmailDigestHtml(
      [],
      finance.name,
      finance.accentColor,
      finance.candidateName
    );
    assert.ok(emptyDigest.subject.includes('0 New Roles Found Today'));
    assert.ok(emptyDigest.html.includes('Hey Devendu'));
    assert.ok(emptyDigest.text.includes('Hey Devendu'));
  });

  it('wires RECIPIENT_EMAIL_FINANCE in GitHub Actions workflow and .env.example (REG-006)', () => {
    const workflow = fs.readFileSync(path.resolve('.github/workflows/daily_radar.yml'), 'utf-8');
    assert.ok(
      workflow.includes('RECIPIENT_EMAIL_FINANCE: ${{ secrets.RECIPIENT_EMAIL_FINANCE }}'),
      'daily_radar.yml must map RECIPIENT_EMAIL_FINANCE secret'
    );

    const envExample = fs.readFileSync(path.resolve('.env.example'), 'utf-8');
    assert.ok(
      envExample.includes('RECIPIENT_EMAIL_FINANCE'),
      '.env.example must document RECIPIENT_EMAIL_FINANCE'
    );
  });
});
