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
  workingLabel?: string;
  textLabels?: { title: string; sms: string; copy: string };
};

// A form that runs a server action and shows its error or "done" message right under it.
export function ActionForm({ action, children, submit = "Save", submitClass = "btn-main", className = "", resetOnOk, confirm, workingLabel = "Working…", textLabels }: Props) {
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
          {pending ? workingLabel : submit}
        </button>
        {state.error && <span className="text-sm font-semibold text-adobe">{state.error}</span>}
        {state.ok && <span className="text-sm font-semibold text-green">{state.ok}</span>}
      </div>
      {state.text && <TextPreview text={state.text} sms={state.sms} labels={textLabels} />}
    </form>
  );
}

// After completing a job or making an invoice: show the text and a button to send it from the phone.
export function TextPreview({ text, sms, labels }: { text: string; sms?: string; labels?: { title: string; sms: string; copy: string } }) {
  const l = labels ?? { title: "Text for the customer", sms: "Text it from my phone", copy: "Copy" };
  return (
    <div className="rounded-lg border border-sage bg-green-tint p-3 text-sm">
      <div className="eyebrow mb-1">{l.title}</div>
      <p className="whitespace-pre-line">{text}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {sms && (
          <a className="btn-go" href={sms}>
            {l.sms}
          </a>
        )}
        <button type="button" className="btn-ghost" onClick={() => navigator.clipboard.writeText(text)}>
          {l.copy}
        </button>
      </div>
    </div>
  );
}
