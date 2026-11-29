import { Suspense } from "react";
import { Explore } from "./explore";

export default function Page({ params, searchParams }: PageProps<"/category/[kind]">) {
  return (
    <Suspense>
      {Promise.all([params, searchParams]).then(([{ kind }, { q }]) => {
        const query = typeof q === "string" ? q : "";
        return <Explore key={`${kind} ${query}`} kind={kind} initialQuery={query} />;
      })}
    </Suspense>
  );
}
