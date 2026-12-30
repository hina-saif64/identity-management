import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Activity, AlertTriangle, Bot, CheckCircle2, Clock3, RefreshCw, ShieldAlert, ShieldCheck, Users } from 'lucide-react';

type Severity = 'Critical' | 'High' | 'Medium' | 'Low' | string;
interface RiskItem { id: string; title: string; severity: Severity; score: number; affectedAssets?: string[]; affectedIdentities?: string[]; evidence?: string[]; recommendedActions?: string[] }
interface DriftFinding { identityId: string; applicationId: string; permission: string; previousRole: string; currentRole: string; reason: string }
interface InconclusiveItem { identityId: string; applicationId: string; reason: string }
interface DashboardPayload {
  identities?: { total?: number; privileged?: number };
  risks?: RiskItem[];
  drift?: { findings?: DriftFinding[]; inconclusive?: InconclusiveItem[] };
  generatedAt?: string;
}

const severityClass = (severity: Severity) => ({
  Critical: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  High: 'bg-orange-500/15 text-orange-300 border-orange-500/30',
  Medium: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  Low: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
}[severity] || 'bg-slate-500/15 text-slate-300 border-slate-500/30');

export default function HyperionAgentDashboard({ endpoint = '/api/ai/agent/dashboard' }: { endpoint?: string }) {
  const [data, setData] = useState<DashboardPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [lastUpdated, setLastUpdated] = useState('');

  const refresh = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const response = await fetch(endpoint, { method: 'GET', credentials: 'include', headers: { Accept: 'application/json' } });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error || `Dashboard request failed (${response.status})`);
      setData(payload);
      setLastUpdated(new Date(payload.generatedAt || Date.now()).toLocaleString());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load dashboard data.');
      setData(null);
    } finally { setLoading(false); }
  }, [endpoint]);

  useEffect(() => { void refresh(); }, [refresh]);

  const risks = data?.risks || [];
  const findings = data?.drift?.findings || [];
  const inconclusive = data?.drift?.inconclusive || [];
  const critical = useMemo(() => risks.filter(r => r.severity === 'Critical').length, [risks]);
  const high = useMemo(() => risks.filter(r => r.severity === 'High').length, [risks]);

  return <main className="min-h-full space-y-5 bg-slate-950 p-4 text-slate-100 md:p-6">
    <header className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3"><div className="rounded-xl bg-indigo-500/15 p-3 text-indigo-300"><Bot className="h-6 w-6" /></div><div><p className="text-xs font-semibold uppercase tracking-[.22em] text-indigo-300">Hyperion Identity Intelligence</p><h1 className="text-2xl font-bold">AI Agent Command Centre</h1><p className="mt-1 text-sm text-slate-400">Cross-domain risk correlation and role-permission drift</p></div></div>
      <button onClick={() => void refresh()} disabled={loading} className="inline-flex items-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-sm hover:bg-slate-800 disabled:opacity-50"><RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />Refresh data</button>
    </header>

    {error && <section className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4"><div className="flex items-start gap-3"><AlertTriangle className="mt-0.5 h-5 w-5 text-amber-300" /><div><h2 className="font-semibold text-amber-200">Live dashboard data unavailable</h2><p className="mt-1 text-sm text-amber-100/80">{error}</p><p className="mt-2 text-xs text-slate-400">Configure the backend dashboard provider as described in the included README. No sample figures are shown as live data.</p></div></div></section>}

    <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <Metric icon={<Users />} label="Identities monitored" value={data ? (data.identities?.total ?? 0).toLocaleString() : '—'} note={`${data?.identities?.privileged ?? 0} privileged`} />
      <Metric icon={<ShieldAlert />} label="Correlated risks" value={data ? risks.length : '—'} note={`${critical} critical · ${high} high`} accent="rose" />
      <Metric icon={<Activity />} label="Role drift findings" value={data ? findings.length : '—'} note="Verified permissions outside current role" accent="amber" />
      <Metric icon={<Clock3 />} label="Inconclusive checks" value={data ? inconclusive.length : '—'} note="Require complete, verified evidence" accent="indigo" />
    </section>

    <section className="grid gap-4 xl:grid-cols-[1.25fr_.75fr]">
      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4"><div className="mb-4 flex items-center justify-between"><div><h2 className="font-semibold">Prioritised risk queue</h2><p className="text-xs text-slate-400">Internet-exposed assets with Critical or High vulnerabilities</p></div><span className="rounded-full bg-slate-800 px-2.5 py-1 text-xs text-slate-300">{risks.length} items</span></div>
        {loading && !data ? <Empty>Loading risk findings…</Empty> : risks.length === 0 ? <Empty><ShieldCheck className="mx-auto mb-2 h-6 w-6 text-emerald-400" />No correlated risks returned by the data provider.</Empty> : <div className="space-y-2">{risks.map(risk => <article key={risk.id} className="rounded-xl border border-slate-800 bg-slate-950/70 p-3"><div className="flex flex-wrap items-start justify-between gap-2"><div><p className="text-sm font-semibold">{risk.title}</p><p className="mt-1 text-xs text-slate-500">{risk.id} · Assets: {(risk.affectedAssets || []).join(', ') || '—'}</p></div><div className="flex items-center gap-2"><span className={`rounded-md border px-2 py-1 text-[11px] font-semibold ${severityClass(risk.severity)}`}>{risk.severity}</span><span className="text-sm font-bold tabular-nums">{risk.score}/100</span></div></div>{risk.evidence?.[0] && <p className="mt-2 text-xs text-slate-400">Evidence: {risk.evidence[0]}</p>}</article>)}</div>}
      </div>
      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4"><h2 className="font-semibold">Agent assessment</h2><p className="mt-1 text-xs text-slate-400">Deterministic findings surfaced for analyst review</p><div className="mt-4 space-y-3"><StatusRow label="Critical correlated risks" value={critical} tone="rose" /><StatusRow label="High correlated risks" value={high} tone="orange" /><StatusRow label="Verified drift findings" value={findings.length} tone="amber" /><StatusRow label="Inconclusive evaluations" value={inconclusive.length} tone="indigo" /></div><div className="mt-4 rounded-lg border border-indigo-500/20 bg-indigo-500/5 p-3 text-xs leading-relaxed text-slate-300">Risk scores are prioritisation heuristics, not probabilities. Findings should be validated before remediation.</div></div>
    </section>

    <section className="grid gap-4 xl:grid-cols-2">
      <DataTable title="Role-permission drift" subtitle="Verified observed permissions not allowed by the current role" headers={['Identity', 'Application', 'Permission', 'Role transition']} empty={loading && !data ? 'Loading drift findings…' : 'No drift findings returned.'}>{findings.map((f, i) => <tr key={`${f.identityId}-${f.applicationId}-${f.permission}-${i}`} className="border-t border-slate-800"><td className="px-3 py-3">{f.identityId}</td><td className="px-3 py-3">{f.applicationId}</td><td className="px-3 py-3 font-medium text-amber-200">{f.permission}</td><td className="px-3 py-3 text-slate-400">{f.previousRole} → {f.currentRole}</td></tr>)}</DataTable>
      <DataTable title="Inconclusive evaluations" subtitle="Evidence gaps that prevent a reliable drift conclusion" headers={['Identity', 'Application', 'Reason']} empty={loading && !data ? 'Loading evaluations…' : 'No inconclusive evaluations returned.'}>{inconclusive.map((f, i) => <tr key={`${f.identityId}-${f.applicationId}-${i}`} className="border-t border-slate-800"><td className="px-3 py-3">{f.identityId}</td><td className="px-3 py-3">{f.applicationId}</td><td className="px-3 py-3 text-slate-400">{f.reason}</td></tr>)}</DataTable>
    </section>
    <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-3 text-xs text-slate-500"><span className="inline-flex items-center gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />Dashboard API connection {data ? 'responded' : 'not connected'}</span><span>Last updated: {lastUpdated || '—'}</span></footer>
  </main>;
}

function Metric({ icon, label, value, note, accent = 'blue' }: { icon: React.ReactNode; label: string; value: string | number; note: string; accent?: string }) { return <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4"><div className="flex items-center justify-between"><span className="text-xs font-semibold uppercase tracking-wider text-slate-400">{label}</span><span className={`text-${accent}-300`}>{icon}</span></div><p className="mt-3 text-3xl font-bold tabular-nums">{value}</p><p className="mt-1 text-xs text-slate-500">{note}</p></div>; }
function StatusRow({ label, value, tone }: { label: string; value: number; tone: string }) { return <div className="flex items-center justify-between rounded-lg bg-slate-950/70 px-3 py-2"><span className="text-sm text-slate-300">{label}</span><span className={`font-bold tabular-nums text-${tone}-300`}>{value}</span></div>; }
function Empty({ children }: { children: React.ReactNode }) { return <div className="rounded-lg border border-dashed border-slate-800 py-10 text-center text-sm text-slate-500">{children}</div>; }
function DataTable({ title, subtitle, headers, empty, children }: { title: string; subtitle: string; headers: string[]; empty: string; children: React.ReactNode }) { const hasRows = React.Children.count(children) > 0; return <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/70"><div className="p-4"><h2 className="font-semibold">{title}</h2><p className="mt-1 text-xs text-slate-400">{subtitle}</p></div>{hasRows ? <div className="overflow-x-auto"><table className="w-full text-left text-xs"><thead className="bg-slate-950/70 text-slate-500"><tr>{headers.map(h => <th key={h} className="px-3 py-2 font-semibold">{h}</th>)}</tr></thead><tbody>{children}</tbody></table></div> : <Empty>{empty}</Empty>}</div>; }
