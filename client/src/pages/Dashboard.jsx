import { useCallback, useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { Bookmark, FileClock, LogOut, Plus, RefreshCw, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { fetchAccountDashboard, removeApplication, unsaveScheme, updateApplication } from '../utils/api';
import SchemeCard from '../components/SchemeCard';

const APPLICATION_STATUSES = [
  ['planning', 'Planning to apply'],
  ['applied', 'Applied'],
  ['under_review', 'Under review'],
  ['approved', 'Approved'],
  ['rejected', 'Not approved'],
  ['completed', 'Completed'],
];

export default function Dashboard() {
  const { t } = useLanguage();
  const { user, loading: authLoading, logout, refresh: refreshAuth } = useAuth();
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyScheme, setBusyScheme] = useState('');

  const refresh = useCallback(async () => {
    setError('');
    try {
      setDashboard(await fetchAccountDashboard());
    } catch (requestError) {
      if (requestError.status === 401) {
        refreshAuth().catch((authError) => setError(authError.message));
        return;
      }
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, [refreshAuth]);

  function reportRequestError(requestError) {
    setError(requestError.message);
    if (requestError.status === 401) {
      refreshAuth().catch((authError) => setError(authError.message));
    }
  }

  useEffect(() => {
    if (user) refresh();
  }, [user, refresh]);

  if (authLoading) return <div className="portal-container py-20 text-center text-slate-500">{t.authLoading}</div>;
  if (!user) return <Navigate to="/login" replace state={{ from: '/dashboard' }} />;

  async function handleUnsave(schemeId) {
    setBusyScheme(schemeId);
    try {
      await unsaveScheme(schemeId);
      await refresh();
    } catch (requestError) {
      reportRequestError(requestError);
    } finally {
      setBusyScheme('');
    }
  }

  async function handleLogout() {
    try {
      await logout();
    } catch (requestError) {
      reportRequestError(requestError);
    }
  }

  return (
    <div className="portal-container page-enter space-y-8 py-10">
      <header className="portal-panel flex flex-wrap items-center justify-between gap-5 p-6 sm:p-8">
        <div>
          <p className="portal-kicker">{t.brandTitle}</p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-[#12345A]">{t.dashboardWelcome}</h1>
          <p className="mt-2 text-sm leading-6 text-slate-600 sm:text-base">{t.dashboardDescription}</p>
          <p className="mt-2 text-sm font-semibold text-slate-700">{user.name || user.mobileNumber || user.email}</p>
          {(user.name && (user.mobileNumber || user.email)) && (
            <p className="mt-1 text-sm text-slate-600">{[user.mobileNumber, user.email].filter(Boolean).join(' · ')}</p>
          )}
        </div>
        <button type="button" onClick={handleLogout} className="portal-secondary-button">
          <LogOut className="h-4 w-4" /> {t.authLogout}
        </button>
      </header>

      {error && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          <span>{error}</span>
          <button type="button" onClick={refresh} className="inline-flex items-center gap-2 font-semibold">
            <RefreshCw className="h-4 w-4" /> {t.retry}
          </button>
        </div>
      )}

      {loading ? (
        <div className="portal-panel p-10 text-center text-slate-500">{t.loadingAccountData}</div>
      ) : dashboard && (
        <>
          <section className="grid gap-4 sm:grid-cols-2">
            <div className="portal-panel flex items-center gap-4 p-5">
              <span className="rounded-xl bg-blue-50 p-3 text-[#1769AA]"><Bookmark className="h-6 w-6" /></span>
              <div><p className="text-2xl font-extrabold text-[#12345A]">{dashboard.savedSchemes.length}</p><p className="text-sm text-slate-600">{t.savedSchemesLabel}</p></div>
            </div>
            <div className="portal-panel flex items-center gap-4 p-5">
              <span className="rounded-xl bg-emerald-50 p-3 text-[#159B83]"><FileClock className="h-6 w-6" /></span>
              <div><p className="text-2xl font-extrabold text-[#12345A]">{dashboard.applications.length}</p><p className="text-sm text-slate-600">{t.trackedApplicationsLabel}</p></div>
            </div>
          </section>

          <section className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="text-2xl font-extrabold text-[#12345A]">{t.savedSchemesLabel}</h2>
                <p className="mt-1 text-sm text-slate-600">{t.savedSchemesHint}</p>
              </div>
              <Link to="/schemes" className="portal-secondary-button"><Plus className="h-4 w-4" /> {t.findSchemes}</Link>
            </div>
            {dashboard.savedSchemes.length ? (
              <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                {dashboard.savedSchemes.map((scheme) => (
                  <div key={scheme._id} className="space-y-3">
                    <SchemeCard scheme={scheme} />
                    <button
                      type="button"
                      disabled={busyScheme === scheme._id}
                      onClick={() => handleUnsave(scheme._id)}
                      className="text-sm font-semibold text-rose-700 hover:underline disabled:opacity-50"
                    >
                      {t.removeSavedScheme}
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyPanel text={t.noSavedSchemes} />
            )}
          </section>

          <section className="space-y-4">
            <div>
              <h2 className="text-2xl font-extrabold text-[#12345A]">{t.trackedApplicationsLabel}</h2>
              <p className="mt-1 text-sm font-medium text-slate-600">{t.applicationTrackingDescription}</p>
              <p className="mt-1 text-xs leading-5 text-slate-500">{t.manualTrackingNote}</p>
            </div>
            {dashboard.applications.length ? (
              <div className="grid gap-4 lg:grid-cols-2">
                {dashboard.applications.map((application) => (
                  <ApplicationCard
                    key={application.id}
                    application={application}
                    busy={busyScheme === application.scheme._id}
                    onSave={async (details) => {
                      setBusyScheme(application.scheme._id);
                      setError('');
                      try {
                        await updateApplication(application.scheme._id, details);
                        await refresh();
                      } catch (requestError) {
                        reportRequestError(requestError);
                      } finally {
                        setBusyScheme('');
                      }
                    }}
                    onRemove={async () => {
                      setBusyScheme(application.scheme._id);
                      setError('');
                      try {
                        await removeApplication(application.scheme._id);
                        await refresh();
                      } catch (requestError) {
                        reportRequestError(requestError);
                      } finally {
                        setBusyScheme('');
                      }
                    }}
                  />
                ))}
              </div>
            ) : (
              <EmptyPanel text={t.noTrackedApplications} />
            )}
          </section>
        </>
      )}

      <div className="flex items-start gap-3 rounded-xl border border-blue-100 bg-blue-50 p-4 text-sm leading-6 text-[#12345A]">
        <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#159B83]" />
        <p>{t.manualTrackingNote}</p>
      </div>
    </div>
  );
}

function EmptyPanel({ text }) {
  return <div className="portal-panel p-8 text-center text-sm text-slate-600">{text}</div>;
}

function ApplicationCard({ application, busy, onSave, onRemove }) {
  const { t } = useLanguage();
  const [status, setStatus] = useState(application.status);
  const [referenceNumber, setReferenceNumber] = useState(application.referenceNumber || '');
  const [notes, setNotes] = useState(application.notes || '');
  const scheme = application.scheme;

  return (
    <form
      className="portal-panel space-y-4 p-5"
      onSubmit={(event) => {
        event.preventDefault();
        onSave({ status, referenceNumber, notes });
      }}
    >
      <Link to={`/schemes/${scheme._id}`} className="text-lg font-bold text-[#1769AA] hover:underline">{scheme.name}</Link>
      <label className="block space-y-1.5 text-sm font-semibold text-slate-700">
        <span>{t.applicationStatus}</span>
        <select value={status} onChange={(event) => setStatus(event.target.value)} className="portal-input">
          {APPLICATION_STATUSES.map(([value, label]) => <option key={value} value={value}>{t[`status_${value}`] || label}</option>)}
        </select>
      </label>
      <label className="block space-y-1.5 text-sm font-semibold text-slate-700">
        <span>{t.applicationReference}</span>
        <input value={referenceNumber} onChange={(event) => setReferenceNumber(event.target.value)} maxLength={100} className="portal-input" />
      </label>
      <label className="block space-y-1.5 text-sm font-semibold text-slate-700">
        <span>{t.applicationNotes}</span>
        <textarea value={notes} onChange={(event) => setNotes(event.target.value)} maxLength={1000} rows={3} className="portal-input resize-y" />
      </label>
      <div className="flex flex-wrap justify-between gap-3">
        <button type="button" onClick={onRemove} disabled={busy} className="text-sm font-semibold text-rose-700 hover:underline disabled:opacity-50">{t.removeTracking}</button>
        <button type="submit" disabled={busy} className="portal-button">{busy ? t.saving : t.saveChanges}</button>
      </div>
    </form>
  );
}
