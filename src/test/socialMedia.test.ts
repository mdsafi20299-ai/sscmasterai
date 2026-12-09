import { beforeEach, describe, expect, it, vi } from "vitest";
const invoke=vi.hoisted(() => vi.fn());
vi.mock("@/integrations/supabase/client",()=>({supabase:{functions:{invoke}}}));
import { requestSocialMediaObjectUrl } from "@/lib/socialMedia";
describe("social media authorization result",()=>{
 beforeEach(()=>{invoke.mockReset(); URL.createObjectURL=vi.fn(()=>"blob:authorized-media");});
 it("renders only media bytes returned by the authenticated permission service",async()=>{
  invoke.mockResolvedValue({data:new Blob(["image"],{type:"image/png"}),error:null});
  expect(await requestSocialMediaObjectUrl("owner/posts/file.png")).toBe("blob:authorized-media");
  expect(invoke).toHaveBeenCalledWith("social-media",{body:{path:"owner/posts/file.png"}});
 });
 it("renders no media when a blocked viewer is denied",async()=>{
  invoke.mockResolvedValue({data:null,error:new Error("media_unavailable")});
  expect(await requestSocialMediaObjectUrl("owner/posts/private.png")).toBeNull();
  expect(URL.createObjectURL).not.toHaveBeenCalled();
 });
 it("does not accept a reusable signed link as authorized media",async()=>{
  invoke.mockResolvedValue({data:{signedUrl:"https://example.com/private-link"},error:null});
  expect(await requestSocialMediaObjectUrl("owner/posts/file.png")).toBeNull();
 });
});
