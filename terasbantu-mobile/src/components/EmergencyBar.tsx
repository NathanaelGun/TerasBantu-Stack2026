import React, { useState } from 'react';
import { AlertTriangle, PhoneCall, X } from 'lucide-react';
import { UI_TEXT } from '../core/l10n';
import { triggerHaptic } from '../core/tts';
import type { AppLanguage } from '../core/types';

interface EmergencyBarProps {
  lang: AppLanguage;
}

export const EmergencyBar: React.FC<EmergencyBarProps> = ({ lang }) => {
  const [showDialerSheet, setShowDialerSheet] = useState(false);

  return (
    <>
      <div className="emergency-dock" role="region" aria-label="Emergency 112">
        <button
          type="button"
          className="emergency-dock-btn"
          onClick={() => {
            triggerHaptic([20, 30, 20]);
            setShowDialerSheet(true);
          }}
        >
          <div className="emergency-phone-badge">
            <PhoneCall size={20} color="#FFFFFF" strokeWidth={2.4} />
          </div>
          <div style={{ flex: 1 }}>
            <div className="emergency-title">{UI_TEXT.emergencyBarTitle[lang]}</div>
            <div className="emergency-caption">{UI_TEXT.emergencyBarCaption[lang]}</div>
          </div>
        </button>
      </div>

      {showDialerSheet && (
        <div
          className="sheet-backdrop"
          onClick={() => setShowDialerSheet(false)}
          role="dialog"
          aria-modal="true"
        >
          <div className="sheet-panel" onClick={(e) => e.stopPropagation()}>
            <div className="sheet-handle" />
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 12,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div
                  style={{
                    width: 42,
                    height: 42,
                    borderRadius: 14,
                    background: '#FEE2E2',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <AlertTriangle size={22} color="#B91C1C" />
                </div>
                <div>
                  <div style={{ fontSize: 17, fontWeight: 700, color: '#991B1B' }}>
                    {lang === 'id' ? 'Layanan Darurat 112' : 'Emergency Service 112'}
                  </div>
                  <div style={{ fontSize: 12.5, color: '#4B5E57' }}>
                    {lang === 'id'
                      ? 'Bebas pulsa · Ambulans & gawat darurat'
                      : 'Toll-free · Ambulance & medical emergency'}
                  </div>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setShowDialerSheet(false)}
                style={{
                  border: 'none',
                  background: '#F1F5F2',
                  width: 34,
                  height: 34,
                  borderRadius: 99,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                }}
              >
                <X size={18} color="#4B5E57" />
              </button>
            </div>

            <div className="banner banner--orange" style={{ marginBottom: 14 }}>
              <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
              <div>
                {lang === 'id'
                  ? 'TerasBantu bukan layanan medis darurat. Untuk sesak napas berat, nyeri dada, pingsan, atau ambulans, segera hubungi 112 atau Puskesmas terdekat.'
                  : 'TerasBantu is not an emergency medical service. For severe breathlessness, chest pain, fainting, or ambulance referrals, dial 112 or contact Puskesmas immediately.'}
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <a
                href="tel:112"
                onClick={() => triggerHaptic([30, 40, 30])}
                style={{
                  width: '100%',
                  minHeight: 56,
                  borderRadius: 16,
                  background: '#B91C1C',
                  color: '#FFFFFF',
                  textDecoration: 'none',
                  fontSize: 17,
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 10,
                  boxShadow: '0 6px 16px rgba(185, 28, 28, 0.28)',
                }}
              >
                <PhoneCall size={20} />
                {lang === 'id' ? 'Panggil 112 Sekarang (tel:112)' : 'Call 112 Now (tel:112)'}
              </a>

              <button
                type="button"
                className="btn-muted-outline"
                onClick={() => setShowDialerSheet(false)}
              >
                {lang === 'id' ? 'Kembali ke TerasBantu' : 'Return to TerasBantu'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
