import { BrandBand, Narrow } from "@/components/brand-band";
import { ActionForm } from "@/components/action-form";
import { setNewPassword } from "@/lib/actions/auth";

export const metadata = { title: "Set a new password" };

export default function ResetPassword() {
  return (
    <>
      <BrandBand />
      <Narrow>
        <h1 className="mb-4">Set a new password</h1>
        <div className="card">
          <ActionForm action={setNewPassword} submit="Save password">
            <label><span className="label">New password (8+ characters)</span><input className="input" name="password" type="password" minLength={8} autoComplete="new-password" required /></label>
          </ActionForm>
        </div>
      </Narrow>
    </>
  );
}
