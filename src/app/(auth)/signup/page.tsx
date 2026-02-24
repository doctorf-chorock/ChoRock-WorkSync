'use client'

import { useState } from 'react'
import { signup } from '@/lib/auth/actions'
import { useRouter } from 'next/navigation'

export default function SignupPage() {
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const router = useRouter()

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    const formData = new FormData(e.currentTarget)
    const result = await signup(formData)

    if (result?.error) {
      setError(result.error)
      setLoading(false)
    } else {
      setSuccess(true)
      setLoading(false)
    }
  }

  if (success) {
    return (
      <div className="auth-container">
        <div className="auth-card" style={{ textAlign: 'center' }}>
          <div
            style={{
              width: '64px',
              height: '64px',
              background: 'var(--primary-light)',
              color: 'var(--primary)',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '2rem',
              margin: '0 auto 1.5rem',
            }}
          >
            ✓
          </div>
          <h2>가입 신청 완료!</h2>
          <p className="text-muted" style={{ marginTop: '1rem', marginBottom: '2rem' }}>
            이메일 인증 확인 후 로그인이 가능합니다.<br />
            (개발 중에는 바로 로그인이 가능할 수 있습니다)
          </p>
          <button
            onClick={() => router.push('/login')}
            className="btn btn-primary"
            style={{ width: '100%' }}
          >
            로그인으로 이동
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h1 style={{ marginBottom: '0.5rem', textAlign: 'center' }}>시작하기</h1>
        <p className="text-muted" style={{ marginBottom: '2rem', textAlign: 'center' }}>
          팀원을 위한 새로운 계정을 생성합니다
        </p>

        {error && <div className="error-message">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="name">이름</label>
            <input
              id="name"
              name="name"
              type="text"
              required
              className="input-field"
              placeholder="홍길동"
            />
          </div>

          <div className="form-group">
            <label htmlFor="joinedAt">입사일</label>
            <input
              id="joinedAt"
              name="joinedAt"
              type="date"
              required
              className="input-field"
              defaultValue={new Date().toISOString().split('T')[0]}
            />
          </div>

          <div className="form-group">
            <label htmlFor="email">이메일</label>
            <input
              id="email"
              name="email"
              type="email"
              required
              className="input-field"
              placeholder="name@company.com"
            />
          </div>

          <div className="form-group" style={{ marginBottom: '2rem' }}>
            <label htmlFor="password">비밀번호</label>
            <input
              id="password"
              name="password"
              type="password"
              required
              className="input-field"
              placeholder="••••••••"
              minLength={6}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn btn-primary"
            style={{ width: '100%', padding: '0.875rem' }}
          >
            {loading ? '가입 중...' : '계정 생성'}
          </button>
        </form>

        <div className="auth-footer">
          이미 계정이 있으신가요? <a href="/login">로그인</a>
        </div>
      </div>
    </div>
  )
}
