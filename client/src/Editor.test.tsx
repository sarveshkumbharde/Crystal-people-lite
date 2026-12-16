// @vitest-environment jsdom
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { it, expect, vi } from "vitest";
import { Editor } from "./Manager";
it("discards suggestions and accepts editable text without saving", async () => {
  vi.stubGlobal("React", React);
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  vi.stubGlobal(
    "fetch",
    vi.fn(
      async () =>
        new Response(JSON.stringify({ suggestion: "Draft", warning: "" })),
    ),
  );
  const saved = vi.fn();
  render(
    <Editor
      employee={{ id: "1", displayName: "Demo", review: null }}
      month="2025-03"
      close={vi.fn()}
      saved={saved}
    />,
  );
  expect(screen.queryAllByRole("radio", { checked: true })).toHaveLength(0);
  screen.getAllByLabelText("5").forEach((r) => fireEvent.click(r));
  const field = screen.getByLabelText(
    "Manager feedback",
  ) as HTMLTextAreaElement;
  fireEvent.change(field, { target: { value: "Original" } });
  for (const name of ["Discard", "Use draft"]) {
    fireEvent.click(screen.getByText("Improve feedback"));
    fireEvent.click(await screen.findByText(name));
    expect(field.value).toBe(name === "Discard" ? "Original" : "Draft");
  }
  expect(saved).not.toHaveBeenCalled();
  vi.unstubAllGlobals();
});
