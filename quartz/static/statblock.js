(() => {
  const mod = (n) => {
    const m = Math.floor((n - 10) / 2);
    return m >= 0 ? `+${m}` : `${m}`;
  };

  const crXp = {
    "0": "0 or 10 XP",
    "1/8": "25 XP",
    "1/4": "50 XP",
    "1/2": "100 XP",
    "1": "200 XP",
    "2": "450 XP",
    "3": "700 XP",
    "4": "1,100 XP",
    "5": "1,800 XP",
    "6": "2,300 XP",
    "7": "2,900 XP",
    "8": "3,900 XP",
    "9": "5,000 XP",
    "10": "5,900 XP",
  };

  const pbFromCr = (cr) => {
    const s = String(cr || "").trim();
    if (!s) return "";
    const n = s.includes("/") ? 0.5 : Number(s);
    if (Number.isNaN(n) || n <= 4) return "+2";
    if (n <= 8) return "+3";
    if (n <= 12) return "+4";
    if (n <= 16) return "+5";
    return "+6";
  };

  const unquote = (s) =>
    String(s || "")
      .trim()
      .replace(/^["']|["']$/g, "")
      .trim();

  const esc = (s) =>
    String(s ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");

  function parseStatblock(raw) {
    const lines = raw.replace(/\r\n/g, "\n").split("\n");
    const d = { traits: [], actions: [], bonus_actions: [], reactions: [], legendary_actions: [] };
    let section = null;
    let cur = null;

    const sectionMap = {
      "traits:": "traits",
      "actions:": "actions",
      "bonus_actions:": "bonus_actions",
      "reactions:": "reactions",
      "legendary_actions:": "legendary_actions",
    };

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) continue;

      const lower = trimmed.toLowerCase();
      if (sectionMap[lower]) {
        section = sectionMap[lower];
        cur = null;
        continue;
      }

      if (section) {
        const nameMatch = trimmed.match(/^-\s*name\s*:\s*(.+)$/i);
        if (nameMatch) {
          cur = { name: unquote(nameMatch[1]), desc: "" };
          d[section].push(cur);
          continue;
        }
        const descMatch = trimmed.match(/^desc\s*:\s*(.+)$/i);
        if (descMatch && cur) {
          const val = unquote(descMatch[1]);
          cur.desc = cur.desc ? `${cur.desc} ${val}` : val;
          continue;
        }
        if (cur && !/^[a-zA-Z0-9_]+\s*:/.test(trimmed)) {
          cur.desc = `${cur.desc} ${unquote(trimmed)}`.trim();
          continue;
        }
      }

      const kv = trimmed.match(/^([a-zA-Z0-9_]+)\s*:\s*(.+)$/);
      if (kv) {
        const key = kv[1].toLowerCase();
        const val = unquote(kv[2]);
        if (key === "stats") {
          const nums = val
            .replace(/[\[\]]/g, "")
            .split(",")
            .map((x) => Number(x.trim()))
            .filter((x) => !Number.isNaN(x));
          if (nums.length === 6) d.stats = nums;
        } else {
          d[key] = val;
        }
      }
    }
    return d;
  }

  function renderEntries(arr) {
    if (!arr || !arr.length) return "";
    return arr
      .map(
        (item) =>
          `<p class="sb-entry"><span class="sb-entry-name">${esc(item.name)}</span> ${esc(item.desc)}</p>`
      )
      .join("");
  }

  function renderSection(title, arr) {
    if (!arr || !arr.length) return "";
    return `
      <div class="sb-section-hdr">${esc(title)}</div>
      <div class="sb-entries">${renderEntries(arr)}</div>
    `;
  }

  function renderCard(d) {
    const labels = ["Str", "Dex", "Con", "Int", "Wis", "Cha"];
    const meta = [d.size, d.type, d.alignment].filter(Boolean).join(", ");
    const cr = d.cr || "";
    const xp = crXp[cr] ? ` (${crXp[cr]})` : "";
    const pb = pbFromCr(cr);

    const statsHtml = Array.isArray(d.stats)
      ? `
        <div class="sb-taper"></div>
        <div class="sb-abilities">
          ${d.stats
            .map(
              (v, i) => `
                <div class="sb-ab">
                  <div class="sb-ab-name">${labels[i]}</div>
                  <div class="sb-ab-val">${v} (${mod(v)})</div>
                </div>
              `
            )
            .join("")}
        </div>
      `
      : "";

    return `
      <div class="sb-card">
        <div class="sb-title">${esc(d.name || "NPC")}</div>
        ${meta ? `<div class="sb-meta">${esc(meta)}</div>` : ""}
        ${d.traits.length ? `<div class="sb-entries sb-traits">${renderEntries(d.traits)}</div>` : ""}
        <div class="sb-taper"></div>
        <div class="sb-block">
          ${d.ac ? `<div><span class="sb-k">Armor Class</span> ${esc(d.ac)}</div>` : ""}
          ${
            d.hp
              ? `<div><span class="sb-k">Hit Points</span> ${esc(d.hp)}${d.hit_dice ? ` (${esc(d.hit_dice)})` : ""}</div>`
              : ""
          }
          ${d.speed ? `<div><span class="sb-k">Speed</span> ${esc(d.speed)}</div>` : ""}
        </div>
        ${statsHtml}
        <div class="sb-taper"></div>
        <div class="sb-block">
          ${d.senses ? `<div><span class="sb-k">Senses</span> ${esc(d.senses)}</div>` : ""}
          ${d.languages ? `<div><span class="sb-k">Languages</span> ${esc(d.languages)}</div>` : ""}
          ${
            cr
              ? `<div class="sb-cr">
                   <span><span class="sb-k">Challenge</span> ${esc(cr)}${esc(xp)}</span>
                   ${pb ? `<span><span class="sb-k">Proficiency Bonus</span> ${esc(pb)}</span>` : ""}
                 </div>`
              : ""
          }
        </div>
        <div class="sb-taper"></div>
        ${renderSection("Actions", d.actions)}
        ${renderSection("Bonus Actions", d.bonus_actions)}
        ${renderSection("Reactions", d.reactions)}
        ${renderSection("Legendary Actions", d.legendary_actions)}
      </div>
    `;
  }

  function upgradeStatblocks() {
    document.querySelectorAll('code[data-language="statblock"]').forEach((code) => {
      const container = code.closest("pre, div");
      if (!container || container.dataset.sbReady === "1") return;

      const clone = code.cloneNode(true);
      clone.querySelectorAll(".line-number, [data-line-number]").forEach((el) => el.remove());

      const lines = clone.querySelectorAll(":scope > span[data-line]");
      const raw = lines.length
        ? Array.from(lines)
            .map((el) => el.textContent || "")
            .join("\n")
        : clone.textContent || "";

      if (!raw.trim()) return;

      const host = document.createElement("div");
      host.className = "sb-host";
      host.innerHTML = renderCard(parseStatblock(raw));

      container.dataset.sbReady = "1";
      container.replaceWith(host);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", upgradeStatblocks, { once: true });
  } else {
    upgradeStatblocks();
  }

  document.addEventListener("nav", upgradeStatblocks);
  document.addEventListener("render", upgradeStatblocks);
  requestAnimationFrame(upgradeStatblocks);
})();