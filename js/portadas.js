/* Buscar de una vez las portadas que faltan. Se pregunta por cada ficha a las fuentes de su categoría, de una en una, y se
   enseña lo que sale antes de guardar nada. Solo se pone la portada: el resto de la ficha no se toca. */
(function () {
  "use strict";
  var P = window.htmPreact, html = P.html, useState = P.useState, useEffect = P.useEffect, useRef = P.useRef, t = MR.t, U = MR.ui, Icono = U.Icono;

  /* Las fichas de una lista a las que se les puede buscar portada */
  function sinPortada(fichas) {
    return fichas.filter(function (f) { return !f.portada && MR.entendida(f) && MR.sugerencias.hayPortadas(f.categoria) && String(f.titulo || "").trim().length >= MR.sugerencias.MIN; });
  }
  /* → { imagen, titulo, linea, seguro } | null (no hay). seguro: se llama igual y no hay otra obra que se llame así.
     Si no contesta nadie, falla con { espera }. dejar(f): recibe cómo pararlo. */
  function buscarUna(f, dejar) {
    return new Promise(function (ok, mal) {
      dejar(MR.sugerencias.buscar(f.categoria, f.titulo, function (r) {
        if (r.cargando) return;
        if (r.fallo) { mal({ espera: r.espera || 3000 }); return; }
        var k = MR.claveTitulo(f.titulo), iguales = r.lista.filter(function (s) { return MR.claveTitulo(s.titulo) === k; });
        var cola = (iguales.length ? iguales : r.lista).slice(0, 3);
        (function sigue(i) {
          if (i >= cola.length) { ok(null); return; }
          MR.sugerencias.elegirImagen(cola[i]).then(function (im) {
            if (!im) { sigue(i + 1); return; }
            ok({ imagen: im, titulo: cola[i].titulo, linea: cola[i].linea || "", seguro: iguales.length === 1 });
          }, function () { sigue(i + 1); });
        })(0);
      }));
    });
  }

  /* p: fichas (ids), alCerrar */
  U.HojaPortadas = function (p) {
    var eF = useState(function () { return sinPortada(p.fichas.map(MR.store.ficha).filter(Boolean)); }), fichas = eF[0];   /* las de cuando se abrió */
    var e1 = useState({}), hallado = e1[0], setHallado = e1[1];   /* id → { imagen… } | { nada } */
    var e2 = useState({}), marcas = e2[0], setMarcas = e2[1];     /* id → sí o no, cuando se ha tocado */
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
    function marcada(f) { var h = hallado[f.id]; return !!h && !h.nada && (marcas[f.id] === undefined ? h.seguro : marcas[f.id]); }
    var con = fichas.filter(function (f) { return hallado[f.id] && !hallado[f.id].nada; });
    var nada = fichas.filter(function (f) { return hallado[f.id] && hallado[f.id].nada; });
    var elegidas = con.filter(marcada), dudas = con.filter(function (f) { return !hallado[f.id].seguro; }).length, vistas = con.length + nada.length;
    async function guardar() {
      setOcupado(true);
      var antes = [], nuevas = [];
      elegidas.forEach(function (f) {
        var a = MR.store.ficha(f.id), im = hallado[f.id].imagen;
        if (!a || a.portada || a.borrado) return;   /* (se ha cambiado mientras tanto, quizá en otro aparato) */
        var x = MR.clonar(a); x.portada = im.ligera || im.portada; antes.push(a); nuevas.push(x);
      });
      try {
        var hechas = nuevas.length ? await MR.store.guardarVarias(nuevas) : [];
        p.alCerrar();
        MR.avisar(MR.plural(nuevas.length, "portada puesta", "portadas puestas"), { accion: nuevas.length ? { texto: t("Deshacer"), hacer: function () {
          /* solo las que nadie ha vuelto a tocar desde entonces */
          MR.store.guardarVarias(antes.filter(function (x) { var d = hechas.find(function (y) { return y.id === x.id; }), a = MR.store.ficha(x.id); return d && a && a.modificado === d.modificado; })).catch(MR.avisarFallo);
        } } : null });
      } catch (e) { console.warn(e); setOcupado(false); MR.avisarFallo(e); }
    }
    return html`<${U.Hoja} titulo=${t("Portadas que faltan")} alCerrar=${p.alCerrar} id="portadas-cuerpo" pie=${con.length > 0 && html`
      <button type="button" class="boton" data-accion="portadas-guardar" disabled=${ocupado || !elegidas.length} onClick=${guardar}>${ocupado ? t("Guardando…") : t("Guardar {n}", { n: elegidas.length })}</button>`}>
      <div class="steam-pasos" data-portadas=${fase}>
        <p role="status">${fase === "buscando" ? t("Buscando… {n} de {total}", { n: Math.min(vistas + 1, fichas.length), total: fichas.length })
          : fase === "parada" ? t("Han dejado de contestar. Lo encontrado se puede guardar ya.")
          : con.length ? MR.plural(con.length, "portada encontrada", "portadas encontradas") : t("No he encontrado ninguna.")}</p>
        ${fase === "buscando" && html`<progress max=${fichas.length} value=${vistas} aria-label=${t("Buscando…")}></progress>`}
        ${fase === "parada" && html`<div class="acciones"><button type="button" class="boton secundario pequeno" data-accion="portadas-seguir" onClick=${buscar}><${Icono} n="buscar" t=${15} />${t("Seguir buscando")}</button></div>`}
        ${dudas > 0 && html`<p class="ayuda">${t("Las que no están claras salen sin marcar: mira si son la tuya.")}</p>`}
        ${con.length > 0 && html`<div class="lista">${con.map(function (f) {
          var h = hallado[f.id], si = marcada(f), otro = MR.claveTitulo(h.titulo) === MR.claveTitulo(f.titulo) ? "" : h.titulo;
          return html`<div class=${"fila steam-juego" + (si ? " elegida" : "")} key=${f.id} data-de=${f.titulo}>
            <button type="button" class="fila-cuerpo steam-marca" aria-pressed=${si} onClick=${function () { var x = Object.assign({}, marcas); x[f.id] = !si; setMarcas(x); }}>
              <span class="marca-elegir">${si && html`<${Icono} n="hecho" t=${16} />`}</span>
              <img class="portada-hallada" src=${MR.sugerencias.muestra(h.imagen)} alt="" referrerpolicy="no-referrer" />
              <span><span class="fila-titulo">${f.titulo}</span><span class="fila-sub">${[otro, h.linea].filter(Boolean).join(" · ")}</span></span></button></div>`; })}</div>`}
        ${nada.length > 0 && html`<p class="ayuda" data-nada=${nada.length}>${t("Sin encontrar: {titulos}. Puedes subir una foto desde cada ficha.", { titulos: nada.map(function (f) { return f.titulo; }).join(", ") })}</p>`}
      </div>
    </${U.Hoja}>`;
  };
  MR.portadas = { faltan: sinPortada };
})();
