import Link from "next/link";
import { redirect } from "next/navigation";
import { requireShop } from "@/lib/context";
import { createClient } from "@/lib/supabase/server";
import { PageHead, Empty } from "@/components/ui";
import { ActionForm } from "@/components/action-form";
import { adminReply, adminMessageDemos } from "@/lib/actions/support";
import { ACCESS_LABEL, PACK_LABEL, when } from "@/lib/labels";

export const metadata = { title: "Users" };

const SHOW = { all: "All", real: "Real shops", demo: "Demo shops", unread: "Unread" } as const;
type Show = keyof typeof SHOW;

export default async function AdminUsers({ searchParams }: PageProps<"/admin/users">) {
  const { profile } = await requireShop();
  if (!profile.is_admin) redirect("/dashboard");
  const sp = await searchParams;
  const show: Show = (typeof sp.show === "string" && sp.show in SHOW ? sp.show : "all") as Show;
  const openUser = typeof sp.user === "string" ? sp.user : null;

  const supabase = await createClient();
  const { data: all } = await supabase.rpc("admin_users");
  const users = (all ?? []).filter((u) =>
    show === "real" ? !u.is_demo : show === "demo" ? u.is_demo : show === "unread" ? u.unread > 0 : true,
  );

  let thread: { id: string; from_admin: boolean; body: string; created_at: string }[] = [];
  let openLabel = "";
  if (openUser) {
    const { data } = await supabase
      .from("support_messages")
      .select("id, from_admin, body, created_at, user_label, shop_label")
      .eq("user_id", openUser)
      .order("created_at");
    thread = data ?? [];
    const u = (all ?? []).find((x) => x.user_id === openUser);
    openLabel = u ? `${u.name || u.email} · ${u.shop_name ?? "no shop"}` : (data?.[0] ? `${data[0].user_label} · ${data[0].shop_label ?? ""} (login deleted)` : "");
    if (u && u.unread > 0) await supabase.rpc("admin_mark_read", { p_user: openUser });
  }
  const openExists = openUser ? (all ?? []).some((x) => x.user_id === openUser) : false;
  const demoCount = (all ?? []).filter((u) => u.is_demo && !u.removed).length;
  const isFake = (e: string | null) => !!e && e.endsWith("@example.com");

  return (
    <>
      <PageHead title="Users" eyebrow="Quail Trail only">
        <Link className="btn-ghost" href="/admin">← Admin</Link>
      </PageHead>

      {openUser && (
        <section className="card mb-5 max-w-2xl">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2>{openLabel || "Messages"}</h2>
            <Link className="link text-sm" href={`/admin/users?show=${show}`}>Close</Link>
          </div>
          {thread.length === 0 ? (
            <Empty>No messages with this login yet.</Empty>
          ) : (
            <ul className="mb-4 flex flex-col gap-2">
              {thread.map((m) => (
                <li key={m.id} className={`max-w-[85%] rounded-lg p-3 text-sm ${m.from_admin ? "self-end bg-sand" : "self-start border border-sage bg-green-tint"}`}>
                  <div className="eyebrow mb-1">{m.from_admin ? "You" : "Them"} · {when(m.created_at)}</div>
                  <p className="whitespace-pre-line">{m.body}</p>
                </li>
              ))}
            </ul>
          )}
          {openExists ? (
            <ActionForm action={adminReply} submit="Send" resetOnOk>
              <input type="hidden" name="user" value={openUser} />
              <label>
                <span className="label">Message (shows in their Messages page and as a banner in the app)</span>
                <textarea className="input min-h-24" name="body" maxLength={2000} required />
              </label>
            </ActionForm>
          ) : (
            <p className="muted">This login was deleted (demo shops close after 24 hours), so it can&apos;t get new messages.</p>
          )}
        </section>
      )}

      <section className="card mb-5 max-w-2xl">
        <h2 className="mb-2">Message every demo shop</h2>
        <p className="muted mb-3">
          {demoCount} demo {demoCount === 1 ? "login is" : "logins are"} open right now. Demo logins have no real email, so this
          shows up inside the app: a banner on every page and the thread on their Messages page.
        </p>
        <ActionForm action={adminMessageDemos} submit="Send to demo shops" resetOnOk confirm={`Send this to ${demoCount} demo logins?`}>
          <label>
            <span className="label">Message</span>
            <textarea className="input min-h-24" name="body" maxLength={2000} required placeholder="Hey, it's Richard. Thanks for trying Topknot. Anything you were looking for and didn't find?" />
          </label>
        </ActionForm>
      </section>

      <section className="card">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2>Every login, every shop</h2>
          <div className="flex flex-wrap gap-1">
            {(Object.keys(SHOW) as Show[]).map((k) => (
              <Link key={k} href={`/admin/users?show=${k}`}
                className={`rounded-lg px-3 py-1.5 text-sm font-semibold ${show === k ? "bg-green text-cream" : "bg-sand-light text-green"}`}>
                {SHOW[k]}
              </Link>
            ))}
          </div>
        </div>
        <p className="muted mb-2">{users.length} shown · {(all ?? []).length} total</p>
        {users.length === 0 ? (
          <Empty>Nobody here.</Empty>
        ) : (
          <ul>
            {users.map((u) => (
              <li key={u.user_id} className="flex flex-wrap items-start justify-between gap-2 border-b border-sand-dark py-3 last:border-b-0">
                <div className="min-w-0">
                  <b>{u.name || "No name"}</b>
                  {u.is_admin && <span className="ml-2 rounded bg-navy px-1.5 text-xs font-bold text-cream">ADMIN</span>}
                  {u.is_demo && <span className="ml-2 rounded bg-gold px-1.5 text-xs font-bold text-navy">DEMO</span>}
                  {u.removed && <span className="ml-2 rounded bg-adobe-tint px-1.5 text-xs font-bold text-adobe">REMOVED</span>}
                  {u.unread > 0 && <span className="ml-2 rounded bg-adobe px-1.5 text-xs font-bold text-cream">{u.unread} new</span>}
                  <div className="muted break-all">{isFake(u.email) ? "demo login (no real email)" : u.email}</div>
                  <div className="muted">
                    {u.shop_name ?? "no shop"} · {u.role} · {u.pack ? PACK_LABEL[u.pack] : ""}
                    {u.tier ? ` · ${u.tier === "pro" ? "Pro" : "Lite"}` : ""}
                    {u.access_status ? ` · ${ACCESS_LABEL[u.access_status]}` : ""}
                  </div>
                  <div className="text-xs text-ink/70">
                    Joined {when(u.created_at)} · last in {u.last_sign_in_at ? when(u.last_sign_in_at) : "never"}
                  </div>
                </div>
                {!u.is_admin && (
                  <Link className="btn-ghost min-h-9" href={`/admin/users?show=${show}&user=${u.user_id}`}>
                    {u.last_message_at ? "Messages" : "Message"}
                  </Link>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
