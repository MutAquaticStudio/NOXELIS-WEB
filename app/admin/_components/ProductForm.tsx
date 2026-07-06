"use client";

import { useActionState, useState } from "react";
import type { Product } from "@/lib/products";
import type { FormState } from "../_actions/products";

type EvoPhase = Product["evolution"][number];
type ChangelogEntry = Product["changelog"][number];

const EMPTY_PHASE: EvoPhase = { t: "", phase: "", d: "", mix: [0, 0, 0] };
const EMPTY_CHANGELOG_ENTRY: ChangelogEntry = { version: "", date: "", note: "" };

export function ProductForm({
  mode,
  action,
  initial,
}: {
  mode: "create" | "edit";
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  initial?: Product & { active?: boolean; sortOrder?: number };
}) {
  const [state, formAction, pending] = useActionState(action, {});
  const [evolution, setEvolution] = useState<EvoPhase[]>(
    initial?.evolution && initial.evolution.length ? initial.evolution : [EMPTY_PHASE]
  );

  const updatePhase = (i: number, patch: Partial<EvoPhase>) =>
    setEvolution((prev) => prev.map((p, idx) => (idx === i ? { ...p, ...patch } : p)));
  const updateMix = (i: number, mixIdx: 0 | 1 | 2, value: number) =>
    setEvolution((prev) =>
      prev.map((p, idx) => {
        if (idx !== i) return p;
        const mix: EvoPhase["mix"] = [...p.mix];
        mix[mixIdx] = value;
        return { ...p, mix };
      })
    );
  const addPhase = () => setEvolution((prev) => [...prev, { ...EMPTY_PHASE }]);
  const removePhase = (i: number) => setEvolution((prev) => prev.filter((_, idx) => idx !== i));

  const [changelog, setChangelog] = useState<ChangelogEntry[]>(initial?.changelog ?? []);
  const updateChangelogEntry = (i: number, patch: Partial<ChangelogEntry>) =>
    setChangelog((prev) => prev.map((c, idx) => (idx === i ? { ...c, ...patch } : c)));
  const addChangelogEntry = () => setChangelog((prev) => [{ ...EMPTY_CHANGELOG_ENTRY }, ...prev]);
  const removeChangelogEntry = (i: number) => setChangelog((prev) => prev.filter((_, idx) => idx !== i));

  return (
    <form action={formAction} className="admin-form">
      {state.error && <div className="admin-error">⚠ {state.error}</div>}
      <input type="hidden" name="evolution_json" value={JSON.stringify(evolution)} readOnly />
      <input type="hidden" name="changelog_json" value={JSON.stringify(changelog)} readOnly />

      <fieldset className="admin-fieldset">
        <span className="legend">IDENTITY</span>
        <div className="admin-grid">
          <div className="admin-field">
            <label>SPECIMEN ID (SLUG){mode === "edit" && " — locked after create"}</label>
            <input
              name="id"
              defaultValue={initial?.id}
              readOnly={mode === "edit"}
              required
              pattern="[a-z0-9-]+"
              placeholder="nx-o-04"
            />
          </div>
          <div className="admin-field">
            <label>CODE</label>
            <input name="code" defaultValue={initial?.code} required placeholder="NX-Ø-04" />
          </div>
          <div className="admin-field">
            <label>NAME</label>
            <input name="name" defaultValue={initial?.name} required placeholder="SPECIMEN NAME" />
          </div>
          <div className="admin-field">
            <label>BATCH</label>
            <input name="batch" defaultValue={initial?.batch} required placeholder="001" />
          </div>
        </div>
      </fieldset>

      <fieldset className="admin-fieldset">
        <span className="legend">MARKETING</span>
        <div className="admin-field">
          <label>TAGLINE</label>
          <input name="tagline" defaultValue={initial?.tagline} required />
        </div>
        <div className="admin-field">
          <label>STORY (wrap emphasis in &lt;em&gt;...&lt;/em&gt;)</label>
          <textarea name="story" defaultValue={initial?.story} rows={4} required />
        </div>
      </fieldset>

      <fieldset className="admin-fieldset">
        <span className="legend">COMMERCE</span>
        <div className="admin-grid">
          <div className="admin-field">
            <label>PRICE (WHOLE USD)</label>
            <input name="price" type="number" min={0} step={1} defaultValue={initial?.price} required />
          </div>
          <div className="admin-field">
            <label>CONCENTRATION</label>
            <input name="concentration" defaultValue={initial?.concentration} required placeholder="EAU DE PARFUM" />
          </div>
          <div className="admin-field">
            <label>VOLUME</label>
            <input name="volume" defaultValue={initial?.volume} required placeholder="30 ML" />
          </div>
        </div>
      </fieldset>

      <fieldset className="admin-fieldset">
        <span className="legend">PHOTO — optional, falls back to the generated flacon render</span>
        <input type="hidden" name="existing_image_url" value={initial?.imageUrl ?? ""} readOnly />
        {initial?.imageUrl && (
          <div className="admin-photo-current">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={initial.imageUrl} alt={`${initial.name} — current photo`} />
            <label className="admin-checkbox">
              <input type="checkbox" name="remove_image" /> REMOVE CURRENT PHOTO
            </label>
          </div>
        )}
        <div className="admin-field">
          <label>{initial?.imageUrl ? "REPLACE PHOTO" : "UPLOAD PHOTO"} (JPEG/PNG/WEBP, max 5MB)</label>
          <input type="file" name="image_file" accept="image/jpeg,image/png,image/webp" />
        </div>
      </fieldset>

      <fieldset className="admin-fieldset">
        <span className="legend">SENSORY PROFILE</span>
        <div className="admin-field">
          <label>ACCORD</label>
          <input name="accord" defaultValue={initial?.accord} required />
        </div>
        <div className="admin-grid">
          <div className="admin-field">
            <label>SKIN BEHAVIOR</label>
            <input name="behavior" defaultValue={initial?.behavior} required placeholder="SLOW BURN" />
          </div>
          <div className="admin-field">
            <label>BOTTLE VISUAL TYPE</label>
            <select name="visual_type" defaultValue={initial?.visual.type ?? "mineral"}>
              <option value="mineral">MINERAL</option>
              <option value="voltage">VOLTAGE</option>
              <option value="smoke">SMOKE</option>
            </select>
          </div>
          <div className="admin-field">
            <label>VISUAL LEVEL (0–1)</label>
            <input
              name="visual_level"
              type="number"
              min={0}
              max={1}
              step={0.01}
              defaultValue={initial?.visual.level ?? 0.6}
            />
          </div>
        </div>
        <div className="admin-grid">
          <div className="admin-field">
            <label>PROJECTION (0–1)</label>
            <input
              name="profile_projection"
              type="number"
              min={0}
              max={1}
              step={0.01}
              defaultValue={initial?.profile.projection}
            />
          </div>
          <div className="admin-field">
            <label>LONGEVITY (0–1)</label>
            <input
              name="profile_longevity"
              type="number"
              min={0}
              max={1}
              step={0.01}
              defaultValue={initial?.profile.longevity}
            />
          </div>
          <div className="admin-field">
            <label>VOLATILITY (0–1)</label>
            <input
              name="profile_volatility"
              type="number"
              min={0}
              max={1}
              step={0.01}
              defaultValue={initial?.profile.volatility}
            />
          </div>
          <div className="admin-field">
            <label>TEXTURE</label>
            <input name="profile_texture" defaultValue={initial?.profile.texture} placeholder="MINERAL / DENSE" />
          </div>
          <div className="admin-field">
            <label>TEMPERATURE</label>
            <input name="profile_temperature" defaultValue={initial?.profile.temperature} placeholder="COLD" />
          </div>
          <div className="admin-field">
            <label>MOOD</label>
            <input name="profile_mood" defaultValue={initial?.profile.mood} placeholder="SUBTERRANEAN" />
          </div>
        </div>
      </fieldset>

      <fieldset className="admin-fieldset">
        <span className="legend">NOTES (comma-separated)</span>
        <div className="admin-grid">
          <div className="admin-field">
            <label>TOP</label>
            <input name="notes_top" defaultValue={initial?.notes.top.join(", ")} required />
          </div>
          <div className="admin-field">
            <label>HEART</label>
            <input name="notes_heart" defaultValue={initial?.notes.heart.join(", ")} required />
          </div>
          <div className="admin-field">
            <label>BASE</label>
            <input name="notes_base" defaultValue={initial?.notes.base.join(", ")} required />
          </div>
        </div>
      </fieldset>

      <fieldset className="admin-fieldset">
        <span className="legend">MOLECULES (comma-separated)</span>
        <input name="molecules" defaultValue={initial?.molecules.join(", ")} className="admin-field" style={{ padding: 10 }} />
      </fieldset>

      <fieldset className="admin-fieldset">
        <span className="legend">SKIN EVOLUTION — add or remove phases freely</span>
        {evolution.map((p, i) => (
          <div className="admin-evo-row" key={i}>
            <div className="admin-grid">
              <div className="admin-field">
                <label>TIME (00:00)</label>
                <input value={p.t} onChange={(e) => updatePhase(i, { t: e.target.value })} required />
              </div>
              <div className="admin-field">
                <label>PHASE NAME</label>
                <input value={p.phase} onChange={(e) => updatePhase(i, { phase: e.target.value })} required />
              </div>
            </div>
            <div className="admin-field">
              <label>DESCRIPTION</label>
              <textarea value={p.d} onChange={(e) => updatePhase(i, { d: e.target.value })} rows={2} required />
            </div>
            <div className="admin-field">
              <label>MIX WEIGHT — TOP / HEART / BASE (0–1 each)</label>
              <div className="admin-mix-row">
                {(["TOP", "HEART", "BASE"] as const).map((label, mixIdx) => (
                  <input
                    key={label}
                    aria-label={label}
                    type="number"
                    min={0}
                    max={1}
                    step={0.01}
                    value={p.mix[mixIdx]}
                    onChange={(e) => updateMix(i, mixIdx as 0 | 1 | 2, Number(e.target.value))}
                  />
                ))}
              </div>
            </div>
            {evolution.length > 1 && (
              <button type="button" className="admin-remove" onClick={() => removePhase(i)}>
                REMOVE PHASE ×
              </button>
            )}
          </div>
        ))}
        <button type="button" className="admin-add" onClick={addPhase}>
          + ADD PHASE
        </button>
      </fieldset>

      <fieldset className="admin-fieldset">
        <span className="legend">FORMULA CHANGELOG — public reformulation history, published on the dossier when non-empty</span>
        {changelog.map((c, i) => (
          <div className="admin-evo-row" key={i}>
            <div className="admin-grid">
              <div className="admin-field">
                <label>VERSION (e.g. v1.2)</label>
                <input value={c.version} onChange={(e) => updateChangelogEntry(i, { version: e.target.value })} required />
              </div>
              <div className="admin-field">
                <label>DATE (e.g. 2026-04)</label>
                <input value={c.date} onChange={(e) => updateChangelogEntry(i, { date: e.target.value })} required />
              </div>
            </div>
            <div className="admin-field">
              <label>WHAT CHANGED, AND WHY</label>
              <textarea
                value={c.note}
                onChange={(e) => updateChangelogEntry(i, { note: e.target.value })}
                rows={2}
                required
              />
            </div>
            <button type="button" className="admin-remove" onClick={() => removeChangelogEntry(i)}>
              REMOVE ENTRY ×
            </button>
          </div>
        ))}
        <button type="button" className="admin-add" onClick={addChangelogEntry}>
          + ADD CHANGELOG ENTRY
        </button>
      </fieldset>

      <fieldset className="admin-fieldset">
        <span className="legend">DISPLAY</span>
        <div className="admin-grid">
          <div className="admin-field">
            <label>SORT ORDER</label>
            <input name="sort_order" type="number" defaultValue={initial?.sortOrder ?? 0} />
          </div>
        </div>
      </fieldset>

      <button type="submit" className="admin-submit" disabled={pending}>
        {pending ? "SAVING…" : mode === "create" ? "CREATE SPECIMEN" : "SAVE CHANGES"}
      </button>
    </form>
  );
}
