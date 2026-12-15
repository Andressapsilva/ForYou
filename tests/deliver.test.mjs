import assert from "node:assert/strict";
import test from "node:test";
import { buildLetterMailUrl } from "../src/lib/deliver.ts";

test("all mail providers include the interactive link in the message", () => {
  const link = "https://foryou.example/carta#v=1&data=ABC";
  for (const provider of ["gmail", "outlook", "mailto"]) {
    const url = new URL(buildLetterMailUrl(provider, "pessoa@example.com", "Remetente", link));
    assert.match(url.searchParams.get("body"), /https:\/\/foryou\.example\/carta#v=1&data=ABC/);
    assert.doesNotMatch(url.searchParams.get("body"), /anexe-o/);
  }
});
