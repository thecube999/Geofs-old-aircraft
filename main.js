(() => {
  const repo = "https://thecube999." + "github.io" + "/Geofs-old-aircraft/";
  const flota = {
    "1":  { name: "Piper Cub", dir: "cub", archivo: "aircraft.json", img: "cub.png" },                     
    "3":  { name: "Alphajet PAF", dir: "alphajet", archivo: "aircraft.json", img: "alphajet.png" },
    "16": { name: "Douglas DC-3", dir: "dc3", archivo: "aircraft.json", img: "dc3.png" },
    "17": { name: "McDonnell Douglas MD-11", dir: "md11", img: "md11.png" },
    "18": { name: "Sukhoi Su-35", dir: "su35", img: "su35.png" },
    "19": { name: "Airbus A380", dir: "a380", img: "a380.png" },                                  "20": { name: "Concorde", dir: "concorde", img: "concorde.png" },
    "21": { name: "Zlin Z-50", dir: "zlin", img: "zlin.png" },
    "22": { name: "Cessna 152", dir: "cessna152", r: "cessna", img: "c152.png" },
    "26": { name: "Antonov An-140", dir: "an140", r: "AN140", img: "an140.png" },
    "40": { name: "Evektor Sportstar", dir: "sportstar", img: "sportstar.png" },
    "41": { name: "SZD-48-3 Jantar", dir: "jantar", archivo: "aircraft.json", img: "jantar.png" },
    "50": { name: "Paraglider", dir: "paraglider", archivo: "aircraft.json", img: "paraglider.png" },
    "51": { name: "Major Tom", dir: "tom", r: "majortom", img: "tom.png" },
    "52": { name: "Hughes 269a", dir: "hughes", img: "hughes.png" },
    "53": { name: "Goat Airchair", dir: "goat", img: "goat.png" }
  };

  for (const [id, i] of Object.entries(flota)) {
    if (i.oficial) continue;
    const r = i.r || i.dir;
    geofs.aircraftList[id] = { name: i.name, dir: "|models|aircraft|" + r + "|", path: "models/aircraft/" + r + "/", multiplayerFiles: "", community: 0 };
  }

  const mapUrl = (u) => {
    if (typeof u !== "string") return null;
    u = u.replace("/cockpit/", "/");
    if (u.includes("models/aircraft/parts/")) return repo + "parts/" + u.split("models/aircraft/parts/")[1];
    for (const i of Object.values(flota)) {
      if (i.oficial) continue;
      const r = i.r || i.dir;
      if (u.includes("models/aircraft/" + r + "/")) return repo + i.dir + "/" + u.split("models/aircraft/" + r + "/")[1];
      if (u.includes("models/aircraft/" + i.dir + "/")) return repo + i.dir + "/" + u.split("models/aircraft/" + i.dir + "/")[1];
    }
    return null;
  };

  const origFetch = window.fetch;
  window.fetch = (inp, init) => origFetch(mapUrl(typeof inp === "string" ? inp : inp?.url) || inp, init);

  const origOpen = XMLHttpRequest.prototype.open;
  const origHeader = XMLHttpRequest.prototype.setRequestHeader;
  XMLHttpRequest.prototype.open = function(m, u, ...rest) {
    const redir = mapUrl(u);
    this._gh = Boolean(redir);
    return origOpen.call(this, m, redir || u, ...rest);
  };
  XMLHttpRequest.prototype.setRequestHeader = function(h, v) { if (!this._gh) origHeader.call(this, h, v); };

  const clean = (v) => Array.isArray(v) ? Array.from(v).filter(x => x != null).map(clean) : (v && typeof v === "object" ? (Object.keys(v).forEach(k => v[k] = clean(v[k])), v) : v);

  window.volar = async (id) => {
    const i = flota[id = String(id)];
    if (!i) return;
    if (i.oficial) {
      geofs.aircraft.instance.change(id);
      return;
    }

    const r = i.r || i.dir;
    let res = await origFetch(repo + i.dir + "/" + (i.archivo || "raw_load.json"));
    if (!res.ok) res = await origFetch(repo + i.dir + "/" + (i.archivo ? "raw_load.json" : "aircraft.json"));
    const raw = (new Function("return " + await res.text()))();

    let def = typeof raw.definition === "string" ? raw.definition : JSON.stringify(raw.definition || raw);
    try { def = atob(def); } catch (e) {}
    const obj = (new Function("return " + def))();
    const av = Array.isArray(obj) ? obj.find(x => x && typeof x === "object") : obj;
    const env = JSON.stringify({ id, name: i.name, fullPath: "/models/aircraft/" + r + "/", isPremium: false, isCommunity: false, definition: btoa(unescape(encodeURIComponent(JSON.stringify([clean(av)])))) });

    const origAjax = jQuery.ajax;
    jQuery.ajax = function(o, ex) {
      const u = typeof o === "string" ? o : o?.url;
      const s = typeof o === "string" ? (ex || {}) : (o || {});
      if (typeof u === "string" && u.includes("load.php")) {
        jQuery.ajax = origAjax;
        if (s.success) s.success(env, "success", {});
        return jQuery.Deferred().resolve(env).promise();
      }
      return origAjax.apply(this, arguments);
    };
    geofs.aircraft.instance.change(id);
  };

  const lista = document.querySelector(".geofs-aircraft-list");
  if (lista && !document.getElementById("geofs-archived-menu")) {
    const item = document.createElement("li");
    item.id = "geofs-archived-menu";
    item.className = "geofs-list-collapsible-item";
    item.innerHTML = 'Archived<ul class="geofs-collapsible"></ul>';
    const sublista = item.querySelector("ul");

    Object.entries(flota)
      .sort((a, b) => a[1].name.localeCompare(b[1].name))
      .forEach(([id, info]) => {
        const li = document.createElement("li");
        const img = document.createElement("img");
        img.src = repo + "planes/" + info.img;
        li.appendChild(img);
        li.appendChild(document.createTextNode(info.name));
        li.addEventListener("click", (e) => {
          e.stopPropagation();
          volar(id);
        });
        sublista.appendChild(li);
      });

    lista.prepend(item);
  }
})();
