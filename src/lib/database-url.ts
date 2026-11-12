// Neon connection strings usually say sslmode=require. Today the pg driver
// treats that as "verify the server certificate", but its next major version
// will stop verifying (standard libpq behaviour), which would let someone
// impersonate the database. Say what we mean explicitly.
export function withVerifiedTls(connectionString: string): string {
  try {
    const url = new URL(connectionString);
    const mode = url.searchParams.get("sslmode");
    if (mode === "disable" || mode === "allow" || mode === "verify-full") return connectionString;
    if (url.searchParams.has("uselibpqcompat")) return connectionString;
    if (mode === "prefer" || mode === "require" || mode === "verify-ca" || mode === null) {
      // Local development databases have no TLS and no sslmode: leave them alone.
      if (mode === null) return connectionString;
      url.searchParams.set("sslmode", "verify-full");
      return url.toString();
    }
    return connectionString;
  } catch {
    return connectionString;
  }
}
