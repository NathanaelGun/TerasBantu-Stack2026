import React from 'react';
import { BellRing, ShieldCheck, X } from 'lucide-react';
import type { AppLanguage, PushAlert } from '../core/types';

interface PushBannerProps {
  alert: PushAlert | null;
  lang: AppLanguage;
  onDismiss: () => void;
}

export const PushBanner: React.FC<PushBannerProps> = ({ alert, lang, onDismiss }) => {
  if (!alert) return null;

  return (
    <div className="push-toast" role="status" aria-live="polite">
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
        <div
          style={{
            width: 34,
            height: 34,
            borderRadius: 11,
            background: '#0F5C43',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
            marginTop: 1,
          }}
        >
          <BellRing size={17} color="#E6F4EE" />
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 6,
            }}
          >
            <span
              style={{
                fontSize: 10.5,
                fontWeight: 700,
                color: '#A7F3D0',
                letterSpacing: '0.02em',
                textTransform: 'uppercase',
              }}
            >
              {alert.target_description}
            </span>
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Dismiss notification"
              style={{
                border: 'none',
                background: 'transparent',
                color: 'rgba(255,255,255,0.6)',
                cursor: 'pointer',
                padding: 2,
                display: 'flex',
              }}
            >
              <X size={14} />
            </button>
          </div>
          <div style={{ fontSize: 14, fontWeight: 700, marginTop: 2 }}>{alert.title}</div>
          <div
            style={{
              fontSize: 12.5,
              color: 'rgba(255, 255, 255, 0.86)',
              lineHeight: 1.35,
              marginTop: 2,
            }}
          >
            {alert.body}
          </div>
          <div
            style={{
              marginTop: 6,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              fontSize: 10.5,
              color: '#FDE68A',
            }}
          >
            <ShieldCheck size={12} />
            {lang === 'id'
              ? 'Zero-PII Push: tanpa alamat, nomor HP, atau nama obat'
              : 'Zero-PII Push: no address, phone number, or medicine names'}
          </div>
        </div>
      </div>
    </div>
  );
};
