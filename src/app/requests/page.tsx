import { Tabs } from "@/ui/tabs";
import { RequestBoard } from "./request-board";

export default function RequestsPage() {
  return (
    <>
      <Tabs active="requests" />
      <RequestBoard />
    </>
  );
}
