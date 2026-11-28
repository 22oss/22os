import { Tabs } from "@/ui/tabs";
import { SlotBoard } from "./slot-board";

export default function SlotsPage() {
  return (
    <>
      <Tabs active="slots" />
      <SlotBoard />
    </>
  );
}
