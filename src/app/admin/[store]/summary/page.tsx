import { Suspense } from "react";
import { StoreScreen } from "@/ui/store-screen";
import { SummaryBoard } from "./summary-board";

export default function Page({ params }: PageProps<"/admin/[store]/summary">) {
  return (
    <Suspense>
      {params.then(({ store }) => (
        <StoreScreen storeId={store} tab="summary">
          <SummaryBoard />
        </StoreScreen>
      ))}
    </Suspense>
  );
}
