import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import SchoolSectionBulkImport from "@/components/admin/SchoolSectionBulkImport";

const { rpc } = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { rpc } }));
const row = { title: "গণনা", type: "chapter", source_url: "https://nctb.gov.bd/" };
describe("School section batch preview and draft save", () => {
  beforeEach(() => { rpc.mockReset(); });
  it("sends nothing before preview and never publishes or verifies an import", async () => {
    rpc.mockResolvedValue({ data: "new-section", error: null });
    const onImported = vi.fn();
    render(<SchoolSectionBulkImport bookId="math-book" sections={[]} onImported={onImported} />);
    fireEvent.change(screen.getByLabelText("অধ্যায়ের JSON তালিকা"), { target: { value: JSON.stringify([row]) } });
    fireEvent.click(screen.getByRole("button", { name: "তালিকা যাচাই ও দেখো" }));
    expect(rpc).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "1টি সারি খসড়া হিসেবে যোগ করো" }));
    await waitFor(() => expect(onImported).toHaveBeenCalledTimes(1));
    expect(rpc).toHaveBeenCalledWith("admin_save_school_section", expect.objectContaining({ _book_id: "math-book", _verified: false, _published: false }));
    expect(screen.getByRole("status")).toHaveTextContent("1টি খসড়া সংরক্ষিত");
  });
  it("rejects invalid content without sending a request", () => {
    render(<SchoolSectionBulkImport bookId="math-book" sections={[]} onImported={vi.fn()} />);
    fireEvent.change(screen.getByLabelText("অধ্যায়ের JSON তালিকা"), { target: { value: "not json" } });
    fireEvent.click(screen.getByRole("button", { name: "তালিকা যাচাই ও দেখো" }));
    expect(screen.getByRole("status")).toHaveTextContent("সঠিক JSON");
    expect(rpc).not.toHaveBeenCalled();
  });
});