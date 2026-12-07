import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { settingsQuery } from "@/lib/data";
import { mergeLabels, type SheetLabelKey } from "@/lib/sheet";
import { CORE_SUBJECTS, SUBJECT_TITLE_KEYS, newExtraSubject, readLevelSheets, writeLevelSheets, type LevelSheet } from "@/lib/sheet-levels";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

export function LevelSheetSettings() {
  const qc = useQueryClient();
  const { data, isPending, isError } = useQuery(settingsQuery);
  const [levels, setLevels] = useState(() => readLevelSheets(null));
  const [selected, setSelected] = useState("1");
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (data) setLevels(readLevelSheets(data.sheet_labels)); }, [data]);
  const level = levels.find((item) => item.id === selected);
  if (!level) return null;
  const labels = mergeLabels({ ...mergeLabels(data?.sheet_labels), ...level.labels });
  const update = (fn: (item: LevelSheet) => LevelSheet) => setLevels((old) => old.map((item) => item.id === selected ? fn(item) : item));
  const changed = JSON.stringify(levels) !== JSON.stringify(readLevelSheets(data?.sheet_labels));

  async function save() {
    if (levels.some((item) => !item.name.trim() || item.subjects.length + item.extraSubjects.length === 0 || item.extraSubjects.some((subject) => !subject.name.trim()))) {
      toast.error("Her seviyenin adı ve en az bir dersi olmalı; ders adlarını boş bırakmayın."); return;
    }
    setBusy(true);
    try {
      const { data: latest, error: readError } = await supabase.from("app_settings").select("sheet_labels").eq("id", 1).single();
      if (readError) throw readError;
      const { error } = await supabase.from("app_settings").update({ sheet_labels: writeLevelSheets(latest.sheet_labels, levels), updated_at: new Date().toISOString() }).eq("id", 1).select("id").single();
      if (error) throw error;
      await qc.invalidateQueries({ queryKey: ["settings"] });
      await qc.invalidateQueries({ queryKey: ["sheet-settings"] });
      toast.success("Seviye cetvelleri kaydedildi");
    } catch { toast.error("Seviye cetvelleri kaydedilemedi"); }
    finally { setBusy(false); }
  }

  return <section className="min-w-0 border-b pb-6">
    <h2 className="mb-4 text-xl font-semibold">Seviye cetvelleri</h2>
    <Tabs value={selected} onValueChange={setSelected}>
      <TabsList className="grid h-auto w-full grid-cols-3">{levels.map((item) => <TabsTrigger className="min-w-0 whitespace-normal break-words" key={item.id} value={item.id}>{item.id}. Seviye</TabsTrigger>)}</TabsList>
    </Tabs>
    <fieldset disabled={busy || isPending || isError} className="mt-4 min-w-0 space-y-4">
      <label className="block space-y-1 text-sm">Seviye adı<Input aria-label="Seviye adı" value={level.name} maxLength={80} onChange={(e) => update((item) => ({ ...item, name: e.target.value }))} /></label>
      <h3 className="font-semibold">İmtihan dersleri · {level.subjects.length + level.extraSubjects.length} ders</h3>
      <div className="grid gap-3 sm:grid-cols-2">{CORE_SUBJECTS.map((subject) => <label key={subject} className="flex min-w-0 items-center gap-2 text-sm">
        <Checkbox checked={level.subjects.includes(subject)} onCheckedChange={(checked) => update((item) => ({ ...item, subjects: checked ? CORE_SUBJECTS.filter((key) => key === subject || item.subjects.includes(key)) : item.subjects.filter((key) => key !== subject) }))} />
        <span className="break-words">{labels[SUBJECT_TITLE_KEYS[subject]]}</span>
      </label>)}</div>
      {level.extraSubjects.map((subject) => {
        const edit = (key: keyof typeof subject, value: string) => update((item) => ({ ...item, extraSubjects: item.extraSubjects.map((entry) => entry.id === subject.id ? { ...entry, [key]: value } : entry) }));
        return <div key={subject.id} className="space-y-3 border-b py-3">
          <div className="flex items-end gap-2"><label className="min-w-0 flex-1 space-y-1 text-sm">Ders adı<Input aria-label="Ek ders adı" value={subject.name} maxLength={80} onChange={(e) => edit("name", e.target.value)} /></label>
            <Button variant="ghost" size="icon" aria-label={`${subject.name} dersini kaldır`} onClick={() => update((item) => ({ ...item, extraSubjects: item.extraSubjects.filter((entry) => entry.id !== subject.id) }))}><Trash2 className="text-destructive" /></Button></div>
          <label className="block space-y-1 text-sm">Ders açıklaması<Textarea aria-label={`${subject.name} açıklaması`} value={subject.description} rows={2} maxLength={600} onChange={(e) => edit("description", e.target.value)} /></label>
          <div className="grid gap-3 sm:grid-cols-3">{([ ["question1", "1. Sual yazısı"], ["question2", "2. Sual yazısı"], ["maximum", "Tam puan yazısı"] ] as const).map(([key, title]) => <label key={key} className="min-w-0 space-y-1 text-sm">{title}<Input aria-label={`${subject.name} ${title}`} value={subject[key]} maxLength={80} onChange={(e) => edit(key, e.target.value)} /></label>)}</div>
        </div>;
      })}
      <Button variant="outline" onClick={() => update((item) => ({ ...item, extraSubjects: [...item.extraSubjects, newExtraSubject(crypto.randomUUID())] }))}><Plus /> Ders ekle</Button>
      <details className="border-b pb-3"><summary className="cursor-pointer py-2 font-semibold">Seviyeye özel cetvel yazıları</summary>
        <div className="grid gap-3 py-3 sm:grid-cols-2">{(Object.keys(labels) as SheetLabelKey[]).map((key) => <label key={key} className="min-w-0 space-y-1 text-sm">
          <span className="block break-words text-muted-foreground">{mergeLabels(null)[key]}</span>
          <Textarea aria-label={`Seviye ${selected} cetvel yazısı: ${mergeLabels(null)[key]}`} value={labels[key]} rows={2} maxLength={600} onChange={(e) => update((item) => ({ ...item, labels: { ...item.labels, [key]: e.target.value } }))} />
        </label>)}</div>
        <Button variant="outline" onClick={() => update((item) => ({ ...item, labels: {} }))}>Ortak yazılara dön</Button>
      </details>
      <Button onClick={save} disabled={busy || isPending || isError || !data || !changed}><Save /> {busy ? "Kaydediliyor…" : "Seviye cetvellerini kaydet"}</Button>
    </fieldset>
  </section>;
}