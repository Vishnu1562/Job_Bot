import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { JobDatabase } from '../src/db/jobDatabase.ts';
import { generateWebPortal } from '../src/portal/portalPageBuilder.ts';
import type { JobProfile } from '../src/types.ts';

describe('[HF-064 & EC-027] Public Profile Metadata Bridge (profiles.json)', () => {
  let db: JobDatabase;

  const testProfiles: JobProfile[] = [
    {
      id: 'power-platform',
      name: 'Power Platform Job Radar',
      candidateName: 'Celine',
      recipientEmail: 'celine@example.com',
      excludedCompanies: [/\bwipro\b/i],
      accentColor: '#742774',
      experience: { minYears: 3, maxYears: 8 },
      queryTerms: ['power apps developer', 'power platform'],
      keywords: ['power apps'],
      skills: [
        { tag: '[Canvas Apps]', patterns: ['canvas'] },
        { tag: '[Dataverse]', patterns: ['dataverse'] },
        { tag: '[Canvas Apps]', patterns: ['canvas apps'] }
      ],
      defaultTag: '[Power Apps Developer]'
    },
    {
      id: 'java-backend',
      name: 'Java & Spring Boot Developer Job Radar',
      candidateName: 'Aswin',
      recipientEmail: 'aswin@example.com',
      accentColor: '#ea580c',
      experience: { minYears: 2, maxYears: 6 },
      queryTerms: ['java developer'],
      keywords: ['java'],
      skills: [{ tag: '[Spring Boot]', patterns: ['spring boot'] }],
      defaultTag: '[Java Backend]'
    }
  ];

  beforeEach(() => {
    db = new JobDatabase(':memory:');
  });

  it('exports sanitized public profile metadata with deduplicated skillTags and no PII [HF-064 & EC-027]', async () => {
    const exporter = await import('../src/portal/portalDataExporter.ts');
    assert.strictEqual(typeof (exporter as any).exportPublicProfiles, 'function', 'exportPublicProfiles must be exported');

    const exported = (exporter as any).exportPublicProfiles(testProfiles);
    assert.ok(exported.generatedAt, 'Must include generatedAt timestamp');
    assert.strictEqual(exported.profiles.length, 2);

    const pp = exported.profiles[0];
    assert.strictEqual(pp.id, 'power-platform');
    assert.strictEqual(pp.name, 'Power Platform Job Radar');
    assert.strictEqual(pp.accentColor, '#742774');
    assert.deepStrictEqual(pp.experience, { minYears: 3, maxYears: 8 });
    assert.deepStrictEqual(pp.queryTerms, ['power apps developer', 'power platform']);
    assert.deepStrictEqual(pp.skillTags, ['[Canvas Apps]', '[Dataverse]']);
    assert.strictEqual(pp.defaultTag, '[Power Apps Developer]');

    // Privacy invariant: never expose candidateName, recipientEmail, or exclusions
    assert.strictEqual(pp.candidateName, undefined);
    assert.strictEqual(pp.recipientEmail, undefined);
    assert.strictEqual(pp.excludedCompanies, undefined);
  });

  it('writes profiles.json alongside jobs.json in generateWebPortal [HF-064]', () => {
    const tempOut = path.resolve('test-docs-profiles-temp');
    try {
      const result = generateWebPortal(db, testProfiles, tempOut) as any;
      const profilesPath = path.join(tempOut, 'profiles.json');
      assert.ok(fs.existsSync(profilesPath), 'profiles.json must be written to outputDir');
      assert.strictEqual(result.profilesJsonPath, profilesPath, 'Must return profilesJsonPath');

      const parsed = JSON.parse(fs.readFileSync(profilesPath, 'utf-8'));
      assert.strictEqual(parsed.profiles.length, 2);
      assert.strictEqual(parsed.profiles[0].id, 'power-platform');
      assert.deepStrictEqual(parsed.profiles[0].skillTags, ['[Canvas Apps]', '[Dataverse]']);
      assert.strictEqual(parsed.profiles[0].candidateName, undefined);
      assert.strictEqual(parsed.profiles[1].recipientEmail, undefined);
    } finally {
      if (fs.existsSync(tempOut)) {
        fs.rmSync(tempOut, { recursive: true, force: true });
      }
    }
  });
});
