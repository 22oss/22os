import { Suspense } from "react";
import { StoreScreen } from "@/ui/store-screen";
import { SlotBoard } from "./slot-board";

export default function Page({ params }: PageProps<"/admin/[store]/slots">) {
  return (
    <Suspense>
      {params.then(({ store }) => (
        <StoreScreen storeId={store} tab="slots">
          <SlotBoard />
        </StoreScreen>
      ))}
    </Suspense>
  );
}
