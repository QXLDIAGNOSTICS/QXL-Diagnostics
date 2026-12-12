import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "QXL AI Assistant",
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <div className="container mx-auto px-4 py-20 text-center">
      <h1 className="text-4xl font-bold text-teal-900 mb-4 capitalize">AI Assistant</h1>
      <p className="text-gray-600">This module is under construction.</p>
    </div>
  );
}
