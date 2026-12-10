"use client";

import { useEffect, useMemo, useState } from "react";

type Section = "projects" | "services" | "experiences" | "testimonials";
type CmsRecord = { id: number; [key: string]: unknown };
type Records = Record<Section, CmsRecord[]>;
type FormState = Record<string, string>;

const sections: { key: Section; label: string; singular: string }[] = [
  { key: "projects", label: "Projects", singular: "Project" },
  { key: "services", label: "Services", singular: "Service" },
  { key: "experiences", label: "Experience", singular: "Experience" },
  { key: "testimonials", label: "Testimonials", singular: "Testimonial" },
];

const emptyRecords: Records = {
  projects: [],
  services: [],
  experiences: [],
  testimonials: [],
};

const emptyForm: Record<Section, FormState> = {
  projects: {
    title: "", category: "", description: "", tech: "", icon: "",
    androidUrl: "", iosUrl: "", featured: "true",
  },
  services: { title: "", items: "" },
  experiences: { role: "", company: "", period: "", points: "" },
  testimonials: { quote: "", author: "", role: "", avatar: "" },
};

const arrayFields: Record<Section, string[]> = {
  projects: ["tech"],
  services: ["items"],
  experiences: ["points"],
  testimonials: [],
};

function displayValue(item: CmsRecord, field: string) {
  const value = item[field];
  return Array.isArray(value) ? value.join(", ") : String(value ?? "—");
}

export default function AdminDashboard() {
  const [active, setActive] = useState<Section>("projects");
  const [records, setRecords] = useState<Records>(emptyRecords);
  const [form, setForm] = useState<FormState>(emptyForm.projects);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const currentSection = useMemo(
    () => sections.find((section) => section.key === active)!,
    [active],
  );

  async function loadRecords() {
    setLoading(true);
    setError("");

    try {
      const responses = await Promise.all(
        sections.map((section) => fetch(`/api/${section.key}`)),
      );

      if (responses.some((response) => !response.ok)) {
        throw new Error("Unable to load dashboard data");
      }

      const data = await Promise.all(responses.map((response) => response.json()));
      setRecords({
        projects: data[0],
        services: data[1],
        experiences: data[2],
        testimonials: data[3],
      });
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load data");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadRecords();
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  function chooseSection(section: Section) {
    setActive(section);
    setEditingId(null);
    setForm({ ...emptyForm[section] });
    setMessage("");
    setError("");
  }

  function editRecord(item: CmsRecord) {
    const nextForm = { ...emptyForm[active] };

    for (const field of Object.keys(nextForm)) {
      const value = item[field];
      nextForm[field] = Array.isArray(value)
        ? value.join(", ")
        : String(value ?? "");
    }

    setEditingId(item.id);
    setForm(nextForm);
    setMessage("");
    setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function resetForm() {
    setEditingId(null);
    setForm({ ...emptyForm[active] });
    setError("");
    setMessage("");
  }

  async function saveRecord(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");

    const payload: Record<string, unknown> = { ...form };

    for (const field of arrayFields[active]) {
      payload[field] = form[field]
        .split(",")
        .map((value) => value.trim())
        .filter(Boolean);
    }

    if (active === "projects") {
      payload.featured = form.featured === "true";
      payload.androidUrl = form.androidUrl || null;
      payload.iosUrl = form.iosUrl || null;
    }

    if (editingId !== null) payload.id = editingId;

    try {
      const response = await fetch(`/api/${active}`, {
        method: editingId === null ? "POST" : "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Unable to save record");
      }

      await loadRecords();
      resetForm();
      setMessage(`${currentSection.singular} ${editingId === null ? "created" : "updated"}.`);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Unable to save record");
    } finally {
      setSaving(false);
    }
  }

  async function deleteRecord(id: number) {
    if (!window.confirm(`Delete this ${currentSection.singular.toLowerCase()}?`)) return;

    setError("");
    setMessage("");

    const options: RequestInit = { method: "DELETE" };
    let url = `/api/${active}`;

    if (active === "services") {
      options.headers = { "Content-Type": "application/json" };
      options.body = JSON.stringify({ id });
    } else {
      url += `?id=${id}`;
    }

    try {
      const response = await fetch(url, options);
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to delete record");

      await loadRecords();
      setMessage(`${currentSection.singular} deleted.`);
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Unable to delete record");
    }
  }

  return (
    <main className="min-h-screen bg-zinc-100 text-zinc-900">
      <div className="mx-auto flex min-h-screen max-w-7xl">
        <aside className="hidden w-64 shrink-0 bg-zinc-950 p-6 text-white md:block">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-zinc-400">Portfolio CMS</p>
          <h1 className="mt-3 text-2xl font-bold">Admin</h1>
          <nav className="mt-12 space-y-2 text-sm">
            {sections.map((section) => (
              <button
                key={section.key}
                onClick={() => chooseSection(section.key)}
                className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left transition ${active === section.key ? "bg-white/10 text-white" : "text-zinc-400 hover:bg-white/5 hover:text-white"}`}
              >
                {section.label}
                <span className="text-xs text-zinc-500">{records[section.key].length}</span>
              </button>
            ))}
          </nav>
        </aside>

        <section className="w-full p-5 sm:p-10">
          <header className="flex flex-col gap-4 border-b border-zinc-200 pb-8 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-sm font-medium text-zinc-500">Portfolio CMS</p>
              <h2 className="mt-1 text-3xl font-bold tracking-tight">{currentSection.label}</h2>
              <p className="mt-2 text-sm text-zinc-500">Create, update, and remove your portfolio content.</p>
            </div>
            <button onClick={resetForm} className="rounded-lg bg-zinc-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-zinc-700">
              New {currentSection.singular}
            </button>
          </header>

          <div className="mt-5 flex gap-2 overflow-x-auto md:hidden">
            {sections.map((section) => (
              <button key={section.key} onClick={() => chooseSection(section.key)} className={`whitespace-nowrap rounded-full px-4 py-2 text-sm ${active === section.key ? "bg-zinc-900 text-white" : "bg-white text-zinc-600"}`}>
                {section.label}
              </button>
            ))}
          </div>

          {error && <p className="mt-6 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
          {message && <p className="mt-6 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{message}</p>}

          <form onSubmit={saveRecord} className="mt-8 rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold">{editingId === null ? `Add ${currentSection.singular}` : `Edit ${currentSection.singular}`}</h3>
                <p className="mt-1 text-sm text-zinc-500">Separate list values with commas.</p>
              </div>
              {editingId !== null && <button type="button" onClick={resetForm} className="text-sm text-zinc-500 hover:text-zinc-900">Cancel edit</button>}
            </div>

            <div className="mt-6 grid gap-4 md:grid-cols-2">
              {Object.keys(form).map((field) => {
                const isLong = ["description", "quote", "items", "points", "tech"].includes(field);
                const label = field.replace(/([A-Z])/g, " $1").replace(/^./, (char) => char.toUpperCase());

                return (
                  <label key={field} className={`block space-y-2 ${isLong ? "md:col-span-2" : ""}`}>
                    <span className="text-sm font-medium text-zinc-700">{label}</span>
                    {field === "featured" ? (
                      <select value={form[field]} onChange={(event) => setForm({ ...form, [field]: event.target.value })} className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2.5">
                        <option value="true">Featured</option>
                        <option value="false">Hidden</option>
                      </select>
                    ) : isLong ? (
                      <textarea value={form[field]} onChange={(event) => setForm({ ...form, [field]: event.target.value })} className="min-h-24 w-full rounded-lg border border-zinc-200 px-3 py-2.5 outline-none focus:border-zinc-900" required={!["androidUrl", "iosUrl", "avatar"].includes(field)} />
                    ) : (
                      <input type={field.toLowerCase().includes("url") ? "url" : "text"} value={form[field]} onChange={(event) => setForm({ ...form, [field]: event.target.value })} className="w-full rounded-lg border border-zinc-200 px-3 py-2.5 outline-none focus:border-zinc-900" required={!["androidUrl", "iosUrl", "avatar"].includes(field)} />
                    )}
                  </label>
                );
              })}
            </div>

            <button type="submit" disabled={saving} className="mt-6 rounded-lg bg-zinc-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-zinc-700 disabled:opacity-50">
              {saving ? "Saving..." : editingId === null ? `Create ${currentSection.singular}` : `Update ${currentSection.singular}`}
            </button>
          </form>

          <section className="mt-8 rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
            <h3 className="font-semibold">Existing {currentSection.label}</h3>
            {loading ? (
              <p className="mt-6 text-sm text-zinc-500">Loading content...</p>
            ) : records[active].length === 0 ? (
              <p className="mt-6 text-sm text-zinc-500">No records yet.</p>
            ) : (
              <div className="mt-5 space-y-3">
                {records[active].map((item) => (
                  <article key={item.id} className="flex flex-col gap-4 rounded-xl border border-zinc-100 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <h4 className="font-medium">{displayValue(item, active === "projects" ? "title" : active === "services" ? "title" : active === "experiences" ? "role" : "author")}</h4>
                      <p className="mt-1 truncate text-sm text-zinc-500">{displayValue(item, active === "testimonials" ? "quote" : active === "experiences" ? "company" : active === "projects" ? "category" : "items")}</p>
                    </div>
                    <div className="flex shrink-0 gap-2">
                      <button onClick={() => editRecord(item)} className="rounded-lg border border-zinc-200 px-3 py-2 text-sm hover:bg-zinc-50">Edit</button>
                      <button onClick={() => void deleteRecord(item.id)} className="rounded-lg border border-red-100 px-3 py-2 text-sm text-red-600 hover:bg-red-50">Delete</button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </section>
      </div>
    </main>
  );
}
