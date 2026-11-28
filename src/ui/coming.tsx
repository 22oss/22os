import { Tabs, type TabKey } from "./tabs";

/** 아직 만들지 않은 화면의 자리 */
export function Coming({ tab, week, what }: { tab: TabKey; week: string; what: string }) {
  return (
    <>
      <Tabs active={tab} />
      <section className="rounded-2xl border border-dashed border-line bg-white p-8 text-center">
        <p className="font-semibold">{week}에 만들 화면입니다.</p>
        <p className="mt-1 text-sm text-muted">{what}</p>
      </section>
    </>
  );
}
