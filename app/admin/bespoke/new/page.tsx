import { BespokeForm } from "../../_components/BespokeForm";

export default function NewBespokePage() {
  return (
    <div className="admin-page">
      <p className="admin-kicker">PRIVATE INTAKE</p>
      <h1>NEW BESPOKE REQUEST</h1>
      <BespokeForm />
    </div>
  );
}
