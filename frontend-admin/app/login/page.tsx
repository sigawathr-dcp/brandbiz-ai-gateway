const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'

export default function LoginPage() {
  return (
    <div style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center',
      justifyContent: 'center', background: 'var(--bg)',
    }}>
      <div style={{
        background: 'var(--surface)', border: '1px solid var(--border)',
        borderRadius: 12, padding: 40, textAlign: 'center', width: 360,
      }}>
        <h1 style={{ fontSize: 22, fontWeight: 700, marginBottom: 8 }}>
          AI Gateway Admin
        </h1>
        <p style={{ color: 'var(--muted)', marginBottom: 32, fontSize: 13 }}>
          Sign in with your company Google account
        </p>
        <a
          href={`${API_URL}/auth/google/login`}
          style={{
            display: 'inline-block',
            background: 'var(--accent)',
            color: '#fff',
            padding: '10px 24px',
            borderRadius: 8,
            fontWeight: 600,
            fontSize: 14,
          }}
        >
          Sign in with Google
        </a>
      </div>
    </div>
  )
}
