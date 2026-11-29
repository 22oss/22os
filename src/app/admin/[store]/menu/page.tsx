import { Suspense } from "react";
import { StoreScreen } from "@/ui/store-screen";
import { MenuBoard } from "./menu-board";

export default function Page({ params }: PageProps<"/admin/[store]/menu">) {
  return (
    <Suspense>
      {params.then(({ store }) => (
        <StoreScreen storeId={store} tab="menu">
          <MenuBoard />
        </StoreScreen>
      ))}
    </Suspense>
  );
}
