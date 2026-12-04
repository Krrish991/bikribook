import { describe, expect, it } from "vitest";
import { saleAmount, summarizeByRate } from "@/lib/sales";

describe("sales math", () => {
  it("amount is quantity times price", () => {
    expect(saleAmount({ item_name: "Chai", quantity: 3, unit_price: 10 })).toBe(30);
  });
  it("keeps same name sold at one rate on one line with its rate and amount", () => {
    const s = summarizeByRate([
      { item_name: "Chai", quantity: 2, unit_price: 10 },
      { item_name: "samosa", quantity: 1, unit_price: 15 },
      { item_name: "chai ", quantity: 3, unit_price: 10 },
    ]);
    expect(s).toEqual([
      { item: "Chai", price: 10, quantity: 5, amount: 50 },
      { item: "samosa", price: 15, quantity: 1, amount: 15 },
    ]);
  });
  it("splits chai sold at 10 and at 5 into two lines, cheaper rate first", () => {
    const summary = summarizeByRate([
      { item_name: "Chai", quantity: 2, unit_price: 10 },
      { item_name: "chai ", quantity: 3, unit_price: 5 },
    ]);
    expect(summary).toEqual([
      { item: "chai", price: 5, quantity: 3, amount: 15 },
      { item: "Chai", price: 10, quantity: 2, amount: 20 },
    ]);
  });
});

import { menuBill } from "@/lib/sales";
describe("menu bill", () => {
  it("multiplies each item's sold quantity by its rate and totals them", () => {
    const b = menuBill(
      [{ id: "a", name: "Chai", price: 10 }, { id: "b", name: "Samosa", price: 15 }, { id: "c", name: "Poha", price: 30 }],
      { a: "4", b: 2 },
    );
    expect(b.lines.map((l) => l.amount)).toEqual([40, 30, 0]);
    expect(b.total).toBe(70);
  });
});

import { isDuplicateMenuItem } from "@/lib/sales";
describe("menu duplicates", () => {
  const menu = [{ id: "a", name: "Chai", price: 10 }];
  it("blocks same name with same rate", () => expect(isDuplicateMenuItem(menu, " chai ", 10)).toBe(true));
  it("allows same name with different rate", () => expect(isDuplicateMenuItem(menu, "Chai", 15)).toBe(false));
});

import { bumpQty } from "@/lib/sales";
describe("quantity stepper", () => {
  it("adds one to what is typed", () => expect(bumpQty("2", 1)).toBe("3"));
  it("blank counts as zero, so plus gives one", () => expect(bumpQty("", 1)).toBe("1"));
  it("never goes below zero and shows blank", () => expect(bumpQty("0", -1)).toBe(""));
  it("keeps decimals without float noise", () => expect(bumpQty("0.1", 0.2)).toBe("0.3"));
});

import { sortMenuByName } from "@/lib/sales";
describe("menu alphabetical order", () => {
  it("sorts by name ignoring case, and puts the same name's cheaper rate first", () => {
    const sorted = sortMenuByName([
      { id: "c", name: "poha", price: 30 },
      { id: "a", name: "Chai", price: 15 },
      { id: "b", name: "CHAI", price: 10 },
      { id: "d", name: "Samosa", price: 15 },
    ]);
    expect(sorted.map((m) => `${m.name}/${m.price}`)).toEqual(["CHAI/10", "Chai/15", "poha/30", "Samosa/15"]);
  });
  it("does not change the original list", () => {
    const menu = [{ id: "a", name: "Za", price: 1 }, { id: "b", name: "Aa", price: 2 }];
    sortMenuByName(menu);
    expect(menu.map((m) => m.name)).toEqual(["Za", "Aa"]);
  });
});

describe("menu bill ignores bad quantities", () => {
  const menu = [{ id: "a", name: "Chai", price: 10 }, { id: "b", name: "Samosa", price: 15 }];
  it("treats negative quantity as zero so the bill matches what is saved", () => {
    const b = menuBill(menu, { a: "-5", b: 2 });
    expect(b.lines.map((l) => l.quantity)).toEqual([0, 2]);
    expect(b.lines.map((l) => l.amount)).toEqual([0, 30]);
    expect(b.total).toBe(30);
  });
  it("treats non-numbers as zero", () => {
    expect(menuBill(menu, { a: "abc", b: "" }).total).toBe(0);
  });
});
