export interface LeaveData {
  type: string
  start_date: string
  end_date: string
}

export interface ProfileData {
  joined_at: string
  base_leave_correction: number
  bonus_leave: number
}

/**
 * 근로기준법 기반 연차 계산 로직
 * - 1년 미만: 1개월 개근 시 1일 (최대 11일)
 * - 1년 이상: 15일 발생 + 2년마다 1일씩 가산 (최대 25일)
 */
export function calculateLeaveStats(profile: ProfileData, usedLeaves: LeaveData[]) {
  if (!profile.joined_at) {
    console.warn('calculateLeaveStats: joined_at is missing for profile', profile)
    return { accrued: 0, used: 0, remaining: 0, workYears: 0, workDays: 0 }
  }

  try {
    // 다양한 날짜 형식을 안전하게 파싱 (T가 있거나 없거나, 시간 정보가 있거나 없거나 대응)
    const datePart = profile.joined_at.includes(' ') 
      ? profile.joined_at.split(' ')[0] 
      : profile.joined_at.split('T')[0]
    
    const [jYear, jMonth, jDay] = datePart.split('-').map(Number)
    
    if (isNaN(jYear) || isNaN(jMonth) || isNaN(jDay)) {
      throw new Error(`Invalid date components: ${jYear}-${jMonth}-${jDay} from ${profile.joined_at}`)
    }

    const joinedDate = new Date(Date.UTC(jYear, jMonth - 1, jDay))
    
    const today = new Date()
    const todayUTC = new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()))
    
    // 1. 발생 연차 계산 (Total Accrued)
    let totalAccrued = 0
    
    const diffTime = todayUTC.getTime() - joinedDate.getTime()
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24))
    const diffYears = Math.floor(diffDays / 365)
    
    if (diffYears < 1) {
      // 1년 미만: 매월 1일씩 발생 (최대 11개월)
      const diffMonths = Math.floor(diffDays / 30)
      totalAccrued = Math.min(diffMonths, 11)
    } else {
      // 1년 이상: 기본 15일 + 가산 연차
      // 가산 연차: 3년차, 5년차... (근속 2년마다 1일씩 추가)
      const additionalDays = Math.floor((diffYears - 1) / 2)
      totalAccrued = Math.min(15 + additionalDays, 25)
    }
    
    // 보정치 및 보너스 합산 (null 방지)
    totalAccrued += (profile.base_leave_correction || 0) + (profile.bonus_leave || 0)

    // 2. 사용 연차 계산 (Total Used)
    let totalUsed = 0
    usedLeaves.forEach(leave => {
      const type = leave.type.toLowerCase()
      // 날짜 파싱 시 타임존 오차 방지를 위해 UTC 자정으로 변환
      const [sYear, sMonth, sDay] = leave.start_date.split('-').map(Number)
      const [eYear, eMonth, eDay] = leave.end_date.split('-').map(Number)
      
      const start = new Date(Date.UTC(sYear, sMonth - 1, sDay))
      const end = new Date(Date.UTC(eYear, eMonth - 1, eDay))

      if (type === 'annual') {
        const diffDays = Math.floor((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1
        totalUsed += Math.max(0, diffDays)
      } else if (type.includes('half')) {
        totalUsed += 0.5
      }
    })

    console.log(`Calculate result: Years=${diffYears}, Accrued=${totalAccrued}, Used=${totalUsed}`)

    return {
      accrued: totalAccrued,
      used: totalUsed,
      remaining: totalAccrued - totalUsed,
      workYears: diffYears,
      workDays: diffDays
    }
  } catch (error) {
    console.error('calculateLeaveStats error:', error)
    return { accrued: 0, used: 0, remaining: 0, workYears: 0, workDays: 0 }
  }
}
