import { getMyLeaveStats, getMyLeaves, deleteLeave } from '@/lib/leave/actions'
import { logout } from '@/lib/auth/actions'
import Link from 'next/link'
import LeaveRequestForm from './LeaveRequestForm'

// 연차 종류를 한국어로 매핑
const LEAVE_TYPE_KO: Record<string, string> = {
  'Annual': '연차',
  'Half-morning': '오전반차',
  'Half-afternoon': '오후반차',
  'Sick': '병가',
  'Funeral': '경조사',
  'Other': '기타',
}

// 연차 소비량 계산 (건별)
function getLeaveDays(leave: any): string {
  if (leave.type === 'Half-morning' || leave.type === 'Half-afternoon') return '0.5일'
  const start = new Date(leave.start_date)
  const end = new Date(leave.end_date)
  const days = Math.floor((end.getTime() - start.getTime()) / 86400000) + 1
  return `${days}일`
}

export default async function LeavePage() {
  const stats = await getMyLeaveStats()
  const leaves = await getMyLeaves()

  return (
    <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '1.5rem' }}>
      {/* 헤더 */}
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <Link href="/calendar" style={{ color: 'var(--primary)', fontWeight: 700, fontSize: '0.875rem' }}>← 캘린더로 돌아가기</Link>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800, marginTop: '0.25rem' }}>연차 관리</h1>
        </div>
        <form action={logout}>
          <button type="submit" className="btn" style={{ border: '1px solid var(--border)' }}>로그아웃</button>
        </form>
      </header>

      {/* 통계 카드 */}
      <div className="stat-grid" style={{ marginBottom: '2rem' }}>
        <div className="stat-card">
          <span className="stat-label">총 발생 연차</span>
          <span className="stat-value">{stats?.accrued ?? 0}일</span>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>근속 {stats?.workYears ?? 0}년차</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">사용한 연차</span>
          <span className="stat-value" style={{ color: 'var(--text-muted)' }}>{stats?.used ?? 0}일</span>
        </div>
        <div className="stat-card" style={{ border: '2px solid var(--primary)', background: 'var(--primary-light)' }}>
          <span className="stat-label" style={{ color: 'var(--primary-hover)' }}>잔여 연차</span>
          <span className="stat-value">{stats?.remaining ?? 0}일</span>
        </div>
      </div>

      {/* 신청폼 + 내역 리스트 — 모바일에서 세로 스택, 데스크탑에서 가로 배치 */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 380px), 1fr))', gap: '1.5rem', alignItems: 'start' }}>
        {/* 신청 폼 */}
        <div>
          <LeaveRequestForm />
        </div>

        {/* 내역 */}
        <div>
          <h2 style={{ fontSize: '1.125rem', fontWeight: 700, marginBottom: '1rem' }}>최근 신청 내역</h2>
          <div className="leave-list">
            {leaves.length === 0 ? (
              <div className="card" style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2rem' }}>
                신청 내역이 없습니다.
              </div>
            ) : (
              leaves.map((leave: any) => (
                <div key={leave.id} className="leave-item">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', minWidth: 0 }}>
                    <span className={`badge badge-${leave.type.toLowerCase().includes('half') ? 'half' : (leave.type === 'Annual' ? 'annual' : 'other')}`}>
                      {LEAVE_TYPE_KO[leave.type] ?? leave.type}
                    </span>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 600, fontSize: '0.9rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {leave.start_date}{leave.start_date !== leave.end_date ? ` ~ ${leave.end_date}` : ''} ({getLeaveDays(leave)})
                      </div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{leave.reason || '사유 없음'}</div>
                    </div>
                  </div>
                  <form action={async () => {
                    'use server'
                    await deleteLeave(leave.id)
                  }}>
                    <button type="submit" style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--danger)', whiteSpace: 'nowrap' }}>취소</button>
                  </form>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
