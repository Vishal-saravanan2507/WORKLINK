import { useState } from 'react';
import { BadgeCheck, Ban, CheckCircle2, ShieldAlert } from 'lucide-react';
import { Avatar } from '../components/Avatar';
import { api } from '../services/api';

export function AdminPage() {
  const [tab, setTab] = useState<'workers' | 'bookings' | 'reports'>('workers');
  const snapshot = api.getAdminSnapshot();

  const workers = snapshot.users.filter((u) => u.role === 'worker');
  const customers = snapshot.users.filter((u) => u.role === 'customer');
  const pendingCount = snapshot.workerProfiles.filter((w) => !w.isVerified).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">
            WorkLink Admin Console
          </h1>
          <p className="text-sm text-slate-600">
            Approve worker IDs, monitor neighborhood bookings, and moderate accounts.
          </p>
        </div>
      </div>

      {/* 4-column Admin KPI strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-4 rounded-2xl bg-white border border-slate-200">
          <p className="text-xs font-semibold text-slate-500">Registered Workers</p>
          <p className="mt-1 text-2xl font-extrabold text-slate-900 font-mono-num">
            {workers.length}
          </p>
        </div>
        <div className="p-4 rounded-2xl bg-white border border-slate-200">
          <p className="text-xs font-semibold text-slate-500">Pending ID Approvals</p>
          <p className="mt-1 text-2xl font-extrabold text-orange-600 font-mono-num">
            {pendingCount}
          </p>
        </div>
        <div className="p-4 rounded-2xl bg-white border border-slate-200">
          <p className="text-xs font-semibold text-slate-500">Total Bookings</p>
          <p className="mt-1 text-2xl font-extrabold text-slate-900 font-mono-num">
            {snapshot.requests.length}
          </p>
        </div>
        <div className="p-4 rounded-2xl bg-white border border-slate-200">
          <p className="text-xs font-semibold text-slate-500">Safety Reports</p>
          <p className="mt-1 text-2xl font-extrabold text-slate-900 font-mono-num">
            {snapshot.reports.length}
          </p>
        </div>
      </div>

      {/* Segmented Tabs */}
      <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-xl w-fit">
        <button
          type="button"
          onClick={() => setTab('workers')}
          className={`min-h-[40px] px-4 rounded-lg text-xs sm:text-sm font-bold ${
            tab === 'workers' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
          }`}
        >
          Workers & Users ({workers.length + customers.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('bookings')}
          className={`min-h-[40px] px-4 rounded-lg text-xs sm:text-sm font-bold ${
            tab === 'bookings' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
          }`}
        >
          All Bookings ({snapshot.requests.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('reports')}
          className={`min-h-[40px] px-4 rounded-lg text-xs sm:text-sm font-bold ${
            tab === 'reports' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
          }`}
        >
          Reports ({snapshot.reports.length})
        </button>
      </div>

      {tab === 'workers' && (
        <div className="space-y-4">
          <h2 className="text-sm font-bold text-slate-800">Workers Verification & Status</h2>
          <div className="grid md:grid-cols-2 gap-3">
            {workers.map((u) => {
              const wp = snapshot.workerProfiles.find((p) => p.userId === u.id);
              if (!wp) return null;
              return (
                <div
                  key={u.id}
                  className="p-4 rounded-2xl bg-white border border-slate-200 flex flex-col justify-between gap-3"
                >
                  <div className="flex items-start gap-3">
                    <Avatar name={u.name} src={u.photo} sizeClass="w-12 h-12" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-sm font-bold text-slate-900 truncate">{u.name}</h3>
                        {wp.isVerified ? (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 shrink-0">
                            <BadgeCheck className="w-4 h-4" aria-hidden="true" />
                            Verified
                          </span>
                        ) : (
                          <span className="text-xs font-bold text-amber-700 shrink-0">
                            Pending Approval
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-600">
                        {wp.skills.join(', ')} · {wp.area} · ₹{wp.pricePerVisit}/visit
                      </p>
                      {wp.idDocumentName && (
                        <p className="text-[11px] text-slate-500 mt-1 font-mono-num">
                          ID File: {wp.idDocumentName}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => api.approveWorker(u.id, !wp.isVerified)}
                      className={`min-h-[38px] px-3.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 ${
                        wp.isVerified
                          ? 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                          : 'bg-emerald-700 text-white hover:bg-emerald-800'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{wp.isVerified ? 'Revoke Verify' : 'Approve Worker'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => api.toggleBlockUser(u.id, !u.isBlocked)}
                      className={`min-h-[38px] px-3.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 ${
                        u.isBlocked
                          ? 'bg-amber-100 text-amber-900'
                          : 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                      }`}
                    >
                      <Ban className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{u.isBlocked ? 'Unblock' : 'Block'}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <h2 className="text-sm font-bold text-slate-800 pt-3">Customers</h2>
          <div className="grid md:grid-cols-3 gap-3">
            {customers.map((c) => (
              <div
                key={c.id}
                className="p-4 rounded-2xl bg-white border border-slate-200 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-900 truncate">{c.name}</p>
                  <p className="text-xs text-slate-500 font-mono-num">{c.phone}</p>
                </div>
                <button
                  type="button"
                  onClick={() => api.toggleBlockUser(c.id, !c.isBlocked)}
                  className={`min-h-[36px] px-3 rounded-xl text-xs font-bold ${
                    c.isBlocked ? 'bg-amber-100 text-amber-900' : 'bg-rose-50 text-rose-700'
                  }`}
                >
                  {c.isBlocked ? 'Unblock' : 'Block'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'bookings' && (
        <div className="space-y-3">
          {snapshot.requests.map((req) => {
            const cust = snapshot.users.find((u) => u.id === req.customerId);
            const wrk = req.assignedWorkerId
              ? snapshot.users.find((u) => u.id === req.assignedWorkerId)
              : null;
            return (
              <div
                key={req.id}
                className="p-4 rounded-2xl bg-white border border-slate-200 flex flex-wrap items-center justify-between gap-3"
              >
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    {req.category} · <span className="text-orange-600">{req.status}</span>
                  </p>
                  <p className="text-xs text-slate-600">
                    Customer: {cust?.name ?? req.customerId} → Worker:{' '}
                    {wrk?.name ?? 'Pending'} · {req.area}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">{req.description}</p>
                </div>
                {req.finalAmount !== undefined && (
                  <span className="text-sm font-bold font-mono-num text-slate-900">
                    ₹{req.finalAmount}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}

      {tab === 'reports' && (
        <div className="space-y-3">
          {snapshot.reports.length === 0 ? (
            <div className="p-8 rounded-2xl bg-white border border-slate-200 text-center text-sm text-slate-600">
              No safety reports submitted yet.
            </div>
          ) : (
            snapshot.reports.map((rep) => {
              const target = snapshot.users.find((u) => u.id === rep.targetUserId);
              return (
                <div
                  key={rep.id}
                  className="p-4 rounded-2xl bg-white border border-rose-200 flex items-start justify-between gap-3"
                >
                  <div className="flex items-start gap-2.5">
                    <ShieldAlert className="w-5 h-5 text-rose-700 shrink-0 mt-0.5" aria-hidden="true" />
                    <div>
                      <p className="text-sm font-bold text-slate-900">
                        Report against {target?.name ?? rep.targetUserId}
                      </p>
                      <p className="text-xs text-slate-700 mt-0.5">{rep.reason}</p>
                      <p className="text-[11px] text-slate-400 mt-1 font-mono-num">
                        Booking #{rep.requestId.slice(-4)} ·{' '}
                        {new Date(rep.createdAt).toLocaleString()}
                      </p>
                    </div>
                  </div>
                  {target && (
                    <button
                      type="button"
                      onClick={() => api.toggleBlockUser(target.id, !target.isBlocked)}
                      className="min-h-[36px] px-3 rounded-xl bg-rose-700 text-white text-xs font-bold"
                    >
                      {target.isBlocked ? 'Blocked' : 'Block User'}
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
