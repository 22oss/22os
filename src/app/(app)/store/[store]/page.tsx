import { Suspense } from "react";
import { StorePage } from "./store-page";

export default function Page({ params }: PageProps<"/store/[store]">) {
  return <Suspense>{params.then(({ store }) => <StorePage id={store} />)}</Suspense>;
}
