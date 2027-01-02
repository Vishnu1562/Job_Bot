import type { JobProfile } from '../types.ts';
import { DEFAULT_TARGET_COMPANIES } from './targetCompanies.ts';
import { resolveProfileRecipients } from './recipientResolver.ts';

/**
 * Returns the South-India-only Food Technology & QA Internship profile for Nakshatra S.
 */
export function getFoodTechInternProfile(
  env: Record<string, string | undefined> = process.env
): JobProfile {
  const defaultRecipient = env.RECIPIENT_EMAIL || '';
  const profileRecipient = env.RECIPIENT_EMAIL_FOODTECH || '';

  return {
    id: 'food-tech-intern',
    name: 'Food Technology & QA Internship Radar',
    candidateName: 'Nakshatra',
    recipientEmail: resolveProfileRecipients(defaultRecipient, profileRecipient),
    locationScope: 'south-india',
    paused: true,
    excludedCompanies: [],
    negativeKeywords: [
      'no stipend',
      'without stipend',
      'zero stipend',
      '0 stipend',
      'not paid',
      'unpaid role',
      'non-paid',
      'non paid'
    ],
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
      'devops',
      'digital marketing',
      'telecaller',
      'bpo',
      'delivery executive',
      'delivery boy',
      'rider',
      'chef',
      'cook',
      'waiter',
      'steward',
      'bartender',
      'housekeeping',
      'cashier',
      'sales executive'
    ],
    targetCompanies: DEFAULT_TARGET_COMPANIES,
    experience: {
      minYears: 0,
      maxYears: 1,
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
        'supervisor',
        'specialist'
      ]
    },
    queryTerms: [
      'food technology intern',
      'food quality assurance intern',
      'food science R&D intern',
      'agriculture food intern'
    ],
    keywords: [
      'food technology',
      'food science',
      'food safety',
      'haccp',
      'fssai',
      'food microbiology',
      'quality assurance',
      'quality control',
      'product development',
      'dairy',
      'agri'
    ],
    skills: [
      {
        tag: '[Paid / Stipend]',
        patterns: ['stipend', /\bpaid\s+intern/i, 'monthly stipend', '₹', /\binr\b/i, /\brs\.?\s*\d/i, 'compensation']
      },
      {
        tag: '[PPO / Full-Time Conversion]',
        patterns: [
          /\bppo\b/i,
          'pre-placement',
          'pre placement',
          'full-time conversion',
          'full time conversion',
          'convert to full',
          'conversion to full',
          'permanent role',
          'future hiring',
          'absorbed as',
          'job offer upon completion'
        ]
      },
      {
        tag: '[Food Technology]',
        patterns: ['food technology', 'food tech', 'food science', 'food processing', 'food analysis', 'food engineering']
      },
      {
        tag: '[QA / QC]',
        patterns: ['quality assurance', 'quality control', /\bqa\s*\/\s*qc\b/i, /\bqa\b/i, /\bqc\b/i]
      },
      {
        tag: '[HACCP / Food Safety]',
        patterns: ['haccp', 'fssai', 'iso 22000', 'fsms', 'food safety', /\bgmp\b/i, 'hygiene', 'allergy']
      },
      {
        tag: '[Food Microbiology & Lab]',
        patterns: ['microbiology', 'lab technique', 'laboratory', 'physicochemical', 'microbial']
      },
      {
        tag: '[Product Development (R&D)]',
        patterns: ['product development', /\bnpd\b/i, /\br&d\b/i, 'formulation', 'sensory', 'shelf life', 'value-added']
      },
      {
        tag: '[Dairy / Beverages]',
        patterns: ['dairy', 'milk', 'beverage', 'beverages', 'bakery', /\bfmcg\b/i]
      },
      {
        tag: '[Agriculture / Agri-Tech]',
        patterns: ['agriculture', 'agritech', 'agri-tech', 'agronomy', /\bcrop\b/i, /\bsoil\b/i, 'farm advisory', 'extension']
      },
      {
        tag: '[MS Office / Data]',
        patterns: [/\bexcel\b/i, 'ms office', 'data analysis', 'powerpoint']
      }
    ],
    defaultTag: '[Food Tech Intern]',
    accentColor: '#d97706'
  };
}
