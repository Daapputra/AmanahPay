import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldCheck, Lock, ArrowLeft } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [role, setRole] = useState('muzakki');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [nik, setNik] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [occupation, setOccupation] = useState('');
  const [asnafCategory, setAsnafCategory] = useState('miskin');
  const [monthlyIncome, setMonthlyIncome] = useState('');
  const [dependents, setDependents] = useState('2');
  const [housingStatus, setHousingStatus] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await register({
        role,
        fullName,
        email,
        password,
        nik,
        phone,
        address,
        occupation,
        asnafCategory,
        monthlyIncome: Number(monthlyIncome || 0),
        dependents: Number(dependents || 1),
        housingStatus,
      });
      navigate(user.role === 'muzakki' ? '/muzakki/dashboard' : '/mustahik/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] py-10 px-4">
      <div className="mx-auto w-full max-w-xl">
        <Link to="/" className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-[#047857]">
          <ArrowLeft className="h-4 w-4" /> Kembali ke Beranda
        </Link>

        <div className="card-amanah mt-4 p-8">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#047857] text-white">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">Registrasi Akun AmanahZIS</h1>
              <p className="text-xs text-slate-500">Data sensitif dienkripsi AES-256-GCM sebelum disimpan</p>
            </div>
          </div>

          {error && (
            <div className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Daftar Sebagai</label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setRole('muzakki')}
                  className={`rounded-xl border p-3 text-left transition ${
                    role === 'muzakki'
                      ? 'border-[#047857] bg-emerald-50 text-[#047857]'
                      : 'border-slate-200 bg-white text-slate-600'
                  }`}
                >
                  <p className="text-sm font-bold">Muzakki (Donatur)</p>
                  <p className="text-[11px] opacity-80">Tunaikan Zakat, Infak, Sedekah & Wakaf</p>
                </button>
                <button
                  type="button"
                  onClick={() => setRole('mustahik')}
                  className={`rounded-xl border p-3 text-left transition ${
                    role === 'mustahik'
                      ? 'border-[#047857] bg-emerald-50 text-[#047857]'
                      : 'border-slate-200 bg-white text-slate-600'
                  }`}
                >
                  <p className="text-sm font-bold">Mustahik (Penerima)</p>
                  <p className="text-[11px] opacity-80">Ajukan bantuan dengan privasi terjaga</p>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Nama Lengkap *</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="input-amanah"
                  placeholder="Nama lengkap"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Email *</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="input-amanah"
                  placeholder="email@domain.com"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Password (min. 8 karakter) *</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="input-amanah"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">NIK (16 Digit, Opsional)</label>
                <input
                  type="text"
                  value={nik}
                  onChange={(e) => setNik(e.target.value)}
                  className="input-amanah"
                  placeholder="3201xxxxxxxxxxxx"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">No. Telepon</label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="input-amanah"
                  placeholder="08xxxxxxxxxx"
                />
              </div>
              {role === 'muzakki' ? (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Pekerjaan</label>
                  <input
                    type="text"
                    value={occupation}
                    onChange={(e) => setOccupation(e.target.value)}
                    className="input-amanah"
                    placeholder="Karyawan / Wirausaha"
                  />
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Kategori Asnaf</label>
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
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Alamat Domisili (Terenkripsi)</label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="input-amanah"
                placeholder="Alamat lengkap Anda"
              />
            </div>

            {role === 'mustahik' && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 space-y-3">
                <p className="text-xs font-bold text-[#047857]">
                  Informasi Kondisi Ekonomi (Terenkripsi & Tidak Ditampilkan Publik)
                </p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">Penghasilan/Bln (Rp)</label>
                    <input
                      type="number"
                      value={monthlyIncome}
                      onChange={(e) => setMonthlyIncome(e.target.value)}
                      className="input-amanah"
                      placeholder="1000000"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">Jumlah Tanggungan</label>
                    <input
                      type="number"
                      min={0}
                      value={dependents}
                      onChange={(e) => setDependents(e.target.value)}
                      className="input-amanah"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">Status Tempat Tinggal</label>
                    <input
                      type="text"
                      value={housingStatus}
                      onChange={(e) => setHousingStatus(e.target.value)}
                      className="input-amanah"
                      placeholder="Kontrak / Menumpang"
                    />
                  </div>
                </div>
              </div>
            )}

            <button type="submit" disabled={submitting} className="btn-emerald w-full">
              <Lock className="h-4 w-4" />
              {submitting ? 'Menyimpan & Mengenkripsi...' : 'Daftar Akun'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-600">
            Sudah memiliki akun?{' '}
            <Link to="/login" className="font-bold text-[#047857] hover:underline">
              Masuk di sini
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
