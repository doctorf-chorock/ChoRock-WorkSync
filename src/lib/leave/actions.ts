'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { calculateLeaveStats } from './calculate'

export async function requestLeave(formData: FormData) {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  const type = formData.get('type') as string
  const startDate = formData.get('startDate') as string
  const endDate = formData.get('endDate') as string
  const reason = formData.get('reason') as string

  // 토/일요일 및 공휴일 체크 함수
  const isHolidayOrWeekend = (dateStr: string) => {
    const [y, m, d] = dateStr.split('-').map(Number)
    const date = new Date(Date.UTC(y, m - 1, d))
    const day = date.getUTCDay()
    
    // 토요일(6), 일요일(0) 체크
    if (day === 0 || day === 6) return '주말'

    // 한국 주요 공휴일 목록 (2025~2026 샘플)
    const holidays = [
      '2025-01-01', '2025-01-28', '2025-01-29', '2025-01-30', // 신정, 설날
      '2025-03-01', '2025-03-03', // 삼일절(+대체)
      '2025-05-05', '2025-05-06', // 어린이날(+대체), 부처님오신날
      '2025-06-06', '2025-08-15', // 현충일, 광복절
      '2025-10-03', '2025-10-06', '2025-10-07', '2025-10-08', '2025-10-09', // 추석, 개천절, 한글날
      '2025-12-25',
      '2026-01-01', '2026-02-16', '2026-02-17', '2026-02-18', // 신정, 설날
      '2026-03-01', '2026-03-02', // 삼일절(+대체)
      '2026-05-05', '2026-05-24', // 어린이날, 부처님오신날
      '2026-06-06', '2026-08-15', '2026-09-24', '2026-09-25', '2026-09-26', // 현충일, 광복절, 추석
      '2026-10-03', '2026-10-09', '2026-12-25'
    ]
    if (holidays.includes(dateStr)) return '공휴일'
    return null
  }

  // 전체 날짜 순회하며 체크
  const start = new Date(startDate)
  const end = new Date(endDate)
  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    const curStr = d.toISOString().split('T')[0]
    const check = isHolidayOrWeekend(curStr)
    if (check) {
      return { error: `${curStr}일은 ${check}입니다. 평일만 신청 가능합니다.` }
    }
  }

  // 중복 체크 로직
  // (existing_start <= requested_end) AND (existing_end >= requested_start)
  const { data: existing, error: checkError } = await supabase
    .from('leaves')
    .select('*')
    .eq('user_id', user.id)
    .lte('start_date', endDate)
    .gte('end_date', startDate)

  if (checkError) return { error: '중복 체크 중 오류가 발생했습니다.' }

  if (existing && existing.length > 0) {
    // 반차 예외 처리: 같은 날에 오전/오후가 다르면 허용
    const isNewHalf = type.includes('Half')
    const hasFullOverlay = existing.some(e => !e.type.includes('Half'))
    
    if (hasFullOverlay || !isNewHalf) {
      return { error: '선택하신 기간에 이미 신청된 연차가 있습니다.' }
    }

    // 둘 다 반차인 경우 타입이 겹치는지 확인
    const isDuplicateHalf = existing.some(e => e.type === type)
    if (isDuplicateHalf) {
      return { error: '동일한 시간에 이미 반차가 신청되어 있습니다.' }
    }
  }

  const { error } = await supabase.from('leaves').insert({
    user_id: user.id,
    type,
    start_date: startDate,
    end_date: endDate,
    reason,
    status: 'Approved'
  })

  if (error) return { error: error.message }

  revalidatePath('/calendar')
  revalidatePath('/leave')
  return { success: true }
}

export async function clearMyLeaves() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Unauthorized' }

  const { error } = await supabase
    .from('leaves')
    .delete()
    .eq('user_id', user.id)

  if (error) return { error: error.message }

  revalidatePath('/calendar')
  revalidatePath('/leave')
  return { success: true }
}

export async function getMyLeaves() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return []

  const { data, error } = await supabase
    .from('leaves')
    .select('*')
    .eq('user_id', user.id)
    .order('start_date', { ascending: false })

  if (error) return []
  return data
}

export async function getMyLeaveStats() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  // 프로필 정보 가져오기
  const { data: fetchedProfile, error: profileError } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single()

  let profile = fetchedProfile

  if (profileError) {
    const errorDetail = `Code: ${profileError.code}, Message: ${profileError.message}`;
    
    // PGRST116(결과 없음) 혹은 42P17(재귀 에러) 발생 시 가상 프로필 시도
    if (profileError.code === 'PGRST116' || profileError.code === '42P17') {
      console.log(`getMyLeaveStats: Profile fetch issue (${profileError.code}), creating virtual profile from metadata`);
      profile = {
        id: user.id,
        name: user.user_metadata?.name || 'Unknown',
        joined_at: user.user_metadata?.joined_at || new Date().toISOString(),
        base_leave_correction: 0,
        bonus_leave: 0
      }
    } else {
      console.error('getMyLeaveStats: profile fetch error details:', errorDetail);
      // 포기하지 않고 메타데이터 활용
      if (user.user_metadata?.joined_at) {
        profile = {
          id: user.id,
          name: user.user_metadata?.name || 'Unknown',
          joined_at: user.user_metadata?.joined_at,
          base_leave_correction: 0,
          bonus_leave: 0
        }
      } else {
        return null
      }
    }
  }

  // 데이터베이스 필드가 비어있을 경우를 대비해 Auth 메타데이터에서도 확인
  if (profile && !profile.joined_at && user.user_metadata?.joined_at) {
    profile.joined_at = user.user_metadata.joined_at
  }

  // 연차 내역 가져오기
  const { data: leaves, error: leavesError } = await supabase
    .from('leaves')
    .select('type, start_date, end_date')
    .eq('user_id', user.id)
    .eq('status', 'Approved')

  if (leavesError) {
    console.error('getMyLeaveStats: leaves fetch error:', `Code: ${leavesError.code}, Message: ${leavesError.message}`);
    // 내역 조회에 실패하더라도 발생 연차만이라도 보여주기 위해 빈 배열로 진행
    return calculateLeaveStats(profile, [])
  }

  console.log(`getMyLeaveStats: fetched ${leaves?.length || 0} approved leaves for user ${user.id}`)

  const result = calculateLeaveStats(profile, leaves || [])
  return result
}

export async function deleteLeave(id: string) {
  const supabase = await createClient()
  const { error } = await supabase.from('leaves').delete().eq('id', id)
  
  if (error) return { error: error.message }

  revalidatePath('/calendar')
  revalidatePath('/leave')
  return { success: true }
}
