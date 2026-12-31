import type { DesignRequest } from './schemas';

export function buildAgentPrompt(request: Pick<DesignRequest, 'id'>): string {
  return `Pick up design request ${request.id} from design/requests/${request.id}.json.`;
}
