const ROWS = [
  { no: "001", title: "THE SKIN IS NOT NEUTRAL", kind: "FIELD NOTES", date: "26.05" },
  { no: "002", title: "COLD INCENSE: A CALIBRATION LOG", kind: "LAB", date: "26.06" },
  { no: "003", title: "ON VOLATILITY & MEMORY", kind: "ESSAY", date: "26.07" },
];

export function ArchiveSection() {
  return (
    <section className="section" id="archive">
      <div className="section-head reveal">
        <span className="sec-idx">04</span>
        <h2 className="sec-title">ARCHIVE</h2>
        <span className="sec-sub">TRANSMISSIONS // SOON</span>
      </div>
      <div className="reveal">
        {ROWS.map((r) => (
          <div className="arch-row" key={r.no}>
            <span className="no">{r.no}</span>
            <h4>{r.title}</h4>
            <span className="kind">{r.kind}</span>
            <span className="date">{r.date}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
