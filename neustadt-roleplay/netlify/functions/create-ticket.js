
const {
  json,
  getCookie,
  getOAuthUser,
  getGuildMember,
  sendChannelMessage,
  requiredEnv,
  discordFetch,
  sanitizeChannelName
} = require("./_discord");

function overwrite(id, type, allow, deny = "0") {
  return { id, type, allow, deny };
}

exports.handler = async (event) => {
  if (event.httpMethod !== "POST") return json(405, { error: "Method not allowed" });

  try {
    requiredEnv(["DISCORD_BOT_TOKEN", "DISCORD_GUILD_ID", "DISCORD_TICKET_LOG_CHANNEL_ID"]);

    const token = getCookie(event, "nrp_access_token");
    if (!token) return json(401, { error: "Bitte zuerst mit Discord anmelden." });

    const user = await getOAuthUser(token);
    const member = await getGuildMember(user.id);
    const body = JSON.parse(event.body || "{}");

    if (!body.category || !body.priority || !body.message) {
      return json(400, { error: "Bitte alle Pflichtfelder ausfüllen." });
    }

    const displayName = user.global_name || user.username;
    const channelName = `ticket-${sanitizeChannelName(user.username)}-${String(user.id).slice(-4)}`;
    const ticketMode = process.env.TICKET_MODE || "channel";

    let createdChannel = null;

    if (ticketMode === "channel" && process.env.DISCORD_TICKET_CATEGORY_ID) {
      const permission_overwrites = [
        overwrite(process.env.DISCORD_GUILD_ID, 0, "0", "1024"), // @everyone deny VIEW_CHANNEL
        overwrite(user.id, 1, "3072", "0") // VIEW_CHANNEL + SEND_MESSAGES
      ];

      if (process.env.DISCORD_SUPPORT_ROLE_ID) {
        permission_overwrites.push(overwrite(process.env.DISCORD_SUPPORT_ROLE_ID, 0, "3072", "0"));
      }

      createdChannel = await discordFetch(`/guilds/${process.env.DISCORD_GUILD_ID}/channels`, {
        method: "POST",
        headers: {
          Authorization: `Bot ${process.env.DISCORD_BOT_TOKEN}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          name: channelName,
          type: 0,
          parent_id: process.env.DISCORD_TICKET_CATEGORY_ID,
          topic: `Website-Ticket von ${displayName} (${user.id})`,
          permission_overwrites
        })
      });

      await sendChannelMessage(createdChannel.id, {
        content: `<@${user.id}> ${process.env.DISCORD_SUPPORT_ROLE_ID ? `<@&${process.env.DISCORD_SUPPORT_ROLE_ID}>` : ""}`,
        embeds: [{
          title: "Neues Webseiten-Ticket",
          color: 0xFF56D8,
          thumbnail: user.avatar ? { url: `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.png?size=128` } : undefined,
          fields: [
            { name: "User", value: `${displayName} (${user.username})`, inline: true },
            { name: "Discord ID", value: user.id, inline: true },
            { name: "Server-Mitglied", value: member ? "Ja" : "Nein", inline: true },
            { name: "Kategorie", value: body.category, inline: true },
            { name: "Priorität", value: body.priority, inline: true },
            { name: "Anliegen", value: String(body.message).slice(0, 1024) }
          ],
          footer: { text: "Neustadt Roleplay · Webseiten-Ticket" },
          timestamp: new Date().toISOString()
        }]
      });
    }

    await sendChannelMessage(process.env.DISCORD_TICKET_LOG_CHANNEL_ID, {
      embeds: [{
        title: createdChannel ? "Webseiten-Ticket erstellt" : "Neues Webseiten-Ticket",
        color: 0x8D4DFF,
        fields: [
          { name: "User", value: `${displayName} (${user.username})`, inline: true },
          { name: "Discord ID", value: user.id, inline: true },
          { name: "Channel", value: createdChannel ? `<#${createdChannel.id}>` : "Kein Channel erstellt", inline: true },
          { name: "Kategorie", value: body.category, inline: true },
          { name: "Priorität", value: body.priority, inline: true },
          { name: "Anliegen", value: String(body.message).slice(0, 1024) }
        ],
        timestamp: new Date().toISOString()
      }]
    });

    return json(200, {
      message: createdChannel
        ? "Ticket-Channel wurde erfolgreich in Discord erstellt."
        : "Ticket wurde erfolgreich an Discord gesendet.",
      channelId: createdChannel?.id || null
    });
  } catch (err) {
    console.error(err);
    return json(500, { error: "Ticket konnte nicht erstellt werden. Prüfe Bot-Rechte, Kategorie-ID und Rollen-ID." });
  }
};
