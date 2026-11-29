import { Suspense } from "react";
import { ImageGuide } from "./image-guide";

export default function Page({ searchParams }: PageProps<"/admin/images">) {
  return (
    <Suspense>
      {searchParams.then(({ from }) => (
        // 가게 화면에서 들어왔으면 그 가게로 돌아가게 한다
        <ImageGuide from={typeof from === "string" && /^[\w-]{1,40}$/.test(from) ? from : null} />
      ))}
    </Suspense>
  );
}
