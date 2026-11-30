import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BadgeCheck,
  Banknote,
  Camera,
  CheckCircle2,
  ChevronDown,
  Clock,
  Lock,
  MapPin,
  Phone,
  ShieldAlert,
  ShieldCheck,
  ShieldOff,
  Unlock,
  Upload,
  UserX,
  X,
  Zap,
} from 'lucide-react';
import { BrandMark } from '../components/BrandMark';
import { ErrandIcon } from '../components/ErrandIcon';
import {
  getEffectiveNowMs,
  queryOpenTasksPublic,
  queryResidentPrivate,
  queryVisibleTasks,
} from '../core/engine';
import {
  ERRAND_COPY,
  formatIdr,
  formatRelativeMinutes,
  formatShortIdr,
  STATUS_COPY,
  TIME_WINDOW_COPY,
  UI_TEXT,
} from '../core/l10n';
import { SYNTHETIC_RECEIPT_DATA_URL } from '../core/seed';
import { triggerHaptic } from '../core/tts';
import type { AppLanguage, DemoDatabase, Profile, Task } from '../core/types';

interface VolunteerScreenProps {
  db: DemoDatabase;
  caller: Profile;
  lang: AppLanguage;
  onToggleLang: (lang: AppLanguage) => void;
  onOpenRoleDrawer: () => void;
  onClaimTask: (taskId: string) => boolean;
  onReleaseTask: (taskId: string) => void;
  onMarkDelivered: (params: {
    taskId: string;
    cashReceivedIdr: number;
    changeReturnedIdr: number;
    receiptPath?: string | null;
    receiptPreviewDataUrl?: string | null;
  }) => string | null;
  onSimulateRace: (taskId: string) => void;
  onFlagSecureChange: (active: boolean) => void;
}

export const VolunteerScreen: React.FC<VolunteerScreenProps> = ({
  db,
  caller,
  lang,
  onToggleLang,
  onOpenRoleDrawer,
  onClaimTask,
  onReleaseTask,
  onMarkDelivered,
  onSimulateRace,
  onFlagSecureChange,
}) => {
  const [tab, setTab] = useState<'open' | 'mine'>('open');
  const [deliverTask, setDeliverTask] = useState<Task | null>(null);
  const [releaseConfirmTask, setReleaseConfirmTask] = useState<Task | null>(null);
  const [cashReceived, setCashReceived] = useState('100000');
  const [changeReturned, setChangeReturned] = useState('8000');
  const [receiptPreview, setReceiptPreview] = useState<string | null>(null);
  const [deliverError, setDeliverError] = useState<string | null>(null);
  const [screenshotBlockedFlash, setScreenshotBlockedFlash] = useState(false);

  const openPublicFeed = useMemo(
    () => queryOpenTasksPublic(db, caller.id),
    [db, caller.id]
  );
  const myTasks = useMemo(() => queryVisibleTasks(db, caller.id), [db, caller.id]);
  const myActiveClaimed = useMemo(
    () => myTasks.filter((t) => t.status === 'claimed'),
    [myTasks]
  );
  const myPastTasks = useMemo(
    () => myTasks.filter((t) => t.status !== 'claimed'),
    [myTasks]
  );

  const isVerified = caller.verified_by !== null;
  const isSuspended = caller.is_suspended;
  const nowMs = getEffectiveNowMs(db);

  // Sync FLAG_SECURE dark status bar whenever volunteer views active claimed task with unlocked PII
  const isViewingSecureScreen = tab === 'mine' && myActiveClaimed.length > 0;
  React.useEffect(() => {
    onFlagSecureChange(isViewingSecureScreen);
    return () => onFlagSecureChange(false);
  }, [isViewingSecureScreen, onFlagSecureChange]);

  const handleOpenDeliverSheet = (task: Task) => {
    setDeliverTask(task);
    setCashReceived('100000');
    setChangeReturned('8000');
    setReceiptPreview(null);
    setDeliverError(null);
  };

  const handleSubmitDelivery = (e: React.FormEvent) => {
    e.preventDefault();
    if (!deliverTask) return;
    const received = Number(cashReceived);
    const change = Number(changeReturned);
    const err = onMarkDelivered({
      taskId: deliverTask.id,
      cashReceivedIdr: received,
      changeReturnedIdr: change,
      receiptPath:
        deliverTask.errand_type === 'pharmacy'
          ? null
          : receiptPreview
            ? `${deliverTask.rw_number}/${deliverTask.rt_number}/${deliverTask.id}.jpg`
            : null,
      receiptPreviewDataUrl: deliverTask.errand_type === 'pharmacy' ? null : receiptPreview,
    });
    if (err) {
      setDeliverError(err);
      triggerHaptic([25, 30, 25]);
      return;
    }
    triggerHaptic(22);
    setDeliverTask(null);
  };

  const handleReceiptFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setReceiptPreview(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', position: 'relative' }}>
      {/* FLAG_SECURE Android Privacy Strip when viewing unlocked resident address */}
      {isViewingSecureScreen && (
        <div className="flag-secure-strip">
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <ShieldCheck size={15} color="#6EE7B7" />
            <span>{UI_TEXT.flagSecureBanner[lang]}</span>
          </div>
          <button
            type="button"
            onClick={() => {
              triggerHaptic([30, 30]);
              setScreenshotBlockedFlash(true);
              window.setTimeout(() => setScreenshotBlockedFlash(false), 2100);
            }}
            style={{
              border: '1px solid rgba(110,231,183,0.4)',
              background: 'rgba(255,255,255,0.1)',
              color: '#E6F4EE',
              borderRadius: 99,
              padding: '3px 9px',
              fontSize: 11,
              fontWeight: 600,
              cursor: 'pointer',
              whiteSpace: 'nowrap',
            }}
          >
            {lang === 'id' ? 'Uji Screenshot' : 'Test Capture'}
          </button>
        </div>
      )}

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

        <h1 className="hero-greeting" style={{ fontSize: 21 }}>
          {caller.rw_number === '04'
            ? UI_TEXT.volunteerTitle[lang]
            : lang === 'id'
              ? `Bantuan Warga RW ${caller.rw_number}`
              : `RW ${caller.rw_number} Neighborhood Errands`}
        </h1>

        <div style={{ marginTop: 8, display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          {isSuspended ? (
            <span className="pill pill--crimson">
              <UserX size={13} />
              {UI_TEXT.volunteerSuspendedChip[lang]}
            </span>
          ) : isVerified ? (
            <span className="pill pill--emerald" style={{ background: 'rgba(230,244,238,0.95)' }}>
              <BadgeCheck size={14} />
              {caller.full_name} ·{' '}
              {caller.rw_number === '04'
                ? UI_TEXT.volunteerVerifiedChip[lang]
                : lang === 'id'
                  ? `Terverifikasi RW ${caller.rw_number}`
                  : `Verified RW ${caller.rw_number}`}
            </span>
          ) : (
            <span className="pill pill--amber">
              <Clock size={13} />
              {caller.full_name} · {UI_TEXT.volunteerUnverifiedChip[lang]}
            </span>
          )}
        </div>

        <div className="segmented" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'open'}
            className={tab === 'open' ? 'active' : ''}
            onClick={() => setTab('open')}
          >
            <span>{lang === 'id' ? 'Terbuka' : 'Open'}</span>
            <span
              style={{
                background: tab === 'open' ? '#E6F4EE' : 'rgba(255,255,255,0.2)',
                color: tab === 'open' ? '#0F5C43' : '#FFFFFF',
                padding: '1px 7px',
                borderRadius: 99,
                fontSize: 11,
              }}
            >
              {openPublicFeed.filter((t) => t.status === 'open').length}
            </span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'mine'}
            className={tab === 'mine' ? 'active' : ''}
            onClick={() => setTab('mine')}
          >
            <span>{lang === 'id' ? 'Tugas Saya' : 'My Active Task'}</span>
            {myActiveClaimed.length > 0 && (
              <span
                style={{
                  background: tab === 'mine' ? '#0F5C43' : '#FEF3C7',
                  color: tab === 'mine' ? '#FFFFFF' : '#92400E',
                  padding: '1px 7px',
                  borderRadius: 99,
                  fontSize: 11,
                }}
              >
                {myActiveClaimed.length}
              </span>
            )}
          </button>
        </div>
      </div>

      <div className="phone-scroll">
        <div className="page-body">
          {/* TAB 1: BLIND RW VOLUNTEER FEED (`open_tasks_public`) */}
          {tab === 'open' && (
            <>
              {!isVerified && (
                <div className="banner banner--amber">
                  <ShieldAlert size={20} style={{ flexShrink: 0, marginTop: 1 }} />
                  <div>
                    <strong>
                      {lang === 'id'
                        ? 'Akses daftar tugas terkunci (RLS)'
                        : 'Feed access locked by RLS'}
                    </strong>
                    <div style={{ marginTop: 3 }}>
                      {lang === 'id'
                        ? 'Relawan diverifikasi tatap muka oleh Ketua RT 07 tanpa unggah KTP/NIK. Coba ganti ke peran Pak Hendra -> Kelola Warga untuk memverifikasi Dimas secara langsung!'
                        : 'Volunteers are verified in person by RT 07 Officer without KTP uploads. Switch to Pak Hendra -> Manage Residents to verify Dimas live!'}
                    </div>
                  </div>
                </div>
              )}

              {isSuspended && (
                <div className="banner banner--orange">
                  <UserX size={20} style={{ flexShrink: 0, marginTop: 1 }} />
                  <div>
                    {lang === 'id'
                      ? 'Akun relawan Anda sedang ditangguhkan oleh Ketua RT 07 sehingga tidak dapat melihat atau mengambil tugas.'
                      : 'Your volunteer account is suspended by RT 07 Officer and cannot view or claim tasks.'}
                  </div>
                </div>
              )}

              {isVerified && !isSuspended && openPublicFeed.length === 0 && (
                <div className="card" style={{ textAlign: 'center', padding: '26px 18px' }}>
                  <Lock size={28} color="#0F5C43" style={{ marginBottom: 8 }} />
                  <div style={{ fontSize: 15.5, fontWeight: 700, color: '#14221D' }}>
                    {caller.rw_number !== '04'
                      ? lang === 'id'
                        ? `Isolasi RW Aktif: 0 tugas di RW ${caller.rw_number}`
                        : `Cross-RW Isolation Active: 0 tasks in RW ${caller.rw_number}`
                      : lang === 'id'
                        ? 'Belum ada permintaan terbuka di RW 04'
                        : 'No open requests in RW 04 right now'}
                  </div>
                  <div style={{ fontSize: 13, color: '#4B5E57', marginTop: 5, lineHeight: 1.4 }}>
                    {caller.rw_number !== '04'
                      ? lang === 'id'
                        ? 'Sesuai RLS T02, relawan RW 05 tidak dapat melihat atau mengambil permintaan dari RW 04.'
                        : 'Per RLS policy T02, RW 05 volunteers cannot view or claim RW 04 requests.'
                      : lang === 'id'
                        ? 'Saat warga mengirim permintaan baru, daftar ini otomatis terisi tanpa menampilkan data pribadi.'
                        : 'When a resident submits a request, it will appear here without exposing personal info.'}
                  </div>
                </div>
              )}

              {openPublicFeed.map((item) => {
                const isTaken = item.status === 'claimed';
                return (
                  <div
                    key={item.id}
                    className="card"
                    style={{
                      opacity: isTaken ? 0.68 : 1,
                      borderColor: isTaken ? '#E6E4DD' : '#D5E4DC',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
                      <ErrandIcon type={item.errand_type} size={22} circleSize={46} />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 6,
                          }}
                        >
                          <span style={{ fontSize: 16, fontWeight: 700, color: '#14221D' }}>
                            {ERRAND_COPY[item.errand_type].label[lang]}
                          </span>
                          <span className={`pill ${isTaken ? 'pill--gray' : 'pill--amber'}`}>
                            {isTaken
                              ? UI_TEXT.volunteerTakenLabel[lang]
                              : UI_TEXT.volunteerNewLabel[lang]}
                          </span>
                        </div>

                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 6,
                            flexWrap: 'wrap',
                            marginTop: 5,
                            fontSize: 12.5,
                            color: '#4B5E57',
                          }}
                        >
                          <span className="pill pill--emerald" style={{ fontSize: 11 }}>
                            RT {item.rt_number}
                          </span>
                          <span>{TIME_WINDOW_COPY[item.time_window].label[lang]}</span>
                          <span>·</span>
                          <span>
                            {lang === 'id' ? 'Maks.' : 'Cap'} {formatShortIdr(item.cash_cap_idr)}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Soft-sage Privacy Lock Strip (strictly zero PII in open_tasks_public) */}
                    <div
                      className="banner banner--sage"
                      style={{ marginTop: 11, padding: '8px 11px', fontSize: 12 }}
                    >
                      <Lock size={14} color="#0F5C43" style={{ flexShrink: 0, marginTop: 1 }} />
                      <span>{UI_TEXT.volunteerPrivacyStrip[lang]}</span>
                    </div>

                    <div style={{ marginTop: 11, display: 'flex', flexDirection: 'column', gap: 7 }}>
                      <button
                        type="button"
                        className="btn-primary btn-compact"
                        disabled={isTaken}
                        onClick={() => {
                          triggerHaptic(22);
                          const ok = onClaimTask(item.id);
                          if (ok) setTab('mine');
                        }}
                      >
                        {isTaken ? (
                          <span>
                            {lang === 'id'
                              ? 'Sudah diambil relawan lain'
                              : 'Already claimed by 1 volunteer'}
                          </span>
                        ) : (
                          <>
                            <CheckCircle2 size={18} />
                            <span>{UI_TEXT.volunteerClaimBtn[lang]}</span>
                          </>
                        )}
                      </button>

                      {!isTaken && (
                        <button
                          type="button"
                          onClick={() => {
                            triggerHaptic([12, 20, 12]);
                            onSimulateRace(item.id);
                          }}
                          style={{
                            border: 'none',
                            background: 'transparent',
                            color: '#0F5C43',
                            fontSize: 12,
                            fontWeight: 600,
                            padding: '4px 6px',
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: 5,
                          }}
                        >
                          <Zap size={13} />
                          {lang === 'id'
                            ? 'Uji Klaim Bersamaan (Atomic Lock T05)'
                            : 'Test Concurrent Claim Race (Atomic Lock T05)'}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </>
          )}

          {/* TAB 2: MY ACTIVE CLAIMED TASK (PII UNLOCKED + FLAG_SECURE) */}
          {tab === 'mine' && (
            <>
              {myActiveClaimed.length === 0 ? (
                <div className="card" style={{ textAlign: 'center', padding: '24px 16px' }}>
                  <Lock size={26} color="#7C8C86" style={{ marginBottom: 8 }} />
                  <div style={{ fontSize: 15, fontWeight: 700, color: '#14221D' }}>
                    {lang === 'id'
                      ? 'Belum ada tugas aktif yang Anda pegang'
                      : 'No active claimed task'}
                  </div>
                  <div style={{ fontSize: 13, color: '#4B5E57', marginTop: 4 }}>
                    {lang === 'id'
                      ? 'Ambil satu tugas dari tab Terbuka untuk membuka alamat & telepon warga.'
                      : 'Claim a task in the Open tab to unlock resident address & phone.'}
                  </div>
                  <button
                    type="button"
                    className="btn-secondary btn-compact"
                    style={{ marginTop: 12 }}
                    onClick={() => setTab('open')}
                  >
                    {lang === 'id' ? 'Lihat tugas terbuka' : 'Browse open tasks'}
                  </button>
                </div>
              ) : (
                myActiveClaimed.map((task) => {
                  const pii = queryResidentPrivate(db, caller.id, task.resident_id);
                  return (
                    <div key={task.id} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                      {/* Task Header Card */}
                      <div className="card" style={{ border: '1.5px solid #0F5C43' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
                          <ErrandIcon type={task.errand_type} size={22} circleSize={46} />
                          <div style={{ flex: 1 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                              <span className="pill pill--emerald">
                                <Unlock size={11} />
                                {lang === 'id' ? 'Pemilik Tunggal Aktif' : 'Active Single Owner'}
                              </span>
                            </div>
                            <div style={{ fontSize: 16.5, fontWeight: 700, marginTop: 4 }}>
                              {ERRAND_COPY[task.errand_type].label[lang]}
                            </div>
                            <div style={{ fontSize: 12.5, color: '#4B5E57' }}>
                              {TIME_WINDOW_COPY[task.time_window].label[lang]} · RT {task.rt_number}
                            </div>
                          </div>
                        </div>

                        {/* Unlocked Resident PII Block */}
                        {pii && (
                          <div
                            style={{
                              marginTop: 13,
                              background: '#F8F7F4',
                              border: '1px solid #E6E4DD',
                              borderRadius: 14,
                              padding: 13,
                            }}
                          >
                            <div
                              style={{
                                fontSize: 11.5,
                                fontWeight: 700,
                                color: '#0F5C43',
                                textTransform: 'uppercase',
                                letterSpacing: '0.03em',
                                marginBottom: 6,
                              }}
                            >
                              {lang === 'id'
                                ? 'Data Warga Terbuka (Hanya Selama Tugas Aktif)'
                                : 'Unlocked Resident Info (Active Claim Only)'}
                            </div>
                            <div style={{ fontSize: 17, fontWeight: 700, color: '#14221D' }}>
                              {pii.full_name}
                            </div>
                            <div
                              style={{
                                display: 'flex',
                                alignItems: 'flex-start',
                                gap: 7,
                                marginTop: 6,
                                fontSize: 14,
                                color: '#14221D',
                                lineHeight: 1.38,
                              }}
                            >
                              <MapPin
                                size={17}
                                color="#0F5C43"
                                style={{ flexShrink: 0, marginTop: 2 }}
                              />
                              <span>{pii.address}</span>
                            </div>

                            {task.errand_type === 'pharmacy' ? (
                              <div
                                className="banner banner--teal"
                                style={{ marginTop: 10, padding: '8px 10px', fontSize: 12.5 }}
                              >
                                <ShieldCheck size={16} style={{ flexShrink: 0, marginTop: 1 }} />
                                <span>
                                  {lang === 'id'
                                    ? 'Tugas Apotek: ambil resep asli & surat kuasa langsung di depan pintu. Catatan & foto struk dinonaktifkan.'
                                    : 'Pharmacy task: collect original prescription & authorization letter at the door. Notes & receipt photos disabled.'}
                                </span>
                              </div>
                            ) : task.note ? (
                              <div
                                style={{
                                  marginTop: 10,
                                  padding: '8px 10px',
                                  borderRadius: 10,
                                  background: '#FFFFFF',
                                  border: '1px solid #E6E4DD',
                                  fontSize: 13,
                                  color: '#14221D',
                                }}
                              >
                                <span style={{ fontWeight: 700, color: '#4B5E57' }}>
                                  {lang === 'id' ? 'Catatan: ' : 'Note: '}
                                </span>
                                {task.note}
                              </div>
                            ) : null}

                            <a
                              href={`tel:${pii.phone.replace(/[^0-9+]/g, '')}`}
                              className="btn-secondary btn-compact"
                              style={{ marginTop: 11, textDecoration: 'none' }}
                            >
                              <Phone size={17} />
                              {lang === 'id'
                                ? `Telepon Warga (${pii.phone})`
                                : `Call Resident (${pii.phone})`}
                            </a>
                          </div>
                        )}

                        {/* Mandatory Hand-to-Hand Cash Safety Callout */}
                        <div className="banner banner--amber" style={{ marginTop: 12 }}>
                          <Banknote size={20} style={{ flexShrink: 0, marginTop: 1 }} />
                          <div>
                            <strong>{UI_TEXT.cashSafetyCallout[lang]}</strong>{' '}
                            {lang === 'id'
                              ? `Batas RT: ${formatIdr(task.cash_cap_idr)}.`
                              : `RT Cap: ${formatIdr(task.cash_cap_idr)}.`}
                          </div>
                        </div>

                        {/* Bottom Execution Actions */}
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 9, marginTop: 14 }}>
                          <button
                            type="button"
                            className="btn-primary"
                            onClick={() => handleOpenDeliverSheet(task)}
                          >
                            <CheckCircle2 size={20} />
                            {lang === 'id' ? 'Tandai sudah diantar' : 'Mark delivered'}
                          </button>

                          <button
                            type="button"
                            className="btn-muted-outline"
                            onClick={() => setReleaseConfirmTask(task)}
                          >
                            <Lock size={16} />
                            {lang === 'id'
                              ? 'Lepas tugas (cabut akses alamat)'
                              : 'Release task (revoke PII)'}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}

              {/* Recently delivered/completed tasks where PII is already revoked */}
              {myPastTasks.length > 0 && (
                <div style={{ marginTop: 6 }}>
                  <div className="section-label">
                    <span>
                      {lang === 'id'
                        ? 'Selesai Diantar (Privasi Dicabut)'
                        : 'Past Deliveries (PII Revoked)'}
                    </span>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {myPastTasks.map((task) => {
                      const piiCheck = queryResidentPrivate(db, caller.id, task.resident_id);
                      const statusMeta = STATUS_COPY[task.status];
                      return (
                        <div key={task.id} className="card" style={{ padding: 12 }}>
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: 8,
                            }}
                          >
                            <span style={{ fontWeight: 700, fontSize: 14 }}>
                              {ERRAND_COPY[task.errand_type].label[lang]} · RT {task.rt_number}
                            </span>
                            <span className={`pill pill--${statusMeta.badgeTone}`}>
                              {statusMeta.label[lang]}
                            </span>
                          </div>
                          <div
                            style={{
                              marginTop: 6,
                              fontSize: 12,
                              color: '#4B5E57',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                            }}
                          >
                            <span>
                              {task.cash_received_idr !== null
                                ? `${formatIdr(task.cash_received_idr)} (${lang === 'id' ? 'kembali' : 'chg'} ${formatIdr(task.change_returned_idr ?? 0)})`
                                : formatRelativeMinutes(task.updated_at, nowMs, lang)}
                            </span>
                            <span
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 4,
                                color: '#0F5C43',
                                fontWeight: 600,
                              }}
                            >
                              <Lock size={12} />
                              {piiCheck === null
                                ? lang === 'id'
                                  ? 'Alamat terkunci'
                                  : 'PII revoked'
                                : 'Active'}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Simulated Android FLAG_SECURE Screenshot Block Overlay */}
      {screenshotBlockedFlash && (
        <div className="flag-secure-overlay" role="alert">
          <ShieldOff size={48} color="#6EE7B7" />
          <div style={{ fontSize: 18, fontWeight: 700 }}>
            {lang === 'id'
              ? 'Tangkapan layar diblokir oleh Android'
              : 'Screenshot blocked by Android'}
          </div>
          <div style={{ fontSize: 13.5, color: 'rgba(255,255,255,0.82)', maxWidth: 280, lineHeight: 1.45 }}>
            {lang === 'id'
              ? 'WindowManager.LayoutParams.FLAG_SECURE aktif otomatis di layar alamat warga untuk mencegah kebocoran data pribadi.'
              : 'WindowManager.LayoutParams.FLAG_SECURE is active while resident address details are displayed.'}
          </div>
        </div>
      )}

      {/* Delivery Logging Bottom Sheet */}
      {deliverTask && (
        <div
          className="sheet-backdrop"
          onClick={() => setDeliverTask(null)}
          role="dialog"
          aria-modal="true"
        >
          <form
            className="sheet-panel"
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSubmitDelivery}
          >
            <div className="sheet-handle" />
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 10,
              }}
            >
              <div style={{ fontSize: 17, fontWeight: 700 }}>
                {lang === 'id' ? 'Catat Pengantaran & Tunai' : 'Log Delivery & Cash Handoff'}
              </div>
              <button
                type="button"
                onClick={() => setDeliverTask(null)}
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

            <div className="banner banner--amber" style={{ marginBottom: 12, fontSize: 12.5 }}>
              <Banknote size={17} style={{ flexShrink: 0, marginTop: 1 }} />
              <span>
                {lang === 'id'
                  ? `Batas uang tunai RT 07: ${formatIdr(deliverTask.cash_cap_idr)}. Kembalian diserahkan langsung di pintu.`
                  : `RT 07 cash cap: ${formatIdr(deliverTask.cash_cap_idr)}. Return change directly hand-to-hand.`}
              </span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 12 }}>
              <div>
                <label className="field-label" htmlFor="cash-received">
                  {lang === 'id' ? 'Uang diterima (Rp)' : 'Cash received (Rp)'}
                </label>
                <input
                  id="cash-received"
                  type="number"
                  min={0}
                  step={1000}
                  className="field-input"
                  value={cashReceived}
                  onChange={(e) => {
                    setCashReceived(e.target.value);
                    setDeliverError(null);
                  }}
                />
              </div>
              <div>
                <label className="field-label" htmlFor="change-returned">
                  {lang === 'id' ? 'Kembalian (Rp)' : 'Change returned (Rp)'}
                </label>
                <input
                  id="change-returned"
                  type="number"
                  min={0}
                  step={1000}
                  className="field-input"
                  value={changeReturned}
                  onChange={(e) => {
                    setChangeReturned(e.target.value);
                    setDeliverError(null);
                  }}
                />
              </div>
            </div>

            {/* Receipt upload OR Strict Pharmacy Privacy Lock */}
            {deliverTask.errand_type === 'pharmacy' ? (
              <div className="banner banner--teal" style={{ marginBottom: 12 }}>
                <ShieldOff size={20} style={{ flexShrink: 0, marginTop: 1 }} />
                <div>
                  <div style={{ fontWeight: 700, marginBottom: 2 }}>
                    {lang === 'id'
                      ? 'Foto struk dinonaktifkan (Tugas Apotek)'
                      : 'Receipt upload disabled (Pharmacy task)'}
                  </div>
                  <div style={{ fontSize: 12.5 }}>
                    {lang === 'id'
                      ? 'Sesuai UU PDP & proteksi database, foto struk apotek tidak boleh diunggah agar nama obat tidak tersimpan.'
                      : 'Per UU PDP & database CHECK guard, pharmacy receipts cannot be uploaded so medicine names are never stored.'}
                  </div>
                </div>
              </div>
            ) : (
              <div
                style={{
                  border: '1.5px dashed #B9CCC3',
                  background: '#F8F7F4',
                  borderRadius: 14,
                  padding: 12,
                  marginBottom: 12,
                }}
              >
                <div
                  style={{
                    fontSize: 13.5,
                    fontWeight: 700,
                    color: '#14221D',
                    marginBottom: 6,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                  }}
                >
                  <Camera size={16} color="#0F5C43" />
                  {lang === 'id'
                    ? 'Foto struk belanja (opsional · privat)'
                    : 'Non-medical receipt photo (optional · private)'}
                </div>

                {receiptPreview ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <img
                      src={receiptPreview}
                      alt="Preview struk"
                      style={{
                        width: 52,
                        height: 64,
                        objectFit: 'cover',
                        borderRadius: 9,
                        border: '1px solid #CBD5D0',
                      }}
                    />
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 13, fontWeight: 700, color: '#0F5C43' }}>
                        {lang === 'id' ? 'Struk siap diunggah' : 'Receipt attached'}
                      </div>
                      <div style={{ fontSize: 11.5, color: '#4B5E57' }}>
                        bucket: receipts/04/07/{deliverTask.id}.jpg
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setReceiptPreview(null)}
                      style={{
                        border: 'none',
                        background: '#FEE2E2',
                        color: '#B91C1C',
                        borderRadius: 9,
                        padding: '6px 9px',
                        fontSize: 12,
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      {lang === 'id' ? 'Hapus' : 'Remove'}
                    </button>
                  </div>
                ) : (
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button
                      type="button"
                      className="btn-secondary btn-compact"
                      style={{ flex: 1, fontSize: 12.5 }}
                      onClick={() => setReceiptPreview(SYNTHETIC_RECEIPT_DATA_URL)}
                    >
                      <Camera size={15} />
                      {lang === 'id' ? 'Struk Demo' : 'Demo Receipt'}
                    </button>
                    <label
                      className="btn-muted-outline btn-compact"
                      style={{ flex: 1, fontSize: 12.5, cursor: 'pointer' }}
                    >
                      <Upload size={15} />
                      <span>{lang === 'id' ? 'Pilih Foto' : 'Upload'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleReceiptFileChange}
                        style={{ display: 'none' }}
                      />
                    </label>
                  </div>
                )}
              </div>
            )}

            {deliverError && (
              <div className="banner banner--orange" style={{ marginBottom: 12, fontSize: 13 }}>
                <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 1 }} />
                <span>{deliverError}</span>
              </div>
            )}

            <button type="submit" className="btn-primary">
              <CheckCircle2 size={20} />
              {lang === 'id' ? 'Simpan & Tandai Diantar' : 'Save & Mark Delivered'}
            </button>
          </form>
        </div>
      )}

      {/* Release Task Confirmation Sheet */}
      {releaseConfirmTask && (
        <div
          className="sheet-backdrop"
          onClick={() => setReleaseConfirmTask(null)}
          role="dialog"
          aria-modal="true"
        >
          <div className="sheet-panel" onClick={(e) => e.stopPropagation()}>
            <div className="sheet-handle" />
            <div style={{ fontSize: 17, fontWeight: 700, marginBottom: 6 }}>
              {lang === 'id' ? 'Lepas tugas ini?' : 'Release this task?'}
            </div>
            <p style={{ margin: '0 0 14px', fontSize: 13.5, color: '#4B5E57', lineHeight: 1.45 }}>
              {lang === 'id'
                ? 'Tidak masalah bila jadwal Anda berubah. Tugas akan langsung dikembalikan ke antrean RW 04 (atau ke Ketua RT 07 bila sudah lewat batas waktu) dan akses alamat warga segera dicabut.'
                : 'No problem if your schedule changed. The task returns immediately to the RW 04 queue (or RT 07 Officer if past deadline) and resident address access is revoked.'}
            </p>
            <div style={{ display: 'flex', gap: 9 }}>
              <button
                type="button"
                className="btn-muted-outline"
                onClick={() => setReleaseConfirmTask(null)}
              >
                {lang === 'id' ? 'Tetap pegang' : 'Keep task'}
              </button>
              <button
                type="button"
                className="btn-primary btn-compact"
                style={{ background: '#C2410C', boxShadow: 'none' }}
                onClick={() => {
                  triggerHaptic(18);
                  onReleaseTask(releaseConfirmTask.id);
                  setReleaseConfirmTask(null);
                  setTab('open');
                }}
              >
                {lang === 'id' ? 'Ya, lepas tugas' : 'Yes, release'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
