import type { JobProfile } from '../types.ts';
import { DEFAULT_TARGET_COMPANIES } from './targetCompanies.ts';
import { resolveProfileRecipients } from './recipientResolver.ts';

/**
 * Returns the Financial Analyst & Audit Support job search profile for Devendu M.
 */
export function getFinanceAnalystProfile(
  env: Record<string, string | undefined> = process.env
): JobProfile {
  const defaultRecipient = env.RECIPIENT_EMAIL || '';
  const profileRecipient = env.RECIPIENT_EMAIL_FINANCE || '';

  return {
    id: 'financial-analyst',
    name: 'Financial Analyst & Audit Support Job Radar',
    candidateName: 'Devendu',
    recipientEmail: resolveProfileRecipients(defaultRecipient, profileRecipient),
    paused: true,
    excludedCompanies: [],
    excludedTitleKeywords: [
      'software developer',
      'software engineer',
      'full stack',
      'fullstack',
      'frontend developer',
      'backend developer',
      'web developer',
      'mobile developer',
      'ios developer',
      'android developer',
      'flutter',
      'react native',
      'devops',
      'site reliability',
      'magento',
      'wordpress',
      'shopify',
      'drupal',
      'php',
      'ruby',
      'rails',
      'salesforce developer',
      'data engineer',
      'machine learning',
      'qa engineer',
      'quality assurance',
      'ui/ux',
      'graphic designer',
      'digital marketing',
      'seo',
      'content writer',
      'telecaller',
      'bpo',
      'customer support',
      'hr executive',
      'recruiter',
      'talent acquisition'
    ],
    targetCompanies: DEFAULT_TARGET_COMPANIES,
    experience: {
      minYears: 0,
      maxYears: 2,
      excludedSeniority: [
        'director',
        'vp',
        'vice president',
        'head of',
        'principal',
        'manager',
        'senior',
        'sr',
        'lead',
        'staff',
        'chief',
        'partner',
        'intern',
        'internship'
      ]
    },
    queryTerms: [
      'financial analyst',
      'finance audit associate',
      'junior financial analyst',
      'accounts finance executive'
    ],
    keywords: [
      'financial analyst',
      'junior financial analyst',
      'finance analyst',
      'audit associate',
      'audit support',
      'assurance associate',
      'accounts executive',
      'finance executive',
      'financial reporting',
      'fp&a',
      'bank reconciliation',
      'tally prime',
      'payroll support',
      'cash flow'
    ],
    skills: [
      {
        tag: '[Financial Analysis]',
        patterns: [
          'financial analysis',
          'financial analyst',
          'fp&a',
          'financial modeling',
          'valuation',
          'variance analysis',
          'budgeting',
          'forecasting',
          'corporate finance'
        ]
      },
      {
        tag: '[Audit & Compliance]',
        patterns: [
          'audit',
          'assurance',
          'compliance',
          'internal audit',
          'statutory',
          'document review',
          'accounting standards'
        ]
      },
      {
        tag: '[Bank Reconciliation]',
        patterns: [
          'bank reconciliation',
          'reconciliation',
          'cash flow',
          'general ledger',
          'accounts payable',
          'accounts receivable',
          'p&l'
        ]
      },
      {
        tag: '[Tally Prime]',
        patterns: ['tally prime', 'tallyprime', /\btally\b/i, /\bgst\b/i, /\btds\b/i]
      },
      {
        tag: '[Payroll Support]',
        patterns: ['payroll', 'salary processing']
      },
      {
        tag: '[Excel (MOS)]',
        patterns: ['microsoft excel', 'ms excel', /\bexcel\b/i, 'vlookup', 'pivot table']
      },
      {
        tag: '[Power BI]',
        patterns: ['power bi', 'powerbi', /\bdax\b/i, 'business intelligence']
      },
      {
        tag: '[Python]',
        patterns: [/(?:^|[^a-zA-Z0-9])python(?:$|[^a-zA-Z0-9])/i, 'pandas', 'numpy']
      },
      {
        tag: '[MySQL / SQL]',
        patterns: ['mysql', /\bsql\b/i, 'database query']
      },
      {
        tag: '[SPSS / Analytics]',
        patterns: ['ibm spss', /\bspss\b/i, 'qm for windows', 'statistical analysis']
      },
      {
        tag: '[NISM / Markets]',
        patterns: [
          /\bnism\b/i,
          'mutual fund',
          'equity',
          'fixed income',
          'fixed-income',
          'portfolio',
          'structured finance'
        ]
      }
    ],
    defaultTag: '[Financial Analyst]',
    accentColor: '#15803d'
  };
}
