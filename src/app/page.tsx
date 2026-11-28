import { Tabs } from "@/ui/tabs";
import { Visitors } from "./visitors";

export default function VisitorsPage() {
  return (
    <>
      <Tabs active="visitors" />
      <Visitors />
    </>
  );
}
