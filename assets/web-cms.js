/*
 * Panel Web de RENATA → landings de Sapia y BMD Consulting.
 * Si el panel guardó contenido, se aplica sobre la página; si no responde, la página queda tal cual.
 * También envía a RENATA los datos de los formularios (leads).
 */
(function () {
  var API = "https://bmd-crm-app.onrender.com/api/web";
  var me = document.currentScript;
  var SITE = me && me.getAttribute("data-site");
  if (!SITE) return;
  window.BMD_WEB = { api: API, site: SITE };

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  /** *texto* → <em>texto</em> (lo único con formato que se permite). */
  function rich(s) {
    return esc(s).replace(/\*([^*]+)\*/g, "<em>$1</em>");
  }
  function para(s) {
    return esc(s).replace(/\n+/g, "<br>");
  }
  function safeUrl(u) {
    u = String(u || "").trim();
    return /^(https?:\/\/|assets\/|\.\.?\/|\/)/.test(u) && !/^javascript:/i.test(u) ? u : "";
  }
  function waIcon() {
    return '<svg><use href="#wa"/></svg>';
  }
  function fecha(f) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(f || "")) return "";
    var m = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "setiembre", "octubre", "noviembre", "diciembre"];
    var p = f.split("-");
    return +p[2] + " de " + m[+p[1] - 1] + " de " + p[0];
  }

  /* ---------- Textos marcados con data-cms="clave" ---------- */
  function applyTexts(t) {
    document.querySelectorAll("[data-cms]").forEach(function (el) {
      var v = t[el.getAttribute("data-cms")];
      if (v) el.innerHTML = rich(v);
    });
  }

  /* ---------- Novedades ---------- */
  function applyPosts(posts) {
    var sec = document.getElementById("novedades");
    if (!sec) return;
    var grid = sec.querySelector("[data-cms-posts]");
    if (!posts.length) {
      sec.hidden = true;
      return;
    }
    grid.innerHTML = posts
      .map(function (p) {
        var foto = safeUrl(p.foto);
        var link = safeUrl(p.enlace);
        return (
          '<article class="cms-post">' +
          (foto ? '<div class="cms-post-img"><img src="' + esc(foto) + '" alt="' + esc(p.titulo) + '" loading="lazy" decoding="async"></div>' : "") +
          '<div class="cms-post-body">' +
          (fecha(p.fecha) ? '<p class="cms-post-date">' + fecha(p.fecha) + "</p>" : "") +
          "<h3>" + esc(p.titulo) + "</h3>" +
          (p.texto ? "<p>" + para(p.texto) + "</p>" : "") +
          (link ? '<a class="cms-post-link" href="' + esc(link) + '" target="_blank" rel="noopener">Ver más →</a>' : "") +
          "</div></article>"
        );
      })
      .join("");
    sec.hidden = false;
  }

  /* ---------- Sapia: tarjetas de proyectos ---------- */
  var WA_SAPIA = "51915147367";
  function sapiaCards(list, ocultos) {
    var grid = document.querySelector("#proyectos .proj-grid");
    if (!grid || !list) return;
    grid.innerHTML = list
      .map(function (p) {
        var foto = safeUrl(p.foto);
        var ancla = /^#[\w-]+$/.test(p.ancla || "") ? p.ancla : "";
        var wa = "https://wa.me/" + WA_SAPIA + "?text=" + encodeURIComponent("Hola, quiero información de " + p.titulo);
        return (
          '<article class="proj reveal on">' +
          '<div class="proj-media">' +
          (foto ? '<img src="' + esc(foto) + '" alt="' + esc(p.fotoAlt || p.titulo) + '" loading="lazy" decoding="async"' + (p.fotoPos ? ' style="object-position:' + esc(p.fotoPos) + '"' : "") + "/>" : "") +
          (p.etiqueta ? '<span class="badge">' + esc(p.etiqueta) + "</span>" : "") +
          "</div>" +
          '<div class="proj-body">' +
          (p.subtitulo ? '<div class="proj-loc">' + esc(p.subtitulo) + "</div>" : "") +
          "<h3>" + esc(p.titulo) + "</h3>" +
          (p.puntos.filter(Boolean).length ? "<ul>" + p.puntos.filter(Boolean).map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>" : "") +
          '<div class="price">Consulta disponibilidad<small>Precios y formas de pago por WhatsApp</small></div>' +
          '<div class="btns">' +
          '<a class="btn btn-gold" href="' + wa + '" target="_blank" rel="noopener">' + waIcon() + "Consultar</a>" +
          (ancla && !ocultos.includes(ancla) ? '<a class="btn btn-line" href="' + ancla + '">Ver proyecto</a>' : "") +
          "</div></div></article>"
        );
      })
      .join("");
    // Proyectos ocultos: también su sección de detalle y su enlace del menú
    ocultos.forEach(function (a) {
      var s = document.querySelector(a);
      if (s) s.hidden = true;
      document.querySelectorAll('a[href="' + a + '"]').forEach(function (l) {
        (l.closest("li") || l).hidden = true;
      });
    });
    fillSapiaSelect(list.map(function (p) { return p.titulo; }));
  }

  function fillSapiaSelect(names) {
    var sel = document.getElementById("sf-proyecto");
    if (!sel || !names.length) return;
    var cur = sel.value;
    sel.innerHTML = '<option value="">Aún no sé, quiero asesoría</option>' + names.map(function (n) { return '<option>' + esc(n) + "</option>"; }).join("");
    sel.value = names.indexOf(cur) > -1 ? cur : "";
  }

  /* ---------- BMD Consulting: servicios y programas ---------- */
  var DEFAULT_ICON = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6-4.5-4.2 6.1-.7z"/></svg>';
  function consultingLists(listas) {
    var sv = document.querySelector("#servicios .sv6");
    if (sv && listas.servicios) {
      var icons = {};
      sv.querySelectorAll("article.card").forEach(function (a) {
        var h = a.querySelector("h3"), ic = a.querySelector(".ic");
        if (h && ic) icons[h.textContent.trim()] = ic.innerHTML;
      });
      sv.innerHTML = listas.servicios
        .map(function (s) {
          return (
            '<article class="card"><div class="ic">' + (icons[s.titulo] || DEFAULT_ICON) + "</div>" +
            "<h3>" + esc(s.titulo) + "</h3>" +
            (s.descripcion ? "<p>" + esc(s.descripcion) + "</p>" : "") +
            (s.puntos.filter(Boolean).length ? "<ul>" + s.puntos.filter(Boolean).map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>" : "") +
            '<a class="btn ghost" href="#agenda" data-cms-svc="' + esc(s.titulo) + '">' + esc(s.meta || "Quiero este servicio") + "</a></article>"
          );
        })
        .join("");
    }
    var pg = document.querySelector("#programas .pgg");
    if (pg && listas.programas) {
      pg.innerHTML = listas.programas
        .map(function (p) {
          return (
            '<article class="pg' + (p.destacado ? " star" : "") + '" data-line="' + esc(p.categoria || "ventas") + '">' +
            (p.etiqueta ? '<p class="pl">' + esc(p.etiqueta) + "</p>" : "") +
            "<h3>" + esc(p.titulo) + "</h3>" +
            (p.descripcion ? "<p>" + esc(p.descripcion) + "</p>" : "") +
            (p.meta ? '<p class="pm">' + esc(p.meta) + "</p>" : "") +
            '<a class="btn ghost" href="#agenda" data-cms-svc="' + esc(p.titulo) + '">Quiero este programa</a></article>'
          );
        })
        .join("");
      var todos = document.querySelector('.pgf button[data-f="todos"]');
      if (todos) todos.click();
    }
    // Opciones del formulario de la agenda
    var sel = document.getElementById("a-s");
    if (sel) {
      var cur = sel.value;
      var html = "<option>Aún no sé, quiero el diagnóstico</option>" + (listas.servicios || []).map(function (s) { return "<option>" + esc(s.titulo) + "</option>"; }).join("");
      if ((listas.programas || []).length) html += '<optgroup label="Programas">' + listas.programas.map(function (p) { return "<option>" + esc(p.titulo) + "</option>"; }).join("") + "</optgroup>";
      sel.innerHTML = html;
      for (var i = 0; i < sel.options.length; i++) if (sel.options[i].text === cur) sel.selectedIndex = i;
      sel.dispatchEvent(new Event("change"));
    }
  }
  // Botones de servicios/programas generados: eligen la opción en la agenda
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("[data-cms-svc]");
    if (!a) return;
    var v = a.getAttribute("data-cms-svc"), sel = document.getElementById("a-s");
    if (sel) {
      for (var i = 0; i < sel.options.length; i++) if (sel.options[i].text === v) sel.selectedIndex = i;
      sel.dispatchEvent(new Event("change"));
    }
    if (window.bmdTrack) window.bmdTrack("InteresServicio", { servicio: v });
  });

  /* ---------- Cargar contenido ---------- */
  function load() {
    var ctrl = window.AbortController ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, 8000);
    fetch(API + "/content/" + SITE, { signal: ctrl ? ctrl.signal : undefined })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        clearTimeout(timer);
        var c = d && d.content;
        if (!c) return;
        applyTexts(c.textos || {});
        if (SITE === "sapia") sapiaCards((c.listas || {}).proyectos, c.ocultos || []);
        if (SITE === "consulting") consultingLists(c.listas || {});
        applyPosts(c.posts || []);
      })
      .catch(function () {});
  }

  /* ---------- Leads ---------- */
  function sendLead(data) {
    var body = JSON.stringify(data);
    return fetch(API + "/lead/" + SITE, { method: "POST", headers: { "Content-Type": "application/json" }, body: body, keepalive: true })
      .then(function (r) { return r.json().catch(function () { return { ok: r.ok }; }); })
      .catch(function () { return { ok: false }; });
  }
  window.BMD_WEB.sendLead = sendLead;

  // Sapia: formulario de contacto
  function sapiaForm() {
    var f = document.getElementById("sapia-form");
    if (!f) return;
    fillSapiaSelect(
      Array.prototype.map.call(document.querySelectorAll("#proyectos .proj h3"), function (h) { return h.textContent.trim(); })
    );
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      var g = function (n) { return (f.elements[n] && f.elements[n].value || "").trim(); };
      var msg = f.querySelector(".sf-msg");
      var nombre = g("nombre"), cel = g("celular");
      if (nombre.length < 2 || cel.replace(/\D/g, "").length < 9) {
        msg.textContent = "Escribe tu nombre y un celular de 9 dígitos.";
        msg.className = "sf-msg err";
        return;
      }
      var proyecto = g("proyecto");
      var texto = "Hola, soy " + nombre + ". Quiero información" + (proyecto ? " de " + proyecto : " de los proyectos de Sapia") + "." + (g("mensaje") ? " " + g("mensaje") : "");
      // WhatsApp se abre dentro del clic (si no, el navegador lo bloquea)
      window.open("https://wa.me/" + WA_SAPIA + "?text=" + encodeURIComponent(texto), "_blank", "noopener");
      var btn = f.querySelector("button[type=submit]");
      btn.disabled = true;
      sendLead({ nombre: nombre, celular: cel, email: g("email"), proyecto: proyecto, mensaje: g("mensaje"), web: g("web") }).then(function (r) {
        btn.disabled = false;
        if (r && r.ok) {
          f.reset();
          msg.textContent = "¡Gracias, " + nombre.split(" ")[0] + "! Recibimos tus datos y te escribimos por WhatsApp para coordinar tu visita.";
          msg.className = "sf-msg ok";
          if (window.fbq) window.fbq("track", "Lead", { proyecto: proyecto || "general" });
        } else {
          msg.textContent = (r && r.error) || "No pudimos registrar tus datos, pero puedes seguir por WhatsApp.";
          msg.className = "sf-msg err";
        }
      });
    });
  }

  // BMD Consulting: la agenda del diagnóstico también queda registrada en RENATA
  function consultingForm() {
    var send = document.getElementById("a-send");
    if (!send) return;
    send.addEventListener("click", function (e) {
      if (e.defaultPrevented) return; // faltan datos: el formulario ya muestra el aviso
      var v = function (id) { var el = document.getElementById(id); return el ? el.value.trim() : ""; };
      var detalle = "";
      try { detalle = decodeURIComponent((send.getAttribute("href").split("?text=")[1] || "").replace(/\+/g, " ")); } catch (x) {}
      sendLead({
        nombre: v("a-n"),
        celular: v("a-c"),
        empresa: v("a-e"),
        rubro: v("a-r"),
        detalle: detalle.replace(/^Hola BMD Consulting, /, ""),
        web: v("a-web"),
      });
    });
  }

  function init() {
    if (SITE === "sapia") sapiaForm();
    if (SITE === "consulting") consultingForm();
    load();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
