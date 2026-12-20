import type { Metadata } from "next";
import HomeClient from "../components/HomeClient";
import { alternatesFor } from "@/lib/qxl/alternates";

export const metadata: Metadata = {
  alternates: {
    ...alternatesFor("/"),
    types: { "application/rss+xml": [{ url: "/blog/feed.xml", title: "QXL Diagnostics Health Articles" }] },
  },
};

export default function Home() {
  return <HomeClient />;
}
