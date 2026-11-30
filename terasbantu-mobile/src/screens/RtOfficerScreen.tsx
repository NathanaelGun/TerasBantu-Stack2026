import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BadgeCheck,
  Banknote,
  Bell,
  CalendarClock,
  CheckCircle2,
  ChevronRight,
  Clock,
  FileSpreadsheet,
  HandHeart,
  Link2,
  MapPin,
  Phone,
  PlusCircle,
  ScrollText,
  ShieldCheck,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { CategoryGlyph } from '../components/CategoryGlyph';
import { EmergencyTopBar } from '../components/EmergencyTopBar';
import {
  getEffectiveNowMs,
  getProfile,
  getRtCashCap,
  queryResidentPrivate,
  queryVisibleEvents,
  queryVisibleTasks,
} from '../core/engine';
import {
  ERRAND_COPY,
  EVENT_COPY,
  formatIdr,
  formatRelativeMinutes,
  formatShortIdr,
  formatTaskTimeLabel,
} from '../core/l10n';
import { triggerHaptic } from '../core/tts';
import type {
  AppLanguage,
  DemoDatabase,
  ErrandType,
  Profile,
  Task,
  TimeWindowType,
} from '../core/types';
import { RequesterScreen } from './RequesterScreen';

interface RtOfficerScreenProps {
  db: DemoDatabase;
  caller: Profile;
  lang: AppLanguage;
  onToggleLang: (lang: AppLanguage) => void;
  onOpenRoleDrawer: () => void;
  onAssignOrHandle: (taskId: string, assigneeId: string) => void;
  onResolveReview: (taskId: string, resolutionNote: string) => void;
  onMarkDelivered: (params: {
    taskId: string;
    cashReceivedIdr: number;
    changeReturnedIdr: number;
    receiptPath?: string | null;
    receiptPreviewDataUrl?: string | null;
  }) => string | null;
  onVerifyVolunteer: (volunteerId: string, verified: boolean) => void;
  onSuspendVolunteer: (volunteerId: string, suspended: boolean) => void;
  onLinkCaregiver: (residentId: string, caregiverId: string | null) => void;
  onUpdateCashCap: (newCapIdr: number) => void;
  onCreateAssistedTask: (params: {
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

const CASH_CAP_PRESETS = [100000, 150000, 200000, 300000];

export const RtOfficerScreen: React.FC<RtOfficerScreenProps> = ({
  db,
  caller,
  lang,
  onToggleLang,
  onOpenRoleDrawer,
  onAssignOrHandle,
  onResolveReview,
  onMarkDelivered,
  onVerifyVolunteer,
  onSuspendVolunteer,
  onLinkCaregiver,
  onUpdateCashCap,
  onCreateAssistedTask,
  onConfirmTask,
  onDisputeTask,
  onCancelTask,
  onRequestDeletion,
}) => {
  const [tab, setTab] = useState<'exceptions' | 'manage' | 'assist'>('exceptions');
  const [assignModalTask, setAssignModalTask] = useState<Task | null>(null);
  const [resolveModalTask, setResolveModalTask] = useState<Task | null>(null);
  const [resolutionNote, setResolutionNote] = useState('');
  const [directDeliverTask, setDirectDeliverTask] = useState<Task | null>(null);
  const [cashReceived, setCashReceived] = useState('50000');
  const [changeReturned, setChangeReturned] = useState('5000');
  const [deliverError, setDeliverError] = useState<string | null>(null);

  const [showCaregiverSheet, setShowCaregiverSheet] = useState(false);
  const [showAuditSheet, setShowAuditSheet] = useState(false);
  const [showPhase2Sheet, setShowPhase2Sheet] = useState(false);

  const rtTasks = useMemo(() => queryVisibleTasks(db, caller.id), [db, caller.id]);
  const escalatedTasks = useMemo(
    () => rtTasks.filter((t) => t.status === 'escalated'),
    [rtTasks]
  );
  const reviewTasks = useMemo(
    () => rtTasks.filter((t) => t.status === 'rt_review'),
    [rtTasks]
  );
  const rtDirectClaimedTasks = useMemo(
    () => rtTasks.filter((t) => t.status === 'claimed' && t.assignee_id === caller.id),
    [rtTasks, caller.id]
  );
  const exceptionCount = escalatedTasks.length + reviewTasks.length;

  const rwVolunteers = useMemo(
    () => db.profiles.filter((p) => p.role === 'volunteer' && p.rw_number === caller.rw_number),
    [db.profiles, caller.rw_number]
  );
  const verifiedRwVolunteers = useMemo(
    () => rwVolunteers.filter((v) => v.verified_by !== null && !v.is_suspended),
    [rwVolunteers]
  );
  const rtResidents = useMemo(
    () =>
      db.resident_private.filter(
        (r) => r.rt_number === caller.rt_number && r.rw_number === caller.rw_number
      ),
    [db.resident_private, caller.rt_number, caller.rw_number]
  );
  const caregivers = useMemo(
    () => db.profiles.filter((p) => p.role === 'caregiver' && p.rw_number === caller.rw_number),
    [db.profiles, caller.rw_number]
  );
  const rtEvents = useMemo(() => queryVisibleEvents(db, caller.id), [db, caller.id]);

  const rtCashCap = getRtCashCap(db, caller.rt_number, caller.rw_number);
  const nowMs = getEffectiveNowMs(db);
  const linkedCount = rtResidents.filter((r) => r.caregiver_id !== null).length;

  const handleDirectDeliverSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!directDeliverTask) return;
    const err = onMarkDelivered({
      taskId: directDeliverTask.id,
      cashReceivedIdr: Number(cashReceived),
      changeReturnedIdr: Number(changeReturned),
      receiptPath: null,
      receiptPreviewDataUrl: null,
    });
    if (err) {
      setDeliverError(err);
      return;
    }
    triggerHaptic(18);
    setDirectDeliverTask(null);
  };

  return (
    <div className="ref-screen">
      {/* Top Emergency 112 Blush Strip */}
      <EmergencyTopBar lang={lang} />

      {/* Deep Forest Emerald Curved Hero */}
      <header className="ref-hero ref-hero--compact">
        <span className="ref-hero-orb-1" aria-hidden="true" />
        <span className="ref-hero-orb-2" aria-hidden="true" />

        <div className="ref-hero-top">
          <button type="button" className="ref-rt-pill" onClick={onOpenRoleDrawer}>
            <span>
              RT {caller.rt_number} · RW {caller.rw_number} Sukajadi
            </span>
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span
              className="pill"
              style={{
                background: exceptionCount > 0 ? '#DF582B' : '#E4F4EC',
                color: exceptionCount > 0 ? '#FFFFFF' : '#135B41',
                fontSize: 11,
                padding: '4px 9px',
              }}
            >
              {exceptionCount > 0
                ? lang === 'id'
                  ? `${exceptionCount} Tindakan`
                  : `${exceptionCount} Action`
                : lang === 'id'
                  ? 'Aman'
                  : 'Clear'}
            </span>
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
          </div>
        </div>

        <h1 className="ref-hero-title">
          {lang === 'id' ? `Halo, ${caller.full_name}` : `Hello, ${caller.full_name}`}
        </h1>
        <p className="ref-hero-sub">
          {tab === 'exceptions'
            ? lang === 'id'
              ? 'Pantauan RT 07 · Hanya menampilkan permintaan yang perlu tindakan.'
              : 'RT 07 Oversight · Showing only exceptions needing action.'
            : tab === 'manage'
              ? lang === 'id'
                ? 'Verifikasi relawan tatap muka, batas tunai & tautan keluarga.'
                : 'In-person volunteer verification, cash cap & caregiver links.'
              : lang === 'id'
                ? 'Ajukan bantuan mewakili warga lansia tanpa ponsel.'
                : 'Submit requests for older residents without smartphones.'}
        </p>
      </header>

      {/* TAB 3: RT-ASSISTED SUBMISSION */}
      {tab === 'assist' ? (
        <div
          style={{
            position: 'relative',
            zIndex: 2,
            flex: 1,
            minHeight: 0,
            marginTop: -18,
            background: '#FFFFFF',
            borderTopLeftRadius: 26,
            borderTopRightRadius: 26,
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <RequesterScreen
            db={db}
            caller={caller}
            lang={lang}
            embeddedInRt
            onToggleLang={onToggleLang}
            onOpenRoleDrawer={onOpenRoleDrawer}
            onCreateTask={onCreateAssistedTask}
            onConfirmTask={onConfirmTask}
            onDisputeTask={onDisputeTask}
            onCancelTask={onCancelTask}
            onRequestDeletion={onRequestDeletion}
          />
        </div>
      ) : (
        <div className="ref-sheet">
          {/* =====================================================
              TAB 1: PERLU TINDAKAN (Exceptions Only — 0px Scroll)
              ===================================================== */}
          {tab === 'exceptions' && (
            <>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 9, flex: 1, minHeight: 0, overflowY: 'auto' }}>
                {rtDirectClaimedTasks.map((task) => {
                  const resident = queryResidentPrivate(db, caller.id, task.resident_id);
                  return (
                    <div key={task.id} className="civic-card civic-card--active" style={{ padding: '10px 12px' }}>
                      <span className="pill pill--emerald" style={{ marginBottom: 6 }}>
                        {lang === 'id' ? 'Anda tangani langsung' : 'Handling directly'}
                      </span>
                      <div style={{ fontSize: 14.5, fontWeight: 700 }}>
                        {ERRAND_COPY[task.errand_type].label[lang]} · {resident?.full_name}
                      </div>
                      <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                        {resident && (
                          <a
                            href={`tel:${resident.phone.replace(/[^0-9+]/g, '')}`}
                            className="senior-tts-btn"
                            style={{ flex: 1, minHeight: 38, fontSize: 13, textDecoration: 'none' }}
                          >
                            <Phone size={14} /> {lang === 'id' ? 'Telepon' : 'Call'}
                          </a>
                        )}
                        <button
                          type="button"
                          className="ref-cta-btn"
                          style={{ flex: 1.4, minHeight: 38, fontSize: 13 }}
                          onClick={() => {
                            setDirectDeliverTask(task);
                            setDeliverError(null);
                          }}
                        >
                          <CheckCircle2 size={15} /> {lang === 'id' ? 'Tandai Diantar' : 'Delivered'}
                        </button>
                      </div>
                    </div>
                  );
                })}

                {escalatedTasks.map((task) => {
                  const resident = queryResidentPrivate(db, caller.id, task.resident_id);
                  const waitMin = Math.max(
                    15,
                    Math.round((nowMs - new Date(task.created_at).getTime()) / 60000)
                  );
                  return (
                    <div
                      key={task.id}
                      className="civic-card"
                      style={{ padding: '10px 12px', borderColor: '#F6C6B4', borderLeft: '4px solid #DF582B' }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 7 }}>
                        <span className="pill" style={{ background: '#FDECE6', color: '#DF582B' }}>
                          <Clock size={11} />
                          {lang === 'id' ? `Belum diambil ${waitMin} mnt` : `Unclaimed ${waitMin}m`}
                        </span>
                        <span style={{ fontSize: 11.5, color: '#6B7872', fontWeight: 600 }}>
                          {formatTaskTimeLabel(task.time_window, task.window_start_at, lang)}
                        </span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div className={`ref-cat-badge ref-cat-badge--${task.errand_type}`} style={{ width: 36, height: 36 }}>
                          <CategoryGlyph type={task.errand_type} size={18} />
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontSize: 14.5, fontWeight: 700, color: '#16231E' }}>
                            {ERRAND_COPY[task.errand_type].label[lang]} ·{' '}
                            {resident?.full_name.split(' ').slice(0, 2).join(' ')}
                          </div>
                          {resident && (
                            <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 12, color: '#6B7872', marginTop: 1 }}>
                              <MapPin size={12} color="#DF582B" style={{ flexShrink: 0 }} />
                              <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                {resident.address}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: 8, marginTop: 9 }}>
                        <button
                          type="button"
                          className="ref-cta-btn"
                          style={{ flex: 1.1, minHeight: 38, padding: '6px 10px', fontSize: 13 }}
                          onClick={() => setAssignModalTask(task)}
                        >
                          <UserCheck size={14} />
                          <span>{lang === 'id' ? 'Tugaskan' : 'Assign'}</span>
                        </button>
                        <button
                          type="button"
                          className="senior-tts-btn"
                          style={{ flex: 1, minHeight: 38, padding: '6px 10px', fontSize: 13 }}
                          onClick={() => onAssignOrHandle(task.id, caller.id)}
                        >
                          <HandHeart size={14} />
                          <span>{lang === 'id' ? 'Saya tangani' : 'Handle'}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}

                {reviewTasks.map((task) => {
                  const resident = queryResidentPrivate(db, caller.id, task.resident_id);
                  const volunteer = getProfile(db, task.assignee_id);
                  return (
                    <div
                      key={task.id}
                      className="civic-card"
                      style={{ padding: '10px 12px', borderColor: '#F7D7A8', borderLeft: '4px solid #D17300' }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 7 }}>
                        <span className="pill" style={{ background: '#FEF0DC', color: '#D17300' }}>
                          <AlertTriangle size={11} />
                          {task.dispute_reason
                            ? lang === 'id'
                              ? 'Kendala dilaporkan'
                              : 'Issue reported'
                            : lang === 'id'
                              ? 'Belum dikonfirmasi 24 jam'
                              : 'Unconfirmed > 24h'}
                        </span>
                        <span style={{ fontSize: 11.5, color: '#6B7872' }}>
                          {task.delivered_at ? formatRelativeMinutes(task.delivered_at, nowMs, lang) : ''}
                        </span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div className={`ref-cat-badge ref-cat-badge--${task.errand_type}`} style={{ width: 36, height: 36 }}>
                          <CategoryGlyph type={task.errand_type} size={18} />
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontSize: 14.5, fontWeight: 700 }}>
                            {ERRAND_COPY[task.errand_type].label[lang]} ·{' '}
                            {resident?.full_name.split(' ').slice(0, 2).join(' ')}
                          </div>
                          <div style={{ fontSize: 12, color: '#6B7872', marginTop: 1 }}>
                            {lang === 'id' ? 'Relawan: ' : 'Volunteer: '}
                            <strong>{volunteer?.full_name.split(' ')[0] ?? '-'}</strong>
                            {task.cash_received_idr !== null
                              ? ` · ${formatIdr(task.cash_received_idr)} (kembali ${formatIdr(task.change_returned_idr ?? 0)})`
                              : ''}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        className="ref-cta-btn"
                        style={{ marginTop: 9, minHeight: 38, fontSize: 13, background: '#D17300', boxShadow: 'none' }}
                        onClick={() => {
                          setResolveModalTask(task);
                          setResolutionNote(
                            lang === 'id'
                              ? 'Sudah ditelepon, barang dan kembalian diterima baik oleh warga.'
                              : 'Confirmed via phone call; resident received items safely.'
                          );
                        }}
                      >
                        <Phone size={14} />
                        <span>{lang === 'id' ? 'Telepon & Catat Hasil' : 'Call & Record Outcome'}</span>
                      </button>
                    </div>
                  );
                })}

                {exceptionCount === 0 && rtDirectClaimedTasks.length === 0 && (
                  <div className="civic-card" style={{ textAlign: 'center', padding: '22px 14px' }}>
                    <CheckCircle2 size={28} color="#135B41" style={{ marginBottom: 6 }} />
                    <div style={{ fontSize: 15, fontWeight: 700 }}>
                      {lang === 'id' ? 'Semua permintaan RT 07 tertangani' : 'All RT 07 requests handled'}
                    </div>
                  </div>
                )}
              </div>

              {/* Compact Dark Emerald Weekly Summary Card */}
              <div className="rt-summary-card" style={{ padding: '11px 13px', borderRadius: 18 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 7 }}>
                  <span style={{ fontSize: 13, fontWeight: 700, color: '#E4F4EC' }}>
                    {lang === 'id' ? 'Ringkasan Mingguan RT 07' : 'RT 07 Weekly Summary'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowPhase2Sheet(true)}
                    style={{
                      border: '1px solid rgba(255,255,255,0.28)',
                      background: 'rgba(255,255,255,0.14)',
                      color: '#FFFFFF',
                      borderRadius: 99,
                      padding: '2px 8px',
                      fontSize: 10.5,
                      fontWeight: 700,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                      cursor: 'pointer',
                    }}
                  >
                    <FileSpreadsheet size={11} /> Phase 2
                  </button>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 7 }}>
                  {[
                    { num: '14', id: 'Permintaan', en: 'Requests' },
                    { num: '14', id: 'Tertangani', en: 'Owned' },
                    { num: '13', id: 'Konfirmasi', en: 'Confirmed' },
                  ].map((kpi) => (
                    <div key={kpi.id} style={{ background: 'rgba(255,255,255,0.11)', borderRadius: 10, padding: '5px 4px', textAlign: 'center' }}>
                      <div style={{ fontSize: 17, fontWeight: 700, lineHeight: 1.1 }}>{kpi.num}</div>
                      <div style={{ fontSize: 10.5, color: '#DCEFE4' }}>{lang === 'id' ? kpi.id : kpi.en}</div>
                    </div>
                  ))}
                </div>
                <div style={{ marginTop: 6, fontSize: 10.5, color: '#FDE68A', textAlign: 'center' }}>
                  {lang === 'id'
                    ? 'Pratinjau sintetis · Live SQL & CSV diselesaikan di Final Day'
                    : 'Synthetic preview · Live metrics & CSV reserved for Final Day'}
                </div>
              </div>
            </>
          )}

          {/* =====================================================
              TAB 2: KELOLA WARGA (Governance Hub — 0px Scroll)
              ===================================================== */}
          {tab === 'manage' && (
            <>
              <div className="civic-card" style={{ padding: '10px 12px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 7 }}>
                  <span style={{ fontSize: 14, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <BadgeCheck size={16} color="#135B41" />
                    {lang === 'id' ? 'Verifikasi Relawan Tatap Muka' : 'In-Person Verification'}
                  </span>
                  <span className="pill pill--emerald" style={{ fontSize: 10.5 }}>
                    {lang === 'id' ? 'Tanpa KTP' : 'No ID'}
                  </span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 7, maxHeight: 176, overflowY: 'auto' }}>
                  {rwVolunteers.map((vol) => {
                    const verified = vol.verified_by !== null;
                    return (
                      <div
                        key={vol.id}
                        style={{
                          border: '1px solid #E2EAE5',
                          borderRadius: 11,
                          padding: '7px 10px',
                          background: verified ? '#FAFDFB' : '#FFFDF7',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 8,
                        }}
                      >
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <div style={{ fontSize: 13.5, fontWeight: 700 }}>{vol.full_name}</div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 1 }}>
                            <span style={{ fontSize: 11.5, color: '#6B7872' }}>
                              {vol.community_group ?? 'RW 04'}
                            </span>
                            {verified && (
                              <button
                                type="button"
                                onClick={() => onSuspendVolunteer(vol.id, !vol.is_suspended)}
                                style={{
                                  border: 'none',
                                  background: 'transparent',
                                  padding: 0,
                                  fontSize: 11,
                                  fontWeight: 700,
                                  color: vol.is_suspended ? '#135B41' : '#C2272D',
                                  cursor: 'pointer',
                                  textDecoration: 'underline',
                                }}
                              >
                                {vol.is_suspended ? 'Aktifkan' : 'Tangguhkan'}
                              </button>
                            )}
                          </div>
                        </div>
                        <button
                          type="button"
                          aria-label={`Verify ${vol.full_name}`}
                          className={`switch-btn ${verified ? 'switch-btn--on' : 'switch-btn--off'}`}
                          onClick={() => onVerifyVolunteer(vol.id, !verified)}
                        >
                          <span className="switch-knob" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="civic-card" style={{ padding: '10px 12px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 7 }}>
                  <span style={{ fontSize: 14, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Banknote size={16} color="#D17300" />
                    {lang === 'id' ? 'Batas Tunai di Pintu' : 'Doorstep Cash Cap'}
                  </span>
                  <span className="pill" style={{ background: '#FDECE6', color: '#DF582B' }}>
                    {formatIdr(rtCashCap)}
                  </span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6 }}>
                  {CASH_CAP_PRESETS.map((cap) => {
                    const active = rtCashCap === cap;
                    return (
                      <button
                        key={cap}
                        type="button"
                        onClick={() => onUpdateCashCap(cap)}
                        style={{
                          minHeight: 36,
                          borderRadius: 10,
                          border: `1.5px solid ${active ? '#DF582B' : '#E2EAE5'}`,
                          background: active ? '#DF582B' : '#F4F6F5',
                          color: active ? '#FFFFFF' : '#16231E',
                          fontSize: 12.5,
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        {formatShortIdr(cap)}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <button
                  type="button"
                  className="setting-row-btn"
                  style={{ minHeight: 50, padding: '8px 11px' }}
                  onClick={() => setShowCaregiverSheet(true)}
                >
                  <div className="ref-cat-badge" style={{ background: '#3258E8', width: 34, height: 34 }}>
                    <Link2 size={16} color="#FFFFFF" />
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 14, fontWeight: 700 }}>
                      {lang === 'id' ? 'Tautkan Keluarga / Pendamping' : 'Link Caregivers'}
                    </div>
                    <div style={{ fontSize: 11.5, color: '#6B7872' }}>
                      {linkedCount}/{rtResidents.length} {lang === 'id' ? 'warga tertaut' : 'linked'}
                    </div>
                  </div>
                  <ChevronRight size={17} color="#6B7872" />
                </button>

                <button
                  type="button"
                  className="setting-row-btn"
                  style={{ minHeight: 50, padding: '8px 11px' }}
                  onClick={() => setShowAuditSheet(true)}
                >
                  <div className="ref-cat-badge" style={{ background: '#0B706B', width: 34, height: 34 }}>
                    <ScrollText size={16} color="#FFFFFF" />
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 14, fontWeight: 700 }}>
                      {lang === 'id' ? 'Log Audit RT 07 (Append-Only)' : 'RT 07 Audit Log'}
                    </div>
                    <div style={{ fontSize: 11.5, color: '#6B7872' }}>
                      {rtEvents.length} {lang === 'id' ? 'peristiwa · Zero PII' : 'events · Zero PII'}
                    </div>
                  </div>
                  <ChevronRight size={17} color="#6B7872" />
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {/* Bottom 3-Tab Navigation Bar with Orange Active Dot */}
      <nav className="ref-bottom-nav" aria-label="Navigasi pengurus RT">
        {[
          { key: 'exceptions' as const, icon: Bell, id: 'Tindakan', en: 'Action', badge: exceptionCount },
          { key: 'manage' as const, icon: Users, id: 'Kelola', en: 'Manage', badge: 0 },
          { key: 'assist' as const, icon: PlusCircle, id: 'Bantu Warga', en: 'Assist', badge: 0 },
        ].map((item) => {
          const active = tab === item.key;
          const Icon = item.icon;
          return (
            <button
              key={item.key}
              type="button"
              className={`ref-nav-item ${active ? 'ref-nav-item--active' : ''}`}
              onClick={() => {
                triggerHaptic(8);
                setTab(item.key);
              }}
            >
              <Icon size={20} strokeWidth={active ? 2.3 : 1.9} />
              <span>{lang === 'id' ? item.id : item.en}</span>
              {item.badge > 0 && <span className="ref-nav-badge">{item.badge}</span>}
              {active && <span className="ref-nav-dot" aria-hidden="true" />}
            </button>
          );
        })}
      </nav>

      {/* Modals & Sheets */}
      {assignModalTask && (
        <div className="sheet-backdrop" onClick={() => setAssignModalTask(null)} role="dialog" aria-modal="true">
          <div className="sheet-panel" onClick={(e) => e.stopPropagation()}>
            <div className="sheet-handle" />
            <div style={{ fontSize: 16.5, fontWeight: 700, marginBottom: 10 }}>
              {lang === 'id' ? 'Tugaskan Relawan RW 04' : 'Assign Verified Volunteer'}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {verifiedRwVolunteers.map((vol) => (
                <button
                  key={vol.id}
                  type="button"
                  className="setting-row-btn"
                  onClick={() => {
                    onAssignOrHandle(assignModalTask.id, vol.id);
                    setAssignModalTask(null);
                  }}
                >
                  <div className="ref-cat-badge" style={{ background: '#135B41', width: 36, height: 36 }}>
                    <UserCheck size={17} color="#FFFFFF" />
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 15, fontWeight: 700 }}>{vol.full_name}</div>
                    <div style={{ fontSize: 12, color: '#135B41', fontWeight: 600 }}>
                      {vol.community_group ?? 'RW 04'} · RT {vol.rt_number}
                    </div>
                  </div>
                  <span className="pill pill--emerald">{lang === 'id' ? 'Tugaskan' : 'Assign'}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {resolveModalTask && (
        <div className="sheet-backdrop" onClick={() => setResolveModalTask(null)} role="dialog" aria-modal="true">
          <div className="sheet-panel" onClick={(e) => e.stopPropagation()}>
            <div className="sheet-handle" />
            {(() => {
              const res = queryResidentPrivate(db, caller.id, resolveModalTask.resident_id);
              const vol = getProfile(db, resolveModalTask.assignee_id);
              return (
                <>
                  <div style={{ fontSize: 17, fontWeight: 700, marginBottom: 8 }}>
                    {lang === 'id' ? 'Telepon & Catat Hasil' : 'Call & Record Outcome'}
                  </div>
                  <div className="civic-card" style={{ background: '#F8F7F4', marginBottom: 10 }}>
                    <div style={{ fontSize: 13.5 }}><strong>Warga:</strong> {res?.full_name} ({res?.phone})</div>
                    <div style={{ fontSize: 13.5, marginTop: 2 }}><strong>Relawan:</strong> {vol?.full_name ?? '-'}</div>
                    {res && (
                      <a href={`tel:${res.phone.replace(/[^0-9+]/g, '')}`} className="senior-tts-btn" style={{ marginTop: 8, minHeight: 40, fontSize: 13.5, textDecoration: 'none' }}>
                        <Phone size={15} /> Telepon {res.full_name}
                      </a>
                    )}
                  </div>
                  <textarea
                    rows={3}
                    className="field-input"
                    style={{ minHeight: 70, resize: 'none', marginBottom: 11 }}
                    value={resolutionNote}
                    onChange={(e) => setResolutionNote(e.target.value)}
                  />
                  <button
                    type="button"
                    className="ref-cta-btn"
                    onClick={() => {
                      onResolveReview(resolveModalTask.id, resolutionNote);
                      setResolveModalTask(null);
                    }}
                  >
                    <ShieldCheck size={17} /> {lang === 'id' ? 'Tandai Tuntas' : 'Mark Resolved'}
                  </button>
                </>
              );
            })()}
          </div>
        </div>
      )}

      {directDeliverTask && (
        <div className="sheet-backdrop" onClick={() => setDirectDeliverTask(null)} role="dialog" aria-modal="true">
          <form className="sheet-panel" onClick={(e) => e.stopPropagation()} onSubmit={handleDirectDeliverSubmit}>
            <div className="sheet-handle" />
            <div style={{ fontSize: 17, fontWeight: 700, marginBottom: 10 }}>
              {lang === 'id' ? 'Catat Pengantaran RT' : 'Log Direct RT Delivery'}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 11 }}>
              <div>
                <label className="field-label">{lang === 'id' ? 'Uang diterima (Rp)' : 'Cash received (Rp)'}</label>
                <input type="number" min={0} step={1000} className="field-input" value={cashReceived} onChange={(e) => setCashReceived(e.target.value)} />
              </div>
              <div>
                <label className="field-label">{lang === 'id' ? 'Kembalian (Rp)' : 'Change returned (Rp)'}</label>
                <input type="number" min={0} step={1000} className="field-input" value={changeReturned} onChange={(e) => setChangeReturned(e.target.value)} />
              </div>
            </div>
            {deliverError && <div className="senior-inline-error" style={{ marginBottom: 10 }}>{deliverError}</div>}
            <button type="submit" className="ref-cta-btn">
              <CheckCircle2 size={18} /> {lang === 'id' ? 'Simpan Pengantaran' : 'Save Delivery Record'}
            </button>
          </form>
        </div>
      )}

      {showCaregiverSheet && (
        <div className="sheet-backdrop" onClick={() => setShowCaregiverSheet(false)} role="dialog" aria-modal="true">
          <div className="sheet-panel" onClick={(e) => e.stopPropagation()}>
            <div className="sheet-handle" />
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <span style={{ fontSize: 16.5, fontWeight: 700 }}>
                {lang === 'id' ? 'Tautkan Keluarga / Pendamping' : 'Link Caregiver / Relative'}
              </span>
              <button type="button" aria-label={lang === 'id' ? 'Tutup' : 'Close'} onClick={() => setShowCaregiverSheet(false)} style={{ border: 'none', background: '#F1F3F2', width: 32, height: 32, borderRadius: 99, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><X size={16} /></button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {rtResidents.map((res) => (
                <div key={res.resident_id} className="civic-card" style={{ padding: 10 }}>
                  <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 6 }}>{res.full_name}</div>
                  <select
                    className="field-input"
                    style={{ minHeight: 40, fontSize: 13 }}
                    value={res.caregiver_id ?? ''}
                    onChange={(e) => onLinkCaregiver(res.resident_id, e.target.value ? e.target.value : null)}
                  >
                    <option value="">{lang === 'id' ? '— Belum ditautkan —' : '— Not linked yet —'}</option>
                    {caregivers.map((cg) => (
                      <option key={cg.id} value={cg.id}>{cg.full_name} ({cg.email})</option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {showAuditSheet && (
        <div className="sheet-backdrop" onClick={() => setShowAuditSheet(false)} role="dialog" aria-modal="true">
          <div className="sheet-panel" onClick={(e) => e.stopPropagation()}>
            <div className="sheet-handle" />
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <span style={{ fontSize: 16.5, fontWeight: 700 }}>
                {lang === 'id' ? 'Log Audit RT 07 (Append-Only)' : 'RT 07 Audit Log (Append-Only)'}
              </span>
              <button type="button" aria-label={lang === 'id' ? 'Tutup' : 'Close'} onClick={() => setShowAuditSheet(false)} style={{ border: 'none', background: '#F1F3F2', width: 32, height: 32, borderRadius: 99, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><X size={16} /></button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {rtEvents.slice(0, 10).map((ev) => (
                <div key={ev.id} style={{ fontSize: 12.5, borderBottom: '1px solid #EEF2EF', paddingBottom: 6, display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ fontWeight: 600 }}>{EVENT_COPY[ev.event_type][lang]}</span>
                  <span style={{ fontSize: 11, color: '#6B7872' }}>{formatRelativeMinutes(ev.created_at, nowMs, lang)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {showPhase2Sheet && (
        <div className="sheet-backdrop" onClick={() => setShowPhase2Sheet(false)} role="dialog" aria-modal="true">
          <div className="sheet-panel" onClick={(e) => e.stopPropagation()}>
            <div className="sheet-handle" />
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
              <CalendarClock size={19} color="#135B41" />
              <span style={{ fontSize: 16.5, fontWeight: 700 }}>
                {lang === 'id'
                  ? 'Rencana Fitur Final Day (19 Des 2026)'
                  : 'Planned Final Day Tasks (19 Dec 2026)'}
              </span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13, marginBottom: 12 }}>
              <div className="civic-card" style={{ padding: 10 }}>
                <strong>
                  {lang === 'id'
                    ? '1. Ringkasan Mingguan RT Live (SQL M1–M3 & Ekspor CSV)'
                    : '1. Live RT Weekly Summary (SQL M1–M3 Metrics & CSV Export)'}
                </strong>
              </div>
              <div className="civic-card" style={{ padding: 10 }}>
                <strong>
                  {lang === 'id'
                    ? '2. Permintaan Berulang Mingguan (Satu Pemilik per Jadwal)'
                    : '2. Recurring Weekly Errands (Single-Owner Enforced)'}
                </strong>
              </div>
              <div className="civic-card" style={{ padding: 10 }}>
                <strong>
                  {lang === 'id'
                    ? '3. Perbaikan Utama Hasil Uji Lapangan & Regression QA'
                    : '3. Top Field-Trial Usability Fix & Regression QA'}
                </strong>
              </div>
            </div>
            <button type="button" className="ref-cta-btn" onClick={() => setShowPhase2Sheet(false)}>
              {lang === 'id' ? 'Mengerti' : 'Got It'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
