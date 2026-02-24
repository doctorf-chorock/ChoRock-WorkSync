'use client'

import { useState, useRef, useEffect } from 'react'
import { createSchedule } from '@/lib/schedule/actions'

interface Message {
  role: 'ai' | 'user'
  content: string
  payload?: any
}

export default function SmartInput() {
  const [isOpen, setIsOpen] = useState(false)
  const [messages, setMessages] = useState<Message[]>([
    { role: 'ai', content: '안녕하세요! 일정을 말씀하시거나 채팅을 입력해주세요. (예: "내일 오후 3시 팀 미팅 강남역")' }
  ])
  const [input, setInput] = useState('')
  const [isRecording, setIsRecording] = useState(false)
  const [loading, setLoading] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  // Web Speech API setup
  const recognitionRef = useRef<any>(null)

  useEffect(() => {
    if (typeof window !== 'undefined' && ('WebkitSpeechRecognition' in window || 'speechRecognition' in window)) {
      const SpeechRecognition = (window as any).WebkitSpeechRecognition || (window as any).speechRecognition
      recognitionRef.current = new SpeechRecognition()
      recognitionRef.current.lang = 'ko-KR'
      recognitionRef.current.continuous = false
      recognitionRef.current.interimResults = false

      recognitionRef.current.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript
        setInput(transcript)
        handleSend(transcript)
      }

      recognitionRef.current.onend = () => {
        setIsRecording(false)
      }

      recognitionRef.current.onerror = () => {
        setIsRecording(false)
        alert('음성 인식 오류가 발생했습니다.')
      }
    }
  }, [])

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(scrollToBottom, [messages])

  const toggleMic = () => {
    if (isRecording) {
      recognitionRef.current?.stop()
    } else {
      setIsRecording(true)
      recognitionRef.current?.start()
    }
  }

  const handleSend = async (text: string = input) => {
    if (!text.trim()) return

    setMessages(prev => [...prev, { role: 'user', content: text }])
    setInput('')
    setLoading(true)

    try {
      const res = await fetch('/api/parse-schedule', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
      })

      const data = await res.json()
      
      if (data.error) {
        setMessages(prev => [...prev, { role: 'ai', content: `오류가 발생했습니다: ${data.error}` }])
      } else {
        setMessages(prev => [...prev, { 
          role: 'ai', 
          content: `일정을 추출했습니다:\n- 제목: ${data.title}\n- 일시: ${new Date(data.startAt).toLocaleString('ko-KR')}\n- 장소: ${data.location || '없음'}`,
          payload: data
        }])
      }
    } catch (err) {
      setMessages(prev => [...prev, { role: 'ai', content: '서버와의 통신에 실패했습니다.' }])
    } finally {
      setLoading(false)
    }
  }

  const handleConfirm = async (payload: any) => {
    const formData = new FormData()
    formData.append('title', payload.title)
    formData.append('startAt', payload.startAt)
    formData.append('endAt', payload.endAt)
    formData.append('description', payload.description)
    formData.append('location', payload.location)
    formData.append('category', payload.category)
    formData.append('isPrivate', 'false')

    const result = await createSchedule(formData)
    if (result.success) {
      setMessages(prev => [...prev, { role: 'ai', content: '일정이 등록되었습니다! 🎉' }])
    } else {
      setMessages(prev => [...prev, { role: 'ai', content: `등록 실패: ${result.error}` }])
    }
  }

  return (
    <>
      <div className="chatbot-trigger" onClick={() => setIsOpen(!isOpen)}>
        {isOpen ? '✕' : '💬'}
      </div>

      {isOpen && (
        <div className="chat-window">
          <div className="chat-header">
            <span>WorkSync AI 도우미</span>
            <span style={{ cursor: 'pointer' }} onClick={() => setIsOpen(false)}>✕</span>
          </div>

          <div className="chat-messages">
            {messages.map((msg, i) => (
              <div key={i} className={`message ${msg.role}`}>
                <div style={{ whiteSpace: 'pre-wrap' }}>{msg.content}</div>
                {msg.payload && (
                  <button 
                    className="btn btn-primary" 
                    style={{ fontSize: '0.75rem', marginTop: '0.5rem', width: '100%' }}
                    onClick={() => handleConfirm(msg.payload)}
                  >
                    일정 등록하기
                  </button>
                )}
              </div>
            ))}
            {loading && <div className="message ai">분석 중...</div>}
            <div ref={messagesEndRef} />
          </div>

          <div className="chat-input-area">
            <button 
              className={`mic-btn ${isRecording ? 'recording' : ''}`}
              onClick={toggleMic}
            >
              🎤
            </button>
            <input 
              type="text" 
              className="input-field" 
              placeholder="메시지를 입력하세요..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              style={{ padding: '0.5rem 0.75rem' }}
            />
            <button 
              className="btn btn-primary" 
              style={{ width: '40px', height: '40px', padding: 0 }}
              onClick={() => handleSend()}
            >
              ➔
            </button>
          </div>
        </div>
      )}
    </>
  )
}
