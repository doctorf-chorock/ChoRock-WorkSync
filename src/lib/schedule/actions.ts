'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

export async function createSchedule(formData: FormData) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  const title = formData.get('title') as string
  const startAt = formData.get('startAt') as string
  const endAt = formData.get('endAt') as string
  const description = formData.get('description') as string
  const location = formData.get('location') as string
  const isPrivate = formData.get('isPrivate') === 'true'
  const category = formData.get('category') as string

  const { error } = await supabase.from('schedules').insert({
    user_id: user.id,
    title,
    start_at: startAt,
    end_at: endAt,
    description,
    location,
    is_private: isPrivate,
    category
  })

  if (error) return { error: error.message }

  revalidatePath('/calendar')
  return { success: true }
}

export async function getSchedules(startDate: string, endDate: string) {
  const supabase = await createClient()
  
  const { data, error } = await supabase
    .from('schedules')
    .select('*, profiles(name)')
    .gte('start_at', startDate)
    .lte('end_at', endDate)

  if (error) return []
  return data
}

export async function deleteSchedule(id: string) {
  const supabase = await createClient()
  const { error } = await supabase.from('schedules').delete().eq('id', id)
  
  if (error) return { error: error.message }

  revalidatePath('/calendar')
  return { success: true }
}
