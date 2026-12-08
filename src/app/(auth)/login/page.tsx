import Link from "next/link";
import { BrandBand, Narrow } from "@/components/brand-band";
import { ActionForm } from "@/components/action-form";
import { logIn, forgotPassword } from "@/lib/actions/auth";

export const metadata = { title: "Log in" };

export default async function Login({ searchParams }: PageProps<"/login">) {
  const sp = await searchParams;
  return (
    <>
      <BrandBand />
      <Narrow>
        <h1 className="mb-4">Enter your shop</h1>
        {sp.link === "expired" && <p className="mb-3 font-semibold text-adobe">That link expired. Log in or ask for a new one.</p>}
        {sp.removed && <p className="mb-3 font-semibold text-adobe">Your login was removed from this shop.</p>}
        <div className="card">
          <ActionForm action={logIn} submit="Log in">
            <label><span className="label">Email</span><input className="input" name="email" type="email" autoComplete="email" required /></label>
            <label><span className="label">Password</span><input className="input" name="password" type="password" autoComplete="current-password" required /></label>
          </ActionForm>
        </div>
        <p className="mt-4">New here? <Link className="link" href="/signup">Create your shop</Link></p>
        <details className="mt-6">
          <summary className="cursor-pointer font-semibold text-green">Forgot your password?</summary>
          <div className="card mt-3">
            <ActionForm action={forgotPassword} submit="Send reset link" submitClass="btn-ghost">
              <label><span className="label">Email</span><input className="input" name="email" type="email" required /></label>
            </ActionForm>
          </div>
        </details>
      </Narrow>
    </>
  );
}
