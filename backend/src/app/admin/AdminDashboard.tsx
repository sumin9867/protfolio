"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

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
    title: "",
    category: "",
    description: "",
    tech: "",
    icon: "",
    androidUrl: "",
    iosUrl: "",
    featured: "true",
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
  const router = useRouter();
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

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin");
    router.refresh();
  }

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

      const data = await Promise.all(
        responses.map((response) => response.json()),
      );
      setRecords({
        projects: data[0],
        services: data[1],
        experiences: data[2],
        testimonials: data[3],
      });
    } catch (loadError) {
      setError(
        loadError instanceof Error ? loadError.message : "Unable to load data",
      );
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
      setMessage(
        `${currentSection.singular} ${editingId === null ? "created" : "updated"}.`,
      );
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Unable to save record",
      );
    } finally {
      setSaving(false);
    }
  }

  async function deleteRecord(id: number) {
    if (
      !window.confirm(`Delete this ${currentSection.singular.toLowerCase()}?`)
    )
      return;

    setError("");
    setMessage("");

    try {
      const response = await fetch(`/api/${active}?id=${id}`, {
        method: "DELETE",
      });
      const data = await response.json();
      if (!response.ok)
        throw new Error(data.error || "Unable to delete record");

      await loadRecords();
      setMessage(`${currentSection.singular} deleted.`);
    } catch (deleteError) {
      setError(
        deleteError instanceof Error
          ? deleteError.message
          : "Unable to delete record",
      );
    }
  }

  const titleField =
    active === "experiences"
      ? "role"
      : active === "testimonials"
        ? "author"
        : "title";
  const subtitleField =
    active === "testimonials"
      ? "quote"
      : active === "experiences"
        ? "company"
        : active === "projects"
          ? "category"
          : "items";
  const inputClass =
    "w-full rounded-lg border border-zinc-200 bg-white px-3 py-2.5 text-base outline-none focus:border-zinc-900 sm:text-sm";

  return (
    <main className="min-h-screen w-full bg-zinc-100 text-zinc-900 md:flex">
      {/* Desktop sidebar: pinned to the left edge, stays put while the content scrolls */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col bg-zinc-950 p-6 text-white md:flex">
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-zinc-400">
          Portfolio CMS
        </p>
        <h1 className="mt-3 text-2xl font-bold">Admin</h1>
        <nav className="mt-12 space-y-2 text-sm">
          {sections.map((section) => (
            <button
              key={section.key}
              onClick={() => chooseSection(section.key)}
              className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left transition ${active === section.key ? "bg-white/10 text-white" : "text-zinc-400 hover:bg-white/5 hover:text-white"}`}
            >
              {section.label}
              <span className="text-xs text-zinc-500">
                {records[section.key].length}
              </span>
            </button>
          ))}
        </nav>

        <button
          onClick={() => void logout()}
          className="mt-auto rounded-lg px-3 py-2.5 text-left text-sm text-zinc-400 transition hover:bg-white/5 hover:text-white"
        >
          Log out
        </button>
      </aside>

      {/* Mobile top bar: replaces the sidebar on small screens */}
      <div className="sticky top-0 z-10 bg-zinc-950 text-white md:hidden">
        <div className="flex items-baseline gap-3 px-4 pt-4">
          <h1 className="text-lg font-bold">Admin</h1>
          <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-zinc-400">
            Portfolio CMS
          </p>

          <button
            onClick={() => void logout()}
            className="ml-auto text-sm text-zinc-400 hover:text-white"
          >
            Log out
          </button>
        </div>
        <nav className="flex gap-2 overflow-x-auto px-4 py-3">
          {sections.map((section) => (
            <button
              key={section.key}
              onClick={() => chooseSection(section.key)}
              className={`flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-4 py-2 text-sm transition ${active === section.key ? "bg-white text-zinc-900" : "bg-white/10 text-zinc-300"}`}
            >
              {section.label}
              <span
                className={`text-xs ${active === section.key ? "text-zinc-500" : "text-zinc-400"}`}
              >
                {records[section.key].length}
              </span>
            </button>
          ))}
        </nav>
      </div>

      <section className="min-w-0 flex-1">
        <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-8 sm:py-10">
          <header className="flex flex-col gap-4 border-b border-zinc-200 pb-6 sm:flex-row sm:items-end sm:justify-between sm:pb-8">
            <div>
              <p className="hidden text-sm font-medium text-zinc-500 md:block">
                Portfolio CMS
              </p>
              <h2 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
                {currentSection.label}
              </h2>
              <p className="mt-2 text-sm text-zinc-500">
                Create, update, and remove your portfolio content.
              </p>
            </div>
            <button
              onClick={resetForm}
              className="w-full rounded-lg bg-zinc-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-zinc-700 sm:w-auto"
            >
              New {currentSection.singular}
            </button>
          </header>

          {error && (
            <p className="mt-6 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </p>
          )}
          {message && (
            <p className="mt-6 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
              {message}
            </p>
          )}

          <form
            onSubmit={saveRecord}
            className="mt-6 rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm sm:mt-8 sm:p-6"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="font-semibold">
                  {editingId === null
                    ? `Add ${currentSection.singular}`
                    : `Edit ${currentSection.singular}`}
                </h3>
                <p className="mt-1 text-sm text-zinc-500">
                  Separate list values with commas.
                </p>
              </div>
              {editingId !== null && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="shrink-0 text-sm text-zinc-500 hover:text-zinc-900"
                >
                  Cancel edit
                </button>
              )}
            </div>

            <div className="mt-6 grid gap-4 md:grid-cols-2">
              {Object.keys(form).map((field) => {
                const isLong = [
                  "description",
                  "quote",
                  "items",
                  "points",
                  "tech",
                ].includes(field);
                const label = field
                  .replace(/([A-Z])/g, " $1")
                  .replace(/^./, (char) => char.toUpperCase());
                const required = !["androidUrl", "iosUrl", "avatar"].includes(
                  field,
                );

                return (
                  <label
                    key={field}
                    className={`block space-y-2 ${isLong ? "md:col-span-2" : ""}`}
                  >
                    <span className="text-sm font-medium text-zinc-700">
                      {label}
                    </span>
                    {field === "featured" ? (
                      <select
                        value={form[field]}
                        onChange={(event) =>
                          setForm({ ...form, [field]: event.target.value })
                        }
                        className={inputClass}
                      >
                        <option value="true">Featured</option>
                        <option value="false">Hidden</option>
                      </select>
                    ) : isLong ? (
                      <textarea
                        value={form[field]}
                        onChange={(event) =>
                          setForm({ ...form, [field]: event.target.value })
                        }
                        className={`min-h-24 ${inputClass}`}
                        required={required}
                      />
                    ) : (
                      <input
                        type={
                          field.toLowerCase().includes("url") ? "url" : "text"
                        }
                        value={form[field]}
                        onChange={(event) =>
                          setForm({ ...form, [field]: event.target.value })
                        }
                        className={inputClass}
                        required={required}
                      />
                    )}
                  </label>
                );
              })}
            </div>

            <button
              type="submit"
              disabled={saving}
              className="mt-6 w-full rounded-lg bg-zinc-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-zinc-700 disabled:opacity-50 sm:w-auto"
            >
              {saving
                ? "Saving..."
                : editingId === null
                  ? `Create ${currentSection.singular}`
                  : `Update ${currentSection.singular}`}
            </button>
          </form>

          <section className="mt-6 rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm sm:mt-8 sm:p-6">
            <h3 className="font-semibold">Existing {currentSection.label}</h3>
            {loading ? (
              <p className="mt-6 text-sm text-zinc-500">Loading content...</p>
            ) : records[active].length === 0 ? (
              <p className="mt-6 text-sm text-zinc-500">No records yet.</p>
            ) : (
              <div className="mt-5 space-y-3">
                {records[active].map((item) => (
                  <article
                    key={item.id}
                    className="flex flex-col gap-3 rounded-xl border border-zinc-100 p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <h4 className="font-medium">
                        {displayValue(item, titleField)}
                      </h4>
                      <p className="mt-1 truncate text-sm text-zinc-500">
                        {displayValue(item, subtitleField)}
                      </p>
                    </div>
                    <div className="flex shrink-0 gap-2">
                      <button
                        onClick={() => editRecord(item)}
                        className="flex-1 rounded-lg border border-zinc-200 px-3 py-2 text-sm hover:bg-zinc-50 sm:flex-none"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => void deleteRecord(item.id)}
                        className="flex-1 rounded-lg border border-red-100 px-3 py-2 text-sm text-red-600 hover:bg-red-50 sm:flex-none"
                      >
                        Delete
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      </section>
    </main>
  );
}
