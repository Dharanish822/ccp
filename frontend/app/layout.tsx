import "../styles/globals.css";
import dynamic from "next/dynamic";
import type { Metadata } from "next";

const CustomCursor = dynamic(() => import("../components/CustomCursor"), { ssr: false });

export const metadata: Metadata = {
  title: "Intelligent Resume Screening",
  description: "Enterprise AI recruiter suite for resume screening and candidate matching.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-surface text-white antialiased">
        <CustomCursor />
        {children}
      </body>
    </html>
  );
}
