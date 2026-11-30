import React from 'react';
import {
  Clock,
  Database,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  LogOut,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Zap,
} from 'lucide-react';
import { queryOpenTasksPublic, queryResidentPrivate, queryVisibleTasks } from '../core/engine';
import type { AppLanguage, DemoDatabase, Profile } from '../core/types';
import type { AuthScreenStep } from './AuthFlow';
import { BrandMark } from './BrandMark';

export type ViewportPreset = '360x800' | '360x740' | '390x844';

interface DemoSidePanelProps {
  db: DemoDatabase;
  lang: AppLanguage;
  currentProfile: Profile | null;
  authStep: AuthScreenStep;
  viewportPreset: ViewportPreset;
  flagSecureActive: boolean;
  lastScenarioLog: string | null;
  onToggleLang: (lang: AppLanguage) => void;
  onChangeViewport: (preset: ViewportPreset) => void;
  onSelectPersona: (profileId: string) => void;
  onFillCredentials: (email: string, password: string) => void;
  onJumpAuthScreen: (step: AuthScreenStep) => void;
  onRunMaintenance: (minutes: number) => void;
  onRunRaceTest: () => void;
  onResetDemo: () => void;
  onShowAuthScreen: () => void;
}

const AUTH_PREVIEW_STEPS: Array<{ step: AuthScreenStep; labelId: string; labelEn: string }> = [
  { step: 'splash', labelId: '1A Splash', labelEn: '1A Splash' },
  { step: 'login', labelId: '1B Masuk', labelEn: '1B Login' },
  { step: 'signup', labelId: '1C Daftar', labelEn: '1C Sign Up' },
  { step: 'role', labelId: '1D Peran', labelEn: '1D Role' },
  { step: 'verify', labelId: '1E Verifikasi', labelEn: '1E Verify' },
];

export const DemoSidePanel: React.FC<DemoSidePanelProps> = ({
  db,
  lang,
  currentProfile,
  authStep,
  viewportPreset,
  flagSecureActive,
  lastScenarioLog,
  onToggleLang,
  onChangeViewport,
  onSelectPersona,
  onFillCredentials,
  onJumpAuthScreen,
  onRunMaintenance,
  onRunRaceTest,
  onResetDemo,
  onShowAuthScreen,
}) => {
  const openTasksCount = db.tasks.filter((t) => t.status === 'open').length;

  const rlsSnapshot = React.useMemo(() => {
    if (!currentProfile) return null;
    const piiVisibleCount = db.resident_private.filter(
      (r) => queryResidentPrivate(db, currentProfile.id, r.resident_id) !== null
    ).length;
    const directTasksCount = queryVisibleTasks(db, currentProfile.id).length;
    const publicFeedCount = queryOpenTasksPublic(db, currentProfile.id).length;
    return { piiVisibleCount, directTasksCount, publicFeedCount };
  }, [db, currentProfile]);

  return (
    <aside className="desktop-side-panel" aria-label="Demo Control Studio">
      {/* Header */}
      <div
        style={{
          padding: '15px 17px 13px',
          borderBottom: '1px solid #E6E4DD',
          background: 'linear-gradient(135deg, #F1F5F2 0%, #FFFFFF 100%)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
            <BrandMark size={30} />
            <div>
              <div style={{ fontSize: 15.5, fontWeight: 700, color: '#14221D' }}>
                TerasBantu Studio
              </div>
              <div style={{ fontSize: 11.5, color: '#4B5E57' }}>
                STACK 2026 · Team <code style={{ fontWeight: 700 }}>larpathon</code>
              </div>
            </div>
          </div>

          <div
            style={{
              display: 'inline-flex',
              background: '#E6ECE8',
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
                padding: '4px 9px',
                fontSize: 11.5,
                fontWeight: 700,
                cursor: 'pointer',
                background: lang === 'id' ? '#116D43' : 'transparent',
                color: lang === 'id' ? '#FFFFFF' : '#4B5E57',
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
                padding: '4px 9px',
                fontSize: 11.5,
                fontWeight: 700,
                cursor: 'pointer',
                background: lang === 'en' ? '#116D43' : 'transparent',
                color: lang === 'en' ? '#FFFFFF' : '#4B5E57',
              }}
            >
              EN
            </button>
          </div>
        </div>

        <div style={{ marginTop: 8, display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <span className="offline-ribbon">
            <Sparkles size={11} />
            {lang === 'id' ? 'Database Sementara (localStorage)' : 'Temp Local Database'}
          </span>
          <span className="pill pill--emerald" style={{ fontSize: 10.5 }}>
            {lang === 'id' ? 'Zero AI · 100% Deterministik' : 'Zero AI · Deterministic'}
          </span>
        </div>
      </div>

      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '13px 15px 18px',
          display: 'flex',
          flexDirection: 'column',
          gap: 13,
        }}
      >
        {/* Viewport Size Switcher (Android 360x800, 360x740, 390x844) */}
        <div>
          <div
            style={{
              fontSize: 11.5,
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.04em',
              color: '#4B5E57',
              marginBottom: 7,
              display: 'flex',
              alignItems: 'center',
              gap: 5,
            }}
          >
            <Smartphone size={13} color="#116D43" />
            {lang === 'id' ? 'Ukuran Layar Ponsel (dp)' : 'Mobile Viewport Preset (dp)'}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 5 }}>
            {(['360x800', '360x740', '390x844'] as ViewportPreset[]).map((preset) => {
              const active = viewportPreset === preset;
              return (
                <button
                  key={preset}
                  type="button"
                  onClick={() => onChangeViewport(preset)}
                  style={{
                    border: `1px solid ${active ? '#0F5C43' : '#D9E3DD'}`,
                    background: active ? '#0F5C43' : '#FFFFFF',
                    color: active ? '#FFFFFF' : '#26332D',
                    borderRadius: 10,
                    padding: '5px 6px',
                    fontSize: 11.5,
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {preset}
                </button>
              );
            })}
          </div>
        </div>

        {/* Quick Preview 1A - 1E Auth Screens */}
        <div>
          <div
            style={{
              fontSize: 11.5,
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.04em',
              color: '#4B5E57',
              marginBottom: 7,
              display: 'flex',
              alignItems: 'center',
              gap: 5,
            }}
          >
            <KeyRound size={13} color="#116D43" />
            {lang === 'id' ? 'Alur Layar Auth (1A – 1E)' : 'Auth Flow Screens (1A – 1E)'}
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
            {AUTH_PREVIEW_STEPS.map((item) => {
              const active = !currentProfile && authStep === item.step;
              return (
                <button
                  key={item.step}
                  type="button"
                  onClick={() => onJumpAuthScreen(item.step)}
                  style={{
                    border: `1px solid ${active ? '#116D43' : '#D9E3DD'}`,
                    background: active ? '#116D43' : '#FFFFFF',
                    color: active ? '#FFFFFF' : '#14221D',
                    borderRadius: 99,
                    padding: '4px 10px',
                    fontSize: 11.5,
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {lang === 'id' ? item.labelId : item.labelEn}
                </button>
              );
            })}
          </div>
        </div>

        {/* Temporary Database Accounts (All Roles with Email & Password) */}
        <div>
          <div
            style={{
              fontSize: 11.5,
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.04em',
              color: '#4B5E57',
              marginBottom: 7,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <Database size={13} color="#116D43" />
              {lang === 'id' ? 'Database Akun Sementara' : 'Temporary Auth Accounts'}
            </span>
            <span style={{ fontSize: 10.5, color: '#116D43', fontWeight: 700 }}>
              pw: 123456
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {db.profiles.map((p) => {
              const isSelected = currentProfile?.id === p.id;
              return (
                <div
                  key={p.id}
                  style={{
                    border: `1.5px solid ${isSelected ? '#116D43' : '#E6E4DD'}`,
                    background: isSelected ? '#E6F4EE' : '#FFFFFF',
                    borderRadius: 12,
                    padding: '8px 10px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                  }}
                >
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div
                      style={{
                        fontSize: 13,
                        fontWeight: 700,
                        color: '#14221D',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 5,
                      }}
                    >
                      <span>{p.full_name}</span>
                      {p.role === 'volunteer' && !p.verified_by && (
                        <span className="pill pill--amber" style={{ fontSize: 9.5, padding: '1px 6px' }}>
                          1E
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: 11, color: '#4B5E57' }}>
                      {lang === 'id' ? p.role_badge_id : p.role_badge_en}
                    </div>
                    <div
                      style={{
                        fontSize: 10.5,
                        fontFamily: 'monospace',
                        color: '#116D43',
                        marginTop: 2,
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {p.email} · {p.password}
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: 5, flexShrink: 0 }}>
                    <button
                      type="button"
                      onClick={() => onFillCredentials(p.email, p.password)}
                      style={{
                        border: '1px solid #C6DDD1',
                        background: '#F5FAF7',
                        color: '#116D43',
                        borderRadius: 8,
                        padding: '5px 8px',
                        fontSize: 11,
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                      title={lang === 'id' ? 'Isi ke form 1B Login' : 'Fill into 1B Login form'}
                    >
                      {lang === 'id' ? 'Isi' : 'Fill'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectPersona(p.id)}
                      style={{
                        border: 'none',
                        background: isSelected ? '#0B4633' : '#116D43',
                        color: '#FFFFFF',
                        borderRadius: 8,
                        padding: '5px 9px',
                        fontSize: 11,
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      {isSelected
                        ? lang === 'id'
                          ? 'Aktif'
                          : 'Active'
                        : lang === 'id'
                          ? 'Masuk'
                          : 'Open'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Deterministic Scenario Triggers */}
        <div>
          <div
            style={{
              fontSize: 11.5,
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.04em',
              color: '#4B5E57',
              marginBottom: 7,
              display: 'flex',
              alignItems: 'center',
              gap: 5,
            }}
          >
            <Zap size={13} color="#D97706" />
            {lang === 'id' ? 'Uji Invarian & Timer Eskalasi' : 'Test Invariants & Timers'}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
            <button
              type="button"
              onClick={onRunRaceTest}
              disabled={openTasksCount === 0}
              className="btn-secondary btn-compact"
              style={{ justifyContent: 'flex-start', fontSize: 12, padding: '7px 10px' }}
            >
              <Zap size={14} />
              <span>
                {lang === 'id'
                  ? `Klaim Bersamaan T05 (Budi vs Rina · ${openTasksCount} terbuka)`
                  : `Concurrent Race T05 (Budi vs Rina · ${openTasksCount} open)`}
              </span>
            </button>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 7 }}>
              <button
                type="button"
                onClick={() => onRunMaintenance(20)}
                className="btn-muted-outline btn-compact"
                style={{ fontSize: 11.5, background: '#FFFFFF' }}
              >
                <Clock size={13} />
                {lang === 'id' ? 'Majukan +20 mnt' : 'Advance +20m'}
              </button>
              <button
                type="button"
                onClick={() => onRunMaintenance(60 * 25)}
                className="btn-muted-outline btn-compact"
                style={{ fontSize: 11.5, background: '#FFFFFF' }}
              >
                <Clock size={13} />
                {lang === 'id' ? 'Majukan +25 jam' : 'Advance +25h'}
              </button>
            </div>
          </div>

          {lastScenarioLog && (
            <div
              className="banner banner--emerald"
              style={{ marginTop: 8, padding: '8px 10px', fontSize: 11.5 }}
            >
              <ShieldCheck size={14} style={{ flexShrink: 0, marginTop: 1 }} />
              <span>{lastScenarioLog}</span>
            </div>
          )}
        </div>

        {/* Live RLS & Privacy Inspector */}
        <div
          style={{
            background: '#14221D',
            color: '#E6F4EE',
            borderRadius: 15,
            padding: 12,
            fontSize: 11.5,
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: 7,
            }}
          >
            <span style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 5 }}>
              <Lock size={13} color="#6EE7B7" />
              {lang === 'id' ? 'Inspektor Privasi & RLS Live' : 'Live RLS Inspector'}
            </span>
            <span
              style={{
                padding: '2px 7px',
                borderRadius: 99,
                fontSize: 10,
                fontWeight: 700,
                background: flagSecureActive ? '#0F5C43' : 'rgba(255,255,255,0.12)',
                color: flagSecureActive ? '#6EE7B7' : '#CBD5D0',
              }}
            >
              FLAG_SECURE: {flagSecureActive ? 'ON' : 'OFF'}
            </span>
          </div>

          {rlsSnapshot && currentProfile ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4, color: '#D1FAE5' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#9CA3AF' }}>auth.uid() role:</span>
                <code>
                  {currentProfile.role} (RT {currentProfile.rt_number}/RW {currentProfile.rw_number})
                </code>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#9CA3AF' }}>resident_private rows:</span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontWeight: 700 }}>
                  {rlsSnapshot.piiVisibleCount > 0 ? (
                    <Eye size={12} color="#FDE68A" />
                  ) : (
                    <EyeOff size={12} color="#6EE7B7" />
                  )}
                  {rlsSnapshot.piiVisibleCount} / {db.resident_private.length}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#9CA3AF' }}>open_tasks_public:</span>
                <strong>{rlsSnapshot.publicFeedCount} (0 PII cols)</strong>
              </div>
            </div>
          ) : (
            <div style={{ color: '#9CA3AF' }}>
              {lang === 'id'
                ? 'Sedang di layar autentikasi (belum ada sesi aktif).'
                : 'On authentication screen (no active session).'}
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          <button
            type="button"
            className="btn-muted-outline btn-compact"
            style={{ fontSize: 12, background: '#FFFFFF' }}
            onClick={onShowAuthScreen}
          >
            <LogOut size={13} />
            {lang === 'id' ? 'Keluar / Login' : 'Sign Out'}
          </button>
          <button
            type="button"
            className="btn-muted-outline btn-compact"
            style={{ fontSize: 12, background: '#FFFFFF' }}
            onClick={onResetDemo}
          >
            <RotateCcw size={13} />
            {lang === 'id' ? 'Reset DB Demo' : 'Reset Temp DB'}
          </button>
        </div>
      </div>
    </aside>
  );
};
