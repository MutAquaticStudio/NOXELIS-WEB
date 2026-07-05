import { GaugeO } from "./GaugeO";
import { TechnicalAnnotations } from "./TechnicalAnnotations";
import { CornerBrackets } from "./CornerBrackets";

export function Hero() {
  return (
    <section className="hero" aria-label="NØXELIS PARFUMS">
      <TechnicalAnnotations />

      <div className="hero-rule l" aria-hidden="true">
        <b></b>
      </div>
      <div className="hero-rule r" aria-hidden="true">
        <b></b>
      </div>

      <h1 className="logo" aria-label="NØXELIS PARFUMS">
        <span className="logo-line1" aria-hidden="true">
          N<GaugeO />XELIS
        </span>
        <span className="logo-line2" aria-hidden="true">
          PARFUMS
        </span>
      </h1>
      <div className="logo-divider" aria-hidden="true">
        <b></b>
      </div>
      <p className="tagline">Scent, Engineered.</p>

      <div className="hero-cta">
        <a className="btn solid" href="#collection">
          <CornerBrackets />
          EXPLORE COLLECTION
        </a>
        <a className="btn" href="#system">
          <CornerBrackets />
          ENTER THE SYSTEM
        </a>
      </div>

      <div className="scroll-cue" aria-hidden="true">
        <span>SCROLL</span>
        <i></i>
      </div>
    </section>
  );
}
