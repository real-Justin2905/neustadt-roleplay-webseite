
const crypto = require("crypto");
const { redirect, cookie, requiredEnv } = require("./_discord");

exports.handler = async () => {
  try {
    requiredEnv(["DISCORD_CLIENT_ID", "DISCORD_REDIRECT_URI"]);

    const state = crypto.randomBytes(24).toString("hex");
    const params = new URLSearchParams({
      client_id: process.env.DISCORD_CLIENT_ID,
      redirect_uri: process.env.DISCORD_REDIRECT_URI,
      response_type: "code",
      scope: "identify guilds guilds.members.read",
      prompt: "consent",
      state
    });

    return redirect(`https://discord.com/oauth2/authorize?${params.toString()}`, [
      cookie("nrp_oauth_state", state, 10 * 60)
    ]);
  } catch (err) {
    return {
      statusCode: 500,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
      body: err.message
    };
  }
};
