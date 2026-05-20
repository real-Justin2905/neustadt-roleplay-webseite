
const { json, getCookie, getOAuthUser, getGuildMember, sendChannelMessage, requiredEnv } = require("./_discord");

function field(name, value, inline = false) {
  return { name, value: value ? String(value).slice(0, 1024) : "Keine Angabe", inline };
}

exports.handler = async (event) => {
  if (event.httpMethod !== "POST") return json(405, { error: "Method not allowed" });

  try {
    requiredEnv(["DISCORD_BOT_TOKEN", "DISCORD_APPLICATION_CHANNEL_ID"]);

    const token = getCookie(event, "nrp_access_token");
    if (!token) return json(401, { error: "Bitte zuerst mit Discord anmelden." });

    const user = await getOAuthUser(token);
    const member = await getGuildMember(user.id);
    const body = JSON.parse(event.body || "{}");

    if (!body.age || !body.position || !body.experience || !body.motivation || !body.availability) {
      return json(400, { error: "Bitte alle Pflichtfelder ausfüllen." });
    }

    const displayName = user.global_name || user.username;

    await sendChannelMessage(process.env.DISCORD_APPLICATION_CHANNEL_ID, {
      content: `<@${user.id}>`,
      embeds: [{
        title: "Neue Team-Bewerbung über die Webseite",
        color: 0xD83DFF,
        thumbnail: user.avatar ? { url: `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.png?size=128` } : undefined,
        fields: [
          field("Discord", `${displayName} (${user.username})`, true),
          field("Discord ID", user.id, true),
          field("Server-Mitglied", member ? "Ja" : "Nein", true),
          field("Alter", body.age, true),
          field("Position", body.position, true),
          field("Onlinezeiten", body.availability, true),
          field("Erfahrung", body.experience),
          field("Motivation", body.motivation)
        ],
        footer: { text: "Neustadt Roleplay · Webseiten-Bewerbung" },
        timestamp: new Date().toISOString()
      }]
    });

    return json(200, { message: "Bewerbung wurde erfolgreich an Discord gesendet." });
  } catch (err) {
    console.error(err);
    return json(500, { error: "Bewerbung konnte nicht gesendet werden. Prüfe Bot-Token, Channel-ID und Bot-Rechte." });
  }
};
