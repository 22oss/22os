import { Suspense } from "react";
import { Explore } from "./explore";

export default function Page({ params, searchParams }: PageProps<"/category/[kind]">) {
  return (
    <Suspense>
      {Promise.all([params, searchParams]).then(([{ kind }, { q, need }]) => {
        const query = typeof q === "string" ? q : "";
        // 홈에서 고른 맞출 조건(?need=seat,request)
        const needs = typeof need === "string" ? need.split(",") : [];
        return <Explore key={`${kind} ${query} ${needs}`} kind={kind} initialQuery={query} initialNeeds={needs} />;
      })}
    </Suspense>
  );
}
