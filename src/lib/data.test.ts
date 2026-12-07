import { QueryClient } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";

const db = vi.hoisted(() => {
  const maybeSingle = vi.fn();
  const eq = vi.fn(() => ({ maybeSingle }));
  const select = vi.fn(() => ({ eq }));
  const from = vi.fn(() => ({ select }));
  return { from, select, eq, maybeSingle, getRankings: vi.fn() };
});

vi.mock("@/integrations/supabase/client", () => ({ supabase: { from: db.from } }));
vi.mock("@/lib/app.functions", () => ({ getRankings: db.getRankings }));

import { sheetSettingsQuery } from "./data";

describe("sheet settings", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("reads the saved sheet labels with the signed-in browser client", async () => {
    db.maybeSingle.mockResolvedValue({
      data: { region_name: "Addis Ababa Mıntıkası", bolge_name: "DOĞU AFRİKA", sheet_labels: { kiraatMax: "100" } },
      error: null,
    });
    const client = new QueryClient();

    await expect(client.fetchQuery(sheetSettingsQuery)).resolves.toEqual({
      regionName: "Addis Ababa Mıntıkası",
      bolgeName: "DOĞU AFRİKA",
      labels: { kiraatMax: "100" },
    });
    expect(db.from).toHaveBeenCalledWith("app_settings");
    expect(db.select).toHaveBeenCalledWith("region_name, bolge_name, sheet_labels");
    expect(db.eq).toHaveBeenCalledWith("id", 1);
  });

  it("keeps printable defaults when no settings row is visible", async () => {
    db.maybeSingle.mockResolvedValue({ data: null, error: null });
    const client = new QueryClient();

    await expect(client.fetchQuery(sheetSettingsQuery)).resolves.toEqual({
      regionName: "Mıntıka",
      bolgeName: "",
      labels: {},
    });
  });
});
