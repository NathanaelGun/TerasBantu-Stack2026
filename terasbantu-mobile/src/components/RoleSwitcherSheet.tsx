import React from 'react';
import { Clock, LogOut, RotateCcw, ShieldCheck, Users, X, Zap } from 'lucide-react';
import { DEMO_IDS } from '../core/seed';
import { triggerHaptic } from '../core/tts';
import type { AppLanguage, Profile } from '../core/types';

interface RoleSwitcherSheetProps {
  open: boolean;
  lang: AppLanguage;
  profiles: Profile[];
  currentProfileId: string | null;
  onClose: () => void;
  onSwitchRole: (profileId: string) => void;
  onTriggerMaintenance: (minutes: number) => void;
  onResetDemo: () => void;
  onSignOut: () => void;
}

const SWITCH_ORDER: string[] = [
  DEMO_IDS.residentSari,
  DEMO_IDS.caregiverAndi,
  DEMO_IDS.volunteerRina,
  DEMO_IDS.volunteerBudi,
  DEMO_IDS.rtOfficer,
  DEMO_IDS.volunteerDimas,
  DEMO_IDS.volunteerSitiRw05,
];

export const RoleSwitcherSheet: React.FC<RoleSwitcherSheetProps> = ({
  open,
  lang,
  profiles,
  currentProfileId,
  onClose,
  onSwitchRole,
  onTriggerMaintenance,
  onResetDemo,
  onSignOut,
}) => {
  if (!open) return null;

  const ordered = [
    ...SWITCH_ORDER.map((id) => profiles.find((p) => p.id === id)).filter(
      (p): p is Profile => Boolean(p)
    ),
    ...profiles.filter((p) => !SWITCH_ORDER.includes(p.id) && p.id.startsWith('prof-custom-')),
  ];

  return (
    <div className="sheet-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="sheet-panel" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-handle" />
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 10,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 16, fontWeight: 700 }}>
            <Users size={18} color="#0F5C43" />
            {lang === 'id' ? 'Ganti Peran Demo (RT 07 / RW 04)' : 'Switch Demo Role (RT 07 / RW 04)'}
          </div>
          <button
            type="button"
            onClick={onClose}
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

        <div style={{ display: 'flex', flexDirection: 'column', gap: 7, marginBottom: 14 }}>
          {ordered.map((p) => {
            const active = p.id === currentProfileId;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  triggerHaptic(12);
                  onSwitchRole(p.id);
                  onClose();
                }}
                style={{
                  border: `1.5px solid ${active ? '#0F5C43' : '#E6E4DD'}`,
                  background: active ? '#E6F4EE' : '#FFFFFF',
                  borderRadius: 13,
                  padding: '9px 12px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  textAlign: 'left',
                  cursor: 'pointer',
                }}
              >
                <div>
                  <div style={{ fontSize: 14, fontWeight: 700, color: '#14221D' }}>
                    {p.full_name}
                  </div>
                  <div style={{ fontSize: 11.5, color: '#4B5E57' }}>
                    {lang === 'id' ? p.role_badge_id : p.role_badge_en}
                  </div>
                </div>
                {active && (
                  <span className="pill pill--emerald">
                    <ShieldCheck size={12} />
                    {lang === 'id' ? 'Aktif' : 'Active'}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div
          style={{
            borderTop: '1px solid #E6E4DD',
            paddingTop: 11,
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
          }}
        >
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <button
              type="button"
              className="btn-secondary btn-compact"
              style={{ fontSize: 12 }}
              onClick={() => {
                onTriggerMaintenance(20);
                onClose();
              }}
            >
              <Clock size={14} />
              {lang === 'id' ? 'Simulasi +20 mnt' : 'Fast-fwd +20m'}
            </button>
            <button
              type="button"
              className="btn-secondary btn-compact"
              style={{ fontSize: 12 }}
              onClick={() => {
                onTriggerMaintenance(60 * 25);
                onClose();
              }}
            >
              <Zap size={14} />
              {lang === 'id' ? 'Simulasi +25 jam' : 'Fast-fwd +25h'}
            </button>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <button
              type="button"
              className="btn-muted-outline btn-compact"
              style={{ fontSize: 12.5 }}
              onClick={() => {
                onResetDemo();
                onClose();
              }}
            >
              <RotateCcw size={14} />
              {lang === 'id' ? 'Reset Data' : 'Reset Demo'}
            </button>
            <button
              type="button"
              className="btn-muted-outline btn-compact"
              style={{ fontSize: 12.5, color: '#B91C1C', borderColor: '#FCA5A5' }}
              onClick={() => {
                onSignOut();
                onClose();
              }}
            >
              <LogOut size={14} />
              {lang === 'id' ? 'Layar Login' : 'Auth Screen'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
