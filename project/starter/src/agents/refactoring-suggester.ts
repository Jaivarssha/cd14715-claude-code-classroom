import type { AgentDefinition } from '@anthropic-ai/claude-agent-sdk';
import { refactoringSuggesterPrompt } from '../prompts/refactoring-suggester.prompt.js';

export const refactoringSuggester: AgentDefinition = {
  description:
    'Identifies safe code refactoring opportunities that improve structure, readability, and maintainability without changing behavior.',
  model: 'inherit',
  tools: ['Read', 'Grep', 'Glob', 'Bash', 'Skill'],
  prompt: refactoringSuggesterPrompt,
};
