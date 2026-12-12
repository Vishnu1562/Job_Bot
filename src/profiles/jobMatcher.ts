import type { JobProfile, RawJobListing } from '../types.ts';

export function isJobMatchingProfile(job: RawJobListing, profile: JobProfile): boolean {
  const titleLower = (job.title || '').toLowerCase();

  // Enforce Title Relevance: Drop jobs with conflicting tech stack titles (e.g. Magento, PHP, WordPress)
  if (profile.excludedTitleKeywords && profile.excludedTitleKeywords.length > 0) {
    const isExcluded = profile.excludedTitleKeywords.some((pattern) => {
      if (typeof pattern === 'string') {
        return titleLower.includes(pattern.toLowerCase());
      }
      return pattern.test(titleLower);
    });
    if (isExcluded) return false;
  }

  const combined = `${job.title} ${job.description || ''}`.toLowerCase();

  // For Full Stack, ensure role matches developer keywords AND at least one of target tech stack
  if (profile.id === 'full-stack') {
    const isTechRole =
      combined.includes('developer') ||
      combined.includes('engineer') ||
      combined.includes('architect') ||
      combined.includes('programmer') ||
      combined.includes('full stack') ||
      combined.includes('fullstack');

    if (!isTechRole) return false;

    const targetStack = [
      'angular',
      'nestjs',
      'nest.js',
      '.net',
      'dotnet',
      'c#',
      'postgres',
      'postgresql',
      'mssql',
      'azure devops',
      'github'
    ];
    return targetStack.some((tech) => combined.includes(tech));
  }

  // For Java Backend, ensure developer role AND matches Java / Spring Boot / Hibernate
  if (profile.id === 'java-backend') {
    const isTechRole =
      combined.includes('developer') ||
      combined.includes('engineer') ||
      combined.includes('architect') ||
      combined.includes('programmer') ||
      combined.includes('backend') ||
      combined.includes('software');

    if (!isTechRole) return false;

    const hasJavaCore =
      /(?:^|[^a-zA-Z0-9])java(?:$|[^a-zA-Z0-9])/i.test(combined) ||
      combined.includes('spring') ||
      combined.includes('spring boot') ||
      combined.includes('springboot') ||
      combined.includes('hibernate');

    return hasJavaCore;
  }

  // For PL/SQL Developer, ensure tech role AND matches PL/SQL or Oracle database keywords
  if (profile.id === 'plsql-developer') {
    const isTechRole =
      combined.includes('developer') ||
      combined.includes('engineer') ||
      combined.includes('analyst') ||
      combined.includes('programmer') ||
      combined.includes('consultant') ||
      combined.includes('specialist');

    if (!isTechRole) return false;

    const hasPlsqlCore =
      combined.includes('pl/sql') ||
      combined.includes('plsql') ||
      combined.includes('oracle') ||
      combined.includes('adf') ||
      combined.includes('sql developer');

    return hasPlsqlCore;
  }

  // For Financial Analyst & Audit Support, require finance/audit role title + finance domain context and block coding roles
  if (profile.id === 'financial-analyst') {
    const isCodingOrEngineeringTitle =
      titleLower.includes('developer') ||
      titleLower.includes('engineer') ||
      titleLower.includes('programmer') ||
      titleLower.includes('architect') ||
      titleLower.includes('devops') ||
      titleLower.includes('sre');

    if (isCodingOrEngineeringTitle) return false;

    const isFinanceOrAuditTitle =
      titleLower.includes('financial') ||
      titleLower.includes('finance') ||
      titleLower.includes('audit') ||
      titleLower.includes('assurance') ||
      titleLower.includes('accounts') ||
      titleLower.includes('accounting') ||
      titleLower.includes('fp&a') ||
      titleLower.includes('fpa') ||
      titleLower.includes('treasury') ||
      titleLower.includes('reconciliation') ||
      titleLower.includes('payroll') ||
      /\btax\b/i.test(titleLower) ||
      titleLower.includes('equity') ||
      titleLower.includes('investment') ||
      titleLower.includes('fund') ||
      titleLower.includes('valuation') ||
      titleLower.includes('credit analyst') ||
      titleLower.includes('risk analyst') ||
      titleLower.includes('business analyst') ||
      titleLower.includes('reporting analyst') ||
      titleLower.includes('operations analyst');

    if (!isFinanceOrAuditTitle) return false;

    const financeDomainTerms = [
      'financial',
      'finance',
      'audit',
      'assurance',
      'accounting',
      'reconciliation',
      'cash flow',
      'tally',
      'payroll',
      'fp&a',
      'fpa',
      'p&l',
      'balance sheet',
      'general ledger',
      'accounts payable',
      'accounts receivable',
      'valuation',
      'mutual fund',
      'nism',
      'treasury',
      'fund accounting',
      'taxation',
      'gst',
      'tds',
      'budgeting',
      'forecasting',
      'equity research',
      'structured finance',
      'statutory',
      'compliance'
    ];

    return financeDomainTerms.some((term) => combined.includes(term));
  }

  // For Food Technology & QA Internship, require intern/trainee title + food/dairy/HACCP/agri domain
  if (profile.id === 'food-tech-intern') {
    const isExcludedRoleTitle =
      titleLower.includes('software') ||
      titleLower.includes('developer') ||
      titleLower.includes('programmer') ||
      titleLower.includes('devops') ||
      /\b(?:chef|cook|waiter|steward|bartender|delivery|rider)\b/i.test(titleLower);

    if (isExcludedRoleTitle) return false;

    const isInternshipOrTraineeTitle =
      /\b(?:intern|internship|interns|trainee|trainees|apprentice|student)\b/i.test(titleLower);

    if (!isInternshipOrTraineeTitle) return false;

    const foodAgriDomainPatterns: (string | RegExp)[] = [
      'food',
      'haccp',
      'fssai',
      'fsms',
      'iso 22000',
      'dairy',
      'milk',
      'beverage',
      'beverages',
      'bakery',
      'nutraceutical',
      'sensory evaluation',
      'microbiology',
      'agri',
      'agriculture',
      'agritech',
      'agri-tech',
      'agronomy',
      /\bcrop\b/i,
      /\bsoil\b/i
    ];

    return foodAgriDomainPatterns.some((pattern) =>
      typeof pattern === 'string' ? combined.includes(pattern) : pattern.test(combined)
    );
  }

  // Standard matching for other profiles
  return profile.keywords.some((kw) => {
    if (typeof kw === 'string') {
      return combined.includes(kw.toLowerCase());
    }
    return kw.test(combined);
  });
}

export function extractProfileSkillTags(
  title: string,
  description: string = '',
  profile: JobProfile
): string[] {
  const combined = `${title} ${description}`;
  const foundTags: string[] = [];

  for (const rule of profile.skills) {
    const matches = rule.patterns.some((pattern) => {
      if (typeof pattern === 'string') {
        return combined.toLowerCase().includes(pattern.toLowerCase());
      }
      return pattern.test(combined);
    });

    if (matches && !foundTags.includes(rule.tag)) {
      foundTags.push(rule.tag);
    }
  }

  if (foundTags.length === 0) {
    foundTags.push(profile.defaultTag);
  }

  return foundTags;
}
