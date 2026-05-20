
const { redirect, cookie, clearCookie, getCookie, requiredEnv, DISCORD_API } = require("./_discord");

exports.handler = async (event) => {
  try {
    requiredEnv(["DISCORD_CLIENT_ID", "DISCORD_CLIENT_SECRET", "DISCORD_REDIRECT_URI"]);

    const params = event.queryStringParameters || {};
    const code = params.code;
    const state = params.state;
    const expectedState = getCookie(event, "nrp_oauth_state");

    if (!code || !state || !expectedState || state !== expectedState) {
      return redirect("/discord-portal.html?error=invalid_state", [clearCookie("nrp_oauth_state")]);
    }

    const body = new URLSearchParams({
      client_id: process.env.DISCORD_CLIENT_ID,
      client_secret: process.env.DISCORD_CLIENT_SECRET,
      grant_type: "authorization_code",
      code,
      redirect_uri: process.env.DISCORD_REDIRECT_URI
    });

    const tokenRes = await fetch(`${DISCORD_API}/oauth2/token`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body
    });

    const tokenData = await tokenRes.json();

    if (!tokenRes.ok || !tokenData.access_token) {
      console.error(tokenData);
      return redirect("/discord-portal.html?error=token_exchange_failed", [clearCookie("nrp_oauth_state")]);
    }

    return redirect("/discord-portal.html?login=success", [
      clearCookie("nrp_oauth_state"),
      cookie("nrp_access_token", tokenData.access_token, tokenData.expires_in || 604800)
    ]);
  } catch (err) {
    console.error(err);
    return redirect("/discord-portal.html?error=callback_failed", [clearCookie("nrp_oauth_state")]);
  }
};
