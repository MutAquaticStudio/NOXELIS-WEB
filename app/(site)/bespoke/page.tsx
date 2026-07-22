import type { Metadata } from "next";
import { BespokeRequestForm } from "@/components/bespoke/BespokeRequestForm";

export const metadata: Metadata = {
  title: "BESPOKE REQUEST — NØXELIS PARFUMS",
  description: "Log an initial brief for a private NØXELIS commission.",
};

type BespokeSearch = { notice?: string };

export default async function BespokePage({ searchParams }: { searchParams: Promise<BespokeSearch> }) {
  const params = await searchParams;
  const received = params.notice === "REQUEST_RECEIVED";

  return (
    <section className="section bespoke-page" aria-label="Bespoke request">
      <div className="section-head reveal">
        <span className="sec-idx">06</span>
        <h1 className="sec-title">BESPOKE</h1>
        <span className="sec-sub">PRIVATE COMMISSION // INITIAL INTAKE</span>
      </div>

      <div className="bespoke-layout">
        <div className="bespoke-intro reveal">
          <p className="bespoke-lead">A private commission begins with an initial brief.</p>
          <p>
            Log the intended context, material direction, and target timing. Each request enters review before a
            commission is confirmed.
          </p>
          <div className="bespoke-readout" aria-label="Bespoke request protocol">
            <div><span>INPUT</span><b>INITIAL BRIEF</b></div>
            <div><span>STATE</span><b>REVIEW REQUIRED</b></div>
            <div><span>OUTPUT</span><b>PRIVATE COMMISSION</b></div>
          </div>
        </div>

        <div className="bespoke-panel reveal">
          {received ? (
            <div className="bespoke-confirmation" role="status">
              <span>REQUEST STATUS</span>
              <h2>REQUEST LOGGED</h2>
              <p>YOUR INITIAL BRIEF HAS ENTERED THE BESPOKE REVIEW QUEUE.</p>
            </div>
          ) : (
            <BespokeRequestForm />
          )}
        </div>
      </div>
    </section>
  );
}
