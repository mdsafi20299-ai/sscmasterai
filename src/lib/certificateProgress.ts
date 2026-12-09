export type CertificateStatusRecord = { status: "valid" | "revoked" };

export function countCurrentlyValidCertificates(records: readonly CertificateStatusRecord[]) {
  return records.filter((record) => record.status === "valid").length;
}