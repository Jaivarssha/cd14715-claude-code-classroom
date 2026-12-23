import type { AgentDefinition } from '@anthropic-ai/claude-agent-sdk';
import { codeQualityAnalyzerPrompt } from '../prompts/code-quality-analyzer.prompt.js';

export const codeQualityAnalyzer: AgentDefinition = {
  description:
    'Identifies actual code defects, functional bugs, security vulnerabilities, and correctness issues in pull requests.',
  model: 'inherit',
  tools: ['Read', 'Grep', 'Glob', 'Bash', 'Skill'],
  prompt: codeQualityAnalyzerPrompt,
};
