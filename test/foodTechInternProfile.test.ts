import { describe, it } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { getProfiles } from '../src/profiles/profileRegistry.ts';
import { isSouthIndiaLocation } from '../src/filters/index.ts';
import { processCandidateJob } from '../src/scrapers/scraperUtils.ts';
import { generateEmailDigestHtml } from '../src/email/emailTemplate.ts';
import type { RawJobListing } from '../src/types.ts';

describe('[HF-070, HF-071, NF-014, EC-031, REG-007] Food Technology & QA Internship Profile (Nakshatra)', () => {
  it('registers active food-tech-intern profile with RECIPIENT_EMAIL_FOODTECH, south-india scope, and zero hardcoded email (HF-070)', async () => {
    const emptyProfiles = getProfiles({});
    const foodEmpty = emptyProfiles.find((p) => p.id === 'food-tech-intern');
    assert.ok(foodEmpty, 'food-tech-intern profile must be registered in getProfiles()');
    assert.strictEqual(foodEmpty.recipientEmail, '', 'Must NOT hardcode any personal email');
    assert.strictEqual(foodEmpty.recipientEmail.includes('nakshatra8502'), false);
    assert.strictEqual(foodEmpty.candidateName, 'Nakshatra');
    assert.strictEqual(foodEmpty.name, 'Food Technology & QA Internship Radar');
    assert.strictEqual(Boolean(foodEmpty.paused), false, 'food-tech-intern must be active');
    assert.strictEqual(foodEmpty.locationScope, 'south-india');
    assert.strictEqual(foodEmpty.accentColor, '#d97706');
    assert.strictEqual(foodEmpty.experience?.minYears, 0);
    assert.strictEqual(foodEmpty.experience?.maxYears, 1);

    const customProfiles = getProfiles({
      RECIPIENT_EMAIL: 'admin@company.com',
      RECIPIENT_EMAIL_FOODTECH: 'nakshatra-secret@test.com'
    });
    const foodCustom = customProfiles.find((p) => p.id === 'food-tech-intern');
    assert.strictEqual(
      foodCustom?.recipientEmail,
      'admin@company.com, nakshatra-secret@test.com'
    );

    const { getFoodTechInternProfile } = await import('../src/profiles/foodTechInternProfile.ts');
    const direct = getFoodTechInternProfile({ RECIPIENT_EMAIL_FOODTECH: 'direct@test.com' });
    assert.strictEqual(direct.id, 'food-tech-intern');
    assert.strictEqual(direct.recipientEmail, 'direct@test.com');
  });

  it('enforces South India only locations and rejects North India, generic India, and outside India (EC-031)', () => {
    // South India states, cities & UTs
    assert.strictEqual(isSouthIndiaLocation('Palakkad, Kerala'), true);
    assert.strictEqual(isSouthIndiaLocation('Kochi, Kerala, India'), true);
    assert.strictEqual(isSouthIndiaLocation('Coimbatore, Tamil Nadu'), true);
    assert.strictEqual(isSouthIndiaLocation('Chennai, Tamil Nadu'), true);
    assert.strictEqual(isSouthIndiaLocation('Bengaluru, Karnataka'), true);
    assert.strictEqual(isSouthIndiaLocation('Hyderabad, Telangana'), true);
    assert.strictEqual(isSouthIndiaLocation('Visakhapatnam, Andhra Pradesh'), true);
    assert.strictEqual(isSouthIndiaLocation('Puducherry, India'), true);
    assert.strictEqual(isSouthIndiaLocation('Salem, Tamil Nadu'), true);

    // Reject North/West/East India, unspecified India, and Outside India / Worldwide
    assert.strictEqual(isSouthIndiaLocation('New Delhi, India'), false);
    assert.strictEqual(isSouthIndiaLocation('Noida, Uttar Pradesh'), false);
    assert.strictEqual(isSouthIndiaLocation('Gurugram, Haryana'), false);
    assert.strictEqual(isSouthIndiaLocation('Mumbai, Maharashtra'), false);
    assert.strictEqual(isSouthIndiaLocation('Pune, Maharashtra'), false);
    assert.strictEqual(isSouthIndiaLocation('Kolkata, West Bengal'), false);
    assert.strictEqual(isSouthIndiaLocation('Ahmedabad, Gujarat'), false);
    assert.strictEqual(isSouthIndiaLocation('India'), false);
    assert.strictEqual(isSouthIndiaLocation('Remote (Worldwide)'), false);
    assert.strictEqual(isSouthIndiaLocation('Anywhere'), false);
    assert.strictEqual(isSouthIndiaLocation('London, UK'), false);
    assert.strictEqual(isSouthIndiaLocation('Salem, Oregon, USA'), false);
    assert.strictEqual(isSouthIndiaLocation('Dubai, UAE'), false);
  });

  it('matches paid/PPO Food Technology, QA/QC, R&D, HACCP, Dairy, and Agri-Food internships in South India (HF-070)', () => {
    const foodProfile = getProfiles().find((p) => p.id === 'food-tech-intern')!;
    assert.ok(foodProfile, 'food-tech-intern profile must exist');

    const qaIntern: RawJobListing = {
      title: 'Food Technology & Quality Assurance Intern',
      company: 'South Dairy Foods',
      location: 'Coimbatore, Tamil Nadu, India',
      description:
        '6-month internship with ₹15,000 monthly stipend and PPO (pre-placement offer) full-time conversion based on performance. Work on dairy processing, HACCP, FSSAI compliance, food microbiology lab testing, and sensory evaluation.',
      url: 'https://example.com/food-1'
    };
    const processedQa = processCandidateJob(qaIntern, 'jsearch', undefined, foodProfile);
    assert.ok(processedQa, 'Paid PPO Food Tech QA intern in Coimbatore must match');
    assert.ok(processedQa.tags.includes('[Paid / Stipend]'));
    assert.ok(processedQa.tags.includes('[PPO / Full-Time Conversion]'));
    assert.ok(processedQa.tags.includes('[Food Technology]'));
    assert.ok(processedQa.tags.includes('[QA / QC]'));
    assert.ok(processedQa.tags.includes('[HACCP / Food Safety]'));
    assert.ok(processedQa.tags.includes('[Food Microbiology & Lab]'));
    assert.ok(processedQa.tags.includes('[Product Development (R&D)]'));
    assert.ok(processedQa.tags.includes('[Dairy / Beverages]'));

    const rndTrainee: RawJobListing = {
      title: 'R&D / New Product Development Trainee - Food & Beverages',
      company: 'Kochi Naturals',
      location: 'Kochi, Kerala',
      description:
        'Graduate trainee opportunity for M.Sc Food Science students. Formulation, shelf life testing, and MS Excel data analysis.',
      url: 'https://example.com/food-2'
    };
    const processedRnd = processCandidateJob(rndTrainee, 'jsearch', undefined, foodProfile);
    assert.ok(processedRnd, 'Food R&D trainee in Kochi must match');
    assert.ok(processedRnd.tags.includes('[Product Development (R&D)]'));
    assert.ok(processedRnd.tags.includes('[MS Office / Data]'));

    const agriIntern: RawJobListing = {
      title: 'Agri-Food Quality Intern',
      company: 'AgriTech Innovations',
      location: 'Bengaluru, Karnataka',
      description:
        'Agronomy, soil analysis, crop quality assurance, and food processing supply chain. Stipend provided.',
      url: 'https://example.com/food-3'
    };
    const processedAgri = processCandidateJob(agriIntern, 'jsearch', undefined, foodProfile);
    assert.ok(processedAgri, 'Agri-Food Quality Intern in Bengaluru must match');
    assert.ok(processedAgri.tags.includes('[Agriculture / Agri-Tech]'));
    assert.ok(processedAgri.tags.includes('[Paid / Stipend]'));
  });

  it('rejects North India, outside India, unpaid/no-stipend, software QA, hospitality, and experienced roles (NF-014)', () => {
    const foodProfile = getProfiles().find((p) => p.id === 'food-tech-intern')!;
    assert.ok(foodProfile, 'food-tech-intern profile must exist');

    const northIndiaJob: RawJobListing = {
      title: 'Food Technology Intern',
      company: 'Delhi Foods',
      location: 'Gurugram, Haryana, India',
      description: 'Paid internship with PPO in food quality assurance and HACCP.',
      url: 'https://example.com/food-rej-1'
    };
    assert.strictEqual(processCandidateJob(northIndiaJob, 'jsearch', undefined, foodProfile), null);

    const mumbaiJob: RawJobListing = {
      title: 'Food Science R&D Intern',
      company: 'West Foods',
      location: 'Mumbai, Maharashtra',
      description: 'Stipend ₹12,000 per month. Food formulation and sensory evaluation.',
      url: 'https://example.com/food-rej-2'
    };
    assert.strictEqual(processCandidateJob(mumbaiJob, 'jsearch', undefined, foodProfile), null);

    const outsideIndiaJob: RawJobListing = {
      title: 'Food Science Intern',
      company: 'Global Foods',
      location: 'Remote (Worldwide)',
      description: 'Food quality assurance internship with stipend.',
      url: 'https://example.com/food-rej-3'
    };
    assert.strictEqual(processCandidateJob(outsideIndiaJob, 'remotive', undefined, foodProfile), null);

    const unpaidJob: RawJobListing = {
      title: 'Food Safety & HACCP Intern',
      company: 'NoPay Lab',
      location: 'Chennai, Tamil Nadu',
      description: 'Food microbiology testing internship. No stipend will be provided.',
      url: 'https://example.com/food-rej-4'
    };
    assert.strictEqual(processCandidateJob(unpaidJob, 'jsearch', undefined, foodProfile), null);

    const softwareQaIntern: RawJobListing = {
      title: 'QA Intern - Software Testing',
      company: 'TechSoft',
      location: 'Bengaluru, Karnataka',
      description: 'Automated testing with Selenium and Java. Monthly stipend.',
      url: 'https://example.com/food-rej-5'
    };
    assert.strictEqual(processCandidateJob(softwareQaIntern, 'jsearch', undefined, foodProfile), null);

    const seniorFoodManager: RawJobListing = {
      title: 'Quality Assurance Manager - Food Processing',
      company: 'FoodCorp',
      location: 'Hyderabad, Telangana',
      description: 'Manage HACCP and FSSAI compliance. 5+ years of experience required.',
      url: 'https://example.com/food-rej-6'
    };
    assert.strictEqual(processCandidateJob(seniorFoodManager, 'jsearch', undefined, foodProfile), null);

    const nonInternFullTime: RawJobListing = {
      title: 'Food Technologist',
      company: 'Dairy Co',
      location: 'Palakkad, Kerala',
      description: 'Full-time experienced food technologist role requiring 3 years experience.',
      url: 'https://example.com/food-rej-7'
    };
    assert.strictEqual(processCandidateJob(nonInternFullTime, 'jsearch', undefined, foodProfile), null);

    const chefJob: RawJobListing = {
      title: 'Kitchen Chef Intern',
      company: 'Hotel Grand',
      location: 'Kochi, Kerala',
      description: 'Culinary food preparation internship with stipend.',
      url: 'https://example.com/food-rej-8'
    };
    assert.strictEqual(processCandidateJob(chefJob, 'jsearch', undefined, foodProfile), null);
  });

  it('renders personalized email digest for Nakshatra with Food Tech branding and tags (HF-071)', () => {
    const foodProfile = getProfiles().find((p) => p.id === 'food-tech-intern')!;
    const sampleJob = processCandidateJob(
      {
        title: 'Food Technology Intern (QA/QC)',
        company: 'MILCO Foods',
        location: 'Thiruvananthapuram, Kerala',
        description: 'Monthly stipend and PPO conversion. HACCP, food microbiology, and quality assurance.',
        url: 'https://example.com/food-digest-1'
      },
      'jsearch',
      'jsearch-food-1',
      foodProfile
    )!;

    const digest = generateEmailDigestHtml(
      [sampleJob],
      foodProfile.name,
      foodProfile.accentColor,
      foodProfile.candidateName
    );
    assert.ok(digest.subject.includes('Food Technology & QA Internship Radar'));
    assert.ok(digest.html.includes('Hey Nakshatra!'));
    assert.ok(digest.text.includes('Hey Nakshatra!'));
    assert.ok(digest.html.includes('#d97706'));
    assert.ok(digest.html.includes('[Paid / Stipend]'));
    assert.ok(digest.html.includes('[PPO / Full-Time Conversion]'));

    const emptyDigest = generateEmailDigestHtml(
      [],
      foodProfile.name,
      foodProfile.accentColor,
      foodProfile.candidateName
    );
    assert.ok(emptyDigest.subject.includes('0 New Roles Found Today'));
    assert.ok(emptyDigest.html.includes('Hey Nakshatra'));
    assert.ok(emptyDigest.text.includes('Hey Nakshatra'));
  });

  it('wires RECIPIENT_EMAIL_FOODTECH in GitHub Actions workflow and .env.example (REG-007)', () => {
    const workflow = fs.readFileSync(path.resolve('.github/workflows/daily_radar.yml'), 'utf-8');
    assert.ok(
      workflow.includes('RECIPIENT_EMAIL_FOODTECH: ${{ secrets.RECIPIENT_EMAIL_FOODTECH }}'),
      'daily_radar.yml must map RECIPIENT_EMAIL_FOODTECH secret'
    );

    const envExample = fs.readFileSync(path.resolve('.env.example'), 'utf-8');
    assert.ok(
      envExample.includes('RECIPIENT_EMAIL_FOODTECH'),
      '.env.example must document RECIPIENT_EMAIL_FOODTECH'
    );
  });
});
