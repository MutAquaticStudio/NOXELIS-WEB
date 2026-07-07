"use client";

import { useState } from "react";

export function RevealSender({ senderName }: { senderName: string }) {
  const [revealed, setRevealed] = useState(false);

  if (revealed) {
    return <div className="bespoke-prefill-note">FROM — {senderName.toUpperCase()}</div>;
  }
  return (
    <button type="button" className="btn solid" onClick={() => setRevealed(true)}>
      REVEAL SENDER
    </button>
  );
}
