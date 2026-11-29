import Image from "next/image";

/**
 * 22OS 로고("22OS 너와나"). 받은 로고 이미지에서 흰 바탕을 걷어 낸 것이다(public/logo.png).
 * 크기는 className의 높이로 정하고 너비는 비율대로 따라간다. 파비콘과 홈 화면 아이콘은 따로 받은 "22" 마크를 쓴다.
 */
export function Logo({ className = "h-10" }: { className?: string }) {
  return <Image src="/logo.png" alt="22OS 너와나" width={462} height={160} preload className={`w-auto ${className}`} />;
}
