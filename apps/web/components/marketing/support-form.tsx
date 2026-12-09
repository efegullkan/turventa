"use client";

import { useEffect, useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { apiClient, ApiClientError } from "@/lib/api-client";

const TOPICS = ["Genel soru", "Teknik sorun", "Plan ve ödeme", "Diğer"];

export function SupportForm() {
  const [form, setForm] = useState({ name: "", email: "", topic: TOPICS[0], message: "", website: "" });
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);
  // null while we find out whether the form can deliver anywhere.
  const [enabled, setEnabled] = useState<boolean | null>(null);

  useEffect(() => {
    apiClient
      .get<{ enabled: boolean }>("/public/support")
      .then((result) => setEnabled(result.enabled))
      .catch(() => setEnabled(true)); // can't tell: let them try, the send will say if it fails
  }, []);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setState("sending");
    try {
      await apiClient.post("/public/support", form);
      setState("sent");
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Mesaj gönderilemedi. Lütfen tekrar deneyin.");
      setState("idle");
    }
  }

  if (enabled === false) {
    return (
      <p className="rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-800">
        İletişim formu şu anda kullanılamıyor. Lütfen biraz sonra tekrar deneyin.
      </p>
    );
  }

  if (state === "sent") {
    return (
      <div className="flex flex-col items-center gap-3 py-8 text-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
          <CheckCircle2 className="h-6 w-6" />
        </span>
        <p className="text-base font-semibold text-dark">Mesajınız bize ulaştı</p>
        <p className="max-w-sm text-sm text-muted">En kısa sürede <strong className="text-dark">{form.email}</strong> adresinden size dönüş yapacağız.</p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="support-name" className="mb-1.5 block text-sm font-medium text-dark">
            Adınız
          </label>
          <Input id="support-name" required minLength={2} maxLength={100} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        </div>
        <div>
          <label htmlFor="support-email" className="mb-1.5 block text-sm font-medium text-dark">
            E-posta
          </label>
          <Input id="support-email" type="email" required maxLength={255} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </div>
      </div>
      <div>
        <label htmlFor="support-topic" className="mb-1.5 block text-sm font-medium text-dark">
          Konu
        </label>
        <Select id="support-topic" value={form.topic} onChange={(e) => setForm({ ...form, topic: e.target.value })}>
          {TOPICS.map((topic) => (
            <option key={topic} value={topic}>
              {topic}
            </option>
          ))}
        </Select>
      </div>
      <div>
        <label htmlFor="support-message" className="mb-1.5 block text-sm font-medium text-dark">
          Mesajınız
        </label>
        <Textarea id="support-message" required minLength={10} maxLength={3000} rows={6} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} />
      </div>
      {/* Honeypot: invisible to people, tempting to bots. */}
      <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          Web siteniz
          <input tabIndex={-1} autoComplete="off" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} />
        </label>
      </div>
      {error ? <p className="rounded-md bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p> : null}
      <Button type="submit" disabled={state === "sending"} className="w-full sm:w-auto">
        {state === "sending" ? "Gönderiliyor..." : "Mesajı gönder"}
      </Button>
    </form>
  );
}
