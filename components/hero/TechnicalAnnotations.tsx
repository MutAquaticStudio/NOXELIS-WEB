import { CoordTicker } from "./CoordTicker";

export function TechnicalAnnotations() {
  return (
    <>
      <div className="anno tl flick">+ OLFACTIVE SYSTEM</div>
      <div className="anno tr">
        <CoordTicker />
        <br />
        <span className="flick">+ FORMULA IN MOTION</span>
      </div>
      <div className="anno ml">
        + SKIN AS SYSTEM
        <br />
        SCENT IN MOTION
        <br />
        <span className="flick">+ NOT FIXED +</span>
      </div>
      <div className="anno mr">
        ENGINEERED
        <br />
        IDENTITY
        <br />
        TRANSFORMATION +
      </div>
      <div className="anno bl flick">+ PRECISION / CRAFT / EVOLUTION</div>
      <div className="anno br flick">+ MOLECULE / INTENT / IMPACT</div>
    </>
  );
}
