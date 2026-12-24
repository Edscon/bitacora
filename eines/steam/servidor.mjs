/* La peça que fa possible el botó «Connecta amb Steam»: un Worker de Cloudflare.
   Steam només diu qui ets i quins jocs tens a un servidor, i la web no en té cap.
     /entrar    porta a l'inici de sessió de Steam
     /tornada   comprova amb Steam que l'inici de sessió és de debò i torna a la web amb un passi de deu minuts
     /jocs      amb el passi, dona la llista de jocs d'aquell compte, amb el dia que va començar cadascun (first_playtime)
   No desa res. La clau de Steam (STEAM_KEY) només és aquí: ni la web ni el navegador no la veuen mai. */
const STEAM = "https://steamcommunity.com/openid/login", NS = "http://specs.openid.net/auth/2.0";
const SIGNATS = "signed,op_endpoint,claimed_id,identity,return_to,response_nonce,assoc_handle";
const DURADA = 600;   /* segons que val el passi */

const text = new TextEncoder();
async function clauDe(env) { return crypto.subtle.importKey("raw", text.encode("passi:" + env.STEAM_KEY), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]); }
const aHex = (b) => Array.from(new Uint8Array(b), (x) => x.toString(16).padStart(2, "0")).join("");
async function ferPassi(env, compte) {
  const cos = compte + "." + (Math.floor(Date.now() / 1000) + DURADA);
  return cos + "." + aHex(await crypto.subtle.sign("HMAC", await clauDe(env), text.encode(cos)));
}
/* El compte del passi, o null si no l'hem fet nosaltres o ha caducat. */
async function llegirPassi(env, passi) {
  const m = /^(7656\d{13})\.(\d{10})\.([0-9a-f]{64})$/.exec(passi || "");
  if (!m || Number(m[2]) < Date.now() / 1000) return null;
  const signatura = Uint8Array.from(m[3].match(/../g), (x) => parseInt(x, 16));
  return (await crypto.subtle.verify("HMAC", await clauDe(env), signatura, text.encode(m[1] + "." + m[2]))) ? m[1] : null;
}

/* Qui ha iniciat la sessió, preguntant-ho a Steam. Null si alguna cosa no quadra. */
async function comprovar(url, tornada) {
  const q = (k) => url.searchParams.get("openid." + k) || "";
  const m = /^https:\/\/steamcommunity\.com\/openid\/id\/(7656\d{13})\/?$/.exec(q("claimed_id"));
  if (!m || q("mode") !== "id_res" || q("ns") !== NS || q("identity") !== q("claimed_id") || q("op_endpoint") !== STEAM || q("signed") !== SIGNATS || q("return_to") !== tornada) return null;
  const dades = new URLSearchParams();
  url.searchParams.forEach((v, k) => { if (k.startsWith("openid.")) dades.set(k, v); });
  dades.set("openid.mode", "check_authentication");
  const r = await fetch(STEAM, { method: "POST", body: dades });
  return r.ok && /^is_valid:true$/m.test(await r.text()) ? m[1] : null;
}

/* El que contesta Steam sobre els jocs d'un compte. */
const demanar = (env, que, mes) => fetch("https://api.steampowered.com/IPlayerService/" + que + "/v1/?" + new URLSearchParams(Object.assign({ key: env.STEAM_KEY, format: "json" }, mes)));

/* Steam diu en un altre lloc quin dia es va començar cada joc, i només del compte de qui és la clau: es posa a la llista si
   és el mateix que ha iniciat la sessió (coincideix l'últim instant que es va jugar a algun joc). */
const PRIMERS = ["first_playtime", "first_windows_playtime", "first_mac_playtime", "first_linux_playtime", "first_deck_playtime"], DE_DEBO = 1041379200;
function posarDies(llista, dies) {
  const jocs = (llista.response || {}).games || [], per = new Map(((dies.response || {}).games || []).map((g) => [g.appid, g]));
  if (!jocs.some((g) => g.rtime_last_played > DE_DEBO && (per.get(g.appid) || {}).last_playtime === g.rtime_last_played)) return;
  jocs.forEach((g) => {
    const x = per.get(g.appid) || {}, sabuts = PRIMERS.map((k) => x[k]).filter((s) => s > DE_DEBO);
    if (sabuts.length) g.first_playtime = Math.min(...sabuts);
  });
}

const porta = (on) => new Response(null, { status: 302, headers: { Location: on, "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" } });

export default {
  async fetch(peticio, env) {
    const url = new URL(peticio.url), origen = new URL(env.WEB).origin;
    /* només la nostra web pot llegir les respostes */
    const cap = { "Access-Control-Allow-Origin": origen, "Access-Control-Allow-Headers": "Authorization", "Cache-Control": "no-store", Vary: "Origin", "Content-Type": "application/json" };
    const diu = (codi, cos) => new Response(cos, { status: codi, headers: cap });
    if (peticio.method === "OPTIONS") return new Response(null, { status: 204, headers: cap });
    if (peticio.method !== "GET") return diu(405, "{}");

    const estat = url.searchParams.get("estat") || "", tornada = url.origin + "/tornada?estat=" + estat;
    if ((url.pathname === "/entrar" || url.pathname === "/tornada") && !/^[0-9a-f]{32}$/.test(estat)) return porta(env.WEB + "#steam-no=estat");
    if (url.pathname === "/entrar") {
      const tria = NS + "/identifier_select";
      return porta(STEAM + "?" + new URLSearchParams({ "openid.ns": NS, "openid.mode": "checkid_setup", "openid.return_to": tornada, "openid.realm": url.origin, "openid.identity": tria, "openid.claimed_id": tria }));
    }
    if (url.pathname === "/tornada") {
      let compte = null;
      try { compte = await comprovar(url, tornada); } catch (e) {}
      return porta(env.WEB + (compte ? "#steam=" + (await ferPassi(env, compte)) + "&estat=" + estat : "#steam-no=" + (url.searchParams.get("openid.mode") === "cancel" ? "cancel" : "steam")));
    }
    if (url.pathname === "/jocs") {
      const compte = await llegirPassi(env, (peticio.headers.get("Authorization") || "").replace(/^Bearer /, ""));
      if (!compte) return diu(401, "{}");
      try {
        const [r, d] = await Promise.all([demanar(env, "GetOwnedGames", { steamid: compte, include_appinfo: "1", include_played_free_games: "1" }), demanar(env, "ClientGetLastPlayedTimes").catch(() => null)]);
        if (!r.ok) return diu(502, "{}");
        const llista = await r.json();
        try { posarDies(llista, await d.json()); } catch (e) {}   /* (sense els dies, la llista val igual) */
        return diu(200, JSON.stringify(llista));
      } catch (e) { return diu(502, "{}"); }
    }
    return diu(404, "{}");
  }
};
