import { expect, it } from 'vitest';
import { buildAgentPrompt } from './requests';

it('builds the exact agent pickup prompt', () => {
  expect(buildAgentPrompt({ id: 'req-abc-1234' })).toBe('Pick up design request req-abc-1234 from design/requests/req-abc-1234.json.');
});
