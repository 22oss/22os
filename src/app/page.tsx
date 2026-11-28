const SCREENS = [
  { name: "오늘 온 손님", week: "2주차" },
  { name: "자리 현황판", week: "3주차" },
  { name: "할 일·요청 목록", week: "4주차" },
  { name: "사장님 요약", week: "5주차" },
];

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-6 px-4 py-10">
      <header className="flex items-center gap-3">
        <div
          aria-hidden="true"
          className="grid size-11 place-items-center rounded-xl bg-brand text-lg font-bold text-white"
        >
          22
        </div>
        <div>
          <h1 className="text-xl font-bold">22OS</h1>
          <p className="text-sm text-muted">1차 MVP를 만드는 중입니다.</p>
        </div>
      </header>
      <ul className="flex flex-col gap-2">
        {SCREENS.map((s) => (
          <li
            key={s.name}
            className="flex items-center justify-between rounded-xl border border-line bg-white px-4 py-3"
          >
            <span className="font-semibold">{s.name}</span>
            <span className="rounded-full bg-brand-soft px-2.5 py-0.5 text-xs font-semibold text-brand">
              {s.week} 예정
            </span>
          </li>
        ))}
      </ul>
    </main>
  );
}
