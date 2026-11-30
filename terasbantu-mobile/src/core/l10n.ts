import type { AppLanguage, ErrandType, TaskEventType, TaskStatus, TimeWindowType } from './types';

export function formatIdr(amount: number): string {
  return 'Rp ' + amount.toLocaleString('id-ID');
}

export function formatShortIdr(amount: number): string {
  if (amount >= 1000 && amount % 1000 === 0) {
    return `Rp ${amount / 1000}rb`;
  }
  return formatIdr(amount);
}

export function formatRelativeMinutes(isoDate: string, nowMs: number, lang: AppLanguage): string {
  const diffMin = Math.max(0, Math.round((nowMs - new Date(isoDate).getTime()) / 60000));
  if (diffMin < 1) return lang === 'id' ? 'Baru saja' : 'Just now';
  if (diffMin < 60) return lang === 'id' ? `${diffMin} mnt lalu` : `${diffMin} min ago`;
  const hrs = Math.floor(diffMin / 60);
  if (hrs < 24) return lang === 'id' ? `${hrs} jam lalu` : `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return lang === 'id' ? `${days} hari lalu` : `${days}d ago`;
}

export const ERRAND_COPY: Record<
  ErrandType,
  {
    label: Record<AppLanguage, string>;
    subtitle: Record<AppLanguage, string>;
    speech: Record<AppLanguage, string>;
    color: string;
    softBg: string;
  }
> = {
  groceries: {
    label: { id: 'Belanja Harian', en: 'Daily Groceries' },
    subtitle: { id: 'Warung & sembako', en: 'Market & daily goods' },
    speech: { id: 'Belanja harian di warung atau pasar', en: 'Daily groceries' },
    color: '#DF582B',
    softBg: '#FDECE6',
  },
  pharmacy: {
    label: { id: 'Tebus Obat', en: 'Pharmacy Pickup' },
    subtitle: { id: 'Resep resmi · Privasi', en: 'Prescription · Private' },
    speech: { id: 'Tebus obat di apotek dengan resep resmi', en: 'Pharmacy pickup with prescription' },
    color: '#3258E8',
    softBg: '#E9EEFD',
  },
  small_errand: {
    label: { id: 'Urus Dokumen', en: 'Documents & Bills' },
    subtitle: { id: 'Fotokopi & loket', en: 'Copies & counters' },
    speech: { id: 'Urus dokumen, fotokopi, atau loket', en: 'Documents, copies, or counters' },
    color: '#D17300',
    softBg: '#FEF0DC',
  },
  other: {
    label: { id: 'Titip Lainnya', en: 'Other Errands' },
    subtitle: { id: 'Pos, pulsa, binatu', en: 'Post, top-up, laundry' },
    speech: { id: 'Titip bantuan lainnya seperti pos, pulsa, atau binatu', en: 'Other errands like post or laundry' },
    color: '#0B706B',
    softBg: '#E3F3F2',
  },
};

export const TIME_WINDOW_COPY: Record<
  TimeWindowType,
  {
    label: Record<AppLanguage, string>;
    sublabel: Record<AppLanguage, string>;
    speech: Record<AppLanguage, string>;
    escalateHint: Record<AppLanguage, string>;
  }
> = {
  asap: {
    label: { id: 'Segera', en: 'Right Away' },
    sublabel: { id: 'Maks 15 mnt', en: 'Max 15 min' },
    speech: { id: 'segera, maksimal lima belas menit', en: 'right away, within 15 minutes' },
    escalateHint: { id: 'Eskalasi RT bila >15 mnt', en: 'Escalates to RT after 15m' },
  },
  today_10_12: {
    label: { id: 'Pagi Ini', en: 'This Morning' },
    sublabel: { id: '08:00–11:00', en: '08:00–11:00' },
    speech: { id: 'pagi ini pukul delapan sampai sebelas', en: 'this morning from 8 to 11' },
    escalateHint: { id: 'Eskalasi 30 mnt sebelum jam mulai', en: 'Escalates 30m before window' },
  },
  tomorrow_morning: {
    label: { id: 'Besok Pagi', en: 'Tomorrow AM' },
    sublabel: { id: '08:00–11:00', en: '08:00–11:00' },
    speech: { id: 'besok pagi pukul delapan sampai sebelas', en: 'tomorrow morning' },
    escalateHint: { id: 'Eskalasi 07.30 WIB bila belum diambil', en: 'Escalates 07:30 WIB if open' },
  },
  tomorrow_afternoon: {
    label: { id: 'Sore Ini', en: 'This Afternoon' },
    sublabel: { id: '15:30–17:30', en: '15:30–17:30' },
    speech: { id: 'sore ini pukul setengah empat sampai setengah enam', en: 'this afternoon from 3:30 to 5:30' },
    escalateHint: { id: 'Eskalasi 30 mnt sebelum jam mulai', en: 'Escalates 30m before window' },
  },
  scheduled: {
    label: { id: 'Jadwal Lain', en: 'Custom Time' },
    sublabel: { id: 'Pilih jam', en: 'Pick time' },
    speech: { id: 'sesuai jadwal yang dipilih', en: 'at the scheduled time' },
    escalateHint: { id: 'Eskalasi 30 mnt sebelum jam mulai', en: 'Escalates 30m before window' },
  },
};

export function formatScheduledDateTime(isoDate: string | null, lang: AppLanguage): string {
  if (!isoDate) {
    return lang === 'id' ? 'Jadwalkan lain waktu' : 'Schedule for later';
  }
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) {
    return lang === 'id' ? 'Jadwal pilihan' : 'Scheduled';
  }
  const datePart = d.toLocaleDateString(lang === 'id' ? 'id-ID' : 'en-US', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
  const timePart = d.toLocaleTimeString(lang === 'id' ? 'id-ID' : 'en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  return lang === 'id' ? `${datePart}, ${timePart} WIB` : `${datePart}, ${timePart}`;
}

export function formatTaskTimeLabel(
  timeWindow: TimeWindowType,
  windowStartAt: string | null,
  lang: AppLanguage
): string {
  if (timeWindow === 'scheduled' && windowStartAt) {
    return formatScheduledDateTime(windowStartAt, lang);
  }
  return TIME_WINDOW_COPY[timeWindow].label[lang];
}

export const STATUS_COPY: Record<
  TaskStatus,
  { label: Record<AppLanguage, string>; badgeTone: 'amber' | 'emerald' | 'teal' | 'orange' | 'gray' }
> = {
  open: { label: { id: 'Menunggu relawan', en: 'Waiting for volunteer' }, badgeTone: 'amber' },
  escalated: { label: { id: 'Ditangani Ketua RT', en: 'Escalated to RT Officer' }, badgeTone: 'orange' },
  claimed: { label: { id: 'Relawan menuju rumah', en: 'Volunteer on the way' }, badgeTone: 'emerald' },
  delivered: { label: { id: 'Sudah diantar', en: 'Delivered' }, badgeTone: 'teal' },
  rt_review: { label: { id: 'Dalam tinjauan RT', en: 'Under RT review' }, badgeTone: 'orange' },
  confirmed: { label: { id: 'Selesai & terkonfirmasi', en: 'Confirmed & closed' }, badgeTone: 'emerald' },
  cancelled: { label: { id: 'Dibatalkan', en: 'Cancelled' }, badgeTone: 'gray' },
};

export const EVENT_COPY: Record<TaskEventType, Record<AppLanguage, string>> = {
  submitted: { id: 'Permintaan dikirim', en: 'Request submitted' },
  claimed: { id: 'Diambil oleh 1 relawan terverifikasi', en: 'Claimed by 1 verified volunteer' },
  released: { id: 'Relawan melepas tugas (privasi dicabut)', en: 'Volunteer released task (PII revoked)' },
  escalated: { id: 'Otomatis dieskalasi ke Ketua RT', en: 'Auto-escalated to RT Officer' },
  rt_assigned: { id: 'Ditugaskan langsung oleh Ketua RT', en: 'Assigned directly by RT Officer' },
  delivered: { id: 'Diantar & catatan tunai disimpan', en: 'Delivered & cash record saved' },
  disputed: { id: 'Kendala dilaporkan — masuk tinjauan RT', en: 'Issue reported — sent to RT review' },
  rt_review_24h: { id: 'Belum dikonfirmasi 24 jam — masuk tinjauan RT', en: 'Unconfirmed after 24h — sent to RT review' },
  confirmed: { id: 'Diterima & ditutup (akses privasi dicabut)', en: 'Confirmed & closed (PII access revoked)' },
  cancelled: { id: 'Permintaan dibatalkan', en: 'Request cancelled' },
  purged_90d: { id: 'Pembersihan retensi 90 hari (UU PDP)', en: '90-day UU PDP retention purge' },
};

export const UI_TEXT = {
  offlineBadge: {
    id: 'Mode Demo Offline (Data Sintetis)',
    en: 'Offline Demo Fallback (Synthetic Data)',
  },
  tagline: {
    id: 'Satu permintaan, satu penanggung jawab, privasi terjaga.',
    en: 'When a request belongs to everyone, it belongs to no one.',
  },
  welcomeSubtitle: {
    id: 'Bantuan harian terpercaya antar tetangga RT 07 / RW 04 tanpa rasa sungkan.',
    en: 'Accountable, privacy-first neighborhood errands for RT 07 / RW 04.',
  },
  loginEmailLabel: { id: 'Email warga / relawan', en: 'Resident / volunteer email' },
  loginPasswordLabel: { id: 'Kata sandi', en: 'Password' },
  loginSignInBtn: { id: 'Masuk dengan Email', en: 'Sign in with Email' },
  loginGoogleBtn: { id: 'Lanjutkan dengan Google', en: 'Continue with Google' },
  demoPanelTitle: {
    id: 'Mode Demo Sintetis (RT 07 / RW 04)',
    en: 'Synthetic Demo Mode (RT 07 / RW 04)',
  },
  demoPanelHint: {
    id: 'Ketuk peran untuk langsung mencoba alur dari sudut pandang berbeda:',
    en: 'Tap any persona to jump directly into their role view:',
  },
  consentTitle: {
    id: 'Persetujuan Privasi Warga (UU PDP)',
    en: 'Resident Privacy Consent (UU PDP)',
  },
  consentSubtitle: {
    id: 'Sebelum melanjutkan, berikut cara TerasBantu melindungi data pribadi Anda sesuai UU No. 27/2022:',
    en: 'Before continuing, here is how TerasBantu protects your personal data under Law No. 27/2022:',
  },
  consentPoint1: {
    id: 'Nama, alamat, dan nomor telepon Anda tersembunyi dari relawan lain — hanya terbuka untuk 1 relawan yang mengambil tugas Anda dan langsung dicabut setelah selesai.',
    en: 'Your name, address, and phone stay hidden from unassigned volunteers — unlocked only for the 1 assigned volunteer and revoked immediately on release or completion.',
  },
  consentPoint2: {
    id: 'Untuk tugas Ambil Obat Apotek, catatan teks dan foto struk dinonaktifkan otomatis agar nama obat tidak pernah tersimpan.',
    en: 'For Pharmacy pickups, text notes and receipt uploads are automatically disabled so medicine names are never stored.',
  },
  consentPoint3: {
    id: 'Tidak ada pelacakan GPS, tidak ada unggah KTP/NIK, tidak ada AI, dan data catatan dihapus otomatis setelah 90 hari.',
    en: 'No GPS tracking, no KTP/ID card uploads, zero AI, and errand notes/receipts are purged automatically after 90 days.',
  },
  batteryTipTitle: {
    id: 'Tips HP Android Hemat Baterai',
    en: 'Budget Android Notification Tip',
  },
  batteryTipBody: {
    id: 'Agar notifikasi bantuan tidak tertunda, pilih "Tidak dibatasi" di pengaturan baterai untuk TerasBantu. Daftar tugas juga otomatis diperbarui saat aplikasi dibuka.',
    en: 'To prevent delayed alerts on budget Android devices, set TerasBantu battery usage to "Unrestricted". Lists also auto-refresh whenever you open the app.',
  },
  consentCheckbox: {
    id: 'Saya memahami dan menyetujui ketentuan privasi TerasBantu.',
    en: 'I understand and agree to TerasBantu privacy safeguards.',
  },
  consentAcceptBtn: {
    id: 'Setuju & Lanjutkan',
    en: 'Agree & Continue',
  },
  screenAGreeting: {
    id: 'Butuh bantuan apa hari ini?',
    en: 'What help do you need today?',
  },
  screenAForLabel: {
    id: 'Untuk:',
    en: 'For:',
  },
  screenAWhenTitle: {
    id: 'Kapan dibutuhkan?',
    en: 'When do you need it?',
  },
  screenAPharmacyNotice: {
    id: 'Privasi terjaga: catatan & foto struk dinonaktifkan otomatis agar nama obat tidak tersimpan. Serahkan resep asli & surat kuasa langsung di depan pintu.',
    en: 'Privacy protected: notes & receipt photos are automatically disabled so medicine names are never stored. Hand over the original prescription & authorization note at the door.',
  },
  screenANoteLabel: {
    id: 'Catatan singkat non-medis (opsional)',
    en: 'Optional brief non-medical note',
  },
  screenANotePlaceholder: {
    id: 'Contoh: 1 kg beras, minyak 1L, atau cetak KK di fotokopi',
    en: 'Example: 1 kg rice, 1L oil, or print document at copy shop',
  },
  screenAReadBackBtn: {
    id: 'Bacakan ulang pilihan saya',
    en: 'Read it back to me',
  },
  screenAReadingNow: {
    id: 'Sedang membacakan...',
    en: 'Reading aloud...',
  },
  screenASendBtn: {
    id: 'Kirim permintaan bantuan',
    en: 'Send request',
  },
  emergencyBarTitle: {
    id: 'Darurat medis? Hubungi 112 (bukan TerasBantu)',
    en: 'Medical emergency? Call 112 (not TerasBantu)',
  },
  emergencyBarCaption: {
    id: 'Pemeriksaan rutin, saran medis & ambulans tetap melalui Posbindu / Puskesmas.',
    en: 'Routine check-ups, medical advice & ambulance referrals stay with Posbindu / Puskesmas.',
  },
  volunteerTitle: {
    id: 'Bantuan Warga RW 04',
    en: 'RW 04 Neighborhood Errands',
  },
  volunteerVerifiedChip: {
    id: 'Terverifikasi RT 07 · Siap membantu',
    en: 'Verified by RT 07 · Ready to help',
  },
  volunteerUnverifiedChip: {
    id: 'Menunggu verifikasi tatap muka RT 07',
    en: 'Awaiting in-person RT 07 verification',
  },
  volunteerSuspendedChip: {
    id: 'Akun relawan ditangguhkan oleh RT 07',
    en: 'Volunteer access suspended by RT 07',
  },
  volunteerPrivacyStrip: {
    id: 'Nama, alamat, dan telepon terbuka setelah Anda mengambil tugas.',
    en: 'Name, address, and phone unlock only after you claim this task.',
  },
  volunteerClaimBtn: {
    id: 'Saya ambil tugas ini',
    en: "I'll take it",
  },
  volunteerTakenLabel: {
    id: 'Sudah diambil',
    en: 'Taken',
  },
  volunteerNewLabel: {
    id: 'Baru',
    en: 'New',
  },
  flagSecureBanner: {
    id: 'Mode Privasi Aktif · Tangkapan layar diblokir',
    en: 'Privacy Mode Active · Screenshots blocked',
  },
  cashSafetyCallout: {
    id: 'Ambil uang tunai langsung tatap muka di depan pintu (jangan pernah ditinggal tanpa pengawasan).',
    en: 'Collect cash strictly hand-to-hand at the door (never leave cash unattended).',
  },
  rtTitle: {
    id: 'Pantauan RT 07',
    en: 'RT 07 Oversight',
  },
  rtSummaryPhase1Pill: {
    id: 'Pratinjau sintetis · Fitur live & ekspor CSV diselesaikan di Final Day',
    en: 'Synthetic preview · Live SQL metrics & CSV export reserved for Final Day',
  },
} as const;
