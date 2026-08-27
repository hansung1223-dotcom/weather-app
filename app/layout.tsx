import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "오늘의 날씨",
  description: "내 위치의 현재 날씨와 오늘·내일 예보를 보여주는 앱",
};

// ===== 반응형 디자인(Responsive Design)을 위한 뷰포트 설정 =====
// 이 설정이 없으면 휴대폰 브라우저가 PC 화면(약 980px)을 기준으로 페이지를
// 그린 뒤 축소해서 보여주기 때문에, 화면이 작고 흐릿하게 "깨져" 보인다.
// width: "device-width"로 실제 기기 화면 너비에 맞추고,
// initialScale: 1로 처음부터 100% 크기로 표시하도록 지정한다.
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
