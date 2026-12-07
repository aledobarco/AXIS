import { describe, expect, it } from "vitest";
import { parseMoneyToCents, addDaysISO, monthStartISO, spLocalToISO } from "../src/lib/format";
import { goalProgress, type GoalRow } from "../src/modules/goals/progress";

describe("parseMoneyToCents", () => {
  it.each([
    ["1.234,56", 123456],
    ["1234,5", 123450],
    ["1234.56", 123456],
    ["R$ 10", 1000],
    ["0,01", 1],
    ["1.000.000,00", 100000000],
  ])("%s -> %i centavos", (input, cents) => expect(parseMoneyToCents(input)).toBe(cents));

  it.each(["", "abc", "1,234,5", "-10", "1,999"])("rejeita %s", (input) => expect(parseMoneyToCents(input)).toBeNull());
});

describe("datas", () => {
  it("soma dias atravessando o mês", () => expect(addDaysISO("2026-12-30", 3)).toBe("2027-01-02"));
  it("início do mês com deslocamento", () => {
    expect(monthStartISO("2026-12-07")).toBe("2026-12-01");
    expect(monthStartISO("2026-12-07", -11)).toBe("2026-01-01");
    expect(monthStartISO("2026-01-15", -1)).toBe("2025-12-01");
  });
  it("hora local de São Paulo vira UTC", () => expect(spLocalToISO("2026-12-07", "08:30")).toBe("2026-12-07T11:30:00.000Z"));
});

const base: GoalRow = {
  id: "g", name: "Meta", description: null, horizon: "annual", category: "financial",
  starts_on: "2026-01-01", deadline: "2026-12-31", metric: "manual", target_cents: null,
  current_cents: 0, progress_pct: 0, priority: "medium", status: "active", source: "manual",
};

describe("goalProgress", () => {
  it("meta manual atrasada em relação ao ritmo linear", () => {
    const r = goalProgress({ ...base, progress_pct: 20 }, 0, "2026-07-02");
    expect(r.pct).toBe(20);
    expect(Math.round(r.expectedPct!)).toBe(50);
    expect(r.pace).toBe("behind");
  });
  it("meta por valor acumulado", () => {
    const r = goalProgress({ ...base, metric: "amount", target_cents: 1_000_000, current_cents: 500_000 }, 0, "2026-07-02");
    expect(r.pct).toBe(50);
    expect(r.pace).toBe("on_track");
  });
  it("meta de patrimônio acompanha o patrimônio líquido", () => {
    const r = goalProgress({ ...base, metric: "net_worth", target_cents: 200_000_000 }, 130_000_000, "2026-07-02");
    expect(r.pct).toBe(65);
    expect(r.currentCents).toBe(130_000_000);
  });
  it("limita a 100% e marca como concluída", () => {
    const r = goalProgress({ ...base, metric: "amount", target_cents: 100, current_cents: 500 }, 0, "2026-07-02");
    expect(r.pct).toBe(100);
    expect(r.pace).toBe("done");
  });
  it("sem prazo", () => expect(goalProgress({ ...base, deadline: null, progress_pct: 10 }, 0, "2026-07-02").pace).toBe("no_deadline"));
});
