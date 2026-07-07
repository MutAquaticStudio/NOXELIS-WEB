import { AccountLoginForm } from "@/components/account/AccountLoginForm";

export default async function AccountLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ expired?: string }>;
}) {
  const sp = await searchParams;

  return (
    <section className="section" id="account-login">
      <div className="section-head reveal">
        <span className="sec-idx">04</span>
        <h2 className="sec-title">ACCOUNT ACCESS</h2>
        <span className="sec-sub">SIGN-IN LINK // NO PASSWORD</span>
      </div>
      <div className="reveal in" style={{ maxWidth: "48ch" }}>
        <AccountLoginForm expired={sp.expired === "1"} />
      </div>
    </section>
  );
}
