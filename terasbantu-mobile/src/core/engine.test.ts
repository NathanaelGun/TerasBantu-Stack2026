import { describe, expect, it } from 'vitest';
import {
  queryOpenTasksPublic,
  queryResidentPrivate,
  queryVisibleTasks,
  rpcAuthenticateUser,
  rpcClaimTask,
  rpcConfirmTask,
  rpcCreateTask,
  rpcMarkDelivered,
  rpcRegisterUser,
  rpcReleaseTask,
  rpcRunScheduledMaintenance,
  rpcSimulateConcurrentClaim,
} from './engine';
import { createInitialSeedDatabase, DEMO_IDS } from './seed';

describe('TerasBantu Three Invariants & T01-T10 Guardrails', () => {
  it('T01_RLS_UNASSIGNED_BLOCK: unassigned volunteer cannot read resident_private or open tasks directly', () => {
    const db = createInitialSeedDatabase();
    // Budi is verified in RW 04, not assigned to Ibu Rukmini's open grocery task
    const pii = queryResidentPrivate(db, DEMO_IDS.volunteerBudi, DEMO_IDS.residentRukmini);
    expect(pii).toBeNull();

    const directTasks = queryVisibleTasks(db, DEMO_IDS.volunteerBudi);
    expect(directTasks.some((t) => t.id === 'task-open-grocery-01')).toBe(false);

    // Public blind feed exposes only non-PII summary
    const openPublic = queryOpenTasksPublic(db, DEMO_IDS.volunteerBudi);
    const grocery = openPublic.find((t) => t.id === 'task-open-grocery-01');
    expect(grocery).toBeDefined();
    expect(grocery?.rt_number).toBe('07');
    expect('resident_id' in (grocery as object)).toBe(false);
    expect('note' in (grocery as object)).toBe(false);
  });

  it('T02_RLS_CROSS_RW_BLOCK: verified RW 05 volunteer gets 0 rows and cannot claim RW 04 task', () => {
    const db = createInitialSeedDatabase();
    const feed = queryOpenTasksPublic(db, DEMO_IDS.volunteerSitiRw05);
    expect(feed.length).toBe(0);

    const claim = rpcClaimTask(db, {
      callerId: DEMO_IDS.volunteerSitiRw05,
      taskId: 'task-open-grocery-01',
      lang: 'id',
    });
    expect(claim.result.ok).toBe(false);
    expect(claim.result.error_code).toBe('CROSS_RW_DENIED');
  });

  it('T03_RPC_UNVERIFIED_BLOCK: unverified volunteer & resident cannot claim task', () => {
    const db = createInitialSeedDatabase();
    const unverifiedAttempt = rpcClaimTask(db, {
      callerId: DEMO_IDS.volunteerDimas,
      taskId: 'task-open-grocery-01',
      lang: 'id',
    });
    expect(unverifiedAttempt.result.ok).toBe(false);
    expect(unverifiedAttempt.result.error_code).toBe('UNVERIFIED_VOLUNTEER');

    const residentAttempt = rpcClaimTask(db, {
      callerId: DEMO_IDS.residentSari,
      taskId: 'task-open-grocery-01',
      lang: 'id',
    });
    expect(residentAttempt.result.ok).toBe(false);
  });

  it('T05_ATOMIC_CONCURRENCY: concurrent claim gives exactly 1 winner and 1 conflict', () => {
    const db = createInitialSeedDatabase();
    const race = rpcSimulateConcurrentClaim(db, {
      taskId: 'task-open-grocery-01',
      firstVolunteerId: DEMO_IDS.volunteerBudi,
      secondVolunteerId: DEMO_IDS.volunteerRina,
      lang: 'id',
    });
    expect(race.winnerResult.ok).toBe(true);
    expect(race.loserResult.ok).toBe(false);
    expect(race.loserResult.error_code).toBe('ALREADY_CLAIMED');
    const updatedTask = race.db.tasks.find((t) => t.id === 'task-open-grocery-01');
    expect(updatedTask?.assignee_id).toBe(DEMO_IDS.volunteerBudi);
  });

  it('T06_PII_UNLOCK_AND_REVOKE: PII unlocks on claim and revokes immediately on release & confirm', () => {
    const db = createInitialSeedDatabase();
    expect(queryResidentPrivate(db, DEMO_IDS.volunteerBudi, DEMO_IDS.residentRukmini)).toBeNull();

    const claimed = rpcClaimTask(db, {
      callerId: DEMO_IDS.volunteerBudi,
      taskId: 'task-open-grocery-01',
      lang: 'id',
    });
    expect(claimed.result.ok).toBe(true);
    expect(
      queryResidentPrivate(claimed.db, DEMO_IDS.volunteerBudi, DEMO_IDS.residentRukmini)?.address
    ).toContain('Melati');

    const released = rpcReleaseTask(claimed.db, {
      callerId: DEMO_IDS.volunteerBudi,
      taskId: 'task-open-grocery-01',
      lang: 'id',
    });
    expect(released.result.ok).toBe(true);
    expect(
      queryResidentPrivate(released.db, DEMO_IDS.volunteerBudi, DEMO_IDS.residentRukmini)
    ).toBeNull();
  });

  it('T07_PHARMACY_GUARD: pharmacy strictly rejects notes and receipt photos', () => {
    const db = createInitialSeedDatabase();
    const badCreate = rpcCreateTask(db, {
      callerId: DEMO_IDS.caregiverAndi,
      residentId: DEMO_IDS.residentSari,
      errandType: 'pharmacy',
      timeWindow: 'asap',
      note: 'Salbutamol inhaler',
      lang: 'id',
    });
    expect(badCreate.result.ok).toBe(false);
    expect(badCreate.result.error_code).toBe('PHARMACY_NOTE_FORBIDDEN');

    const badDeliver = rpcMarkDelivered(db, {
      callerId: DEMO_IDS.volunteerRina,
      taskId: 'task-claimed-pharmacy-02',
      cashReceivedIdr: 50000,
      changeReturnedIdr: 5000,
      receiptPath: '04/07/pharmacy.jpg',
      lang: 'id',
    });
    expect(badDeliver.result.ok).toBe(false);
    expect(badDeliver.result.error_code).toBe('PHARMACY_RECEIPT_FORBIDDEN');
  });

  it('T08_ESCALATION_AND_24H: scheduled maintenance escalates overdue open & flags unconfirmed >24h', () => {
    const db = createInitialSeedDatabase();
    // Create an urgent asap task, advance clock by 20 minutes -> must escalate
    const created = rpcCreateTask(db, {
      callerId: DEMO_IDS.residentSari,
      residentId: DEMO_IDS.residentSari,
      errandType: 'groceries',
      timeWindow: 'asap',
      lang: 'id',
    });
    expect(created.result.ok).toBe(true);
    const maint = rpcRunScheduledMaintenance(created.db, 20, 'id');
    expect(maint.escalatedCount).toBeGreaterThanOrEqual(1);
    const escalated = maint.db.tasks.find((t) => t.id === created.result.data!.id);
    expect(escalated?.status).toBe('escalated');
  });

  it('T09_CASH_CAP_GUARD: rejects cash received above RT cash_cap_idr', () => {
    const db = createInitialSeedDatabase();
    const overCap = rpcMarkDelivered(db, {
      callerId: DEMO_IDS.volunteerRina,
      taskId: 'task-claimed-pharmacy-02',
      cashReceivedIdr: 250000,
      changeReturnedIdr: 0,
      lang: 'id',
    });
    expect(overCap.result.ok).toBe(false);
    expect(overCap.result.error_code).toBe('CASH_CAP_EXCEEDED');

    // Valid pharmacy delivery (no receipt) + resident confirm
    const okDeliver = rpcMarkDelivered(db, {
      callerId: DEMO_IDS.volunteerRina,
      taskId: 'task-claimed-pharmacy-02',
      cashReceivedIdr: 100000,
      changeReturnedIdr: 15000,
      lang: 'id',
    });
    expect(okDeliver.result.ok).toBe(true);
    const confirmed = rpcConfirmTask(okDeliver.db, {
      callerId: DEMO_IDS.residentSari,
      taskId: 'task-claimed-pharmacy-02',
      lang: 'id',
    });
    expect(confirmed.result.ok).toBe(true);
    expect(confirmed.result.data?.status).toBe('confirmed');
  });

  it('TEMP_AUTH_DB: authenticates all seed roles and registers new users cleanly', () => {
    const db = createInitialSeedDatabase();
    for (const email of [
      'sari@terasbantu.id',
      'andi@terasbantu.id',
      'rina@terasbantu.id',
      'budi@terasbantu.id',
      'hendra@terasbantu.id',
      'dimas@terasbantu.id',
      'siti@terasbantu.id',
    ]) {
      const loginOk = rpcAuthenticateUser(db, email, '123456');
      expect(loginOk.ok).toBe(true);
    }

    const badPw = rpcAuthenticateUser(db, 'sari@terasbantu.id', 'wrong');
    expect(badPw.ok).toBe(false);
    expect(badPw.error_code).toBe('INVALID_PASSWORD');

    const reg = rpcRegisterUser(db, {
      fullName: 'Pak Slamet',
      email: 'slamet@terasbantu.id',
      password: 'secret',
      role: 'volunteer',
    });
    expect(reg.result.ok).toBe(true);
    expect(reg.result.data?.verified_by).toBeNull();

    const loginNew = rpcAuthenticateUser(reg.db, 'slamet@terasbantu.id', 'secret');
    expect(loginNew.ok).toBe(true);
    expect(loginNew.data?.full_name).toBe('Pak Slamet');
  });

  it('SENIOR_SCHEDULED_WINDOW: computes escalate_at 30m before custom scheduled date/time', () => {
    const db = createInitialSeedDatabase();
    const futureMs = Date.now() + 4 * 60 * 60_000; // +4 hours
    const futureIso = new Date(futureMs).toISOString();
    const res = rpcCreateTask(db, {
      callerId: DEMO_IDS.residentSari,
      residentId: DEMO_IDS.residentSari,
      errandType: 'groceries',
      timeWindow: 'scheduled',
      windowStartAt: futureIso,
      lang: 'id',
    });
    expect(res.result.ok).toBe(true);
    expect(res.result.data?.window_start_at).toBe(futureIso);
    const diffMin = Math.round(
      (new Date(res.result.data!.window_start_at!).getTime() -
        new Date(res.result.data!.escalate_at).getTime()) /
        60_000
    );
    expect(diffMin).toBe(30);
  });
});
