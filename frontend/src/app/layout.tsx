import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Toaster } from "react-hot-toast";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "DocuMind AI — Talk to Any Document",
  description:
    "Upload any PDF, DOCX, or TXT file and ask questions in plain English. Get instant, accurate answers powered by AI with source references.",
  keywords: "AI, PDF, document intelligence, RAG, chatbot, Groq, LLaMA",
  openGraph: {
    title: "DocuMind AI — Talk to Any Document",
    description:
      "Upload PDFs and ask questions in plain English. AI-powered answers with source references.",
    type: "website",
    siteName: "DocuMind AI",
  },
  twitter: {
    card: "summary_large_image",
    title: "DocuMind AI — Talk to Any Document",
    description:
      "Upload PDFs and ask questions in plain English. AI-powered answers with source references.",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              background: "#1e1e2e",
              color: "#cdd6f4",
              border: "1px solid #313244",
            },
          }}
        />
        {children}
      </body>
    </html>
  );
}
