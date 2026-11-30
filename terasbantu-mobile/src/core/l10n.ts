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
    label: { id: 'Belanja harian', en: 'Groceries' },
    subtitle: { id: 'Pasar, warung, kebutuhan rumah', en: 'Market, local shop, daily goods' },
    speech: { id: 'Belanja harian', en: 'Groceries' },
    color: '#0F5C43',
    softBg: '#E6F4EE',
  },
  pharmacy: {
    label: { id: 'Ambil obat apotek', en: 'Pharmacy pickup' },
    subtitle: { id: 'Dengan resep & surat kuasa', en: 'With prescription & auth note' },
    speech: { id: 'Ambil obat di apotek', en: 'Pharmacy pickup' },
    color: '#0E7490',
    softBg: '#E0F2FE',
  },
  small_errand: {
    label: { id: 'Urusan ringan', en: 'Small errand' },
    subtitle: { id: 'Tagihan, pos, laundry, cetak', en: 'Bills, post, laundry, printing' },
    speech: { id: 'Urusan ringan', en: 'Small errand' },
    color: '#B45309',
    softBg: '#FEF3C7',
  },
  other: {
    label: { id: 'Lainnya', en: 'Other' },
    subtitle: { id: 'Bantuan ringan sekitar rumah', en: 'Light help around the home' },
    speech: { id: 'Bantuan lainnya', en: 'Other light errand' },
    color: '#4338CA',
    softBg: '#EEF2FF',
  },
};

export const TIME_WINDOW_COPY: Record<
  TimeWindowType,
  {
    label: Record<AppLanguage, string>;
    speech: Record<AppLanguage, string>;
    escalateHint: Record<AppLanguage, string>;
  }
> = {
  asap: {
    label: { id: 'Secepatnya', en: 'As soon as possible' },
    speech: { id: 'secepatnya', en: 'as soon as possible' },
    escalateHint: { id: 'Eskalasi RT bila >15 mnt', en: 'Escalates to RT after 15m' },
  },
  today_10_12: {
    label: { id: 'Hari ini 10–12', en: 'Today 10–12' },
    speech: { id: 'hari ini pukul sepuluh sampai dua belas', en: 'today from ten to twelve' },
    escalateHint: { id: 'Eskalasi 30 mnt sebelum jam mulai', en: 'Escalates 30m before window' },
  },
  tomorrow_morning: {
    label: { id: 'Besok pagi', en: 'Tomorrow morning' },
    speech: { id: 'besok pagi', en: 'tomorrow morning' },
    escalateHint: { id: 'Eskalasi 07.30 WIB bila belum diambil', en: 'Escalates 07:30 WIB if open' },
  },
  tomorrow_afternoon: {
    label: { id: 'Besok sore', en: 'Tomorrow afternoon' },
    speech: { id: 'besok sore', en: 'tomorrow afternoon' },
    escalateHint: { id: 'Eskalasi 14.30 WIB bila belum diambil', en: 'Escalates 14:30 WIB if open' },
  },
};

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
