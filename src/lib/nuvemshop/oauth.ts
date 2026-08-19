import type { NuvemshopTokenResponse } from "./types";

const AUTHORIZE_BASE = "https://www.tiendanube.com/apps";
const TOKEN_URL = "https://www.tiendanube.com/apps/authorize/token";

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Variável de ambiente ${name} não configurada.`);
  return value;
}

/** Monta a URL para redirecionar o Administrador iniciar a conexão OAuth2 com a Nuvemshop. */
export function buildAuthorizationUrl(state: string): string {
  const clientId = requireEnv("NUVEMSHOP_CLIENT_ID");
  const url = new URL(`${AUTHORIZE_BASE}/${clientId}/authorize`);
  url.searchParams.set("state", state);
  return url.toString();
}

/** Troca o "code" recebido no callback pelo access_token permanente da loja. */
export async function exchangeCodeForToken(code: string): Promise<NuvemshopTokenResponse> {
  const clientId = requireEnv("NUVEMSHOP_CLIENT_ID");
  const clientSecret = requireEnv("NUVEMSHOP_CLIENT_SECRET");

  const response = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: "authorization_code",
      code
    })
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Falha ao trocar código por token na Nuvemshop (${response.status}): ${body}`);
  }

  return (await response.json()) as NuvemshopTokenResponse;
}
