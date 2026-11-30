import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  BadgeCheck,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Copy,
  History,
  MessageCircle,
  Phone,
  Send,
  ShieldCheck,
  ShieldOff,
  Sparkles,
  Sun,
  Sunset,
  Trash2,
  UserCheck,
  Volume2,
  X,
  Zap,
} from 'lucide-react';
import { BrandMark } from '../components/BrandMark';
import { EmergencyBar } from '../components/EmergencyBar';
import { ErrandIcon } from '../components/ErrandIcon';
import {
  getEffectiveNowMs,
  getProfile,
  getRtCashCap,
  queryLinkedResidentsForCaller,
  queryVisibleEvents,
  queryVisibleTasks,
} from '../core/engine';
import {
  ERRAND_COPY,
  EVENT_COPY,
  formatIdr,
  formatRelativeMinutes,
  STATUS_COPY,
  TIME_WINDOW_COPY,
  UI_TEXT,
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
    note?: string | null;
  }) => Task | null;
  onConfirmTask: (taskId: string) => void;
  onDisputeTask: (taskId: string, reasonCode: string) => void;
  onCancelTask: (taskId: string) => void;
  onRequestDeletion: () => void;
}

const ERRAND_ORDER: ErrandType[] = ['groceries', 'pharmacy', 'small_errand', 'other'];
const TIME_ORDER: TimeWindowType[] = [
  'asap',
  'today_10_12',
  'tomorrow_morning',
  'tomorrow_afternoon',
];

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
  const [selectedErrand, setSelectedErrand] = useState<ErrandType | null>('groceries');
  const [selectedTime, setSelectedTime] = useState<TimeWindowType | null>('today_10_12');
  const [note, setNote] = useState('');
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [spokenPreview, setSpokenPreview] = useState<string | null>(null);

  const [subView, setSubView] = useState<'form' | 'active' | 'history'>('form');
  const [focusedTaskId, setFocusedTaskId] = useState<string | null>(null);
  const [showResidentPicker, setShowResidentPicker] = useState(false);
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
    if (selectedErrand === 'pharmacy' && note) {
      setNote('');
    }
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

  const handleReadBack = () => {
    if (isSpeaking) {
      stopReadBack(() => setIsSpeaking(false));
      return;
    }
    triggerHaptic(14);
    const errandSpeech = selectedErrand
      ? ERRAND_COPY[selectedErrand].speech[lang]
      : lang === 'id'
        ? 'belum dipilih'
        : 'not selected yet';
    const timeSpeech = selectedTime
      ? TIME_WINDOW_COPY[selectedTime].speech[lang]
      : lang === 'id'
        ? 'belum dipilih'
        : 'not selected yet';
    const recipientName = currentResident?.full_name ?? caller.full_name;

    const sentence =
      lang === 'id'
        ? `Pilihan Anda: ${errandSpeech}, waktu ${timeSpeech}, untuk ${recipientName}. Batas uang tunai langsung di pintu ${formatIdr(rtCashCap)}.${
            selectedErrand === 'pharmacy'
              ? ' Catatan dan foto struk dinonaktifkan untuk menjaga privasi obat Anda.'
              : ''
          }`
        : `Your selection: ${errandSpeech}, ${timeSpeech}, for ${recipientName}. Hand-to-hand cash cap at the door is ${formatIdr(rtCashCap)}.${
            selectedErrand === 'pharmacy'
              ? ' Notes and receipt photos are automatically disabled to protect medicine privacy.'
              : ''
          }`;

    setSpokenPreview(sentence);
    speakReadBack(sentence, lang, {
      onStart: () => setIsSpeaking(true),
      onEnd: () => setIsSpeaking(false),
    });
  };

  const handleSubmit = () => {
    if (!selectedErrand || !selectedTime || !currentResident) return;
    stopReadBack(() => setIsSpeaking(false));
    triggerHaptic(24);
    const created = onCreateTask({
      residentId: currentResident.resident_id,
      errandType: selectedErrand,
      timeWindow: selectedTime,
      note: selectedErrand === 'pharmacy' ? null : note.trim() || null,
    });
    if (created) {
      setNote('');
      setSpokenPreview(null);
      setFocusedTaskId(created.id);
      setSubView('active');
    }
  };

  // --- SUBVIEW: HISTORY & PRIVACY (UU PDP) ---
  if (subView === 'history') {
    const events = queryVisibleEvents(db, caller.id);
    return (
      <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
        <div className="civic-header civic-header--flat">
          <div className="civic-top-row" style={{ marginBottom: 8 }}>
            <button
              type="button"
              className="icon-btn-glass"
              onClick={() => setSubView('form')}
            >
              <ArrowLeft size={16} />
              {lang === 'id' ? 'Kembali' : 'Back'}
            </button>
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
          <h1 className="hero-greeting" style={{ fontSize: 20 }}>
            {lang === 'id' ? 'Riwayat & Privasi (UU PDP)' : 'History & Privacy (UU PDP)'}
          </h1>
          <div style={{ fontSize: 12.5, color: 'rgba(255,255,255,0.86)', marginTop: 3 }}>
            {caller.full_name} · RT {caller.rt_number} / RW {caller.rw_number}
          </div>
        </div>

        <div className="phone-scroll">
          <div className="page-body">
            <div className="banner banner--emerald">
              <ShieldCheck size={19} style={{ flexShrink: 0, marginTop: 2 }} />
              <div>
                <div style={{ fontWeight: 700, marginBottom: 2 }}>
                  {lang === 'id' ? 'Retensi Otomatis 90 Hari' : '90-Day Automatic Retention Purge'}
                </div>
                <div>
                  {lang === 'id'
                    ? 'Catatan tugas dan foto struk dihapus otomatis setelah 90 hari sejak selesai. Tugas Apotek tidak pernah menyimpan catatan atau foto struk.'
                    : 'Task notes and receipt photos are purged automatically 90 days after confirmation. Pharmacy tasks never store notes or receipts.'}
                </div>
              </div>
            </div>

            <div>
              <div className="section-label">
                <span>{lang === 'id' ? 'Riwayat Permintaan' : 'Your Errand History'}</span>
                <span className="pill pill--gray">{visibleTasks.length}</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
                {visibleTasks.map((task) => {
                  const statusMeta = STATUS_COPY[task.status];
                  const volunteer = getProfile(db, task.assignee_id);
                  return (
                    <button
                      key={task.id}
                      type="button"
                      className="card"
                      onClick={() => {
                        setFocusedTaskId(task.id);
                        setSubView('active');
                      }}
                      style={{
                        textAlign: 'left',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 11,
                      }}
                    >
                      <ErrandIcon type={task.errand_type} size={20} circleSize={42} />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 6,
                          }}
                        >
                          <span style={{ fontSize: 14.5, fontWeight: 700, color: '#14221D' }}>
                            {ERRAND_COPY[task.errand_type].label[lang]}
                          </span>
                          <span className={`pill pill--${statusMeta.badgeTone}`}>
                            {statusMeta.label[lang]}
                          </span>
                        </div>
                        <div style={{ fontSize: 12, color: '#4B5E57', marginTop: 3 }}>
                          {TIME_WINDOW_COPY[task.time_window].label[lang]} ·{' '}
                          {formatRelativeMinutes(task.created_at, nowMs, lang)}
                          {volunteer ? ` · ${volunteer.full_name}` : ''}
                        </div>
                      </div>
                      <ChevronRight size={17} color="#7C8C86" />
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="section-label">
                <span>{lang === 'id' ? 'Log Audit (Append-Only)' : 'Append-Only Audit Log'}</span>
                <span className="pill pill--emerald">Zero PII</span>
              </div>
              <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
                {events.slice(0, 6).map((ev) => (
                  <div
                    key={ev.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      gap: 8,
                      fontSize: 12.5,
                      borderBottom: '1px solid #F1F5F2',
                      paddingBottom: 7,
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 600, color: '#14221D' }}>
                        {EVENT_COPY[ev.event_type][lang]}
                      </div>
                      <div style={{ fontSize: 11, color: '#7C8C86' }}>#{ev.task_id}</div>
                    </div>
                    <span style={{ fontSize: 11, color: '#7C8C86', whiteSpace: 'nowrap' }}>
                      {formatRelativeMinutes(ev.created_at, nowMs, lang)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="card" style={{ borderColor: '#FECACA' }}>
              <div style={{ fontSize: 14.5, fontWeight: 700, color: '#991B1B', marginBottom: 4 }}>
                {lang === 'id' ? 'Hak Penghapusan Data (UU PDP)' : 'Data Deletion Right (UU PDP)'}
              </div>
              <div style={{ fontSize: 12.5, color: '#4B5E57', lineHeight: 1.4, marginBottom: 10 }}>
                {lang === 'id'
                  ? 'Anda berhak meminta penghapusan alamat, nomor telepon, dan riwayat pribadi Anda kapan saja.'
                  : 'You may request deletion of your address, phone number, and personal records at any time.'}
              </div>
              {hasDeletionRequest ? (
                <div className="banner banner--emerald" style={{ fontSize: 12.5 }}>
                  <CheckCircle2 size={17} style={{ flexShrink: 0 }} />
                  <span>
                    {lang === 'id'
                      ? 'Permintaan penghapusan data tercatat dan diteruskan ke pengurus RT 07.'
                      : 'Deletion request recorded and queued for RT 07 confirmation.'}
                  </span>
                </div>
              ) : (
                <button
                  type="button"
                  className="btn-muted-outline"
                  style={{ borderColor: '#FCA5A5', color: '#B91C1C' }}
                  onClick={() => {
                    triggerHaptic(16);
                    onRequestDeletion();
                  }}
                >
                  <Trash2 size={16} />
                  {lang === 'id' ? 'Ajukan penghapusan data pribadi' : 'Request personal data deletion'}
                </button>
              )}
            </div>
          </div>
        </div>
        {!embeddedInRt && <EmergencyBar lang={lang} />}
      </div>
    );
  }

  // --- SUBVIEW: ACTIVE REQUEST STATUS STEPPER & CONFIRM ---
  if (subView === 'active' && focusedTask) {
    const volunteer = getProfile(db, focusedTask.assignee_id);
    const resident = db.resident_private.find((r) => r.resident_id === focusedTask.resident_id);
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
        desc:
          focusedTask.status === 'escalated'
            ? lang === 'id'
              ? 'Otomatis diteruskan ke Ketua RT 07 agar tetap tertangani.'
              : 'Auto-escalated to RT 07 Officer so it never falls through.'
            : lang === 'id'
              ? 'Dibagikan tanpa nama/alamat ke relawan terverifikasi RW 04.'
              : 'Shared without name/address to verified RW 04 volunteers.',
      },
      {
        title: lang === 'id' ? 'Relawan menuju rumah' : 'Volunteer on the way',
        desc: volunteer
          ? lang === 'id'
            ? `${volunteer.full_name} memegang tugas ini sebagai penanggung jawab tunggal.`
            : `${volunteer.full_name} is the single named owner of this errand.`
          : lang === 'id'
            ? 'Nama relawan terverifikasi RT akan tampil setelah diambil.'
            : 'Verified volunteer name appears immediately upon claim.',
      },
      {
        title: lang === 'id' ? 'Sudah diantar' : 'Delivered at the door',
        desc:
          focusedTask.status === 'rt_review'
            ? lang === 'id'
              ? 'Dalam tindak lanjut Ketua RT 07 untuk memastikan tuntas.'
              : 'Under RT 07 Officer follow-up to ensure safe resolution.'
            : lang === 'id'
              ? 'Serah-terima tunai tatap muka di depan pintu.'
              : 'Hand-to-hand cash handoff directly at the door.',
      },
      {
        title: lang === 'id' ? 'Selesai' : 'Confirmed & Closed',
        desc: lang === 'id'
          ? 'Akses alamat & telepon relawan langsung dicabut otomatis.'
          : 'Volunteer access to address & phone is immediately revoked.',
      },
    ];

    const caregiverBridgeText =
      lang === 'id'
        ? `Halo ${resident?.full_name ?? 'Ibu/Bapak'}, permintaan ${ERRAND_COPY[focusedTask.errand_type].label.id} sudah diambil oleh ${volunteer?.full_name ?? 'relawan terverifikasi'} (terverifikasi RT 07). Mohon tunggu di rumah ya, bayar tunai langsung di pintu.`
        : `Hi ${resident?.full_name ?? ''}, your ${ERRAND_COPY[focusedTask.errand_type].label.en} request has been claimed by ${volunteer?.full_name ?? 'a verified volunteer'} (RT 07 verified). Please expect them at the door for direct cash handoff.`;

    return (
      <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
        {embeddedInRt ? (
          <div
            style={{
              padding: '10px 16px',
              background: '#F1F5F2',
              borderBottom: '1px solid #D6E4DC',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
            }}
          >
            <button
              type="button"
              onClick={() => setSubView('form')}
              style={{
                border: '1px solid #B7E1CE',
                background: '#FFFFFF',
                color: '#0F5C43',
                borderRadius: 99,
                padding: '6px 12px',
                fontSize: 12.5,
                fontWeight: 700,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                cursor: 'pointer',
              }}
            >
              <ArrowLeft size={14} />
              {lang === 'id' ? 'Ajukan bantuan lain' : 'Submit another'}
            </button>
            <span style={{ fontSize: 12.5, fontWeight: 700, color: '#14221D' }}>
              {resident?.full_name}
            </span>
          </div>
        ) : (
          <div className="civic-header civic-header--flat">
            <div className="civic-top-row" style={{ marginBottom: 8 }}>
              <button
                type="button"
                className="icon-btn-glass"
                onClick={() => setSubView('form')}
              >
                <ArrowLeft size={16} />
                {lang === 'id' ? 'Buat baru' : 'New request'}
              </button>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <button
                  type="button"
                  className="icon-btn-glass"
                  onClick={() => setSubView('history')}
                >
                  <History size={15} />
                </button>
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
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
              <ErrandIcon type={focusedTask.errand_type} size={22} circleSize={44} />
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 18, fontWeight: 700, color: '#FFFFFF' }}>
                  {ERRAND_COPY[focusedTask.errand_type].label[lang]}
                </div>
                <div style={{ fontSize: 12.5, color: 'rgba(255,255,255,0.88)', marginTop: 2 }}>
                  {TIME_WINDOW_COPY[focusedTask.time_window].label[lang]} ·{' '}
                  {resident?.full_name ?? caller.full_name}
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="phone-scroll">
          <div className="page-body">
            {/* Status pill + pharmacy badge */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
                flexWrap: 'wrap',
              }}
            >
              <span className={`pill pill--${statusMeta.badgeTone}`}>
                {statusMeta.label[lang]}
              </span>
              {focusedTask.errand_type === 'pharmacy' && (
                <span className="pill pill--teal">
                  <ShieldCheck size={13} />
                  {lang === 'id' ? 'Privasi Obat Aktif' : 'Pharmacy Privacy Active'}
                </span>
              )}
            </div>

            {/* Verified Neighbor Card when claimed / delivered / confirmed */}
            {volunteer && focusedTask.status !== 'cancelled' && (
              <div
                className="card"
                style={{
                  border: '1.5px solid #B7E1CE',
                  background: '#F7FBF9',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
                  <div
                    style={{
                      width: 46,
                      height: 46,
                      borderRadius: 15,
                      background: '#0F5C43',
                      color: '#FFFFFF',
                      fontWeight: 700,
                      fontSize: 16,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    {volunteer.full_name
                      .split(' ')
                      .slice(0, 2)
                      .map((s) => s[0])
                      .join('')}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 15.5, fontWeight: 700, color: '#14221D' }}>
                      {volunteer.full_name}
                    </div>
                    <div
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                        fontSize: 12,
                        fontWeight: 600,
                        color: '#0F5C43',
                        marginTop: 2,
                      }}
                    >
                      <BadgeCheck size={15} />
                      {lang === 'id'
                        ? `Terverifikasi RT 07 · ${volunteer.community_group ?? 'Tetangga RW 04'}`
                        : `Verified by RT 07 · ${volunteer.community_group ?? 'RW 04 Neighbor'}`}
                    </div>
                  </div>
                </div>

                {/* Caregiver -> Senior WA/Phone Bridge (Section 5.3.2) */}
                {caller.role === 'caregiver' && resident && (
                  <button
                    type="button"
                    className="btn-secondary btn-compact"
                    style={{ marginTop: 12 }}
                    onClick={() => {
                      triggerHaptic(12);
                      setCopiedBridge(false);
                      setShowBridgeSheet(true);
                    }}
                  >
                    <MessageCircle size={17} />
                    {lang === 'id'
                      ? `Kabari ${resident.full_name.split(' ').slice(0, 2).join(' ')} (Telepon / WA)`
                      : `Inform ${resident.full_name.split(' ').slice(0, 2).join(' ')} (Call / WA)`}
                  </button>
                )}
              </div>
            )}

            {/* 4-Step Emerald Progress Stepper */}
            <div className="card">
              <div className="section-label" style={{ marginBottom: 11 }}>
                <span>{lang === 'id' ? 'Status Bantuan' : 'Errand Progress'}</span>
                <span style={{ fontSize: 12, color: '#7C8C86', fontWeight: 500 }}>
                  {lang === 'id' ? '1 Penanggung Jawab' : 'Single Owner'}
                </span>
              </div>
              <div className="stepper">
                {steps.map((s, idx) => {
                  const isDone = idx < stepIndex || focusedTask.status === 'confirmed';
                  const isCurrent = idx === stepIndex && focusedTask.status !== 'confirmed';
                  return (
                    <div key={idx} className="stepper-row">
                      <div
                        className={`stepper-dot ${
                          isDone
                            ? 'stepper-dot--done'
                            : isCurrent
                              ? 'stepper-dot--active'
                              : 'stepper-dot--todo'
                        }`}
                      >
                        {isDone ? <Check size={14} strokeWidth={2.8} /> : idx + 1}
                      </div>
                      <div style={{ flex: 1 }}>
                        <div
                          style={{
                            fontSize: 14,
                            fontWeight: isCurrent || isDone ? 700 : 500,
                            color: isCurrent || isDone ? '#14221D' : '#7C8C86',
                          }}
                        >
                          {s.title}
                        </div>
                        <div style={{ fontSize: 12.5, color: '#4B5E57', lineHeight: 1.35 }}>
                          {s.desc}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Delivery Cash Summary & Confirm / Dispute */}
            {(focusedTask.status === 'delivered' ||
              focusedTask.status === 'confirmed' ||
              focusedTask.status === 'rt_review') && (
              <div className="card" style={{ border: '1.5px solid #D6E4DC' }}>
                <div className="section-label" style={{ marginBottom: 8 }}>
                  <span>{lang === 'id' ? 'Ringkasan Tunai di Pintu' : 'Doorstep Cash Summary'}</span>
                  <span className="pill pill--sage" style={{ background: '#F1F5F2', color: '#0F5C43' }}>
                    {lang === 'id' ? 'Tunai Tatap Muka' : 'Hand-to-Hand Cash'}
                  </span>
                </div>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: 10,
                    background: '#F8F7F4',
                    padding: 11,
                    borderRadius: 13,
                  }}
                >
                  <div>
                    <div style={{ fontSize: 12, color: '#4B5E57' }}>
                      {lang === 'id' ? 'Uang diterima' : 'Cash received'}
                    </div>
                    <div style={{ fontSize: 16, fontWeight: 700, color: '#14221D', marginTop: 2 }}>
                      {focusedTask.cash_received_idr !== null
                        ? formatIdr(focusedTask.cash_received_idr)
                        : '-'}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: 12, color: '#4B5E57' }}>
                      {lang === 'id' ? 'Kembalian' : 'Change returned'}
                    </div>
                    <div style={{ fontSize: 16, fontWeight: 700, color: '#0F5C43', marginTop: 2 }}>
                      {focusedTask.change_returned_idr !== null
                        ? formatIdr(focusedTask.change_returned_idr)
                        : '-'}
                    </div>
                  </div>
                </div>

                {focusedTask.errand_type === 'pharmacy' ? (
                  <div className="banner banner--teal" style={{ marginTop: 10, fontSize: 12.5 }}>
                    <ShieldOff size={16} style={{ flexShrink: 0, marginTop: 1 }} />
                    <span>
                      {lang === 'id'
                        ? 'Foto struk apotek tidak disimpan demi melindungi kerahasiaan obat (UU PDP).'
                        : 'Pharmacy receipts are never stored to protect medicine confidentiality (UU PDP).'}
                    </span>
                  </div>
                ) : focusedTask.receipt_preview_data_url ? (
                  <button
                    type="button"
                    onClick={() => setShowReceiptModal(focusedTask.receipt_preview_data_url!)}
                    style={{
                      marginTop: 10,
                      width: '100%',
                      border: '1px solid #D6E4DC',
                      background: '#F1F5F2',
                      borderRadius: 13,
                      padding: 10,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      cursor: 'pointer',
                      textAlign: 'left',
                    }}
                  >
                    <img
                      src={focusedTask.receipt_preview_data_url}
                      alt="Struk belanja"
                      style={{
                        width: 42,
                        height: 52,
                        objectFit: 'cover',
                        borderRadius: 8,
                        border: '1px solid #CBD5D0',
                      }}
                    />
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 13.5, fontWeight: 700, color: '#0F5C43' }}>
                        {lang === 'id' ? 'Lihat foto struk belanja' : 'View non-medical receipt photo'}
                      </div>
                      <div style={{ fontSize: 11.5, color: '#4B5E57' }}>
                        {lang === 'id'
                          ? 'Disimpan privat · dihapus otomatis 90 hari'
                          : 'Private bucket · auto-purged in 90 days'}
                      </div>
                    </div>
                    <ChevronRight size={17} color="#0F5C43" />
                  </button>
                ) : null}

                {focusedTask.status === 'delivered' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 9, marginTop: 14 }}>
                    <button
                      type="button"
                      className="btn-primary"
                      onClick={() => {
                        triggerHaptic(22);
                        onConfirmTask(focusedTask.id);
                      }}
                    >
                      <CheckCircle2 size={21} />
                      {lang === 'id' ? 'Sudah diterima' : 'Received'}
                    </button>
                    <button
                      type="button"
                      className="btn-muted-outline"
                      style={{ color: '#C2410C', borderColor: '#FDBA74' }}
                      onClick={() => setShowDisputeSheet(true)}
                    >
                      <AlertCircle size={17} />
                      {lang === 'id' ? 'Ada kendala (Laporkan ke RT)' : 'Report issue to RT'}
                    </button>
                  </div>
                )}

                {focusedTask.status === 'confirmed' && (
                  <div className="banner banner--emerald" style={{ marginTop: 12 }}>
                    <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: 1 }} />
                    <div>
                      <strong>{lang === 'id' ? 'Terkonfirmasi selesai.' : 'Confirmed & closed.'}</strong>{' '}
                      {lang === 'id'
                        ? 'Akses alamat dan telepon relawan sudah dicabut otomatis.'
                        : 'Volunteer access to your address and phone has been revoked.'}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Cancel option while still open or escalated */}
            {(focusedTask.status === 'open' || focusedTask.status === 'escalated') && (
              <button
                type="button"
                className="btn-muted-outline"
                onClick={() => {
                  triggerHaptic(14);
                  onCancelTask(focusedTask.id);
                }}
              >
                {lang === 'id' ? 'Batalkan permintaan ini' : 'Cancel this request'}
              </button>
            )}
          </div>
        </div>

        {!embeddedInRt && <EmergencyBar lang={lang} />}

        {/* Caregiver -> Senior Bridge Sheet */}
        {showBridgeSheet && resident && (
          <div
            className="sheet-backdrop"
            onClick={() => setShowBridgeSheet(false)}
            role="dialog"
            aria-modal="true"
          >
            <div className="sheet-panel" onClick={(e) => e.stopPropagation()}>
              <div className="sheet-handle" />
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
                <div style={{ fontSize: 16.5, fontWeight: 700 }}>
                  {lang === 'id'
                    ? `Kabari ${resident.full_name}`
                    : `Inform ${resident.full_name}`}
                </div>
                <button
                  type="button"
                  onClick={() => setShowBridgeSheet(false)}
                  style={{
                    border: 'none',
                    background: '#F1F5F2',
                    width: 32,
                    height: 32,
                    borderRadius: 99,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <X size={17} />
                </button>
              </div>
              <p style={{ margin: '0 0 10px', fontSize: 13, color: '#4B5E57', lineHeight: 1.4 }}>
                {lang === 'id'
                  ? 'Lansia tidak perlu membuka tautan pelacakan. Kirim teks WA singkat atau telepon agar siap menerima tetangga terverifikasi di pintu:'
                  : 'Seniors do not need to open tracking links. Send a quick familiar WhatsApp text or phone call so they know which verified neighbor is coming:'}
              </p>
              <div
                style={{
                  background: '#F1F5F2',
                  border: '1px solid #D6E4DC',
                  borderRadius: 14,
                  padding: 12,
                  fontSize: 13,
                  lineHeight: 1.45,
                  color: '#14221D',
                  marginBottom: 12,
                }}
              >
                {caregiverBridgeText}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
                <a
                  href={`tel:${resident.phone.replace(/[^0-9+]/g, '')}`}
                  className="btn-primary btn-compact"
                  style={{ textDecoration: 'none' }}
                >
                  <Phone size={17} />
                  {lang === 'id'
                    ? `Telepon ${resident.phone}`
                    : `Call ${resident.phone}`}
                </a>
                <button
                  type="button"
                  className="btn-secondary btn-compact"
                  onClick={() => {
                    navigator.clipboard?.writeText(caregiverBridgeText).catch(() => {});
                    setCopiedBridge(true);
                    triggerHaptic(12);
                  }}
                >
                  {copiedBridge ? <Check size={17} /> : <Copy size={17} />}
                  {copiedBridge
                    ? lang === 'id'
                      ? 'Teks WA tersalin!'
                      : 'WhatsApp text copied!'
                    : lang === 'id'
                      ? 'Salin pesan WhatsApp siap kirim'
                      : 'Copy ready-to-send WhatsApp text'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Dispute Sheet */}
        {showDisputeSheet && (
          <div
            className="sheet-backdrop"
            onClick={() => setShowDisputeSheet(false)}
            role="dialog"
            aria-modal="true"
          >
            <div className="sheet-panel" onClick={(e) => e.stopPropagation()}>
              <div className="sheet-handle" />
              <div style={{ fontSize: 17, fontWeight: 700, marginBottom: 6 }}>
                {lang === 'id' ? 'Laporkan kendala ke Ketua RT 07' : 'Report issue to RT 07 Officer'}
              </div>
              <p style={{ margin: '0 0 12px', fontSize: 13, color: '#4B5E57' }}>
                {lang === 'id'
                  ? 'Pak Hendra (Ketua RT 07) akan menerima notifikasi untuk menelepon dan membantu menyelesaikan secara kekeluargaan.'
                  : 'Pak Hendra (RT 07 Officer) will be notified to call both parties and resolve this calmly.'}
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 14 }}>
                {[
                  {
                    code: 'not_received',
                    id: 'Barang belum sampai di rumah',
                    en: 'Items have not arrived yet',
                  },
                  {
                    code: 'item_mismatch',
                    id: 'Barang kurang atau tidak sesuai',
                    en: 'Items missing or mismatched',
                  },
                  {
                    code: 'cash_change_issue',
                    id: 'Selisih uang tunai / kembalian',
                    en: 'Cash or change discrepancy',
                  },
                ].map((opt) => (
                  <button
                    key={opt.code}
                    type="button"
                    onClick={() => setDisputeReason(opt.code)}
                    style={{
                      padding: '12px 13px',
                      borderRadius: 13,
                      border: `1.5px solid ${disputeReason === opt.code ? '#C2410C' : '#E6E4DD'}`,
                      background: disputeReason === opt.code ? '#FFEDD5' : '#FFFFFF',
                      textAlign: 'left',
                      fontWeight: 600,
                      fontSize: 14,
                      color: '#14221D',
                      cursor: 'pointer',
                    }}
                  >
                    {lang === 'id' ? opt.id : opt.en}
                  </button>
                ))}
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="btn-muted-outline"
                  onClick={() => setShowDisputeSheet(false)}
                >
                  {lang === 'id' ? 'Batal' : 'Cancel'}
                </button>
                <button
                  type="button"
                  className="btn-primary btn-compact"
                  style={{ background: '#C2410C', boxShadow: 'none' }}
                  onClick={() => {
                    onDisputeTask(focusedTask.id, disputeReason);
                    setShowDisputeSheet(false);
                  }}
                >
                  {lang === 'id' ? 'Kirim ke RT 07' : 'Send to RT 07'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Receipt Preview Modal */}
        {showReceiptModal && (
          <div
            className="sheet-backdrop"
            onClick={() => setShowReceiptModal(null)}
            role="dialog"
            aria-modal="true"
          >
            <div className="sheet-panel" onClick={(e) => e.stopPropagation()}>
              <div className="sheet-handle" />
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
                <span style={{ fontWeight: 700, fontSize: 15 }}>
                  {lang === 'id' ? 'Foto Struk (Bucket Privat)' : 'Receipt Photo (Private Bucket)'}
                </span>
                <button
                  type="button"
                  onClick={() => setShowReceiptModal(null)}
                  style={{ border: 'none', background: 'transparent', cursor: 'pointer' }}
                >
                  <X size={20} />
                </button>
              </div>
              <img
                src={showReceiptModal}
                alt="Struk belanja"
                style={{
                  width: '100%',
                  borderRadius: 14,
                  border: '1px solid #E6E4DD',
                  display: 'block',
                }}
              />
            </div>
          </div>
        )}
      </div>
    );
  }

  // --- MAIN SCREEN A: REQUEST SUBMISSION FORM ---
  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {!embeddedInRt && (
        <div className="civic-header">
          <div className="civic-top-row">
            <button
              type="button"
              className="brand-pill"
              onClick={onOpenRoleDrawer}
              title="Switch demo persona"
              style={{ cursor: 'pointer' }}
            >
              <BrandMark size={22} />
              <span>TerasBantu</span>
              <ChevronDown size={14} />
            </button>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <button
                type="button"
                className="icon-btn-glass"
                onClick={() => setSubView('history')}
                aria-label="Riwayat dan Privasi"
                title={lang === 'id' ? 'Riwayat & Privasi' : 'History & Privacy'}
              >
                <History size={15} />
                <span>{lang === 'id' ? 'Riwayat' : 'History'}</span>
              </button>
              <div className="lang-switch" role="group" aria-label="Language">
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
          </div>

          <h1 className="hero-greeting">{UI_TEXT.screenAGreeting[lang]}</h1>

          <button
            type="button"
            className="assisted-pill"
            onClick={() => {
              if (linkedResidents.length > 1) {
                setShowResidentPicker(true);
              }
            }}
          >
            <UserCheck size={15} />
            <span>
              {UI_TEXT.screenAForLabel[lang]}{' '}
              <strong>{currentResident?.full_name ?? caller.full_name}</strong> (RT{' '}
              {currentResident?.rt_number ?? caller.rt_number})
            </span>
            {linkedResidents.length > 1 && <ChevronDown size={14} />}
          </button>
        </div>
      )}

      <div className="phone-scroll">
        <div className="page-body">
          {/* Embedded RT Assisted Resident Selector */}
          {embeddedInRt && (
            <div className="card" style={{ background: '#F1F5F2', borderColor: '#D6E4DC' }}>
              <div style={{ fontSize: 12.5, fontWeight: 700, color: '#0F5C43', marginBottom: 6 }}>
                {lang === 'id'
                  ? 'Mode Bantu Ajukan (Warga Tanpa Ponsel / Dibantu RT)'
                  : 'RT-Assisted Mode (For Residents Without a Smartphone)'}
              </div>
              <select
                className="field-input"
                value={selectedResidentId}
                onChange={(e) => setSelectedResidentId(e.target.value)}
                aria-label="Pilih warga"
              >
                {linkedResidents.map((res) => (
                  <option key={res.resident_id} value={res.resident_id}>
                    {res.full_name} {res.has_smartphone ? '' : '(Tanpa ponsel)'} — RT {res.rt_number}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Active Request Quick Banner if requester has ongoing errands */}
          {!embeddedInRt && activeTasks.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setFocusedTaskId(activeTasks[0].id);
                setSubView('active');
              }}
              style={{
                width: '100%',
                border: '1.5px solid #0F5C43',
                background: '#E6F4EE',
                borderRadius: 16,
                padding: '11px 13px',
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                textAlign: 'left',
                cursor: 'pointer',
              }}
            >
              <ErrandIcon type={activeTasks[0].errand_type} size={19} circleSize={38} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: '#0F5C43' }}>
                  {lang === 'id'
                    ? `Permintaan aktif (${activeTasks.length}) · Ketuk lihat status`
                    : `Active request (${activeTasks.length}) · Tap to track`}
                </div>
                <div
                  style={{
                    fontSize: 13.5,
                    fontWeight: 700,
                    color: '#14221D',
                    marginTop: 1,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {ERRAND_COPY[activeTasks[0].errand_type].label[lang]} ·{' '}
                  {STATUS_COPY[activeTasks[0].status].label[lang]}
                </div>
              </div>
              <ChevronRight size={18} color="#0F5C43" />
            </button>
          )}

          {/* Caregiver unlinked safety guard */}
          {caller.role === 'caregiver' && linkedResidents.length === 0 && (
            <div className="banner banner--orange">
              <AlertCircle size={19} style={{ flexShrink: 0, marginTop: 1 }} />
              <div>
                {lang === 'id'
                  ? 'Akun keluarga Anda belum ditautkan ke warga oleh Ketua RT 07. Hubungi Pak Hendra untuk penautan.'
                  : 'Your caregiver account is not linked to a resident by RT 07 Officer yet. Ask Pak Hendra to link your account.'}
              </div>
            </div>
          )}

          {/* Step 1: 2x2 Tactile Errand Grid */}
          <div>
            <div className="section-label">
              <span>{lang === 'id' ? '1. Pilih jenis bantuan' : '1. Choose errand type'}</span>
              <span style={{ fontSize: 12, color: '#4B5E57', fontWeight: 500 }}>
                {lang === 'id' ? 'Tanpa mengetik' : 'Zero typing'}
              </span>
            </div>
            <div className="errand-grid">
              {ERRAND_ORDER.map((type) => {
                const isSelected = selectedErrand === type;
                const copy = ERRAND_COPY[type];
                return (
                  <button
                    key={type}
                    type="button"
                    className={`errand-tile ${isSelected ? 'errand-tile--selected' : ''}`}
                    aria-pressed={isSelected}
                    onClick={() => {
                      triggerHaptic(10);
                      setSelectedErrand(type);
                    }}
                  >
                    {isSelected && (
                      <div className="errand-check-badge">
                        <Check size={14} strokeWidth={3} />
                      </div>
                    )}
                    <ErrandIcon type={type} size={23} circleSize={46} />
                    <div>
                      <div className="errand-tile-title">{copy.label[lang]}</div>
                      <div className="errand-tile-sub">{copy.subtitle[lang]}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Pharmacy Privacy Guard Banner (strictly hides note input) */}
          {selectedErrand === 'pharmacy' && (
            <div className="banner banner--teal">
              <ShieldCheck size={20} style={{ flexShrink: 0, marginTop: 1 }} />
              <div>{UI_TEXT.screenAPharmacyNotice[lang]}</div>
            </div>
          )}

          {/* Optional non-medical note for Caregiver / RT only (NEVER for pharmacy) */}
          {isCaregiverOrRt && selectedErrand && selectedErrand !== 'pharmacy' && (
            <div className="card" style={{ padding: 12 }}>
              <label className="field-label" htmlFor="non-medical-note">
                {UI_TEXT.screenANoteLabel[lang]}
              </label>
              <input
                id="non-medical-note"
                type="text"
                maxLength={120}
                className="field-input"
                placeholder={UI_TEXT.screenANotePlaceholder[lang]}
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </div>
          )}

          {/* Step 2: Time Window Selector */}
          <div>
            <div className="section-label">
              <span>{`2. ${UI_TEXT.screenAWhenTitle[lang]}`}</span>
              {selectedTime && (
                <span style={{ fontSize: 11.5, color: '#0F5C43', fontWeight: 600 }}>
                  {TIME_WINDOW_COPY[selectedTime].escalateHint[lang]}
                </span>
              )}
            </div>
            <div className="time-grid">
              {TIME_ORDER.map((tw) => {
                const isSelected = selectedTime === tw;
                const Icon =
                  tw === 'asap'
                    ? Zap
                    : tw === 'today_10_12'
                      ? Clock
                      : tw === 'tomorrow_morning'
                        ? Sun
                        : Sunset;
                return (
                  <button
                    key={tw}
                    type="button"
                    className={`time-pill ${isSelected ? 'time-pill--selected' : ''}`}
                    aria-pressed={isSelected}
                    onClick={() => {
                      triggerHaptic(10);
                      setSelectedTime(tw);
                    }}
                  >
                    <Icon size={16} />
                    <span>{TIME_WINDOW_COPY[tw].label[lang]}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Live TTS Spoken Readback Bubble */}
          {spokenPreview && (
            <div className="banner banner--sage" style={{ fontSize: 13 }}>
              <Volume2 size={18} color="#0F5C43" style={{ flexShrink: 0, marginTop: 1 }} />
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 700, color: '#0F5C43', fontSize: 12, marginBottom: 2 }}>
                  {isSpeaking
                    ? lang === 'id'
                      ? 'Suara perangkat sedang membacakan:'
                      : 'On-device TTS speaking:'
                    : lang === 'id'
                      ? 'Teks yang baru dibacakan:'
                      : 'Last read-back:'}
                </div>
                <div>“{spokenPreview}”</div>
              </div>
            </div>
          )}

          {/* Step 3: Action Stack (TTS Read-back + Primary Send CTA) */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <button
              type="button"
              className="btn-secondary"
              onClick={handleReadBack}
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
                  <span>{UI_TEXT.screenAReadingNow[lang]}</span>
                </>
              ) : (
                <>
                  <Volume2 size={20} />
                  <span>{UI_TEXT.screenAReadBackBtn[lang]}</span>
                </>
              )}
            </button>

            <button
              type="button"
              className="btn-primary"
              disabled={!selectedErrand || !selectedTime || !currentResident}
              onClick={handleSubmit}
            >
              <Send size={20} />
              <span>{UI_TEXT.screenASendBtn[lang]}</span>
            </button>

            <div
              style={{
                textAlign: 'center',
                fontSize: 12,
                color: '#4B5E57',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 5,
              }}
            >
              <Sparkles size={13} color="#0F5C43" />
              {lang === 'id'
                ? `Tunai langsung di pintu (maks. ${formatIdr(rtCashCap)}) · Tanpa biaya aplikasi`
                : `Direct hand-to-hand cash at door (max ${formatIdr(rtCashCap)}) · Zero fees`}
            </div>
          </div>
        </div>
      </div>

      {/* Permanent Docked Emergency 112 Footer (NEVER hidden on Screen A) */}
      {!embeddedInRt && <EmergencyBar lang={lang} />}

      {/* Linked Resident Picker Sheet (for Caregivers / RT) */}
      {showResidentPicker && (
        <div
          className="sheet-backdrop"
          onClick={() => setShowResidentPicker(false)}
          role="dialog"
          aria-modal="true"
        >
          <div className="sheet-panel" onClick={(e) => e.stopPropagation()}>
            <div className="sheet-handle" />
            <div style={{ fontSize: 16.5, fontWeight: 700, marginBottom: 10 }}>
              {lang === 'id' ? 'Pilih warga yang dibantu' : 'Select linked resident'}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {linkedResidents.map((res) => (
                <button
                  key={res.resident_id}
                  type="button"
                  onClick={() => {
                    setSelectedResidentId(res.resident_id);
                    setShowResidentPicker(false);
                  }}
                  style={{
                    padding: '12px 13px',
                    borderRadius: 14,
                    border: `1.5px solid ${
                      res.resident_id === selectedResidentId ? '#0F5C43' : '#E6E4DD'
                    }`,
                    background: res.resident_id === selectedResidentId ? '#E6F4EE' : '#FFFFFF',
                    textAlign: 'left',
                    cursor: 'pointer',
                  }}
                >
                  <div style={{ fontWeight: 700, fontSize: 15, color: '#14221D' }}>
                    {res.full_name}
                  </div>
                  <div style={{ fontSize: 12.5, color: '#4B5E57' }}>
                    RT {res.rt_number} / RW {res.rw_number}
                    {!res.has_smartphone
                      ? lang === 'id'
                        ? ' · Tanpa ponsel'
                        : ' · No smartphone'
                      : ''}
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
