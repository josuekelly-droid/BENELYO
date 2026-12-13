import { ImageResponse } from 'next/og';

export const runtime = 'edge';
export const alt = 'BENELYO — Transferts France → Bénin';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          height: '100%',
          width: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          background: '#111111',
          padding: '80px',
          fontFamily: 'system-ui, sans-serif',
          color: '#ffffff',
        }}
      >
        {/* Header logo */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div
            style={{
              width: '32px',
              height: '32px',
              background: '#5266eb',
              borderRadius: '8px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <div
              style={{
                width: '10px',
                height: '10px',
                borderRadius: '50%',
                background: '#ffffff',
              }}
            />
          </div>
          <div
            style={{
              fontSize: '24px',
              fontWeight: 700,
              letterSpacing: '0.08em',
            }}
          >
            BENELYO
          </div>
        </div>

        {/* Titre principal */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <div
            style={{
              fontSize: '24px',
              color: '#8b9aff',
              letterSpacing: '0.16em',
              textTransform: 'uppercase',
              fontWeight: 600,
            }}
          >
            Corridor France → Bénin
          </div>
          <div
            style={{
              fontSize: '82px',
              fontWeight: 700,
              lineHeight: 1.02,
              letterSpacing: '-0.04em',
            }}
          >
            50 € quittent Paris.
            <br />
            <span style={{ color: '#8b9aff' }}>31 850 XOF arrivent.</span>
          </div>
        </div>

        {/* Footer */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: '20px',
            color: '#71717a',
            fontFamily: 'monospace',
            borderTop: '1px solid #2a2e3d',
            paddingTop: '24px',
          }}
        >
          <span>Carte · MTN MoMo · Moov Money</span>
          <span>Taux 650 XOF/€</span>
        </div>
      </div>
    ),
    { ...size }
  );
}