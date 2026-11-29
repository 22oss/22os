import { redirect } from "next/navigation";

// 손님용 첫 화면이 들어오기 전까지는 관리자 화면으로 보낸다
export default function Page() {
  redirect("/admin");
}
