import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Database, FileCheck2, Layers3, ShieldCheck } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { fetchSchemeAdminStatus, fetchStats } from '../utils/api';
import { subscribeToStatsUpdates } from '../utils/liveUpdates';

export default function AdminDashboard() {
  const { t, translateCategory } = useLanguage();
  const [stats, setStats] = useState(null);
  const [management, setManagement] = useState(null);
  const [statsError, setStatsError] = useState('');
  const [managementError, setManagementError] = useState('');

  useEffect(() => {
    let active = true;
    const refreshStats = () => {
      fetchStats()
        .then((data) => {
          if (active) {
            setStats(data);
            setStatsError('');
          }
        })
        .catch((requestError) => {
          if (active) setStatsError(requestError.message);
        });
    };
    refreshStats();
    fetchSchemeAdminStatus()
      .then((data) => {
        if (active) setManagement(data);
      })
      .catch((requestError) => {
        if (active) setManagementError(requestError.message);
      });
    const unsubscribe = subscribeToStatsUpdates(refreshStats);
    const interval = setInterval(refreshStats, 30000);
    return () => {
      active = false;
      unsubscribe();
      clearInterval(interval);
    };
  }, []);

  const metrics = stats ? [
    { label: t.statTotalSchemes, value: stats.totalSchemes, icon: FileCheck2 },
    { label: t.levelCentral, value: stats.centralSchemes, icon: Database },
    { label: t.levelState, value: stats.stateSchemes, icon: Layers3 },
    { label: t.unclassifiedSchemesLabel, value: stats.unclassifiedSchemes, icon: ShieldCheck },
  ] : [];

  return (
    <div className="portal-container page-enter space-y-8 py-10">
      <header className="portal-panel flex flex-wrap items-center justify-between gap-5 p-6 sm:p-8">
        <div>
          <p className="portal-kicker">{t.adminDashboardKicker}</p>
          <h1 className="portal-page-title mt-2">{t.adminDashboardTitle}</h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-600">{t.adminDashboardDescription}</p>
        </div>
        <Link to="/admin/schemes" className="portal-button">{t.adminManageSchemes}<ArrowUpRight className="h-4 w-4" /></Link>
      </header>

      {statsError && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">{statsError}</p>}
      {managementError && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">{managementError}</p>}

      {management && (
        <div className={`rounded-xl border px-4 py-3 text-sm ${management.enabled ? 'border-emerald-200 bg-emerald-50 text-emerald-900' : 'border-amber-200 bg-amber-50 text-amber-900'}`}>
          {management.enabled ? t.adminManagementEnabled : t.adminManagementDisabled}
        </div>
      )}

      {stats ? (
        <>
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {metrics.map(({ label, value, icon: Icon }) => (
              <div key={label} className="portal-panel flex items-center gap-4 p-5">
                <span className="rounded-xl bg-blue-50 p-3 text-[#1769AA]"><Icon className="h-6 w-6" /></span>
                <div><p className="text-2xl font-extrabold text-[#12345A]">{value.toLocaleString()}</p><p className="text-sm text-slate-600">{label}</p></div>
              </div>
            ))}
          </section>

          <section className="portal-panel p-6 sm:p-8">
            <div className="mb-5 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-[#12345A]">{t.categoryBreakdownTitle}</h2>
                <p className="mt-1 text-sm text-slate-500">{t.categoryBreakdownDescription}</p>
              </div>
              <span className="rounded-lg bg-blue-50 px-3 py-1.5 text-sm font-bold text-[#1769AA]">{stats.totalCategories} {t.categoriesCountLabel}</span>
            </div>
            <div className="space-y-3">
              {stats.categoryCounts.map(({ category, count }) => {
                const width = stats.totalSchemes ? Math.max((count / stats.totalSchemes) * 100, 1) : 0;
                return (
                  <div key={category} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2">
                    <span className="truncate text-sm font-medium text-slate-700">{translateCategory(category)}</span>
                    <span className="text-sm font-bold tabular-nums text-[#12345A]">{count.toLocaleString()}</span>
                    <div className="col-span-2 h-2 overflow-hidden rounded-full bg-slate-100">
                      <div className="h-full rounded-full bg-[#159B83]" style={{ width: `${width}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
            <p className="mt-5 border-t border-slate-100 pt-4 text-xs leading-5 text-slate-500">{t.unclassifiedExplanation}</p>
          </section>
        </>
      ) : !statsError ? (
        <div className="portal-panel p-10 text-center text-slate-500">{t.loadingAccountData}</div>
      ) : null}
    </div>
  );
}
