import { createClient } from '@/lib/supabase/server'
import { getSchedules } from '@/lib/schedule/actions'
import { logout } from '@/lib/auth/actions'
import Link from 'next/link'
import CalendarView from './CalendarView'
import SmartInput from './SmartInput'
import NotificationSetter from './NotificationSetter'

export default async function CalendarPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  // 이번 달 일정을 가져옵니다 (단순화를 위해 현재 날짜 기준 전후 1개월씩)
  const now = new Date()
  const firstDay = new Date(now.getFullYear(), now.getMonth() - 1, 1).toISOString()
  const lastDay = new Date(now.getFullYear(), now.getMonth() + 2, 0).toISOString()
  
  const schedules = await getSchedules(firstDay, lastDay)

  return (
    <div className="container" style={{ padding: '2rem 1.5rem' }}>
      <header className="flex justify-between items-center" style={{ marginBottom: '2rem' }}>
        <div>
          <h1 className="text-3xl font-bold">WorkSync 캘린더</h1>
          <p className="text-muted">팀원들과 일정을 공유하고 스마트하게 관리하세요</p>
        </div>
        <div className="flex gap-4">
          <Link href="/leave" className="btn" style={{ background: 'var(--primary-light)', color: 'var(--primary-hover)', border: '1px solid var(--primary-light)' }}>
            연차 관리
          </Link>
          <form action={logout}>
            <button type="submit" className="btn" style={{ background: 'var(--bg-subtle)', border: '1px solid var(--border)' }}>
              로그아웃
            </button>
          </form>
        </div>
      </header>

      <main>
        <NotificationSetter />
        <CalendarView initialSchedules={schedules} user={user} />
      </main>

      {/* AI Smart Input Widget */}
      <SmartInput />
    </div>
  )
}
