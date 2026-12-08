import Link from "next/link";
import { BrandBand, Narrow } from "@/components/brand-band";
import { ActionForm } from "@/components/action-form";
import { signUp } from "@/lib/actions/auth";

export const metadata = { title: "Create your shop" };

export default function Signup() {
  return (
    <>
      <BrandBand />
      <Narrow>
        <h1 className="mb-1">Create your shop</h1>
        <p className="muted mb-4">14 days free. No card. Month to month after that.</p>
        <div className="card">
          <ActionForm action={signUp} submit="Create my shop">
            <label><span className="label">Your name</span><input className="input" name="name" autoComplete="name" required /></label>
            <label><span className="label">Shop name</span><input className="input" name="shop" autoComplete="organization" required /></label>
            <label><span className="label">Email</span><input className="input" name="email" type="email" autoComplete="email" required /></label>
            <label><span className="label">Password (8+ characters)</span><input className="input" name="password" type="password" minLength={8} autoComplete="new-password" required /></label>
          </ActionForm>
        </div>
        <p className="mt-4">Already have a shop? <Link className="link" href="/login">Log in</Link></p>
      </Narrow>
    </>
  );
}
