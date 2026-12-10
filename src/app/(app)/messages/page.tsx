import { requireShop } from "@/lib/context";
import { createClient } from "@/lib/supabase/server";
import { PageHead, Empty } from "@/components/ui";
import { ActionForm } from "@/components/action-form";
import { sendSupport } from "@/lib/actions/support";
import { pick, whenLang } from "@/lib/i18n";

export const metadata = { title: "Messages" };

export default async function Messages() {
  const { profile, userId, shop } = await requireShop();
  const lang = profile.language;
  const supabase = await createClient();
  const { data: msgs } = await supabase
    .from("support_messages")
    .select("id, from_admin, body, created_at")
    .eq("user_id", userId)
    .order("created_at");
  await supabase.rpc("mark_support_read");

  const T = pick(lang, {
    en: {
      eyebrow: "Talk to Topknot", title: "Messages",
      intro: "Questions, ideas, something broken? This goes straight to Richard, who builds Topknot. He answers here.",
      demo: "You're in a demo shop. Leave an email or phone number in your message if you want an answer after the demo closes.",
      empty: "No messages yet. Say hi.", you: "You", richard: "Richard · Topknot",
      label: "Your message", send: "Send",
    },
    es: {
      eyebrow: "Habla con Topknot", title: "Mensajes",
      intro: "¿Preguntas, ideas o algo que no funciona? Esto le llega directo a Richard, quien hace Topknot. Él contesta aquí.",
      demo: "Estás en un negocio de demostración. Deja tu correo o teléfono en el mensaje si quieres respuesta después de que cierre la demo.",
      empty: "Todavía no hay mensajes. Saluda.", you: "Tú", richard: "Richard · Topknot",
      label: "Tu mensaje", send: "Enviar",
    },
  });

  return (
    <>
      <PageHead title={T.title} eyebrow={T.eyebrow} />
      <section className="card max-w-2xl">
        <p className="mb-2">{T.intro}</p>
        {shop.is_demo && <p className="muted mb-3">{T.demo}</p>}
        {(msgs ?? []).length === 0 ? (
          <Empty>{T.empty}</Empty>
        ) : (
          <ul className="mb-4 flex flex-col gap-2">
            {(msgs ?? []).map((m) => (
              <li
                key={m.id}
                className={`max-w-[85%] rounded-lg p-3 text-sm ${m.from_admin ? "self-start border border-sage bg-green-tint" : "self-end bg-sand"}`}
              >
                <div className="eyebrow mb-1">{m.from_admin ? T.richard : T.you} · {whenLang(lang, m.created_at, shop.time_zone)}</div>
                <p className="whitespace-pre-line">{m.body}</p>
              </li>
            ))}
          </ul>
        )}
        <ActionForm action={sendSupport} submit={T.send} resetOnOk>
          <input type="hidden" name="lang" value={lang} />
          <label>
            <span className="label">{T.label}</span>
            <textarea className="input min-h-28" name="body" maxLength={2000} required />
          </label>
        </ActionForm>
      </section>
    </>
  );
}
