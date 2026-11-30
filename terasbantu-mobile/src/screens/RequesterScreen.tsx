import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Check,
  CheckCircle2,
  ChevronRight,
  ClipboardList,
  Clock,
  Copy,
  FilePenLine,
  Home,
  Loader2,
  MessageCircle,
  Phone,
  Receipt,
  ShieldCheck,
  ShieldOff,
  Trash2,
  User,
  UserCheck,
  Volume2,
  X,
} from 'lucide-react';
import { CategoryGlyph } from '../components/CategoryGlyph';
import { EmergencyTopBar } from '../components/EmergencyTopBar';
import {
  getEffectiveNowMs,
  getProfile,
  getRtCashCap,
  queryLinkedResidentsForCaller,
  queryVisibleTasks,
} from '../core/engine';
import {
  ERRAND_COPY,
  formatIdr,
  formatRelativeMinutes,
  formatTaskTimeLabel,
  STATUS_COPY,
  TIME_WINDOW_COPY,
} from '../core/l10n';
import { speakReadBack, stopReadBack, triggerHaptic } from '../core/tts';
import type {
  AppLanguage,
  DemoDatabase,
  ErrandType,
  Profile,
  Task,
  TimeWindowType,
} from '../core/types';

interface RequesterScreenProps {
  db: DemoDatabase;
  caller: Profile;
  lang: AppLanguage;
  embeddedInRt?: boolean;
  onToggleLang: (lang: AppLanguage) => void;
  onOpenRoleDrawer: () => void;
  onCreateTask: (params: {
    residentId: string;
    errandType: ErrandType;
    timeWindow: TimeWindowType;
    windowStartAt?: string | null;
    note?: string | null;
  }) => Task | null;
  onConfirmTask: (taskId: string) => void;
  onDisputeTask: (taskId: string, reasonCode: string) => void;
  onCancelTask: (taskId: string) => void;
  onRequestDeletion: () => void;
}

const ERRAND_ORDER: ErrandType[] = ['groceries', 'pharmacy', 'small_errand', 'other'];
const TIME_SLOTS: TimeWindowType[] = ['asap', 'today_10_12', 'tomorrow_afternoon'];

export const RequesterScreen: React.FC<RequesterScreenProps> = ({
  db,
  caller,
  lang,
  embeddedInRt = false,
  onToggleLang,
  onOpenRoleDrawer,
  onCreateTask,
  onConfirmTask,
  onDisputeTask,
  onCancelTask,
  onRequestDeletion,
}) => {
  const linkedResidents = useMemo(
    () => queryLinkedResidentsForCaller(db, caller.id),
    [db, caller.id]
  );

  const [selectedResidentId, setSelectedResidentId] = useState<string>(
    linkedResidents[0]?.resident_id ?? caller.id
  );
  const [selectedErrand, setSelectedErrand] = useState<ErrandType>('groceries');
  const [selectedTime, setSelectedTime] = useState<TimeWindowType>('asap');
  const [note, setNote] = useState('');

  const [navTab, setNavTab] = useState<'request' | 'status' | 'history' | 'profile'>('request');
  const [focusedTaskId, setFocusedTaskId] = useState<string | null>(null);

  // Confirm & Listen (TTS) Sheet
  const [showConfirmSheet, setShowConfirmSheet] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Auxiliary sheets
  const [showDisputeSheet, setShowDisputeSheet] = useState(false);
  const [disputeReason, setDisputeReason] = useState('item_mismatch');
  const [showBridgeSheet, setShowBridgeSheet] = useState(false);
  const [copiedBridge, setCopiedBridge] = useState(false);
  const [showReceiptModal, setShowReceiptModal] = useState<string | null>(null);

  useEffect(() => {
    if (
      linkedResidents.length > 0 &&
      !linkedResidents.some((r) => r.resident_id === selectedResidentId)
    ) {
      setSelectedResidentId(linkedResidents[0].resident_id);
    }
  }, [linkedResidents, selectedResidentId]);

  useEffect(() => {
    if (selectedErrand === 'pharmacy' && note) setNote('');
  }, [selectedErrand, note]);

  useEffect(() => () => stopReadBack(), []);

  const currentResident =
    linkedResidents.find((r) => r.resident_id === selectedResidentId) ?? linkedResidents[0];

  const visibleTasks = useMemo(() => queryVisibleTasks(db, caller.id), [db, caller.id]);
  const activeTasks = useMemo(
    () =>
      visibleTasks.filter(
        (t) =>
          t.status === 'open' ||
          t.status === 'escalated' ||
          t.status === 'claimed' ||
          t.status === 'delivered' ||
          t.status === 'rt_review'
      ),
    [visibleTasks]
  );

  const focusedTask =
    visibleTasks.find((t) => t.id === focusedTaskId) ?? activeTasks[0] ?? visibleTasks[0] ?? null;

  const nowMs = getEffectiveNowMs(db);
  const rtCashCap = getRtCashCap(db, caller.rt_number, caller.rw_number);
  const isCaregiverOrRt = caller.role === 'caregiver' || caller.role === 'rt_officer';
  const hasDeletionRequest = db.deletion_requests.some((d) => d.requester_id === caller.id);
  const shortResidentName = currentResident
    ? currentResident.full_name.split(' ').slice(0, 2).join(' ')
    : caller.full_name;

  const triggerTtsReadBack = () => {
    const errandSpeech = ERRAND_COPY[selectedErrand].speech[lang];
    const timeSpeech = TIME_WINDOW_COPY[selectedTime].speech[lang];
    const recipient = shortResidentName;
    const pharmacyNote =
      selectedErrand === 'pharmacy'
        ? lang === 'id'
          ? ' Privasi obat aktif, catatan dan foto struk tidak disimpan.'
          : ' Medicine privacy active; notes and receipt photos are disabled.'
        : '';

    const sentence =
      lang === 'id'
        ? `Konfirmasi bantuan untuk ${recipient}: ${errandSpeech}, waktu ${timeSpeech}. Tunai langsung di pintu maksimal ${formatIdr(rtCashCap)}.${pharmacyNote}`
        : `Help request for ${recipient}: ${errandSpeech}, ${timeSpeech}. Direct cash at door up to ${formatIdr(rtCashCap)}.${pharmacyNote}`;

    speakReadBack(sentence, lang, {
      onStart: () => setIsSpeaking(true),
      onEnd: () => setIsSpeaking(false),
    });
  };

  const handleOpenConfirmAndListen = () => {
    if (!currentResident) return;
    triggerHaptic(14);
    setShowConfirmSheet(true);
    triggerTtsReadBack();
  };

  const handleToggleTts = () => {
    if (isSpeaking) {
      stopReadBack(() => setIsSpeaking(false));
    } else {
      triggerHaptic(10);
      triggerTtsReadBack();
    }
  };

  const handleConfirmSend = () => {
    if (!currentResident || isSubmitting) return;
    stopReadBack(() => setIsSpeaking(false));
    setIsSubmitting(true);
    triggerHaptic(22);

    window.setTimeout(() => {
      const created = onCreateTask({
        residentId: currentResident.resident_id,
        errandType: selectedErrand,
        timeWindow: selectedTime,
        note: selectedErrand === 'pharmacy' ? null : note.trim() || null,
      });
      setIsSubmitting(false);
      setShowConfirmSheet(false);
      if (created) {
        setNote('');
        setFocusedTaskId(created.id);
        setNavTab('status');
      }
    }, 320);
  };

  // =========================================================
  // EMBEDDED RT-ASSISTED VIEW (inside RT Officer "Bantu Warga" tab)
  // =========================================================
  if (embeddedInRt) {
    return (
      <div className="ref-sheet" style={{ marginTop: 0, borderRadius: 0, padding: '12px 16px 12px' }}>
        <div
          style={{
            background: '#EAF4ED',
            border: '1px solid #DCEFE4',
            borderRadius: 14,
            padding: '8px 11px',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <UserCheck size={17} color="#135B41" style={{ flexShrink: 0 }} />
          <select
            className="field-input"
            style={{
              minHeight: 36,
              padding: '4px 8px',
              fontSize: 13.5,
              fontWeight: 700,
              border: 'none',
              background: 'transparent',
            }}
            value={selectedResidentId}
            onChange={(e) => setSelectedResidentId(e.target.value)}
            aria-label="Pilih warga dibantu"
          >
            {linkedResidents.map((res) => (
              <option key={res.resident_id} value={res.resident_id}>
                {res.full_name} {res.has_smartphone ? '' : '(Tanpa ponsel)'}
              </option>
            ))}
          </select>
        </div>

        <div>
          <h2 className="ref-sec-title" style={{ fontSize: 15.5 }}>
            {lang === 'id' ? '1. Ketuk Jenis Bantuan' : '1. Choose Errand'}
          </h2>
          <div className="ref-cat-grid" style={{ marginTop: 7, gap: 8 }}>
            {ERRAND_ORDER.map((type) => {
              const selected = selectedErrand === type;
              const copy = ERRAND_COPY[type];
              return (
                <button
                  key={type}
                  type="button"
                  className={`ref-cat-card ref-cat-card--${type} ${
                    selected ? 'ref-cat-card--selected' : 'ref-cat-card--dimmed'
                  }`}
                  style={{ minHeight: 88, padding: '10px 11px' }}
                  aria-pressed={selected}
                  onClick={() => {
                    triggerHaptic(10);
                    setSelectedErrand(type);
                  }}
                >
                  <span className="ref-cat-orb" />
                  {selected && (
                    <span className="ref-cat-check" style={{ width: 20, height: 20, top: 8, right: 8 }}>
                      <Check size={12} strokeWidth={3} />
                    </span>
                  )}
                  <span className="ref-cat-icon">
                    <CategoryGlyph type={type} size={20} />
                  </span>
                  <div>
                    <div className="ref-cat-title" style={{ fontSize: 14.5 }}>
                      {copy.label[lang]}
                    </div>
                    <div className="ref-cat-sub" style={{ fontSize: 11 }}>
                      {copy.subtitle[lang]}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <h2 className="ref-sec-title" style={{ fontSize: 15.5 }}>
            {lang === 'id' ? '2. Pilih Waktu Bantuan' : '2. Choose Time'}
          </h2>
          <div className="ref-time-grid" style={{ marginTop: 7 }}>
            {TIME_SLOTS.map((tw) => {
              const active = selectedTime === tw;
              return (
                <button
                  key={tw}
                  type="button"
                  className={`ref-time-pill ${active ? 'ref-time-pill--active' : ''}`}
                  style={{ minHeight: 50 }}
                  onClick={() => {
                    triggerHaptic(10);
                    setSelectedTime(tw);
                  }}
                >
                  <span className="ref-time-label" style={{ fontSize: 13.5 }}>
                    {TIME_WINDOW_COPY[tw].label[lang]}
                  </span>
                  <span className="ref-time-sub">{TIME_WINDOW_COPY[tw].sublabel[lang]}</span>
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          className="ref-cta-btn"
          style={{ minHeight: 48, fontSize: 15 }}
          onClick={handleOpenConfirmAndListen}
        >
          <span>
            {lang === 'id'
              ? `Kirim Bantuan untuk ${shortResidentName}`
              : `Submit for ${shortResidentName}`}
          </span>
          <ArrowRight size={17} />
        </button>

        {/* Confirm & TTS Sheet for RT Assisted */}
        {showConfirmSheet && (
          <div
            className="sheet-backdrop"
            onClick={() => {
              stopReadBack(() => setIsSpeaking(false));
              setShowConfirmSheet(false);
            }}
            role="dialog"
            aria-modal="true"
          >
            <div className="sheet-panel" onClick={(e) => e.stopPropagation()}>
              <div className="sheet-handle" />
              <div style={{ fontSize: 17, fontWeight: 700, marginBottom: 10 }}>
                {lang === 'id' ? 'Konfirmasi Bantuan Warga' : 'Confirm Assisted Request'}
              </div>
              <div className="civic-card" style={{ marginBottom: 10, display: 'flex', alignItems: 'center', gap: 11 }}>
                <div className={`ref-cat-badge ref-cat-badge--${selectedErrand}`}>
                  <CategoryGlyph type={selectedErrand} size={20} />
                </div>
                <div>
                  <div style={{ fontSize: 15.5, fontWeight: 700 }}>
                    {ERRAND_COPY[selectedErrand].label[lang]} · {TIME_WINDOW_COPY[selectedTime].label[lang]}
                  </div>
                  <div style={{ fontSize: 13, color: '#6B7872' }}>
                    {lang === 'id' ? 'Untuk:' : 'For:'} {currentResident?.full_name}
                  </div>
                </div>
              </div>
              {selectedErrand !== 'pharmacy' && (
                <div className="auth-input-wrap" style={{ marginBottom: 10 }}>
                  <span className="auth-input-icon" style={{ left: 12 }}>
                    <FilePenLine size={16} color="#135B41" />
                  </span>
                  <input
                    type="text"
                    className="field-input"
                    style={{ paddingLeft: 36, fontSize: 13.5 }}
                    placeholder={lang === 'id' ? 'Catatan non-medis opsional' : 'Optional non-medical note'}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                  />
                </div>
              )}
              <button
                type="button"
                className="ref-cta-btn"
                disabled={isSubmitting}
                onClick={handleConfirmSend}
              >
                {isSubmitting ? <Loader2 size={18} className="senior-spin" /> : null}
                <span>{lang === 'id' ? 'Kirim Permintaan Sekarang' : 'Send Request Now'}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  // =========================================================
  // FULL RESIDENT & CAREGIVER EXPERIENCE (Reference Design)
  // =========================================================
  const heroSubtitle =
    navTab === 'request'
      ? caller.role === 'caregiver'
        ? lang === 'id'
          ? `Mendampingi ${shortResidentName} · Tetangga terverifikasi siap bantu.`
          : `Assisting ${shortResidentName} · Verified neighbors ready to help.`
        : lang === 'id'
          ? 'Tetangga terverifikasi Pak RT siap membantu hari ini.'
          : 'RT-verified neighbors are ready to help you today.'
      : navTab === 'status'
        ? lang === 'id'
          ? 'Pantau progres bantuan & nama relawan terverifikasi.'
          : 'Track errand progress & your verified neighbor.'
        : navTab === 'history'
          ? lang === 'id'
            ? 'Catatan bantuan & perlindungan privasi UU PDP.'
            : 'Past errands & UU PDP privacy controls.'
          : lang === 'id'
            ? 'Pengaturan bahasa, akun, dan pendampingan warga.'
            : 'Language, privacy, and resident assistance settings.';

  return (
    <div className="ref-screen">
      {/* 1. Top Slim Blush Emergency 112 Bar */}
      <EmergencyTopBar lang={lang} />

      {/* 2. Deep Forest Emerald Curved Hero */}
      <header className={`ref-hero ${navTab !== 'request' ? 'ref-hero--compact' : ''}`}>
        <span className="ref-hero-orb-1" aria-hidden="true" />
        <span className="ref-hero-orb-2" aria-hidden="true" />

        <div className="ref-hero-top">
          <button
            type="button"
            className="ref-rt-pill"
            onClick={onOpenRoleDrawer}
            title="Ganti peran demo"
          >
            <span>
              RT {caller.rt_number} · RW {caller.rw_number} Sukajadi
            </span>
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            {caller.role === 'caregiver' ? (
              <button
                type="button"
                className="ref-mode-pill"
                onClick={() => setNavTab('profile')}
              >
                <span>{lang === 'id' ? 'Mode Pendamping' : 'Caregiver'}</span>
                <ArrowUpRight size={13} />
              </button>
            ) : (
              <div className="senior-lang-toggle" role="group" aria-label="Language">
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
            )}
          </div>
        </div>

        <h1 className="ref-hero-title">
          {lang === 'id' ? `Halo, ${caller.full_name}` : `Hello, ${caller.full_name}`}
        </h1>
        <p className="ref-hero-sub">{heroSubtitle}</p>
      </header>

      {/* 3. White Overlapping Rounded Sheet */}
      {navTab === 'request' && (
        <div className="ref-sheet">
          {/* Section 1: 4 Vibrant Color Cards */}
          <div>
            <h2 className="ref-sec-title">
              {lang === 'id' ? '1. Ketuk Jenis Bantuan' : '1. Tap Type of Help'}
            </h2>
            <p className="ref-sec-sub">
              {lang === 'id'
                ? 'Tanpa perlu mengetik · Pilih salah satu gambar'
                : 'No typing needed · Choose one card below'}
            </p>

            <div className="ref-cat-grid" role="group" aria-label="Jenis bantuan">
              {ERRAND_ORDER.map((type) => {
                const selected = selectedErrand === type;
                const copy = ERRAND_COPY[type];
                return (
                  <button
                    key={type}
                    type="button"
                    className={`ref-cat-card ref-cat-card--${type} ${
                      selected ? 'ref-cat-card--selected' : 'ref-cat-card--dimmed'
                    }`}
                    aria-pressed={selected}
                    onClick={() => {
                      triggerHaptic(10);
                      setSelectedErrand(type);
                    }}
                  >
                    <span className="ref-cat-orb" aria-hidden="true" />
                    {selected && (
                      <span className="ref-cat-check" aria-hidden="true">
                        <Check size={14} strokeWidth={3} />
                      </span>
                    )}
                    <span className="ref-cat-icon" aria-hidden="true">
                      <CategoryGlyph type={type} size={24} />
                    </span>
                    <div>
                      <div className="ref-cat-title">{copy.label[lang]}</div>
                      <div className="ref-cat-sub">{copy.subtitle[lang]}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Section 2: 3-Column Time Selector */}
          <div>
            <h2 className="ref-sec-title">
              {lang === 'id' ? '2. Pilih Waktu Bantuan' : '2. Choose Time'}
            </h2>
            <div className="ref-time-grid" role="group" aria-label="Waktu bantuan">
              {TIME_SLOTS.map((tw) => {
                const active = selectedTime === tw;
                return (
                  <button
                    key={tw}
                    type="button"
                    className={`ref-time-pill ${active ? 'ref-time-pill--active' : ''}`}
                    aria-pressed={active}
                    onClick={() => {
                      triggerHaptic(10);
                      setSelectedTime(tw);
                    }}
                  >
                    <span className="ref-time-label">{TIME_WINDOW_COPY[tw].label[lang]}</span>
                    <span className="ref-time-sub">{TIME_WINDOW_COPY[tw].sublabel[lang]}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Primary Forest Green Pill CTA */}
          <button
            type="button"
            className="ref-cta-btn"
            disabled={!currentResident}
            onClick={handleOpenConfirmAndListen}
          >
            <span>
              {lang === 'id' ? 'Lanjut & Dengarkan Suara' : 'Continue & Read Aloud'}
            </span>
            <ArrowRight size={18} strokeWidth={2.5} />
          </button>
        </div>
      )}

      {/* TAB 2: STATUS AKTIF */}
      {navTab === 'status' && (
        <div className="ref-sheet">
          {!focusedTask ? (
            <div className="civic-card" style={{ textAlign: 'center', padding: '30px 16px', margin: 'auto 0' }}>
              <ClipboardList size={30} color="#135B41" style={{ marginBottom: 8 }} />
              <div style={{ fontSize: 16, fontWeight: 700 }}>
                {lang === 'id' ? 'Belum ada permintaan aktif' : 'No active request'}
              </div>
              <div style={{ fontSize: 13, color: '#6B7872', marginTop: 4 }}>
                {lang === 'id'
                  ? 'Ketuk Minta Bantuan untuk membuat permintaan baru.'
                  : 'Tap Request Help to create a new errand.'}
              </div>
              <button
                type="button"
                className="ref-cta-btn"
                style={{ marginTop: 14, minHeight: 46, fontSize: 14.5 }}
                onClick={() => setNavTab('request')}
              >
                {lang === 'id' ? 'Buat Permintaan Baru' : 'New Request'}
              </button>
            </div>
          ) : (
            (() => {
              const volunteer = getProfile(db, focusedTask.assignee_id);
              const resident = db.resident_private.find(
                (r) => r.resident_id === focusedTask.resident_id
              );
              const statusMeta = STATUS_COPY[focusedTask.status];
              const stepIndex =
                focusedTask.status === 'confirmed'
                  ? 3
                  : focusedTask.status === 'delivered' || focusedTask.status === 'rt_review'
                    ? 2
                    : focusedTask.status === 'claimed'
                      ? 1
                      : 0;

              const steps = [
                {
                  title: lang === 'id' ? 'Menunggu relawan' : 'Waiting for volunteer',
                  desc: lang === 'id' ? 'Alamat aman tersembunyi.' : 'Address stays private.',
                },
                {
                  title: lang === 'id' ? 'Relawan menuju rumah' : 'Volunteer on the way',
                  desc: volunteer
                    ? `${volunteer.full_name} (1 pemilik)`
                    : lang === 'id'
                      ? 'Menunggu 1 relawan terverifikasi.'
                      : 'Waiting for 1 verified neighbor.',
                },
                {
                  title: lang === 'id' ? 'Sudah diantar' : 'Delivered at door',
                  desc: lang === 'id' ? 'Tunai tatap muka di pintu.' : 'Cash handoff at door.',
                },
                {
                  title: lang === 'id' ? 'Selesai & privasi dicabut' : 'Confirmed & revoked',
                  desc: lang === 'id' ? 'Akses alamat langsung ditutup.' : 'PII access closed.',
                },
              ];

              return (
                <>
                  {/* Top Errand Card with Vibrant Category Badge */}
                  <div className="civic-card" style={{ display: 'flex', alignItems: 'center', gap: 11, padding: '11px 12px' }}>
                    <div className={`ref-cat-badge ref-cat-badge--${focusedTask.errand_type}`}>
                      <CategoryGlyph type={focusedTask.errand_type} size={20} />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                        <span style={{ fontSize: 15.5, fontWeight: 700, color: '#16231E' }}>
                          {ERRAND_COPY[focusedTask.errand_type].label[lang]}
                        </span>
                        <span className={`pill pill--${statusMeta.badgeTone}`}>
                          {statusMeta.label[lang]}
                        </span>
                      </div>
                      <div style={{ fontSize: 12.5, color: '#6B7872', marginTop: 2 }}>
                        {formatTaskTimeLabel(focusedTask.time_window, focusedTask.window_start_at, lang)} ·{' '}
                        {resident?.full_name.split(' ').slice(0, 2).join(' ') ?? caller.full_name}
                      </div>
                    </div>
                  </div>

                  {/* Verified Neighbor Card OR Privacy Assurance */}
                  {volunteer && focusedTask.status !== 'cancelled' ? (
                    <div className="civic-card civic-card--active" style={{ padding: '10px 12px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div
                          style={{
                            width: 38,
                            height: 38,
                            borderRadius: 11,
                            background: '#135B41',
                            color: '#FFFFFF',
                            fontWeight: 700,
                            fontSize: 14,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          {volunteer.full_name
                            .split(' ')
                            .slice(0, 2)
                            .map((s) => s[0])
                            .join('')}
                        </div>
                        <div style={{ flex: 1 }}>
                          <div style={{ fontSize: 14.5, fontWeight: 700 }}>{volunteer.full_name}</div>
                          <div style={{ fontSize: 12, color: '#135B41', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                            <BadgeCheck size={13} />
                            {lang === 'id'
                              ? `Terverifikasi RT 07 · ${volunteer.community_group ?? 'RW 04'}`
                              : `Verified RT 07 · ${volunteer.community_group ?? 'RW 04'}`}
                          </div>
                        </div>
                      </div>
                      {caller.role === 'caregiver' && resident && (
                        <button
                          type="button"
                          className="senior-tts-btn"
                          style={{ marginTop: 8, minHeight: 38, fontSize: 13 }}
                          onClick={() => {
                            setCopiedBridge(false);
                            setShowBridgeSheet(true);
                          }}
                        >
                          <MessageCircle size={15} />
                          <span>
                            {lang === 'id'
                              ? `Kabari ${resident.full_name.split(' ').slice(0, 2).join(' ')} (WA / Telp)`
                              : `Inform ${resident.full_name.split(' ').slice(0, 2).join(' ')}`}
                          </span>
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="info-strip info-strip--sage" style={{ padding: '8px 11px', fontSize: 12.5 }}>
                      <ShieldCheck size={17} color="#135B41" style={{ flexShrink: 0 }} />
                      <span>
                        {lang === 'id'
                          ? 'Alamat rahasia sampai 1 relawan terverifikasi mengambilnya.'
                          : 'Address stays private until 1 verified neighbor claims it.'}
                      </span>
                    </div>
                  )}

                  {/* Compact 4-Step Progress */}
                  <div className="civic-card" style={{ padding: '10px 12px' }}>
                    <div className="timeline-compact" style={{ gap: 8 }}>
                      {steps.map((s, idx) => {
                        const isDone = idx < stepIndex || focusedTask.status === 'confirmed';
                        const isCurrent = idx === stepIndex && focusedTask.status !== 'confirmed';
                        return (
                          <div key={idx} className="timeline-item">
                            <div
                              className={`timeline-dot ${
                                isDone
                                  ? 'timeline-dot--done'
                                  : isCurrent
                                    ? 'timeline-dot--active'
                                    : 'timeline-dot--todo'
                              }`}
                              style={{ width: 22, height: 22, fontSize: 11 }}
                            >
                              {isDone ? <Check size={12} strokeWidth={2.8} /> : idx + 1}
                            </div>
                            <div style={{ flex: 1 }}>
                              <div style={{ fontSize: 13.5, fontWeight: isDone || isCurrent ? 700 : 500, color: isDone || isCurrent ? '#16231E' : '#6B7872' }}>
                                {s.title}
                              </div>
                              <div style={{ fontSize: 12, color: '#6B7872' }}>{s.desc}</div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Delivery Confirm / Cancel / Pharmacy Strip */}
                  {focusedTask.status === 'delivered' ? (
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button
                        type="button"
                        className="ref-cta-btn"
                        style={{ flex: 1.5, minHeight: 46, fontSize: 14.5 }}
                        onClick={() => onConfirmTask(focusedTask.id)}
                      >
                        <CheckCircle2 size={17} />
                        <span>{lang === 'id' ? 'Sudah Diterima' : 'Received'}</span>
                      </button>
                      <button
                        type="button"
                        className="btn-muted-outline btn-compact"
                        style={{ flex: 1, background: '#FDEAEA', borderColor: '#F7D1D1', color: '#C2272D' }}
                        onClick={() => setShowDisputeSheet(true)}
                      >
                        <AlertCircle size={15} />
                        <span>{lang === 'id' ? 'Kendala' : 'Issue'}</span>
                      </button>
                    </div>
                  ) : focusedTask.status === 'open' || focusedTask.status === 'escalated' ? (
                    <button
                      type="button"
                      className="btn-muted-outline btn-compact"
                      style={{ minHeight: 42 }}
                      onClick={() => {
                        onCancelTask(focusedTask.id);
                        setNavTab('request');
                      }}
                    >
                      {lang === 'id' ? 'Batalkan Permintaan' : 'Cancel Request'}
                    </button>
                  ) : focusedTask.errand_type === 'pharmacy' ? (
                    <div className="info-strip info-strip--teal" style={{ padding: '8px 11px', fontSize: 12 }}>
                      <ShieldOff size={16} color="#0E7490" style={{ flexShrink: 0 }} />
                      <span>
                        {lang === 'id'
                          ? 'Tebus Obat: resep asli di pintu · tanpa catatan & foto struk.'
                          : 'Pharmacy: prescription at door · notes & receipts disabled.'}
                      </span>
                    </div>
                  ) : focusedTask.receipt_preview_data_url ? (
                    <button
                      type="button"
                      className="setting-row-btn"
                      style={{ minHeight: 44, padding: '8px 11px' }}
                      onClick={() => setShowReceiptModal(focusedTask.receipt_preview_data_url!)}
                    >
                      <Receipt size={17} color="#135B41" />
                      <span style={{ flex: 1, fontSize: 13.5, fontWeight: 700 }}>
                        {lang === 'id' ? 'Lihat Foto Struk Belanja' : 'View Receipt Photo'}
                      </span>
                      <ChevronRight size={16} color="#6B7872" />
                    </button>
                  ) : null}
                </>
              );
            })()
          )}
        </div>
      )}

      {/* TAB 3: RIWAYAT */}
      {navTab === 'history' && (
        <div className="ref-sheet ref-sheet--top">
          <div className="info-strip info-strip--sage" style={{ padding: '8px 11px', fontSize: 12.5 }}>
            <ShieldCheck size={17} color="#135B41" style={{ flexShrink: 0 }} />
            <span>
              {lang === 'id'
                ? 'Retensi 90 hari otomatis (UU PDP). Tebus Obat tidak pernah menyimpan nama obat.'
                : '90-day auto-purge (UU PDP). Pharmacy never stores medicine names.'}
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, flex: 1, minHeight: 0, overflowY: 'auto' }}>
            {visibleTasks.map((task) => {
              const statusMeta = STATUS_COPY[task.status];
              const vol = getProfile(db, task.assignee_id);
              return (
                <button
                  key={task.id}
                  type="button"
                  className="civic-card"
                  style={{
                    padding: '10px 12px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    textAlign: 'left',
                    cursor: 'pointer',
                  }}
                  onClick={() => {
                    setFocusedTaskId(task.id);
                    setNavTab('status');
                  }}
                >
                  <div className={`ref-cat-badge ref-cat-badge--${task.errand_type}`} style={{ width: 36, height: 36 }}>
                    <CategoryGlyph type={task.errand_type} size={18} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                      <span style={{ fontSize: 14.5, fontWeight: 700, color: '#16231E' }}>
                        {ERRAND_COPY[task.errand_type].label[lang]}
                      </span>
                      <span className={`pill pill--${statusMeta.badgeTone}`}>
                        {statusMeta.label[lang]}
                      </span>
                    </div>
                    <div style={{ fontSize: 12, color: '#6B7872', marginTop: 2 }}>
                      {formatTaskTimeLabel(task.time_window, task.window_start_at, lang)} ·{' '}
                      {formatRelativeMinutes(task.created_at, nowMs, lang)}
                      {vol ? ` · ${vol.full_name.split(' ')[0]}` : ''}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 4: PENDAMPING / AKUN & PRIVASI */}
      {navTab === 'profile' && (
        <div className="ref-sheet">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {caller.role === 'caregiver' && (
              <div className="civic-card civic-card--active">
                <div style={{ fontSize: 13.5, fontWeight: 700, color: '#135B41', marginBottom: 6 }}>
                  {lang === 'id' ? 'Warga yang Didampingi (Tertaut RT 07)' : 'Linked Resident (RT 07 Verified)'}
                </div>
                {linkedResidents.map((res) => (
                  <button
                    key={res.resident_id}
                    type="button"
                    onClick={() => setSelectedResidentId(res.resident_id)}
                    style={{
                      width: '100%',
                      padding: '10px 11px',
                      borderRadius: 12,
                      border: `1.5px solid ${res.resident_id === selectedResidentId ? '#135B41' : '#DDE4DE'}`,
                      background: res.resident_id === selectedResidentId ? '#EAF4ED' : '#FFFFFF',
                      textAlign: 'left',
                      cursor: 'pointer',
                    }}
                  >
                    <div style={{ fontWeight: 700, fontSize: 14.5 }}>{res.full_name}</div>
                    <div style={{ fontSize: 12, color: '#6B7872' }}>{res.address}</div>
                  </button>
                ))}
              </div>
            )}

            <div className="civic-card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <div style={{ fontSize: 14.5, fontWeight: 700 }}>
                  {lang === 'id' ? 'Bahasa Aplikasi' : 'App Language'}
                </div>
                <div style={{ fontSize: 12, color: '#6B7872' }}>
                  {lang === 'id' ? 'Bahasa Indonesia / English' : 'Indonesian / English'}
                </div>
              </div>
              <div style={{ display: 'inline-flex', background: '#EAF0EC', padding: 3, borderRadius: 99 }}>
                <button
                  type="button"
                  onClick={() => onToggleLang('id')}
                  style={{
                    border: 'none',
                    borderRadius: 99,
                    padding: '5px 12px',
                    fontSize: 12.5,
                    fontWeight: 700,
                    cursor: 'pointer',
                    background: lang === 'id' ? '#135B41' : 'transparent',
                    color: lang === 'id' ? '#FFFFFF' : '#26332D',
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
                    padding: '5px 12px',
                    fontSize: 12.5,
                    fontWeight: 700,
                    cursor: 'pointer',
                    background: lang === 'en' ? '#135B41' : 'transparent',
                    color: lang === 'en' ? '#FFFFFF' : '#26332D',
                  }}
                >
                  EN
                </button>
              </div>
            </div>

            <div className="civic-card" style={{ borderColor: '#F7D1D1' }}>
              <div style={{ fontSize: 14, fontWeight: 700, color: '#C2272D', marginBottom: 4 }}>
                {lang === 'id' ? 'Hak Hapus Data Pribadi (UU PDP)' : 'Personal Data Deletion (UU PDP)'}
              </div>
              {hasDeletionRequest ? (
                <div className="info-strip info-strip--sage" style={{ fontSize: 12.5 }}>
                  <CheckCircle2 size={16} color="#135B41" />
                  <span>{lang === 'id' ? 'Permintaan tercatat untuk RT 07.' : 'Queued for RT 07.'}</span>
                </div>
              ) : (
                <button
                  type="button"
                  className="btn-muted-outline btn-compact"
                  style={{ borderColor: '#F7D1D1', color: '#C2272D', background: '#FDEAEA' }}
                  onClick={onRequestDeletion}
                >
                  <Trash2 size={15} />
                  <span>{lang === 'id' ? 'Ajukan Penghapusan Data' : 'Request Data Deletion'}</span>
                </button>
              )}
            </div>
          </div>

          <button type="button" className="senior-tts-btn" onClick={onOpenRoleDrawer}>
            <User size={17} />
            <span>{lang === 'id' ? 'Ganti Peran / Keluar Akun' : 'Switch Role / Sign Out'}</span>
          </button>
        </div>
      )}

      {/* 4. Bottom 4-Tab Navigation Bar (Exact Reference Footer with Orange Active Dot) */}
      <nav className="ref-bottom-nav" aria-label="Navigasi utama">
        {[
          { key: 'request' as const, icon: Home, id: 'Minta Bantuan', en: 'Request' },
          {
            key: 'status' as const,
            icon: ClipboardList,
            id: 'Status Aktif',
            en: 'Active',
            badge: activeTasks.length,
          },
          { key: 'history' as const, icon: Clock, id: 'Riwayat', en: 'History' },
          {
            key: 'profile' as const,
            icon: User,
            id: caller.role === 'caregiver' ? 'Pendamping' : 'Akun',
            en: caller.role === 'caregiver' ? 'Caregiver' : 'Account',
          },
        ].map((item) => {
          const active = navTab === item.key;
          const Icon = item.icon;
          return (
            <button
              key={item.key}
              type="button"
              className={`ref-nav-item ${active ? 'ref-nav-item--active' : ''}`}
              aria-current={active ? 'page' : undefined}
              onClick={() => {
                triggerHaptic(8);
                setNavTab(item.key);
              }}
            >
              <Icon size={20} strokeWidth={active ? 2.3 : 1.9} />
              <span>{lang === 'id' ? item.id : item.en}</span>
              {item.badge && item.badge > 0 ? (
                <span className="ref-nav-badge">{item.badge}</span>
              ) : null}
              {active && <span className="ref-nav-dot" aria-hidden="true" />}
            </button>
          );
        })}
      </nav>

      {/* Confirm & Listen (TTS) Bottom Sheet */}
      {showConfirmSheet && (
        <div
          className="sheet-backdrop"
          onClick={() => {
            stopReadBack(() => setIsSpeaking(false));
            setShowConfirmSheet(false);
          }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-tts-title"
        >
          <div className="sheet-panel" onClick={(e) => e.stopPropagation()}>
            <div className="sheet-handle" />
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 11 }}>
              <h3 id="confirm-tts-title" style={{ margin: 0, fontSize: 17.5, fontWeight: 700 }}>
                {lang === 'id' ? 'Konfirmasi & Dengarkan Pilihan' : 'Confirm & Listen'}
              </h3>
              <button
                type="button"
                aria-label="Tutup"
                onClick={() => {
                  stopReadBack(() => setIsSpeaking(false));
                  setShowConfirmSheet(false);
                }}
                style={{ border: 'none', background: '#F1F3F2', width: 34, height: 34, borderRadius: 99, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
              >
                <X size={17} />
              </button>
            </div>

            {/* Selected Summary Card */}
            <div className="civic-card" style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 10 }}>
              <div className={`ref-cat-badge ref-cat-badge--${selectedErrand}`} style={{ width: 46, height: 46 }}>
                <CategoryGlyph type={selectedErrand} size={23} />
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 16.5, fontWeight: 700, color: '#16231E' }}>
                  {ERRAND_COPY[selectedErrand].label[lang]}
                </div>
                <div style={{ fontSize: 13.5, color: '#DF582B', fontWeight: 700, marginTop: 1 }}>
                  {TIME_WINDOW_COPY[selectedTime].label[lang]} ({TIME_WINDOW_COPY[selectedTime].sublabel[lang]})
                </div>
                <div style={{ fontSize: 12.5, color: '#6B7872', marginTop: 1 }}>
                  {lang === 'id' ? `Untuk ${shortResidentName} · Tunai maks. ${formatIdr(rtCashCap)}` : `For ${shortResidentName} · Cash cap ${formatIdr(rtCashCap)}`}
                </div>
              </div>
            </div>

            {/* Pharmacy UU PDP Privacy Lock OR Caregiver Optional Non-Medical Note */}
            {selectedErrand === 'pharmacy' ? (
              <div className="info-strip info-strip--teal" style={{ marginBottom: 10 }}>
                <ShieldCheck size={19} color="#0E7490" style={{ flexShrink: 0 }} />
                <span>
                  {lang === 'id'
                    ? 'Privasi Tebus Obat aktif: catatan & foto struk dinonaktifkan otomatis agar nama obat tidak tersimpan.'
                    : 'Pharmacy privacy active: notes & receipt photos are disabled so medicine names are never stored.'}
                </span>
              </div>
            ) : isCaregiverOrRt ? (
              <div className="auth-input-wrap" style={{ marginBottom: 10 }}>
                <span className="auth-input-icon" style={{ left: 12 }}>
                  <FilePenLine size={16} color="#135B41" />
                </span>
                <input
                  type="text"
                  maxLength={100}
                  className="field-input"
                  style={{ paddingLeft: 36, fontSize: 13.5 }}
                  placeholder={lang === 'id' ? 'Catatan non-medis opsional (mis. beras 2kg)' : 'Optional non-medical note'}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                />
              </div>
            ) : null}

            {/* Built-in On-Device TTS Read-Back Control */}
            <button
              type="button"
              className={`senior-tts-btn ${isSpeaking ? 'senior-tts-btn--speaking' : ''}`}
              style={{ marginBottom: 10 }}
              onClick={handleToggleTts}
              aria-pressed={isSpeaking}
            >
              {isSpeaking ? (
                <>
                  <div className="tts-wave" aria-hidden="true">
                    <span />
                    <span />
                    <span />
                    <span />
                  </div>
                  <span>{lang === 'id' ? 'Sedang membacakan... (Ketuk hentikan)' : 'Reading aloud... (Tap to stop)'}</span>
                </>
              ) : (
                <>
                  <Volume2 size={19} />
                  <span>{lang === 'id' ? 'Putar ulang suara' : 'Replay voice read-back'}</span>
                </>
              )}
            </button>

            <button
              type="button"
              className="ref-cta-btn"
              disabled={isSubmitting}
              onClick={handleConfirmSend}
            >
              {isSubmitting ? (
                <>
                  <Loader2 size={19} className="senior-spin" />
                  <span>{lang === 'id' ? 'Mengirim permintaan...' : 'Sending request...'}</span>
                </>
              ) : (
                <>
                  <CheckCircle2 size={19} />
                  <span>{lang === 'id' ? 'Kirim Permintaan Sekarang' : 'Send Request Now'}</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Caregiver -> Senior WA/Phone Bridge Sheet */}
      {showBridgeSheet && focusedTask && (
        <div className="sheet-backdrop" onClick={() => setShowBridgeSheet(false)} role="dialog" aria-modal="true">
          <div className="sheet-panel" onClick={(e) => e.stopPropagation()}>
            <div className="sheet-handle" />
            {(() => {
              const res = db.resident_private.find((r) => r.resident_id === focusedTask.resident_id);
              const vol = getProfile(db, focusedTask.assignee_id);
              const msg = `Halo ${res?.full_name ?? ''}, bantuan ${ERRAND_COPY[focusedTask.errand_type].label.id} diambil oleh ${vol?.full_name ?? 'relawan'} (terverifikasi RT 07). Mohon tunggu di pintu ya.`;
              return (
                <>
                  <div style={{ fontSize: 16.5, fontWeight: 700, marginBottom: 8 }}>
                    {lang === 'id' ? `Kabari ${res?.full_name ?? 'Warga'}` : `Inform ${res?.full_name ?? 'Resident'}`}
                  </div>
                  <div className="info-strip info-strip--sage" style={{ marginBottom: 12 }}>
                    <span>{msg}</span>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {res && (
                      <a
                        href={`tel:${res.phone.replace(/[^0-9+]/g, '')}`}
                        className="ref-cta-btn"
                        style={{ textDecoration: 'none' }}
                      >
                        <Phone size={17} />
                        <span>{lang === 'id' ? `Telepon ${res.phone}` : `Call ${res.phone}`}</span>
                      </a>
                    )}
                    <button
                      type="button"
                      className="senior-tts-btn"
                      onClick={() => {
                        navigator.clipboard?.writeText(msg).catch(() => {});
                        setCopiedBridge(true);
                      }}
                    >
                      {copiedBridge ? <Check size={17} /> : <Copy size={17} />}
                      <span>{copiedBridge ? 'Tersalin!' : 'Salin Pesan WhatsApp'}</span>
                    </button>
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      )}

      {/* Dispute Sheet */}
      {showDisputeSheet && focusedTask && (
        <div className="sheet-backdrop" onClick={() => setShowDisputeSheet(false)} role="dialog" aria-modal="true">
          <div className="sheet-panel" onClick={(e) => e.stopPropagation()}>
            <div className="sheet-handle" />
            <div style={{ fontSize: 17, fontWeight: 700, marginBottom: 10 }}>
              {lang === 'id' ? 'Laporkan Kendala ke Ketua RT 07' : 'Report Issue to RT 07'}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 12 }}>
              {[
                { code: 'not_received', id: 'Barang belum sampai', en: 'Not received' },
                { code: 'item_mismatch', id: 'Barang kurang / tidak sesuai', en: 'Missing / wrong item' },
                { code: 'cash_change_issue', id: 'Selisih uang tunai / kembalian', en: 'Cash / change issue' },
              ].map((opt) => (
                <button
                  key={opt.code}
                  type="button"
                  onClick={() => setDisputeReason(opt.code)}
                  style={{
                    padding: '11px 13px',
                    borderRadius: 13,
                    border: `1.5px solid ${disputeReason === opt.code ? '#DF582B' : '#DDE4DE'}`,
                    background: disputeReason === opt.code ? '#FDECE6' : '#FFFFFF',
                    textAlign: 'left',
                    fontWeight: 600,
                    fontSize: 14,
                    cursor: 'pointer',
                  }}
                >
                  {lang === 'id' ? opt.id : opt.en}
                </button>
              ))}
            </div>
            <button
              type="button"
              className="ref-cta-btn"
              style={{ background: '#DF582B' }}
              onClick={() => {
                onDisputeTask(focusedTask.id, disputeReason);
                setShowDisputeSheet(false);
              }}
            >
              {lang === 'id' ? 'Kirim ke Pak Hendra (RT 07)' : 'Send to RT 07 Officer'}
            </button>
          </div>
        </div>
      )}

      {/* Receipt Preview Modal */}
      {showReceiptModal && (
        <div className="sheet-backdrop" onClick={() => setShowReceiptModal(null)} role="dialog" aria-modal="true">
          <div className="sheet-panel" onClick={(e) => e.stopPropagation()}>
            <div className="sheet-handle" />
            <img src={showReceiptModal} alt="Struk" style={{ width: '100%', borderRadius: 14, display: 'block' }} />
          </div>
        </div>
      )}
    </div>
  );
};
