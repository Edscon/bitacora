/* Buscar de una vez las portadas que faltan. Se pregunta por cada ficha a las fuentes de su categoría, de una en una, y se
   enseña lo que sale antes de guardar nada. Con la portada llega lo que la ficha tenga vacío y la fuente sepa (el autor, el
   año, los géneros…). Lo que ya está escrito no se toca. */
(function () {
  "use strict";
  var P = window.htmPreact, html = P.html, useState = P.useState, useEffect = P.useEffect, useRef = P.useRef, t = MR.t, U = MR.ui, Icono = U.Icono;

  var MUCHO = 10;   /* cuántas veces más conocida tiene que ser una obra para no dudar entre las que se llaman igual */

  /* Las fichas de una lista a las que se les puede buscar portada */
  function sinPortada(fichas) {
    return fichas.filter(function (f) { return !f.portada && MR.entendida(f) && MR.sugerencias.hayPortadas(f.categoria) && String(f.titulo || "").trim().length >= MR.sugerencias.MIN; });
  }
  /* → { obra, imagen (o null), mas, titulo, linea, campos (lo que se pondría), seguro } | null (no hay, o no trae nada nuevo).
     seguro: se llama igual y no hay otra que pueda ser, o las demás no las conoce casi nadie. Si no contesta nadie, falla con { espera }. dejar(f): recibe cómo pararlo. */
  function buscarUna(f, dejar) {
    return new Promise(function (ok, mal) {
      dejar(MR.sugerencias.buscar(f.categoria, f.titulo, function (r) {
        if (r.cargando) return;
        if (r.fallo) { mal({ espera: r.espera || 3000 }); return; }
        /* primero, las que se llaman igual; de esas, la del mismo año o autor, si la ficha lo dice */
        var k = MR.claveTitulo(f.titulo), cola = r.lista.map(function (s, i) { return { s: s, i: i, igual: MR.claveTitulo(s.titulo) === k, casa: MR.coinciden(f, s) }; })
          .sort(function (a, b) { return b.igual - a.igual || b.casa - a.casa || a.i - b.i; });
        var iguales = cola.filter(function (x) { return x.igual; }), mejores = iguales.filter(function (x) { return x.casa === iguales[0].casa; });
        var seguro = mejores.length > 0 && mejores[0].casa >= 0 && (mejores.length === 1 || mejores[0].s.fama > MUCHO * (mejores[1].s.fama || 1));
        if (r.aMedias && !seguro) { mal({ espera: r.espera }); return; }   /* (puede que la tenga quien no ha contestado) */
        cola = seguro ? [mejores[0]] : (iguales.length ? iguales : cola).slice(0, 3);
        function dar(s, im) {
          /* (los géneros de algunas fuentes se piden aparte; si no llegan, se sigue sin ellos) */
          (s.completar ? s.completar().catch(function () { return {}; }) : Promise.resolve({})).then(function (mas) {
            var x = MR.sugerencias.rellenar(f, s, im, mas);
            ok(x.campos.length ? { obra: s, imagen: im, mas: mas, titulo: x.ficha.titulo, linea: s.linea || "", campos: x.campos, seguro: seguro } : null);
          });
        }
        (function sigue(i) {
          if (i >= cola.length) { if (seguro) dar(cola[0].s, null); else ok(null); return; }   /* (es esa, aunque no tenga portada: valen sus datos) */
          MR.sugerencias.elegirImagen(cola[i].s).then(function (im) {
            if (im) dar(cola[i].s, im); else sigue(i + 1);
          }, function () { sigue(i + 1); });
        })(0);
      }));
    });
  }

  /* p: fichas (ids), alCerrar */
  U.HojaPortadas = function (p) {
    var eF = useState(function () { return sinPortada(p.fichas.map(MR.store.ficha).filter(Boolean)); }), fichas = eF[0];   /* las de cuando se abrió */
    var e1 = useState({}), hallado = e1[0], setHallado = e1[1];   /* id → { imagen… } | { nada } */
    var e2 = useState({}), fuera = e2[0], setFuera = e2[1];       /* las que no están marcadas */
    var e3 = useState("buscando"), fase = e3[0], setFase = e3[1]; /* buscando | parada | hecha */
    var e4 = useState(false), ocupado = e4[0], setOcupado = e4[1];
    var vivo = useRef(true), parar = useRef(null), reloj = useRef(0), ya = useRef({});
    useEffect(function () {
      vivo.current = true; buscar();
      return function () { vivo.current = false; clearTimeout(reloj.current); if (parar.current) parar.current(); };
    }, []);
    function buscar() {
      var cola = fichas.filter(function (f) { return !ya.current[f.id]; }), fallos = 0, esperado = false;
      setFase("buscando");
      (function sigue() {
        var f = cola[0];
        if (!vivo.current) return;
        if (!f) { setFase("hecha"); return; }
        buscarUna(f, function (d) { parar.current = d; }).then(function (r) {
          if (!vivo.current) return;
          fallos = 0; cola.shift();
          ya.current[f.id] = r || { nada: true };
          setHallado(Object.assign({}, ya.current));
          if (r && !r.seguro) setFuera(function (x) { var n = Object.assign({}, x); n[f.id] = true; return n; });
          reloj.current = setTimeout(sigue, 250);   /* (sin prisa: son servicios gratuitos) */
        }, function (e) {
          if (!vivo.current) return;
          /* Esa se deja para el final y se prueba con las otras. Si fallan tres seguidas, o las que quedan, se espera lo
             que piden y se sigue solo; si vuelve a pasar, o piden mucho, se para. */
          cola.push(cola.shift());
          if (++fallos < Math.min(3, cola.length)) { reloj.current = setTimeout(sigue, 250); return; }
          if (esperado || e.espera > 65000) { setFase("parada"); return; }
          esperado = true; fallos = 0;
          reloj.current = setTimeout(sigue, e.espera);
        });
      })();
    }
    var con = fichas.filter(function (f) { return hallado[f.id] && !hallado[f.id].nada; });
    var nada = fichas.filter(function (f) { return hallado[f.id] && hallado[f.id].nada; });
    var elegidas = con.filter(function (f) { return !fuera[f.id]; }), dudas = con.filter(function (f) { return !hallado[f.id].seguro; }).length, vistas = con.length + nada.length;
    async function guardar() {
      setOcupado(true);
      var antes = [], nuevas = [];
      elegidas.forEach(function (f) {
        /* (como está ahora: puede haber cambiado mientras tanto, quizá en otro aparato) */
        var a = MR.store.ficha(f.id), h = hallado[f.id], x = a && !a.borrado ? MR.sugerencias.rellenar(a, h.obra, h.imagen, h.mas) : null;
        if (x && x.campos.length) { antes.push(a); nuevas.push(x.ficha); }
      });
      try {
        var hechas = nuevas.length ? await MR.store.guardarVarias(nuevas) : [];
        p.alCerrar();
        MR.avisar(MR.plural(nuevas.length, "ficha completada", "fichas completadas"), { accion: nuevas.length ? { texto: t("Deshacer"), hacer: function () {
          /* solo las que nadie ha vuelto a tocar desde entonces */
          MR.store.guardarVarias(antes.filter(function (x) { var d = hechas.find(function (y) { return y.id === x.id; }), a = MR.store.ficha(x.id); return d && a && a.modificado === d.modificado; })).catch(MR.avisarFallo);
        } } : null });
      } catch (e) { console.warn(e); setOcupado(false); MR.avisarFallo(e); }
    }
    return html`<${U.Hoja} titulo=${t("Portadas que faltan")} alCerrar=${p.alCerrar} id="portadas-cuerpo" pie=${con.length > 0 && html`
      <button type="button" class="boton" data-accion="portadas-guardar" disabled=${ocupado || !elegidas.length} onClick=${guardar}>${ocupado ? t("Guardando…") : t("Guardar {n}", { n: elegidas.length })}</button>`}>
      <div class="traer-pasos" data-portadas=${fase}>
        <p role="status">${fase === "buscando" ? t("Buscando… {n} de {total}", { n: Math.min(vistas + 1, fichas.length), total: fichas.length })
          : fase === "parada" ? t("Han dejado de contestar. Lo encontrado se puede guardar ya.")
          : con.length ? MR.plural(con.length, "encontrada", "encontradas") : t("No he encontrado ninguna.")}</p>
        ${fase === "buscando" && html`<progress max=${fichas.length} value=${vistas} aria-label=${t("Buscando…")}></progress>`}
        ${fase === "parada" && html`<div class="acciones"><button type="button" class="boton secundario pequeno" data-accion="portadas-seguir" onClick=${buscar}><${Icono} n="buscar" t=${15} />${t("Seguir buscando")}</button></div>`}
        <p class="ayuda">${t("Con la portada se rellena lo que esté vacío: el autor, el año, los géneros… Lo que has escrito tú no cambia.")}${dudas > 0 && " " + t("Las que no están claras salen sin marcar: mira si son la tuya.")}</p>
        ${con.length > 0 && html`<${U.ListaElegir} grupos=${[{ id: "portadas", cosas: con.map(function (f) {
          var h = hallado[f.id], otro = MR.claveTitulo(h.obra.titulo) === MR.claveTitulo(f.titulo) ? "" : h.obra.titulo;
          return { clave: f.id, titulo: h.titulo, imagen: MR.sugerencias.muestra(h.imagen), sub: [otro, h.linea, h.imagen ? "" : t("Sin portada")].filter(Boolean).join(" · ") };
        }) }]} fuera=${fuera} poner=${setFuera} />`}
        ${nada.length > 0 && html`<p class="ayuda" data-nada=${nada.length}>${t("Sin encontrar: {titulos}. Puedes subir una foto desde cada ficha.", { titulos: nada.map(function (f) { return f.titulo; }).join(", ") })}</p>`}
      </div>
    </${U.Hoja}>`;
  };
  MR.portadas = { faltan: sinPortada };
})();
