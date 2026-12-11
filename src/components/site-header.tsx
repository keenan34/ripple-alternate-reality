import Link from "next/link";

export function SiteHeader() {
  return (
    <header className="site-header">
      <Link className="site-brand" href="/" aria-label="RIPPLE home">
        RIPPLE
      </Link>
      <nav aria-label="Primary navigation">
        <Link href="/campaigns">Timelines</Link>
        <Link href="/#how-it-works">How to play</Link>
      </nav>
    </header>
  );
}
