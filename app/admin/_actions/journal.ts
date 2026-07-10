"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { hasAdminAccess } from "@/lib/admin-access";
import {
  createEntry,
  updateEntry,
  setEntryPublished,
  type JournalInput,
} from "@/lib/journal-db";

export type JournalFormState = { error?: string };

const FORBIDDEN: JournalFormState = { error: "FORBIDDEN — NØXELIS ACCESS REQUIRED" };

function parseForm(formData: FormData): JournalInput {
  return {
    title: String(formData.get("title") ?? "").trim(),
    dek: String(formData.get("dek") ?? "").trim() || undefined,
    body: String(formData.get("body") ?? "").trim(),
    date: String(formData.get("date") ?? "").trim(),
  };
}

function validate(e: JournalInput): string | null {
  if (!e.title) return "TITLE REQUIRED";
  if (!e.body) return "BODY REQUIRED";
  if (!e.date) return "DATE REQUIRED";
  return null;
}

export async function createEntryAction(_prev: JournalFormState, formData: FormData): Promise<JournalFormState> {
  if (!(await hasAdminAccess())) return FORBIDDEN;
  const id = String(formData.get("id") ?? "").trim();
  if (!/^[a-z0-9-]+$/.test(id)) return { error: "SLUG MUST BE LOWERCASE LETTERS/NUMBERS/HYPHENS" };

  const input = parseForm(formData);
  const err = validate(input);
  if (err) return { error: err };

  await createEntry(id, input);
  redirect("/admin/journal");
}

export async function updateEntryAction(
  id: string,
  _prev: JournalFormState,
  formData: FormData
): Promise<JournalFormState> {
  if (!(await hasAdminAccess())) return FORBIDDEN;
  const input = parseForm(formData);
  const err = validate(input);
  if (err) return { error: err };

  await updateEntry(id, input);
  redirect("/admin/journal");
}

export async function togglePublishedAction(id: string, published: boolean) {
  if (!(await hasAdminAccess())) return;
  await setEntryPublished(id, published);
  revalidatePath("/admin/journal");
  revalidatePath("/archive");
  revalidatePath(`/archive/${id}`);
}
