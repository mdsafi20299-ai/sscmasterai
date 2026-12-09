export function canExportCertificate(status: string | null | undefined) {
  return status === "valid";
}