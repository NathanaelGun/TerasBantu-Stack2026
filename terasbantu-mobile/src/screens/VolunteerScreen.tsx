import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BadgeCheck,
  Banknote,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Inbox,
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
import { CategoryGlyph } from '../components/CategoryGlyph';
import { EmergencyTopBar } from '../components/EmergencyTopBar';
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
  formatTaskTimeLabel,
  STATUS_COPY,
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
  const [tab, setTab] = useState<'open' | 'mine' | 'done'>('open');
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
  const openCount = openPublicFeed.filter((t) => t.status === 'open').length;
  const primaryActiveTask = myActiveClaimed[0] ?? null;

  const isViewingSecureScreen = tab === 'mine' && Boolean(primaryActiveTask);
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
    const err = onMarkDelivered({
      taskId: deliverTask.id,
      cashReceivedIdr: Number(cashReceived),
      changeReturnedIdr: Number(changeReturned),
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
    triggerHaptic(20);
    setDeliverTask(null);
    setTab('done');
  };

  const handleReceiptFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setReceiptPreview(reader.result);
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="ref-screen" style={{ position: 'relative' }}>
      {/* Top Bar: FLAG_SECURE Dark Strip when viewing unlocked resident address, else Emergency 112 */}
      {isViewingSecureScreen ? (
        <div className="flag-secure-strip" style={{ height: 40, padding: '0 12px 0 14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <ShieldCheck size={15} color="#6EE7B7" />
            <span>
              {lang === 'id'
                ? 'FLAG_SECURE Aktif · Screenshot diblokir'
                : 'FLAG_SECURE Active · Screenshots blocked'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              triggerHaptic([25, 25]);
              setScreenshotBlockedFlash(true);
              window.setTimeout(() => setScreenshotBlockedFlash(false), 1800);
            }}
            style={{
              border: '1px solid rgba(110,231,183,0.4)',
              background: 'rgba(255,255,255,0.12)',
              color: '#FFFFFF',
              borderRadius: 99,
              padding: '3px 9px',
              fontSize: 11,
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            {lang === 'id' ? 'Uji Blokir' : 'Test'}
          </button>
        </div>
      ) : (
        <EmergencyTopBar lang={lang} />
      )}

      {/* Deep Forest Emerald Curved Hero */}
      <header className="ref-hero ref-hero--compact">
        <span className="ref-hero-orb-1" aria-hidden="true" />
        <span className="ref-hero-orb-2" aria-hidden="true" />

        <div className="ref-hero-top">
          <button type="button" className="ref-rt-pill" onClick={onOpenRoleDrawer}>
            <span>RW {caller.rw_number} · Sukajadi</span>
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            {isSuspended ? (
              <span className="header-status-pill header-status-pill--red">
                <UserX size={12} />
                <span>{lang === 'id' ? 'Ditangguhkan' : 'Suspended'}</span>
              </span>
            ) : isVerified ? (
              <span className="ref-mode-pill">
                <BadgeCheck size={13} color="#A7F3D0" />
                <span>{lang === 'id' ? 'Terverifikasi' : 'Verified'}</span>
              </span>
            ) : (
              <span className="header-status-pill header-status-pill--amber">
                <Clock size={12} />
                <span>{lang === 'id' ? 'Menunggu RT' : 'Pending RT'}</span>
              </span>
            )}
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
          {lang === 'id' ? `Halo, ${caller.full_name.split(' ')[0]}` : `Hello, ${caller.full_name.split(' ')[0]}`}
        </h1>
        <p className="ref-hero-sub">
          {tab === 'open'
            ? lang === 'id'
              ? 'Ambil 1 bantuan terbuka di RW 04. Alamat terbuka hanya untuk Anda.'
              : 'Claim 1 open errand in RW 04. Address unlocks only for you.'
            : tab === 'mine'
              ? lang === 'id'
                ? 'Anda adalah pemilik tunggal tugas ini. Jaga kerahasiaan alamat.'
                : 'You are the single named owner. Keep resident info private.'
              : lang === 'id'
                ? 'Tugas selesai — akses alamat warga telah dicabut otomatis.'
                : 'Completed tasks — resident address access revoked.'}
        </p>
      </header>

      {/* TAB 1: BLIND OPEN FEED (`open_tasks_public`) */}
      {tab === 'open' && (
        <div className="ref-sheet ref-sheet--top">
          {!isVerified ? (
            <div className="civic-card" style={{ borderColor: '#FCD34D', background: '#FFFDF7', padding: 15 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                <div className="ref-cat-badge" style={{ background: '#D17300' }}>
                  <ShieldAlert size={20} color="#FFFFFF" />
                </div>
                <div>
                  <div style={{ fontSize: 15.5, fontWeight: 700 }}>
                    {lang === 'id' ? 'Menunggu Verifikasi RT 07' : 'Awaiting RT 07 Verification'}
                  </div>
                  <div style={{ fontSize: 12, color: '#B45309', fontWeight: 600 }}>
                    {lang === 'id' ? 'Daftar tugas dikunci oleh RLS' : 'Feed locked by RLS'}
                  </div>
                </div>
              </div>
              <p style={{ margin: 0, fontSize: 13, color: '#6B7872', lineHeight: 1.45 }}>
                {lang === 'id'
                  ? 'Relawan diverifikasi tatap muka oleh Pak Hendra tanpa unggah KTP. Setelah diaktifkan di tab Kelola RT, tugas RW 04 langsung muncul.'
                  : 'Volunteers are verified in person by Pak Hendra without ID uploads. Once enabled in RT Governance, RW 04 tasks appear here.'}
              </p>
            </div>
          ) : isSuspended ? (
            <div className="info-strip info-strip--orange">
              <UserX size={18} style={{ flexShrink: 0 }} />
              <span>
                {lang === 'id'
                  ? 'Akun relawan Anda sedang ditangguhkan oleh Ketua RT 07.'
                  : 'Volunteer access is suspended by RT 07 Officer.'}
              </span>
            </div>
          ) : openPublicFeed.length === 0 ? (
            <div className="civic-card" style={{ textAlign: 'center', padding: '26px 16px', margin: 'auto 0' }}>
              <div className="ref-cat-badge" style={{ background: '#0B706B', margin: '0 auto 10px' }}>
                <Lock size={20} color="#FFFFFF" />
              </div>
              <div style={{ fontSize: 15.5, fontWeight: 700 }}>
                {caller.rw_number !== '04'
                  ? lang === 'id'
                    ? `Isolasi Lintas RW (0 tugas RW ${caller.rw_number})`
                    : `Cross-RW Isolation (0 tasks in RW ${caller.rw_number})`
                  : lang === 'id'
                    ? 'Belum ada permintaan terbuka'
                    : 'No open requests right now'}
              </div>
              <div style={{ fontSize: 13, color: '#6B7872', marginTop: 5 }}>
                {caller.rw_number !== '04'
                  ? lang === 'id'
                    ? 'Relawan RW 05 tidak dapat mengakses tugas RW 04 (RLS T02).'
                    : 'RW 05 volunteers cannot view or claim RW 04 errands (RLS T02).'
                  : lang === 'id'
                    ? 'Permintaan warga akan tampil tanpa nama/alamat pribadi.'
                    : 'Requests appear without exposing personal details.'}
              </div>
            </div>
          ) : (
            <>
              <div className="info-strip info-strip--sage" style={{ padding: '8px 11px', fontSize: 12.5 }}>
                <Lock size={15} color="#135B41" style={{ flexShrink: 0 }} />
                <span>
                  {lang === 'id'
                    ? 'Mode Buta (0 PII): nama & alamat terbuka setelah Anda mengambil tugas.'
                    : 'Blind Feed (0 PII): name & address unlock only after claiming.'}
                </span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 9, flex: 1, minHeight: 0, overflowY: 'auto' }}>
                {openPublicFeed.map((item) => {
                  const isTaken = item.status === 'claimed';
                  if (isTaken) {
                    return (
                      <div
                        key={item.id}
                        className="civic-card"
                        style={{
                          padding: '10px 12px',
                          background: '#F4F6F5',
                          opacity: 0.78,
                          display: 'flex',
                          alignItems: 'center',
                          gap: 10,
                        }}
                      >
                        <div className={`ref-cat-badge ref-cat-badge--${item.errand_type}`} style={{ width: 34, height: 34, opacity: 0.55 }}>
                          <CategoryGlyph type={item.errand_type} size={17} />
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontSize: 14, fontWeight: 700, color: '#465B52' }}>
                            {ERRAND_COPY[item.errand_type].label[lang]}
                          </div>
                          <div style={{ fontSize: 12, color: '#6B7872' }}>
                            RT {item.rt_number} · {formatTaskTimeLabel(item.time_window, item.window_start_at, lang)}
                          </div>
                        </div>
                        <span className="pill pill--gray">
                          {lang === 'id' ? 'Sudah diambil' : 'Taken'}
                        </span>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={item.id}
                      className="civic-card"
                      style={{ borderColor: '#D6E6DD', borderLeft: `4px solid ${ERRAND_COPY[item.errand_type].color}` }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
                        <div className={`ref-cat-badge ref-cat-badge--${item.errand_type}`}>
                          <CategoryGlyph type={item.errand_type} size={20} />
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                            <span style={{ fontSize: 16, fontWeight: 700, color: '#16231E' }}>
                              {ERRAND_COPY[item.errand_type].label[lang]}
                            </span>
                            <span
                              className="pill"
                              style={{ background: '#FDECE6', color: '#DF582B' }}
                            >
                              {lang === 'id' ? 'Baru' : 'New'}
                            </span>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 4, fontSize: 12.5, color: '#6B7872' }}>
                            <span className="pill pill--emerald" style={{ fontSize: 11 }}>
                              RT {item.rt_number}
                            </span>
                            <span>{formatTaskTimeLabel(item.time_window, item.window_start_at, lang)}</span>
                            <span>·</span>
                            <span>
                              {lang === 'id' ? 'Maks.' : 'Cap'} {formatShortIdr(item.cash_cap_idr)}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 11 }}>
                        <button
                          type="button"
                          className="ref-cta-btn"
                          style={{ minHeight: 46, fontSize: 15 }}
                          onClick={() => {
                            triggerHaptic(20);
                            const ok = onClaimTask(item.id);
                            if (ok) setTab('mine');
                          }}
                        >
                          <CheckCircle2 size={18} />
                          <span>{lang === 'id' ? 'Saya Ambil Tugas Ini' : "I'll Take This Task"}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            triggerHaptic([12, 18, 12]);
                            onSimulateRace(item.id);
                          }}
                          style={{
                            border: 'none',
                            background: 'transparent',
                            color: '#DF582B',
                            fontSize: 12,
                            fontWeight: 700,
                            padding: '2px 4px',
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
                            : 'Test Concurrent Claim Race (T05)'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      )}

      {/* TAB 2: ACTIVE CLAIMED TASK (`FLAG_SECURE` ON, Single Screen) */}
      {tab === 'mine' && (
        <div className="ref-sheet">
          {!primaryActiveTask ? (
            <div className="civic-card" style={{ textAlign: 'center', padding: '26px 16px', margin: 'auto 0' }}>
              <div className="ref-cat-badge" style={{ background: '#135B41', margin: '0 auto 10px' }}>
                <Lock size={20} color="#FFFFFF" />
              </div>
              <div style={{ fontSize: 15.5, fontWeight: 700 }}>
                {lang === 'id' ? 'Belum ada tugas aktif' : 'No active task'}
              </div>
              <div style={{ fontSize: 13, color: '#6B7872', marginTop: 4 }}>
                {lang === 'id'
                  ? 'Ambil satu tugas di tab Terbuka untuk membuka alamat warga.'
                  : 'Claim an open task to unlock resident address details.'}
              </div>
              <button
                type="button"
                className="ref-cta-btn"
                style={{ marginTop: 14, minHeight: 46, fontSize: 14.5 }}
                onClick={() => setTab('open')}
              >
                {lang === 'id' ? 'Lihat Daftar Terbuka' : 'Browse Open Feed'}
              </button>
            </div>
          ) : (
            (() => {
              const task = primaryActiveTask;
              const pii = queryResidentPrivate(db, caller.id, task.resident_id);
              return (
                <>
                  <div
                    className="civic-card"
                    style={{
                      padding: 12,
                      borderColor: '#C9DED3',
                      borderTop: `4px solid ${ERRAND_COPY[task.errand_type].color}`,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 9 }}>
                      <div className={`ref-cat-badge ref-cat-badge--${task.errand_type}`} style={{ width: 38, height: 38 }}>
                        <CategoryGlyph type={task.errand_type} size={19} />
                      </div>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: 15.5, fontWeight: 700 }}>
                          {ERRAND_COPY[task.errand_type].label[lang]}
                        </div>
                        <div style={{ fontSize: 12, color: '#6B7872' }}>
                          {formatTaskTimeLabel(task.time_window, task.window_start_at, lang)} · RT {task.rt_number}
                        </div>
                      </div>
                      <span className="pill pill--emerald">
                        <Unlock size={11} />
                        {lang === 'id' ? 'Aktif' : 'Owned'}
                      </span>
                    </div>

                    {pii && (
                      <div style={{ background: '#F8F7F4', border: '1px solid #E2EAE5', borderRadius: 12, padding: 10 }}>
                        <div style={{ fontSize: 15.5, fontWeight: 700, color: '#16231E' }}>
                          {pii.full_name}
                        </div>
                        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 6, marginTop: 4, fontSize: 13, color: '#26332D', lineHeight: 1.32 }}>
                          <MapPin size={15} color="#DF582B" style={{ flexShrink: 0, marginTop: 2 }} />
                          <span>{pii.address}</span>
                        </div>

                        {task.errand_type === 'pharmacy' ? (
                          <div className="info-strip info-strip--teal" style={{ marginTop: 8, padding: '6px 9px', fontSize: 11.5 }}>
                            <ShieldCheck size={14} color="#0E7490" style={{ flexShrink: 0 }} />
                            <span>
                              {lang === 'id'
                                ? 'Tebus Obat: ambil resep asli di pintu · tanpa catatan & struk.'
                                : 'Pharmacy: collect prescription at door · notes & receipts off.'}
                            </span>
                          </div>
                        ) : task.note ? (
                          <div style={{ marginTop: 7, padding: '6px 9px', borderRadius: 9, background: '#FFFFFF', border: '1px solid #DDE4DE', fontSize: 12.5 }}>
                            <strong>{lang === 'id' ? 'Catatan: ' : 'Note: '}</strong>
                            {task.note}
                          </div>
                        ) : null}

                        <a
                          href={`tel:${pii.phone.replace(/[^0-9+]/g, '')}`}
                          className="senior-tts-btn"
                          style={{ marginTop: 8, minHeight: 40, fontSize: 13.5, textDecoration: 'none' }}
                        >
                          <Phone size={15} />
                          <span>
                            {lang === 'id' ? `Telepon Warga (${pii.phone})` : `Call Resident (${pii.phone})`}
                          </span>
                        </a>
                      </div>
                    )}
                  </div>

                  <div className="info-strip info-strip--amber" style={{ padding: '8px 11px', fontSize: 12.5 }}>
                    <Banknote size={18} color="#D17300" style={{ flexShrink: 0 }} />
                    <span>
                      <strong>{lang === 'id' ? 'Tunai tatap muka di pintu' : 'Cash hand-to-hand'}</strong>{' '}
                      (maks. {formatIdr(task.cash_cap_idr)}).{' '}
                      {lang === 'id' ? 'Jangan ditinggal.' : 'Never leave unattended.'}
                    </span>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                    <button
                      type="button"
                      className="ref-cta-btn"
                      style={{ minHeight: 48, fontSize: 15.5 }}
                      onClick={() => handleOpenDeliverSheet(task)}
                    >
                      <CheckCircle2 size={18} />
                      <span>{lang === 'id' ? 'Tandai Sudah Diantar' : 'Mark Delivered'}</span>
                    </button>
                    <button
                      type="button"
                      className="btn-muted-outline btn-compact"
                      style={{ minHeight: 42, fontSize: 13.5 }}
                      onClick={() => setReleaseConfirmTask(task)}
                    >
                      <Lock size={14} />
                      <span>{lang === 'id' ? 'Lepas Tugas (Cabut Alamat)' : 'Release Task (Revoke PII)'}</span>
                    </button>
                  </div>
                </>
              );
            })()
          )}
        </div>
      )}

      {/* TAB 3: SELESAI (Past Deliveries, PII Revoked) */}
      {tab === 'done' && (
        <div className="ref-sheet ref-sheet--top">
          {myPastTasks.length === 0 ? (
            <div className="civic-card" style={{ textAlign: 'center', padding: '26px 16px', margin: 'auto 0' }}>
              <ClipboardCheck size={28} color="#135B41" style={{ marginBottom: 6 }} />
              <div style={{ fontSize: 15, fontWeight: 700 }}>
                {lang === 'id' ? 'Belum ada pengantaran selesai' : 'No completed deliveries yet'}
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {myPastTasks.map((task) => {
                const statusMeta = STATUS_COPY[task.status];
                return (
                  <div key={task.id} className="civic-card" style={{ padding: '10px 12px', display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div className={`ref-cat-badge ref-cat-badge--${task.errand_type}`} style={{ width: 36, height: 36 }}>
                      <CategoryGlyph type={task.errand_type} size={18} />
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontWeight: 700, fontSize: 14 }}>
                          {ERRAND_COPY[task.errand_type].label[lang]} · RT {task.rt_number}
                        </span>
                        <span className={`pill pill--${statusMeta.badgeTone}`}>
                          {statusMeta.label[lang]}
                        </span>
                      </div>
                      <div style={{ fontSize: 12, color: '#6B7872', marginTop: 2, display: 'flex', justifyContent: 'space-between' }}>
                        <span>
                          {task.cash_received_idr !== null
                            ? `${formatIdr(task.cash_received_idr)} (kembali ${formatIdr(task.change_returned_idr ?? 0)})`
                            : formatRelativeMinutes(task.updated_at, nowMs, lang)}
                        </span>
                        <span style={{ color: '#135B41', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                          <Lock size={11} />
                          {lang === 'id' ? 'PII dicabut' : 'Revoked'}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Bottom 3-Tab Navigation Bar with Orange Active Dot */}
      <nav className="ref-bottom-nav" aria-label="Navigasi relawan">
        {[
          { key: 'open' as const, icon: Inbox, id: 'Terbuka', en: 'Open', badge: openCount },
          { key: 'mine' as const, icon: ShieldCheck, id: 'Tugas Saya', en: 'My Task', badge: myActiveClaimed.length },
          { key: 'done' as const, icon: ClipboardCheck, id: 'Selesai', en: 'Completed', badge: 0 },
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

      {/* FLAG_SECURE Screenshot Block Overlay */}
      {screenshotBlockedFlash && (
        <div className="flag-secure-overlay" role="alert">
          <ShieldOff size={46} color="#6EE7B7" />
          <div style={{ fontSize: 18, fontWeight: 700 }}>
            {lang === 'id' ? 'Tangkapan layar diblokir' : 'Screenshot blocked'}
          </div>
          <div style={{ fontSize: 13.5, color: 'rgba(255,255,255,0.85)', maxWidth: 270 }}>
            {lang === 'id'
              ? 'FLAG_SECURE aktif otomatis saat alamat warga ditampilkan.'
              : 'FLAG_SECURE blocks screen capture while PII is visible.'}
          </div>
        </div>
      )}

      {/* Delivery Logging Sheet */}
      {deliverTask && (
        <div className="sheet-backdrop" onClick={() => setDeliverTask(null)} role="dialog" aria-modal="true">
          <form className="sheet-panel" onClick={(e) => e.stopPropagation()} onSubmit={handleSubmitDelivery}>
            <div className="sheet-handle" />
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <span style={{ fontSize: 17, fontWeight: 700 }}>
                {lang === 'id' ? 'Catat Pengantaran & Tunai' : 'Log Delivery & Cash'}
              </span>
              <button
                type="button"
                onClick={() => setDeliverTask(null)}
                style={{ border: 'none', background: '#F1F3F2', width: 32, height: 32, borderRadius: 99, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
              >
                <X size={16} />
              </button>
            </div>
            <div className="info-strip info-strip--amber" style={{ marginBottom: 10 }}>
              <Banknote size={17} color="#D17300" style={{ flexShrink: 0 }} />
              <span>
                {lang === 'id' ? `Batas tunai RT: ${formatIdr(deliverTask.cash_cap_idr)}.` : `RT Cash cap: ${formatIdr(deliverTask.cash_cap_idr)}.`}
              </span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 11 }}>
              <div>
                <label className="field-label">{lang === 'id' ? 'Uang diterima (Rp)' : 'Cash received'}</label>
                <input type="number" min={0} step={1000} className="field-input" value={cashReceived} onChange={(e) => { setCashReceived(e.target.value); setDeliverError(null); }} />
              </div>
              <div>
                <label className="field-label">{lang === 'id' ? 'Kembalian (Rp)' : 'Change'}</label>
                <input type="number" min={0} step={1000} className="field-input" value={changeReturned} onChange={(e) => { setChangeReturned(e.target.value); setDeliverError(null); }} />
              </div>
            </div>
            {deliverTask.errand_type === 'pharmacy' ? (
              <div className="info-strip info-strip--teal" style={{ marginBottom: 11 }}>
                <ShieldOff size={18} color="#0E7490" style={{ flexShrink: 0 }} />
                <span>
                  {lang === 'id'
                    ? 'Foto struk dinonaktifkan otomatis untuk Tebus Obat (UU PDP).'
                    : 'Receipt photos disabled for Pharmacy pickups (UU PDP).'}
                </span>
              </div>
            ) : (
              <div style={{ border: '1.5px dashed #B9CCC3', background: '#F8F7F4', borderRadius: 13, padding: 10, marginBottom: 11 }}>
                {receiptPreview ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <img src={receiptPreview} alt="Struk" style={{ width: 44, height: 52, objectFit: 'cover', borderRadius: 8 }} />
                    <span style={{ flex: 1, fontSize: 13, fontWeight: 700, color: '#135B41' }}>Struk siap diunggah</span>
                    <button type="button" onClick={() => setReceiptPreview(null)} style={{ border: 'none', background: '#FDEAEA', color: '#C2272D', borderRadius: 8, padding: '6px 9px', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}>Hapus</button>
                  </div>
                ) : (
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button type="button" className="senior-tts-btn" style={{ flex: 1, minHeight: 40, fontSize: 13 }} onClick={() => setReceiptPreview(SYNTHETIC_RECEIPT_DATA_URL)}>
                      <Camera size={14} /> Struk Demo
                    </button>
                    <label className="btn-muted-outline btn-compact" style={{ flex: 1, minHeight: 40, fontSize: 13, cursor: 'pointer' }}>
                      <Upload size={14} /> Upload
                      <input type="file" accept="image/*" onChange={handleReceiptFileChange} style={{ display: 'none' }} />
                    </label>
                  </div>
                )}
              </div>
            )}
            {deliverError && (
              <div className="senior-inline-error" style={{ marginBottom: 10, display: 'flex', gap: 6, alignItems: 'center' }}>
                <AlertTriangle size={15} />
                <span>{deliverError}</span>
              </div>
            )}
            <button type="submit" className="ref-cta-btn">
              <CheckCircle2 size={18} />
              <span>{lang === 'id' ? 'Simpan & Tandai Diantar' : 'Save & Mark Delivered'}</span>
            </button>
          </form>
        </div>
      )}

      {/* Release Task Confirmation Sheet */}
      {releaseConfirmTask && (
        <div className="sheet-backdrop" onClick={() => setReleaseConfirmTask(null)} role="dialog" aria-modal="true">
          <div className="sheet-panel" onClick={(e) => e.stopPropagation()}>
            <div className="sheet-handle" />
            <div style={{ fontSize: 17, fontWeight: 700, marginBottom: 6 }}>
              {lang === 'id' ? 'Lepas tugas ini?' : 'Release this task?'}
            </div>
            <p style={{ margin: '0 0 13px', fontSize: 13.5, color: '#6B7872' }}>
              {lang === 'id'
                ? 'Tugas dikembalikan ke antrean RW 04 dan akses alamat warga langsung dicabut.'
                : 'Task returns to RW 04 queue and resident address access is immediately revoked.'}
            </p>
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="button" className="btn-muted-outline" onClick={() => setReleaseConfirmTask(null)}>
                {lang === 'id' ? 'Batal' : 'Cancel'}
              </button>
              <button
                type="button"
                className="ref-cta-btn"
                style={{ background: '#DF582B' }}
                onClick={() => {
                  onReleaseTask(releaseConfirmTask.id);
                  setReleaseConfirmTask(null);
                  setTab('open');
                }}
              >
                {lang === 'id' ? 'Ya, Lepas' : 'Release'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
