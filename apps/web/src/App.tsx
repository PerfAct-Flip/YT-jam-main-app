import { Outlet } from "react-router";
import Header from "@/components/Header";

function App() {
  return (
    <div className="grid h-screen w-full grid-rows-[1fr_4fr] gap-4 px-8 pt-8 pb-0 bg-amber-800 text-neutral-50">
      <Header />
      <main className="min-h-0 overflow-y-auto">
        <Outlet />
      </main>
    </div>
  );
}

export default App;