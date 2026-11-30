import { ERRAND_COPY, TIME_WINDOW_COPY } from './l10n';
import type {
  AppLanguage,
  DemoDatabase,
  ErrandType,
  OpenTaskPublic,
  Profile,
  PushAlert,
  ResidentPrivate,
  RpcResult,
  Task,
  TaskEvent,
  TaskEventType,
  TimeWindowType,
  UserRole,
} from './types';

export function getEffectiveNowMs(db: DemoDatabase): number {
  return Date.now() + db.simulated_clock_offset_min * 60_000;
}

export function getProfile(db: DemoDatabase, profileId: string | null): Profile | undefined {
  if (!profileId) return undefined;
  return db.profiles.find((p) => p.id === profileId);
}

export function getRtCashCap(db: DemoDatabase, rtNumber: string, rwNumber: string): number {
  const officer = db.profiles.find(
    (p) => p.role === 'rt_officer' && p.rt_number === rtNumber && p.rw_number === rwNumber
  );
  return officer?.default_cash_cap_idr ?? 200000;
}

/**
 * Mirrors PostgreSQL `public.open_tasks_public` view (Section 7.2).
 * Only verified, non-suspended volunteers in the same RW see open/claimed summaries with ZERO PII.
 */
export function queryOpenTasksPublic(db: DemoDatabase, callerId: string): OpenTaskPublic[] {
  const me = getProfile(db, callerId);
  if (!me || me.role !== 'volunteer' || !me.verified_by || me.is_suspended) {
    return [];
  }
  return db.tasks
    .filter(
      (t) =>
        t.rw_number === me.rw_number && (t.status === 'open' || t.status === 'claimed')
    )
    .sort((a, b) => {
      if (a.status !== b.status) return a.status === 'open' ? -1 : 1;
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    })
    .map((t) => ({
      id: t.id,
      errand_type: t.errand_type,
      time_window: t.time_window,
      window_start_at: t.window_start_at,
      rt_number: t.rt_number,
      rw_number: t.rw_number,
      status: t.status as 'open' | 'claimed',
      cash_cap_idr: t.cash_cap_idr,
      created_at: t.created_at,
      escalate_at: t.escalate_at,
    }));
}

/**
 * Mirrors PostgreSQL RLS SELECT policy on `public.resident_private` (Section 7.3).
 * Unassigned volunteers ALWAYS receive `null`. Assigned volunteer loses access immediately on release/delivery/confirm.
 */
export function queryResidentPrivate(
  db: DemoDatabase,
  callerId: string,
  residentId: string
): ResidentPrivate | null {
  const caller = getProfile(db, callerId);
  const record = db.resident_private.find((r) => r.resident_id === residentId);
  if (!caller || !record) return null;

  if (record.resident_id === caller.id) return record;
  if (record.caregiver_id === caller.id && record.linked_by_rt_id !== null) return record;
  if (
    caller.role === 'rt_officer' &&
    caller.rt_number === record.rt_number &&
    caller.rw_number === record.rw_number
  ) {
    return record;
  }

  const hasClaimedTask = db.tasks.some(
    (t) =>
      t.resident_id === residentId &&
      t.assignee_id === caller.id &&
      t.status === 'claimed'
  );
  if (hasClaimedTask) return record;

  return null;
}

/**
 * Mirrors PostgreSQL RLS SELECT policy on `public.tasks` (Section 7.3).
 */
export function queryVisibleTasks(db: DemoDatabase, callerId: string): Task[] {
  const caller = getProfile(db, callerId);
  if (!caller) return [];

  if (caller.role === 'rt_officer') {
    return db.tasks
      .filter((t) => t.rt_number === caller.rt_number && t.rw_number === caller.rw_number)
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }

  if (caller.role === 'volunteer') {
    return db.tasks
      .filter((t) => t.assignee_id === caller.id)
      .sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime());
  }

  if (caller.role === 'caregiver') {
    const linkedResidentIds = new Set(
      db.resident_private
        .filter((r) => r.caregiver_id === caller.id && r.linked_by_rt_id !== null)
        .map((r) => r.resident_id)
    );
    return db.tasks
      .filter((t) => linkedResidentIds.has(t.resident_id) || t.submitter_id === caller.id)
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }

  return db.tasks
    .filter((t) => t.resident_id === caller.id || t.submitter_id === caller.id)
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
}

export function queryLinkedResidentsForCaller(
  db: DemoDatabase,
  callerId: string
): ResidentPrivate[] {
  const caller = getProfile(db, callerId);
  if (!caller) return [];
  if (caller.role === 'resident') {
    return db.resident_private.filter((r) => r.resident_id === caller.id);
  }
  if (caller.role === 'caregiver') {
    return db.resident_private.filter(
      (r) => r.caregiver_id === caller.id && r.linked_by_rt_id !== null
    );
  }
  if (caller.role === 'rt_officer') {
    return db.resident_private.filter(
      (r) => r.rt_number === caller.rt_number && r.rw_number === caller.rw_number
    );
  }
  return [];
}

export function queryVisibleEvents(db: DemoDatabase, callerId: string): TaskEvent[] {
  const visibleTaskIds = new Set(queryVisibleTasks(db, callerId).map((t) => t.id));
  return db.task_events
    .filter((ev) => visibleTaskIds.has(ev.task_id))
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
}

function appendEvent(
  db: DemoDatabase,
  taskId: string,
  actorId: string | null,
  eventType: TaskEventType,
  metadata: Record<string, string | number | boolean | null>,
  nowIso: string
): DemoDatabase {
  const nextEvent: TaskEvent = {
    id: db.next_event_id,
    task_id: taskId,
    actor_id: actorId,
    event_type: eventType,
    metadata,
    created_at: nowIso,
  };
  return {
    ...db,
    next_event_id: db.next_event_id + 1,
    task_events: [...db.task_events, nextEvent],
  };
}

function buildZeroPiiAlert(
  eventType: TaskEventType,
  task: Task,
  lang: AppLanguage,
  volunteerName?: string
): PushAlert {
  const errandLabel = ERRAND_COPY[task.errand_type].label[lang];
  const windowLabel = TIME_WINDOW_COPY[task.time_window].label[lang];
  const nowIso = new Date().toISOString();

  switch (eventType) {
    case 'submitted':
      return {
        id: `alert-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        event_type: 'submitted',
        target_description:
          lang === 'id'
            ? `Notifikasi FCM -> Relawan terverifikasi RW ${task.rw_number}`
            : `FCM Push -> Verified RW ${task.rw_number} volunteers`,
        title:
          lang === 'id'
            ? `Permintaan baru di RT ${task.rt_number}`
            : `New request in RT ${task.rt_number}`,
        body:
          lang === 'id'
            ? `Jenis: ${errandLabel} · ${windowLabel}. Buka TerasBantu untuk mengambil.`
            : `Type: ${errandLabel} · ${windowLabel}. Open TerasBantu to claim.`,
        created_at: nowIso,
      };
    case 'claimed':
    case 'rt_assigned':
      return {
        id: `alert-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        event_type: eventType,
        target_description:
          lang === 'id' ? 'Notifikasi FCM -> Warga & Keluarga' : 'FCM Push -> Resident & Caregiver',
        title:
          lang === 'id' ? 'Relawan sedang menuju rumah' : 'A verified volunteer is on the way',
        body:
          lang === 'id'
            ? `${volunteerName ?? 'Relawan'} (terverifikasi RT ${task.rt_number}) mengambil permintaan Anda.`
            : `${volunteerName ?? 'Volunteer'} (RT ${task.rt_number} verified) claimed your request.`,
        created_at: nowIso,
      };
    case 'escalated':
      return {
        id: `alert-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        event_type: 'escalated',
        target_description:
          lang === 'id'
            ? `Notifikasi FCM -> Ketua RT ${task.rt_number}`
            : `FCM Push -> RT ${task.rt_number} Officer`,
        title:
          lang === 'id'
            ? `Perlu perhatian di RT ${task.rt_number}`
            : `Needs attention in RT ${task.rt_number}`,
        body:
          lang === 'id'
            ? 'Ada permintaan yang belum diambil. Ketuk untuk menugaskan relawan.'
            : 'An errand is unclaimed past threshold. Tap to assign a volunteer.',
        created_at: nowIso,
      };
    case 'delivered':
      return {
        id: `alert-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        event_type: 'delivered',
        target_description:
          lang === 'id' ? 'Notifikasi FCM -> Warga & Keluarga' : 'FCM Push -> Resident & Caregiver',
        title: lang === 'id' ? 'Bantuan sudah diantar' : 'Errand delivered',
        body:
          lang === 'id'
            ? 'Mohon konfirmasi penerimaan di aplikasi TerasBantu.'
            : 'Please confirm receipt in the TerasBantu app.',
        created_at: nowIso,
      };
    case 'disputed':
    case 'rt_review_24h':
      return {
        id: `alert-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        event_type: eventType,
        target_description:
          lang === 'id'
            ? `Notifikasi FCM -> Ketua RT ${task.rt_number}`
            : `FCM Push -> RT ${task.rt_number} Officer`,
        title: lang === 'id' ? 'Tinjauan RT diperlukan' : 'RT review required',
        body:
          lang === 'id'
            ? 'Ada tugas yang menunggu konfirmasi atau tindak lanjut.'
            : 'A delivered task needs RT follow-up or confirmation.',
        created_at: nowIso,
      };
    case 'confirmed':
      return {
        id: `alert-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        event_type: 'confirmed',
        target_description:
          lang === 'id' ? 'Audit Event · Privasi Dicabut' : 'Audit Event · PII Revoked',
        title: lang === 'id' ? 'Bantuan selesai & terkonfirmasi' : 'Errand confirmed & closed',
        body:
          lang === 'id'
            ? 'Terima kasih! Akses alamat & telepon relawan telah dicabut otomatis.'
            : 'Thank you! Volunteer access to address & phone has been revoked.',
        created_at: nowIso,
      };
    default:
      return {
        id: `alert-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        event_type: eventType,
        target_description:
          lang === 'id'
            ? `Notifikasi FCM -> Relawan RW ${task.rw_number}`
            : `FCM Push -> RW ${task.rw_number} Volunteers`,
        title:
          lang === 'id'
            ? `Tugas dibuka kembali di RT ${task.rt_number}`
            : `Task reopened in RT ${task.rt_number}`,
        body:
          lang === 'id'
            ? `Jenis: ${errandLabel}. Relawan sebelumnya melepas tugas dan akses privasi dicabut.`
            : `Type: ${errandLabel}. Previous volunteer released task and PII was revoked.`,
        created_at: nowIso,
      };
  }
}

function computeWindowAndEscalation(
  timeWindow: TimeWindowType,
  nowMs: number,
  customWindowStartAt?: string | null
) {
  const nowDate = new Date(nowMs);
  if (timeWindow === 'asap') {
    return {
      window_start_at: null,
      escalate_at: new Date(nowMs + 15 * 60_000).toISOString(),
    };
  }
  if (timeWindow === 'scheduled' && customWindowStartAt) {
    const parsedMs = new Date(customWindowStartAt).getTime();
    if (!Number.isNaN(parsedMs)) {
      const escalateMs = Math.max(nowMs + 15 * 60_000, parsedMs - 30 * 60_000);
      return {
        window_start_at: new Date(parsedMs).toISOString(),
        escalate_at: new Date(escalateMs).toISOString(),
      };
    }
  }
  if (timeWindow === 'today_10_12') {
    const startMs = nowMs + 60 * 60_000;
    return {
      window_start_at: new Date(startMs).toISOString(),
      escalate_at: new Date(startMs - 30 * 60_000).toISOString(),
    };
  }
  const tomorrow = new Date(nowDate);
  tomorrow.setDate(tomorrow.getDate() + 1);
  if (timeWindow === 'tomorrow_morning') {
    tomorrow.setHours(8, 0, 0, 0);
  } else {
    tomorrow.setHours(15, 0, 0, 0);
  }
  return {
    window_start_at: tomorrow.toISOString(),
    escalate_at: new Date(tomorrow.getTime() - 30 * 60_000).toISOString(),
  };
}

/** RPC 1: create_task() — Deterministic, enforces pharmacy CHECK & caregiver RT-linking */
export function rpcCreateTask(
  db: DemoDatabase,
  params: {
    callerId: string;
    residentId: string;
    errandType: ErrandType;
    timeWindow: TimeWindowType;
    windowStartAt?: string | null;
    note?: string | null;
    lang: AppLanguage;
  }
): { db: DemoDatabase; result: RpcResult<Task> } {
  const caller = getProfile(db, params.callerId);
  const resident = db.resident_private.find((r) => r.resident_id === params.residentId);
  if (!caller || !resident) {
    return {
      db,
      result: {
        ok: false,
        error_code: 'NOT_FOUND',
        error_id: 'Data warga tidak ditemukan.',
        error_en: 'Resident profile not found.',
      },
    };
  }

  const isSelf = caller.id === resident.resident_id;
  const isLinkedCaregiver =
    caller.role === 'caregiver' &&
    resident.caregiver_id === caller.id &&
    resident.linked_by_rt_id !== null;
  const isSameRtOfficer =
    caller.role === 'rt_officer' &&
    caller.rt_number === resident.rt_number &&
    caller.rw_number === resident.rw_number;

  if (!isSelf && !isLinkedCaregiver && !isSameRtOfficer) {
    return {
      db,
      result: {
        ok: false,
        error_code: 'FORBIDDEN_PROXY',
        error_id: 'Keluarga harus ditautkan oleh Ketua RT sebelum mengajukan bantuan.',
        error_en: 'Caregiver must be linked by the RT Officer before submitting requests.',
      },
    };
  }

  // Server-side pharmacy privacy guard (`chk_pharmacy_no_note_or_receipt`)
  const trimmedNote = params.note?.trim() || null;
  if (params.errandType === 'pharmacy' && trimmedNote !== null) {
    return {
      db,
      result: {
        ok: false,
        error_code: 'PHARMACY_NOTE_FORBIDDEN',
        error_id: 'Catatan teks dilarang untuk tugas Apotek (UU PDP).',
        error_en: 'Text notes are strictly forbidden for Pharmacy tasks (UU PDP).',
      },
    };
  }

  const nowMs = getEffectiveNowMs(db);
  const nowIso = new Date(nowMs).toISOString();
  const { window_start_at, escalate_at } = computeWindowAndEscalation(
    params.timeWindow,
    nowMs,
    params.windowStartAt
  );
  const cashCap = getRtCashCap(db, resident.rt_number, resident.rw_number);

  const newTask: Task = {
    id: `task-${Date.now().toString(36)}`,
    resident_id: resident.resident_id,
    submitter_id: caller.id,
    assignee_id: null,
    rt_number: resident.rt_number,
    rw_number: resident.rw_number,
    errand_type: params.errandType,
    time_window: params.timeWindow,
    window_start_at,
    status: 'open',
    note: params.errandType === 'pharmacy' ? null : trimmedNote,
    cash_cap_idr: cashCap,
    cash_received_idr: null,
    change_returned_idr: null,
    receipt_path: null,
    escalate_at,
    delivered_at: null,
    confirmed_at: null,
    purged_at: null,
    is_synthetic: true,
    created_at: nowIso,
    updated_at: nowIso,
  };

  let nextDb: DemoDatabase = {
    ...db,
    tasks: [newTask, ...db.tasks],
  };
  nextDb = appendEvent(
    nextDb,
    newTask.id,
    caller.id,
    'submitted',
    {
      errand_type: newTask.errand_type,
      time_window: newTask.time_window,
      rt_number: newTask.rt_number,
      pharmacy_guard: newTask.errand_type === 'pharmacy',
    },
    nowIso
  );

  return {
    db: nextDb,
    result: {
      ok: true,
      data: newTask,
      alert: buildZeroPiiAlert('submitted', newTask, params.lang),
    },
  };
}

/** RPC 2: claim_task() — Atomic single-owner lock */
export function rpcClaimTask(
  db: DemoDatabase,
  params: { callerId: string; taskId: string; lang: AppLanguage }
): { db: DemoDatabase; result: RpcResult<Task> } {
  const caller = getProfile(db, params.callerId);
  if (!caller || caller.role !== 'volunteer') {
    return {
      db,
      result: {
        ok: false,
        error_code: 'ROLE_FORBIDDEN',
        error_id: 'Hanya relawan terverifikasi yang dapat mengambil tugas.',
        error_en: 'Only verified volunteers can claim tasks.',
      },
    };
  }
  if (!caller.verified_by) {
    return {
      db,
      result: {
        ok: false,
        error_code: 'UNVERIFIED_VOLUNTEER',
        error_id: 'Akun Anda belum diverifikasi tatap muka oleh Ketua RT 07.',
        error_en: 'Your account awaits in-person verification by the RT 07 Officer.',
      },
    };
  }
  if (caller.is_suspended) {
    return {
      db,
      result: {
        ok: false,
        error_code: 'VOLUNTEER_SUSPENDED',
        error_id: 'Akses relawan Anda sedang ditangguhkan oleh Ketua RT.',
        error_en: 'Your volunteer access is currently suspended by the RT Officer.',
      },
    };
  }

  const target = db.tasks.find((t) => t.id === params.taskId);
  if (!target || target.rw_number !== caller.rw_number) {
    return {
      db,
      result: {
        ok: false,
        error_code: 'CROSS_RW_DENIED',
        error_id: 'Tugas di luar wilayah RW Anda tidak dapat diakses.',
        error_en: 'Tasks outside your RW cannot be claimed.',
      },
    };
  }

  if (target.status !== 'open') {
    return {
      db,
      result: {
        ok: false,
        error_code: 'ALREADY_CLAIMED',
        error_id: 'Tugas ini sudah diambil oleh relawan lain (kunci atomik satu pemilik).',
        error_en: 'This task was already claimed by another volunteer (atomic single-owner lock).',
      },
    };
  }

  const nowIso = new Date(getEffectiveNowMs(db)).toISOString();
  const updated: Task = {
    ...target,
    status: 'claimed',
    assignee_id: caller.id,
    updated_at: nowIso,
  };

  let nextDb: DemoDatabase = {
    ...db,
    tasks: db.tasks.map((t) => (t.id === updated.id ? updated : t)),
  };
  nextDb = appendEvent(
    nextDb,
    updated.id,
    caller.id,
    'claimed',
    { rt_number: updated.rt_number, pii_unlocked: true },
    nowIso
  );

  return {
    db: nextDb,
    result: {
      ok: true,
      data: updated,
      alert: buildZeroPiiAlert('claimed', updated, params.lang, caller.full_name),
    },
  };
}

/** RPC 3: release_task() — Immediately revokes PII; escalates if past escalate_at */
export function rpcReleaseTask(
  db: DemoDatabase,
  params: { callerId: string; taskId: string; lang: AppLanguage }
): { db: DemoDatabase; result: RpcResult<Task> } {
  const target = db.tasks.find((t) => t.id === params.taskId);
  if (!target || target.assignee_id !== params.callerId || target.status !== 'claimed') {
    return {
      db,
      result: {
        ok: false,
        error_code: 'NOT_ASSIGNEE',
        error_id: 'Anda tidak sedang memegang tugas aktif ini.',
        error_en: 'You are not the active owner of this task.',
      },
    };
  }

  const nowMs = getEffectiveNowMs(db);
  const nowIso = new Date(nowMs).toISOString();
  const isPastEscalate = nowMs >= new Date(target.escalate_at).getTime();
  const nextStatus = isPastEscalate ? 'escalated' : 'open';

  const updated: Task = {
    ...target,
    assignee_id: null,
    status: nextStatus,
    updated_at: nowIso,
  };

  let nextDb: DemoDatabase = {
    ...db,
    tasks: db.tasks.map((t) => (t.id === updated.id ? updated : t)),
  };
  nextDb = appendEvent(
    nextDb,
    updated.id,
    params.callerId,
    'released',
    { next_status: nextStatus, pii_revoked: true },
    nowIso
  );

  if (isPastEscalate) {
    nextDb = appendEvent(
      nextDb,
      updated.id,
      null,
      'escalated',
      { reason: 'released_past_escalate_at' },
      nowIso
    );
  }

  return {
    db: nextDb,
    result: {
      ok: true,
      data: updated,
      alert: buildZeroPiiAlert(isPastEscalate ? 'escalated' : 'released', updated, params.lang),
    },
  };
}

/** RPC 4: mark_delivered() — Enforces cash cap CHECK & pharmacy no-receipt guard */
export function rpcMarkDelivered(
  db: DemoDatabase,
  params: {
    callerId: string;
    taskId: string;
    cashReceivedIdr: number;
    changeReturnedIdr: number;
    receiptPath?: string | null;
    receiptPreviewDataUrl?: string | null;
    lang: AppLanguage;
  }
): { db: DemoDatabase; result: RpcResult<Task> } {
  const target = db.tasks.find((t) => t.id === params.taskId);
  if (!target || target.assignee_id !== params.callerId || target.status !== 'claimed') {
    return {
      db,
      result: {
        ok: false,
        error_code: 'NOT_ASSIGNEE',
        error_id: 'Hanya penanggung jawab aktif yang bisa menandai selesai diantar.',
        error_en: 'Only the active owner can mark this task delivered.',
      },
    };
  }

  if (target.errand_type === 'pharmacy' && (params.receiptPath || params.receiptPreviewDataUrl)) {
    return {
      db,
      result: {
        ok: false,
        error_code: 'PHARMACY_RECEIPT_FORBIDDEN',
        error_id: 'Foto struk dilarang untuk tugas Apotek (proteksi UU PDP).',
        error_en: 'Receipt photos are strictly forbidden for Pharmacy tasks (UU PDP guard).',
      },
    };
  }

  if (
    Number.isNaN(params.cashReceivedIdr) ||
    params.cashReceivedIdr < 0 ||
    params.cashReceivedIdr > target.cash_cap_idr
  ) {
    return {
      db,
      result: {
        ok: false,
        error_code: 'CASH_CAP_EXCEEDED',
        error_id: `Uang tunai melebihi batas RT (maks. Rp ${target.cash_cap_idr.toLocaleString('id-ID')}).`,
        error_en: `Cash exceeds RT cash cap (max Rp ${target.cash_cap_idr.toLocaleString('id-ID')}).`,
      },
    };
  }

  if (
    Number.isNaN(params.changeReturnedIdr) ||
    params.changeReturnedIdr < 0 ||
    params.changeReturnedIdr > params.cashReceivedIdr
  ) {
    return {
      db,
      result: {
        ok: false,
        error_code: 'INVALID_CHANGE',
        error_id: 'Jumlah kembalian tidak valid (tidak boleh negatif atau melebihi uang diterima).',
        error_en: 'Invalid change amount (cannot be negative or exceed cash received).',
      },
    };
  }

  const nowIso = new Date(getEffectiveNowMs(db)).toISOString();
  const updated: Task = {
    ...target,
    status: 'delivered',
    cash_received_idr: params.cashReceivedIdr,
    change_returned_idr: params.changeReturnedIdr,
    receipt_path:
      target.errand_type === 'pharmacy' ? null : (params.receiptPath ?? null),
    receipt_preview_data_url:
      target.errand_type === 'pharmacy' ? null : (params.receiptPreviewDataUrl ?? null),
    delivered_at: nowIso,
    updated_at: nowIso,
  };

  let nextDb: DemoDatabase = {
    ...db,
    tasks: db.tasks.map((t) => (t.id === updated.id ? updated : t)),
  };
  nextDb = appendEvent(
    nextDb,
    updated.id,
    params.callerId,
    'delivered',
    {
      cash_received_idr: params.cashReceivedIdr,
      change_returned_idr: params.changeReturnedIdr,
      has_receipt: updated.receipt_path !== null,
      pii_revoked: true,
    },
    nowIso
  );

  return {
    db: nextDb,
    result: {
      ok: true,
      data: updated,
      alert: buildZeroPiiAlert('delivered', updated, params.lang),
    },
  };
}

/** RPC 5: confirm_task() — Resident, submitter, or same-RT officer confirms delivery */
export function rpcConfirmTask(
  db: DemoDatabase,
  params: { callerId: string; taskId: string; rtResolutionNote?: string; lang: AppLanguage }
): { db: DemoDatabase; result: RpcResult<Task> } {
  const caller = getProfile(db, params.callerId);
  const target = db.tasks.find((t) => t.id === params.taskId);
  if (!caller || !target) {
    return {
      db,
      result: {
        ok: false,
        error_code: 'NOT_FOUND',
        error_id: 'Tugas tidak ditemukan.',
        error_en: 'Task not found.',
      },
    };
  }

  const resident = db.resident_private.find((r) => r.resident_id === target.resident_id);
  const isLinkedCaregiver =
    caller.role === 'caregiver' &&
    resident?.caregiver_id === caller.id &&
    resident?.linked_by_rt_id !== null;
  const isSameRtOfficer =
    caller.role === 'rt_officer' &&
    caller.rt_number === target.rt_number &&
    caller.rw_number === target.rw_number;
  const isResidentOrSubmitter =
    caller.id === target.resident_id || caller.id === target.submitter_id || isLinkedCaregiver;

  const allowedStatus =
    (isResidentOrSubmitter && target.status === 'delivered') ||
    (isSameRtOfficer && (target.status === 'delivered' || target.status === 'rt_review'));

  if (!allowedStatus) {
    return {
      db,
      result: {
        ok: false,
        error_code: 'FORBIDDEN_CONFIRM',
        error_id: 'Konfirmasi tidak diizinkan untuk peran atau status tugas ini.',
        error_en: 'Confirmation is not allowed for this role or task status.',
      },
    };
  }

  const nowIso = new Date(getEffectiveNowMs(db)).toISOString();
  const updated: Task = {
    ...target,
    status: 'confirmed',
    confirmed_at: nowIso,
    rt_resolution_note: params.rtResolutionNote ?? target.rt_resolution_note ?? null,
    updated_at: nowIso,
  };

  let nextDb: DemoDatabase = {
    ...db,
    tasks: db.tasks.map((t) => (t.id === updated.id ? updated : t)),
  };
  nextDb = appendEvent(
    nextDb,
    updated.id,
    caller.id,
    'confirmed',
    {
      confirmed_by_role: caller.role,
      pii_revoked: true,
    },
    nowIso
  );

  return {
    db: nextDb,
    result: {
      ok: true,
      data: updated,
      alert: buildZeroPiiAlert('confirmed', updated, params.lang),
    },
  };
}

/** RPC 6: dispute_task() — Resident/submitter flags issue -> rt_review */
export function rpcDisputeTask(
  db: DemoDatabase,
  params: { callerId: string; taskId: string; reasonCode: string; lang: AppLanguage }
): { db: DemoDatabase; result: RpcResult<Task> } {
  const target = db.tasks.find((t) => t.id === params.taskId);
  if (!target || target.status !== 'delivered') {
    return {
      db,
      result: {
        ok: false,
        error_code: 'INVALID_STATE',
        error_id: 'Kendala hanya dapat dilaporkan setelah tugas diantar.',
        error_en: 'Issues can only be reported after delivery.',
      },
    };
  }

  const nowIso = new Date(getEffectiveNowMs(db)).toISOString();
  const updated: Task = {
    ...target,
    status: 'rt_review',
    dispute_reason: params.reasonCode,
    updated_at: nowIso,
  };

  let nextDb: DemoDatabase = {
    ...db,
    tasks: db.tasks.map((t) => (t.id === updated.id ? updated : t)),
  };
  nextDb = appendEvent(
    nextDb,
    updated.id,
    params.callerId,
    'disputed',
    { reason_code: params.reasonCode },
    nowIso
  );

  return {
    db: nextDb,
    result: {
      ok: true,
      data: updated,
      alert: buildZeroPiiAlert('disputed', updated, params.lang),
    },
  };
}

/** Cancel open or escalated task by requester */
export function rpcCancelTask(
  db: DemoDatabase,
  params: { callerId: string; taskId: string }
): { db: DemoDatabase; result: RpcResult<Task> } {
  const target = db.tasks.find((t) => t.id === params.taskId);
  if (!target || (target.status !== 'open' && target.status !== 'escalated')) {
    return {
      db,
      result: {
        ok: false,
        error_code: 'CANNOT_CANCEL',
        error_id: 'Permintaan hanya dapat dibatalkan sebelum diambil relawan.',
        error_en: 'Requests can only be cancelled before a volunteer claims them.',
      },
    };
  }
  const nowIso = new Date(getEffectiveNowMs(db)).toISOString();
  const updated: Task = { ...target, status: 'cancelled', updated_at: nowIso };
  let nextDb: DemoDatabase = {
    ...db,
    tasks: db.tasks.map((t) => (t.id === updated.id ? updated : t)),
  };
  nextDb = appendEvent(nextDb, updated.id, params.callerId, 'cancelled', {}, nowIso);
  return { db: nextDb, result: { ok: true, data: updated } };
}

/** RPC 7: rt_assign_or_handle_task() — RT Officer assigns verified RW volunteer or self */
export function rpcRtAssignOrHandle(
  db: DemoDatabase,
  params: { callerId: string; taskId: string; assigneeId: string; lang: AppLanguage }
): { db: DemoDatabase; result: RpcResult<Task> } {
  const caller = getProfile(db, params.callerId);
  const target = db.tasks.find((t) => t.id === params.taskId);
  const assignee = getProfile(db, params.assigneeId);

  if (
    !caller ||
    caller.role !== 'rt_officer' ||
    !target ||
    caller.rt_number !== target.rt_number ||
    caller.rw_number !== target.rw_number
  ) {
    return {
      db,
      result: {
        ok: false,
        error_code: 'RT_FORBIDDEN',
        error_id: 'Hanya Ketua RT wilayah terkait yang dapat menugaskan.',
        error_en: 'Only the same-RT officer can assign this task.',
      },
    };
  }

  if (target.status !== 'open' && target.status !== 'escalated') {
    return {
      db,
      result: {
        ok: false,
        error_code: 'INVALID_STATE',
        error_id: 'Tugas sudah memiliki penanggung jawab.',
        error_en: 'Task already has an owner.',
      },
    };
  }

  const validSelf = assignee?.id === caller.id;
  const validVolunteer =
    assignee &&
    assignee.role === 'volunteer' &&
    assignee.verified_by !== null &&
    !assignee.is_suspended &&
    assignee.rw_number === caller.rw_number;

  if (!validSelf && !validVolunteer) {
    return {
      db,
      result: {
        ok: false,
        error_code: 'INVALID_ASSIGNEE',
        error_id: 'Pilih relawan RW terverifikasi atau tangani langsung.',
        error_en: 'Select a verified RW volunteer or handle it directly.',
      },
    };
  }

  const nowIso = new Date(getEffectiveNowMs(db)).toISOString();
  const updated: Task = {
    ...target,
    assignee_id: assignee!.id,
    status: 'claimed',
    updated_at: nowIso,
  };

  let nextDb: DemoDatabase = {
    ...db,
    tasks: db.tasks.map((t) => (t.id === updated.id ? updated : t)),
  };
  nextDb = appendEvent(
    nextDb,
    updated.id,
    caller.id,
    'rt_assigned',
    { handled_directly: validSelf, pii_unlocked: true },
    nowIso
  );

  return {
    db: nextDb,
    result: {
      ok: true,
      data: updated,
      alert: buildZeroPiiAlert('rt_assigned', updated, params.lang, assignee!.full_name),
    },
  };
}

/** RT Governance RPCs */
export function rpcRtVerifyVolunteer(
  db: DemoDatabase,
  callerId: string,
  volunteerId: string,
  verified: boolean
): DemoDatabase {
  const caller = getProfile(db, callerId);
  if (!caller || caller.role !== 'rt_officer') return db;
  const nowIso = new Date(getEffectiveNowMs(db)).toISOString();
  return {
    ...db,
    profiles: db.profiles.map((p) =>
      p.id === volunteerId && p.role === 'volunteer' && p.rw_number === caller.rw_number
        ? {
            ...p,
            verified_by: verified ? caller.id : null,
            verified_at: verified ? nowIso : null,
            role_badge_id: verified ? 'Relawan · Terverifikasi RT 07' : 'Relawan Baru (Belum Verifikasi)',
            role_badge_en: verified ? 'Volunteer · RT 07 Verified' : 'Unverified Volunteer',
          }
        : p
    ),
  };
}

export function rpcRtSuspendVolunteer(
  db: DemoDatabase,
  callerId: string,
  volunteerId: string,
  suspended: boolean
): DemoDatabase {
  const caller = getProfile(db, callerId);
  if (!caller || caller.role !== 'rt_officer') return db;
  return {
    ...db,
    profiles: db.profiles.map((p) =>
      p.id === volunteerId && p.role === 'volunteer' && p.rw_number === caller.rw_number
        ? { ...p, is_suspended: suspended }
        : p
    ),
  };
}

export function rpcRtLinkCaregiver(
  db: DemoDatabase,
  callerId: string,
  residentId: string,
  caregiverId: string | null
): DemoDatabase {
  const caller = getProfile(db, callerId);
  if (!caller || caller.role !== 'rt_officer') return db;
  const nowIso = new Date(getEffectiveNowMs(db)).toISOString();
  return {
    ...db,
    resident_private: db.resident_private.map((r) =>
      r.resident_id === residentId && r.rt_number === caller.rt_number
        ? {
            ...r,
            caregiver_id: caregiverId,
            linked_by_rt_id: caregiverId ? caller.id : null,
            updated_at: nowIso,
          }
        : r
    ),
  };
}

export function rpcRtUpdateCashCap(
  db: DemoDatabase,
  callerId: string,
  newCapIdr: number
): DemoDatabase {
  const caller = getProfile(db, callerId);
  if (!caller || caller.role !== 'rt_officer' || newCapIdr < 25000 || newCapIdr > 2000000) {
    return db;
  }
  return {
    ...db,
    profiles: db.profiles.map((p) =>
      p.rt_number === caller.rt_number && p.rw_number === caller.rw_number
        ? { ...p, default_cash_cap_idr: newCapIdr }
        : p
    ),
  };
}

export function rpcAcceptConsent(db: DemoDatabase, callerId: string): DemoDatabase {
  const nowIso = new Date(getEffectiveNowMs(db)).toISOString();
  return {
    ...db,
    profiles: db.profiles.map((p) =>
      p.id === callerId ? { ...p, consent_accepted_at: nowIso } : p
    ),
  };
}

/** Temporary local auth: login with email & password */
export function rpcAuthenticateUser(
  db: DemoDatabase,
  email: string,
  password: string
): RpcResult<Profile> {
  const normalizedEmail = email.trim().toLowerCase();
  const profile = db.profiles.find((p) => p.email.toLowerCase() === normalizedEmail);
  if (!profile) {
    return {
      ok: false,
      error_code: 'ACCOUNT_NOT_FOUND',
      error_id: 'Email belum terdaftar di database sementara. Cek daftar akun demo atau klik Daftar.',
      error_en: 'Email not found in temporary database. Check the demo accounts or tap Sign Up.',
    };
  }
  if (profile.password !== password) {
    return {
      ok: false,
      error_code: 'INVALID_PASSWORD',
      error_id: 'Kata sandi salah. Kata sandi semua akun demo bawaan adalah 123456.',
      error_en: 'Incorrect password. Default password for all seed demo accounts is 123456.',
    };
  }
  return { ok: true, data: profile };
}

/** Temporary local auth: register a brand new user into the temporary database */
export function rpcRegisterUser(
  db: DemoDatabase,
  params: {
    fullName: string;
    email: string;
    password: string;
    role: UserRole;
  }
): { db: DemoDatabase; result: RpcResult<Profile> } {
  const normalizedEmail = params.email.trim().toLowerCase();
  const trimmedName = params.fullName.trim();

  if (!trimmedName || trimmedName.length < 2) {
    return {
      db,
      result: {
        ok: false,
        error_code: 'INVALID_NAME',
        error_id: 'Mohon masukkan nama lengkap minimal 2 huruf.',
        error_en: 'Please enter a full name (at least 2 characters).',
      },
    };
  }

  if (!normalizedEmail || !normalizedEmail.includes('@')) {
    return {
      db,
      result: {
        ok: false,
        error_code: 'INVALID_EMAIL',
        error_id: 'Format email belum valid.',
        error_en: 'Please enter a valid email address.',
      },
    };
  }

  if (params.password.length < 4) {
    return {
      db,
      result: {
        ok: false,
        error_code: 'WEAK_PASSWORD',
        error_id: 'Kata sandi minimal 4 karakter.',
        error_en: 'Password must be at least 4 characters.',
      },
    };
  }

  if (db.profiles.some((p) => p.email.toLowerCase() === normalizedEmail)) {
    return {
      db,
      result: {
        ok: false,
        error_code: 'EMAIL_EXISTS',
        error_id: 'Email ini sudah terdaftar. Silakan masuk atau gunakan email lain.',
        error_en: 'This email is already registered. Please sign in instead.',
      },
    };
  }

  const nowIso = new Date(getEffectiveNowMs(db)).toISOString();
  const newId = `prof-custom-${Date.now().toString(36)}`;
  const requiresVerification = params.role === 'volunteer' || params.role === 'rt_officer';

  const roleBadgeMap: Record<UserRole, { id: string; en: string }> = {
    resident: { id: 'Warga Baru · RT 07', en: 'New Resident · RT 07' },
    caregiver: { id: 'Pendamping Baru · RT 07', en: 'New Caregiver · RT 07' },
    volunteer: { id: 'Relawan Baru (Menunggu Verifikasi)', en: 'New Volunteer (Pending)' },
    rt_officer: { id: 'Calon Pengurus RT (Menunggu Verifikasi)', en: 'Pending RT Officer' },
  };

  const newProfile: Profile = {
    id: newId,
    email: normalizedEmail,
    password: params.password,
    full_name: trimmedName,
    role: params.role,
    role_badge_id: roleBadgeMap[params.role].id,
    role_badge_en: roleBadgeMap[params.role].en,
    community_group: params.role === 'volunteer' ? 'Warga RT 07 / RW 04' : undefined,
    rt_number: '07',
    rw_number: '04',
    verified_by: requiresVerification ? null : 'prof-hendra-rt07',
    verified_at: requiresVerification ? null : nowIso,
    is_suspended: false,
    default_cash_cap_idr: getRtCashCap(db, '07', '04'),
    consent_accepted_at: null,
    is_synthetic: true,
    created_at: nowIso,
  };

  const nextResidentPrivate =
    params.role === 'resident'
      ? [
          ...db.resident_private,
          {
            resident_id: newId,
            full_name: trimmedName,
            address: 'Jl. Melati Baru, RT 07 / RW 04 (Data Sintetis)',
            phone: '0812-0000-0799',
            caregiver_id: null,
            linked_by_rt_id: null,
            rt_number: '07',
            rw_number: '04',
            has_smartphone: true,
            is_synthetic: true,
            updated_at: nowIso,
          },
        ]
      : db.resident_private;

  const nextDb: DemoDatabase = {
    ...db,
    profiles: [...db.profiles, newProfile],
    resident_private: nextResidentPrivate,
  };

  return {
    db: nextDb,
    result: { ok: true, data: newProfile },
  };
}

export function rpcRequestDataDeletion(db: DemoDatabase, callerId: string): DemoDatabase {
  const already = db.deletion_requests.some((d) => d.requester_id === callerId);
  if (already) return db;
  return {
    ...db,
    deletion_requests: [
      ...db.deletion_requests,
      {
        id: `del-${Date.now().toString(36)}`,
        requester_id: callerId,
        created_at: new Date(getEffectiveNowMs(db)).toISOString(),
        status: 'pending_rt_confirmation',
      },
    ],
  };
}

/**
 * Mirrors PostgreSQL `run_scheduled_maintenance()` (`pg_cron` 1-minute job, Section 7.6).
 * Advances simulated clock optionally so judges can demonstrate deterministic 15m escalation & 24h RT review live!
 */
export function rpcRunScheduledMaintenance(
  db: DemoDatabase,
  advanceMinutes: number,
  lang: AppLanguage
): {
  db: DemoDatabase;
  escalatedCount: number;
  reviewCount: number;
  alerts: PushAlert[];
} {
  let nextDb: DemoDatabase = {
    ...db,
    simulated_clock_offset_min: db.simulated_clock_offset_min + advanceMinutes,
  };
  const nowMs = getEffectiveNowMs(nextDb);
  const nowIso = new Date(nowMs).toISOString();
  let escalatedCount = 0;
  let reviewCount = 0;
  const alerts: PushAlert[] = [];

  const updatedTasks = nextDb.tasks.map((task) => {
    if (task.status === 'open' && nowMs >= new Date(task.escalate_at).getTime()) {
      escalatedCount += 1;
      const escalatedTask: Task = { ...task, status: 'escalated', updated_at: nowIso };
      nextDb = appendEvent(
        nextDb,
        task.id,
        null,
        'escalated',
        { reason: 'pg_cron_unclaimed_threshold', rt_number: task.rt_number },
        nowIso
      );
      alerts.push(buildZeroPiiAlert('escalated', escalatedTask, lang));
      return escalatedTask;
    }

    if (
      task.status === 'delivered' &&
      task.delivered_at &&
      nowMs >= new Date(task.delivered_at).getTime() + 24 * 60 * 60_000
    ) {
      reviewCount += 1;
      const reviewTask: Task = { ...task, status: 'rt_review', updated_at: nowIso };
      nextDb = appendEvent(
        nextDb,
        task.id,
        null,
        'rt_review_24h',
        { reason: 'pg_cron_unconfirmed_24h', rt_number: task.rt_number },
        nowIso
      );
      alerts.push(buildZeroPiiAlert('rt_review_24h', reviewTask, lang));
      return reviewTask;
    }

    return task;
  });

  nextDb = { ...nextDb, tasks: updatedTasks };
  return { db: nextDb, escalatedCount, reviewCount, alerts };
}

/**
 * Live demo of Test T05_ATOMIC_CONCURRENCY:
 * Two verified RW 04 volunteers attempt to claim the exact same open task simultaneously.
 * Deterministic guarantee: exactly 1 succeeds, 1 receives conflict.
 */
export function rpcSimulateConcurrentClaim(
  db: DemoDatabase,
  params: { taskId: string; firstVolunteerId: string; secondVolunteerId: string; lang: AppLanguage }
): {
  db: DemoDatabase;
  winnerId: string | null;
  loserId: string | null;
  winnerResult: RpcResult<Task>;
  loserResult: RpcResult<Task>;
} {
  const firstAttempt = rpcClaimTask(db, {
    callerId: params.firstVolunteerId,
    taskId: params.taskId,
    lang: params.lang,
  });
  const secondAttempt = rpcClaimTask(firstAttempt.db, {
    callerId: params.secondVolunteerId,
    taskId: params.taskId,
    lang: params.lang,
  });
  return {
    db: secondAttempt.db,
    winnerId: firstAttempt.result.ok ? params.firstVolunteerId : null,
    loserId: firstAttempt.result.ok ? params.secondVolunteerId : params.firstVolunteerId,
    winnerResult: firstAttempt.result,
    loserResult: secondAttempt.result,
  };
}
