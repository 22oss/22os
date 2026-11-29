import { Suspense } from "react";
import { StoreScreen } from "@/ui/store-screen";
import { Coming } from "@/ui/coming";

export default function Page({ params }: PageProps<"/admin/[store]/summary">) {
  return (
    <Suspense>
      {params.then(({ store }) => (
        <StoreScreen storeId={store} tab="summary">
          <Coming week="5주차" what="핵심 수치, 예외 현황, 지연 건, 비상 수기 백업" />
        </StoreScreen>
      ))}
    </Suspense>
  );
}
