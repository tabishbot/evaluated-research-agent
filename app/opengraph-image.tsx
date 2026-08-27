import { ImageResponse } from 'next/og';

export const runtime = 'edge';
export const alt = 'AI Research Agent — Tech & AI Research Assistant';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #0f172a 100%)',
          fontFamily: 'Inter, sans-serif',
        }}
      >
        {/* Icon */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: 80,
            height: 80,
            borderRadius: 16,
            background: '#1e293b',
            border: '2px solid #38bdf8',
            marginBottom: 32,
          }}
        >
          <svg width="48" height="48" viewBox="0 0 32 32" fill="none">
            <path d="M8 22V10l4 6 4-6v12" stroke="#38bdf8" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
            <circle cx="24" cy="12" r="3" stroke="#38bdf8" strokeWidth="2"/>
            <path d="M24 15v4c0 1.5-1 3-3 3" stroke="#38bdf8" strokeWidth="2" strokeLinecap="round"/>
          </svg>
        </div>

        {/* Title */}
        <div
          style={{
            fontSize: 56,
            fontWeight: 700,
            color: '#f8fafc',
            marginBottom: 16,
            display: 'flex',
          }}
        >
          AI Research Agent
        </div>

        {/* Subtitle */}
        <div
          style={{
            fontSize: 24,
            color: '#94a3b8',
            marginBottom: 40,
            display: 'flex',
          }}
        >
          Intelligent AI & Tech Research Assistant
        </div>

        {/* Feature pills */}
        <div style={{ display: 'flex', gap: 16 }}>
          {['Web Search', 'Knowledge Base', 'Tool Calling', 'Memory'].map((feature) => (
            <div
              key={feature}
              style={{
                padding: '8px 20px',
                borderRadius: 20,
                border: '1px solid #334155',
                color: '#38bdf8',
                fontSize: 18,
                display: 'flex',
              }}
            >
              {feature}
            </div>
          ))}
        </div>

        {/* Footer */}
        <div
          style={{
            position: 'absolute',
            bottom: 32,
            fontSize: 16,
            color: '#64748b',
            display: 'flex',
          }}
        >
          research-agent.tabishbot.com
        </div>
      </div>
    ),
    { ...size }
  );
}
