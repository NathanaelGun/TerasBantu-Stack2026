import React, { useState } from 'react';
import { AlertTriangle, Phone, PhoneCall, X } from 'lucide-react';
import { triggerHaptic } from '../core/tts';
import type { AppLanguage } from '../core/types';

interface EmergencyTopBarProps {
  lang: AppLanguage;
}

export const EmergencyTopBar: React.FC<EmergencyTopBarProps> = ({ lang }) => {
  const [open, setOpen] = useState(false);

  return (
    <>
      <div
        className="ref-emergency-top"
        role="region"
        aria-label={lang === 'id' ? 'Darurat 112' : 'Emergency 112'}
      >
        <div className="ref-emergency-left">
          <Phone size={14} color="#C2272D" strokeWidth={2.4} style={{ flexShrink: 0 }} />
          <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {lang === 'id'
              ? 'Darurat medis? Jangan tunggu aplikasi'
              : 'Medical emergency? Do not wait'}
          </span>
        </div>
        <button
          type="button"
          className="ref-emergency-cta"
          onClick={() => {
            triggerHaptic([20, 25, 20]);
            setOpen(true);
          }}
        >
          {lang === 'id' ? 'Panggil 112' : 'Call 112'}
        </button>
      </div>

      {open && (
        <div
          className="sheet-backdrop"
          onClick={() => setOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="emergency-112-heading"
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
                    borderRadius: 13,
                    background: '#FDEAEA',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <AlertTriangle size={22} color="#C2272D" />
                </div>
                <div>
                  <h3
                    id="emergency-112-heading"
                    style={{ margin: 0, fontSize: 17.5, fontWeight: 700, color: '#C2272D' }}
                  >
                    {lang === 'id' ? 'Layanan Darurat 112' : 'Emergency Service 112'}
                  </h3>
                  <div style={{ fontSize: 13, color: '#6B7872' }}>
                    {lang === 'id'
                      ? 'Bebas pulsa · Ambulans & gawat darurat'
                      : 'Toll-free · Ambulance & urgent care'}
                  </div>
                </div>
              </div>
              <button
                type="button"
                aria-label={lang === 'id' ? 'Tutup' : 'Close'}
                onClick={() => setOpen(false)}
                style={{
                  border: 'none',
                  background: '#F1F3F2',
                  width: 34,
                  height: 34,
                  borderRadius: 99,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <X size={17} color="#16231E" />
              </button>
            </div>

            <div
              style={{
                background: '#FDEAEA',
                border: '1px solid #F7D1D1',
                borderRadius: 14,
                padding: '11px 13px',
                fontSize: 13.5,
                lineHeight: 1.42,
                color: '#881B1F',
                marginBottom: 14,
              }}
            >
              {lang === 'id'
                ? 'Untuk sesak napas berat, nyeri dada, atau pingsan, segera hubungi 112. Pemeriksaan rutin dan layanan kesehatan tetap melalui Posbindu / Puskesmas.'
                : 'For severe breathlessness, chest pain, or fainting, dial 112 immediately. Routine check-ups stay with Posbindu / Puskesmas.'}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
              <a
                href="tel:112"
                onClick={() => triggerHaptic([30, 35, 30])}
                style={{
                  width: '100%',
                  minHeight: 52,
                  borderRadius: 16,
                  background: '#C2272D',
                  color: '#FFFFFF',
                  textDecoration: 'none',
                  fontSize: 16.5,
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 9,
                }}
              >
                <PhoneCall size={19} />
                {lang === 'id' ? 'Hubungi 112 Sekarang' : 'Call 112 Now'}
              </a>
              <button
                type="button"
                className="btn-muted-outline"
                onClick={() => setOpen(false)}
              >
                {lang === 'id' ? 'Kembali ke TerasBantu' : 'Back to TerasBantu'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
