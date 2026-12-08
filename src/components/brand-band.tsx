import Link from "next/link";
import { Logo, Wordmark } from "./ui";

// Navy band used on the welcome, sign-in, plan and customer pages
export function BrandBand({ logo, href = "/" }: { logo?: string | null; href?: string }) {
  return (
    <div className="border-b-[5px] border-gold bg-navy">
      <div className="mx-auto flex max-w-3xl items-center gap-3 px-4 py-4">
        <Logo size={56} src={logo} />
        <Link href={href}>
          <Wordmark />
        </Link>
      </div>
    </div>
  );
}

export function Narrow({ children }: { children: React.ReactNode }) {
  return <main className="mx-auto w-full max-w-[520px] px-4 py-8">{children}</main>;
}
