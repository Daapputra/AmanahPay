import React, { useEffect, useState } from 'react';
import { FileSearch, ShieldAlert, Lock } from 'lucide-react';
import Layout from '../components/Layout';
import { api } from '../services/api';
import { formatDateTime, ROLE_LABELS, auditActionLabel } from '../utils/format';

export default function AuditLogPage() {
  const [logs, setLogs] = useState([]);
  const [notice, setNotice] = useState('');
  const [actorRole, setActorRole] = useState('');
  const [sensitiveOnly, setSensitiveOnly] = useState(false);
  const [actionSearch, setActionSearch] = useState('');
  const [error, setError] = useState('');

  async function loadLogs() {
    try {
      const qs = new URLSearchParams();
      if (actorRole) qs.set('actorRole', actorRole);
      if (sensitiveOnly) qs.set('sensitiveOnly', 'true');
      if (actionSearch.trim()) qs.set('action', actionSearch.trim());

      const res = await api.get(`/audit-logs${qs.toString() ? `?${qs.toString()}` : ''}`);
      setLogs(res.logs);
      setNotice(res.immutableNotice);
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    loadLogs();
  }, [actorRole, sensitiveOnly]);

  return (
    <Layout
      title="Log Audit Sistem"
      subtitle="Rekam jejak permanen seluruh aktivitas, perubahan data, dan akses informasi sensitif"
    >
      {error && (
        <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
        <div className="flex items-center gap-3">
          <Lock className="h-5 w-5 text-[#044E32]" />
          <p className="text-xs sm:text-sm font-medium text-slate-700">
            {notice || 'Catatan audit bersifat permanen (hanya-tambah) dan tidak dapat dimodifikasi atau dihapus.'}
          </p>
        </div>
      </div>

      <div className="card-amanah p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <FileSearch className="h-5 w-5 text-[#044E32]" />
            <h2 className="text-base font-bold text-slate-900">Log Aktivitas & Akses Sensitif</h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={actionSearch}
              onChange={(e) => setActionSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && loadLogs()}
              placeholder="Cari aksi (mis. VIEW_SENSITIVE)"
              className="input-amanah w-48 py-1.5 text-xs"
            />
            <select
              value={actorRole}
              onChange={(e) => setActorRole(e.target.value)}
              className="input-amanah w-auto py-1.5 text-xs"
            >
              <option value="">Semua Peran</option>
              <option value="admin">Admin</option>
              <option value="muzakki">Muzakki</option>
              <option value="mustahik">Mustahik</option>
              <option value="anonymous">Anonim</option>
            </select>
            <label className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={sensitiveOnly}
                onChange={(e) => setSensitiveOnly(e.target.checked)}
                className="h-3.5 w-3.5 rounded text-[#044E32]"
              />
              Hanya Akses Sensitif
            </label>
            <button type="button" onClick={loadLogs} className="btn-outline py-1.5 px-3 text-xs">
              Filter
            </button>
          </div>
        </div>

        <div className="mt-5 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2.5 pr-4">Waktu</th>
                <th className="py-2.5 pr-4">Aktor</th>
                <th className="py-2.5 pr-4">Aksi</th>
                <th className="py-2.5 pr-4">Sumber Daya</th>
                <th className="py-2.5 pr-4">Detail</th>
                <th className="py-2.5">Sensitif</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {logs.map((log) => (
                <tr key={log.id} className={log.is_sensitive_access ? 'bg-amber-50/40' : ''}>
                  <td className="py-3 pr-4 whitespace-nowrap text-slate-500">{formatDateTime(log.created_at)}</td>
                  <td className="py-3 pr-4">
                    <span className="font-bold text-slate-900">{log.actor_alias || 'Sistem/Anonim'}</span>
                    <span className="block text-[11px] uppercase text-slate-400">
                      {ROLE_LABELS[log.actor_role] || log.actor_role}
                    </span>
                  </td>
                  <td className="py-3 pr-4">
                    <span className="font-bold text-slate-800">{auditActionLabel(log.action)}</span>
                    <span className="block font-mono text-[10px] text-slate-400">{log.action}</span>
                  </td>
                  <td className="py-3 pr-4 text-slate-600">
                    {log.resource_type}
                    {log.resource_id ? ` #${log.resource_id}` : ''}
                  </td>
                  <td className="py-3 pr-4 text-slate-700 max-w-md">{log.details}</td>
                  <td className="py-3">
                    {log.is_sensitive_access ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-900">
                        <ShieldAlert className="h-3 w-3" /> Sensitif
                      </span>
                    ) : (
                      <span className="text-slate-400">-</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </Layout>
  );
}
