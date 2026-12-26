'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import type {
  LessonVersionDefinition,
  LocalizedText,
  NodeInput,
  SectionInput,
} from '@loq/contracts';
import { api, errorMessage } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { formatDate, pickEn, uid } from '@/lib/format';
import type {
  AssetRow,
  ConceptRow,
  VersionDetail,
  VersionSummary,
} from '@/lib/types';
import {
  Badge,
  ErrorBox,
  Field,
  Loading,
  LocalizedField,
  Modal,
  Notice,
  StatusBadge,
} from '@/components/ui';
import FlowPanel, { nextPosition } from '@/components/FlowPanel';
import NodeEditor from '@/components/NodeEditor';
import ActivityEditor from '@/components/ActivityEditor';
import AlternativesPanel from '@/components/AlternativesPanel';
import ValidationWorkflow from '@/components/ValidationWorkflow';
import PreviewSimulator from '@/components/PreviewSimulator';
import LessonAnalyticsPanel from '@/components/LessonAnalyticsPanel';

type Tab = 'builder' | 'alternatives' | 'workflow' | 'preview' | 'analytics';

const TABS: Array<{ id: Tab; label: string }> = [
  { id: 'builder', label: 'Flow builder' },
  { id: 'alternatives', label: 'Adaptive alternatives' },
  { id: 'workflow', label: 'Validation & workflow' },
  { id: 'preview', label: 'Learner preview' },
  { id: 'analytics', label: 'Analytics' },
];

function pickPreferredVersion(versions: VersionSummary[]): VersionSummary | null {
  if (versions.length === 0) return null;
  return (
    versions.find(version => version.status === 'draft') ??
    versions.find(version => version.status === 'in_review') ??
    versions.find(version => version.status === 'published') ??
    versions[0]
  );
}

function defaultNode(kind: NodeInput['kind'], position: number): NodeInput {
  const base = {
    id: uid(),
    sectionId: null,
    key: `${kind}-${Math.random().toString(36).slice(2, 6)}`,
    kind,
    position,
    title: { ur: 'نیا مرحلہ', en: `New ${kind} node` } as LocalizedText,
  };
  if (kind === 'activity') {
    return { ...base, config: { maxAttemptsPerItem: 2 } };
  }
  if (kind === 'assessment') {
    return {
      ...base,
      title: { ur: 'جائزہ', en: 'Assessment gate' },
      config: { passThreshold: 0.8, scoringMode: 'accuracy', maxAttempts: 1 },
    };
  }
  return {
    ...base,
    sectionId: null,
    title: { ur: 'نتیجہ', en: 'Result' },
    config: { title: { ur: 'مبارک ہو!', en: 'Well done!' } },
  };
}

export default function LessonBuilderPage() {
  const params = useParams<{ lessonId: string }>();
  const lessonId = params.lessonId;
  const { canEdit } = useAuth();

  const [versions, setVersions] = useState<VersionSummary[] | null>(null);
  const [versionId, setVersionId] = useState<string | null>(null);
  const [detail, setDetail] = useState<VersionDetail | null>(null);
  const [definition, setDefinition] = useState<LessonVersionDefinition | null>(null);
  const [concepts, setConcepts] = useState<ConceptRow[]>([]);
  const [assets, setAssets] = useState<AssetRow[]>([]);
  const [error, setError] = useState<unknown>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [tab, setTab] = useState<Tab>('builder');
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [selectedActivityId, setSelectedActivityId] = useState<string | null>(null);
  const [showSections, setShowSections] = useState(false);
  const [newNodeKind, setNewNodeKind] = useState<NodeInput['kind']>('activity');
  const [newNodeSection, setNewNodeSection] = useState<string>('');

  const loadVersion = useCallback(
    async (id: string, keepTab = true) => {
      const data = await api<VersionDetail>(`/api/v1/admin/versions/${id}`);
      setDetail(data);
      setDefinition(data.definition);
      setVersions(data.versions);
      setVersionId(id);
      setDirty(false);
      setSaveError(null);
      setSelectedActivityId(null);
      setSelectedNodeId(previous => {
        if (previous && data.definition.nodes.some(node => node.id === previous)) {
          return previous;
        }
        return null;
      });
      if (!keepTab) setTab('builder');
    },
    [],
  );

  const initialLoad = useCallback(async () => {
    try {
      const [versionList, conceptList, assetList] = await Promise.all([
        api<{ versions: VersionSummary[] }>(`/api/v1/admin/lessons/${lessonId}/versions`),
        api<ConceptRow[]>('/api/v1/admin/concepts'),
        api<AssetRow[]>('/api/v1/admin/assets'),
      ]);
      setConcepts(conceptList);
      setAssets(assetList);
      setVersions(versionList.versions);
      const preferred = pickPreferredVersion(versionList.versions);
      if (!preferred) {
        setError(new Error('This lesson has no versions yet.'));
        return;
      }
      await loadVersion(preferred.id);
    } catch (err) {
      setError(err);
    }
  }, [lessonId, loadVersion]);

  useEffect(() => {
    initialLoad();
  }, [initialLoad]);

  const refreshDetail = useCallback(async () => {
    if (!versionId) return;
    const data = await api<VersionDetail>(`/api/v1/admin/versions/${versionId}`);
    setDetail(data);
    setVersions(data.versions);
  }, [versionId]);

  // Warn before leaving with unsaved work.
  useEffect(() => {
    if (!dirty) return;
    const handler = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [dirty]);

  const editable = detail?.version.status === 'draft' && canEdit;

  const updateDefinition = (next: LessonVersionDefinition) => {
    setDefinition(next);
    setDirty(true);
    setNotice(null);
    setSaveError(null);
  };

  const saveDraft = async () => {
    if (!definition || !versionId) return;
    setSaving(true);
    setSaveError(null);
    setNotice(null);
    try {
      const saved = await api<VersionDetail>(
        `/api/v1/admin/versions/${versionId}/definition`,
        { method: 'PUT', body: { definition } },
      );
      setDetail(saved);
      setDefinition(saved.definition);
      setVersions(saved.versions);
      setDirty(false);
      setNotice('Draft saved. Validation ran against the saved definition.');
    } catch (err) {
      setSaveError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const selectedNode = useMemo(
    () => definition?.nodes.find(node => node.id === selectedNodeId) ?? null,
    [definition, selectedNodeId],
  );
  const selectedActivity = useMemo(
    () => definition?.activities.find(activity => activity.id === selectedActivityId) ?? null,
    [definition, selectedActivityId],
  );

  const addNode = () => {
    if (!definition) return;
    const node = defaultNode(newNodeKind, nextPosition(definition.nodes));
    node.sectionId = newNodeSection || null;
    const next: LessonVersionDefinition = {
      ...definition,
      nodes: [...definition.nodes, node],
      entryNodeId: definition.entryNodeId ?? node.id,
    };
    updateDefinition(next);
    setSelectedNodeId(node.id);
    setSelectedActivityId(null);
  };

  const openVersion = async (id: string) => {
    if (dirty && !window.confirm('You have unsaved changes. Discard them and open another version?')) {
      return;
    }
    try {
      await loadVersion(id, false);
    } catch (err) {
      setError(err);
    }
  };

  if (error) return <ErrorBox error={error} />;
  if (!detail || !definition || !versions) return <Loading label="Loading lesson builder…" />;

  const status = detail.version.status;
  const lesson = detail.lesson;

  return (
    <div className="stack">
      <div className="page-head" style={{ marginBottom: 8 }}>
        <div>
          <div className="row small muted" style={{ marginBottom: 6 }}>
            <Link href="/courses">Courses</Link>
            <span>/</span>
            <Link href={`/courses/${lesson.courseId}`}>{pickEn(detail.context.courseTitle)}</Link>
            <span>/</span>
            <span>{pickEn(detail.context.moduleTitle)}</span>
            <span>/</span>
            <span className="mono">{lesson.slug}</span>
          </div>
          <div className="row-wrap" style={{ gap: 10 }}>
            <h1 className="page-title">{pickEn(lesson.title)}</h1>
            <span className="badge tone-gray" style={{ fontSize: 12 }}>
              v{detail.version.versionNumber}
            </span>
            <StatusBadge status={status} />
            {lesson.publishedVersionId === versionId && (
              <Badge tone="green">live for learners</Badge>
            )}
            {dirty && <Badge tone="amber">unsaved changes</Badge>}
          </div>
          <p className="page-subtitle">
            {pickEn(lesson.summary) || 'Design the lesson flow, activities, adaptive routes, and publish with review.'}
          </p>
        </div>
        <div className="row-wrap">
          {detail.version.updatedAt && (
            <span className="small muted">Updated {formatDate(detail.version.updatedAt)}</span>
          )}
          {editable ? (
            <button
              type="button"
              className="btn btn-primary"
              onClick={saveDraft}
              disabled={saving || !dirty}
              title={!dirty ? 'No unsaved changes' : 'Save draft and run validation'}
            >
              {saving ? 'Saving…' : dirty ? '💾 Save draft' : '✓ Saved'}
            </button>
          ) : (
            <button type="button" className="btn" onClick={() => setTab('workflow')}>
              {status === 'draft' ? 'Read-only' : `View workflow (${status})`}
            </button>
          )}
        </div>
      </div>

      {saveError && <ErrorBox error={new Error(saveError)} />}
      {notice && (
        <div className="between alert alert-success">
          <span>✓ {notice}</span>
          <button
            type="button"
            className="btn btn-sm btn-ghost"
            onClick={() => setNotice(null)}
          >
            Dismiss
          </button>
        </div>
      )}
      {!editable && (
        <Notice tone={status === 'draft' ? 'info' : 'warn'}>
          {status === 'draft' ? (
            <>You have a read-only role on this lesson. Ask an author or admin to make edits.</>
          ) : (
            <>
              Version v{detail.version.versionNumber} is <strong>{status}</strong> and immutable.
              Open <strong>Validation &amp; workflow</strong> to publish it or clone a new draft.
            </>
          )}
        </Notice>
      )}

      <div className="tabs">
        {TABS.map(entry => (
          <button
            key={entry.id}
            type="button"
            className={`tab ${tab === entry.id ? 'active' : ''}`}
            onClick={() => setTab(entry.id)}
          >
            {entry.label}
          </button>
        ))}
      </div>

      {tab === 'builder' && (
        <div className="builder-grid">
          <div className="card card-pad builder-outline">
            <FlowPanel
              definition={definition}
              selectedNodeId={selectedNodeId}
              onChange={next => {
                updateDefinition(next);
              }}
              onSelectNode={id => {
                setSelectedNodeId(id);
                setSelectedActivityId(null);
              }}
              onManageSections={() => setShowSections(true)}
            />

            {editable && (
              <div
                style={{
                  marginTop: 16,
                  paddingTop: 14,
                  borderTop: '1px solid var(--border)',
                }}
              >
                <div className="label" style={{ marginBottom: 6 }}>
                  Add a node
                </div>
                <div className="stack-sm">
                  <select
                    className="select select-sm"
                    value={newNodeKind}
                    onChange={event => setNewNodeKind(event.target.value as NodeInput['kind'])}
                  >
                    <option value="activity">✦ Activity node</option>
                    <option value="assessment">⚑ Assessment gate</option>
                    <option value="result">🏁 Result node</option>
                  </select>
                  <select
                    className="select select-sm"
                    value={newNodeSection}
                    onChange={event => setNewNodeSection(event.target.value)}
                  >
                    <option value="">Unsectioned (flow control)</option>
                    {definition.sections.map(section => (
                      <option key={section.id} value={section.id}>
                        {section.icon} {pickEn(section.title)}
                      </option>
                    ))}
                  </select>
                  <button type="button" className="btn btn-sm btn-primary" onClick={addNode}>
                    + Add {newNodeKind} node
                  </button>
                </div>
                <div className="small muted" style={{ marginTop: 8 }}>
                  {definition.nodes.length} nodes · {definition.activities.length} activities ·{' '}
                  {definition.transitions.length} transitions
                </div>
              </div>
            )}
          </div>

          <div>
            {selectedActivity && editable ? (
              <div className="stack">
                <button
                  type="button"
                  className="btn btn-sm btn-ghost"
                  style={{ alignSelf: 'flex-start' }}
                  onClick={() => {
                    setSelectedNodeId(selectedActivity.nodeId);
                    setSelectedActivityId(null);
                  }}
                >
                  ← Back to node
                </button>
                <ActivityEditor
                  activity={selectedActivity}
                  concepts={concepts}
                  assets={assets}
                  onChange={next => {
                    updateDefinition({
                      ...definition,
                      activities: definition.activities.map(activity =>
                        activity.id === next.id ? next : activity,
                      ),
                    });
                  }}
                  onClose={() => {
                    setSelectedNodeId(selectedActivity.nodeId);
                    setSelectedActivityId(null);
                  }}
                  onDelete={() => {
                    if (!window.confirm('Delete this activity from the lesson draft?')) return;
                    updateDefinition({
                      ...definition,
                      activities: definition.activities.filter(
                        activity => activity.id !== selectedActivity.id,
                      ),
                    });
                    setSelectedNodeId(selectedActivity.nodeId);
                    setSelectedActivityId(null);
                  }}
                />
              </div>
            ) : selectedActivity && !editable ? (
              <div className="card card-pad">
                <div className="card-title">Read-only activity</div>
                <p className="small muted">
                  This version is immutable. Clone a new draft to edit activities.
                </p>
                <pre className="code-block">{JSON.stringify(selectedActivity, null, 2)}</pre>
              </div>
            ) : selectedNode ? (
              editable ? (
                <NodeEditor
                  definition={definition}
                  node={selectedNode}
                  onChange={updateDefinition}
                  onSelectActivity={id => setSelectedActivityId(id)}
                  onBackToSettings={() => setSelectedNodeId(null)}
                />
              ) : (
                <div className="card card-pad">
                  <div className="card-title">{pickEn(selectedNode.title)}</div>
                  <p className="small muted">
                    Read-only version. Clone a new draft version to modify this node.
                  </p>
                  <pre className="code-block">{JSON.stringify(selectedNode, null, 2)}</pre>
                </div>
              )
            ) : (
              <LessonSettingsPanel
                definition={definition}
                editable={editable}
                detail={detail}
                onChange={updateDefinition}
              />
            )}
          </div>
        </div>
      )}

      {tab === 'alternatives' && (
        <AlternativesPanel
          detail={detail}
          concepts={concepts}
          onChanged={async () => {
            await refreshDetail();
          }}
        />
      )}

      {tab === 'workflow' && (
        <ValidationWorkflow
          detail={detail}
          dirty={dirty}
          onReload={refreshDetail}
          onOpenVersion={openVersion}
          onVersionCreated={async createdId => {
            try {
              setVersions(
                (
                  await api<{ versions: VersionSummary[] }>(
                    `/api/v1/admin/lessons/${lessonId}/versions`,
                  )
                ).versions,
              );
              await loadVersion(createdId, false);
            } catch (err) {
              setError(err);
            }
          }}
          onGoToBuilder={() => setTab('builder')}
        />
      )}

      {tab === 'preview' && <PreviewSimulator lessonId={lessonId} />}

      {tab === 'analytics' && <LessonAnalyticsPanel lessonId={lessonId} active={tab === 'analytics'} />}

      {showSections && (
        <SectionsModal
          definition={definition}
          editable={editable}
          onClose={() => setShowSections(false)}
          onChange={next => {
            updateDefinition(next);
          }}
        />
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Lesson settings panel                                               */
/* ------------------------------------------------------------------ */

function LessonSettingsPanel({
  definition,
  editable,
  detail,
  onChange,
}: {
  definition: LessonVersionDefinition;
  editable: boolean;
  detail: VersionDetail;
  onChange: (next: LessonVersionDefinition) => void;
}) {
  const settings = definition.settings;
  const reviewPolicy = settings.reviewPolicy ?? {};
  const activityNodes = definition.nodes.filter(node => node.kind === 'activity');
  const assessmentNodes = definition.nodes.filter(node => node.kind === 'assessment');
  const resultNodes = definition.nodes.filter(node => node.kind === 'result');
  const express = detail.definition.activities.filter(
    activity => activity.cognitiveStage === 'attention' || activity.activityType === 'explanation',
  ).length;

  const setSettings = (patch: Partial<LessonVersionDefinition['settings']>) => {
    onChange({ ...definition, settings: { ...settings, ...patch } });
  };

  return (
    <div className="stack">
      <div className="card">
        <div className="card-head">
          <div className="card-title">Lesson settings</div>
          <span className="badge tone-gray">v{detail.version.versionNumber}</span>
        </div>
        <div className="card-body stack">
          {!editable && (
            <Notice tone="info">
              Settings are editable only on draft versions.
            </Notice>
          )}
          <div className="grid grid-2">
            <Field
              label="Feedback policy"
              hint="Immediate shows correctness after each attempt; end_of_node reveals at gate end."
            >
              <select
                className="select"
                value={settings.feedbackPolicy ?? 'immediate'}
                disabled={!editable}
                onChange={event =>
                  setSettings({ feedbackPolicy: event.target.value as any })
                }
              >
                <option value="immediate">Immediate</option>
                <option value="end_of_node">End of node</option>
              </select>
            </Field>
            <Field
              label="Adaptive policy mode"
              hint="suggest explains alternatives; enforce actually routes to alternative nodes."
            >
              <select
                className="select"
                value={settings.adaptivePolicy?.mode ?? 'suggest'}
                disabled={!editable}
                onChange={event =>
                  setSettings({
                    adaptivePolicy: { mode: event.target.value as any },
                  })
                }
              >
                <option value="off">Off</option>
                <option value="suggest">Suggest</option>
                <option value="enforce">Enforce</option>
              </select>
            </Field>
          </div>
          <div className="grid grid-3">
            <Field label="Gate pass threshold" hint="0–1; defaults to course/assessment node config.">
              <input
                className="input"
                type="number"
                min={0}
                max={1}
                step={0.05}
                disabled={!editable}
                value={settings.gatePassThreshold ?? ''}
                placeholder="0.8"
                onChange={event => {
                  const raw = event.target.value;
                  setSettings({
                    gatePassThreshold: raw === '' ? undefined : Number(raw),
                  });
                }}
              />
            </Field>
            <Field label="Lesson XP override" hint="Leave blank to use course gamification.">
              <input
                className="input"
                type="number"
                min={0}
                disabled={!editable}
                value={settings.xp ?? ''}
                placeholder="default"
                onChange={event => {
                  const raw = event.target.value;
                  setSettings({ xp: raw === '' ? undefined : Number(raw) });
                }}
              />
            </Field>
            <Field label="Review ladder (days)" hint="Comma separated, e.g. 1, 3, 7, 14, 30">
              <input
                className="input"
                disabled={!editable}
                value={(reviewPolicy.intervalsDays ?? []).join(', ')}
                onChange={event => {
                  const intervalsDays = event.target.value
                    .split(',')
                    .map(part => Number(part.trim()))
                    .filter(value => Number.isFinite(value) && value > 0);
                  setSettings({
                    reviewPolicy: {
                      ...reviewPolicy,
                      intervalsDays: intervalsDays.length > 0 ? intervalsDays : undefined,
                    },
                  });
                }}
              />
            </Field>
          </div>
          <span className="small muted">
            Course-level review policy: initial {detail.context.courseSettings?.reviewPolicy?.initialIntervalHours ?? 24}h,
            growth ×{detail.context.courseSettings?.reviewPolicy?.growthFactor ?? 1.5}, lapse ×
            {detail.context.courseSettings?.reviewPolicy?.lapseFactor ?? 0.5}, max{' '}
            {detail.context.courseSettings?.reviewPolicy?.maxIntervalDays ?? 120} days.
          </span>
        </div>
      </div>

      <div className="grid grid-2">
        <div className="card card-pad">
          <div className="eyebrow">Flow at a glance</div>
          <div className="stack-sm" style={{ marginTop: 10 }}>
            <div className="between">
              <span className="muted small">Sections</span>
              <strong>{definition.sections.length}</strong>
            </div>
            <div className="between">
              <span className="muted small">Activity nodes</span>
              <strong>{activityNodes.length}</strong>
            </div>
            <div className="between">
              <span className="muted small">Assessment gates</span>
              <strong>{assessmentNodes.length}</strong>
            </div>
            <div className="between">
              <span className="muted small">Result nodes</span>
              <strong>{resultNodes.length}</strong>
            </div>
            <div className="between">
              <span className="muted small">Activities total</span>
              <strong>{definition.activities.length}</strong>
            </div>
            <div className="between">
              <span className="muted small">Attention / explanation tasks</span>
              <strong>{express}</strong>
            </div>
            <div className="between">
              <span className="muted small">Transitions</span>
              <strong>{definition.transitions.length}</strong>
            </div>
          </div>
        </div>

        <div className="card card-pad">
          <div className="eyebrow">Builder quick guide</div>
          <ol className="small muted" style={{ margin: '10px 0 0', paddingLeft: 18, lineHeight: 1.9 }}>
            <li>Select a node on the left to edit its properties, activities and transitions.</li>
            <li>Add activities from all 14 types; each has a dedicated builder and JSON fallback.</li>
            <li>Wire nodes to a <strong>result node</strong>, then add conditional paths for gates.</li>
            <li>Save the draft — validation errors appear under <strong>Validation &amp; workflow</strong>.</li>
            <li>Simulate the learner under <strong>Learner preview</strong>; previews never affect analytics.</li>
            <li>Submit for review, have a reviewer approve, then publish an immutable snapshot.</li>
          </ol>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Sections modal                                                      */
/* ------------------------------------------------------------------ */

function SectionsModal({
  definition,
  editable,
  onClose,
  onChange,
}: {
  definition: LessonVersionDefinition;
  editable: boolean;
  onClose: () => void;
  onChange: (next: LessonVersionDefinition) => void;
}) {
  const sections = [...definition.sections].sort((a, b) => a.position - b.position);

  const updateSection = (id: string, patch: Partial<SectionInput>) => {
    onChange({
      ...definition,
      sections: definition.sections.map(section =>
        section.id === id ? { ...section, ...patch } : section,
      ),
    });
  };

  const addSection = () => {
    const section: SectionInput = {
      id: uid(),
      key: `section-${Math.random().toString(36).slice(2, 6)}`,
      title: { ur: 'نیا حصہ', en: 'New section' },
      icon: '◇',
      kind: 'lesson',
      position: nextPosition(definition.sections),
    };
    onChange({ ...definition, sections: [...definition.sections, section] });
  };

  const removeSection = (id: string) => {
    const count = definition.nodes.filter(node => node.sectionId === id).length;
    if (
      count > 0 &&
      !window.confirm(
        `This section contains ${count} node(s). Removing it will move those nodes to unsectioned. Continue?`,
      )
    ) {
      return;
    }
    onChange({
      ...definition,
      sections: definition.sections.filter(section => section.id !== id),
      nodes: definition.nodes.map(node =>
        node.sectionId === id ? { ...node, sectionId: null } : node,
      ),
    });
  };

  const moveSection = (id: string, delta: number) => {
    const sorted = [...sections];
    const index = sorted.findIndex(section => section.id === id);
    const target = index + delta;
    if (index < 0 || target < 0 || target >= sorted.length) return;
    [sorted[index], sorted[target]] = [sorted[target], sorted[index]];
    const positions = new Map(sorted.map((section, position) => [section.id, position]));
    onChange({
      ...definition,
      sections: definition.sections.map(section => ({
        ...section,
        position: positions.get(section.id) ?? section.position,
      })),
    });
  };

  return (
    <Modal
      title="Lesson sections"
      onClose={onClose}
      wide
      footer={
        <>
          {editable && (
            <button type="button" className="btn" onClick={addSection}>
              + Add section
            </button>
          )}
          <button type="button" className="btn btn-primary" onClick={onClose}>
            Done
          </button>
        </>
      }
    >
      <div className="small muted">
        Sections group nodes into the learner-facing stage headers (e.g. Learn, Practice, Check).
        Each section becomes a progress milestone and affects adaptive milestones.
      </div>
      <div className="stack-sm">
        {sections.map((section, index) => {
          const nodeCount = definition.nodes.filter(node => node.sectionId === section.id).length;
          return (
            <div
              key={section.id}
              style={{
                border: '1px solid var(--border)',
                borderRadius: 10,
                padding: 12,
                background: 'var(--surface-2)',
              }}
            >
              <div className="row-wrap" style={{ marginBottom: 8 }}>
                <input
                  className="input input-sm"
                  style={{ width: 56, textAlign: 'center', fontSize: 16 }}
                  value={section.icon}
                  disabled={!editable}
                  onChange={event =>
                    updateSection(section.id, { icon: event.target.value.slice(0, 4) || '◇' })
                  }
                  title="Section icon"
                />
                <input
                  className="input input-sm mono"
                  style={{ width: 150 }}
                  value={section.key}
                  disabled={!editable}
                  onChange={event => updateSection(section.id, { key: event.target.value })}
                  placeholder="key"
                />
                <select
                  className="select select-sm"
                  style={{ width: 130 }}
                  value={section.kind}
                  disabled={!editable}
                  onChange={event =>
                    updateSection(section.id, { kind: event.target.value as any })
                  }
                >
                  <option value="lesson">Lesson</option>
                  <option value="practice">Practice</option>
                  <option value="assessment">Assessment</option>
                  <option value="review">Review</option>
                </select>
                <span className="badge tone-gray">{nodeCount} nodes</span>
                <div className="grow" />
                {editable && (
                  <>
                    <button
                      type="button"
                      className="btn btn-sm btn-ghost btn-icon"
                      onClick={() => moveSection(section.id, -1)}
                      disabled={index === 0}
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm btn-ghost btn-icon"
                      onClick={() => moveSection(section.id, 1)}
                      disabled={index === sections.length - 1}
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm btn-danger"
                      onClick={() => removeSection(section.id)}
                    >
                      Remove
                    </button>
                  </>
                )}
              </div>
              {editable ? (
                <LocalizedField
                  label="Section title"
                  value={section.title}
                  onChange={title => updateSection(section.id, { title })}
                  showLocaleLabels={false}
                />
              ) : (
                <div style={{ fontWeight: 600 }}>{pickEn(section.title)}</div>
              )}
            </div>
          );
        })}
        {sections.length === 0 && (
          <div className="empty-state">
            <div className="empty-state-icon">🗂️</div>
            <div className="small">No sections yet. Add one to group the lesson flow.</div>
          </div>
        )}
      </div>
    </Modal>
  );
}
