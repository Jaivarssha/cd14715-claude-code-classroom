import type { AgentDefinition } from '@anthropic-ai/claude-agent-sdk';
import { testCoverageAnalyzerPrompt } from '../prompts/test-coverage-analyzer.prompt.js';

export const testCoverageAnalyzer: AgentDefinition = {
  description:
    'Evaluates test coverage, missing test scenarios, regression risks, and test quality in pull requests.',
  model: 'inherit',
  tools: ['Read', 'Grep', 'Glob', 'Bash', 'Skill'],
  prompt: testCoverageAnalyzerPrompt,
};
