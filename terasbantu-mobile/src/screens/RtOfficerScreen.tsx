import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BadgeCheck,
  Banknote,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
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
import { BrandMark } from '../components/BrandMark';
import { ErrandIcon } from '../components/ErrandIcon';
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
  TIME_WINDOW_COPY,
  UI_TEXT,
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
  const [showPhase2Note, setShowPhase2Note] = useState(false);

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
    triggerHaptic(20);
    setDirectDeliverTask(null);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div className="civic-header civic-header--flat">
        <div className="civic-top-row" style={{ marginBottom: 10 }}>
          <button
            type="button"
            className="brand-pill"
            onClick={onOpenRoleDrawer}
            style={{ cursor: 'pointer' }}
          >
            <BrandMark size={22} />
            <span>TerasBantu</span>
            <ChevronDown size={14} />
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

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <div>
            <h1 className="hero-greeting" style={{ fontSize: 21 }}>
              {UI_TEXT.rtTitle[lang]}
            </h1>
            <div style={{ fontSize: 12.5, color: 'rgba(255,255,255,0.85)', marginTop: 2 }}>
              {caller.full_name} · {lang === 'id' ? 'Hanya pengecualian' : 'Exceptions only'}
            </div>
          </div>

          <span
            className={`pill ${exceptionCount > 0 ? 'pill--orange' : 'pill--emerald'}`}
            style={{
              background: exceptionCount > 0 ? '#FFEDD5' : '#E6F4EE',
              padding: '6px 11px',
              fontSize: 12,
            }}
          >
            {exceptionCount > 0
              ? lang === 'id'
                ? `${exceptionCount} perlu tindakan`
                : `${exceptionCount} needs action`
              : lang === 'id'
                ? 'Semua terkendali'
                : 'All clear'}
          </span>
        </div>

        <div className="segmented" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'exceptions'}
            className={tab === 'exceptions' ? 'active' : ''}
            onClick={() => setTab('exceptions')}
          >
            <span>{lang === 'id' ? 'Perlu Tindakan' : 'Exceptions'}</span>
            {exceptionCount > 0 && (
              <span
                style={{
                  background: tab === 'exceptions' ? '#C2410C' : '#FFEDD5',
                  color: tab === 'exceptions' ? '#FFFFFF' : '#C2410C',
                  padding: '1px 6px',
                  borderRadius: 99,
                  fontSize: 11,
                }}
              >
                {exceptionCount}
              </span>
            )}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'manage'}
            className={tab === 'manage' ? 'active' : ''}
            onClick={() => setTab('manage')}
          >
            <Users size={14} />
            <span>{lang === 'id' ? 'Kelola Warga' : 'Governance'}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'assist'}
            className={tab === 'assist' ? 'active' : ''}
            onClick={() => setTab('assist')}
          >
            <PlusCircle size={14} />
            <span>{lang === 'id' ? 'Bantu' : 'Assist'}</span>
          </button>
        </div>
      </div>

      {/* TAB 3: RT-ASSISTED SUBMISSION (Reuses Screen A cleanly!) */}
      {tab === 'assist' ? (
        <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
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
        <div className="phone-scroll">
          <div className="page-body">
            {/* TAB 1: EXCEPTIONS QUEUE ("Perlu Tindakan") */}
            {tab === 'exceptions' && (
              <>
                {/* Tasks RT Officer chose to handle directly */}
                {rtDirectClaimedTasks.length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div className="section-label" style={{ marginBottom: 0 }}>
                      <span>
                        {lang === 'id'
                          ? 'Sedang Saya Tangani Langsung'
                          : 'Handling Directly Now'}
                      </span>
                      <span className="pill pill--emerald">{rtDirectClaimedTasks.length}</span>
                    </div>
                    {rtDirectClaimedTasks.map((task) => {
                      const resident = queryResidentPrivate(db, caller.id, task.resident_id);
                      return (
                        <div key={task.id} className="card" style={{ border: '1.5px solid #0F5C43' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <ErrandIcon type={task.errand_type} size={20} circleSize={42} />
                            <div style={{ flex: 1 }}>
                              <div style={{ fontSize: 15, fontWeight: 700 }}>
                                {ERRAND_COPY[task.errand_type].label[lang]} ·{' '}
                                {resident?.full_name}
                              </div>
                              <div style={{ fontSize: 12.5, color: '#4B5E57' }}>
                                {resident?.address}
                              </div>
                            </div>
                          </div>
                          <div style={{ display: 'flex', gap: 8, marginTop: 11 }}>
                            {resident && (
                              <a
                                href={`tel:${resident.phone.replace(/[^0-9+]/g, '')}`}
                                className="btn-secondary btn-compact"
                                style={{ flex: 1, textDecoration: 'none' }}
                              >
                                <Phone size={15} />
                                {lang === 'id' ? 'Telepon' : 'Call'}
                              </a>
                            )}
                            <button
                              type="button"
                              className="btn-primary btn-compact"
                              style={{ flex: 1.4 }}
                              onClick={() => {
                                setDirectDeliverTask(task);
                                setDeliverError(null);
                              }}
                            >
                              <CheckCircle2 size={16} />
                              {lang === 'id' ? 'Tandai diantar' : 'Mark delivered'}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Escalated Unclaimed Tasks */}
                {escalatedTasks.map((task) => {
                  const resident = queryResidentPrivate(db, caller.id, task.resident_id);
                  const waitMin = Math.max(
                    15,
                    Math.round((nowMs - new Date(task.created_at).getTime()) / 60000)
                  );
                  return (
                    <div key={task.id} className="exception-card">
                      <div className="exception-accent-orange" />
                      <div style={{ padding: 14 }}>
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 8,
                            marginBottom: 9,
                          }}
                        >
                          <span className="pill pill--orange">
                            <Clock size={12} />
                            {lang === 'id'
                              ? `Belum diambil ${waitMin} mnt`
                              : `Unclaimed ${waitMin} min`}
                          </span>
                          <span style={{ fontSize: 11.5, color: '#7C8C86', fontWeight: 600 }}>
                            {TIME_WINDOW_COPY[task.time_window].label[lang]}
                          </span>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 11 }}>
                          <ErrandIcon type={task.errand_type} size={21} circleSize={44} />
                          <div style={{ flex: 1 }}>
                            <div style={{ fontSize: 15.5, fontWeight: 700, color: '#14221D' }}>
                              {ERRAND_COPY[task.errand_type].label[lang]}
                            </div>
                            <div style={{ fontSize: 13.5, fontWeight: 600, color: '#14221D', marginTop: 2 }}>
                              {resident?.full_name}
                              {resident && !resident.has_smartphone && (
                                <span
                                  className="pill pill--gray"
                                  style={{ marginLeft: 6, fontSize: 10.5 }}
                                >
                                  {lang === 'id' ? 'Tanpa ponsel' : 'No phone'}
                                </span>
                              )}
                            </div>
                            {resident && (
                              <div
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: 4,
                                  fontSize: 12,
                                  color: '#4B5E57',
                                  marginTop: 3,
                                }}
                              >
                                <MapPin size={13} color="#0F5C43" />
                                <span>{resident.address}</span>
                              </div>
                            )}
                          </div>
                        </div>

                        <div style={{ display: 'flex', gap: 8, marginTop: 13 }}>
                          <button
                            type="button"
                            className="btn-primary btn-compact"
                            style={{ flex: 1.25 }}
                            onClick={() => {
                              triggerHaptic(12);
                              setAssignModalTask(task);
                            }}
                          >
                            <UserCheck size={16} />
                            {lang === 'id' ? 'Tugaskan relawan' : 'Assign volunteer'}
                          </button>
                          <button
                            type="button"
                            className="btn-secondary btn-compact"
                            style={{ flex: 1 }}
                            onClick={() => {
                              triggerHaptic(16);
                              onAssignOrHandle(task.id, caller.id);
                            }}
                          >
                            <HandHeart size={16} />
                            {lang === 'id' ? 'Saya tangani' : 'Handle directly'}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}

                {/* 24h Unconfirmed or Disputed Review Cards */}
                {reviewTasks.map((task) => {
                  const resident = queryResidentPrivate(db, caller.id, task.resident_id);
                  const volunteer = getProfile(db, task.assignee_id);
                  const isDispute = Boolean(task.dispute_reason);
                  return (
                    <div key={task.id} className="exception-card">
                      <div className="exception-accent-amber" />
                      <div style={{ padding: 14 }}>
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 8,
                            marginBottom: 9,
                          }}
                        >
                          <span className="pill pill--amber">
                            <AlertTriangle size={12} />
                            {isDispute
                              ? lang === 'id'
                                ? 'Kendala dilaporkan warga'
                                : 'Resident reported issue'
                              : lang === 'id'
                                ? 'Belum dikonfirmasi 24 jam'
                                : 'Unconfirmed > 24 hours'}
                          </span>
                          <span style={{ fontSize: 11.5, color: '#7C8C86' }}>
                            {task.delivered_at
                              ? formatRelativeMinutes(task.delivered_at, nowMs, lang)
                              : ''}
                          </span>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 11 }}>
                          <ErrandIcon type={task.errand_type} size={21} circleSize={44} />
                          <div style={{ flex: 1 }}>
                            <div style={{ fontSize: 15.5, fontWeight: 700, color: '#14221D' }}>
                              {ERRAND_COPY[task.errand_type].label[lang]} · {resident?.full_name}
                            </div>
                            <div style={{ fontSize: 12.5, color: '#4B5E57', marginTop: 3 }}>
                              {lang === 'id' ? 'Relawan: ' : 'Volunteer: '}
                              <strong>{volunteer?.full_name ?? '-'}</strong>
                              {task.cash_received_idr !== null
                                ? ` · ${formatIdr(task.cash_received_idr)} (${lang === 'id' ? 'kembali' : 'chg'} ${formatIdr(task.change_returned_idr ?? 0)})`
                                : ''}
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          className="btn-primary btn-compact"
                          style={{ marginTop: 12, background: '#B45309', boxShadow: 'none' }}
                          onClick={() => {
                            triggerHaptic(12);
                            setResolveModalTask(task);
                            setResolutionNote(
                              lang === 'id'
                                ? 'Sudah ditelepon, barang dan kembalian diterima baik oleh warga.'
                                : 'Confirmed via phone call; resident received items and change safely.'
                            );
                          }}
                        >
                          <Phone size={16} />
                          {lang === 'id'
                            ? 'Telepon & catat hasil'
                            : 'Call & record outcome'}
                        </button>
                      </div>
                    </div>
                  );
                })}

                {exceptionCount === 0 && rtDirectClaimedTasks.length === 0 && (
                  <div className="card" style={{ textAlign: 'center', padding: '24px 16px' }}>
                    <CheckCircle2 size={32} color="#0F5C43" style={{ marginBottom: 8 }} />
                    <div style={{ fontSize: 15.5, fontWeight: 700, color: '#14221D' }}>
                      {lang === 'id'
                        ? 'Tidak ada pengecualian di RT 07'
                        : 'Zero open exceptions in RT 07'}
                    </div>
                    <div style={{ fontSize: 13, color: '#4B5E57', marginTop: 4, lineHeight: 1.4 }}>
                      {lang === 'id'
                        ? 'Semua permintaan aktif sudah memiliki penanggung jawab. Pak Hendra hanya akan diberi tahu jika ada tugas lewat batas waktu.'
                        : 'Every active request has a named owner. You are only notified on exceptions.'}
                    </div>
                  </div>
                )}

                {/* Weekly Summary Card — Bottom Dark Emerald Card (Phase 1 STACK 2026 Compliance) */}
                <div className="rt-summary-card">
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 8,
                    }}
                  >
                    <span style={{ fontSize: 13.5, fontWeight: 700, color: '#E6F4EE' }}>
                      {lang === 'id'
                        ? 'Ringkasan Mingguan RT 07'
                        : 'RT 07 Weekly Summary'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowPhase2Note((v) => !v)}
                      style={{
                        border: '1px solid rgba(255,255,255,0.28)',
                        background: 'rgba(255,255,255,0.14)',
                        color: '#FFFFFF',
                        borderRadius: 99,
                        padding: '3px 9px',
                        fontSize: 11,
                        fontWeight: 600,
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                      }}
                    >
                      <FileSpreadsheet size={12} />
                      <span>Phase 2</span>
                    </button>
                  </div>

                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(3, 1fr)',
                      gap: 8,
                      marginTop: 12,
                    }}
                  >
                    <div
                      style={{
                        background: 'rgba(255,255,255,0.1)',
                        borderRadius: 12,
                        padding: '9px 8px',
                        textAlign: 'center',
                      }}
                    >
                      <div style={{ fontSize: 21, fontWeight: 700 }}>14</div>
                      <div style={{ fontSize: 11, color: '#D1FAE5' }}>
                        {lang === 'id' ? 'Permintaan' : 'Requests'}
                      </div>
                    </div>
                    <div
                      style={{
                        background: 'rgba(255,255,255,0.1)',
                        borderRadius: 12,
                        padding: '9px 8px',
                        textAlign: 'center',
                      }}
                    >
                      <div style={{ fontSize: 21, fontWeight: 700 }}>14</div>
                      <div style={{ fontSize: 11, color: '#D1FAE5' }}>
                        {lang === 'id' ? 'Tertangani' : 'Owned (M1)'}
                      </div>
                    </div>
                    <div
                      style={{
                        background: 'rgba(255,255,255,0.1)',
                        borderRadius: 12,
                        padding: '9px 8px',
                        textAlign: 'center',
                      }}
                    >
                      <div style={{ fontSize: 21, fontWeight: 700 }}>13</div>
                      <div style={{ fontSize: 11, color: '#D1FAE5' }}>
                        {lang === 'id' ? 'Terkonfirmasi' : 'Confirmed'}
                      </div>
                    </div>
                  </div>

                  <div
                    style={{
                      marginTop: 11,
                      padding: '6px 10px',
                      borderRadius: 10,
                      background: 'rgba(255,255,255,0.12)',
                      fontSize: 11,
                      color: '#FEF3C7',
                      lineHeight: 1.35,
                    }}
                  >
                    {UI_TEXT.rtSummaryPhase1Pill[lang]}
                  </div>

                  {showPhase2Note && (
                    <div
                      style={{
                        marginTop: 9,
                        padding: 10,
                        borderRadius: 10,
                        background: 'rgba(0,0,0,0.22)',
                        fontSize: 11.5,
                        color: '#E6F4EE',
                        lineHeight: 1.4,
                      }}
                    >
                      <div style={{ fontWeight: 700, marginBottom: 4, display: 'flex', gap: 5 }}>
                        <CalendarClock size={14} />
                        {lang === 'id'
                          ? 'Tugas Terjaga untuk Final Day (19 Des 2026):'
                          : 'Reserved Final Day Tasks (19 Dec 2026):'}
                      </div>
                      <div>1. Live SQL M1–M3 aggregation + 1-tap CSV export</div>
                      <div>2. Recurring Weekly Requests via pg_cron</div>
                      <div>3. Top Usability Fix & Regression QA</div>
                    </div>
                  )}
                </div>
              </>
            )}

            {/* TAB 2: KELOLA WARGA (RT Governance — Lightweight, Non-Bureaucratic) */}
            {tab === 'manage' && (
              <>
                {/* 1. In-person Volunteer Verification (ZERO KTP/NIK!) */}
                <div className="card">
                  <div className="section-label" style={{ marginBottom: 4 }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <BadgeCheck size={17} color="#0F5C43" />
                      {lang === 'id'
                        ? 'Verifikasi Relawan Tatap Muka'
                        : 'In-Person Volunteer Verification'}
                    </span>
                  </div>
                  <div style={{ fontSize: 12, color: '#4B5E57', marginBottom: 11 }}>
                    {lang === 'id'
                      ? 'Tanpa unggah KTP/NIK. Ketua RT cukup mengaktifkan relawan yang dikenal langsung di RW 04.'
                      : 'Zero KTP/ID uploads. Toggle verified status for neighbors you know in person.'}
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {rwVolunteers.map((vol) => {
                      const verified = vol.verified_by !== null;
                      return (
                        <div
                          key={vol.id}
                          style={{
                            border: '1px solid #E6E4DD',
                            borderRadius: 14,
                            padding: 11,
                            background: verified ? '#FCFDFC' : '#FFFDF7',
                          }}
                        >
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: 8,
                            }}
                          >
                            <div>
                              <div style={{ fontSize: 14.5, fontWeight: 700, color: '#14221D' }}>
                                {vol.full_name}
                              </div>
                              <div style={{ fontSize: 12, color: '#4B5E57' }}>
                                {vol.community_group ?? 'Warga RW 04'} · RT {vol.rt_number}
                              </div>
                            </div>
                            <button
                              type="button"
                              aria-label={`Verify ${vol.full_name}`}
                              className={`switch-btn ${verified ? 'switch-btn--on' : 'switch-btn--off'}`}
                              onClick={() => {
                                triggerHaptic(14);
                                onVerifyVolunteer(vol.id, !verified);
                              }}
                            >
                              <span className="switch-knob" />
                            </button>
                          </div>

                          <div
                            style={{
                              marginTop: 8,
                              paddingTop: 8,
                              borderTop: '1px solid #F1F5F2',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                            }}
                          >
                            <span
                              className={`pill ${
                                vol.is_suspended
                                  ? 'pill--crimson'
                                  : verified
                                    ? 'pill--emerald'
                                    : 'pill--amber'
                              }`}
                            >
                              {vol.is_suspended
                                ? lang === 'id'
                                  ? 'Ditangguhkan'
                                  : 'Suspended'
                                : verified
                                  ? lang === 'id'
                                    ? 'Terverifikasi RT 07'
                                    : 'RT 07 Verified'
                                  : lang === 'id'
                                    ? 'Menunggu verifikasi'
                                    : 'Pending verification'}
                            </span>
                            {verified && (
                              <button
                                type="button"
                                onClick={() => {
                                  triggerHaptic(14);
                                  onSuspendVolunteer(vol.id, !vol.is_suspended);
                                }}
                                style={{
                                  border: 'none',
                                  background: 'transparent',
                                  color: vol.is_suspended ? '#0F5C43' : '#B91C1C',
                                  fontSize: 12,
                                  fontWeight: 700,
                                  cursor: 'pointer',
                                }}
                              >
                                {vol.is_suspended
                                  ? lang === 'id'
                                    ? 'Aktifkan kembali'
                                    : 'Reinstate'
                                  : lang === 'id'
                                    ? 'Tangguhkan'
                                    : 'Suspend'}
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* 2. Caregiver-Resident Linking (`linked_by_rt_id`) */}
                <div className="card">
                  <div className="section-label" style={{ marginBottom: 4 }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Link2 size={17} color="#0F5C43" />
                      {lang === 'id'
                        ? 'Tautkan Keluarga / Caregiver'
                        : 'Link Family Caregivers'}
                    </span>
                  </div>
                  <div style={{ fontSize: 12, color: '#4B5E57', marginBottom: 10 }}>
                    {lang === 'id'
                      ? 'Mencegah pengajuan bantuan atas nama warga tanpa persetujuan RT.'
                      : 'Prevents unauthorized proxy requests on behalf of older residents.'}
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
                    {rtResidents.map((res) => (
                      <div
                        key={res.resident_id}
                        style={{
                          border: '1px solid #E6E4DD',
                          borderRadius: 13,
                          padding: 10,
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 6,
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <span style={{ fontWeight: 700, fontSize: 14 }}>{res.full_name}</span>
                          {!res.has_smartphone && (
                            <span className="pill pill--gray" style={{ fontSize: 10.5 }}>
                              {lang === 'id' ? 'Tanpa ponsel' : 'No phone'}
                            </span>
                          )}
                        </div>
                        <select
                          className="field-input"
                          style={{ minHeight: 40, fontSize: 13 }}
                          value={res.caregiver_id ?? ''}
                          onChange={(e) => {
                            triggerHaptic(10);
                            onLinkCaregiver(
                              res.resident_id,
                              e.target.value ? e.target.value : null
                            );
                          }}
                        >
                          <option value="">
                            {lang === 'id'
                              ? '— Belum ditautkan keluarga —'
                              : '— No caregiver linked —'}
                          </option>
                          {caregivers.map((cg) => (
                            <option key={cg.id} value={cg.id}>
                              {cg.full_name} ({cg.email})
                            </option>
                          ))}
                        </select>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 3. Configurable RT Cash Cap */}
                <div className="card">
                  <div className="section-label" style={{ marginBottom: 4 }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Banknote size={17} color="#0F5C43" />
                      {lang === 'id' ? 'Batas Tunai di Pintu RT 07' : 'RT 07 Doorstep Cash Cap'}
                    </span>
                    <span className="pill pill--emerald">{formatIdr(rtCashCap)}</span>
                  </div>
                  <div style={{ fontSize: 12, color: '#4B5E57', marginBottom: 10 }}>
                    {lang === 'id'
                      ? 'Melindungi relawan agar tidak perlu menalangi nominal besar.'
                      : 'Protects volunteers from fronting large out-of-pocket cash amounts.'}
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8 }}>
                    {CASH_CAP_PRESETS.map((cap) => (
                      <button
                        key={cap}
                        type="button"
                        className={`time-pill ${rtCashCap === cap ? 'time-pill--selected' : ''}`}
                        style={{ minHeight: 40, fontSize: 13 }}
                        onClick={() => {
                          triggerHaptic(10);
                          onUpdateCashCap(cap);
                        }}
                      >
                        {formatIdr(cap)}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 4. Append-Only Audit Log (`task_events`) */}
                <div className="card">
                  <div className="section-label" style={{ marginBottom: 8 }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <ScrollText size={16} color="#0F5C43" />
                      {lang === 'id' ? 'Log Audit RT 07 (Append-Only)' : 'RT 07 Audit Log'}
                    </span>
                    <span className="pill pill--gray">{rtEvents.length}</span>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {rtEvents.slice(0, 7).map((ev) => (
                      <div
                        key={ev.id}
                        style={{
                          fontSize: 12,
                          borderBottom: '1px solid #F1F5F2',
                          paddingBottom: 6,
                          display: 'flex',
                          justifyContent: 'space-between',
                          gap: 8,
                        }}
                      >
                        <div>
                          <div style={{ fontWeight: 600, color: '#14221D' }}>
                            {EVENT_COPY[ev.event_type][lang]}
                          </div>
                          <div style={{ fontSize: 11, color: '#7C8C86' }}>
                            #{ev.task_id} · {ev.event_type}
                          </div>
                        </div>
                        <span style={{ fontSize: 11, color: '#7C8C86', whiteSpace: 'nowrap' }}>
                          {formatRelativeMinutes(ev.created_at, nowMs, lang)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Volunteer Picker Modal (Assign Escalated Task) */}
      {assignModalTask && (
        <div
          className="sheet-backdrop"
          onClick={() => setAssignModalTask(null)}
          role="dialog"
          aria-modal="true"
        >
          <div className="sheet-panel" onClick={(e) => e.stopPropagation()}>
            <div className="sheet-handle" />
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
              <div style={{ fontSize: 16.5, fontWeight: 700 }}>
                {lang === 'id'
                  ? 'Tugaskan Relawan Terverifikasi RW 04'
                  : 'Assign Verified RW 04 Volunteer'}
              </div>
              <button
                type="button"
                onClick={() => setAssignModalTask(null)}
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
            <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
              {verifiedRwVolunteers.map((vol) => (
                <button
                  key={vol.id}
                  type="button"
                  onClick={() => {
                    triggerHaptic(18);
                    onAssignOrHandle(assignModalTask.id, vol.id);
                    setAssignModalTask(null);
                  }}
                  style={{
                    border: '1.5px solid #D5E4DC',
                    background: '#FFFFFF',
                    borderRadius: 14,
                    padding: '12px 13px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    textAlign: 'left',
                    cursor: 'pointer',
                  }}
                >
                  <div>
                    <div style={{ fontSize: 15, fontWeight: 700, color: '#14221D' }}>
                      {vol.full_name}
                    </div>
                    <div style={{ fontSize: 12, color: '#0F5C43', fontWeight: 600 }}>
                      {vol.community_group ?? 'Relawan RW 04'} · RT {vol.rt_number}
                    </div>
                  </div>
                  <span className="pill pill--emerald">
                    {lang === 'id' ? 'Tugaskan' : 'Assign'}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Call & Resolve Outcome Modal (`rt_review`) */}
      {resolveModalTask && (
        <div
          className="sheet-backdrop"
          onClick={() => setResolveModalTask(null)}
          role="dialog"
          aria-modal="true"
        >
          <div className="sheet-panel" onClick={(e) => e.stopPropagation()}>
            <div className="sheet-handle" />
            {(() => {
              const res = queryResidentPrivate(db, caller.id, resolveModalTask.resident_id);
              const vol = getProfile(db, resolveModalTask.assignee_id);
              return (
                <>
                  <div style={{ fontSize: 17, fontWeight: 700, marginBottom: 6 }}>
                    {lang === 'id' ? 'Tindak Lanjut & Catat Hasil' : 'Call & Record Resolution'}
                  </div>
                  <div
                    style={{
                      background: '#F8F7F4',
                      borderRadius: 13,
                      padding: 11,
                      fontSize: 13,
                      marginBottom: 11,
                    }}
                  >
                    <div>
                      <strong>{lang === 'id' ? 'Warga: ' : 'Resident: '}</strong>
                      {res?.full_name} ({res?.phone})
                    </div>
                    <div style={{ marginTop: 3 }}>
                      <strong>{lang === 'id' ? 'Relawan: ' : 'Volunteer: '}</strong>
                      {vol?.full_name ?? '-'}
                    </div>
                    {res && (
                      <a
                        href={`tel:${res.phone.replace(/[^0-9+]/g, '')}`}
                        className="btn-secondary btn-compact"
                        style={{ marginTop: 9, textDecoration: 'none' }}
                      >
                        <Phone size={15} />
                        {lang === 'id' ? `Telepon ${res.full_name}` : `Call ${res.full_name}`}
                      </a>
                    )}
                  </div>

                  <label className="field-label" htmlFor="rt-resolution-note">
                    {lang === 'id' ? 'Catatan hasil konfirmasi RT' : 'RT resolution outcome'}
                  </label>
                  <textarea
                    id="rt-resolution-note"
                    rows={3}
                    className="field-input"
                    style={{ minHeight: 74, resize: 'none', marginBottom: 12 }}
                    value={resolutionNote}
                    onChange={(e) => setResolutionNote(e.target.value)}
                  />

                  <div style={{ display: 'flex', gap: 8 }}>
                    <button
                      type="button"
                      className="btn-muted-outline"
                      onClick={() => setResolveModalTask(null)}
                    >
                      {lang === 'id' ? 'Batal' : 'Cancel'}
                    </button>
                    <button
                      type="button"
                      className="btn-primary btn-compact"
                      onClick={() => {
                        triggerHaptic(20);
                        onResolveReview(resolveModalTask.id, resolutionNote);
                        setResolveModalTask(null);
                      }}
                    >
                      <ShieldCheck size={17} />
                      {lang === 'id' ? 'Tandai Tuntas' : 'Mark Resolved'}
                    </button>
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      )}

      {/* Direct RT Officer Delivery Logging Modal */}
      {directDeliverTask && (
        <div
          className="sheet-backdrop"
          onClick={() => setDirectDeliverTask(null)}
          role="dialog"
          aria-modal="true"
        >
          <form
            className="sheet-panel"
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleDirectDeliverSubmit}
          >
            <div className="sheet-handle" />
            <div style={{ fontSize: 17, fontWeight: 700, marginBottom: 10 }}>
              {lang === 'id'
                ? 'Catat Pengantaran Langsung oleh RT'
                : 'Log Direct RT Delivery'}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 12 }}>
              <div>
                <label className="field-label">
                  {lang === 'id' ? 'Uang diterima (Rp)' : 'Cash received (Rp)'}
                </label>
                <input
                  type="number"
                  min={0}
                  step={1000}
                  className="field-input"
                  value={cashReceived}
                  onChange={(e) => setCashReceived(e.target.value)}
                />
              </div>
              <div>
                <label className="field-label">
                  {lang === 'id' ? 'Kembalian (Rp)' : 'Change (Rp)'}
                </label>
                <input
                  type="number"
                  min={0}
                  step={1000}
                  className="field-input"
                  value={changeReturned}
                  onChange={(e) => setChangeReturned(e.target.value)}
                />
              </div>
            </div>
            {deliverError && (
              <div className="banner banner--orange" style={{ marginBottom: 10, fontSize: 12.5 }}>
                {deliverError}
              </div>
            )}
            <button type="submit" className="btn-primary btn-compact">
              <CheckCircle2 size={18} />
              {lang === 'id' ? 'Simpan Pengantaran' : 'Save Delivery'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
