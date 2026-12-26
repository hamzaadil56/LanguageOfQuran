'use client';

import { useState } from 'react';
import { api, errorMessage } from '@/lib/api';
import { ACTIVITY_TYPE_ICONS, ACTIVITY_TYPE_LABELS, pick, pickEn } from '@/lib/format';
import type {
  AttemptResultView,
  LearningSessionView,
} from '@/lib/types';
import { ErrorBox, Notice } from './ui';

interface HistoryEntry {
  step: number;
  activityType: string;
  prompt: string;
  nodeKind: string;
  attemptNumber: number;
  correct: boolean;
  recommendation: AttemptResultView['recommendation'];
  masteryUpdates: AttemptResultView['masteryUpdates'];
  feedbackMessage?: string;
}

function renderLocalized(value: any, locale: 'en' | 'ur' = 'en') {
  if (!value) return '—';
  if (typeof value === 'string') return value;
  return pick(value, locale);
}

function ExplanationBlocks({ blocks }: { blocks: any[] }) {
  return (
    <div className="stack-sm">
      {blocks.map((block, index) => {
        switch (block.type) {
          case 'paragraph':
            return (
              <p key={index} style={{ margin: 0 }}>
                {renderLocalized(block.text)}
              </p>
            );
          case 'heading':
            return (
              <strong key={index} style={{ fontSize: block.level === 1 ? 18 : 15 }}>
                {renderLocalized(block.text)}
              </strong>
            );
          case 'bullet_list':
            return (
              <ul key={index} style={{ margin: 0, paddingLeft: 20 }}>
                {(block.items ?? []).map((item: any, i: number) => (
                  <li key={i}>{renderLocalized(item)}</li>
                ))}
              </ul>
            );
          case 'callout':
            return (
              <div key={index} className="alert alert-info">
                {renderLocalized(block.text)}
              </div>
            );
          case 'example':
            return (
              <div
                key={index}
                style={{
                  background: 'var(--gold-soft)',
                  borderRadius: 10,
                  padding: '10px 14px',
                }}
              >
                <div className="arabic" style={{ fontSize: 22 }}>
                  {block.arabic}
                </div>
                {block.translation && (
                  <div className="small muted">{renderLocalized(block.translation)}</div>
                )}
              </div>
            );
          case 'audio':
            return (
              <div key={index} className="badge tone-emerald">
                🎧 {renderLocalized(block.label, 'ur') || 'Audio'}
              </div>
            );
          case 'image':
            return (
              <div key={index} className="small muted">
                🖼️ {renderLocalized(block.alt)}
              </div>
            );
          default:
            return null;
        }
      })}
    </div>
  );
}

function LearnerItemPreview({ item }: { item: NonNullable<LearningSessionView['currentItem']> }) {
  const payload: any = item.publicPayload ?? {};
  const type = item.activityType;

  const options: any[] | null =
    Array.isArray(payload.options) ? payload.options : null;

  return (
    <div className="learner-screen">
      <div className="between">
        <div className="row-wrap">
          <span className="badge tone-emerald">
            {ACTIVITY_TYPE_ICONS[type]} {ACTIVITY_TYPE_LABELS[type] ?? type}
          </span>
          <span className="badge tone-gray">{item.nodeKind}</span>
          {item.attemptNumber > 1 && (
            <span className="badge tone-gold">Attempt {item.attemptNumber}</span>
          )}
        </div>
        <div className="small muted">
          {item.progress.current} / {item.progress.total}
        </div>
      </div>
      <div className="mini-progress">
        <span style={{ width: `${Math.max(4, item.progress.percent)}%` }} />
      </div>

      {item.section && (
        <div className="eyebrow">
          {item.section.icon} {pickEn(item.section.title)}
        </div>
      )}

      <div>
        <h3 style={{ fontSize: 19 }}>{pickEn(item.prompt)}</h3>
        {item.prompt.ur && (
          <div className="arabic" style={{ fontSize: 18, marginTop: 4 }}>
            {item.prompt.ur}
          </div>
        )}
        {item.instructions && (
          <p className="muted small" style={{ marginTop: 6 }}>
            {pickEn(item.instructions)}
          </p>
        )}
      </div>

      {type === 'explanation' && (
        <ExplanationBlocks blocks={payload.blocks?.blocks ?? []} />
      )}

      {options && (
        <div className="stack-sm">
          {options.map((option: any) => (
            <div key={option.id} className="option-btn">
              <span
                style={{
                  width: 26,
                  height: 26,
                  borderRadius: 8,
                  background: 'var(--surface-2)',
                  border: '1px solid var(--border)',
                  display: 'grid',
                  placeItems: 'center',
                  fontWeight: 700,
                  fontSize: 12,
                }}
              >
                {option.arabic ?? option.id.slice(0, 2)}
              </span>
              <span>
                <span className="arabic" style={{ fontSize: 18, display: 'block' }}>
                  {option.label?.ur}
                </span>
                <span className="small muted">{option.label?.en}</span>
              </span>
            </div>
          ))}
        </div>
      )}

      {type === 'matching' && (
        <div className="grid grid-2">
          <div className="stack-sm">
            {(payload.left ?? []).map((entry: any) => (
              <div key={entry.id} className="badge tone-emerald" style={{ justifyContent: 'flex-start', padding: '8px 10px' }}>
                {entry.arabic ?? renderLocalized(entry.text)}
              </div>
            ))}
          </div>
          <div className="stack-sm">
            {(payload.right ?? []).map((entry: any) => (
              <div key={entry.id} className="badge tone-gold" style={{ justifyContent: 'flex-start', padding: '8px 10px' }}>
                {renderLocalized(entry.text)}
              </div>
            ))}
          </div>
        </div>
      )}

      {type === 'classification' && (
        <div className="stack-sm">
          <div className="row-wrap">
            {(payload.categories ?? []).map((category: any) => (
              <span key={category.id} className="badge tone-emerald">
                {renderLocalized(category.label)}
              </span>
            ))}
          </div>
          <div className="row-wrap">
            {(payload.items ?? []).map((item: any) => (
              <span key={item.id} className="badge tone-gray arabic" style={{ fontSize: 16 }}>
                {item.text}
              </span>
            ))}
          </div>
        </div>
      )}

      {type === 'ordering' && (
        <div className="stack-sm">
          {(payload.items ?? []).map((item: any, index: number) => (
            <div key={item.id} className="option-btn">
              <span className="badge tone-gray">{index + 1}</span>
              {renderLocalized(item.text)}
              {item.arabic && <span className="arabic">{item.arabic}</span>}
            </div>
          ))}
        </div>
      )}

      {type === 'word_selection' && (
        <div className="stack-sm">
          <div className="small muted">{renderLocalized(payload.instruction)}</div>
          <div className="row-wrap" style={{ direction: 'rtl' }}>
            {(payload.tokens ?? []).map((token: any) => (
              <span key={token.id} className="badge tone-emerald arabic" style={{ fontSize: 19, padding: '7px 12px' }}>
                {token.text}
              </span>
            ))}
          </div>
        </div>
      )}

      {type === 'fill_blank' && (
        <div className="row-wrap" style={{ lineHeight: 2 }}>
          {(payload.parts ?? []).map((part: any, index: number) =>
            part.kind === 'text' ? (
              <span key={index}>{renderLocalized(part.text)}</span>
            ) : (
              <span
                key={index}
                className="arabic"
                style={{
                  borderBottom: '2px dashed var(--emerald)',
                  padding: '0 14px',
                  color: 'var(--emerald)',
                }}
              >
                {part.inputMode === 'arabic' ? '_____' : '_____'}
              </span>
            ),
          )}
        </div>
      )}

      {type === 'explore_collection' && (
        <div className="grid grid-2">
          {(payload.items ?? []).map((entry: any) => (
            <div key={entry.id} className="card card-pad" style={{ boxShadow: 'none' }}>
              <div className="arabic" style={{ fontSize: 22 }}>
                {entry.primary}
              </div>
              <div style={{ fontWeight: 600 }}>{renderLocalized(entry.secondary)}</div>
              <div className="small muted">{renderLocalized(entry.detail)}</div>
            </div>
          ))}
        </div>
      )}

      {type === 'comparison' && (
        <table className="table">
          <thead>
            <tr>
              <th />
              {(payload.columns ?? []).map((column: any) => (
                <th key={column.id}>{renderLocalized(column.label)}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {(payload.rows ?? []).map((row: any) => (
              <tr key={row.id}>
                <td style={{ fontWeight: 600 }}>{renderLocalized(row.label)}</td>
                {(payload.columns ?? []).map((column: any) => (
                  <td key={column.id}>{renderLocalized(row.cells?.[column.id])}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {type === 'diagram' && (
        <div className="stack-sm">
          {(payload.nodes ?? []).map((node: any) => (
            <div key={node.id} className="option-btn">
              <span className="badge tone-emerald">{node.id}</span>
              {renderLocalized(node.label)}
            </div>
          ))}
        </div>
      )}

      {type === 'speaking' && (
        <div className="stack-sm">
          <div className="arabic" style={{ fontSize: 26 }}>
            {payload.targetText}
          </div>
          <div className="small muted">
            Speak for up to {payload.maxSeconds}s · {payload.provider}
          </div>
        </div>
      )}

      {type === 'scenario' && payload.passageArabic && (
        <div className="arabic" style={{ fontSize: 20, lineHeight: 1.9 }}>
          {payload.passageArabic}
        </div>
      )}

      {type === 'scenario' && payload.scenario && (
        <div className="small muted">{renderLocalized(payload.scenario)}</div>
      )}

      {type === 'listening' && payload.transcript && (
        <div className="small muted">
          🎧 Audio prompt · {payload.replayLimit ?? 2} replays
        </div>
      )}

      {item.assets.length > 0 && (
        <div className="row-wrap">
          {item.assets.map(asset => (
            <span key={asset.id} className="badge tone-gray">
              {asset.kind === 'audio' ? '🎧' : asset.kind === 'image' ? '🖼️' : '📎'} {asset.kind} asset
            </span>
          ))}
        </div>
      )}

      <div className="row-wrap" style={{ marginTop: 'auto', paddingTop: 8 }}>
        <span className="badge tone-gray">
          {item.meta.cognitiveStage.replace(/_/g, ' ')}
        </span>
        <span className="badge tone-gray">difficulty {item.meta.difficulty}</span>
        <span className="badge tone-gray">hints {item.hintsAvailable - item.hintsUsed} left</span>
        <span className="badge tone-gray">~{item.meta.estimatedSeconds}s</span>
      </div>
    </div>
  );
}

function MasteryMeter({ update }: { update: AttemptResultView['masteryUpdates'][number] }) {
  return (
    <div style={{ padding: '6px 0' }}>
      <div className="between">
        <span style={{ fontWeight: 600 }}>{pickEn(update.conceptTitle)}</span>
        <span className="small">
          {Math.round(update.masteryScore * 100)}% · {update.masteryLevel} ·{' '}
          {update.evidenceCount} evidence
        </span>
      </div>
      <div className="mini-progress" style={{ marginTop: 4 }}>
        <span style={{ width: `${Math.round(update.masteryScore * 100)}%` }} />
      </div>
    </div>
  );
}

export default function PreviewSimulator({
  lessonId,
  onTrace,
}: {
  lessonId: string;
  onTrace?: (entries: Array<{ action: string; item: string }>) => void;
}) {
  const [session, setSession] = useState<LearningSessionView | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [lastResult, setLastResult] = useState<AttemptResultView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const launch = async () => {
    setBusy(true);
    setError(null);
    setHistory([]);
    setLastResult(null);
    try {
      const view = await api<LearningSessionView>(`/api/v1/lessons/${lessonId}/sessions`, {
        method: 'POST',
        body: { preview: true },
      });
      setSession(view);
    } catch (err) {
      setError(errorMessage(err));
      setSession(null);
    } finally {
      setBusy(false);
    }
  };

  const answer = async (mode: 'correct' | 'wrong') => {
    if (!session?.currentItem) return;
    setBusy(true);
    setError(null);
    try {
      const item = session.currentItem;
      const result = await api<AttemptResultView>(
        `/api/v1/sessions/${session.id}/preview/auto-answer`,
        {
          method: 'POST',
          body: { itemId: item.itemId, mode, responseTimeMs: 1200 },
        },
      );
      setLastResult(result);
      setHistory(entries => [
        ...entries,
        {
          step: entries.length + 1,
          activityType: item.activityType,
          prompt: pickEn(item.prompt),
          nodeKind: item.nodeKind,
          attemptNumber: result.attemptNumber,
          correct: result.correct,
          recommendation: result.recommendation,
          masteryUpdates: result.masteryUpdates,
          feedbackMessage: result.feedback?.message ? pickEn(result.feedback.message) : undefined,
        },
      ]);
      onTrace?.(
        history.map(entry => ({ action: entry.activityType, item: entry.prompt })),
      );
      if (result.sessionStatus === 'completed') {
        setSession(prev =>
          prev ? { ...prev, status: 'completed', currentItem: null, result: result.result } : prev,
        );
      } else {
        const view = await api<LearningSessionView>(`/api/v1/sessions/${session.id}`);
        setSession(view);
      }
    } catch (err) {
      setError(errorMessage(err));
      // Refresh session in case the engine state moved on.
      if (session) {
        try {
          const view = await api<LearningSessionView>(`/api/v1/sessions/${session.id}`);
          setSession(view);
        } catch {
          // ignore refresh failure
        }
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="stack">
      <Notice tone="info">
        🧪 <strong>Preview simulator.</strong> Launches a thrown-away preview learner against the
        latest draft (or published) snapshot. Previews never appear in learner analytics, paths, or
        XP. Save your draft before launching so the preview compiles your latest edits.
      </Notice>

      <div className="row-wrap">
        <button type="button" className="btn btn-primary" onClick={launch} disabled={busy}>
          {busy && !session ? 'Launching…' : session ? '↻ Restart preview' : '▶ Launch preview'}
        </button>
        {session && (
          <span className="small muted">
            Session <span className="mono">{session.id.slice(0, 8)}</span> ·{' '}
            {session.status} · version <span className="mono">{session.lessonVersionId.slice(0, 8)}</span>
          </span>
        )}
      </div>

      {error && <ErrorBox error={new Error(error)} />}

      {session && (
        <div className="split" style={{ gridTemplateColumns: 'minmax(0, 1fr) 340px' }}>
          <div className="stack">
            {session.status === 'completed' && session.result ? (
              <div className="learner-frame">
                <div className="learner-screen" style={{ alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
                  <div style={{ fontSize: 42 }}>🎉</div>
                  <h2>{pickEn(session.result.title)}</h2>
                  {session.result.subtitle && (
                    <div className="muted">{pickEn(session.result.subtitle)}</div>
                  )}
                  <div className="row-wrap" style={{ justifyContent: 'center', marginTop: 6 }}>
                    <span className="badge tone-emerald" style={{ fontSize: 13, padding: '5px 12px' }}>
                      {session.result.percentage}% · {session.result.correct}/{session.result.total}
                    </span>
                    <span className="badge tone-gold" style={{ fontSize: 13, padding: '5px 12px' }}>
                      +{session.result.xpEarned} XP
                    </span>
                  </div>
                  <div className="stack-sm" style={{ width: '100%', maxWidth: 420, marginTop: 10, textAlign: 'left' }}>
                    {session.result.concepts.map(concept => (
                      <div key={concept.id}>
                        <div className="between">
                          <span style={{ fontWeight: 600 }}>{pickEn(concept.title)}</span>
                          <span className="small">
                            {Math.round(concept.masteryScore * 100)}% · {concept.masteryLevel}
                          </span>
                        </div>
                        <div className="mini-progress" style={{ marginTop: 4 }}>
                          <span style={{ width: `${Math.round(concept.masteryScore * 100)}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : session.currentItem ? (
              <div className="learner-frame">
                <LearnerItemPreview item={session.currentItem} />
                <div className="row-wrap" style={{ marginTop: 14, justifyContent: 'center' }}>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => answer('correct')}
                    disabled={busy || !session.currentItem}
                  >
                    ✓ Simulate correct answer
                  </button>
                  <button
                    type="button"
                    className="btn"
                    onClick={() => answer('wrong')}
                    disabled={busy || !session.currentItem}
                  >
                    ✕ Simulate wrong answer
                  </button>
                </div>
              </div>
            ) : (
              <div className="empty-state">No active item.</div>
            )}

            {lastResult && (
              <div className="card">
                <div className="card-head">
                  <div className="card-title">Last attempt result</div>
                  <span className={`badge ${lastResult.correct ? 'tone-green' : 'tone-red'}`}>
                    {lastResult.correct ? 'correct' : 'incorrect'} · attempt {lastResult.attemptNumber}
                  </span>
                </div>
                <div className="card-body stack-sm">
                  {lastResult.feedback?.message && (
                    <div className={lastResult.correct ? 'alert alert-success' : 'alert alert-error'}>
                      {pickEn(lastResult.feedback.message)}
                    </div>
                  )}
                  {lastResult.feedback?.explanation && (
                    <div className="small muted">
                      {pickEn(lastResult.feedback.explanation)}
                    </div>
                  )}
                  {lastResult.recommendation && (
                    <div className="alert alert-info" style={{ display: 'block' }}>
                      <div className="row-wrap" style={{ marginBottom: 4 }}>
                        <span className="badge tone-emerald">
                          {lastResult.recommendation.action}
                        </span>
                        <span className="badge tone-gray mono">
                          {lastResult.recommendation.reasonCode}
                        </span>
                      </div>
                      <div>{pickEn(lastResult.recommendation.explanation)}</div>
                      {lastResult.recommendation.targetNodeId && (
                        <div className="small muted mono" style={{ marginTop: 4 }}>
                          routes to node {lastResult.recommendation.targetNodeId.slice(0, 8)}
                        </div>
                      )}
                    </div>
                  )}
                  {lastResult.masteryUpdates.length > 0 && (
                    <div>
                      <div className="label" style={{ marginBottom: 4 }}>
                        Mastery updates
                      </div>
                      {lastResult.masteryUpdates.map(update => (
                        <MasteryMeter key={update.conceptId} update={update} />
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="card">
            <div className="card-head">
              <div className="card-title">Engine trace</div>
              <span className="badge tone-gray">{history.length} steps</span>
            </div>
            <div className="card-body" style={{ paddingTop: 8, paddingBottom: 8, maxHeight: 620, overflowY: 'auto' }}>
              {history.length === 0 && (
                <div className="small muted">
                  Each auto-answer appends the engine decision, mastery delta and next item here.
                </div>
              )}
              {history.map(entry => (
                <div key={entry.step} style={{ padding: '9px 0', borderBottom: '1px solid #efebe1' }}>
                  <div className="row-wrap" style={{ gap: 6 }}>
                    <span className="badge tone-gray">#{entry.step}</span>
                    <span className={`badge ${entry.correct ? 'tone-green' : 'tone-red'}`}>
                      {entry.correct ? '✓' : '✕'}
                    </span>
                    <span className="badge tone-gray">
                      {ACTIVITY_TYPE_ICONS[entry.activityType]}{' '}
                      {ACTIVITY_TYPE_LABELS[entry.activityType] ?? entry.activityType}
                    </span>
                  </div>
                  <div className="small" style={{ marginTop: 4, fontWeight: 600 }}>
                    {entry.prompt}
                  </div>
                  <div className="small muted">
                    attempt {entry.attemptNumber} · {entry.nodeKind}
                  </div>
                  {entry.recommendation && (
                    <div className="small" style={{ marginTop: 4 }}>
                      <span className="badge tone-emerald">
                        {entry.recommendation.action}
                      </span>{' '}
                      <span className="mono muted">{entry.recommendation.reasonCode}</span>
                    </div>
                  )}
                  {entry.masteryUpdates.map(update => (
                    <div key={update.conceptId} className="small muted">
                      {pickEn(update.conceptTitle)}: {Math.round(update.masteryScore * 100)}% (
                      {update.masteryLevel})
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
