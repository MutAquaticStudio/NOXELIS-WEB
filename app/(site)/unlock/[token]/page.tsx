import { notFound } from "next/navigation";
import { getGiftByToken, resolveOrderLines } from "@/lib/orders-db";
import { RevealSender } from "@/components/account/RevealSender";

export default async function UnlockPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const gift = await getGiftByToken(token);
  if (!gift) notFound();

  const lines = await resolveOrderLines(gift.lines);

  return (
    <section className="section" id="unlock">
      <div className="section-head reveal">
        <span className="sec-idx">05</span>
        <h2 className="sec-title">TRANSMISSION RECEIVED</h2>
        <span className="sec-sub">{gift.createdAt}</span>
      </div>

      <div className="reveal in" style={{ maxWidth: "62ch" }}>
        <p style={{ color: "var(--muted)", fontSize: 13, letterSpacing: ".18em", marginBottom: 20 }}>
          {lines.map((l) => `${l.code} — ${l.name}`).join(", ")}
        </p>

        <div className="bespoke-done">
          <p style={{ whiteSpace: "pre-wrap", fontSize: 15, lineHeight: 1.7 }}>{gift.message}</p>
        </div>

        <div style={{ marginTop: 28 }}>
          <RevealSender senderName={gift.senderName} />
        </div>
      </div>
    </section>
  );
}
