import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Layout } from "@/components/layout/Layout";
import { Home } from "@/pages/Home";
import { Watch } from "@/pages/Watch";
import { Channels } from "@/pages/Channels";
import { Dashboard } from "@/pages/Dashboard";
import { Matches } from "@/pages/Matches";
import { WatchMatch } from "@/pages/WatchMatch";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />
          <Route path="/watch/:slug" element={<Watch />} />
          <Route path="/matches" element={<Matches />} />
          <Route path="/watch/match/:fixtureId" element={<WatchMatch />} />
          <Route path="/channels" element={<Channels />} />
          <Route path="/dashboard" element={<Dashboard />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
