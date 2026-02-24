'use client'

import { useState } from 'react'

interface CalendarViewProps {
  initialSchedules: any[]
  user: any
}

export default function CalendarView({ initialSchedules, user }: CalendarViewProps) {
  const [currentDate, setCurrentDate] = useState(new Date())
  
  const year = currentDate.getFullYear()
  const month = currentDate.getMonth()

  // 해당 월의 첫 날과 마지막 날 계산
  const firstDayOfMonth = new Date(year, month, 1)
  const lastDayOfMonth = new Date(year, month + 1, 0)
  
  // 시작 요일 (0: 일요일 ~ 6: 토요일)
  const startOffset = firstDayOfMonth.getDay()
  const totalDays = lastDayOfMonth.getDate()

  // 캘린더 데이터 그리드 생성
  const days = []
  for (let i = 0; i < startOffset; i++) {
    days.push(null)
  }
  for (let i = 1; i <= totalDays; i++) {
    days.push(new Date(year, month, i))
  }

  const prevMonth = () => setCurrentDate(new Date(year, month - 1, 1))
  const nextMonth = () => setCurrentDate(new Date(year, month + 1, 1))

  const isToday = (date: Date | null) => {
    if (!date) return false
    const today = new Date()
    return date.getDate() === today.getDate() && 
           date.getMonth() === today.getMonth() && 
           date.getFullYear() === today.getFullYear()
  }

  const getEventsForDay = (date: Date | null) => {
    if (!date) return []
    const dateStr = date.toISOString().split('T')[0]
    return initialSchedules.filter(s => s.start_at.startsWith(dateStr))
  }

  return (
    <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
      <div className="flex justify-between items-center" style={{ padding: '1.5rem' }}>
        <h2 className="text-xl font-bold">{year}년 {month + 1}월</h2>
        <div className="flex gap-2">
          <button onClick={prevMonth} className="btn" style={{ padding: '0.4rem 0.8rem', border: '1px solid var(--border)' }}>이전</button>
          <button onClick={() => setCurrentDate(new Date())} className="btn" style={{ padding: '0.4rem 0.8rem', border: '1px solid var(--border)' }}>오늘</button>
          <button onClick={nextMonth} className="btn" style={{ padding: '0.4rem 0.8rem', border: '1px solid var(--border)' }}>다음</button>
        </div>
      </div>

      <div className="calendar-grid">
        {['일', '월', '화', '수', '목', '금', '토'].map(d => (
          <div key={d} className="calendar-header-cell">{d}</div>
        ))}
        {days.map((date, i) => (
          <div key={i} className={`day-cell ${isToday(date) ? 'today' : ''}`}>
            {date && (
              <>
                <span className="day-number">{date.getDate()}</span>
                {getEventsForDay(date).map(event => (
                  <div key={event.id} className={`event-bar ${event.is_private ? 'private' : ''} ${event.category === 'Leave' ? 'leave' : ''}`}>
                    {event.is_private && event.user_id !== user.id ? '비공개 일정' : event.title}
                  </div>
                ))}
              </>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
