export const onRequestGet: PagesFunction = async (context) => {
  const { env } = context;
  const MAC_API_BASE_URL = (env as any).MAC_API_BASE_URL as string | undefined;
  const hasToken = Boolean((env as any).MAC_API_TOKEN);

  return new Response(
    JSON.stringify({ ok: true, hasUpstream: Boolean(MAC_API_BASE_URL), hasToken }),
    { status: 200, headers: { "content-type": "application/json" } }
  );
};
