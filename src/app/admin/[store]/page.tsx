import { Suspense } from "react";
import { StoreScreen } from "@/ui/store-screen";
import { Visitors } from "./visitors";

export default function Page({ params }: PageProps<"/admin/[store]">) {
  return (
    <Suspense>
      {params.then(({ store }) => (
        <StoreScreen storeId={store} tab="visitors">
          <Visitors />
        </StoreScreen>
      ))}
    </Suspense>
  );
}
