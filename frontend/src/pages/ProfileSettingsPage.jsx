import React, { useEffect, useState } from 'react';
import { UserCog, Lock, KeyRound } from 'lucide-react';
import Layout from '../components/Layout';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function ProfileSettingsPage() {
  const { user, profile, refreshSession } = useAuth();
  const [fullName, setFullName] = useState('');
  const [nik, setNik] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [occupation, setOccupation] = useState('');
  const [asnafCategory, setAsnafCategory] = useState('miskin');
  const [monthlyIncome, setMonthlyIncome] = useState('');
  const [dependents, setDependents] = useState('1');
  const [housingStatus, setHousingStatus] = useState('');
  const [employmentStatus, setEmploymentStatus] = useState('');
  const [economicNotes, setEconomicNotes] = useState('');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (profile) {
      setFullName(profile.fullName || '');
      setNik(profile.nik || '');
      setPhone(profile.phone || '');
      setAddress(profile.address || '');
      setOccupation(profile.occupation || '');
      setAsnafCategory(profile.asnafCategory || 'miskin');
      if (profile.economicCondition) {
        setMonthlyIncome(String(profile.economicCondition.monthlyIncome || 0));
        setDependents(String(profile.economicCondition.dependents || 1));
        setHousingStatus(profile.economicCondition.housingStatus || '');
        setEmploymentStatus(profile.economicCondition.employmentStatus || '');
        setEconomicNotes(profile.economicCondition.notes || '');
      }
    }
  }, [profile]);

  async function handleSaveProfile(e) {
    e.preventDefault();
    setError('');
    setFeedback('');
    try {
      const res = await api.put('/profiles/me', {
        fullName,
        nik,
        phone,
        address,
        occupation,
        asnafCategory,
        monthlyIncome: Number(monthlyIncome || 0),
        dependents: Number(dependents || 1),
        housingStatus,
        employmentStatus,
        economicNotes,
        displayAlias: user?.displayAlias,
      });
      setFeedback(res.message);
      await refreshSession();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleChangePassword(e) {
    e.preventDefault();
    setError('');
    setFeedback('');
    try {
      const res = await api.put('/auth/change-password', { currentPassword, newPassword });
      setFeedback(res.message);
      setCurrentPassword('');
      setNewPassword('');
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <Layout
      title="Profile Settings"
      subtitle="Kelola informasi pribadi terenkripsi dan keamanan kredensial akun"
    >
      {error && (
        <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}
      {feedback && (
        <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {feedback}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="card-amanah p-6 lg:col-span-2">
          <div className="flex items-center gap-2">
            <UserCog className="h-5 w-5 text-[#047857]" />
            <h2 className="text-base font-bold text-slate-900">Informasi Profil Pribadi</h2>
          </div>

          {user?.role === 'admin' ? (
            <div className="mt-4 rounded-xl bg-slate-50 p-4 text-sm text-slate-600 space-y-2">
              <p>Alias Admin: <span className="font-bold text-slate-900">{user.displayAlias}</span></p>
              <p>Email: <span className="font-bold text-slate-900">{user.email}</span></p>
              <p>Kewenangan Data Sensitif: <span className="font-bold text-[#047857]">{user.canViewSensitive ? 'Diotorisasi' : 'Terbatas (Ter-masking)'}</span></p>
            </div>
          ) : (
            <form onSubmit={handleSaveProfile} className="mt-5 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Lengkap</label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="input-amanah"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">NIK (16 Digit)</label>
                  <input
                    type="text"
                    value={nik}
                    onChange={(e) => setNik(e.target.value)}
                    className="input-amanah"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">No. Telepon</label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="input-amanah"
                  />
                </div>
                {user?.role === 'muzakki' ? (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Pekerjaan</label>
                    <input
                      type="text"
                      value={occupation}
                      onChange={(e) => setOccupation(e.target.value)}
                      className="input-amanah"
                    />
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Kategori Asnaf</label>
                    <select
                      value={asnafCategory}
                      onChange={(e) => setAsnafCategory(e.target.value)}
                      className="input-amanah"
                    >
                      <option value="fakir">Fakir</option>
                      <option value="miskin">Miskin</option>
                      <option value="gharimin">Gharimin</option>
                      <option value="ibnu_sabil">Ibnu Sabil</option>
                      <option value="fisabilillah">Fisabilillah</option>
                    </select>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Alamat Domisili</label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="input-amanah"
                />
              </div>

              {user?.role === 'mustahik' && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-4 space-y-3">
                  <p className="text-xs font-bold text-[#047857]">Kondisi Ekonomi (Terenkripsi)</p>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">Penghasilan/Bln (Rp)</label>
                      <input
                        type="number"
                        value={monthlyIncome}
                        onChange={(e) => setMonthlyIncome(e.target.value)}
                        className="input-amanah"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">Tanggungan</label>
                      <input
                        type="number"
                        value={dependents}
                        onChange={(e) => setDependents(e.target.value)}
                        className="input-amanah"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">Hunian</label>
                      <input
                        type="text"
                        value={housingStatus}
                        onChange={(e) => setHousingStatus(e.target.value)}
                        className="input-amanah"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">Pekerjaan</label>
                      <input
                        type="text"
                        value={employmentStatus}
                        onChange={(e) => setEmploymentStatus(e.target.value)}
                        className="input-amanah"
                      />
                    </div>
                  </div>
                  <textarea
                    rows={2}
                    value={economicNotes}
                    onChange={(e) => setEconomicNotes(e.target.value)}
                    className="input-amanah"
                    placeholder="Catatan kondisi ekonomi"
                  />
                </div>
              )}

              <button type="submit" className="btn-emerald">
                <Lock className="h-4 w-4" /> Simpan Perubahan Terenkripsi
              </button>
            </form>
          )}
        </div>

        {/* Change Password */}
        <div className="card-amanah p-6 h-fit">
          <div className="flex items-center gap-2">
            <KeyRound className="h-5 w-5 text-[#9B7A14]" />
            <h2 className="text-base font-bold text-slate-900">Ubah Password</h2>
          </div>

          <form onSubmit={handleChangePassword} className="mt-5 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Password Saat Ini</label>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="input-amanah"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Password Baru (min. 8 karakter)</label>
              <input
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="input-amanah"
              />
            </div>
            <button type="submit" className="btn-outline w-full">
              Perbarui Password
            </button>
          </form>
        </div>
      </div>
    </Layout>
  );
}
