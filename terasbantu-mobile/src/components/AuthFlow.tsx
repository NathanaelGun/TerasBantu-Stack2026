import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  BatteryCharging,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  Handshake,
  Info,
  KeyRound,
  Lock,
  Mail,
  ShieldCheck,
  User,
  Users,
  X,
} from 'lucide-react';
import { UI_TEXT } from '../core/l10n';
import { triggerHaptic } from '../core/tts';
import type { AppLanguage, Profile, UserRole } from '../core/types';
import { BrandMark } from './BrandMark';

export type AuthScreenStep = 'splash' | 'login' | 'signup' | 'role' | 'verify' | 'consent';

interface AuthFlowProps {
  lang: AppLanguage;
  step: AuthScreenStep;
  profiles: Profile[];
  pendingProfile: Profile | null;
  prefillEmail?: string;
  prefillPassword?: string;
  onStepChange: (step: AuthScreenStep) => void;
  onToggleLang: (lang: AppLanguage) => void;
  onLoginSubmit: (email: string, password: string, rememberMe: boolean) => string | null;
  onGoogleLoginSelect: (profileId: string) => void;
  onCompleteSignUp: (params: {
    fullName: string;
    email: string;
    password: string;
    role: UserRole;
  }) => { error?: string; profile?: Profile };
  onAcceptConsent: (profileId: string) => void;
  onEnterRestrictedUnverified: (profileId: string) => void;
}

const AuthWaves: React.FC = () => (
  <>
    <svg
      className="auth-wave-top"
      viewBox="0 0 390 148"
      fill="none"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path
        d="M0 0H390V20C325 14 252 12 184 36C106 64 58 102 0 132V0Z"
        fill="#C6EDD7"
        fillOpacity="0.62"
      />
      <path
        d="M0 0H295C216 6 122 28 0 92V0Z"
        fill="#AEE4C6"
        fillOpacity="0.52"
      />
    </svg>
    <svg
      className="auth-wave-bottom"
      viewBox="0 0 390 128"
      fill="none"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path
        d="M128 128C202 88 296 54 390 36V128H128Z"
        fill="#C6EDD7"
        fillOpacity="0.62"
      />
      <path
        d="M214 128C276 96 334 74 390 66V128H214Z"
        fill="#AEE4C6"
        fillOpacity="0.52"
      />
    </svg>
  </>
);

const GoogleLogo: React.FC = () => (
  <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
    <path
      fill="#EA4335"
      d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
    />
    <path
      fill="#4285F4"
      d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
    />
    <path
      fill="#FBBC05"
      d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
    />
    <path
      fill="#34A853"
      d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
    />
  </svg>
);

export const AuthFlow: React.FC<AuthFlowProps> = ({
  lang,
  step,
  profiles,
  pendingProfile,
  prefillEmail,
  prefillPassword,
  onStepChange,
  onToggleLang,
  onLoginSubmit,
  onGoogleLoginSelect,
  onCompleteSignUp,
  onAcceptConsent,
  onEnterRestrictedUnverified,
}) => {
  // Login form state
  const [loginEmail, setLoginEmail] = useState(prefillEmail ?? '');
  const [loginPassword, setLoginPassword] = useState(prefillPassword ?? '');
  const [showLoginPw, setShowLoginPw] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [loginError, setLoginError] = useState<string | null>(null);

  // Sign up form state
  const [signName, setSignName] = useState('');
  const [signEmail, setSignEmail] = useState('');
  const [signPassword, setSignPassword] = useState('');
  const [signConfirm, setSignConfirm] = useState('');
  const [showSignPw, setShowSignPw] = useState(false);
  const [showSignConfirm, setShowSignConfirm] = useState(false);
  const [signError, setSignError] = useState<string | null>(null);

  // Role selection (1D)
  const [selectedRoleCard, setSelectedRoleCard] = useState<'warga' | 'relawan' | 'rt'>('warga');
  const [wargaSubRole, setWargaSubRole] = useState<'resident' | 'caregiver'>('resident');

  // Helper sheets
  const [showAccountsSheet, setShowAccountsSheet] = useState(false);
  const [showGoogleSheet, setShowGoogleSheet] = useState(false);
  const [consentChecked, setConsentChecked] = useState(false);

  // Sync external prefill from Demo Studio side panel
  useEffect(() => {
    if (prefillEmail !== undefined) {
      setLoginEmail(prefillEmail);
      setLoginError(null);
    }
  }, [prefillEmail]);

  useEffect(() => {
    if (prefillPassword !== undefined) {
      setLoginPassword(prefillPassword);
      setLoginError(null);
    }
  }, [prefillPassword]);

  // Auto-advance 1A Splash Screen after 1.7s
  useEffect(() => {
    if (step !== 'splash') return;
    const t = window.setTimeout(() => onStepChange('login'), 1750);
    return () => window.clearTimeout(t);
  }, [step, onStepChange]);

  // =========================================================
  // 1A. SPLASH SCREEN
  // =========================================================
  if (step === 'splash') {
    return (
      <div
        className="auth-splash"
        role="button"
        tabIndex={0}
        onClick={() => onStepChange('login')}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') onStepChange('login');
        }}
      >
        {/* Subtle organic translucent emerald waves */}
        <svg
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}
          viewBox="0 0 390 820"
          fill="none"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d="M0 0H390V170C275 185 180 250 110 340C46 422 18 468 0 510V0Z"
            fill="#FFFFFF"
            fillOpacity="0.08"
          />
          <path
            d="M390 320C320 440 218 522 108 588C54 620 20 658 0 695V820H390V320Z"
            fill="#073E26"
            fillOpacity="0.22"
          />
          <circle cx="330" cy="640" r="170" fill="#2AD182" fillOpacity="0.1" />
        </svg>

        <div style={{ position: 'relative', zIndex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <BrandMark size={86} variant="white" />
          <div className="auth-splash-wordmark">TerasBantu</div>
          <div className="auth-splash-tagline">
            {lang === 'id'
              ? 'Bantuan sederhana, untuk warga sekitar.'
              : 'Simple, trusted help for neighbors nearby.'}
          </div>
        </div>

        <div className="auth-splash-indicator" aria-hidden="true">
          <div className="auth-splash-indicator-bar" />
        </div>
      </div>
    );
  }

  // =========================================================
  // UU PDP CONSENT SHEET (shown after first login / resident signup)
  // =========================================================
  if (step === 'consent' && pendingProfile) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
        <div className="civic-header civic-header--flat">
          <div className="civic-top-row">
            <div className="brand-pill">
              <BrandMark size={22} />
              <span>TerasBantu</span>
            </div>
            <div className="lang-switch">
              <button
                type="button"
                className={lang === 'id' ? 'active' : ''}
                onClick={() => onToggleLang('id')}
              >
                ID
              </button>
              <button
                type="button"
                className={lang === 'en' ? 'active' : ''}
                onClick={() => onToggleLang('en')}
              >
                EN
              </button>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: 13,
                background: 'rgba(255,255,255,0.18)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <ShieldCheck size={22} color="#E6F4EE" />
            </div>
            <div>
              <h1 className="hero-greeting" style={{ fontSize: 18.5 }}>
                {UI_TEXT.consentTitle[lang]}
              </h1>
              <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.86)' }}>
                {pendingProfile.full_name} · {pendingProfile.email}
              </div>
            </div>
          </div>
        </div>

        <div className="phone-scroll">
          <div className="page-body">
            <p style={{ margin: 0, fontSize: 14, lineHeight: 1.45, color: '#4B5E57' }}>
              {UI_TEXT.consentSubtitle[lang]}
            </p>
            <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
              {[
                UI_TEXT.consentPoint1[lang],
                UI_TEXT.consentPoint2[lang],
                UI_TEXT.consentPoint3[lang],
              ].map((pt, idx) => (
                <div key={idx} style={{ display: 'flex', gap: 9, alignItems: 'flex-start' }}>
                  <CheckCircle2 size={18} color="#116D43" style={{ flexShrink: 0, marginTop: 2 }} />
                  <span style={{ fontSize: 13.5, lineHeight: 1.4, color: '#14221D' }}>{pt}</span>
                </div>
              ))}
            </div>
            <div className="banner banner--amber">
              <BatteryCharging size={19} style={{ flexShrink: 0, marginTop: 2 }} />
              <div>
                <div style={{ fontWeight: 700 }}>{UI_TEXT.batteryTipTitle[lang]}</div>
                <div>{UI_TEXT.batteryTipBody[lang]}</div>
              </div>
            </div>
            <label
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 10,
                padding: '11px 13px',
                borderRadius: 14,
                background: consentChecked ? '#E6F4EE' : '#FFFFFF',
                border: `1.5px solid ${consentChecked ? '#116D43' : '#D5DBD7'}`,
                cursor: 'pointer',
              }}
            >
              <input
                type="checkbox"
                checked={consentChecked}
                onChange={(e) => setConsentChecked(e.target.checked)}
                style={{ width: 19, height: 19, accentColor: '#116D43', marginTop: 1 }}
              />
              <span style={{ fontSize: 13.5, fontWeight: 600, color: '#14221D', lineHeight: 1.35 }}>
                {UI_TEXT.consentCheckbox[lang]}
              </span>
            </label>
            <button
              type="button"
              className="auth-btn-pill"
              disabled={!consentChecked}
              onClick={() => {
                triggerHaptic(18);
                onAcceptConsent(pendingProfile.id);
              }}
            >
              <ShieldCheck size={19} />
              {UI_TEXT.consentAcceptBtn[lang]}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================
  // 1E. VERIFIKASI AKUN
  // =========================================================
  if (step === 'verify') {
    return (
      <div className="auth-surface">
        <AuthWaves />
        <div className="auth-inner" style={{ justifyContent: 'space-between' }}>
          <div>
            {/* Top Bar */}
            <div style={{ display: 'flex', alignItems: 'center', position: 'relative', height: 40 }}>
              <button
                type="button"
                className="auth-back-btn"
                aria-label="Kembali"
                onClick={() => onStepChange('login')}
              >
                <ArrowLeft size={22} />
              </button>
              <div
                style={{
                  position: 'absolute',
                  left: '50%',
                  transform: 'translateX(-50%)',
                  fontSize: 17,
                  fontWeight: 700,
                  color: '#14221D',
                }}
              >
                {lang === 'id' ? 'Verifikasi Akun' : 'Account Verification'}
              </div>
            </div>

            {/* Center Verification State */}
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                textAlign: 'center',
                marginTop: 52,
              }}
            >
              <div
                style={{
                  width: 82,
                  height: 82,
                  borderRadius: '50%',
                  border: '4.5px solid #116D43',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: 26,
                  background: '#FFFFFF',
                }}
              >
                <Clock size={42} color="#116D43" strokeWidth={2.4} />
              </div>

              <h1 className="auth-heading" style={{ fontSize: 22, maxWidth: 260, lineHeight: 1.28 }}>
                {lang === 'id'
                  ? 'Akun Anda sedang diverifikasi'
                  : 'Your account is being verified'}
              </h1>

              <p className="auth-sub" style={{ maxWidth: 270, marginTop: 12, fontSize: 14 }}>
                {lang === 'id'
                  ? 'Tim kami akan memverifikasi akun Anda dalam 1–2 hari kerja.'
                  : 'Your RT 07 officer will verify your account in person within 1–2 business days.'}
              </p>

              {pendingProfile && (
                <div
                  style={{
                    marginTop: 12,
                    fontSize: 12.5,
                    fontWeight: 600,
                    color: '#116D43',
                    background: '#F2FAF5',
                    border: '1px solid #C6E5D4',
                    padding: '5px 12px',
                    borderRadius: 99,
                  }}
                >
                  {pendingProfile.full_name} · {pendingProfile.email}
                </div>
              )}

              {/* Soft Mint Info Box matching 1E mockup */}
              <div
                style={{
                  marginTop: 26,
                  width: '100%',
                  background: '#E5F4EC',
                  borderRadius: 15,
                  padding: '13px 15px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 11,
                  textAlign: 'left',
                }}
              >
                <div
                  style={{
                    width: 24,
                    height: 24,
                    borderRadius: '50%',
                    background: '#116D43',
                    color: '#FFFFFF',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <Info size={14} strokeWidth={2.6} />
                </div>
                <span style={{ fontSize: 13, lineHeight: 1.4, color: '#1F3B2F', fontWeight: 500 }}>
                  {lang === 'id'
                    ? 'Anda akan mendapatkan notifikasi setelah proses selesai.'
                    : 'You will receive a notification once verification is complete.'}
                </span>
              </div>
            </div>
          </div>

          {/* Bottom Actions */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, paddingBottom: 8 }}>
            <button
              type="button"
              className="auth-btn-outline-pill"
              onClick={() => {
                triggerHaptic(12);
                onStepChange('login');
              }}
            >
              {lang === 'id' ? 'Kembali ke Beranda' : 'Back to Home'}
            </button>

            {pendingProfile && pendingProfile.role === 'volunteer' && (
              <button
                type="button"
                onClick={() => onEnterRestrictedUnverified(pendingProfile.id)}
                style={{
                  border: 'none',
                  background: 'transparent',
                  color: '#4B5E57',
                  fontSize: 12,
                  fontWeight: 600,
                  padding: '4px',
                  cursor: 'pointer',
                  textDecoration: 'underline',
                }}
              >
                {lang === 'id'
                  ? 'Lihat tampilan Relawan terbatas (tes blokir RLS)'
                  : 'Preview restricted Volunteer view (RLS block test)'}
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // =========================================================
  // 1D. PEMILIHAN ROLE
  // =========================================================
  if (step === 'role') {
    const handleContinueRole = () => {
      triggerHaptic(18);
      const resolvedRole: UserRole =
        selectedRoleCard === 'warga'
          ? wargaSubRole
          : selectedRoleCard === 'relawan'
            ? 'volunteer'
            : 'rt_officer';

      const outcome = onCompleteSignUp({
        fullName: signName,
        email: signEmail,
        password: signPassword,
        role: resolvedRole,
      });

      if (outcome.error) {
        setSignError(outcome.error);
        onStepChange('signup');
      }
    };

    const roleCards: Array<{
      key: 'warga' | 'relawan' | 'rt';
      title: string;
      desc: string;
      icon: React.ReactNode;
    }> = [
      {
        key: 'warga',
        title: lang === 'id' ? 'Warga / Pendamping' : 'Resident / Caregiver',
        desc:
          lang === 'id'
            ? 'Ajukan bantuan atau bantu tetangga sekitar.'
            : 'Submit daily errands for yourself or an older relative.',
        icon: <Users size={26} color="#116D43" strokeWidth={2.1} />,
      },
      {
        key: 'relawan',
        title: lang === 'id' ? 'Relawan' : 'Volunteer',
        desc:
          lang === 'id'
            ? 'Bantu warga dengan menjalankan tugas.'
            : 'Help nearby neighbors by claiming open errands.',
        icon: <Handshake size={26} color="#116D43" strokeWidth={2.1} />,
      },
      {
        key: 'rt',
        title: lang === 'id' ? 'Pengurus RT' : 'RT Officer',
        desc:
          lang === 'id'
            ? 'Kelola dan pantau permintaan bantuan.'
            : 'Verify volunteers and oversee escalated requests.',
        icon: <ShieldCheck size={26} color="#116D43" strokeWidth={2.1} />,
      },
    ];

    return (
      <div className="auth-surface">
        <AuthWaves />
        <div className="auth-inner" style={{ justifyContent: 'space-between' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 40 }}>
              <button
                type="button"
                className="auth-back-btn"
                aria-label="Kembali"
                onClick={() => onStepChange('signup')}
              >
                <ArrowLeft size={22} />
              </button>
              <div style={{ fontSize: 12, fontWeight: 600, color: '#116D43' }}>
                {signName ? `${signName}` : ''}
              </div>
            </div>

            <div style={{ marginTop: 12, marginBottom: 24 }}>
              <h1 className="auth-heading">
                {lang === 'id' ? 'Pilih Peran Anda' : 'Choose Your Role'}
              </h1>
              <p className="auth-sub" style={{ maxWidth: 260, margin: '8px auto 0' }}>
                {lang === 'id'
                  ? 'Akun Anda akan digunakan sesuai peran yang dipilih.'
                  : 'Your account experience will match the role you select.'}
              </p>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>
              {roleCards.map((card) => {
                const isSelected = selectedRoleCard === card.key;
                return (
                  <div key={card.key}>
                    <button
                      type="button"
                      className={`auth-role-card ${isSelected ? 'auth-role-card--selected' : ''}`}
                      onClick={() => {
                        triggerHaptic(10);
                        setSelectedRoleCard(card.key);
                      }}
                    >
                      <div
                        style={{
                          width: 44,
                          height: 44,
                          borderRadius: 13,
                          background: isSelected ? '#E2F4EA' : '#F2F6F4',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                        }}
                      >
                        {card.icon}
                      </div>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: 15.5, fontWeight: 700, color: '#14221D' }}>
                          {card.title}
                        </div>
                        <div style={{ fontSize: 12.5, color: '#52635D', marginTop: 3, lineHeight: 1.35 }}>
                          {card.desc}
                        </div>
                      </div>
                      <div className={`auth-radio ${isSelected ? 'auth-radio--selected' : ''}`}>
                        {isSelected && <div className="auth-radio-dot" />}
                      </div>
                    </button>

                    {/* Optional quick sub-toggle only when Warga / Pendamping is selected */}
                    {card.key === 'warga' && isSelected && (
                      <div
                        style={{
                          marginTop: 7,
                          padding: '6px 10px',
                          background: '#F5FAF7',
                          borderRadius: 12,
                          border: '1px solid #D9EDE2',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 6,
                        }}
                      >
                        <span style={{ fontSize: 11.5, color: '#4B5E57', fontWeight: 600 }}>
                          {lang === 'id' ? 'Daftar sebagai:' : 'Register as:'}
                        </span>
                        <div style={{ display: 'flex', gap: 5 }}>
                          <button
                            type="button"
                            onClick={() => setWargaSubRole('resident')}
                            style={{
                              border: 'none',
                              borderRadius: 99,
                              padding: '4px 10px',
                              fontSize: 11.5,
                              fontWeight: 700,
                              cursor: 'pointer',
                              background: wargaSubRole === 'resident' ? '#116D43' : '#E5EFEA',
                              color: wargaSubRole === 'resident' ? '#FFFFFF' : '#4B5E57',
                            }}
                          >
                            {lang === 'id' ? 'Warga' : 'Resident'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setWargaSubRole('caregiver')}
                            style={{
                              border: 'none',
                              borderRadius: 99,
                              padding: '4px 10px',
                              fontSize: 11.5,
                              fontWeight: 700,
                              cursor: 'pointer',
                              background: wargaSubRole === 'caregiver' ? '#116D43' : '#E5EFEA',
                              color: wargaSubRole === 'caregiver' ? '#FFFFFF' : '#4B5E57',
                            }}
                          >
                            {lang === 'id' ? 'Pendamping' : 'Caregiver'}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div style={{ paddingTop: 20, paddingBottom: 8 }}>
            <button type="button" className="auth-btn-pill" onClick={handleContinueRole}>
              {lang === 'id' ? 'Lanjutkan' : 'Continue'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================
  // 1C. SIGN UP ("Daftar Akun")
  // =========================================================
  if (step === 'signup') {
    const handleProceedToRole = (e: React.FormEvent) => {
      e.preventDefault();
      if (signName.trim().length < 2) {
        setSignError(
          lang === 'id'
            ? 'Masukkan nama lengkap minimal 2 huruf.'
            : 'Please enter your full name.'
        );
        return;
      }
      if (!signEmail.trim().includes('@')) {
        setSignError(
          lang === 'id' ? 'Masukkan alamat email yang valid.' : 'Please enter a valid email.'
        );
        return;
      }
      if (profiles.some((p) => p.email.toLowerCase() === signEmail.trim().toLowerCase())) {
        setSignError(
          lang === 'id'
            ? 'Email sudah terdaftar di database sementara. Silakan masuk.'
            : 'Email is already registered. Please sign in.'
        );
        return;
      }
      if (signPassword.length < 4) {
        setSignError(
          lang === 'id'
            ? 'Kata sandi minimal 4 karakter.'
            : 'Password must be at least 4 characters.'
        );
        return;
      }
      if (signPassword !== signConfirm) {
        setSignError(
          lang === 'id'
            ? 'Konfirmasi kata sandi tidak cocok.'
            : 'Password confirmation does not match.'
        );
        return;
      }
      setSignError(null);
      triggerHaptic(14);
      onStepChange('role');
    };

    return (
      <div className="auth-surface">
        <AuthWaves />
        <div className="auth-inner">
          <div className="auth-logo-stack" style={{ marginTop: 10, marginBottom: 14 }}>
            <BrandMark size={52} variant="emerald" />
            <div className="auth-wordmark">TerasBantu</div>
          </div>

          <h1 className="auth-heading">{lang === 'id' ? 'Daftar Akun' : 'Create Account'}</h1>
          <p className="auth-sub" style={{ maxWidth: 260, margin: '6px auto 18px' }}>
            {lang === 'id'
              ? 'Buat akun untuk mulai membantu dan berbagi di lingkungan Anda.'
              : 'Create an account to start requesting or offering local help.'}
          </p>

          <form onSubmit={handleProceedToRole} style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
            <div className="auth-input-wrap">
              <span className="auth-input-icon">
                <User size={18} />
              </span>
              <input
                type="text"
                className="auth-input"
                placeholder={lang === 'id' ? 'Nama lengkap' : 'Full name'}
                value={signName}
                onChange={(e) => {
                  setSignName(e.target.value);
                  setSignError(null);
                }}
              />
            </div>

            <div className="auth-input-wrap">
              <span className="auth-input-icon">
                <Mail size={18} />
              </span>
              <input
                type="email"
                className="auth-input"
                placeholder="Email"
                value={signEmail}
                onChange={(e) => {
                  setSignEmail(e.target.value);
                  setSignError(null);
                }}
              />
            </div>

            <div className="auth-input-wrap">
              <span className="auth-input-icon">
                <Lock size={18} />
              </span>
              <input
                type={showSignPw ? 'text' : 'password'}
                className="auth-input"
                placeholder={lang === 'id' ? 'Kata sandi' : 'Password'}
                value={signPassword}
                onChange={(e) => {
                  setSignPassword(e.target.value);
                  setSignError(null);
                }}
              />
              <button
                type="button"
                className="auth-input-eye"
                aria-label="Toggle password"
                onClick={() => setShowSignPw((v) => !v)}
              >
                {showSignPw ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>

            <div className="auth-input-wrap">
              <span className="auth-input-icon">
                <Lock size={18} />
              </span>
              <input
                type={showSignConfirm ? 'text' : 'password'}
                className="auth-input"
                placeholder={lang === 'id' ? 'Konfirmasi kata sandi' : 'Confirm password'}
                value={signConfirm}
                onChange={(e) => {
                  setSignConfirm(e.target.value);
                  setSignError(null);
                }}
              />
              <button
                type="button"
                className="auth-input-eye"
                aria-label="Toggle confirm password"
                onClick={() => setShowSignConfirm((v) => !v)}
              >
                {showSignConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>

            {signError && (
              <div className="banner banner--orange" style={{ padding: '9px 11px', fontSize: 12.5 }}>
                {signError}
              </div>
            )}

            <button type="submit" className="auth-btn-pill" style={{ marginTop: 8 }}>
              {lang === 'id' ? 'Daftar' : 'Sign Up'}
            </button>
          </form>

          <div style={{ marginTop: 18, textAlign: 'center', fontSize: 13.5, color: '#52635D' }}>
            {lang === 'id' ? 'Sudah punya akun?' : 'Already have an account?'}{' '}
            <button
              type="button"
              onClick={() => {
                setSignError(null);
                onStepChange('login');
              }}
              style={{
                border: 'none',
                background: 'transparent',
                color: '#116D43',
                fontWeight: 700,
                fontSize: 13.5,
                cursor: 'pointer',
                padding: 0,
              }}
            >
              {lang === 'id' ? 'Masuk' : 'Sign In'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================
  // 1B. LOGIN ("Masuk")
  // =========================================================
  const handleLoginFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    triggerHaptic(14);
    const err = onLoginSubmit(loginEmail, loginPassword, rememberMe);
    if (err) {
      setLoginError(err);
    } else {
      setLoginError(null);
    }
  };

  return (
    <div className="auth-surface">
      <AuthWaves />
      <div className="auth-inner">
        {/* Top subtle ID|EN switcher */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: -8 }}>
          <div
            style={{
              display: 'inline-flex',
              background: 'rgba(17, 109, 67, 0.1)',
              padding: 2,
              borderRadius: 99,
            }}
          >
            <button
              type="button"
              onClick={() => onToggleLang('id')}
              style={{
                border: 'none',
                borderRadius: 99,
                padding: '3px 8px',
                fontSize: 11,
                fontWeight: 700,
                cursor: 'pointer',
                background: lang === 'id' ? '#116D43' : 'transparent',
                color: lang === 'id' ? '#FFFFFF' : '#116D43',
              }}
            >
              ID
            </button>
            <button
              type="button"
              onClick={() => onToggleLang('en')}
              style={{
                border: 'none',
                borderRadius: 99,
                padding: '3px 8px',
                fontSize: 11,
                fontWeight: 700,
                cursor: 'pointer',
                background: lang === 'en' ? '#116D43' : 'transparent',
                color: lang === 'en' ? '#FFFFFF' : '#116D43',
              }}
            >
              EN
            </button>
          </div>
        </div>

        <div className="auth-logo-stack" style={{ marginTop: 12, marginBottom: 16 }}>
          <BrandMark size={54} variant="emerald" />
          <div className="auth-wordmark">TerasBantu</div>
        </div>

        <h1 className="auth-heading">{lang === 'id' ? 'Masuk' : 'Sign In'}</h1>
        <p className="auth-sub" style={{ marginBottom: 20 }}>
          {lang === 'id'
            ? 'Lanjutkan untuk mengakses akun Anda'
            : 'Continue to access your account'}
        </p>

        <form onSubmit={handleLoginFormSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="auth-input-wrap">
            <span className="auth-input-icon">
              <Mail size={18} />
            </span>
            <input
              type="email"
              className="auth-input"
              placeholder="Email"
              value={loginEmail}
              onChange={(e) => {
                setLoginEmail(e.target.value);
                setLoginError(null);
              }}
            />
          </div>

          <div className="auth-input-wrap">
            <span className="auth-input-icon">
              <Lock size={18} />
            </span>
            <input
              type={showLoginPw ? 'text' : 'password'}
              className="auth-input"
              placeholder={lang === 'id' ? 'Kata sandi' : 'Password'}
              value={loginPassword}
              onChange={(e) => {
                setLoginPassword(e.target.value);
                setLoginError(null);
              }}
            />
            <button
              type="button"
              className="auth-input-eye"
              aria-label="Toggle password visibility"
              onClick={() => setShowLoginPw((v) => !v)}
            >
              {showLoginPw ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              fontSize: 13,
              marginTop: 1,
              marginBottom: 4,
            }}
          >
            <label
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 7,
                color: '#344740',
                cursor: 'pointer',
              }}
            >
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                style={{ width: 16, height: 16, accentColor: '#116D43' }}
              />
              <span>{lang === 'id' ? 'Ingat saya' : 'Remember me'}</span>
            </label>

            <button
              type="button"
              onClick={() => setShowAccountsSheet(true)}
              style={{
                border: 'none',
                background: 'transparent',
                color: '#116D43',
                fontWeight: 600,
                fontSize: 13,
                cursor: 'pointer',
                padding: 0,
              }}
            >
              {lang === 'id' ? 'Lupa kata sandi?' : 'Forgot password?'}
            </button>
          </div>

          {loginError && (
            <div className="banner banner--orange" style={{ padding: '9px 11px', fontSize: 12.5 }}>
              {loginError}
            </div>
          )}

          <button type="submit" className="auth-btn-pill">
            {lang === 'id' ? 'Masuk' : 'Sign In'}
          </button>
        </form>

        <div className="auth-divider">{lang === 'id' ? 'atau' : 'or'}</div>

        <button
          type="button"
          className="auth-btn-google"
          onClick={() => {
            triggerHaptic(12);
            setShowGoogleSheet(true);
          }}
        >
          <GoogleLogo />
          <span>{lang === 'id' ? 'Masuk dengan Google' : 'Sign in with Google'}</span>
        </button>

        <div style={{ marginTop: 18, textAlign: 'center', fontSize: 13.5, color: '#52635D' }}>
          {lang === 'id' ? 'Belum punya akun?' : "Don't have an account?"}{' '}
          <button
            type="button"
            onClick={() => {
              setLoginError(null);
              onStepChange('signup');
            }}
            style={{
              border: 'none',
              background: 'transparent',
              color: '#116D43',
              fontWeight: 700,
              fontSize: 13.5,
              cursor: 'pointer',
              padding: 0,
            }}
          >
            {lang === 'id' ? 'Daftar' : 'Sign Up'}
          </button>
        </div>

        {/* Discreet helper pill to view/fill temporary database accounts right inside the phone */}
        <div style={{ marginTop: 'auto', paddingTop: 14, textAlign: 'center' }}>
          <button
            type="button"
            onClick={() => setShowAccountsSheet(true)}
            style={{
              border: '1px solid #C6E5D4',
              background: '#F2FAF5',
              color: '#116D43',
              borderRadius: 99,
              padding: '6px 13px',
              fontSize: 11.5,
              fontWeight: 700,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              cursor: 'pointer',
            }}
          >
            <KeyRound size={13} />
            {lang === 'id'
              ? `Akun Database Sementara (${profiles.length} peran)`
              : `Temp Auth Database (${profiles.length} accounts)`}
          </button>
        </div>
      </div>

      {/* Sheet: Temporary Database Accounts (Auto-Fill Email & Password) */}
      {showAccountsSheet && (
        <div
          className="sheet-backdrop"
          onClick={() => setShowAccountsSheet(false)}
          role="dialog"
          aria-modal="true"
        >
          <div className="sheet-panel" onClick={(e) => e.stopPropagation()}>
            <div className="sheet-handle" />
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <div style={{ fontSize: 16, fontWeight: 700, color: '#14221D' }}>
                {lang === 'id' ? 'Database Akun Sementara' : 'Temporary Auth Database'}
              </div>
              <button
                type="button"
                onClick={() => setShowAccountsSheet(false)}
                style={{
                  border: 'none',
                  background: '#F1F5F2',
                  width: 30,
                  height: 30,
                  borderRadius: 99,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <X size={16} />
              </button>
            </div>
            <p style={{ margin: '0 0 10px', fontSize: 12.5, color: '#4B5E57' }}>
              {lang === 'id'
                ? 'Ketuk akun di bawah untuk mengisi Email & Kata sandi ke form Masuk secara otomatis:'
                : 'Tap any account below to auto-fill Email & Password into the Sign In form:'}
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
              {profiles.map((acc) => (
                <button
                  key={acc.id}
                  type="button"
                  onClick={() => {
                    setLoginEmail(acc.email);
                    setLoginPassword(acc.password);
                    setLoginError(null);
                    setShowAccountsSheet(false);
                    triggerHaptic(10);
                  }}
                  style={{
                    border: '1px solid #E2EBE6',
                    background: '#FFFFFF',
                    borderRadius: 13,
                    padding: '9px 11px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                    textAlign: 'left',
                    cursor: 'pointer',
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 13.5, fontWeight: 700, color: '#14221D' }}>
                      {acc.full_name}
                    </div>
                    <div style={{ fontSize: 11.5, color: '#4B5E57' }}>
                      {lang === 'id' ? acc.role_badge_id : acc.role_badge_en}
                    </div>
                    <div style={{ fontSize: 11, color: '#116D43', fontFamily: 'monospace', marginTop: 2 }}>
                      {acc.email} · pw: {acc.password}
                    </div>
                  </div>
                  <span className="pill pill--emerald" style={{ fontSize: 10.5 }}>
                    {lang === 'id' ? 'Isi Form' : 'Fill'}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Sheet: Google Account Chooser */}
      {showGoogleSheet && (
        <div
          className="sheet-backdrop"
          onClick={() => setShowGoogleSheet(false)}
          role="dialog"
          aria-modal="true"
        >
          <div className="sheet-panel" onClick={(e) => e.stopPropagation()}>
            <div className="sheet-handle" />
            <div style={{ display: 'flex', alignItems: 'center', gap: 9, marginBottom: 10 }}>
              <GoogleLogo />
              <div>
                <div style={{ fontSize: 15.5, fontWeight: 700 }}>
                  {lang === 'id' ? 'Pilih akun Google (Demo)' : 'Choose a Google account (Demo)'}
                </div>
                <div style={{ fontSize: 12, color: '#4B5E57' }}>
                  {lang === 'id' ? 'Lanjutkan ke TerasBantu' : 'Continue to TerasBantu'}
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
              {profiles.slice(0, 7).map((acc) => (
                <button
                  key={acc.id}
                  type="button"
                  onClick={() => {
                    setShowGoogleSheet(false);
                    triggerHaptic(14);
                    onGoogleLoginSelect(acc.id);
                  }}
                  style={{
                    border: '1px solid #E5ECE8',
                    background: '#FFFFFF',
                    borderRadius: 13,
                    padding: '9px 11px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    textAlign: 'left',
                    cursor: 'pointer',
                  }}
                >
                  <div
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: '50%',
                      background: '#E6F4EE',
                      color: '#116D43',
                      fontWeight: 700,
                      fontSize: 13,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    {acc.full_name[0]}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13.5, fontWeight: 700, color: '#14221D' }}>
                      {acc.full_name}
                    </div>
                    <div style={{ fontSize: 11.5, color: '#4B5E57' }}>
                      {acc.email} · {lang === 'id' ? acc.role_badge_id : acc.role_badge_en}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
