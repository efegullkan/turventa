"use client";

import {
  normalizePermissions,
  PERMISSION_MODULE_DEFINITIONS,
  PERMISSION_PRESETS,
  type PermissionKey,
  type PermissionLevel,
  type PermissionModuleDefinition,
} from "@turventa/shared";
import { cn } from "@/lib/utils";

type ModuleAccess = "none" | PermissionLevel;

function currentAccess(mod: PermissionModuleDefinition, value: readonly PermissionKey[]): ModuleAccess {
  if (value.includes(`${mod.key}.manage` as PermissionKey)) return "manage";
  if (value.includes(`${mod.key}.view` as PermissionKey)) return "view";
  return "none";
}

const ACCESS_LABELS: Record<ModuleAccess, string> = {
  none: "Erişim yok",
  view: "Görüntüleme",
  manage: "Tam yetki",
};

interface PermissionEditorProps {
  value: PermissionKey[];
  onChange: (value: PermissionKey[]) => void;
  disabled?: boolean;
}

/** The "what may this user do" checklist: one row per dashboard mod with
 * a segmented control for the level of access, plus presets that pre-fill
 * the common roles. Modules that only have a single level (website, blog,
 * settings, reports) show a simple on/off choice instead. */
export function PermissionEditor({ value, onChange, disabled = false }: PermissionEditorProps) {
  function setAccess(mod: PermissionModuleDefinition, access: ModuleAccess) {
    const withoutModule = value.filter((permission) => !permission.startsWith(`${mod.key}.`));
    const next = access === "none" ? withoutModule : [...withoutModule, `${mod.key}.${access}` as PermissionKey];
    onChange(normalizePermissions(next));
  }

  return (
    <div className="space-y-4">
      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">Hazır roller</p>
        <div className="flex flex-wrap gap-2">
          {PERMISSION_PRESETS.map((preset) => {
            const isActive = JSON.stringify(normalizePermissions(preset.permissions)) === JSON.stringify(value);
            return (
              <button
                key={preset.key}
                type="button"
                disabled={disabled}
                title={preset.description}
                onClick={() => onChange(normalizePermissions(preset.permissions))}
                className={cn(
                  "rounded-full border px-3 py-1.5 text-xs font-medium transition-colors disabled:opacity-50",
                  isActive ? "border-brand bg-brand/10 text-brand" : "border-border bg-white text-dark hover:bg-surface"
                )}
              >
                {preset.label}
              </button>
            );
          })}
          <button
            type="button"
            disabled={disabled}
            onClick={() => onChange([])}
            className="rounded-full border border-border bg-white px-3 py-1.5 text-xs font-medium text-muted transition-colors hover:bg-surface disabled:opacity-50"
          >
            Temizle
          </button>
        </div>
      </div>

      <div className="divide-y divide-border rounded-lg border border-border">
        {PERMISSION_MODULE_DEFINITIONS.map((mod) => {
          const access = currentAccess(mod, value);
          const options: ModuleAccess[] = ["none", ...mod.levels];
          return (
            <div key={mod.key} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0 sm:max-w-sm">
                <p className="text-sm font-semibold text-dark">{mod.label}</p>
                <p className="mt-0.5 text-xs leading-relaxed text-muted">{mod.description}</p>
              </div>
              <div
                role="radiogroup"
                aria-label={`${mod.label} erişim düzeyi`}
                className="inline-flex shrink-0 rounded-lg border border-border bg-surface p-0.5"
              >
                {options.map((option) => {
                  const label = option === "none" ? ACCESS_LABELS.none : optionLabel(mod, option);
                  const isSelected = access === option;
                  return (
                    <button
                      key={option}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      disabled={disabled}
                      onClick={() => setAccess(mod, option)}
                      className={cn(
                        "rounded-md px-3 py-1.5 text-xs font-medium transition-colors disabled:opacity-50",
                        isSelected
                          ? option === "none"
                            ? "bg-white text-dark shadow-subtle"
                            : "bg-brand text-white shadow-subtle"
                          : "text-muted hover:text-dark"
                      )}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** Single-level modules read better as "Var" than as "Tam yetki". */
function optionLabel(mod: PermissionModuleDefinition, option: PermissionLevel): string {
  if (mod.levels.length === 1) return option === "manage" ? "Yönetebilir" : "Görüntüleyebilir";
  return ACCESS_LABELS[option];
}

/** A short human summary of a user's grants, used on the member cards. */
export function summarizePermissions(value: readonly PermissionKey[]): { label: string; level: PermissionLevel }[] {
  const summary: { label: string; level: PermissionLevel }[] = [];
  for (const mod of PERMISSION_MODULE_DEFINITIONS) {
    const access = currentAccess(mod, value);
    if (access !== "none") summary.push({ label: mod.label, level: access });
  }
  return summary;
}
