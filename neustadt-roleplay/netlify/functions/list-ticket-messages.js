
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
  try {
    requiredEnv(["DISCORD_BOT_TOKEN"]);

    const token = getCookie(event, "nrp_access_token");
    if (!token) return json(401, { error: "Bitte zuerst mit Discord anmelden." });

    const user = await getOAuthUser(token);
    const channelId = event.queryStringParameters?.channelId;

    if (!channelId) return json(400, { error: "Channel-ID fehlt." });

    await assertTicketAccess(channelId, user.id);

    const messages = await discordFetch(`/channels/${channelId}/messages?limit=50`, {
      headers: { Authorization: `Bot ${process.env.DISCORD_BOT_TOKEN}` }
    });

    return json(200, {
      messages: messages.reverse().map((msg) => ({
        id: msg.id,
        content: msg.content,
        timestamp: msg.timestamp,
        author: {
          id: msg.author?.id,
          username: msg.author?.username,
          global_name: msg.author?.global_name,
          bot: msg.author?.bot || false
        }
      }))
    });
  } catch (err) {
    console.error(err);
    return json(403, { error: "Chat konnte nicht geladen werden oder du hast keinen Zugriff auf dieses Ticket." });
  }
};
