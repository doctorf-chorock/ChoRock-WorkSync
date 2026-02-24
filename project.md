# 프로젝트명: WorkSync Light (소규모 팀 전용 스마트 스케줄러)

## 1. 프로젝트 개요
10인 내외의 소규모 팀을 위한 효율적인 일정 및 연차 관리 PWA입니다. 최소한의 개발 공수로 최대의 효과를 내기 위해 Supabase와 Next.js를 활용한 서버리스 구조를 채택합니다.

## 2. 핵심 최적화 전략 (Small Team Strategy)
- **Backend-as-a-Service:** 서버를 직접 구축하지 않고 **Supabase**(DB + Auth + Storage)의 무료 티어 내에서 모든 기능 구현.
- **Simplified Sync:** 복잡한 실시간 양방향 동기화 대신, Google Calendar API와 **iCal URL 내보내기**를 조합하여 삼성/애플 캘린더 대응.
- **No Complex Approval:** 10명 규모이므로 복잡한 결재 라인 대신, 신청 시 관리자에게 알림이 가고 관리자가 '승인' 버튼을 누르면 즉시 반영되는 구조.

## 3. 주요 기능 및 비즈니스 로직

### 3.1 개인별 맞춤형 연차 관리
- **입사일 기준 자동 계산:** `joined_at` 데이터를 기반으로 현재 연도에 사용 가능한 기본 연차 자동 계산.
  - *예: 1년 미만 매월 1개 발생, 1년 이상 15개 등 (회사 내규 로직 적용 가능)*
- **관리자 특별 부여 (CEO 권한):** 
  - 대표님이 전 직원 또는 특정 직원에게 '포상 휴가'나 '공통 연차'를 부여할 수 있는 기능.
  - `bonus_leave` 컬럼을 통해 기본 연차 외 추가 합산.

### 3.2 캘린더 및 개인정보 보호
- **공유 일정:** 회식, 미팅, 전사 휴무 등.
- **개인 일정:** '비공개' 체크 시 타인에게는 "개인 일정" 혹은 "바쁨"으로만 표시되고 상세 내용은 숨김.
- **PWA:** 스마트폰 홈 화면에 설치하여 앱처럼 사용하며, Push 알림으로 일정 리마인드.

### 3.3 스마트 일정 입력 (AI 챗봇)
- **챗봇 UI:** 화면 하단에 카카오톡 스타일의 채팅 인터페이스 제공.
- **음성 입력:** 마이크 버튼을 눌러 음성으로 일정을 말하면 자동으로 텍스트 변환 후 AI가 일정 정보(제목, 날짜, 시간, 장소)를 추출.
  - *예: "다음주 수요일 오후 3시에 강남역에서 팀 미팅" → 자동으로 일정 생성 제안*
- **대화 붙여넣기:** 카카오톡, 문자 등의 정리되지 않은 대화 내용을 통째로 복사-붙여넣기하면, AI가 대화 속에서 일정 관련 정보를 자동으로 파싱.
  - *예: 카톡 대화 "금요일에 저녁 7시쯤 홍대 칼국수집에서 보자~" → 날짜/시간/장소/내용 자동 추출*
- **확인 후 등록:** AI가 추출한 일정은 바로 등록하지 않고, 사용자에게 미리보기를 보여준 후 확인 버튼으로 최종 등록.
- **기술 스택:** Web Speech API (ko-KR) + OpenAI GPT-4o-mini (Structured Output)

### 3.4 외부 연동
- **Google API:** 내 구글 일정을 웹앱으로 가져오기.
- **iCal Export:** 우리 웹앱 일정을 삼성/아이폰 캘린더에서 구독할 수 있는 전용 URL 제공 (가장 간단한 연동 방식).

---

## 4. 데이터베이스 스키마 (Optimized)

### `profiles` (사용자 정보)
- `id`: UUID (PK, Auth.users 연동)
- `name`: String
- `role`: Enum ('Admin', 'Staff') - Admin에게만 특별 연차 부여 권한 부여
- `joined_at`: Date (입사일 - 연차 계산의 핵심)
- `base_leave_correction`: Int (수동으로 조정이 필요한 경우 사용하는 보정값)
- `bonus_leave`: Int (대표님이 부여한 특별 연차)

### `schedules` (일정/연차 기록)
- `id`: UUID (PK)
- `user_id`: FK (profiles.id)
- `category`: Enum ('Work', 'Personal', 'Leave')
- `title`: String
- `start_date`: Timestamp
- `end_date`: Timestamp
- `is_private`: Boolean (true일 경우 타인에게 내용 숨김)
- `status`: Enum ('Pending', 'Approved', 'Rejected') - 연차 카테고리일 때 사용
