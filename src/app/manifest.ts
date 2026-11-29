import type { MetadataRoute } from "next";

/** 홈 화면에 추가했을 때의 이름, 아이콘, 여는 방식 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "22OS",
    short_name: "22OS",
    description: "여러 업체가 함께 쓰는 예약·소통 플랫폼",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#0b8554",
    lang: "ko",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      // 아이콘 둘레에 여백이 있어 안드로이드가 동그랗게 잘라도 로고가 잘리지 않는다
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
