
import { query } from '@anthropic-ai/claude-agent-sdk';
import type { AgentDefinition } from '@anthropic-ai/claude-agent-sdk';
import { codeQualityAnalyzer, testCoverageAnalyzer, refactoringSuggester } from './agents/index.js';
import { orchestratorPrompt } from './prompts/index.js';
import { mcpServersConfig } from './config/mcp.config.js';
import { ReviewReportSchema, ReviewReportJSONSchema, type ReviewReport } from './types/index.js';
import { buildSdkEnv } from './utils/sdk-env.js';
import { logger } from './utils/logger.js';
import { RateLimiter, type RateLimiterConfig } from './utils/rate-limiter.js';

/**
 * Orchestrator configuration options
 */
export interface OrchestratorOptions {
  model?: string;
  maxTurns?: number;
  rateLimit?: Partial<RateLimiterConfig>;
}

/**
 * Main Code Review Orchestrator
 * Coordinates subagents to analyze pull requests and generate comprehensive reports
 */
export class CodeReviewOrchestrator {
  private model: string;
  private maxTurns: number;
  private agents: Record<string, AgentDefinition>;
  private rateLimiter: RateLimiter;
  constructor(options: OrchestratorOptions = {}) {
    this.model = options.model ?? process.env.ANTHROPIC_MODEL ?? 'claude-sonnet-5-5';
    this.maxTurns = options.maxTurns ?? 30;
    this.rateLimiter = new RateLimiter(options.rateLimit);
    this.agents = {
      'code-quality-analyzer': codeQualityAnalyzer,
      'test-coverage-analyzer': testCoverageAnalyzer,
      'refactoring-suggester': refactoringSuggester
    };
  }
  /**
   * Review a pull request using parallel subagent analysis
   * @param owner - Repository owner
   * @param repo - Repository name
   * @param prNumber - Pull request number
   * @returns Complete review report
   */

  async reviewPullRequest(
    owner: string,
    repo: string,
    prNumber: number
  ): Promise<ReviewReport> {
    const startTime = Date.now();
    await this.rateLimiter.acquire(5000);

    logger.info(`Starting review for ${owner}/${repo} PR #${prNumber}`);

    const prompt = `
${orchestratorPrompt}

Review this pull request:
Repository owner: ${owner}
Repository name: ${repo}
Pull request number: ${prNumber}
`;

    try {
      const response = query({
        prompt,
        options: {
          model: this.model,
          maxTurns: this.maxTurns,
          cwd: process.cwd(),
          agents: this.agents,
          mcpServers: mcpServersConfig,
          outputFormat: {
            type: 'json_schema',
            schema: ReviewReportJSONSchema
          },
          env: buildSdkEnv(),

          settingSources: ['project'],
          allowedTools: [
            'Task',
            'Skill',
            'Read',
            'Grep',
            'Glob',
            'mcp__github__get_pull_request',
            'mcp__github__get_pull_request_files',
            'mcp__github__get_file_contents',
            'mcp__eslint__lint-files'
          ],
          permissionMode: 'default'
        }
      });

      let structuredOutput: unknown;

      for await (const message of response) {
        if (message.type === 'result') {
          if (message.subtype === 'success') {
            structuredOutput = message.structured_output;
          } else {
            const details =
              'errors' in message && message.errors?.length
                ? message.errors.join('; ')
                : `Claude request ended with status: ${message.subtype}. Check the API configuration and review limits, then try again.`;

            throw new Error(details);
          }
        }
      }

      if (!structuredOutput) {
        throw new Error('Claude did not return a structured review report');
      }

      const result = ReviewReportSchema.safeParse(structuredOutput);

      if (!result.success) {
        throw new Error(`Invalid review report: ${result.error.message}`);
      }

      logger.info(`Review completed for ${owner}/${repo} PR #${prNumber}`);

      return result.data;
      } finally {
        this.rateLimiter.release();
      }
    }
  }
