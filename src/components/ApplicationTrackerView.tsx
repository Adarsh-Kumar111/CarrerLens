import React, { useMemo, useState } from 'react';
import {
  Building2,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  FileEdit,
  FileText,
  MapPin,
  MessageSquareText,
  Save,
  Search,
  Trash2,
} from 'lucide-react';
import { api, type WorkspaceState } from '../lib/api';
import type { ApplicationStatus, Internship, TrackedApplication } from '../types';

interface ApplicationTrackerViewProps {
  workspace: WorkspaceState;
  internships: Internship[];
  onWorkspaceUpdate: (ws: WorkspaceState) => void;
  onTailorCoverLetter: (internship: Internship) => void;
  onPrepareInterview: (roleTitle: string) => void;
  onNotify: (msg: string) => void;
}

const STATUSES: ApplicationStatus[] = ['Saved', 'Applied', 'Interviewing', 'Offer', 'Rejected'];

const STATUS_BADGE: Record<ApplicationStatus, string> = {
  Saved: 'bg-slate-100 text-slate-700 border-slate-200',
  Applied: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  Interviewing: 'bg-amber-50 text-amber-800 border-amber-200',
  Offer: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Rejected: 'bg-red-50 text-red-700 border-red-200',
};

export const ApplicationTrackerView: React.FC<ApplicationTrackerViewProps> = ({
  workspace,
  internships,
  onWorkspaceUpdate,
  onTailorCoverLetter,
  onPrepareInterview,
  onNotify,
}) => {
  const [statusFilter, setStatusFilter] = useState<'ALL' | ApplicationStatus>('ALL');
  const [search, setSearch] = useState('');
  const [notesDraft, setNotesDraft] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [expandedLetters, setExpandedLetters] = useState<Record<string, boolean>>({});

  const stageCounts = useMemo(() => {
    const counts: Record<ApplicationStatus, number> = {
      Saved: 0,
      Applied: 0,
      Interviewing: 0,
      Offer: 0,
      Rejected: 0,
    };
    for (const app of workspace.applications) {
      if (counts[app.status] !== undefined) counts[app.status] += 1;
    }
    return counts;
  }, [workspace.applications]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return workspace.applications.filter((app) => {
      if (statusFilter !== 'ALL' && app.status !== statusFilter) return false;
      if (
        q &&
        !app.internshipTitle.toLowerCase().includes(q) &&
        !app.company.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [workspace.applications, statusFilter, search]);

  const handleStatusChange = async (app: TrackedApplication, nextStatus: ApplicationStatus) => {
    setSavingId(app.id);
    try {
      const { workspace: updated } = await api.updateApplication(app.id, { status: nextStatus });
      onWorkspaceUpdate(updated);
      onNotify(`${app.internshipTitle} moved to ${nextStatus}.`);
    } finally {
      setSavingId(null);
    }
  };

  const handleSaveNotes = async (app: TrackedApplication) => {
    const nextNotes = notesDraft[app.id] ?? app.notes;
    setSavingId(app.id);
    try {
      const { workspace: updated } = await api.updateApplication(app.id, { notes: nextNotes });
      onWorkspaceUpdate(updated);
      onNotify(`Notes updated for ${app.company}.`);
    } finally {
      setSavingId(null);
    }
  };

  const handleDelete = async (app: TrackedApplication) => {
    const { workspace: updated } = await api.deleteApplication(app.id);
    onWorkspaceUpdate(updated);
    onNotify(`Removed ${app.internshipTitle} from tracker.`);
  };

  const openCoverLetterForApp = (app: TrackedApplication) => {
    const found = internships.find((i) => i.id === app.internshipId);
    if (found) {
      onTailorCoverLetter(found);
    } else {
      onNotify('Opening Cover Letter Studio.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900 font-display">
          8. Application Tracking &amp; Management Module
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Track submitted internship applications, interview stages, resume versions, and follow-up
          notes.
        </p>
      </div>

      {/* Stage KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {STATUSES.map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter((prev) => (prev === st ? 'ALL' : st))}
            className={`rounded-xl bg-white border p-4 text-left transition-colors ${
              statusFilter === st ? 'border-indigo-500 ring-1 ring-indigo-500' : 'border-slate-200'
            }`}
          >
            <div className="text-xs font-semibold text-slate-500">{st}</div>
            <div className="text-2xl font-bold text-slate-900 tabular-nums mt-1">
              {stageCounts[st]}
            </div>
          </button>
        ))}
      </div>

      {/* Filter Bar */}
      <div className="rounded-xl bg-white border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by role or company..."
            className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-300"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setStatusFilter('ALL')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
              statusFilter === 'ALL'
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            All ({workspace.applications.length})
          </button>
          {STATUSES.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                statusFilter === st
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Applications List */}
      {filtered.length === 0 ? (
        <div className="rounded-xl bg-white border border-slate-200 p-10 text-center space-y-2">
          <ClipboardList className="w-9 h-9 text-slate-300 mx-auto" />
          <p className="text-sm font-bold text-slate-900">No applications match this filter</p>
          <p className="text-xs text-slate-500">
            Click &ldquo;Apply Now&rdquo; on any role in Modules 3 or 4 to track it here.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((app) => {
            const currentNote = notesDraft[app.id] ?? app.notes;
            return (
              <div
                key={app.id}
                className="rounded-xl bg-white border border-slate-200 p-5 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-bold text-slate-900">{app.internshipTitle}</h3>
                      <span
                        className={`px-2 py-0.5 rounded border text-[11px] font-semibold ${
                          STATUS_BADGE[app.status]
                        }`}
                      >
                        {app.status}
                      </span>
                      {typeof app.matchScore === 'number' && (
                        <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-semibold tabular-nums">
                          {app.matchScore}% Match
                        </span>
                      )}
                      {app.coverLetterUsed && (
                        <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200 text-[11px] font-semibold inline-flex items-center gap-1">
                          <FileText className="w-3 h-3" />
                          Cover Letter Attached
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1 font-semibold text-indigo-700">
                        <Building2 className="w-3.5 h-3.5" />
                        {app.company}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5" />
                        {app.location} ({app.workMode})
                      </span>
                      <span>Resume: {app.resumeFileName}</span>
                      <span>Updated {new Date(app.appliedAt).toLocaleDateString()}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <select
                      value={app.status}
                      disabled={savingId === app.id}
                      onChange={(e) =>
                        handleStatusChange(app, e.target.value as ApplicationStatus)
                      }
                      className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 bg-white"
                    >
                      {STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => handleDelete(app)}
                      title="Delete application"
                      className="p-2 rounded-lg text-red-600 hover:bg-red-50 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center">
                  <input
                    type="text"
                    value={currentNote}
                    onChange={(e) =>
                      setNotesDraft((prev) => ({ ...prev, [app.id]: e.target.value }))
                    }
                    placeholder="Add interview dates, recruiter contacts, or follow-up notes..."
                    className="flex-1 px-3 py-2 text-xs rounded-lg border border-slate-300"
                  />
                  <button
                    type="button"
                    onClick={() => handleSaveNotes(app)}
                    disabled={savingId === app.id}
                    className="px-3 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
                  >
                    <Save className="w-3.5 h-3.5" />
                    Save Notes
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => openCoverLetterForApp(app)}
                    className="px-3 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 text-xs font-semibold hover:bg-indigo-100 inline-flex items-center gap-1.5"
                  >
                    <FileEdit className="w-3.5 h-3.5" />
                    Tailor Cover Letter
                  </button>
                  <button
                    type="button"
                    onClick={() => onPrepareInterview(app.internshipTitle)}
                    className="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold hover:bg-slate-200 inline-flex items-center gap-1.5"
                  >
                    <MessageSquareText className="w-3.5 h-3.5" />
                    Prepare Interview
                  </button>
                  {app.coverLetterUsed && (
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedLetters((prev) => ({ ...prev, [app.id]: !prev[app.id] }))
                      }
                      className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 inline-flex items-center gap-1.5"
                    >
                      <FileText className="w-3.5 h-3.5 text-indigo-600" />
                      {expandedLetters[app.id] ? 'Hide Attached Cover Letter' : 'View Attached Cover Letter'}
                      {expandedLetters[app.id] ? (
                        <ChevronUp className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" />
                      )}
                    </button>
                  )}
                </div>

                {app.coverLetterUsed && expandedLetters[app.id] && (
                  <div className="rounded-lg bg-slate-50 border border-slate-200 p-4 text-xs text-slate-700 leading-relaxed whitespace-pre-line">
                    {app.coverLetterUsed}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
