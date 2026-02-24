'use client'

import { useState } from 'react'
import { requestLeave, clearMyLeaves } from '@/lib/leave/actions'

export default function LeaveRequestForm() {
  const today = new Date().toISOString().split('T')[0]
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [startDate, setStartDate] = useState(today)
  const [endDate, setEndDate] = useState(today)
  const [leaveType, setLeaveType] = useState('Annual')

  const isHalfDay = leaveType === 'Half-morning' || leaveType === 'Half-afternoon'

  const handleClearAll = async () => {
    if (!confirm('정말로 모든 연차 신청 내역을 삭제하시겠습니까?')) return
    
    setLoading(true)
    const result = await clearMyLeaves()
    if (result.success) {
      alert('모든 내역이 초기화되었습니다.')
      window.location.reload()
    } else {
      alert('삭제 중 오류 발생: ' + result.error)
    }
    setLoading(false)
  }

  const handleStartDateChange = (val: string) => {
    setStartDate(val)
    if (endDate < val) setEndDate(val)
  }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    setSuccess(false)

    const formData = new FormData(e.currentTarget)
    const result = await requestLeave(formData)

    if (result?.error) {
      setError(result.error)
    } else {
      setSuccess(true)
      setStartDate(today)
      setEndDate(today)
      setLeaveType('Annual')
      ;(e.target as HTMLFormElement).reset()
    }
    setLoading(false)
  }

  return (
    <div className="card">
      <div className="flex justify-between items-center" style={{ marginBottom: '1.5rem' }}>
        <h2 style={{ fontSize: '1.125rem', fontWeight: 700, margin: 0 }}>연차 신청</h2>
        <button 
          onClick={handleClearAll}
          style={{ fontSize: '0.75rem', color: 'var(--danger)', background: 'none', border: 'none', cursor: 'pointer', textDecoration: 'underline' }}
        >
          전체 내역 삭제 (테스트용)
        </button>
      </div>

      {error && <div className="error-message">{error}</div>}
      {success && (
        <div style={{ padding: '0.75rem 1rem', background: '#d1fae5', border: '1px solid #6ee7b7', borderRadius: 'var(--radius)', color: '#065f46', fontSize: '0.875rem', marginBottom: '1.25rem' }}>
          ✅ 신청이 완료되었습니다!
        </div>
      )}

      <form onSubmit={handleSubmit}>
        {/* 종류 선택 */}
        <div className="form-group">
          <label htmlFor="type">종류</label>
          <select
            id="type"
            name="type"
            className="input-field"
            required
            value={leaveType}
            onChange={(e) => {
              setLeaveType(e.target.value)
              // 반차는 시작일=종료일 고정
              if (e.target.value === 'Half-morning' || e.target.value === 'Half-afternoon') {
                setEndDate(startDate)
              }
            }}
          >
            <option value="Annual">연차 (1일)</option>
            <option value="Half-morning">오전반차 (0.5일)</option>
            <option value="Half-afternoon">오후반차 (0.5일)</option>
            <option value="Sick">병가</option>
            <option value="Funeral">경조사</option>
            <option value="Other">기타</option>
          </select>
        </div>

        {/* 날짜 선택 영역 */}
        <div style={{ 
          display: 'flex', 
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: '1rem',
          marginBottom: '1rem',
          width: '100%',
          overflowX: 'hidden'
        }}>
          <div className="form-group" style={{ flex: '1 1 120px', minWidth: 0, marginBottom: 0 }}>
            <label htmlFor="startDate" style={{ display: 'block', marginBottom: '0.25rem' }}>{isHalfDay ? '날짜' : '시작일'}</label>
            <input
              id="startDate"
              type="date"
              name="startDate"
              className="input-field"
              required
              style={{ width: '100%', boxSizing: 'border-box', height: '42px', fontSize: '0.9rem' }}
              value={startDate}
              onChange={(e) => handleStartDateChange(e.target.value)}
            />
          </div>
          {!isHalfDay && (
            <div className="form-group" style={{ flex: '1 1 120px', minWidth: 0, marginBottom: 0 }}>
              <label htmlFor="endDate" style={{ display: 'block', marginBottom: '0.25rem' }}>종료일</label>
              <input
                id="endDate"
                type="date"
                name="endDate"
                className="input-field"
                required
                style={{ width: '100%', boxSizing: 'border-box', height: '42px', fontSize: '0.9rem' }}
                value={endDate}
                min={startDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
          )}
          {/* 반차일 때 hidden으로 start=end 전송 */}
          {isHalfDay && (
            <input type="hidden" name="endDate" value={startDate} />
          )}
        </div>

        {/* 반차가 아닐 때만 종료일 표시됨 → 날짜 계산 안내 */}
        {!isHalfDay && startDate && endDate && startDate <= endDate && (
          <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '-0.75rem', marginBottom: '1rem' }}>
            📅 총{' '}
            {Math.floor((new Date(endDate).getTime() - new Date(startDate).getTime()) / 86400000) + 1}일
          </p>
        )}

        <div className="form-group">
          <label htmlFor="reason">사유 (선택)</label>
          <input
            id="reason"
            type="text"
            name="reason"
            className="input-field"
            placeholder="개인 용무"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="btn btn-primary"
          style={{ width: '100%', marginTop: '0.5rem' }}
        >
          {loading ? '신청 중...' : '신청하기'}
        </button>
      </form>
    </div>
  )
}
