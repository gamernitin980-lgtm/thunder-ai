const $ = (s) => document.querySelector(s);

const staffForm = $("#staffForm");
const loginForm = $("#loginForm");
const dashboard = $("#dashboard");

async function api(url, options = {}) {
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json" },
    ...options
  });

  const data = await res.json();

  if (!res.ok) throw new Error(data.error || "Request failed");
  return data;
}

// Discord invite
async function loadConfig() {
  try {
    const config = await api("/api/config");
    if (config.discordInvite) {
      $("#invite").href = config.discordInvite;
    }
  } catch (e) {
    console.log(e);
  }
}

// Staff form
$("#staffToggle").onclick = () => {
  staffForm.classList.toggle("hidden");
};

staffForm.onsubmit = async (e) => {
  e.preventDefault();

  const data = Object.fromEntries(new FormData(staffForm));

  try {
    const result = await api("/api/apply", {
      method: "POST",
      body: JSON.stringify(data)
    });

    $("#applyMessage").textContent = result.message;
    staffForm.reset();
  } catch (error) {
    $("#applyMessage").textContent = error.message;
  }
};

// Owner login
loginForm.onsubmit = async (e) => {
  e.preventDefault();

  const data = Object.fromEntries(new FormData(loginForm));

  try {
    await api("/api/login", {
      method: "POST",
      body: JSON.stringify(data)
    });

    loginForm.classList.add("hidden");
    $("#staffToggle").classList.add("hidden");
    dashboard.classList.remove("hidden");

    loadApplications();
  } catch (error) {
    $("#loginMessage").textContent = error.message;
  }
};

// Applications
async function loadApplications() {
  const list = $("#applications");
  list.innerHTML = "Loading...";

  try {
    const rows = await api("/api/applications");
    list.innerHTML = "";

    if (!rows.length) {
      list.textContent = "No applications yet.";
      return;
    }

    rows.forEach((r) => {
      const card = document.createElement("article");
      card.className = "application";

      const title = document.createElement("strong");
      title.textContent = r.username + " • " + r.discord;

      const reason = document.createElement("p");
      reason.textContent = r.reason;

      const del = document.createElement("button");
      del.className = "secondary";
      del.textContent = "Delete";

      del.onclick = async () => {
        if (confirm("Delete this application?")) {
          await api("/api/applications/" + r.id, {
            method: "DELETE"
          });
          loadApplications();
        }
      };

      card.append(title, reason, del);
      list.append(card);
    });
  } catch (error) {
    list.textContent = error.message;
  }
}

// Logout
$("#logout").onclick = async () => {
  await api("/api/logout", { method: "POST" });
  location.reload();
};

// Start
(async () => {
  await loadConfig();

  const status = await api("/api/me");

  if (status.loggedIn) {
    loginForm.classList.add("hidden");
    $("#staffToggle").classList.add("hidden");
    dashboard.classList.remove("hidden");
    loadApplications();
  }
})();
