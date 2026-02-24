'use client'

import { useEffect, useState } from 'react'

export default function NotificationSetter() {
  const [permission, setPermission] = useState<NotificationPermission | 'default'>('default')

  useEffect(() => {
    if ('Notification' in window) {
      setPermission(Notification.permission)
    }

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker
        .register('/sw.js')
        .then((reg) => console.log('SW Registered:', reg.scope))
        .catch((err) => console.error('SW Registration Failed:', err))
    }
  }, [])

  const requestPermission = async () => {
    if (!('Notification' in window)) return
    
    const result = await Notification.requestPermission()
    setPermission(result)
    
    if (result === 'granted') {
      alert('알림 설정이 완료되었습니다! 일정이 있을 때 알려드릴게요.')
    }
  }

  if (permission === 'granted') return null

  return (
    <div className="card" style={{ marginBottom: '1.5rem', background: 'var(--primary-light)', borderColor: 'var(--primary)' }}>
      <div className="flex justify-between items-center">
        <div>
          <h3 style={{ color: 'var(--primary-hover)', fontWeight: 700 }}>알림을 켜주세요! 🔔</h3>
          <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>중요한 일정과 연차 소식을 놓치지 않게 도와드려요.</p>
        </div>
        <button onClick={requestPermission} className="btn btn-primary">알림 켜기</button>
      </div>
    </div>
  )
}
