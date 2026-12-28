import { questionsOf, type QuestionList } from "@/content/curated-lists";
import { Breadcrumb } from "./breadcrumb";
import { CuratedList, CuratedProgress } from "./curated-list";

export function CuratedPage({ list }: { list: QuestionList }) {
  return (
    <div className="max-w-7xl px-5 pb-24 pt-8 sm:px-8">
      <Breadcrumb above={[{ href: "/", name: "Home" }]} here={list.name} />
      <div className="mt-6 grid gap-x-14 gap-y-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div>
          <div className="flex items-center gap-4">
            <span className="grid size-14 shrink-0 place-items-center rounded-xl border border-line bg-surface text-2xl font-bold tracking-tight">{questionsOf(list).length}</span>
            <h1 className="text-3xl font-semibold tracking-tight">{list.name}</h1>
          </div>
          <p className="mt-6 text-lg leading-relaxed">{list.intro}</p>
          <p className="mt-3 leading-relaxed text-muted">
            Answer out loud first, then open the question to compare. Tick it off when your answer covers every point, and star the ones to repeat before an interview.
          </p>
        </div>
        <CuratedProgress list={list} />
      </div>
      <CuratedList list={list} />
    </div>
  );
}
