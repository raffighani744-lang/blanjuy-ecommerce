import React, { useState } from 'react';
import { ArrowRight, KeyRound, Mail, Phone, Shield, User } from 'lucide-react';
import { useStore } from '../../context/StoreContext';

export const AuthPage: React.FC = () => {
  const {
    signInWithGoogle,
    registerWithEmail,
    loginWithEmail,
    loginDemoUser,
    sendForgotPassword,
  } = useStore();

  const [tab, setTab] = useState<'login' | 'register' | 'forgot'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');
    if (!email.trim() || !password) {
      setErrorMsg('Email dan kata sandi wajib diisi.');
      return;
    }
    setLoading(true);
    const res = await loginWithEmail(email, password);
    setLoading(false);
    if (!res.ok) {
      setErrorMsg(res.message || 'Gagal masuk.');
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');
    if (name.trim().length < 2) {
      setErrorMsg('Nama lengkap minimal 2 karakter.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setErrorMsg('Format email tidak valid.');
      return;
    }
    if (phone.trim().length < 8) {
      setErrorMsg('Masukkan nomor telepon yang valid (minimal 8 digit).');
      return;
    }
    if (password.length < 6) {
      setErrorMsg('Kata sandi minimal 6 karakter.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('Konfirmasi kata sandi tidak cocok.');
      return;
    }
    setLoading(true);
    const res = await registerWithEmail({ name, email, phone, password });
    setLoading(false);
    if (!res.ok) {
      setErrorMsg(res.message || 'Gagal mendaftar.');
    }
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setErrorMsg('Masukkan alamat email yang valid.');
      return;
    }
    setLoading(true);
    const res = await sendForgotPassword(email);
    setLoading(false);
    setInfoMsg(res.message);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Auth Card */}
        <div className="lg:col-span-7 border border-zinc-200 rounded-2xl p-6 sm:p-8 bg-white shadow-sm">
          <div className="flex items-center gap-1 p-1 bg-zinc-100 rounded-lg mb-6">
            {(
              [
                { id: 'login', label: 'Masuk' },
                { id: 'register', label: 'Daftar Akun' },
                { id: 'forgot', label: 'Lupa Sandi' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTab(item.id);
                  setErrorMsg('');
                  setInfoMsg('');
                }}
                className={`flex-1 py-2 text-xs sm:text-sm font-semibold rounded-md transition-colors cursor-pointer ${
                  tab === item.id
                    ? 'bg-white text-zinc-950 shadow-sm'
                    : 'text-zinc-600 hover:text-zinc-950'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {errorMsg && (
            <div className="mb-5 p-3.5 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-700 leading-relaxed">
              {errorMsg}
            </div>
          )}

          {infoMsg && (
            <div className="mb-5 p-3.5 bg-blue-50 border border-blue-200 rounded-lg text-xs text-blue-700 leading-relaxed">
              {infoMsg}
            </div>
          )}

          {tab === 'login' && (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <h1 className="font-display text-2xl font-extrabold text-zinc-950">
                  Masuk ke BLANJUY
                </h1>
                <p className="text-sm text-zinc-600 mt-1">
                  Kelola pesanan, alamat pengiriman, dan wishlist Anda.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                  Alamat Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nama@email.com"
                    className="w-full pl-10 pr-4 py-2.5 text-sm border border-zinc-200 rounded-lg focus:border-blue-600 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                  Kata Sandi
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Masukkan kata sandi"
                    className="w-full pl-10 pr-4 py-2.5 text-sm border border-zinc-200 rounded-lg focus:border-blue-600 outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 bg-zinc-950 hover:bg-blue-600 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer disabled:opacity-50"
              >
                {loading ? 'Memproses...' : 'Masuk Sekarang'}
              </button>
            </form>
          )}

          {tab === 'register' && (
            <form onSubmit={handleRegister} className="space-y-4">
              <div>
                <h1 className="font-display text-2xl font-extrabold text-zinc-950">
                  Buat Akun Baru
                </h1>
                <p className="text-sm text-zinc-600 mt-1">
                  Daftar untuk menyimpan keranjang dan melacak pengiriman Anda.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                  Nama Lengkap
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Nama lengkap sesuai identitas"
                    className="w-full pl-10 pr-4 py-2.5 text-sm border border-zinc-200 rounded-lg focus:border-blue-600 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                    Email
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="nama@email.com"
                      className="w-full pl-10 pr-4 py-2.5 text-sm border border-zinc-200 rounded-lg focus:border-blue-600 outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                    Nomor Telepon
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="0812-xxxx-xxxx"
                      className="w-full pl-10 pr-4 py-2.5 text-sm border border-zinc-200 rounded-lg focus:border-blue-600 outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                    Kata Sandi
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimal 6 karakter"
                    className="w-full px-3.5 py-2.5 text-sm border border-zinc-200 rounded-lg focus:border-blue-600 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                    Konfirmasi Sandi
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Ulangi kata sandi"
                    className="w-full px-3.5 py-2.5 text-sm border border-zinc-200 rounded-lg focus:border-blue-600 outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer disabled:opacity-50"
              >
                {loading ? 'Mendaftarkan...' : 'Daftar Akun Pelanggan'}
              </button>
            </form>
          )}

          {tab === 'forgot' && (
            <form onSubmit={handleForgot} className="space-y-4">
              <div>
                <h1 className="font-display text-2xl font-extrabold text-zinc-950">
                  Atur Ulang Kata Sandi
                </h1>
                <p className="text-sm text-zinc-600 mt-1">
                  Masukkan alamat email terdaftar untuk menerima tautan pemulihan.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                  Alamat Email
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@email.com"
                  className="w-full px-3.5 py-2.5 text-sm border border-zinc-200 rounded-lg focus:border-blue-600 outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 bg-zinc-950 hover:bg-blue-600 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
              >
                Kirim Tautan Pemulihan
              </button>
            </form>
          )}

          {/* Google OAuth Divider */}
          <div className="my-6 flex items-center gap-3">
            <div className="h-px bg-zinc-200 flex-1" />
            <span className="text-xs text-zinc-400 font-medium">atau lanjutkan dengan</span>
            <div className="h-px bg-zinc-200 flex-1" />
          </div>

          <button
            type="button"
            onClick={() => void signInWithGoogle()}
            className="w-full py-3 px-4 border border-zinc-300 hover:border-zinc-950 bg-white text-zinc-900 text-sm font-semibold rounded-lg transition-colors flex items-center justify-center gap-2.5 cursor-pointer"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
              />
            </svg>
            Masuk dengan Google (Firebase Cloud)
          </button>
        </div>

        {/* Side Panel: Role Info & Quick Demo Mode */}
        <div className="lg:col-span-5 space-y-5">
          <div className="border border-zinc-200 rounded-2xl p-6 bg-zinc-50">
            <div className="flex items-center gap-2.5 mb-3">
              <Shield className="w-5 h-5 text-blue-600" />
              <h2 className="font-display text-base font-bold text-zinc-950">
                Akses Cepat Mode Demo
              </h2>
            </div>
            <p className="text-xs text-zinc-600 leading-relaxed mb-5">
              Ingin langsung menguji alur belanja pelanggan atau meninjau fitur lengkap Admin
              Dashboard tanpa mendaftar ulang? Gunakan akun demo berikut.
            </p>

            <div className="space-y-3">
              <button
                type="button"
                onClick={() => loginDemoUser('customer')}
                className="w-full p-3.5 bg-white border border-zinc-200 hover:border-blue-600 rounded-xl text-left flex items-center justify-between gap-3 transition-colors cursor-pointer"
              >
                <div>
                  <p className="text-sm font-bold text-zinc-950">Masuk sebagai Pelanggan</p>
                  <p className="text-xs text-zinc-500">Nadia Kusuma · Checkout, Profil, Lacak Pesanan</p>
                </div>
                <ArrowRight className="w-4 h-4 text-blue-600 shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => loginDemoUser('admin')}
                className="w-full p-3.5 bg-zinc-950 text-white hover:bg-blue-600 rounded-xl text-left flex items-center justify-between gap-3 transition-colors cursor-pointer"
              >
                <div>
                  <p className="text-sm font-bold">Masuk sebagai Admin Toko</p>
                  <p className="text-xs text-zinc-400">Akses penuh Dashboard Admin, Produk & Laporan</p>
                </div>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>
            </div>
          </div>

          <div className="border border-zinc-200 rounded-2xl p-5 bg-white text-xs text-zinc-600 leading-relaxed space-y-2">
            <p className="font-bold text-zinc-950">Catatan Autentikasi Firebase</p>
            <p>
              Login Google terhubung langsung ke Firebase Authentication dan Cloud Firestore. Jika
              Anda ingin mengaktifkan login Email/Password secara native di Firebase, aktifkan
              provider <strong>Email/Password</strong> pada menu <em>Authentication → Sign-in method</em> di Firebase Console.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
