import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, expect, it, vi, beforeEach } from "vitest";
import SchoolBookManager from "@/components/admin/SchoolBookManager";
const { rpc } = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { rpc } }));
describe("Super Admin book management", () => {
  beforeEach(() => {
    rpc.mockReset();
    vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  });
  it("adds only a draft through the protected procedure and preserves class scope", async () => {
    rpc.mockResolvedValue({ data: "new-book", error: null }); const onSaved = vi.fn();
    render(<QueryClientProvider client={new QueryClient({ defaultOptions: { mutations: { retry: false } } })}><SchoolBookManager onSaved={onSaved} /></QueryClientProvider>);
    fireEvent.change(screen.getByLabelText("সরকারি বইয়ের নাম"), { target: { value: "গণিত" } });
    fireEvent.change(screen.getByLabelText("বইয়ের ক্লাস"), { target: { value: "9,10" } });
    fireEvent.change(screen.getByLabelText("বইয়ের সরকারি উৎস"), { target: { value: "https://nctb.gov.bd/" } });
    fireEvent.click(screen.getByRole("button", { name: "বই সংরক্ষণ" }));
    await waitFor(() => expect(onSaved).toHaveBeenCalledWith("new-book"));
    expect(rpc).toHaveBeenCalledWith("admin_upsert_school_book", expect.objectContaining({ _classes: [9,10], _education_type: "school", _published: false, _verified: false }));
  });
});