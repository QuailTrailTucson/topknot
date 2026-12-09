import Image from "next/image";
import { JOB_STATUS_LABEL } from "@/lib/labels";

export function Logo({ size = 48, src }: { size?: number; src?: string | null }) {
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border-[3px] border-gold bg-cream"
      style={{ width: size, height: size }}
    >
      {/* Shop logos come from Supabase Storage; the quail is the fallback */}
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="Shop logo" className="h-full w-full object-cover" />
      ) : (
        <Image src="/icon.png" alt="Topknot quail logo" width={size} height={size} priority />
      )}
    </span>
  );
}

export function Wordmark({ small }: { small?: boolean }) {
  return (
    <span className="flex flex-col leading-none">
      <span className={`font-brand text-sage ${small ? "text-xl" : "text-2xl"}`}>Topknot</span>
      <span className="mt-0.5 text-xs font-semibold text-sage">by Quail Trail</span>
    </span>
  );
}

const BADGE: Record<string, string> = {
  scheduled: "bg-sand-light border border-sand-dark text-ink",
  dispatched: "bg-sand text-ink",
  en_route: "bg-gold text-navy",
  working: "bg-navy text-sage",
  completed: "bg-green-tint border border-green text-green",
  open: "bg-sand text-ink",
  sold: "bg-green-tint border border-green text-green",
  lost: "bg-adobe-tint text-adobe",
  paid: "bg-green-tint border border-green text-green",
  unpaid: "bg-adobe-tint text-adobe",
};

export function Badge({ kind, children }: { kind: string; children?: React.ReactNode }) {
  return (
    <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-bold tracking-wide ${BADGE[kind] ?? "bg-sand text-ink"}`}>
      {children ?? JOB_STATUS_LABEL[kind] ?? kind}
    </span>
  );
}

export function PageHead({ title, eyebrow, children }: { title: string; eyebrow?: string; children?: React.ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        {eyebrow && <div className="eyebrow mb-1">{eyebrow}</div>}
        <h1>{title}</h1>
      </div>
      {children}
    </div>
  );
}

export function Stat({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="card flex flex-col gap-1.5">
      <span className="eyebrow">{label}</span>
      <span className="font-display text-3xl font-semibold text-green">{value}</span>
      {note && <span className="muted">{note}</span>}
    </div>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="muted py-6 text-center">{children}</p>;
}
