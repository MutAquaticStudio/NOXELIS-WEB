import { Grain } from "./Grain";

export function AtmosphereFX() {
  return (
    <>
      <div className="fx-vignette" aria-hidden="true"></div>
      <div className="fx-grain" aria-hidden="true"></div>
      <div className="fx-scanline" aria-hidden="true"></div>
      <Grain />
    </>
  );
}
