import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus, Trash2 } from 'lucide-react';
import {
  MagicCard,
  Modal,
  PageHeader,
  ShimmerButton,
  StatusBadge,
} from '../components/ui/Primitives';
import { PLATFORMS, useAppStore } from '../store/useAppStore';
import type { CalendarItem, Platform } from '../types';

export const CalendarPage: React.FC = () => {
  const { calendar, addCalendarItem, updateCalendarItem, deleteCalendarItem } = useAppStore();
  const [view, setView] = useState<'month' | 'week' | 'day'>('month');
  const [cursor, setCursor] = useState(() => new Date());
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CalendarItem | null>(null);

  const [title, setTitle] = useState('');
  const [platform, setPlatform] = useState<Platform>('YouTube');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [status, setStatus] = useState<CalendarItem['status']>('Planned');
  const [notes, setNotes] = useState('');

  const year = cursor.getFullYear();
  const month = cursor.getMonth();

  const monthDays = useMemo(() => {
    const first = new Date(year, month, 1);
    const startPad = first.getDay();
    const totalDays = new Date(year, month + 1, 0).getDate();
    const cells: Array<{ iso: string; day: number; inMonth: boolean }> = [];
    for (let i = startPad - 1; i >= 0; i--) {
      const d = new Date(year, month, -i);
      cells.push({ iso: d.toISOString().slice(0, 10), day: d.getDate(), inMonth: false });
    }
    for (let d = 1; d <= totalDays; d++) {
      const dt = new Date(year, month, d);
      cells.push({ iso: dt.toISOString().slice(0, 10), day: d, inMonth: true });
    }
    return cells;
  }, [year, month]);

  const weekDays = useMemo(() => {
    const start = new Date(cursor);
    start.setDate(cursor.getDate() - cursor.getDay());
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      return {
        iso: d.toISOString().slice(0, 10),
        label: d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }),
      };
    });
  }, [cursor]);

  const openNew = (defaultDate?: string) => {
    setEditing(null);
    setTitle('');
    setPlatform('YouTube');
    setDate(defaultDate || new Date().toISOString().slice(0, 10));
    setStatus('Planned');
    setNotes('');
    setModalOpen(true);
  };

  const openEdit = (item: CalendarItem) => {
    setEditing(item);
    setTitle(item.title);
    setPlatform(item.platform);
    setDate(item.date);
    setStatus(item.status);
    setNotes(item.notes || '');
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    if (editing) {
      updateCalendarItem(editing.id, { title: title.trim(), platform, date, status, notes });
    } else {
      addCalendarItem({ title: title.trim(), platform, date, status, notes });
    }
    setModalOpen(false);
  };

  const tone = (s: CalendarItem['status']) =>
    s === 'Published' ? 'green' : s === 'Scheduled' ? 'blue' : s === 'Draft' ? 'amber' : 'violet';

  const shiftCursor = (dir: -1 | 1) => {
    const d = new Date(cursor);
    if (view === 'month') d.setMonth(d.getMonth() + dir);
    else if (view === 'week') d.setDate(d.getDate() + dir * 7);
    else d.setDate(d.getDate() + dir);
    setCursor(d);
  };

  const cursorIso = cursor.toISOString().slice(0, 10);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Schedule & Cadence"
        title="Content Calendar"
        description="Plan, draft, schedule, move, and manage your multi-platform publishing roadmap across monthly, weekly, and daily views."
        actions={
          <ShimmerButton onClick={() => openNew(cursorIso)}>
            <Plus className="h-4 w-4" /> New Content Plan
          </ShimmerButton>
        }
      />

      <MagicCard interactive={false} className="p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button onClick={() => shiftCursor(-1)} className="p-2 rounded-lg border border-[var(--border-subtle)] hover:bg-[var(--bg-elevated)] cursor-pointer"><ChevronLeft className="h-4 w-4" /></button>
            <h2 className="text-sm sm:text-base font-semibold min-w-[160px] text-center">
              {view === 'month'
                ? cursor.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
                : view === 'week'
                  ? `Week of ${weekDays[0].label}`
                  : cursor.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
            </h2>
            <button onClick={() => shiftCursor(1)} className="p-2 rounded-lg border border-[var(--border-subtle)] hover:bg-[var(--bg-elevated)] cursor-pointer"><ChevronRight className="h-4 w-4" /></button>
          </div>
          <div className="flex gap-1.5">
            {(['month', 'week', 'day'] as const).map((v) => (
              <button
                key={v}
                onClick={() => setView(v)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize cursor-pointer ${
                  view === v
                    ? 'bg-violet-500 text-white'
                    : 'border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                }`}
              >
                {v}
              </button>
            ))}
          </div>
        </div>

        {view === 'month' && (
          <div className="overflow-x-auto">
            <div className="min-w-[600px]">
              <div className="grid grid-cols-7 gap-1 mb-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)] text-center">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => <div key={d}>{d}</div>)}
              </div>
              <div className="grid grid-cols-7 gap-1">
                {monthDays.map((cell) => {
                  const items = calendar.filter((c) => c.date === cell.iso);
                  return (
                    <div
                      key={cell.iso}
                      onClick={() => openNew(cell.iso)}
                      className={`min-h-[84px] rounded-xl border p-1.5 cursor-pointer transition hover:border-violet-500/40 ${
                        cell.inMonth
                          ? 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]/45'
                          : 'border-transparent bg-[var(--bg-primary)]/40 opacity-45'
                      }`}
                    >
                      <span className="text-[11px] font-medium text-[var(--text-secondary)]">{cell.day}</span>
                      <div className="mt-1 space-y-1">
                        {items.map((it) => (
                          <button
                            key={it.id}
                            onClick={(e) => {
                              e.stopPropagation();
                              openEdit(it);
                            }}
                            className="w-full text-left truncate rounded-md bg-violet-500/20 border border-violet-500/30 px-1.5 py-0.5 text-[10px] text-[var(--text-primary)] cursor-pointer"
                          >
                            {it.title}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {view === 'week' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-2.5">
            {weekDays.map((wd) => {
              const items = calendar.filter((c) => c.date === wd.iso);
              return (
                <div key={wd.iso} className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/45 p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold">{wd.label}</span>
                    <button onClick={() => openNew(wd.iso)} className="text-violet-400 cursor-pointer"><Plus className="h-3.5 w-3.5" /></button>
                  </div>
                  {items.length === 0 ? (
                    <p className="text-[11px] text-[var(--text-muted)]">No plans</p>
                  ) : (
                    items.map((it) => (
                      <div
                        key={it.id}
                        onClick={() => openEdit(it)}
                        className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] p-2 space-y-1 cursor-pointer"
                      >
                        <p className="text-xs font-medium">{it.title}</p>
                        <StatusBadge tone={tone(it.status)}>{it.status}</StatusBadge>
                      </div>
                    ))
                  )}
                </div>
              );
            })}
          </div>
        )}

        {view === 'day' && (
          <div className="space-y-2.5">
            {calendar.filter((c) => c.date === cursorIso).length === 0 ? (
              <p className="text-xs text-[var(--text-muted)] text-center py-8">
                Nothing scheduled for {cursorIso}. Click "New Content Plan" to add one.
              </p>
            ) : (
              calendar
                .filter((c) => c.date === cursorIso)
                .map((it) => (
                  <div
                    key={it.id}
                    onClick={() => openEdit(it)}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/55 p-3.5 cursor-pointer"
                  >
                    <div>
                      <p className="text-sm font-semibold">{it.title}</p>
                      <p className="text-xs text-[var(--text-muted)]">{it.platform} · {it.notes || 'No notes'}</p>
                    </div>
                    <StatusBadge tone={tone(it.status)}>{it.status}</StatusBadge>
                  </div>
                ))
            )}
          </div>
        )}
      </MagicCard>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Content Plan' : 'New Content Plan'}
      >
        <form onSubmit={handleSave} className="space-y-3">
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Video or post title..."
            className="input-field"
          />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <select value={platform} onChange={(e) => setPlatform(e.target.value as Platform)} className="input-field text-xs">
              {PLATFORMS.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="input-field text-xs" />
            <select value={status} onChange={(e) => setStatus(e.target.value as CalendarItem['status'])} className="input-field text-xs">
              <option value="Planned">Planned</option>
              <option value="Draft">Draft</option>
              <option value="Scheduled">Scheduled</option>
              <option value="Published">Published</option>
            </select>
          </div>
          <textarea
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Notes, hook, or link reminders..."
            className="input-field text-xs"
          />
          <div className="flex items-center justify-between pt-2">
            {editing ? (
              <ShimmerButton
                type="button"
                variant="danger"
                size="sm"
                onClick={() => {
                  deleteCalendarItem(editing.id);
                  setModalOpen(false);
                }}
              >
                <Trash2 className="h-3.5 w-3.5" /> Delete
              </ShimmerButton>
            ) : <span />}
            <div className="flex gap-2">
              <ShimmerButton type="button" variant="secondary" onClick={() => setModalOpen(false)}>Cancel</ShimmerButton>
              <ShimmerButton type="submit">Save Plan</ShimmerButton>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
};
