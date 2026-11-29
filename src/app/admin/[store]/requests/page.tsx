import { Suspense } from "react";
import { StoreScreen } from "@/ui/store-screen";
import { RequestBoard } from "./request-board";

export default function Page({ params }: PageProps<"/admin/[store]/requests">) {
  return (
    <Suspense>
      {params.then(({ store }) => (
        <StoreScreen storeId={store} tab="requests">
          <RequestBoard />
        </StoreScreen>
      ))}
    </Suspense>
  );
}
