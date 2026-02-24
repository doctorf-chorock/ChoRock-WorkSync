import { NextResponse } from 'next/server'
import OpenAI from 'openai'

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
})

export async function POST(req: Request) {
  try {
    const { text } = await req.json()

    if (!text) {
      return NextResponse.json({ error: 'Text is required' }, { status: 400 })
    }

    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content: `당신은 사용자의 대화나 음성 텍스트에서 일정 정보를 추출하는 도우미입니다.
현재 시간(KST): ${new Date().toLocaleString('ko-KR', { timeZone: 'Asia/Seoul' })}

반드시 아래 JSON 형식으로만 응답하세요. 다른 텍스트 없이 JSON만 반환하세요:
{
  "title": "일정 제목 (한국어)",
  "startAt": "시작 일시 ISO 8601 형식 (예: 2025-02-25T15:00:00+09:00)",
  "endAt": "종료 일시 ISO 8601 형식 (없으면 시작 시간으로부터 1시간 후)",
  "location": "장소 (없으면 빈 문자열)",
  "description": "추가 메모 (없으면 빈 문자열)",
  "category": "Company 또는 Individual 또는 Team"
}

규칙:
- 내일/모레 등 상대적 날짜는 현재 시간 기준으로 정확한 날짜로 변환하세요.
- 시간이 언급되지 않으면 09:00으로 설정하세요.
- timezone은 반드시 +09:00(KST)으로 설정하세요.`,
        },
        { role: 'user', content: text },
      ],
      response_format: { type: 'json_object' },
    })

    const rawContent = response.choices[0].message.content
    if (!rawContent) throw new Error('AI 응답이 없습니다.')
    
    const result = JSON.parse(rawContent)
    return NextResponse.json(result)
  } catch (error: any) {
    console.error('AI Parsing Error:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
