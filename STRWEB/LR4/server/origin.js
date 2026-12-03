export function isAllowedOrigin(origin, clientUrl) {
  try {
    const actual = new URL(origin);
    const configured = new URL(clientUrl);

    if (origin === configured.origin) return true;

    const localHosts = ["localhost", "127.0.0.1", "[::1]"];

    return localHosts.includes(actual.hostname) &&
      localHosts.includes(configured.hostname) &&
      actual.protocol === configured.protocol &&
      actual.port === configured.port &&
      actual.origin === origin;
  }
  catch {
    return false;
  }
}
