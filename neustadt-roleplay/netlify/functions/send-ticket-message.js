
const { json, getCookie, getOAuthUser, discordFetch, requiredEnv } = require("./_discord");

async function assertTicketAccess(channelId, userId) {
  const channel = await discordFetch(`/channels/${channelId}`, {
    headers: { Authorization: `Bot ${process.env.DISCORD_BOT_TOKEN}` }
  });

  const topic = channel.topic || "";
  if (!topic.includes(userId)) {
    throw new Error("Kein Zugriff auf dieses Ticket.");
  }

  return channel;
}

exports.handler = async (event) => {
  if (event.httpMethod !== "POST") return json(405, { error: "Method not allowed" });

  try {
    requiredEnv(["DISCORD_BOT_TOKEN"]);

    const token = getCookie(event, "nrp_access_token");
    if (!token) return json(401, { error: "Bitte zuerst mit Discord anmelden." });

    const user = await getOAuthUser(token);
    const body = JSON.parse(event.body || "{}");

    if (!body.channelId) return json(400, { error: "Channel-ID fehlt." });
    if (!body.message || String(body.message).trim().length < 1) {
      return json(400, { error: "Nachricht fehlt." });
    }

    await assertTicketAccess(body.channelId, user.id);

    const displayName = user.global_name || user.username;
    const avatar = user.avatar ? `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.png?size=128` : undefined;

    await discordFetch(`/channels/${body.channelId}/messages`, {
      method: "POST",
      headers: {
        Authorization: `Bot ${process.env.DISCORD_BOT_TOKEN}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        embeds: [{
          author: {
            name: `${displayName} über Webseiten-Portal`,
            icon_url: avatar
          },
          description: String(body.message).slice(0, 3900),
          color: 0xD83DFF,
          timestamp: new Date().toISOString()
        }]
      })
    });

    return json(200, { message: "Nachricht wurde an den Support gesendet." });
  } catch (err) {
    console.error(err);
    return json(403, { error: "Nachricht konnte nicht gesendet werden oder du hast keinen Zugriff auf dieses Ticket." });
  }
};
