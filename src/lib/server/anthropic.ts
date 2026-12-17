import Anthropic from '@anthropic-ai/sdk';

/** Shared Anthropic client for Claude API routes. */
export function anthropic() {
  return new Anthropic();
}

/** Server-side model fallback when the primary model declines. */
export const fallback = {
  betas: ['server-side-fallback-2026-07-01'],
  fallbacks: 'default' as const,
};
