import { randomUUID } from 'node:crypto';
import { mkdir, readdir, readFile, rename, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import {
  ID_RE,
  createDesignRequestSchema,
  designRequestSchema,
  flowDefinitionSchema,
  screenManifestSchema,
  type CreateDesignRequest,
  type DesignRequest,
  type FlowDefinition,
  type FlowEdge,
  type ScreenManifest,
} from '../src/lib/schemas';
import { validateFlowData } from '../src/lib/flowGraph';

export class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ValidationError';
  }
}

export class NotFoundError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'NotFoundError';
  }
}

export interface FileStore {
  listFlows(): Promise<FlowDefinition[]>;
  saveFlow(flow: FlowDefinition): Promise<FlowDefinition>;
  listRequests(): Promise<DesignRequest[]>;
  createRequest(input: CreateDesignRequest): Promise<DesignRequest>;
  exportHandoff(screenId: string): Promise<{ path: string }>;
}

function isEnoent(error: unknown): boolean {
  return (error as NodeJS.ErrnoException | undefined)?.code === 'ENOENT';
}

function formatIssues(issues: ReadonlyArray<{ path: ReadonlyArray<PropertyKey>; message: string }>): string {
  return issues
    .map((issue) => {
      const location = issue.path.map(String).join('.');
      return location ? `${location}: ${issue.message}` : issue.message;
    })
    .join('; ');
}

async function writeFileAtomic(target: string, contents: string): Promise<void> {
  const dir = path.dirname(target);
  await mkdir(dir, { recursive: true });
  const tempPath = path.join(dir, `.${path.basename(target)}.${randomUUID()}.tmp`);
  try {
    await writeFile(tempPath, contents, 'utf8');
    await rename(tempPath, target);
  } catch (error) {
    await unlink(tempPath).catch(() => undefined);
    throw error;
  }
}

export function assertSafeId(id: unknown, label: string): asserts id is string {
  if (typeof id !== 'string' || !ID_RE.test(id)) {
    throw new ValidationError(`Invalid ${label} "${String(id)}".`);
  }
}

function renderHotspots(manifest: ScreenManifest): string {
  if (manifest.hotspots.length === 0) return '_No hotspots defined._';
  const rows = manifest.hotspots.map(
    (hotspot) => `| \`${hotspot.id}\` | ${hotspot.label.replace(/\|/g, '\\|')} |`,
  );
  return ['| Hotspot | Label |', '| --- | --- |', ...rows].join('\n');
}

function renderFlowConnections(flows: FlowDefinition[], screenId: string): string {
  if (flows.length === 0) return '_No saved flows include this screen._';
  const edgeLine = (edge: FlowEdge) => `- \`${edge.from}.${edge.hotspot} → ${edge.to}\``;
  return flows
    .map((flow) => {
      const outgoing = flow.edges.filter((edge) => edge.from === screenId);
      const incoming = flow.edges.filter((edge) => edge.to === screenId);
      return [
        `### ${flow.name} (\`${flow.id}\`)`,
        '',
        `Flow file: \`portal/src/flows/${flow.id}.json\``,
        '',
        '**Outgoing**',
        ...(outgoing.length > 0 ? outgoing.map(edgeLine) : ['- _None._']),
        '',
        '**Incoming**',
        ...(incoming.length > 0 ? incoming.map(edgeLine) : ['- _None._']),
      ].join('\n');
    })
    .join('\n\n');
}

export function createFileStore(repoRoot: string): FileStore {
  const flowsDir = path.join(repoRoot, 'portal/src/flows');
  const framesDir = path.join(repoRoot, 'portal/src/screens/frames');
  const requestsDir = path.join(repoRoot, 'design/requests');
  const handoffsDir = path.join(repoRoot, 'design/handoffs');

  async function readManifests(): Promise<Record<string, ScreenManifest>> {
    let entries;
    try {
      entries = await readdir(framesDir, { withFileTypes: true });
    } catch (error) {
      if (isEnoent(error)) return {};
      throw error;
    }

    const manifests: Record<string, ScreenManifest> = {};
    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      const manifestPath = path.join(framesDir, entry.name, 'manifest.json');
      let text: string;
      try {
        text = await readFile(manifestPath, 'utf8');
      } catch (error) {
        if (isEnoent(error)) continue;
        throw error;
      }
      const parsed = screenManifestSchema.safeParse(JSON.parse(text) as unknown);
      if (!parsed.success) {
        throw new Error(
          `Invalid manifest for screen folder "${entry.name}": ${formatIssues(parsed.error.issues)}`,
        );
      }
      if (parsed.data.id !== entry.name) {
        throw new Error(`Manifest id "${parsed.data.id}" does not match screen folder "${entry.name}".`);
      }
      manifests[parsed.data.id] = parsed.data;
    }
    return manifests;
  }

  async function listJsonNames(dir: string): Promise<string[]> {
    let names: string[];
    try {
      names = await readdir(dir);
    } catch (error) {
      if (isEnoent(error)) return [];
      throw error;
    }
    return names.filter((name) => name.endsWith('.json') && !name.startsWith('.')).sort();
  }

  async function listFlows(): Promise<FlowDefinition[]> {
    const names = await listJsonNames(flowsDir);
    if (names.length === 0) return [];
    const manifests = await readManifests();
    const flows: FlowDefinition[] = [];
    for (const name of names) {
      const raw = await readFile(path.join(flowsDir, name), 'utf8');
      const parsed = flowDefinitionSchema.safeParse(JSON.parse(raw) as unknown);
      if (!parsed.success) {
        throw new Error(`Invalid flow file "${name}": ${formatIssues(parsed.error.issues)}`);
      }
      const errors = validateFlowData(parsed.data, manifests);
      if (errors.length > 0) {
        throw new Error(`Invalid flow "${parsed.data.id}": ${errors.join(' ')}`);
      }
      flows.push(parsed.data);
    }
    flows.sort((a, b) => a.id.localeCompare(b.id));
    return flows;
  }

  async function saveFlow(flow: FlowDefinition): Promise<FlowDefinition> {
    const parsed = flowDefinitionSchema.safeParse(flow as unknown);
    if (!parsed.success) {
      throw new ValidationError(formatIssues(parsed.error.issues));
    }
    assertSafeId(parsed.data.id, 'flow id');
    const manifests = await readManifests();
    const errors = validateFlowData(parsed.data, manifests);
    if (errors.length > 0) {
      throw new ValidationError(errors.join(' '));
    }
    await writeFileAtomic(
      path.join(flowsDir, `${parsed.data.id}.json`),
      `${JSON.stringify(parsed.data, null, 2)}\n`,
    );
    return parsed.data;
  }

  async function listRequests(): Promise<DesignRequest[]> {
    const names = await listJsonNames(requestsDir);
    const requests: DesignRequest[] = [];
    for (const name of names) {
      const raw = await readFile(path.join(requestsDir, name), 'utf8');
      const parsed = designRequestSchema.safeParse(JSON.parse(raw) as unknown);
      if (!parsed.success) {
        throw new Error(`Invalid request file "${name}": ${formatIssues(parsed.error.issues)}`);
      }
      requests.push(parsed.data);
    }
    requests.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return requests;
  }

  async function createRequest(input: CreateDesignRequest): Promise<DesignRequest> {
    const parsed = createDesignRequestSchema.safeParse(input as unknown);
    if (!parsed.success) {
      throw new ValidationError(formatIssues(parsed.error.issues));
    }
    const data = parsed.data;
    for (const reference of data.references) {
      assertSafeId(reference, 'reference id');
    }
    if (data.flowId !== null) {
      assertSafeId(data.flowId, 'flow id');
    }
    if (data.attachTo !== null) {
      assertSafeId(data.attachTo.screenId, 'screen id');
      assertSafeId(data.attachTo.hotspotId, 'hotspot id');
    }

    const id = `req-${Date.now().toString(36)}-${randomUUID().slice(0, 4)}`;
    const request: DesignRequest = {
      id,
      title: data.title,
      requirements: data.requirements,
      references: data.references,
      flowId: data.flowId,
      attachTo: data.attachTo,
      createdAt: new Date().toISOString(),
      status: 'pending',
    };
    const validated = designRequestSchema.safeParse(request);
    if (!validated.success) {
      throw new ValidationError(formatIssues(validated.error.issues));
    }
    assertSafeId(validated.data.id, 'request id');
    await writeFileAtomic(
      path.join(requestsDir, `${validated.data.id}.json`),
      `${JSON.stringify(validated.data, null, 2)}\n`,
    );
    return validated.data;
  }

  async function exportHandoff(screenId: string): Promise<{ path: string }> {
    assertSafeId(screenId, 'screen id');
    const screenDir = path.join(framesDir, screenId);
    let manifestText: string;
    try {
      manifestText = await readFile(path.join(screenDir, 'manifest.json'), 'utf8');
      await readFile(path.join(screenDir, 'screen.tsx'), 'utf8');
    } catch (error) {
      if (isEnoent(error)) throw new NotFoundError(`Screen "${screenId}" was not found.`);
      throw error;
    }
    const parsed = screenManifestSchema.safeParse(JSON.parse(manifestText) as unknown);
    if (!parsed.success) {
      throw new Error(`Invalid manifest for screen "${screenId}": ${formatIssues(parsed.error.issues)}`);
    }
    const manifest = parsed.data;
    const flows = (await listFlows()).filter((flow) => flow.screenIds.includes(screenId));

    const markdown = [
      `# Mobile Handoff — ${manifest.title}`,
      '',
      `- **Screen ID:** \`${manifest.id}\``,
      `- **Group:** \`${manifest.group}\``,
      `- **Frame:** \`portal/src/screens/frames/${screenId}/screen.tsx\``,
      `- **Source:** ${manifest.source ? `\`${manifest.source}\`` : '_New screen_'}`,
      '',
      '## Manifest',
      '',
      '```json',
      JSON.stringify(manifest, null, 2),
      '```',
      '',
      '## Hotspots',
      '',
      renderHotspots(manifest),
      '',
      '## Flow connections',
      '',
      renderFlowConnections(flows, screenId),
      '',
      '## Mapping',
      '',
      'See [portal/docs/mobile-handoff.md](../../../portal/docs/mobile-handoff.md) for the Tailwind to React Native token and primitive mapping, target file layout, and acceptance checks.',
      '',
      '## Before mobile implementation',
      '',
      '- [ ] Target feature/module and destination files confirmed',
      '- [ ] Route entry and exit points confirmed',
      '- [ ] Data source, API, and state ownership confirmed',
      '- [ ] Copy and assets finalized',
      '',
    ].join('\n');

    const targetDir = path.join(handoffsDir, screenId);
    await writeFileAtomic(path.join(targetDir, 'HANDOFF.md'), markdown);
    return { path: `design/handoffs/${screenId}/HANDOFF.md` };
  }

  return { listFlows, saveFlow, listRequests, createRequest, exportHandoff };
}
