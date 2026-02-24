export default function Home() {
  return (
    <main className="container flex flex-col items-center justify-center min-h-screen gap-4">
      <h1 className="text-4xl font-bold text-primary">WorkSync Light</h1>
      <p className="text-muted text-lg">소규모 팀을 위한 스마트한 일정 관리의 시작</p>
      <div className="flex gap-4 mt-8">
        <a href="/login" className="btn btn-primary">시작하기</a>
        <a href="https://github.com" className="btn card" style={{ padding: '0.625rem 1.25rem' }}>GitHub</a>
      </div>
    </main>
  );
}
