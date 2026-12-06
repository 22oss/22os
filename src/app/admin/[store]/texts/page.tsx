import { Suspense } from "react";
import { StoreScreen } from "@/ui/store-screen";
import { TextsBoard } from "./texts-board";

export default function Page({ params }: PageProps<"/admin/[store]/texts">) {
  return (
    <Suspense>
      {params.then(({ store }) => (
        <StoreScreen storeId={store} tab="texts">
          <TextsBoard />
        </StoreScreen>
      ))}
    </Suspense>
  );
}
