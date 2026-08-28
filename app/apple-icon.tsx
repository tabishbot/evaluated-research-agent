import { ImageResponse } from 'next/og';

// Apple touch icon — generated 180x180 PNG matching the app's dark theme.
export const size = { width: 180, height: 180 };
export const contentType = 'image/png';

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#0a0a0b',
          color: '#33d6e6', // cyan primary (hsl 185 80% 55%)
          fontSize: 104,
          fontWeight: 700,
          borderRadius: 36,
        }}
      >
        AI
      </div>
    ),
    { ...size }
  );
}
