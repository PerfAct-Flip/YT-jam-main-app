import { Button } from "@workspace/ui/components/button";
function Home() {
    return (
        <div className="flex h-full flex-col px-6 pt-8 pb-0 md:px-12 ">
            <main className="grid flex-1 grid-cols-1 items-center gap-12 md:grid-cols-2">
                <div className="flex flex-col items-start gap-6 bg-neutral-900/30">
                    <p className="max-w-md text-lg text-neutral-300">
                        Open a flow, share the link, and watch YouTube in sync with your friends.
                    </p>
                    <Button size="lg">Start a flow</Button>
                </div>

                <div className="text-left font-serif text-4xl font-light leading-tight sm:text-6xl md:text-right lg:text-8xl">
                    One sky for every screen, so your friends stay in the same flow.
                </div>
            </main>

            <footer className="pb-2 text-center text-sm text-neutral-500">
                Watch together, wherever you are
            </footer>
        </div>
    )
}

export default Home