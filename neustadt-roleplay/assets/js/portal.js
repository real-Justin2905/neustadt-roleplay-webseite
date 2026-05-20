
const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => Array.from(document.querySelectorAll(selector));

let CURRENT_USER = null;

function setText(id, value) {
  const el = document.getElementById(id);
  if (el) el.textContent = value || "Nicht geladen";
}

function setValue(id, value) {
  const el = document.getElementById(id);
  if (el) el.value = value || "";
}

function showAlert(targetId, type, message) {
  const el = document.getElementById(targetId);
  if (!el) return;
  el.className = `alert ${type || ""}`;
  el.textContent = message;
  el.classList.remove("hidden");
}

function getAvatarUrl(user) {
  if (!user || !user.avatar) return null;
  return `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.png?size=128`;
}

async function loadMe() {
  try {
    const res = await fetch("/.netlify/functions/me", { credentials: "include" });
    const data = await res.json();

    if (!res.ok || !data.authenticated) {
      document.getElementById("loggedOutBox")?.classList.remove("hidden");
      document.getElementById("loggedInBox")?.classList.add("hidden");
      document.getElementById("formsBox")?.classList.add("hidden");
      return;
    }

    CURRENT_USER = data;
    const user = data.user;
    const member = data.member;

    document.getElementById("loggedOutBox")?.classList.add("hidden");
    document.getElementById("loggedInBox")?.classList.remove("hidden");
    document.getElementById("formsBox")?.classList.remove("hidden");

    setText("profileName", user.global_name || user.username);
    setText("profileUsername", `${user.username}${user.discriminator && user.discriminator !== "0" ? "#" + user.discriminator : ""}`);
    setText("profileId", user.id);
    setText("guildStatus", data.isMember ? "Auf Discord" : "Nicht gefunden");
    setText("roleStatus", data.roles && data.roles.length ? data.roles.join(", ") : "Keine Rollen geladen");

    const avatar = getAvatarUrl(user);
    const avatarBox = document.getElementById("avatarBox");
    if (avatarBox && avatar) {
      avatarBox.innerHTML = `<img src="${avatar}" alt="Discord Avatar">`;
    }

    const autoName = user.global_name || user.username;
    ["appDiscordName", "ticketDiscordName"].forEach(id => setValue(id, autoName));
    ["appDiscordId", "ticketDiscordId"].forEach(id => setValue(id, user.id));

    if (member && member.joined_at) {
      setText("joinedAt", new Date(member.joined_at).toLocaleString("de-DE"));
    } else {
      setText("joinedAt", "Nicht verfügbar");
    }
  } catch (err) {
    showAlert("mainAlert", "error", "Discord-Profil konnte nicht geladen werden. Prüfe Netlify Functions und Environment Variables.");
  }
}

async function submitJson(endpoint, form, alertId) {
  const formData = new FormData(form);
  const payload = Object.fromEntries(formData.entries());

  try {
    const res = await fetch(endpoint, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      showAlert(alertId, "error", data.error || "Fehler beim Absenden.");
      return;
    }

    showAlert(alertId, "success", data.message || "Erfolgreich gesendet.");
    if (data.channelId) {
      setStoredTicketChannelId(data.channelId);
      await loadTicketChat();
      const chatTabButton = document.querySelector('[data-target="supportChatTab"]');
      if (chatTabButton) chatTabButton.click();
    }
    form.reset();

    if (CURRENT_USER?.user) {
      const autoName = CURRENT_USER.user.global_name || CURRENT_USER.user.username;
      setValue("appDiscordName", autoName);
      setValue("ticketDiscordName", autoName);
      setValue("appDiscordId", CURRENT_USER.user.id);
      setValue("ticketDiscordId", CURRENT_USER.user.id);
    }
  } catch (err) {
    showAlert(alertId, "error", "Verbindung zum Backend fehlgeschlagen.");
  }
}


function getStoredTicketChannelId() {
  return localStorage.getItem("nrp_ticket_channel_id");
}

function setStoredTicketChannelId(channelId) {
  if (channelId) {
    localStorage.setItem("nrp_ticket_channel_id", channelId);
  }
}

function escapeHtml(value) {
  return String(value || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function renderChatMessages(messages) {
  const box = document.getElementById("chatMessages");
  if (!box) return;

  if (!messages || !messages.length) {
    box.innerHTML = `<div class="chat-empty">Noch keine Nachrichten. Schreibe die erste Nachricht an den Support.</div>`;
    return;
  }

  const currentId = CURRENT_USER?.user?.id;

  box.innerHTML = messages.map((msg) => {
    const own = msg.author?.id === currentId;
    const author = msg.author?.global_name || msg.author?.username || "Unbekannt";
    const time = msg.timestamp ? new Date(msg.timestamp).toLocaleString("de-DE") : "";
    return `
      <div class="chat-message ${own ? "own" : ""}">
        <div class="chat-author">${escapeHtml(author)}</div>
        <div class="chat-text">${escapeHtml(msg.content || "[Embed / Anhang]")}</div>
        <div class="chat-time">${escapeHtml(time)}</div>
      </div>
    `;
  }).join("");

  box.scrollTop = box.scrollHeight;
}

async function loadTicketChat() {
  const channelId = getStoredTicketChannelId();
  const status = document.getElementById("chatStatus");

  if (!channelId) {
    if (status) status.textContent = "Noch kein Ticket-Channel verbunden.";
    renderChatMessages([]);
    return;
  }

  if (status) status.textContent = `Verbunden mit Ticket-Channel: ${channelId}`;

  try {
    const res = await fetch(`/.netlify/functions/list-ticket-messages?channelId=${encodeURIComponent(channelId)}`, {
      credentials: "include"
    });
    const data = await res.json();

    if (!res.ok) {
      showAlert("chatAlert", "error", data.error || "Chat konnte nicht geladen werden.");
      return;
    }

    renderChatMessages(data.messages || []);
  } catch (err) {
    showAlert("chatAlert", "error", "Verbindung zum Support-Chat fehlgeschlagen.");
  }
}

async function sendChatMessage(message) {
  const channelId = getStoredTicketChannelId();
  if (!channelId) {
    showAlert("chatAlert", "error", "Bitte erstelle zuerst ein Ticket, damit ein Support-Chat verbunden wird.");
    return;
  }

  try {
    const res = await fetch("/.netlify/functions/send-ticket-message", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ channelId, message })
    });
    const data = await res.json();

    if (!res.ok) {
      showAlert("chatAlert", "error", data.error || "Nachricht konnte nicht gesendet werden.");
      return;
    }

    await loadTicketChat();
  } catch (err) {
    showAlert("chatAlert", "error", "Nachricht konnte nicht gesendet werden.");
  }
}


document.addEventListener("DOMContentLoaded", () => {
  loadMe();

  $$(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      $$(".tab-btn").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");

      const target = btn.dataset.target;
      $$(".portal-tab").forEach(tab => tab.classList.add("hidden"));
      document.getElementById(target)?.classList.remove("hidden");
    });
  });

  $("#teamApplicationForm")?.addEventListener("submit", (e) => {
    e.preventDefault();
    submitJson("/.netlify/functions/submit-application", e.currentTarget, "applicationAlert");
  });

  $("#ticketForm")?.addEventListener("submit", (e) => {
    e.preventDefault();
    submitJson("/.netlify/functions/create-ticket", e.currentTarget, "ticketAlert");
  });

  $("#refreshChatBtn")?.addEventListener("click", () => {
    loadTicketChat();
  });

  $("#chatForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const input = document.getElementById("chatMessageInput");
    const message = input?.value?.trim();
    if (!message) return;
    await sendChatMessage(message);
    if (input) input.value = "";
  });

  setInterval(() => {
    const tab = document.getElementById("supportChatTab");
    if (tab && !tab.classList.contains("hidden")) {
      loadTicketChat();
    }
  }, 12000);
});
