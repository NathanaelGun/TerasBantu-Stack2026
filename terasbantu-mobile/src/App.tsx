import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Battery, Signal, Wifi } from 'lucide-react';
import { AuthFlow, type AuthScreenStep } from './components/AuthFlow';
import { DemoSidePanel, type ViewportPreset } from './components/DemoSidePanel';
import { PushBanner } from './components/PushBanner';
import { RoleSwitcherSheet } from './components/RoleSwitcherSheet';
import {
  getProfile,
  rpcAcceptConsent,
  rpcAuthenticateUser,
  rpcCancelTask,
  rpcClaimTask,
  rpcConfirmTask,
  rpcCreateTask,
  rpcDisputeTask,
  rpcMarkDelivered,
  rpcRegisterUser,
  rpcReleaseTask,
  rpcRequestDataDeletion,
  rpcRtAssignOrHandle,
  rpcRtLinkCaregiver,
  rpcRtSuspendVolunteer,
  rpcRtUpdateCashCap,
  rpcRtVerifyVolunteer,
  rpcRunScheduledMaintenance,
  rpcSimulateConcurrentClaim,
} from './core/engine';
import { createInitialSeedDatabase, DEMO_IDS } from './core/seed';
import type {
  AppLanguage,
  DemoDatabase,
  ErrandType,
  Profile,
  PushAlert,
  Task,
  TimeWindowType,
  UserRole,
} from './core/types';
import { RequesterScreen } from './screens/RequesterScreen';
import { RtOfficerScreen } from './screens/RtOfficerScreen';
import { VolunteerScreen } from './screens/VolunteerScreen';

const STORAGE_KEY = 'terasbantu_temp_auth_db_v2';

function loadInitialDb(): DemoDatabase {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as DemoDatabase;
      if (
        parsed &&
        Array.isArray(parsed.profiles) &&
        parsed.profiles.every((p) => typeof p.password === 'string') &&
        Array.isArray(parsed.tasks)
      ) {
        return parsed;
      }
    }
  } catch {
    // fall through to fresh seed
  }
  return createInitialSeedDatabase();
}

function getInitialDemoProfileId(): string | null {
  try {
    const param = new URLSearchParams(window.location.search).get('demo')?.toLowerCase();
    if (param === 'sari') return DEMO_IDS.residentSari;
    if (param === 'andi') return DEMO_IDS.caregiverAndi;
    if (param === 'rina') return DEMO_IDS.volunteerRina;
    if (param === 'budi') return DEMO_IDS.volunteerBudi;
    if (param === 'hendra') return DEMO_IDS.rtOfficer;
  } catch {
    // ignore URL parsing issues
  }
  return null;
}

function getInitialLanguage(): AppLanguage {
  try {
    const param = new URLSearchParams(window.location.search).get('lang')?.toLowerCase();
    if (param === 'en') return 'en';
    if (param === 'id') return 'id';
  } catch {
    // ignore URL parsing issues
  }
  return 'id';
}

export const App: React.FC = () => {
  const [db, setDb] = useState<DemoDatabase>(() => loadInitialDb());
  const [lang, setLang] = useState<AppLanguage>(() => getInitialLanguage());

  // Start on 1A Splash Screen -> transitions smoothly to 1B Login (or optional ?demo=sari direct preview)
  const [currentProfileId, setCurrentProfileId] = useState<string | null>(() =>
    getInitialDemoProfileId()
  );
  const [authStep, setAuthStep] = useState<AuthScreenStep>('splash');
  const [pendingProfileId, setPendingProfileId] = useState<string | null>(null);
  const [prefillCreds, setPrefillCreds] = useState<{ email?: string; password?: string }>({});

  const [showRoleDrawer, setShowRoleDrawer] = useState(false);
  const [viewportPreset, setViewportPreset] = useState<ViewportPreset>('360x800');
  const [flagSecureActive, setFlagSecureActive] = useState(false);
  const [activeAlert, setActiveAlert] = useState<PushAlert | null>(null);
  const [lastScenarioLog, setLastScenarioLog] = useState<string | null>(null);
  const alertTimerRef = useRef<number | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch {
      // ignore storage quota errors
    }
  }, [db]);

  const showAlert = useCallback((alert?: PushAlert) => {
    if (!alert) return;
    if (alertTimerRef.current) {
      window.clearTimeout(alertTimerRef.current);
    }
    setActiveAlert(alert);
    alertTimerRef.current = window.setTimeout(() => {
      setActiveAlert(null);
      alertTimerRef.current = null;
    }, 5600);
  }, []);

  const currentProfile = useMemo(
    () => getProfile(db, currentProfileId) ?? null,
    [db, currentProfileId]
  );

  const pendingProfile = useMemo(
    () => getProfile(db, pendingProfileId) ?? null,
    [db, pendingProfileId]
  );

  const enterAuthenticatedProfile = useCallback(
    (profile: Profile, bypassUnverifiedScreen = false) => {
      setFlagSecureActive(false);
      // Unverified volunteers or pending RT officers land on 1E Verifikasi Akun unless explicitly previewing restricted RLS screen
      if (
        !bypassUnverifiedScreen &&
        (profile.role === 'volunteer' || profile.role === 'rt_officer') &&
        profile.verified_by === null
      ) {
        setCurrentProfileId(null);
        setPendingProfileId(profile.id);
        setAuthStep('verify');
        setLastScenarioLog(
          lang === 'id'
            ? `${profile.full_name} masuk layar 1E (menunggu verifikasi RT 07).`
            : `${profile.full_name} routed to 1E (awaiting RT 07 verification).`
        );
        return;
      }

      if (!profile.consent_accepted_at) {
        setCurrentProfileId(null);
        setPendingProfileId(profile.id);
        setAuthStep('consent');
        return;
      }

      setPendingProfileId(null);
      setCurrentProfileId(profile.id);
      setLastScenarioLog(
        lang === 'id'
          ? `Berhasil masuk sebagai ${profile.full_name} (${profile.role}).`
          : `Signed in as ${profile.full_name} (${profile.role}).`
      );
    },
    [lang]
  );

  const handleLoginSubmit = (
    email: string,
    password: string,
    _rememberMe: boolean
  ): string | null => {
    const auth = rpcAuthenticateUser(db, email, password);
    if (!auth.ok || !auth.data) {
      return lang === 'id'
        ? auth.error_id ?? 'Gagal masuk.'
        : auth.error_en ?? 'Sign in failed.';
    }
    enterAuthenticatedProfile(auth.data, false);
    return null;
  };

  const handleGoogleLoginSelect = (profileId: string) => {
    const profile = getProfile(db, profileId);
    if (!profile) return;
    enterAuthenticatedProfile(profile, false);
  };

  const handleCompleteSignUp = (params: {
    fullName: string;
    email: string;
    password: string;
    role: UserRole;
  }): { error?: string; profile?: Profile } => {
    const outcome = rpcRegisterUser(db, params);
    if (!outcome.result.ok || !outcome.result.data) {
      return {
        error:
          lang === 'id'
            ? outcome.result.error_id ?? 'Gagal mendaftar.'
            : outcome.result.error_en ?? 'Registration failed.',
      };
    }

    const newProfile = outcome.result.data;
    setDb(outcome.db);
    setPendingProfileId(newProfile.id);

    if (newProfile.role === 'volunteer' || newProfile.role === 'rt_officer') {
      setAuthStep('verify');
      setLastScenarioLog(
        lang === 'id'
          ? `Akun ${newProfile.email} tersimpan di DB sementara -> 1E Verifikasi Akun.`
          : `Account ${newProfile.email} saved to temp DB -> 1E Verification.`
      );
    } else {
      setAuthStep('consent');
      setLastScenarioLog(
        lang === 'id'
          ? `Akun ${newProfile.email} tersimpan di DB sementara -> Persetujuan UU PDP.`
          : `Account ${newProfile.email} saved to temp DB -> UU PDP Consent.`
      );
    }

    return { profile: newProfile };
  };

  const handleSelectPersonaDirect = (profileId: string) => {
    const target = getProfile(db, profileId);
    if (!target) return;
    enterAuthenticatedProfile(target, false);
  };

  const handleAcceptConsent = (profileId: string) => {
    setDb((prev) => rpcAcceptConsent(prev, profileId));
    setPendingProfileId(null);
    setCurrentProfileId(profileId);
  };

  const handleFillCredentials = (email: string, password: string) => {
    setFlagSecureActive(false);
    setCurrentProfileId(null);
    setPendingProfileId(null);
    setPrefillCreds({ email, password });
    setAuthStep('login');
    setLastScenarioLog(
      lang === 'id'
        ? `Form 1B diisi dengan ${email} / ${password}. Klik tombol "Masuk".`
        : `Filled 1B Login form with ${email} / ${password}. Tap "Sign In".`
    );
  };

  const handleJumpAuthScreen = (step: AuthScreenStep) => {
    setFlagSecureActive(false);
    setCurrentProfileId(null);
    if (step === 'verify' && !pendingProfileId) {
      setPendingProfileId(DEMO_IDS.volunteerDimas);
    }
    setAuthStep(step);
  };

  const handleCreateTask = (params: {
    residentId: string;
    errandType: ErrandType;
    timeWindow: TimeWindowType;
    windowStartAt?: string | null;
    note?: string | null;
  }): Task | null => {
    if (!currentProfile) return null;
    const outcome = rpcCreateTask(db, {
      callerId: currentProfile.id,
      residentId: params.residentId,
      errandType: params.errandType,
      timeWindow: params.timeWindow,
      windowStartAt: params.windowStartAt,
      note: params.note,
      lang,
    });
    if (!outcome.result.ok) {
      setLastScenarioLog(
        lang === 'id' ? outcome.result.error_id ?? null : outcome.result.error_en ?? null
      );
      return null;
    }
    setDb(outcome.db);
    showAlert(outcome.result.alert);
    setLastScenarioLog(
      lang === 'id'
        ? `create_task() sukses (${params.errandType}). Escalate timer diset otomatis.`
        : `create_task() succeeded (${params.errandType}). Escalate timer computed deterministically.`
    );
    return outcome.result.data ?? null;
  };

  const handleClaimTask = (taskId: string): boolean => {
    if (!currentProfile) return false;
    const outcome = rpcClaimTask(db, {
      callerId: currentProfile.id,
      taskId,
      lang,
    });
    if (!outcome.result.ok) {
      setLastScenarioLog(
        lang === 'id' ? outcome.result.error_id ?? null : outcome.result.error_en ?? null
      );
      return false;
    }
    setDb(outcome.db);
    showAlert(outcome.result.alert);
    setLastScenarioLog(
      lang === 'id'
        ? `claim_task() atomik berhasil untuk ${currentProfile.full_name}. PII terbuka & FLAG_SECURE aktif.`
        : `Atomic claim_task() succeeded for ${currentProfile.full_name}. PII unlocked & FLAG_SECURE active.`
    );
    return true;
  };

  const handleReleaseTask = (taskId: string) => {
    if (!currentProfile) return;
    const outcome = rpcReleaseTask(db, {
      callerId: currentProfile.id,
      taskId,
      lang,
    });
    if (!outcome.result.ok) return;
    setDb(outcome.db);
    showAlert(outcome.result.alert);
    setLastScenarioLog(
      lang === 'id'
        ? `release_task() selesai — akses resident_private langsung dicabut (0 rows).`
        : `release_task() completed — resident_private access immediately revoked (0 rows).`
    );
  };

  const handleMarkDelivered = (params: {
    taskId: string;
    cashReceivedIdr: number;
    changeReturnedIdr: number;
    receiptPath?: string | null;
    receiptPreviewDataUrl?: string | null;
  }): string | null => {
    if (!currentProfile) return 'Not authenticated';
    const outcome = rpcMarkDelivered(db, {
      callerId: currentProfile.id,
      ...params,
      lang,
    });
    if (!outcome.result.ok) {
      return lang === 'id'
        ? outcome.result.error_id ?? 'Gagal menyimpan pengantaran'
        : outcome.result.error_en ?? 'Failed to log delivery';
    }
    setDb(outcome.db);
    showAlert(outcome.result.alert);
    setLastScenarioLog(
      lang === 'id'
        ? `mark_delivered() tercatat. Akses alamat relawan dicabut & warga diminta konfirmasi.`
        : `mark_delivered() logged. Volunteer address access revoked & confirmation alert sent.`
    );
    return null;
  };

  const handleConfirmTask = (taskId: string, rtResolutionNote?: string) => {
    if (!currentProfile) return;
    const outcome = rpcConfirmTask(db, {
      callerId: currentProfile.id,
      taskId,
      rtResolutionNote,
      lang,
    });
    if (!outcome.result.ok) return;
    setDb(outcome.db);
    showAlert(outcome.result.alert);
    setLastScenarioLog(
      lang === 'id'
        ? `confirm_task() selesai — tugas ditutup & dicatat di task_events.`
        : `confirm_task() complete — task closed & appended to task_events.`
    );
  };

  const handleDisputeTask = (taskId: string, reasonCode: string) => {
    if (!currentProfile) return;
    const outcome = rpcDisputeTask(db, {
      callerId: currentProfile.id,
      taskId,
      reasonCode,
      lang,
    });
    if (!outcome.result.ok) return;
    setDb(outcome.db);
    showAlert(outcome.result.alert);
    setLastScenarioLog(
      lang === 'id'
        ? `dispute_task() mengirim tugas ke antrean Tinjauan Pak Hendra (RT 07).`
        : `dispute_task() routed task to Pak Hendra's RT 07 review queue.`
    );
  };

  const handleCancelTask = (taskId: string) => {
    if (!currentProfile) return;
    const outcome = rpcCancelTask(db, { callerId: currentProfile.id, taskId });
    if (!outcome.result.ok) return;
    setDb(outcome.db);
    setLastScenarioLog(
      lang === 'id' ? 'Permintaan dibatalkan sebelum diambil relawan.' : 'Open request cancelled.'
    );
  };

  const handleRtAssignOrHandle = (taskId: string, assigneeId: string) => {
    if (!currentProfile) return;
    const outcome = rpcRtAssignOrHandle(db, {
      callerId: currentProfile.id,
      taskId,
      assigneeId,
      lang,
    });
    if (!outcome.result.ok) return;
    setDb(outcome.db);
    showAlert(outcome.result.alert);
    const assigned = getProfile(outcome.db, assigneeId);
    setLastScenarioLog(
      lang === 'id'
        ? `rt_assign_or_handle_task() menugaskan ${assigned?.full_name ?? 'relawan'} sebagai pemilik tunggal.`
        : `rt_assign_or_handle_task() assigned ${assigned?.full_name ?? 'volunteer'} as single owner.`
    );
  };

  const handleRunMaintenance = (advanceMinutes: number) => {
    const maint = rpcRunScheduledMaintenance(db, advanceMinutes, lang);
    setDb(maint.db);
    if (maint.alerts[0]) {
      showAlert(maint.alerts[0]);
    }
    setLastScenarioLog(
      lang === 'id'
        ? `pg_cron (+${advanceMinutes >= 60 ? `${Math.round(advanceMinutes / 60)} jam` : `${advanceMinutes} mnt`}): ${maint.escalatedCount} dieskalasi ke RT, ${maint.reviewCount} masuk tinjauan 24 jam.`
        : `pg_cron (+${advanceMinutes >= 60 ? `${Math.round(advanceMinutes / 60)}h` : `${advanceMinutes}m`}): ${maint.escalatedCount} escalated to RT, ${maint.reviewCount} moved to 24h review.`
    );
  };

  const handleRunRaceTest = (specificTaskId?: string) => {
    const target = specificTaskId
      ? db.tasks.find((t) => t.id === specificTaskId && t.status === 'open')
      : db.tasks.find((t) => t.status === 'open');
    if (!target) {
      setLastScenarioLog(
        lang === 'id'
          ? 'Tidak ada tugas berstatus Terbuka. Kirim permintaan baru sebagai Ibu Sari/Andi dulu.'
          : 'No open tasks available. Submit a new request as Ibu Sari or Andi first.'
      );
      return;
    }
    const firstVol =
      currentProfile?.role === 'volunteer' && currentProfile.verified_by && !currentProfile.is_suspended
        ? currentProfile.id
        : DEMO_IDS.volunteerBudi;
    const secondVol =
      firstVol === DEMO_IDS.volunteerBudi ? DEMO_IDS.volunteerRina : DEMO_IDS.volunteerBudi;

    const race = rpcSimulateConcurrentClaim(db, {
      taskId: target.id,
      firstVolunteerId: firstVol,
      secondVolunteerId: secondVol,
      lang,
    });
    setDb(race.db);
    if (race.winnerResult.alert) {
      showAlert(race.winnerResult.alert);
    }
    const winnerName = getProfile(race.db, race.winnerId)?.full_name ?? 'Winner';
    const loserName = getProfile(race.db, race.loserId)?.full_name ?? 'Loser';
    setLastScenarioLog(
      lang === 'id'
        ? `Uji T05 Atomic Lock: ${winnerName} MENANG (1 pemilik) · ${loserName} ditolak bersih (ALREADY_CLAIMED).`
        : `T05 Atomic Lock Test: ${winnerName} WON (single owner) · ${loserName} cleanly rejected (ALREADY_CLAIMED).`
    );
  };

  const handleResetDemo = () => {
    const fresh = createInitialSeedDatabase();
    setDb(fresh);
    setActiveAlert(null);
    setFlagSecureActive(false);
    setCurrentProfileId(null);
    setPendingProfileId(null);
    setPrefillCreds({});
    setAuthStep('splash');
    setLastScenarioLog(
      lang === 'id'
        ? 'Database sementara RT 07 / RW 04 dikembalikan ke kondisi awal.'
        : 'Temporary RT 07 / RW 04 database reset to initial seed.'
    );
  };

  const isLightAuthBar =
    !currentProfile &&
    (authStep === 'login' || authStep === 'signup' || authStep === 'role' || authStep === 'verify');

  const statusBarVariant = flagSecureActive
    ? 'dark'
    : isLightAuthBar
      ? 'light'
      : 'emerald';

  return (
    <main className="workspace-stage">
      {/* Interactive Mobile Frame */}
      <div className={`phone-bezel phone-bezel--${viewportPreset}`}>
        <div className="phone-screen">
          {/* System Status Bar */}
          <div
            className={`android-status-bar android-status-bar--${statusBarVariant}`}
            style={
              flagSecureActive
                ? { background: '#14221D', color: '#E6F4EE' }
                : currentProfile
                  ? { background: '#FDEAEA', color: '#16231E' }
                  : authStep === 'splash'
                    ? { background: '#1A8D58', color: '#FFFFFF' }
                    : isLightAuthBar
                      ? { background: '#D4F2E1', color: '#14221D' }
                      : undefined
            }
          >
            <span>9:41</span>
            <div className="phone-camera-dot" aria-hidden="true" />
            <div className="android-status-icons" aria-hidden="true">
              <Signal size={13} />
              <Wifi size={13} />
              <Battery size={14} />
            </div>
          </div>

          {/* Zero-PII Push Toast Overlay */}
          <PushBanner
            alert={activeAlert}
            lang={lang}
            onDismiss={() => setActiveAlert(null)}
          />

          {/* Main App Viewport */}
          <div className="phone-content">
            {!currentProfile ? (
              <AuthFlow
                lang={lang}
                step={authStep}
                profiles={db.profiles}
                pendingProfile={pendingProfile}
                prefillEmail={prefillCreds.email}
                prefillPassword={prefillCreds.password}
                onStepChange={setAuthStep}
                onToggleLang={setLang}
                onLoginSubmit={handleLoginSubmit}
                onGoogleLoginSelect={handleGoogleLoginSelect}
                onCompleteSignUp={handleCompleteSignUp}
                onAcceptConsent={handleAcceptConsent}
                onEnterRestrictedUnverified={(id) => {
                  const prof = getProfile(db, id);
                  if (prof) enterAuthenticatedProfile(prof, true);
                }}
              />
            ) : currentProfile.role === 'volunteer' ? (
              <VolunteerScreen
                key={currentProfile.id}
                db={db}
                caller={currentProfile}
                lang={lang}
                onToggleLang={setLang}
                onOpenRoleDrawer={() => setShowRoleDrawer(true)}
                onClaimTask={handleClaimTask}
                onReleaseTask={handleReleaseTask}
                onMarkDelivered={handleMarkDelivered}
                onSimulateRace={handleRunRaceTest}
                onFlagSecureChange={setFlagSecureActive}
              />
            ) : currentProfile.role === 'rt_officer' ? (
              <RtOfficerScreen
                key={currentProfile.id}
                db={db}
                caller={currentProfile}
                lang={lang}
                onToggleLang={setLang}
                onOpenRoleDrawer={() => setShowRoleDrawer(true)}
                onAssignOrHandle={handleRtAssignOrHandle}
                onResolveReview={(taskId, note) => handleConfirmTask(taskId, note)}
                onMarkDelivered={handleMarkDelivered}
                onVerifyVolunteer={(volId, verified) => {
                  setDb((prev) => rpcRtVerifyVolunteer(prev, currentProfile.id, volId, verified));
                  setLastScenarioLog(
                    lang === 'id'
                      ? `Status verifikasi tatap muka relawan diperbarui.`
                      : `In-person volunteer verification updated.`
                  );
                }}
                onSuspendVolunteer={(volId, suspended) => {
                  setDb((prev) => rpcRtSuspendVolunteer(prev, currentProfile.id, volId, suspended));
                }}
                onLinkCaregiver={(resId, cgId) => {
                  setDb((prev) => rpcRtLinkCaregiver(prev, currentProfile.id, resId, cgId));
                }}
                onUpdateCashCap={(newCap) => {
                  setDb((prev) => rpcRtUpdateCashCap(prev, currentProfile.id, newCap));
                }}
                onCreateAssistedTask={handleCreateTask}
                onConfirmTask={(taskId) => handleConfirmTask(taskId)}
                onDisputeTask={handleDisputeTask}
                onCancelTask={handleCancelTask}
                onRequestDeletion={() =>
                  setDb((prev) => rpcRequestDataDeletion(prev, currentProfile.id))
                }
              />
            ) : (
              <RequesterScreen
                key={currentProfile.id}
                db={db}
                caller={currentProfile}
                lang={lang}
                onToggleLang={setLang}
                onOpenRoleDrawer={() => setShowRoleDrawer(true)}
                onCreateTask={handleCreateTask}
                onConfirmTask={(taskId) => handleConfirmTask(taskId)}
                onDisputeTask={handleDisputeTask}
                onCancelTask={handleCancelTask}
                onRequestDeletion={() =>
                  setDb((prev) => rpcRequestDataDeletion(prev, currentProfile.id))
                }
              />
            )}

            {/* Mobile/In-App Role Switcher Drawer */}
            <RoleSwitcherSheet
              open={showRoleDrawer}
              lang={lang}
              profiles={db.profiles}
              currentProfileId={currentProfileId}
              onClose={() => setShowRoleDrawer(false)}
              onSwitchRole={handleSelectPersonaDirect}
              onTriggerMaintenance={handleRunMaintenance}
              onResetDemo={handleResetDemo}
              onSignOut={() => {
                setFlagSecureActive(false);
                setCurrentProfileId(null);
                setPendingProfileId(null);
                setAuthStep('login');
              }}
            />
          </div>

          {/* System Navigation Pill */}
          <div
            className="android-nav-bar"
            style={
              !currentProfile && authStep === 'splash'
                ? { background: '#0C5C38' }
                : { background: '#FFFFFF' }
            }
          >
            <div
              className="android-nav-pill"
              style={
                !currentProfile && authStep === 'splash'
                  ? { background: 'rgba(255,255,255,0.45)' }
                  : undefined
              }
            />
          </div>
        </div>
      </div>

      {/* Desktop Companion Studio (Auth Preview + Temp Auth DB + RLS Inspector) */}
      <DemoSidePanel
        db={db}
        lang={lang}
        currentProfile={currentProfile}
        authStep={authStep}
        viewportPreset={viewportPreset}
        flagSecureActive={flagSecureActive}
        lastScenarioLog={lastScenarioLog}
        onToggleLang={setLang}
        onChangeViewport={setViewportPreset}
        onSelectPersona={handleSelectPersonaDirect}
        onFillCredentials={handleFillCredentials}
        onJumpAuthScreen={handleJumpAuthScreen}
        onRunMaintenance={handleRunMaintenance}
        onRunRaceTest={() => handleRunRaceTest()}
        onResetDemo={handleResetDemo}
        onShowAuthScreen={() => {
          setFlagSecureActive(false);
          setCurrentProfileId(null);
          setPendingProfileId(null);
          setAuthStep('login');
        }}
      />
    </main>
  );
};

export default App;
