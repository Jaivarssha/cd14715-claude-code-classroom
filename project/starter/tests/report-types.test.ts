import { describe, it, expect } from 'vitest';
import { ReviewReportSchema } from '../src/types/index.js';

describe('ReviewReportSchema', () => {
  const validReport = {
    pullRequest: {
      owner: 'octocat',
      repo: 'Hello-World',
      number: 1
    },
    fileReviews: [
      {
        file: 'src/index.ts',
        codeQuality: {
          file: 'src/index.ts',
          issues: [
            {
              line: 10,
              severity: 'medium',
              category: 'maintainability',
              description: 'Example maintainability issue',
              suggestion: 'Extract this logic into a helper function'
            }
          ],
          overallScore: 90,
          summary: 'Good code quality'
        },
        testCoverage: {
          file: 'src/index.ts',
          hasTests: true,
          testFiles: ['tests/index.test.ts'],
          untestedPaths: [
            {
              type: 'edge-case',
              location: 'line 10',
              priority: 'low',
              reasoning: 'An edge case is not covered',
              suggestedTest: 'Add an edge-case test'
            }
          ],
          coverageEstimate: 85,
          summary: 'Most paths are covered'
        },
        refactorings: {
          file: 'src/index.ts',
          suggestions: [
            {
              type: 'simplify',
              location: 'line 10',
              impact: 'low',
              description: 'Simplify the conditional',
              before: 'if (value === true)',
              after: 'if (value)',
              benefits: 'Improves readability'
            }
          ],
          summary: 'One small improvement suggested'
        }
      }
    ],
    summary: {
      totalFiles: 1,
      overallScore: 90,
      criticalIssues: 0,
      highPriorityTests: 0,
      refactoringOpportunities: 1
    },
    recommendations: [
      {
        priority: 'medium',
        category: 'maintainability',
        description: 'Consider simplifying the conditional',
        files: ['src/index.ts']
      }
    ],
    metadata: {
      analyzedAt: new Date().toISOString(),
      duration: 1200,
      agentVersions: {
        codeQuality: '1.0.0',
        testCoverage: '1.0.0',
        refactoring: '1.0.0'
      }
    }
  };

  it('should accept a valid review report', () => {
    const result = ReviewReportSchema.safeParse(validReport);

    expect(result.success).toBe(true);
  });

  it('should reject an empty object', () => {
    const result = ReviewReportSchema.safeParse({});

    expect(result.success).toBe(false);
  });

  it('should reject an invalid pull request number', () => {
    const invalidReport = {
      ...validReport,
      pullRequest: {
        ...validReport.pullRequest,
        number: 'not-a-number'
      }
    };

    const result = ReviewReportSchema.safeParse(invalidReport);

    expect(result.success).toBe(false);
  });

  it('should reject an invalid issue severity', () => {
    const invalidReport = {
      ...validReport,
      fileReviews: [
        {
          ...validReport.fileReviews[0],
          codeQuality: {
            ...validReport.fileReviews[0].codeQuality,
            issues: [
              {
                ...validReport.fileReviews[0].codeQuality.issues[0],
                severity: 'urgent'
              }
            ]
          }
        }
      ]
    };

    const result = ReviewReportSchema.safeParse(invalidReport);

    expect(result.success).toBe(false);
  });
});
