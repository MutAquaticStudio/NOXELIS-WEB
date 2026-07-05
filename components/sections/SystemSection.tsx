export function SystemSection() {
  return (
    <section className="section" id="system">
      <div className="section-head reveal">
        <span className="sec-idx">01</span>
        <h2 className="sec-title">THE SYSTEM</h2>
        <span className="sec-sub">DOCTRINE // SKIN INTERFACE</span>
      </div>

      <div className="statements">
        <p className="statement reveal">
          Skin is not a surface. <em>It is a system.</em>
        </p>
        <p className="statement reveal" style={{ transitionDelay: ".08s" }}>
          Formula is not fixed. <em>It moves.</em>
        </p>
        <p className="statement reveal" style={{ transitionDelay: ".16s" }}>
          Scent is engineered — <em>then transformed by the body.</em>
        </p>
      </div>

      <p className="sys-copy reveal">
        Every NØXELIS formula is written as a system, not a picture. We calibrate
        molecules for behavior — volatility curves, skin-binding, temperature
        drift — then release the formula to the one variable we cannot control:
        you.
      </p>

      <svg
        className="sys-diagram reveal"
        viewBox="0 0 720 120"
        aria-label="Molecule to intent to impact"
      >
        <line className="flow" x1="120" y1="50" x2="330" y2="50" />
        <line
          className="flow"
          x1="390"
          y1="50"
          x2="600"
          y2="50"
          style={{ animationDelay: "-2s" }}
        />
        <circle className="node" cx="90" cy="50" r="19" />
        <circle
          className="node-ring"
          cx="90"
          cy="50"
          r="27"
          style={{ transformBox: "fill-box", transformOrigin: "center" }}
        />
        <circle className="node" cx="360" cy="50" r="19" />
        <circle
          className="node-ring"
          cx="360"
          cy="50"
          r="27"
          style={{
            transformBox: "fill-box",
            transformOrigin: "center",
            animationDirection: "reverse",
          }}
        />
        <circle className="node" cx="630" cy="50" r="19" />
        <circle
          className="node-ring"
          cx="630"
          cy="50"
          r="27"
          style={{ transformBox: "fill-box", transformOrigin: "center" }}
        />
        <circle cx="90" cy="50" r="2.5" fill="#fff" opacity=".85" />
        <circle cx="360" cy="50" r="2.5" fill="#fff" opacity=".85" />
        <circle cx="630" cy="50" r="2.5" fill="#fff" opacity=".85" />
        <text x="90" y="105" textAnchor="middle">
          MOLECULE
        </text>
        <text x="360" y="105" textAnchor="middle">
          INTENT
        </text>
        <text x="630" y="105" textAnchor="middle">
          IMPACT
        </text>
      </svg>

      <div className="sys-stats reveal">
        <div className="stat">
          <b>87</b>
          <span>RAW MATERIALS INDEXED</span>
        </div>
        <div className="stat">
          <b>03</b>
          <span>ACTIVE SPECIMENS</span>
        </div>
        <div className="stat">
          <b>∞</b>
          <span>SKIN VARIABLES</span>
        </div>
      </div>
    </section>
  );
}
