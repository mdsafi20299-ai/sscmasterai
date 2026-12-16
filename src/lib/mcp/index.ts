import { auth, defineMcp } from "@lovable.dev/mcp-js";
import listMyBooks from "./tools/listMyBooks";
import listMyExamResults from "./tools/listMyExamResults";
import listMyAiCollection from "./tools/listMyAiCollection";
import listMyCertificates from "./tools/listMyCertificates";

// Vite inlines the stable ref; the published SUPABASE_URL may be a proxy.
const projectRef = import.meta.env["VITE_SUPABASE_PROJECT_ID"] ?? "project-ref-unset";

export default defineMcp({
  name: "ssc-master-ai-35",
  title: "SSC Master Ai (35)",
  version: "0.1.0",
  instructions: "Read-only study tools for a signed-in SSC Master AI student: their class books, saved practice exam results, saved AI answers, and issued certificates.",
  auth: auth.oauth.issuer({
    issuer: `https://${projectRef}.supabase.co/auth/v1`,
    acceptedAudiences: ["authenticated"],
    requireOAuthClientClaim: true,
  }),
  tools: [listMyBooks, listMyExamResults, listMyAiCollection, listMyCertificates],
});
