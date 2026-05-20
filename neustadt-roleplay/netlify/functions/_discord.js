
const DISCORD_API = "https://discord.com/api/v10";

function json(statusCode, body, extraHeaders = {}) {
  return {
    statusCode,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...extraHeaders
    },
    body: JSON.stringify(body)
  };
}

function redirect(location, cookies = []) {
  return {
    statusCode: 302,
    headers: {
      Location: location,
      ...(cookies.length ? { "Set-Cookie": cookies } : {})
    },
    body: ""
  };
}

function getCookie(event, name) {
  const cookie = event.headers.cookie || event.headers.Cookie || "";
  const match = cookie.match(new RegExp("(^|; )" + name + "=([^;]+)"));
  return match ? decodeURIComponent(match[2]) : null;
}

function cookie(name, value, maxAgeSeconds) {
  const secure = process.env.NODE_ENV === "development" ? "" : "; Secure";
  return `${name}=${encodeURIComponent(value)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSeconds}${secure}`;
}

function clearCookie(name) {
  const secure = process.env.NODE_ENV === "development" ? "" : "; Secure";
  return `${name}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`;
}

function requiredEnv(names) {
  const missing = names.filter((name) => !process.env[name]);
  if (missing.length) {
    throw new Error(`Missing environment variables: ${missing.join(", ")}`);
  }
}

function sanitizeChannelName(input) {
  return String(input || "user")
    .toLowerCase()
    .replace(/[^a-z0-9äöüß_-]/gi, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40) || "user";
}

async function discordFetch(path, options = {}) {
  const res = await fetch(`${DISCORD_API}${path}`, options);
  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  if (!res.ok) {
    const msg = typeof data === "object" && data?.message ? data.message : text;
    throw new Error(`Discord API error ${res.status}: ${msg}`);
  }
  return data;
}

async function getOAuthUser(accessToken) {
  return discordFetch("/users/@me", {
    headers: { Authorization: `Bearer ${accessToken}` }
  });
}

async function getGuildMember(userId) {
  if (!process.env.DISCORD_BOT_TOKEN || !process.env.DISCORD_GUILD_ID) return null;
  try {
    return await discordFetch(`/guilds/${process.env.DISCORD_GUILD_ID}/members/${userId}`, {
      headers: { Authorization: `Bot ${process.env.DISCORD_BOT_TOKEN}` }
    });
  } catch {
    return null;
  }
}

async function sendChannelMessage(channelId, payload) {
  if (!channelId) throw new Error("Missing channel id");
  return discordFetch(`/channels/${channelId}/messages`, {
    method: "POST",
    headers: {
      Authorization: `Bot ${process.env.DISCORD_BOT_TOKEN}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify(payload)
  });
}

module.exports = {
  DISCORD_API,
  json,
  redirect,
  getCookie,
  cookie,
  clearCookie,
  requiredEnv,
  sanitizeChannelName,
  discordFetch,
  getOAuthUser,
  getGuildMember,
  sendChannelMessage
};
