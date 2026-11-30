export type AppLanguage = 'id' | 'en';

export type UserRole = 'resident' | 'caregiver' | 'volunteer' | 'rt_officer';

export type ErrandType = 'groceries' | 'pharmacy' | 'small_errand' | 'other';

export type TimeWindowType =
  | 'asap'
  | 'today_10_12'
  | 'tomorrow_morning'
  | 'tomorrow_afternoon'
  | 'scheduled';

export type TaskStatus =
  | 'open'
  | 'claimed'
  | 'delivered'
  | 'confirmed'
  | 'escalated'
  | 'rt_review'
  | 'cancelled';

export type TaskEventType =
  | 'submitted'
  | 'claimed'
  | 'released'
  | 'escalated'
  | 'rt_assigned'
  | 'delivered'
  | 'disputed'
  | 'rt_review_24h'
  | 'confirmed'
  | 'cancelled'
  | 'purged_90d';

export interface Profile {
  id: string;
  email: string;
  password: string;
  full_name: string;
  role: UserRole;
  role_badge_id: string;
  role_badge_en: string;
  community_group?: string;
  rt_number: string;
  rw_number: string;
  verified_by: string | null;
  verified_at: string | null;
  is_suspended: boolean;
  default_cash_cap_idr: number;
  consent_accepted_at: string | null;
  is_synthetic: boolean;
  created_at: string;
}

export interface ResidentPrivate {
  resident_id: string;
  full_name: string;
  address: string;
  phone: string;
  caregiver_id: string | null;
  linked_by_rt_id: string | null;
  rt_number: string;
  rw_number: string;
  has_smartphone: boolean;
  is_synthetic: boolean;
  updated_at: string;
}

export interface Task {
  id: string;
  resident_id: string;
  submitter_id: string;
  assignee_id: string | null;
  rt_number: string;
  rw_number: string;
  errand_type: ErrandType;
  time_window: TimeWindowType;
  window_start_at: string | null;
  status: TaskStatus;
  note: string | null;
  cash_cap_idr: number;
  cash_received_idr: number | null;
  change_returned_idr: number | null;
  receipt_path: string | null;
  receipt_preview_data_url?: string | null;
  dispute_reason?: string | null;
  rt_resolution_note?: string | null;
  escalate_at: string;
  delivered_at: string | null;
  confirmed_at: string | null;
  purged_at: string | null;
  is_synthetic: boolean;
  created_at: string;
  updated_at: string;
}

/** Restricted projection mirroring PostgreSQL `public.open_tasks_public` view (zero PII). */
export interface OpenTaskPublic {
  id: string;
  errand_type: ErrandType;
  time_window: TimeWindowType;
  window_start_at: string | null;
  rt_number: string;
  rw_number: string;
  status: 'open' | 'claimed';
  cash_cap_idr: number;
  created_at: string;
  escalate_at: string;
}

export interface TaskEvent {
  id: number;
  task_id: string;
  actor_id: string | null;
  event_type: TaskEventType;
  metadata: Record<string, string | number | boolean | null>;
  created_at: string;
}

export interface PushAlert {
  id: string;
  title: string;
  body: string;
  target_description: string;
  event_type: TaskEventType;
  created_at: string;
}

export interface DeletionRequest {
  id: string;
  requester_id: string;
  created_at: string;
  status: 'pending_rt_confirmation';
}

export interface DemoDatabase {
  profiles: Profile[];
  resident_private: ResidentPrivate[];
  tasks: Task[];
  task_events: TaskEvent[];
  deletion_requests: DeletionRequest[];
  next_event_id: number;
  simulated_clock_offset_min: number;
}

export interface RpcResult<T = unknown> {
  ok: boolean;
  data?: T;
  error_code?: string;
  error_id?: string;
  error_en?: string;
  alert?: PushAlert;
}
