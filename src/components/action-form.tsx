"use client";

import { useActionState, useEffect, useRef } from "react";
import type { ActionState } from "@/lib/actions/result";

type Props = {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  children: React.ReactNode;
  submit?: string;
  submitClass?: string;
  className?: string;
  resetOnOk?: boolean;
  confirm?: string;
};

// A form that runs a server action and shows its error or "done" message right under it.
export function ActionForm({ action, children, submit = "Save", submitClass = "btn-main", className = "", resetOnOk, confirm }: Props) {
  const [state, formAction, pending] = useActionState(action, {});
  const ref = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.ok && resetOnOk) ref.current?.reset();
    if (state.openUrl) window.location.href = state.openUrl;
  }, [state, resetOnOk]);

  return (
    <form
      ref={ref}
      action={formAction}
      className={`flex flex-col gap-3 ${className}`}
      onSubmit={(e) => {
        if (confirm && !window.confirm(confirm)) e.preventDefault();
      }}
    >
      {children}
      <div className="flex flex-wrap items-center gap-3">
        <button className={submitClass} disabled={pending}>
          {pending ? "Working…" : submit}
        </button>
        {state.error && <span className="text-sm font-semibold text-adobe">{state.error}</span>}
        {state.ok && <span className="text-sm font-semibold text-green">{state.ok}</span>}
      </div>
      {state.text && <TextPreview text={state.text} sms={state.sms} />}
    </form>
  );
}

// After completing a job or making an invoice: show the text and a button to send it from the phone.
export function TextPreview({ text, sms }: { text: string; sms?: string }) {
  return (
    <div className="rounded-lg border border-sage bg-green-tint p-3 text-sm">
      <div className="eyebrow mb-1">Text for the customer</div>
      <p className="whitespace-pre-line">{text}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {sms && (
          <a className="btn-go" href={sms}>
            Text it from my phone
          </a>
        )}
        <button type="button" className="btn-ghost" onClick={() => navigator.clipboard.writeText(text)}>
          Copy
        </button>
      </div>
    </div>
  );
}
