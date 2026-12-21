"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
var __esm = (fn, res) => function __init() {
  return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// server/src/env.ts
var import_node_fs, import_node_path, candidatos;
var init_env = __esm({
  "server/src/env.ts"() {
    "use strict";
    import_node_fs = require("node:fs");
    import_node_path = __toESM(require("node:path"), 1);
    candidatos = [
      import_node_path.default.resolve(process.cwd(), ".env"),
      // Quando o app roda de uma subpasta (ex.: .build/app.js chamado da raiz).
      import_node_path.default.resolve(process.cwd(), "..", ".env")
    ];
    for (const arquivo of candidatos) {
      if (!(0, import_node_fs.existsSync)(arquivo)) continue;
      try {
        process.loadEnvFile(arquivo);
        break;
      } catch (e) {
        console.error(`[queops] n\xE3o consegui ler ${arquivo}:`, e instanceof Error ? e.message : e);
      }
    }
  }
});

// server/src/config.ts
function env(name, fallback = "") {
  const v = process.env[name];
  return v === void 0 || v === "" ? fallback : v;
}
function detectPublicDir() {
  for (const pasta of ["public", "dist"]) {
    if ((0, import_node_fs2.existsSync)(import_node_path2.default.join(process.cwd(), pasta, "index.html"))) return pasta;
  }
  return "public";
}
function pastaDuravel(nomeRelativo, nomeFora, cwd = process.cwd()) {
  const caminho = cwd.replace(/\\/g, "/");
  const corte = caminho.indexOf("/hbuilds/versions/");
  if (corte === -1) return nomeRelativo;
  return import_node_path2.default.join(caminho.slice(0, corte), nomeFora);
}
function envBool(name, fallback) {
  const v = process.env[name];
  if (v === void 0 || v === "") return fallback;
  return ["1", "true", "yes", "on"].includes(v.toLowerCase());
}
function configProblems() {
  const p = [];
  if (!config.db.database) p.push("DB_NAME n\xE3o definido.");
  if (!config.db.user) p.push("DB_USER n\xE3o definido.");
  if (!config.db.password) p.push("DB_PASS n\xE3o definido.");
  if (!config.appKey) {
    p.push(`APP_KEY n\xE3o definida. Gere com: node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`);
  } else {
    const raw = Buffer.from(config.appKey, "base64");
    if (raw.length !== 32) p.push("APP_KEY inv\xE1lida: precisa ser 32 bytes em base64.");
  }
  return p;
}
function configWarnings() {
  const avisos = [];
  const dentroDaVersao = /* @__PURE__ */ __name((pasta) => /[/\\]hbuilds[/\\]versions[/\\]/.test(import_node_path2.default.resolve(process.cwd(), pasta)), "dentroDaVersao");
  for (const [nome, pasta] of [
    ["MIDIA_DIR", config.midiaDir],
    ["NOTAS_DIR", config.notasDir]
  ]) {
    if (!dentroDaVersao(pasta)) continue;
    avisos.push(
      `${nome} aponta para dentro do diret\xF3rio de vers\xE3o (${pasta}). A hospedagem descarta esse diret\xF3rio inteiro a cada publica\xE7\xE3o, e tudo que estiver ali some junto \u2014 foi assim que 1.398 fotos de produto se perderam. Aponte para um caminho absoluto fora de hbuilds/.`
    );
  }
  return avisos;
}
var import_node_fs2, import_node_path2, config;
var init_config = __esm({
  "server/src/config.ts"() {
    "use strict";
    init_env();
    import_node_fs2 = require("node:fs");
    import_node_path2 = __toESM(require("node:path"), 1);
    __name(env, "env");
    __name(detectPublicDir, "detectPublicDir");
    __name(pastaDuravel, "pastaDuravel");
    __name(envBool, "envBool");
    config = {
      env: env("APP_ENV", "production") === "development" ? "development" : "production",
      get isProd() {
        return this.env === "production";
      },
      port: Number(env("PORT", "3000")) || 3e3,
      host: env("HOST", "0.0.0.0"),
      db: {
        host: env("DB_HOST", "localhost"),
        port: Number(env("DB_PORT", "3306")) || 3306,
        database: env("DB_NAME"),
        user: env("DB_USER"),
        password: env("DB_PASS")
      },
      appKey: env("APP_KEY"),
      appUrl: env("APP_URL", "https://queopspiramides.com.br"),
      secureCookies: envBool("SECURE_COOKIES", true),
      publicDir: env("PUBLIC_DIR", "") || detectPublicDir(),
      midiaDir: env("MIDIA_DIR", "") || pastaDuravel("midia", "queops_midia"),
      notasDir: env("NOTAS_DIR", "") || pastaDuravel("notas", "queops_notas"),
      trustProxy: envBool("TRUST_PROXY", true)
    };
    __name(configProblems, "configProblems");
    __name(configWarnings, "configWarnings");
  }
});

// server/src/errors.ts
function fail(message, status = 400, code = "bad_request", cause) {
  throw new ApiError(message, status, code, cause);
}
var ApiError;
var init_errors = __esm({
  "server/src/errors.ts"() {
    "use strict";
    ApiError = class extends Error {
      static {
        __name(this, "ApiError");
      }
      status;
      code;
      constructor(message, status = 400, code = "bad_request", cause) {
        super(message);
        this.name = "ApiError";
        this.status = status;
        this.code = code;
        if (cause !== void 0) this.cause = cause;
      }
    };
    __name(fail, "fail");
  }
});

// server/src/crypto.ts
function appKey() {
  if (cached) return cached;
  if (!config.appKey) {
    fail(
      `APP_KEY n\xE3o configurada. Gere com: node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`,
      500,
      "missing_app_key"
    );
  }
  const key = Buffer.from(config.appKey, "base64");
  if (key.length !== 32) {
    fail("APP_KEY inv\xE1lida: precisa ser 32 bytes em base64.", 500, "invalid_app_key");
  }
  return cached = key;
}
function encryptPayload(data) {
  const iv = (0, import_node_crypto.randomBytes)(12);
  const c = (0, import_node_crypto.createCipheriv)(CIPHER, appKey(), iv);
  const body2 = Buffer.concat([c.update(JSON.stringify(data), "utf8"), c.final()]);
  const tag = c.getAuthTag();
  return `v1.${iv.toString("base64")}.${tag.toString("base64")}.${body2.toString("base64")}`;
}
function decryptPayload(blob) {
  if (typeof blob !== "string" || blob === "") return {};
  const parts = blob.split(".");
  if (parts.length !== 4 || parts[0] !== "v1") return {};
  try {
    const iv = Buffer.from(parts[1], "base64");
    const tag = Buffer.from(parts[2], "base64");
    const body2 = Buffer.from(parts[3], "base64");
    if (iv.length !== 12 || tag.length !== 16) return {};
    const d = (0, import_node_crypto.createDecipheriv)(CIPHER, appKey(), iv);
    d.setAuthTag(tag);
    const plain = Buffer.concat([d.update(body2), d.final()]).toString("utf8");
    const parsed = JSON.parse(plain);
    return parsed !== null && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
  } catch {
    console.error("[queops] payload de integra\xE7\xE3o n\xE3o p\xF4de ser decifrado (chave trocada?)");
    return {};
  }
}
function safeEqual(a, b) {
  const ba = Buffer.from(a, "utf8");
  const bb = Buffer.from(b, "utf8");
  if (ba.length !== bb.length || ba.length === 0) return false;
  return (0, import_node_crypto.timingSafeEqual)(ba, bb);
}
var import_node_crypto, CIPHER, cached;
var init_crypto = __esm({
  "server/src/crypto.ts"() {
    "use strict";
    import_node_crypto = require("node:crypto");
    init_config();
    init_errors();
    CIPHER = "aes-256-gcm";
    cached = null;
    __name(appKey, "appKey");
    __name(encryptPayload, "encryptPayload");
    __name(decryptPayload, "decryptPayload");
    __name(safeEqual, "safeEqual");
  }
});

// server/src/db.ts
function getPool() {
  if (pool) return pool;
  pool = import_promise.default.createPool({
    host: config.db.host,
    port: config.db.port,
    user: config.db.user,
    password: config.db.password,
    database: config.db.database,
    charset: "utf8mb4",
    timezone: "-03:00",
    dateStrings: true,
    decimalNumbers: true,
    waitForConnections: true,
    // A Hostinger limita conexões simultâneas por usuário de banco; 10 é
    // folgado para uma loja e continua longe do teto do plano.
    connectionLimit: Number(process.env.DB_POOL ?? 10) || 10,
    maxIdle: 4,
    idleTimeout: 6e4,
    enableKeepAlive: true,
    namedPlaceholders: false
  });
  return pool;
}
async function closePool() {
  if (pool) {
    const p = pool;
    pool = null;
    await p.end();
  }
}
function rethrow(e) {
  const err = e;
  const conexao = [
    "ECONNREFUSED",
    "ENOTFOUND",
    "ETIMEDOUT",
    "EHOSTUNREACH",
    "ER_ACCESS_DENIED_ERROR",
    "ER_BAD_DB_ERROR",
    "ER_DBACCESS_DENIED_ERROR",
    "PROTOCOL_CONNECTION_LOST"
  ];
  if (err.code && conexao.includes(err.code)) {
    console.error("[queops] falha ao conectar no MySQL:", err.code, err.message);
    fail("N\xE3o foi poss\xEDvel conectar ao banco de dados.", 503, "db_unavailable", e);
  }
  throw e;
}
function wrap(exec, lastIdRef) {
  return {
    async all(sql, params = []) {
      try {
        const [rows] = await exec(sql, params);
        return rows;
      } catch (e) {
        rethrow(e);
      }
    },
    async one(sql, params = []) {
      const rows = await this.all(sql, params);
      return rows.length ? rows[0] : null;
    },
    async run(sql, params = []) {
      try {
        const [res] = await exec(sql, params);
        const header = res;
        if (header.insertId) lastIdRef.value = Number(header.insertId);
        return Number(header.affectedRows ?? 0);
      } catch (e) {
        rethrow(e);
      }
    },
    lastId() {
      return lastIdRef.value;
    }
  };
}
async function transaction(fn) {
  let conn;
  try {
    conn = await getPool().getConnection();
  } catch (e) {
    rethrow(e);
  }
  const ref = { value: 0 };
  const tx = wrap((sql, params) => conn.execute(sql, params), ref);
  try {
    await conn.beginTransaction();
    const out = await fn(tx, conn);
    await conn.commit();
    return out;
  } catch (e) {
    try {
      await conn.rollback();
    } catch {
    }
    throw e;
  } finally {
    conn.release();
  }
}
async function nextCounter(exec, name) {
  await exec.run(
    `INSERT INTO counters (name, value) VALUES (?, 1)
     ON DUPLICATE KEY UPDATE value = value + 1`,
    [name]
  );
  const row = await exec.one("SELECT value FROM counters WHERE name = ?", [name]);
  return Number(row?.value ?? 1);
}
function placeholders(n) {
  return new Array(n).fill("?").join(",");
}
var import_promise, pool, poolRef, q;
var init_db = __esm({
  "server/src/db.ts"() {
    "use strict";
    import_promise = __toESM(require("mysql2/promise"), 1);
    init_config();
    init_errors();
    pool = null;
    __name(getPool, "getPool");
    __name(closePool, "closePool");
    __name(rethrow, "rethrow");
    __name(wrap, "wrap");
    poolRef = { value: 0 };
    q = wrap(
      (sql, params) => getPool().execute(sql, params),
      poolRef
    );
    __name(transaction, "transaction");
    __name(nextCounter, "nextCounter");
    __name(placeholders, "placeholders");
  }
});

// server/src/http.ts
function body(req) {
  const b = req.body;
  return b !== null && typeof b === "object" && !Array.isArray(b) ? b : {};
}
function jsonOk(res, data, status = 200) {
  res.status(status);
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Cache-Control", "no-store");
  res.send(JSON.stringify(data));
}
function bodyStr(b, key, def = "", max = 500) {
  const v = b?.[key];
  if (v === void 0 || v === null) return def;
  if (typeof v === "object") return def;
  return String(v).trim().slice(0, max);
}
function bodyFloat(b, key, def = 0) {
  const v = b?.[key];
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string" && v.trim() !== "" && Number.isFinite(Number(v))) return Number(v);
  return def;
}
function bodyInt(b, key, def = 0) {
  const v = bodyFloat(b, key, Number.NaN);
  return Number.isFinite(v) ? Math.trunc(v) : def;
}
function bodyBool(b, key, def = false) {
  if (!b || !Object.prototype.hasOwnProperty.call(b, key)) return def;
  const v = b[key];
  if (typeof v === "boolean") return v;
  if (typeof v === "number") return v !== 0;
  if (typeof v === "string") {
    const s = v.trim().toLowerCase();
    if (["1", "true", "yes", "on"].includes(s)) return true;
    if (["0", "false", "no", "off", ""].includes(s)) return false;
  }
  return def;
}
function queryStr(req, key, def = "", max = 200) {
  const v = req.query?.[key];
  if (typeof v !== "string") return def;
  return v.trim().slice(0, max);
}
function round2(value) {
  return roundTo(value, 2);
}
function roundTo(value, places) {
  if (!Number.isFinite(value)) return 0;
  const f = 10 ** places;
  const scaled = Number((value * f).toPrecision(15));
  const rounded = Math.sign(scaled) * Math.round(Math.abs(scaled));
  return rounded / f;
}
function brl(value) {
  const [inteiro, centavos] = round2(value).toFixed(2).split(".");
  return `${inteiro.replace(/\B(?=(\d{3})+(?!\d))/g, ".")},${centavos}`;
}
function iso(value) {
  if (!value) return null;
  const s = String(value);
  const m = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2}):(\d{2})/.exec(s);
  if (!m) return s;
  return `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}-03:00`;
}
function mysqlDateTime(iso8601) {
  const t = Date.parse(iso8601);
  if (!Number.isFinite(t)) return null;
  return new Date(t - 3 * 36e5).toISOString().slice(0, 19).replace("T", " ");
}
function dateSP(plusDays) {
  const now = new Date(Date.now() + plusDays * 864e5 - 3 * 36e5);
  return now.toISOString().slice(0, 10);
}
function dateBR(plusDays) {
  const [y, m, d] = dateSP(plusDays).split("-");
  return `${d}/${m}/${y}`;
}
function clientIpBinary(req) {
  const ip = (req.ip ?? "").replace(/^::ffff:/i, "");
  if ((0, import_node_net.isIP)(ip) === 4) {
    const parts = ip.split(".").map(Number);
    if (parts.some((p) => !Number.isInteger(p) || p < 0 || p > 255)) return null;
    return Buffer.from(parts);
  }
  if ((0, import_node_net.isIP)(ip) === 6) {
    return ipv6ToBuffer(ip);
  }
  return null;
}
function ipv6ToBuffer(ip) {
  const [head, tail] = ip.split("::");
  const toWords = /* @__PURE__ */ __name((s) => s === "" || s === void 0 ? [] : s.split(":").map((h2) => parseInt(h2, 16)), "toWords");
  const left = toWords(head);
  const right = ip.includes("::") ? toWords(tail ?? "") : [];
  const fill = 8 - left.length - right.length;
  if (fill < 0) return null;
  const words = [...left, ...new Array(Math.max(0, fill)).fill(0), ...right];
  if (words.length !== 8 || words.some((w) => !Number.isInteger(w) || w < 0 || w > 65535)) return null;
  const buf = Buffer.alloc(16);
  words.forEach((w, i) => buf.writeUInt16BE(w, i * 2));
  return buf;
}
function validEmail(value) {
  return value.length <= 254 && EMAIL_RE.test(value);
}
function validCpf(value) {
  const cpf = value.replace(/\D/g, "");
  if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false;
  for (let t = 9; t < 11; t++) {
    let sum = 0;
    for (let i = 0; i < t; i++) sum += Number(cpf[i]) * (t + 1 - i);
    let check = sum * 10 % 11;
    if (check === 10) check = 0;
    if (check !== Number(cpf[t])) return false;
  }
  return true;
}
function digits(value) {
  return value.replace(/\D/g, "");
}
var import_node_net, EMAIL_RE;
var init_http = __esm({
  "server/src/http.ts"() {
    "use strict";
    import_node_net = require("node:net");
    __name(body, "body");
    __name(jsonOk, "jsonOk");
    __name(bodyStr, "bodyStr");
    __name(bodyFloat, "bodyFloat");
    __name(bodyInt, "bodyInt");
    __name(bodyBool, "bodyBool");
    __name(queryStr, "queryStr");
    __name(round2, "round2");
    __name(roundTo, "roundTo");
    __name(brl, "brl");
    __name(iso, "iso");
    __name(mysqlDateTime, "mysqlDateTime");
    __name(dateSP, "dateSP");
    __name(dateBR, "dateBR");
    __name(clientIpBinary, "clientIpBinary");
    __name(ipv6ToBuffer, "ipv6ToBuffer");
    EMAIL_RE = /^[^\s@,;:<>()[\]\\"]+@[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)+$/;
    __name(validEmail, "validEmail");
    __name(validCpf, "validCpf");
    __name(digits, "digits");
  }
});

// server/src/erp-categorias.ts
function normalizarCodigo(bruto) {
  return String(bruto ?? "").trim().slice(0, 60);
}
function problemaNaCategoria(c) {
  if (c === null || typeof c !== "object" || Array.isArray(c)) {
    return "cada categoria precisa ser um objeto";
  }
  const obj = c;
  if (normalizarCodigo(obj.code) === "") return "code \xE9 obrigat\xF3rio";
  if (String(obj.name ?? "").trim() === "") return "name \xE9 obrigat\xF3rio";
  return "";
}
async function carregarCategorias(lote, exec = q) {
  const warnings = [];
  const validas = [];
  const vistos = /* @__PURE__ */ new Set();
  for (const [i, bruta] of lote.entries()) {
    const problema = problemaNaCategoria(bruta);
    if (problema !== "") {
      warnings.push(`categoria ${i}: ${problema}`);
      continue;
    }
    const obj = bruta;
    const code = normalizarCodigo(obj.code);
    if (vistos.has(code)) {
      warnings.push(`code "${code}" veio mais de uma vez no lote; usei a \xFAltima ocorr\xEAncia`);
    }
    vistos.add(code);
    validas.push({
      code,
      name: String(obj.name).trim().slice(0, 160),
      parentCode: normalizarCodigo(obj.parentCode) || null,
      active: obj.active === void 0 ? true : Boolean(obj.active)
    });
  }
  let criadas = 0;
  let atualizadas = 0;
  for (const c of validas) {
    const existe = await exec.one("SELECT code FROM erp_categories WHERE code = ?", [c.code]);
    if (existe === null) {
      await exec.run(
        "INSERT INTO erp_categories (code, name, parent_code, active) VALUES (?,?,?,?)",
        [c.code, c.name, c.parentCode, c.active ? 1 : 0]
      );
      criadas++;
    } else {
      await exec.run(
        "UPDATE erp_categories SET name = ?, parent_code = ?, active = ? WHERE code = ?",
        [c.name, c.parentCode, c.active ? 1 : 0, c.code]
      );
      atualizadas++;
    }
  }
  const pendentes = Number(
    (await exec.one(
      "SELECT COUNT(*) AS n FROM erp_categories WHERE category_id IS NULL AND active = 1"
    ))?.n ?? 0
  );
  return { recebidas: lote.length, criadas, atualizadas, pendentes, warnings };
}
async function traduzirCodigo(code, exec = q) {
  const c = normalizarCodigo(code);
  if (c === "") return { destino: null, conhecido: false, nome: "" };
  const row = await exec.one(
    "SELECT name, category_id, subcategory_id FROM erp_categories WHERE code = ?",
    [c]
  );
  if (row === null) return { destino: null, conhecido: false, nome: "" };
  const categoria2 = row.category_id === null ? "" : String(row.category_id);
  if (categoria2 === "") return { destino: null, conhecido: true, nome: String(row.name) };
  return {
    destino: {
      category: categoria2,
      subcategory: row.subcategory_id === null ? null : String(row.subcategory_id)
    },
    conhecido: true,
    nome: String(row.name)
  };
}
async function mapaDeCodigos(exec = q) {
  const mapa = /* @__PURE__ */ new Map();
  const linhas = await exec.all(
    "SELECT code, category_id, subcategory_id FROM erp_categories WHERE category_id IS NOT NULL"
  );
  for (const l of linhas) {
    mapa.set(chaveDoDestino(String(l.category_id), l.subcategory_id), String(l.code));
  }
  return mapa;
}
function codigoNoMapa(mapa, categoria2, sub) {
  if (mapa === void 0) return null;
  const cat = String(categoria2 ?? "");
  if (cat === "") return null;
  const s = sub === null || sub === void 0 ? "" : String(sub);
  if (s !== "") {
    const exato = mapa.get(chaveDoDestino(cat, s));
    if (exato !== void 0) return exato;
  }
  return mapa.get(chaveDoDestino(cat, "")) ?? null;
}
function erpCategoriaParaApi(r) {
  return {
    code: String(r.code),
    name: String(r.name),
    parentCode: r.parent_code === null ? null : String(r.parent_code),
    active: Boolean(r.active),
    category: r.category_id === null ? null : String(r.category_id),
    subcategory: r.subcategory_id === null ? null : String(r.subcategory_id),
    linked: r.category_id !== null
  };
}
async function amarrarCategoria(code, category, subcategory, exec = q) {
  const c = normalizarCodigo(code);
  const existe = await exec.one("SELECT code FROM erp_categories WHERE code = ?", [c]);
  if (existe === null) {
    return { erro: "Este c\xF3digo n\xE3o veio em nenhuma carga do ERP.", liberados: 0 };
  }
  if (category === null || category === "") {
    await exec.run(
      "UPDATE erp_categories SET category_id = NULL, subcategory_id = NULL WHERE code = ?",
      [c]
    );
    return { erro: "", liberados: 0 };
  }
  const cat = await exec.one("SELECT id FROM categories WHERE id = ?", [category]);
  if (cat === null) return { erro: `A loja n\xE3o tem a categoria "${category}".`, liberados: 0 };
  let sub = null;
  if (subcategory !== null && subcategory !== "") {
    const achada = await exec.one(
      "SELECT id FROM subcategories WHERE parent_id = ? AND id = ?",
      [category, subcategory]
    );
    if (achada === null) {
      return {
        erro: `A categoria "${category}" n\xE3o tem a subcategoria "${subcategory}".`,
        liberados: 0
      };
    }
    sub = subcategory;
  }
  await exec.run(
    "UPDATE erp_categories SET category_id = ?, subcategory_id = ? WHERE code = ?",
    [category, sub, c]
  );
  const liberados = await exec.run(
    `UPDATE products
        SET category = ?, subcategory = ?, pending_category_code = ''
      WHERE pending_category_code = ? AND category = ''`,
    [category, sub, c]
  );
  return { erro: "", liberados };
}
function slugificar(nome) {
  return String(nome).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 100);
}
function slugUnico(base3, usados) {
  const inicial = base3 === "" ? "categoria" : base3;
  let slug2 = inicial;
  let n = 2;
  while (usados.has(slug2)) {
    slug2 = `${inicial.slice(0, 96)}-${n}`;
    n++;
  }
  usados.add(slug2);
  return slug2;
}
async function espelharArvoreDoErp() {
  return transaction(async (tx) => {
    const warnings = [];
    const todas = await tx.all(
      "SELECT code, name, parent_code, active FROM erp_categories ORDER BY name ASC"
    );
    const ativas = todas.filter((c) => Boolean(c.active));
    const inativas = todas.length - ativas.length;
    if (inativas > 0) {
      warnings.push(
        `${inativas} categoria(s) inativa(s) no ERP n\xE3o entraram na loja. Se alguma deveria aparecer, reative no ERP e espelhe de novo.`
      );
    }
    const porCodigo = new Map(ativas.map((c) => [String(c.code), c]));
    const raizDe = /* @__PURE__ */ __name((c) => {
      if (c.parent_code === null) return { pai: null, achatado: false };
      const paiDireto = porCodigo.get(String(c.parent_code));
      if (paiDireto === void 0) {
        warnings.push(
          `"${c.name}" aponta para o pai "${c.parent_code}", que n\xE3o veio na carga (ou est\xE1 inativo). Ela entrou como categoria de primeiro n\xEDvel.`
        );
        return { pai: null, achatado: false };
      }
      if (paiDireto.parent_code === null || !porCodigo.has(String(paiDireto.parent_code))) {
        return { pai: paiDireto, achatado: false };
      }
      let raiz = paiDireto;
      const visitados = /* @__PURE__ */ new Set([String(c.code), String(raiz.code)]);
      for (; ; ) {
        if (raiz.parent_code === null) break;
        const acima = porCodigo.get(String(raiz.parent_code));
        if (acima === void 0 || visitados.has(String(acima.code))) break;
        visitados.add(String(acima.code));
        raiz = acima;
      }
      return { pai: raiz, achatado: true };
    }, "raizDe");
    const mapaPai = /* @__PURE__ */ new Map();
    for (const c of ativas) {
      const { pai, achatado } = raizDe(c);
      if (achatado && pai !== null) {
        warnings.push(
          `"${c.name}" estava no terceiro n\xEDvel do ERP; a loja s\xF3 tem dois, ent\xE3o ela virou subcategoria de "${pai.name}".`
        );
      }
      mapaPai.set(String(c.code), pai);
    }
    const raizes = ativas.filter((c) => mapaPai.get(String(c.code)) === null);
    const vitrineAntiga = /* @__PURE__ */ new Map();
    const antes = await tx.all("SELECT id, image, blurb, home, group_id FROM categories");
    for (const c of antes) {
      vitrineAntiga.set(String(c.id), {
        image: String(c.image ?? ""),
        blurb: String(c.blurb ?? ""),
        home: Number(c.home) || 0,
        // O agrupamento é da loja, e o ERP não o reenvia: sem isto, cada
        // sincronização desmontaria o menu que alguém organizou à mão.
        group: c.group_id === null || c.group_id === void 0 ? null : String(c.group_id)
      });
    }
    await tx.run("DELETE FROM categories WHERE manual = 0");
    const slugsRaiz = new Set(
      (await tx.all("SELECT id FROM categories")).map((c) => String(c.id))
    );
    const slugPorCodigo = /* @__PURE__ */ new Map();
    let posicao = 0;
    for (const c of raizes) {
      const slug2 = slugUnico(slugificar(String(c.name)), slugsRaiz);
      const vitrine = vitrineAntiga.get(slug2) ?? { image: "", blurb: "", home: 0, group: null };
      await tx.run(
        `INSERT INTO categories
           (id, name, description, icon, featured, position, image, blurb, home, group_id, manual)
         VALUES (?,?,?,?,0,?,?,?,?,?,0)`,
        [
          slug2,
          String(c.name).slice(0, 120),
          "",
          "",
          posicao,
          vitrine.image,
          vitrine.blurb,
          vitrine.home,
          vitrine.group
        ]
      );
      slugPorCodigo.set(String(c.code), { categoria: slug2, sub: null });
      posicao++;
    }
    let subcategorias = 0;
    const slugsPorPai = /* @__PURE__ */ new Map();
    for (const c of ativas) {
      const pai = mapaPai.get(String(c.code));
      if (pai === null || pai === void 0) continue;
      const destinoPai = slugPorCodigo.get(String(pai.code));
      if (destinoPai === void 0) continue;
      const usados = slugsPorPai.get(destinoPai.categoria) ?? /* @__PURE__ */ new Set();
      slugsPorPai.set(destinoPai.categoria, usados);
      const slug2 = slugUnico(slugificar(String(c.name)), usados);
      await tx.run(
        "INSERT INTO subcategories (parent_id, id, name, position) VALUES (?,?,?,?)",
        [destinoPai.categoria, slug2, String(c.name).slice(0, 120), subcategorias]
      );
      slugPorCodigo.set(String(c.code), { categoria: destinoPai.categoria, sub: slug2 });
      subcategorias++;
    }
    await tx.run("UPDATE erp_categories SET category_id = NULL, subcategory_id = NULL");
    for (const [code, destino] of slugPorCodigo) {
      await tx.run(
        "UPDATE erp_categories SET category_id = ?, subcategory_id = ? WHERE code = ?",
        [destino.categoria, destino.sub, code]
      );
    }
    const orfaos = await tx.run(
      `UPDATE products SET category = '', subcategory = NULL
        WHERE category <> ''
          AND category NOT IN (SELECT id FROM categories)`
    );
    let liberados = 0;
    for (const [code, destino] of slugPorCodigo) {
      liberados += await tx.run(
        `UPDATE products SET category = ?, subcategory = ?, pending_category_code = ''
          WHERE pending_category_code = ? AND category = ''`,
        [destino.categoria, destino.sub, code]
      );
    }
    if (liberados > 0) {
      warnings.push(`${liberados} produto(s) que estavam esperando entraram na vitrine.`);
    }
    return {
      categorias: raizes.length,
      subcategorias,
      amarrados: slugPorCodigo.size,
      orfaos,
      apagadas: antes.length,
      warnings
    };
  });
}
async function produtosSemCategoria(exec = q) {
  const r = await exec.one("SELECT COUNT(*) AS n FROM products WHERE category = ''");
  return Number(r?.n ?? 0);
}
async function detalheDeProdutosSemCategoria(exec = q) {
  const linhas = await exec.all(
    `SELECT p.id, p.sku, p.name, p.active, p.updated_at, p.pending_category_code,
            e.code AS erp_code, e.name AS erp_name, e.category_id
       FROM products p
       LEFT JOIN erp_categories e ON e.code = p.pending_category_code
      WHERE p.category = ''
      ORDER BY p.pending_category_code ASC, p.name ASC
      LIMIT ${TETO_DE_LEITURA}`
  );
  const porChave = /* @__PURE__ */ new Map();
  for (const l of linhas) {
    const code = String(l.pending_category_code ?? "");
    const motivo = code === "" ? "sem_codigo" : l.erp_code === null || l.erp_code === void 0 ? "orfao" : l.category_id === null || l.category_id === void 0 ? "pendente" : "amarrado";
    const chave = `${motivo}:${code}`;
    let grupo = porChave.get(chave);
    if (grupo === void 0) {
      grupo = { code, name: String(l.erp_name ?? ""), motivo, total: 0, produtos: [] };
      porChave.set(chave, grupo);
    }
    grupo.total++;
    if (grupo.produtos.length < AMOSTRA_DE_PARADOS) {
      grupo.produtos.push({
        id: String(l.id),
        sku: String(l.sku ?? ""),
        name: String(l.name ?? ""),
        active: Boolean(l.active),
        updatedAt: l.updated_at
      });
    }
  }
  const ordem = {
    amarrado: 0,
    pendente: 1,
    orfao: 2,
    sem_codigo: 3
  };
  const grupos = [...porChave.values()].sort(
    (a, b) => ordem[a.motivo] - ordem[b.motivo] || b.total - a.total
  );
  return { total: await produtosSemCategoria(exec), grupos };
}
async function reaplicarCodigo(code, exec = q) {
  const c = normalizarCodigo(code);
  const { destino, conhecido } = await traduzirCodigo(c, exec);
  if (!conhecido) return { erro: "Este c\xF3digo n\xE3o veio em nenhuma carga do ERP.", liberados: 0 };
  if (destino === null) {
    return { erro: "Este c\xF3digo ainda n\xE3o est\xE1 amarrado a uma categoria da loja.", liberados: 0 };
  }
  const liberados = await exec.run(
    `UPDATE products
        SET category = ?, subcategory = ?, pending_category_code = ''
      WHERE pending_category_code = ? AND category = ''`,
    [destino.category, destino.subcategory, c]
  );
  return { erro: "", liberados };
}
async function registrarCodigoOrfao(code, nome, exec = q) {
  const c = normalizarCodigo(code);
  if (c === "") return { erro: "Informe o c\xF3digo.", code: "", aguardando: 0 };
  const jaExiste = await exec.one("SELECT code FROM erp_categories WHERE code = ?", [c]);
  if (jaExiste !== null) {
    return { erro: "Este c\xF3digo j\xE1 est\xE1 na lista de categorias do ERP.", code: c, aguardando: 0 };
  }
  const esperando = Number(
    (await exec.one(
      "SELECT COUNT(*) AS n FROM products WHERE pending_category_code = ? AND category = ''",
      [c]
    ))?.n ?? 0
  );
  if (esperando === 0) {
    return {
      erro: "Nenhum produto est\xE1 esperando este c\xF3digo. C\xF3digos novos v\xEAm do ERP.",
      code: c,
      aguardando: 0
    };
  }
  await exec.run(
    "INSERT INTO erp_categories (code, name, parent_code, active) VALUES (?,?,NULL,1)",
    [c, String(nome ?? "").trim().slice(0, 160) || c]
  );
  return { erro: "", code: c, aguardando: esperando };
}
async function criarDestinoDoCodigo(code, exec = q) {
  const c = normalizarCodigo(code);
  const linha = await exec.one("SELECT * FROM erp_categories WHERE code = ?", [c]);
  if (linha === null) {
    return { ...SEM_DESTINO, erro: "Este c\xF3digo n\xE3o veio em nenhuma carga do ERP." };
  }
  if (linha.category_id !== null) {
    return { ...SEM_DESTINO, erro: "Este c\xF3digo j\xE1 est\xE1 amarrado. Desamarre antes de criar outra." };
  }
  const nome = String(linha.name ?? "").trim().slice(0, 120) || c;
  const paiCodigo = linha.parent_code === null ? "" : String(linha.parent_code);
  const pai = paiCodigo === "" ? null : await exec.one("SELECT category_id FROM erp_categories WHERE code = ?", [paiCodigo]);
  const categoriaDoPai = pai === null || pai.category_id === null ? "" : String(pai.category_id);
  if (categoriaDoPai !== "") {
    const mae = await exec.one("SELECT id, name FROM categories WHERE id = ?", [categoriaDoPai]);
    if (mae === null) {
      return { ...SEM_DESTINO, erro: `A loja n\xE3o tem mais a categoria "${categoriaDoPai}".` };
    }
    const usados2 = new Set(
      (await exec.all("SELECT id FROM subcategories WHERE parent_id = ?", [categoriaDoPai])).map((s) => String(s.id))
    );
    const slug3 = slugUnico(slugificar(nome), usados2);
    const posicao2 = Number(
      (await exec.one(
        "SELECT COALESCE(MAX(position), -1) + 1 AS n FROM subcategories WHERE parent_id = ?",
        [categoriaDoPai]
      ))?.n ?? 0
    );
    await exec.run(
      "INSERT INTO subcategories (parent_id, id, name, position) VALUES (?,?,?,?)",
      [categoriaDoPai, slug3, nome, posicao2]
    );
    const { erro: erro2, liberados: liberados2 } = await amarrarCategoria(c, categoriaDoPai, slug3, exec);
    if (erro2 !== "") return { ...SEM_DESTINO, erro: erro2 };
    return {
      erro: "",
      categoria: categoriaDoPai,
      subcategoria: slug3,
      dentroDe: String(mae.name),
      liberados: liberados2
    };
  }
  const usados = new Set(
    (await exec.all("SELECT id FROM categories")).map((x) => String(x.id))
  );
  const slug2 = slugUnico(slugificar(nome), usados);
  const posicao = Number(
    (await exec.one("SELECT COALESCE(MAX(position), -1) + 1 AS n FROM categories"))?.n ?? 0
  );
  await exec.run(
    `INSERT INTO categories
       (id, name, description, icon, featured, position, image, blurb, home, group_id, manual)
     VALUES (?,?,'','',0,?,'','',0,NULL,0)`,
    [slug2, nome, posicao]
  );
  const { erro, liberados } = await amarrarCategoria(c, slug2, null, exec);
  if (erro !== "") return { ...SEM_DESTINO, erro };
  return { erro: "", categoria: slug2, subcategoria: null, dentroDe: "", liberados };
}
async function desfazerDestinoDoCodigo(code, exec = q) {
  const c = normalizarCodigo(code);
  const linha = await exec.one("SELECT * FROM erp_categories WHERE code = ?", [c]);
  if (linha === null) return { erro: "Este c\xF3digo n\xE3o veio em nenhuma carga do ERP.", apagou: "", liberados: 0 };
  if (linha.category_id === null) {
    return { erro: "Este c\xF3digo n\xE3o est\xE1 amarrado a nada.", apagou: "", liberados: 0 };
  }
  const categoria2 = String(linha.category_id);
  const sub = linha.subcategory_id === null ? null : String(linha.subcategory_id);
  const comProdutos = Number((await exec.one(
    sub === null ? "SELECT COUNT(*) AS n FROM products WHERE category = ?" : "SELECT COUNT(*) AS n FROM products WHERE category = ? AND subcategory = ?",
    sub === null ? [categoria2] : [categoria2, sub]
  ))?.n ?? 0);
  if (comProdutos > 0) {
    return {
      erro: `H\xE1 ${comProdutos} produto(s) nesta categoria. Mova-os antes de desfazer.`,
      apagou: "",
      liberados: 0
    };
  }
  const outros = Number((await exec.one(
    sub === null ? "SELECT COUNT(*) AS n FROM erp_categories WHERE category_id = ? AND subcategory_id IS NULL AND code <> ?" : "SELECT COUNT(*) AS n FROM erp_categories WHERE category_id = ? AND subcategory_id = ? AND code <> ?",
    sub === null ? [categoria2, c] : [categoria2, sub, c]
  ))?.n ?? 0);
  if (outros > 0) {
    return {
      erro: `Outro(s) ${outros} c\xF3digo(s) do ERP apontam para esta categoria. Desamarre-os antes.`,
      apagou: "",
      liberados: 0
    };
  }
  await amarrarCategoria(c, null, null, exec);
  if (sub !== null) {
    const nome = String((await exec.one(
      "SELECT name FROM subcategories WHERE parent_id = ? AND id = ?",
      [categoria2, sub]
    ))?.name ?? sub);
    await exec.run("DELETE FROM subcategories WHERE parent_id = ? AND id = ?", [categoria2, sub]);
    return { erro: "", apagou: nome, liberados: 0 };
  }
  const cat = await exec.one("SELECT name, manual FROM categories WHERE id = ?", [categoria2]);
  if (cat === null) return { erro: "", apagou: "", liberados: 0 };
  if (Number(cat.manual)) {
    return {
      erro: "",
      apagou: "",
      liberados: 0
    };
  }
  const temSubs = Number((await exec.one(
    "SELECT COUNT(*) AS n FROM subcategories WHERE parent_id = ?",
    [categoria2]
  ))?.n ?? 0);
  if (temSubs > 0) {
    return {
      erro: `Esta categoria tem ${temSubs} subcategoria(s) dentro. Desfa\xE7a-as antes.`,
      apagou: "",
      liberados: 0
    };
  }
  await exec.run("UPDATE categories SET group_id = NULL WHERE group_id = ?", [categoria2]);
  await exec.run("DELETE FROM categories WHERE id = ?", [categoria2]);
  return { erro: "", apagou: String(cat.name), liberados: 0 };
}
async function apagarSubcategoria(categoria2, sub, exec = q) {
  const linha = await exec.one(
    "SELECT name FROM subcategories WHERE parent_id = ? AND id = ?",
    [categoria2, sub]
  );
  if (linha === null) {
    return { erro: "Subcategoria n\xE3o encontrada.", codigo: "not_found", apagou: "" };
  }
  const produtos = await exec.one(
    `SELECT COUNT(*) AS n, COALESCE(SUM(active = 0), 0) AS fora
       FROM products WHERE category = ? AND subcategory = ?`,
    [categoria2, sub]
  );
  const total = Number(produtos?.n ?? 0);
  if (total > 0) {
    const fora = Number(produtos?.fora ?? 0);
    return {
      erro: `H\xE1 ${total} produto(s) nesta subcategoria` + (fora > 0 ? ` (${fora} fora da vitrine)` : "") + ". Mova-os para outra antes de apag\xE1-la.",
      codigo: "subcategory_has_products",
      apagou: ""
    };
  }
  const grupos = Number((await exec.one(
    "SELECT COUNT(*) AS n FROM product_groups WHERE category = ? AND subcategory = ?",
    [categoria2, sub]
  ))?.n ?? 0);
  if (grupos > 0) {
    return {
      erro: `H\xE1 ${grupos} grupo(s) de varia\xE7\xF5es nesta subcategoria. Mude a categoria deles em Varia\xE7\xF5es antes de apag\xE1-la.`,
      codigo: "subcategory_has_groups",
      apagou: ""
    };
  }
  const codigos = await exec.all(
    "SELECT code FROM erp_categories WHERE category_id = ? AND subcategory_id = ? ORDER BY code",
    [categoria2, sub]
  );
  if (codigos.length > 0) {
    return {
      erro: `O(s) c\xF3digo(s) do ERP ${codigos.map((c) => String(c.code)).join(", ")} ainda apontam para esta subcategoria. Desamarre-os em Categorias do ERP antes de apag\xE1-la.`,
      codigo: "subcategory_linked_to_erp",
      apagou: ""
    };
  }
  await exec.run("DELETE FROM subcategories WHERE parent_id = ? AND id = ?", [categoria2, sub]);
  return { erro: "", codigo: "", apagou: String(linha.name) };
}
function nomeLimpo(bruto) {
  return (typeof bruto === "string" ? bruto : "").replace(/\s+/g, " ").trim().slice(0, 120);
}
async function renomearCategoria(id, nomeBruto, exec = q) {
  const nome = nomeLimpo(nomeBruto);
  if (nome === "") return { erro: "Informe o nome da categoria.", codigo: "invalid_name", nome: "" };
  const linha = await exec.one("SELECT name FROM categories WHERE id = ?", [id]);
  if (linha === null) return { erro: "Categoria n\xE3o encontrada.", codigo: "not_found", nome: "" };
  const antigo = String(linha.name);
  if (antigo === nome) return { erro: "", codigo: "", nome };
  await exec.run("UPDATE categories SET name = ? WHERE id = ?", [nome, id]);
  await exec.run(
    "UPDATE products SET category_label = ? WHERE category = ? AND category_label = ?",
    [nome, id, antigo]
  );
  await exec.run(
    "UPDATE product_groups SET category_label = ? WHERE category = ? AND category_label = ?",
    [nome, id, antigo]
  );
  return { erro: "", codigo: "", nome };
}
async function renomearSubcategoria(categoria2, sub, nomeBruto, exec = q) {
  const nome = nomeLimpo(nomeBruto);
  if (nome === "") return { erro: "Informe o nome da subcategoria.", codigo: "invalid_name", nome: "" };
  const linha = await exec.one(
    "SELECT name FROM subcategories WHERE parent_id = ? AND id = ?",
    [categoria2, sub]
  );
  if (linha === null) return { erro: "Subcategoria n\xE3o encontrada.", codigo: "not_found", nome: "" };
  const antigo = String(linha.name);
  if (antigo === nome) return { erro: "", codigo: "", nome };
  await exec.run(
    "UPDATE subcategories SET name = ? WHERE parent_id = ? AND id = ?",
    [nome, categoria2, sub]
  );
  await exec.run(
    `UPDATE products SET category_label = ?
      WHERE category = ? AND subcategory = ? AND category_label = ?`,
    [nome, categoria2, sub, antigo]
  );
  return { erro: "", codigo: "", nome };
}
async function apagarCategoria(id, exec = q) {
  const linha = await exec.one("SELECT name FROM categories WHERE id = ?", [id]);
  if (linha === null) return { erro: "Categoria n\xE3o encontrada.", codigo: "not_found", apagou: "" };
  const produtos = await exec.one(
    "SELECT COUNT(*) AS n, COALESCE(SUM(active = 0), 0) AS fora FROM products WHERE category = ?",
    [id]
  );
  const total = Number(produtos?.n ?? 0);
  if (total > 0) {
    const fora = Number(produtos?.fora ?? 0);
    return {
      erro: `H\xE1 ${total} produto(s) nesta categoria` + (fora > 0 ? ` (${fora} fora da vitrine)` : "") + ". Mova-os para outra antes de apag\xE1-la.",
      codigo: "category_has_products",
      apagou: ""
    };
  }
  const grupos = Number((await exec.one(
    "SELECT COUNT(*) AS n FROM product_groups WHERE category = ?",
    [id]
  ))?.n ?? 0);
  if (grupos > 0) {
    return {
      erro: `H\xE1 ${grupos} grupo(s) de varia\xE7\xF5es nesta categoria. Mude a categoria deles em Varia\xE7\xF5es antes de apag\xE1-la.`,
      codigo: "category_has_groups",
      apagou: ""
    };
  }
  const codigos = await exec.all(
    "SELECT code FROM erp_categories WHERE category_id = ? ORDER BY code",
    [id]
  );
  if (codigos.length > 0) {
    return {
      erro: `O(s) c\xF3digo(s) do ERP ${codigos.map((c) => String(c.code)).join(", ")} ainda apontam para esta categoria (ou para uma subcategoria dela). Desamarre-os em Categorias do ERP antes de apag\xE1-la.`,
      codigo: "category_linked_to_erp",
      apagou: ""
    };
  }
  await exec.run("UPDATE categories SET group_id = NULL WHERE group_id = ?", [id]);
  await exec.run("DELETE FROM categories WHERE id = ?", [id]);
  return { erro: "", codigo: "", apagou: String(linha.name) };
}
var SEPARADOR, chaveDoDestino, TETO_DE_LEITURA, AMOSTRA_DE_PARADOS, SEM_DESTINO;
var init_erp_categorias = __esm({
  "server/src/erp-categorias.ts"() {
    "use strict";
    init_db();
    __name(normalizarCodigo, "normalizarCodigo");
    __name(problemaNaCategoria, "problemaNaCategoria");
    __name(carregarCategorias, "carregarCategorias");
    __name(traduzirCodigo, "traduzirCodigo");
    SEPARADOR = "\0";
    chaveDoDestino = /* @__PURE__ */ __name((categoria2, sub) => `${categoria2}${SEPARADOR}${sub ?? ""}`, "chaveDoDestino");
    __name(mapaDeCodigos, "mapaDeCodigos");
    __name(codigoNoMapa, "codigoNoMapa");
    __name(erpCategoriaParaApi, "erpCategoriaParaApi");
    __name(amarrarCategoria, "amarrarCategoria");
    __name(slugificar, "slugificar");
    __name(slugUnico, "slugUnico");
    __name(espelharArvoreDoErp, "espelharArvoreDoErp");
    __name(produtosSemCategoria, "produtosSemCategoria");
    TETO_DE_LEITURA = 3e3;
    AMOSTRA_DE_PARADOS = 50;
    __name(detalheDeProdutosSemCategoria, "detalheDeProdutosSemCategoria");
    __name(reaplicarCodigo, "reaplicarCodigo");
    __name(registrarCodigoOrfao, "registrarCodigoOrfao");
    SEM_DESTINO = {
      erro: "",
      categoria: "",
      subcategoria: null,
      dentroDe: "",
      liberados: 0
    };
    __name(criarDestinoDoCodigo, "criarDestinoDoCodigo");
    __name(desfazerDestinoDoCodigo, "desfazerDestinoDoCodigo");
    __name(apagarSubcategoria, "apagarSubcategoria");
    __name(nomeLimpo, "nomeLimpo");
    __name(renomearCategoria, "renomearCategoria");
    __name(renomearSubcategoria, "renomearSubcategoria");
    __name(apagarCategoria, "apagarCategoria");
  }
});

// server/src/fabricacao.ts
function diasDeFabricacao(linha) {
  const n = Math.trunc(Number(linha?.production_days ?? 0));
  if (!Number.isFinite(n) || n <= 0) return 0;
  return Math.min(n, FABRICACAO_MAX_DIAS);
}
function fabricacaoDoCarrinho(dias) {
  let maior = 0;
  for (const d of dias) if (d > maior) maior = d;
  return maior;
}
function podeEncomendar(linha, encomenda) {
  return encomenda && diasDeFabricacao(linha) > 0;
}
function fabricacaoDoItem(linha, quantidade, encomenda) {
  const dias = diasDeFabricacao(linha);
  if (dias === 0 || !encomenda) return dias;
  const saldo = Number(linha?.stock) || 0;
  return quantidade > saldo ? dias : 0;
}
var FABRICACAO_MAX_DIAS, ENCOMENDA_MAX_POR_ITEM;
var init_fabricacao = __esm({
  "server/src/fabricacao.ts"() {
    "use strict";
    FABRICACAO_MAX_DIAS = 365;
    __name(diasDeFabricacao, "diasDeFabricacao");
    __name(fabricacaoDoCarrinho, "fabricacaoDoCarrinho");
    __name(podeEncomendar, "podeEncomendar");
    __name(fabricacaoDoItem, "fabricacaoDoItem");
    ENCOMENDA_MAX_POR_ITEM = 20;
  }
});

// server/src/variacoes.ts
async function carregarGrupos(opcoes = {}) {
  const { apenasAtivos = false, exec = q } = opcoes;
  const where = apenasAtivos ? " WHERE active = 1" : "";
  const grupos = await exec.all(
    `SELECT * FROM product_groups${where} ORDER BY position ASC, name ASC`
  );
  if (grupos.length === 0) return [];
  const ids = grupos.map((g) => String(g.id));
  const eixos = await exec.all(
    `SELECT * FROM product_group_axes WHERE group_id IN (${placeholders(ids.length)})
      ORDER BY position ASC, id ASC`,
    ids
  );
  const eixoIds = eixos.map((e) => String(e.id));
  const opcoesDeEixo = eixoIds.length === 0 ? [] : await exec.all(
    `SELECT * FROM product_group_options WHERE axis_id IN (${placeholders(eixoIds.length)})
      ORDER BY position ASC, id ASC`,
    eixoIds
  );
  const produtos = await exec.all(
    `SELECT id, group_id, group_position FROM products
      WHERE group_id IN (${placeholders(ids.length)})
      ORDER BY group_position ASC, id ASC`,
    ids
  );
  const valores = produtos.length === 0 ? [] : await exec.all(
    `SELECT * FROM product_group_values WHERE product_id IN (${placeholders(produtos.length)})`,
    produtos.map((p) => String(p.id))
  );
  const nomeDoEixo = new Map(eixos.map((e) => [String(e.id), String(e.name)]));
  const valorDaOpcao = new Map(opcoesDeEixo.map((o) => [String(o.id), String(o.value)]));
  const opcoesPorEixo = /* @__PURE__ */ new Map();
  for (const o of opcoesDeEixo) {
    const chave = String(o.axis_id);
    const item = { value: String(o.value), position: Number(o.position) || 0 };
    const lista = opcoesPorEixo.get(chave);
    if (lista) lista.push(item);
    else opcoesPorEixo.set(chave, [item]);
  }
  const eixosPorGrupo = /* @__PURE__ */ new Map();
  for (const e of eixos) {
    const chave = String(e.group_id);
    const item = {
      name: String(e.name),
      position: Number(e.position) || 0,
      options: opcoesPorEixo.get(String(e.id)) ?? []
    };
    const lista = eixosPorGrupo.get(chave);
    if (lista) lista.push(item);
    else eixosPorGrupo.set(chave, [item]);
  }
  const valoresPorProduto = /* @__PURE__ */ new Map();
  for (const v of valores) {
    const chave = String(v.product_id);
    const mapa = valoresPorProduto.get(chave) ?? {};
    mapa[nomeDoEixo.get(String(v.axis_id)) ?? ""] = valorDaOpcao.get(String(v.option_id)) ?? "";
    valoresPorProduto.set(chave, mapa);
  }
  const variacoesPorGrupo = /* @__PURE__ */ new Map();
  for (const p of produtos) {
    const chave = String(p.group_id);
    const item = {
      productId: String(p.id),
      position: Number(p.group_position) || 0,
      values: valoresPorProduto.get(String(p.id)) ?? {}
    };
    const lista = variacoesPorGrupo.get(chave);
    if (lista) lista.push(item);
    else variacoesPorGrupo.set(chave, [item]);
  }
  return grupos.map((g) => grupoParaApi(
    g,
    eixosPorGrupo.get(String(g.id)) ?? [],
    variacoesPorGrupo.get(String(g.id)) ?? []
  ));
}
function grupoParaApi(g, axes, variants) {
  return {
    id: String(g.id),
    /** Código estável para diagnóstico na API do ERP. NÃO é SKU e não compra. */
    code: String(g.code),
    name: String(g.name),
    description: String(g.description ?? ""),
    longDescription: String(g.long_description ?? ""),
    image: String(g.image ?? ""),
    category: String(g.category ?? ""),
    subcategory: g.subcategory === null || g.subcategory === void 0 ? null : String(g.subcategory),
    categoryLabel: String(g.category_label ?? ""),
    tag: g.tag === null || g.tag === void 0 ? null : String(g.tag),
    highlight: Boolean(g.highlight),
    active: Boolean(g.active),
    position: Number(g.position) || 0,
    axes,
    /*
     * A variação carrega só o id e os valores dos eixos.
     *
     * Preço, estoque, SKU, peso e foto NÃO entram aqui: eles são do produto, e
     * o produto já vai inteiro no mesmo catálogo. Repetir faria a vitrine ter
     * duas fontes para o mesmo número — e no dia em que uma delas ficasse para
     * trás, o preço do seletor discordaria do preço do carrinho.
     */
    variants
  };
}
async function agrupamentoDeProdutos(ids, exec = q) {
  const mapa = /* @__PURE__ */ new Map();
  if (ids.length === 0) return mapa;
  const linhas = await exec.all(
    `SELECT v.product_id, g.code, g.name AS group_name,
            a.name AS axis_name, a.position AS axis_position, o.value
       FROM product_group_values v
       JOIN product_group_axes a ON a.id = v.axis_id
       JOIN product_group_options o ON o.id = v.option_id
       JOIN products p ON p.id = v.product_id
       JOIN product_groups g ON g.id = p.group_id
      WHERE v.product_id IN (${placeholders(ids.length)})
      ORDER BY a.position ASC, a.id ASC`,
    ids
  );
  for (const l of linhas) {
    const chave = String(l.product_id);
    const atual = mapa.get(chave) ?? {
      groupCode: String(l.code),
      groupName: String(l.group_name),
      options: []
    };
    atual.options.push({
      name: String(l.axis_name),
      value: String(l.value),
      position: Number(l.axis_position) || 0
    });
    mapa.set(chave, atual);
  }
  return mapa;
}
function problemaNosEixos(eixos) {
  if (eixos.length === 0) {
    return 'O grupo precisa de pelo menos um eixo de varia\xE7\xE3o (ex.: "Tamanho").';
  }
  if (eixos.length > LIMITE_DE_EIXOS) {
    return `M\xE1ximo de ${LIMITE_DE_EIXOS} eixos por grupo.`;
  }
  const nomes = /* @__PURE__ */ new Set();
  for (const e of eixos) {
    const nome = String(e.name ?? "").trim();
    if (nome === "") return "Todo eixo precisa de um nome.";
    if (nomes.has(nome.toLowerCase())) return `O eixo "${nome}" aparece duas vezes.`;
    nomes.add(nome.toLowerCase());
    const opcoes = (e.options ?? []).map((o) => String(o ?? "").trim()).filter((o) => o !== "");
    if (opcoes.length === 0) return `O eixo "${nome}" precisa de pelo menos uma op\xE7\xE3o.`;
    if (opcoes.length > LIMITE_DE_OPCOES) {
      return `O eixo "${nome}" tem ${opcoes.length} op\xE7\xF5es, e o m\xE1ximo \xE9 ${LIMITE_DE_OPCOES}. Op\xE7\xF5es que nenhuma varia\xE7\xE3o usa tamb\xE9m contam \u2014 remova as que sobraram.`;
    }
    const vistas = /* @__PURE__ */ new Set();
    for (const o of opcoes) {
      if (vistas.has(o.toLowerCase())) return `A op\xE7\xE3o "${o}" aparece duas vezes em "${nome}".`;
      vistas.add(o.toLowerCase());
    }
  }
  return "";
}
async function problemaNasVariacoes(grupoId, eixos, variacoes, exec) {
  if (variacoes.length > LIMITE_DE_VARIACOES) {
    return `M\xE1ximo de ${LIMITE_DE_VARIACOES} varia\xE7\xF5es por grupo.`;
  }
  if (variacoes.length === 0) return "";
  const ids = variacoes.map((v) => String(v.productId ?? "").trim());
  if (ids.some((id) => id === "")) return "Toda varia\xE7\xE3o precisa apontar para um produto.";
  if (new Set(ids).size !== ids.length) {
    return "O mesmo produto foi adicionado duas vezes ao grupo.";
  }
  const existentes = await exec.all(
    `SELECT id, name, group_id FROM products WHERE id IN (${placeholders(ids.length)})`,
    ids
  );
  const porId = new Map(existentes.map((p) => [String(p.id), p]));
  for (const id of ids) {
    const p = porId.get(id);
    if (p === void 0) return `O produto "${id}" n\xE3o existe no cat\xE1logo da loja.`;
    const outro = p.group_id === null || p.group_id === void 0 ? "" : String(p.group_id);
    if (outro !== "" && outro !== grupoId) {
      return `O produto "${String(p.name)}" j\xE1 pertence ao grupo "${outro}". Um produto s\xF3 pode estar em um grupo.`;
    }
  }
  const opcoesPorEixo = new Map(
    eixos.map((e) => [
      String(e.name).trim(),
      new Set((e.options ?? []).map((o) => String(o).trim()))
    ])
  );
  const combinacoes = /* @__PURE__ */ new Set();
  for (const v of variacoes) {
    const partes = [];
    for (const e of eixos) {
      const nome = String(e.name).trim();
      const valor2 = String(v.values?.[nome] ?? "").trim();
      if (valor2 === "") {
        const p = porId.get(String(v.productId));
        return `"${String(p?.name ?? v.productId)}" est\xE1 sem valor no eixo "${nome}".`;
      }
      if (!opcoesPorEixo.get(nome)?.has(valor2)) {
        return `"${valor2}" n\xE3o \xE9 uma op\xE7\xE3o do eixo "${nome}".`;
      }
      partes.push(`${nome}=${valor2}`);
    }
    const combinacao = partes.join("|");
    if (combinacoes.has(combinacao)) {
      return `Duas varia\xE7\xF5es com a mesma combina\xE7\xE3o (${partes.join(", ")}).`;
    }
    combinacoes.add(combinacao);
  }
  return "";
}
async function slugLivre(nome, exceto, exec) {
  const base3 = slugificar(nome).slice(0, 36) || "grupo";
  for (let i = 0; i < 200; i++) {
    const tentativa = i === 0 ? base3 : `${base3}-${i + 1}`;
    const ocupado = await exec.one(
      `SELECT 1 AS ok FROM product_groups WHERE id = ? AND id <> ?
        UNION SELECT 1 FROM products WHERE id = ? LIMIT 1`,
      [tentativa, exceto, tentativa]
    );
    if (ocupado === null) return tentativa;
  }
  return `${base3}-${Date.now()}`;
}
async function gravarGrupo(idPedido, pedido) {
  const nome = String(pedido.name ?? "").trim().slice(0, 255);
  if (nome === "") return { erro: "O grupo precisa de um nome.", id: "" };
  const eixos = (pedido.axes ?? []).map((e) => ({
    name: String(e.name ?? "").trim().slice(0, 60),
    options: (e.options ?? []).map((o) => String(o ?? "").trim().slice(0, 80)).filter((o) => o !== "")
  }));
  const problemaEixo = problemaNosEixos(eixos);
  if (problemaEixo !== "") return { erro: problemaEixo, id: "" };
  return await transaction(async (tx) => {
    const atual = idPedido === "" ? null : await tx.one("SELECT * FROM product_groups WHERE id = ?", [idPedido]);
    if (idPedido !== "" && atual === null) {
      return { erro: "Grupo n\xE3o encontrado.", id: "" };
    }
    const categoria2 = String(pedido.category ?? "").trim().slice(0, 100);
    if (categoria2 === "") {
      return { erro: "Escolha a categoria em que o grupo aparece na vitrine.", id: "" };
    }
    const cat = await tx.one("SELECT id, name FROM categories WHERE id = ?", [categoria2]);
    if (cat === null) return { erro: `A loja n\xE3o tem a categoria "${categoria2}".`, id: "" };
    const subPedida = String(pedido.subcategory ?? "").trim().slice(0, 100);
    let sub = null;
    if (subPedida !== "") {
      sub = await tx.one("SELECT id, name FROM subcategories WHERE parent_id = ? AND id = ?", [
        categoria2,
        subPedida
      ]);
      if (sub === null) {
        return { erro: `A categoria "${String(cat.name)}" n\xE3o tem essa subcategoria.`, id: "" };
      }
    }
    const id = atual === null ? await slugLivre(nome, "", tx) : String(atual.id);
    const variacoes = (pedido.variants ?? []).map((v) => ({
      productId: String(v.productId ?? "").trim(),
      values: v.values ?? {}
    }));
    const problemaVariacao = await problemaNasVariacoes(id, eixos, variacoes, tx);
    if (problemaVariacao !== "") return { erro: problemaVariacao, id: "" };
    const campos = [
      nome,
      String(pedido.description ?? "").slice(0, 2e3),
      String(pedido.longDescription ?? "").slice(0, 2e4),
      String(pedido.image ?? "").slice(0, 500),
      categoria2,
      sub === null ? null : String(sub.id),
      String(sub?.name ?? cat.name).slice(0, 120),
      String(pedido.tag ?? "").trim().slice(0, 40) || null,
      pedido.highlight ? 1 : 0,
      pedido.active === false ? 0 : 1
    ];
    if (atual === null) {
      await tx.run(
        `INSERT INTO product_groups
           (id, code, name, description, long_description, image, category, subcategory,
            category_label, tag, highlight, active)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
        [id, `GRP-${id.toUpperCase().slice(0, 55)}`, ...campos]
      );
    } else {
      await tx.run(
        `UPDATE product_groups
            SET name = ?, description = ?, long_description = ?, image = ?, category = ?,
                subcategory = ?, category_label = ?, tag = ?, highlight = ?, active = ?
          WHERE id = ?`,
        [...campos, id]
      );
    }
    await tx.run("DELETE FROM product_group_axes WHERE group_id = ?", [id]);
    const idDaOpcao = /* @__PURE__ */ new Map();
    for (const [i, e] of eixos.entries()) {
      await tx.run(
        "INSERT INTO product_group_axes (group_id, name, position) VALUES (?,?,?)",
        [id, e.name, i]
      );
      const axisId = tx.lastId();
      for (const [j, valor2] of e.options.entries()) {
        await tx.run(
          "INSERT INTO product_group_options (axis_id, value, position) VALUES (?,?,?)",
          [axisId, valor2, j]
        );
        idDaOpcao.set(`${e.name}|${valor2}`, tx.lastId());
      }
      idDaOpcao.set(`eixo:${e.name}`, axisId);
    }
    await tx.run(
      "UPDATE products SET group_id = NULL, group_position = 0 WHERE group_id = ?",
      [id]
    );
    for (const [i, v] of variacoes.entries()) {
      await tx.run(
        "UPDATE products SET group_id = ?, group_position = ?, pending_group = 0 WHERE id = ?",
        [id, i, v.productId]
      );
      await tx.run("DELETE FROM product_group_values WHERE product_id = ?", [v.productId]);
      for (const e of eixos) {
        await tx.run(
          "INSERT INTO product_group_values (product_id, axis_id, option_id) VALUES (?,?,?)",
          [
            v.productId,
            idDaOpcao.get(`eixo:${e.name}`),
            idDaOpcao.get(`${e.name}|${String(v.values[e.name]).trim()}`)
          ]
        );
      }
    }
    return { erro: "", id };
  });
}
async function apagarGrupo(id) {
  return await transaction(async (tx) => {
    const soltos = await tx.run(
      "UPDATE products SET group_id = NULL, group_position = 0 WHERE group_id = ?",
      [id]
    );
    await tx.run("DELETE FROM product_groups WHERE id = ?", [id]);
    return soltos;
  });
}
var LIMITE_DE_EIXOS, LIMITE_DE_OPCOES, LIMITE_DE_VARIACOES;
var init_variacoes = __esm({
  "server/src/variacoes.ts"() {
    "use strict";
    init_db();
    init_erp_categorias();
    LIMITE_DE_EIXOS = 4;
    LIMITE_DE_OPCOES = 80;
    LIMITE_DE_VARIACOES = 400;
    __name(carregarGrupos, "carregarGrupos");
    __name(grupoParaApi, "grupoParaApi");
    __name(agrupamentoDeProdutos, "agrupamentoDeProdutos");
    __name(problemaNosEixos, "problemaNosEixos");
    __name(problemaNasVariacoes, "problemaNasVariacoes");
    __name(slugLivre, "slugLivre");
    __name(gravarGrupo, "gravarGrupo");
    __name(apagarGrupo, "apagarGrupo");
  }
});

// server/src/notas.ts
function pastaDeNotas() {
  return import_node_path3.default.resolve(process.cwd(), config.notasDir);
}
function novoToken() {
  return (0, import_node_crypto3.randomBytes)(24).toString("hex");
}
function tokenValido(token) {
  return /^[0-9a-f]{48}$/.test(String(token));
}
function caminhoDoArquivo(token, extensao) {
  return import_node_path3.default.join(pastaDeNotas(), `${token}.${extensao}`);
}
async function guardarArquivoDaNota(token, extensao, bytes) {
  const pasta = pastaDeNotas();
  await import_node_fs3.promises.mkdir(pasta, { recursive: true });
  const temporario = import_node_path3.default.join(pasta, `.tmp-${(0, import_node_crypto3.randomBytes)(8).toString("hex")}`);
  await import_node_fs3.promises.writeFile(temporario, bytes, { mode: 384 });
  await import_node_fs3.promises.rename(temporario, caminhoDoArquivo(token, extensao));
}
async function lerArquivoDaNota(token, extensao) {
  if (!tokenValido(token)) return null;
  try {
    return await import_node_fs3.promises.readFile(caminhoDoArquivo(token, extensao));
  } catch {
    return null;
  }
}
async function apagarArquivoDaNota(token, extensao) {
  if (!tokenValido(token)) return false;
  try {
    await import_node_fs3.promises.unlink(caminhoDoArquivo(token, extensao));
    return true;
  } catch {
    return false;
  }
}
function chaveDeNfeValida(chave) {
  return /^\d{44}$/.test(String(chave));
}
function problemaNoPdf(bytes) {
  if (bytes.length === 0) return "O PDF chegou vazio.";
  if (bytes.subarray(0, 5).toString("latin1") !== "%PDF-") {
    return 'O arquivo enviado em "pdf" n\xE3o \xE9 um PDF (n\xE3o come\xE7a com %PDF-).';
  }
  return "";
}
function problemaNoXml(bytes) {
  if (bytes.length === 0) return "O XML chegou vazio.";
  let texto2;
  try {
    texto2 = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return "O XML precisa estar em UTF-8 \u2014 a NF-e autorizada sempre est\xE1.";
  }
  if (texto2.charCodeAt(0) === 65279) texto2 = texto2.slice(1);
  if (/<!\s*(DOCTYPE|ENTITY)/i.test(texto2)) {
    return "O XML declara DOCTYPE ou ENTITY. NF-e autorizada n\xE3o tem declara\xE7\xE3o de entidade, e ela \xE9 a porta de entrada de XXE \u2014 o arquivo foi recusado.";
  }
  const problema = problemaDeFormaDoXml(texto2);
  return problema === "" ? "" : `O XML n\xE3o est\xE1 bem formado: ${problema}.`;
}
function problemaNasEntidades(trecho) {
  let i = trecho.indexOf("&");
  while (i >= 0) {
    const fim = trecho.indexOf(";", i + 1);
    if (fim < 0 || fim - i > 12) return `refer\xEAncia "&" sem ";" logo depois`;
    const nome = trecho.slice(i + 1, fim);
    if (!ENTIDADE.test(nome)) return `entidade "&${nome};" n\xE3o \xE9 permitida`;
    i = trecho.indexOf("&", fim + 1);
  }
  return "";
}
function fimDaTag(s, inicio) {
  let aspas = "";
  for (let i = inicio; i < s.length; i++) {
    const c = s[i];
    if (aspas !== "") {
      if (c === aspas) aspas = "";
      continue;
    }
    if (c === '"' || c === "'") aspas = c;
    else if (c === ">") return i;
  }
  return -1;
}
function problemaNosAtributos(resto) {
  let i = 0;
  for (; ; ) {
    while (i < resto.length && /\s/.test(resto[i])) i++;
    if (i >= resto.length) return "";
    const m = /^([^\s=/>]+)\s*=\s*("([^"]*)"|'([^']*)')/.exec(resto.slice(i));
    if (m === null) return `atributo malformado em "${resto.slice(i, i + 30).trim()}"`;
    if (!NOME.test(m[1])) return `nome de atributo inv\xE1lido "${m[1]}"`;
    const problema = problemaNasEntidades(m[3] ?? m[4] ?? "");
    if (problema !== "") return problema;
    i += m[0].length;
  }
}
function problemaDeFormaDoXml(s) {
  const pilha = [];
  let raizes = 0;
  let i = 0;
  const foraDaRaiz = /* @__PURE__ */ __name(() => pilha.length === 0, "foraDaRaiz");
  while (i < s.length) {
    const abre = s.indexOf("<", i);
    const texto2 = abre < 0 ? s.slice(i) : s.slice(i, abre);
    if (foraDaRaiz() && texto2.trim() !== "") return "h\xE1 texto fora do elemento raiz";
    const problemaDeTexto = problemaNasEntidades(texto2);
    if (problemaDeTexto !== "") return problemaDeTexto;
    if (abre < 0) break;
    if (s.startsWith("<!--", abre)) {
      const fim = s.indexOf("-->", abre + 4);
      if (fim < 0) return "coment\xE1rio n\xE3o fechado";
      i = fim + 3;
      continue;
    }
    if (s.startsWith("<![CDATA[", abre)) {
      if (foraDaRaiz()) return "CDATA fora do elemento raiz";
      const fim = s.indexOf("]]>", abre + 9);
      if (fim < 0) return "CDATA n\xE3o fechado";
      i = fim + 3;
      continue;
    }
    if (s.startsWith("<?", abre)) {
      const fim = s.indexOf("?>", abre + 2);
      if (fim < 0) return "declara\xE7\xE3o <? ... ?> n\xE3o fechada";
      i = fim + 2;
      continue;
    }
    if (s.startsWith("<!", abre)) {
      return "declara\xE7\xE3o <! ... > n\xE3o \xE9 aceita";
    }
    const fecha = fimDaTag(s, abre + 1);
    if (fecha < 0) return "tag n\xE3o fechada";
    const bruto = s.slice(abre + 1, fecha);
    i = fecha + 1;
    if (bruto.startsWith("/")) {
      const nome = bruto.slice(1).trim();
      if (!NOME.test(nome)) return `nome de elemento inv\xE1lido "${nome}"`;
      if (pilha.pop() !== nome) return `</${nome}> n\xE3o fecha o elemento aberto`;
      continue;
    }
    const proprio = bruto.endsWith("/");
    const miolo = proprio ? bruto.slice(0, -1) : bruto;
    const m = /^([^\s/>]+)([\s\S]*)$/.exec(miolo.trim());
    if (m === null) return "tag vazia";
    if (!NOME.test(m[1])) return `nome de elemento inv\xE1lido "${m[1]}"`;
    const problemaDeAtributo = problemaNosAtributos(m[2]);
    if (problemaDeAtributo !== "") return problemaDeAtributo;
    if (foraDaRaiz()) raizes++;
    if (!proprio) pilha.push(m[1]);
  }
  if (pilha.length > 0) return `o elemento <${pilha[pilha.length - 1]}> ficou aberto`;
  if (raizes === 0) return "n\xE3o h\xE1 elemento nenhum";
  if (raizes > 1) return "h\xE1 mais de um elemento raiz";
  return "";
}
function invoiceRowToApi(r) {
  const token = /* @__PURE__ */ __name((t, ext) => `${config.appUrl.replace(/\/+$/, "")}/api/v1/invoices/${String(t)}.${ext}`, "token");
  return {
    key: String(r.nfe_key ?? ""),
    number: Number(r.number) || 0,
    series: Number(r.series) || 0,
    issuedAt: iso(r.issued_at),
    /** Texto, não número — ver o comentário acima. */
    totalAmount: String(r.total_amount_txt ?? r.total_amount ?? "0"),
    status: String(r.status ?? "authorized"),
    xmlUrl: token(r.xml_token, "xml"),
    pdfUrl: token(r.pdf_token, "pdf")
  };
}
var import_node_crypto3, import_node_fs3, import_node_path3, TETO_XML, TETO_PDF, TETO_CORPO, NOME, ENTIDADE, COLUNAS_DA_NOTA;
var init_notas = __esm({
  "server/src/notas.ts"() {
    "use strict";
    import_node_crypto3 = require("node:crypto");
    import_node_fs3 = require("node:fs");
    import_node_path3 = __toESM(require("node:path"), 1);
    init_config();
    init_http();
    TETO_XML = 1024 * 1024;
    TETO_PDF = 2 * 1024 * 1024;
    TETO_CORPO = TETO_XML + TETO_PDF + 128 * 1024;
    __name(pastaDeNotas, "pastaDeNotas");
    __name(novoToken, "novoToken");
    __name(tokenValido, "tokenValido");
    __name(caminhoDoArquivo, "caminhoDoArquivo");
    __name(guardarArquivoDaNota, "guardarArquivoDaNota");
    __name(lerArquivoDaNota, "lerArquivoDaNota");
    __name(apagarArquivoDaNota, "apagarArquivoDaNota");
    __name(chaveDeNfeValida, "chaveDeNfeValida");
    __name(problemaNoPdf, "problemaNoPdf");
    __name(problemaNoXml, "problemaNoXml");
    NOME = /^[A-Za-z_:][A-Za-z0-9_.:-]*$/;
    ENTIDADE = /^(amp|lt|gt|quot|apos|#\d{1,7}|#x[0-9A-Fa-f]{1,6})$/;
    __name(problemaNasEntidades, "problemaNasEntidades");
    __name(fimDaTag, "fimDaTag");
    __name(problemaNosAtributos, "problemaNosAtributos");
    __name(problemaDeFormaDoXml, "problemaDeFormaDoXml");
    __name(invoiceRowToApi, "invoiceRowToApi");
    COLUNAS_DA_NOTA = "nfe_key, order_id, number, series, issued_at, status, xml_token, pdf_token, CAST(total_amount AS CHAR) AS total_amount_txt";
  }
});

// server/src/store.ts
var store_exports = {};
__export(store_exports, {
  DEFAULT_RECOVERY: () => DEFAULT_RECOVERY,
  DEFAULT_SETTINGS: () => DEFAULT_SETTINGS,
  DEFAULT_SHIPPING: () => DEFAULT_SHIPPING,
  INTEGRATION_IDS: () => INTEGRATION_IDS,
  INTEGRATION_SECRET_FIELDS: () => INTEGRATION_SECRET_FIELDS,
  configGet: () => configGet,
  configMerge: () => configMerge,
  configSet: () => configSet,
  documentoDoCliente: () => documentoDoCliente,
  eixosDoPedido: () => eixosDoPedido,
  fetchIntegrations: () => fetchIntegrations,
  fetchOrders: () => fetchOrders,
  fetchProducts: () => fetchProducts,
  galeriasDe: () => galeriasDe,
  getRecovery: () => getRecovery,
  getSettings: () => getSettings,
  getShipping: () => getShipping,
  integrationSecrets: () => integrationSecrets,
  integrationToApi: () => integrationToApi,
  invoicesPorPedido: () => invoicesPorPedido,
  montarMenu: () => montarMenu,
  orderRowToApi: () => orderRowToApi,
  productRowToApi: () => productRowToApi,
  publicSettings: () => publicSettings,
  transicaoDeStatus: () => transicaoDeStatus
});
function isPlainObject(v) {
  return v !== null && typeof v === "object" && !Array.isArray(v);
}
function configMerge(def, saved) {
  const out = { ...def };
  for (const [key, value] of Object.entries(saved ?? {})) {
    if (isPlainObject(value) && isPlainObject(def[key])) {
      out[key] = key === "perState" ? value : configMerge(def[key], value);
      continue;
    }
    out[key] = value;
  }
  return out;
}
async function configGet(key, def, exec = q) {
  const row = await exec.one("SELECT config_val FROM store_config WHERE config_key = ?", [key]);
  if (row === null) return def;
  try {
    const decoded = JSON.parse(String(row.config_val));
    if (!isPlainObject(decoded)) return def;
    return configMerge(def, decoded);
  } catch {
    return def;
  }
}
async function configSet(key, value, exec = q) {
  await exec.run(
    `INSERT INTO store_config (config_key, config_val) VALUES (?, ?)
     ON DUPLICATE KEY UPDATE config_val = VALUES(config_val)`,
    [key, JSON.stringify(value)]
  );
}
async function publicSettings(exec = q) {
  const s = await getSettings(exec);
  const sh = await getShipping(exec);
  const free = sh.freeShipping ?? {};
  return {
    name: s.name,
    email: s.email,
    phone: s.phone,
    whatsapp: s.whatsapp,
    pixDiscountPct: Number(s.pixDiscountPct) || 0,
    // 0 = o desconto do Pix vale em qualquer valor.
    pixMinOrder: Number(s.pixMinOrder ?? 0) || 0,
    payments: s.payments,
    // 0 = não há frete grátis por valor.
    freeShippingFrom: free.enabled ? Number(free.minOrder ?? 0) || 0 : 0,
    // Estimativa exibida antes de o cliente informar o CEP.
    shippingFrom: Number(sh.defaultPrice ?? 0) || 0,
    /*
     * Loja fechada para o público. A vitrine troca tudo por um aviso.
     *
     * Sai aqui, e não só numa rota própria, porque a vitrine já busca este
     * objeto na primeira tela: uma chamada a mais atrasaria a decisão e o
     * cliente veria a loja piscar antes do aviso.
     */
    storeClosed: s.storeClosed === true,
    closedMessage: String(s.closedMessage ?? ""),
    // A vitrine precisa saber para não dizer "indisponível" de peça que vende.
    madeToOrder: s.madeToOrder === true
  };
}
function productRowToApi(r, codigos, galeria) {
  const out = {
    id: r.id,
    sku: r.sku,
    name: r.name,
    category: r.category,
    categoryLabel: r.category_label,
    description: String(r.description ?? ""),
    price: Number(r.price) || 0,
    /*
     * Estoque é número, e pode ter fração.
     *
     * JSON não distingue inteiro de decimal — `7` e `7.0` são o mesmo número
     * para qualquer parser. O que muda é o que a loja aceita GUARDAR: até aqui
     * ela recusava fração, e o saldo 7,5 do ERP virava 7 ou virava erro. Agora
     * o valor atravessa inteiro nos dois sentidos.
     */
    stock: Number(r.stock) || 0,
    image: r.image,
    /*
     * `weight` é o peso em QUILOS, como número.
     *
     * Era texto livre ("0,2kg", "Base 15cm · cobre"), servindo ao mesmo tempo
     * de rótulo na vitrine e de peso para o frete — dois trabalhos
     * incompatíveis no mesmo campo. Ninguém consegue ler "0,2kg" como número, e
     * o frete tinha que adivinhar o valor no meio da frase.
     *
     * A unidade é quilo porque é a unidade dos Correios, do Melhor Envio e do
     * ERP. O rótulo continua existindo, com nome próprio: `weightLabel`.
     */
    weight: Number(r.weight_kg) || 0,
    weightLabel: String(r.weight ?? ""),
    active: Boolean(r.active),
    /*
     * Produto criado pelo ERP e RETIDO até a lojista conferir o agrupamento.
     *
     * Sai também na API do ERP, de propósito: sem isto, o integrador vê o
     * produto na lista, não o encontra na vitrine, e não tem como saber se o
     * problema é categoria, estoque ou conferência pendente. O campo responde
     * essa pergunta sem ninguém precisar abrir o painel.
     */
    pendingReview: Boolean(r.pending_group)
  };
  if (r.subcategory) out.subcategory = r.subcategory;
  if (r.long_description) out.longDescription = r.long_description;
  if (r.old_price !== null && r.old_price !== void 0) out.oldPrice = Number(r.old_price);
  if (r.tag) out.tag = r.tag;
  if (r.ingredients) out.ingredients = r.ingredients;
  if (r.highlight) out.highlight = true;
  const fabricacao = diasDeFabricacao(r);
  if (fabricacao > 0) out.productionDays = fabricacao;
  for (const [campo, coluna] of [["height", "height_cm"], ["width", "width_cm"], ["length", "length_cm"]]) {
    const cm = Number(r[coluna]) || 0;
    if (cm > 0) out[campo] = cm;
  }
  const travados = String(r.locked_fields ?? "").split(",").filter((x) => x !== "");
  if (travados.length > 0) out.lockedFields = travados;
  if (codigos !== void 0) {
    out.categoryCode = codigoNoMapa(codigos, r.category, r.subcategory);
  }
  if (galeria !== void 0 && galeria.length > 0) out.images = galeria;
  return out;
}
async function galeriasDe(ids, exec = q) {
  const mapa = /* @__PURE__ */ new Map();
  if (ids.length === 0) return mapa;
  const linhas = await exec.all(
    `SELECT product_id, url FROM product_images
      WHERE product_id IN (${placeholders(ids.length)})
      ORDER BY position ASC, id ASC`,
    ids
  );
  for (const l of linhas) {
    const chave = String(l.product_id);
    const lista = mapa.get(chave);
    if (lista) lista.push(String(l.url));
    else mapa.set(chave, [String(l.url)]);
  }
  return mapa;
}
async function fetchProducts(opcoes = {}) {
  const {
    onlyActive = true,
    exigirCategoria = false,
    semRetidos = false,
    comCodigos = false,
    comAgrupamento = false,
    exec = q
  } = opcoes;
  const filtros = [];
  if (onlyActive) filtros.push("active = 1");
  if (exigirCategoria) filtros.push("category <> ''");
  if (semRetidos) filtros.push("pending_group = 0");
  const where = filtros.length > 0 ? ` WHERE ${filtros.join(" AND ")}` : "";
  const codigos = comCodigos ? await mapaDeCodigos(exec) : void 0;
  const linhas = await exec.all(`SELECT * FROM products${where} ORDER BY position ASC, name ASC`);
  const galerias = await galeriasDe(linhas.map((r) => String(r.id)), exec);
  const agrupamento = comAgrupamento ? await agrupamentoDeProdutos(linhas.map((r) => String(r.id)), exec) : void 0;
  return linhas.map((r) => {
    const api = productRowToApi(r, codigos, galerias.get(String(r.id)));
    if (agrupamento !== void 0) {
      const g = agrupamento.get(String(r.id));
      api.groupCode = g?.groupCode ?? null;
      api.groupName = g?.groupName ?? null;
      api.options = g?.options ?? [];
    }
    return api;
  });
}
function montarMenu(categorias, subsPorCategoria) {
  const membros = /* @__PURE__ */ new Map();
  for (const c of categorias) {
    const grupo = c.group_id === null || c.group_id === void 0 ? "" : String(c.group_id);
    if (grupo === "") continue;
    const lista = membros.get(grupo);
    if (lista) lista.push(c);
    else membros.set(grupo, [c]);
  }
  const ehGrupo = /* @__PURE__ */ __name((id) => membros.has(id), "ehGrupo");
  const existe = new Set(categorias.map((c) => String(c.id)));
  const noTopo = /* @__PURE__ */ __name((c) => {
    const grupo = String(c.group_id ?? "");
    if (grupo === "") return true;
    if (!existe.has(grupo)) return true;
    return ehGrupo(String(c.id));
  }, "noTopo");
  return categorias.filter(noTopo).map((c) => {
    const id = String(c.id);
    const filhos = [
      ...(membros.get(id) ?? []).map((m) => ({
        id: String(m.id),
        name: String(m.name),
        isCategory: true
      })),
      ...subsPorCategoria.get(id) ?? []
    ];
    return {
      id,
      name: String(c.name),
      icon: String(c.icon ?? ""),
      featured: Boolean(c.featured),
      image: String(c.image ?? ""),
      blurb: String(c.blurb ?? ""),
      home: Boolean(c.home),
      position: Number(c.position) || 0,
      manual: Boolean(c.manual),
      groupId: c.group_id === null || c.group_id === void 0 ? null : String(c.group_id),
      subcategories: filhos
    };
  });
}
function documentoDoCliente(bruto) {
  const digitos = String(bruto ?? "").replace(/\D/g, "");
  if (digitos.length === 11) return { customerDocument: digitos, customerDocumentType: "cpf" };
  if (digitos.length === 14) return { customerDocument: digitos, customerDocumentType: "cnpj" };
  return { customerDocument: null, customerDocumentType: null };
}
function eixosDoPedido(r) {
  const status = String(r.status ?? "pending");
  const pago = r.paid_at !== null && r.paid_at !== void 0;
  const gravadoPagamento = String(r.payment_status ?? "");
  const paymentStatus = gravadoPagamento !== "" && gravadoPagamento !== "pending" ? gravadoPagamento : pago || ["paid", "shipped", "delivered"].includes(status) ? "paid" : "pending";
  const gravadoEntrega = String(r.fulfillment_status ?? "");
  const fulfillmentStatus = gravadoEntrega !== "" && gravadoEntrega !== "unpacked" ? gravadoEntrega : status === "delivered" ? "delivered" : status === "shipped" ? "shipped" : "unpacked";
  return { paymentStatus, fulfillmentStatus };
}
function transicaoDeStatus(status, motivo, quem) {
  const campos = ["status = ?", "updated_at = NOW()"];
  const params = [status];
  if (status === "paid") {
    campos.push("payment_status = 'paid'", "paid_at = COALESCE(paid_at, NOW())");
  }
  if (status === "shipped") {
    campos.push("fulfillment_status = 'shipped'", "shipped_at = COALESCE(shipped_at, NOW())");
  }
  if (status === "delivered") {
    campos.push(
      "fulfillment_status = 'delivered'",
      "delivered_at = COALESCE(delivered_at, NOW())"
    );
  }
  if (status === "canceled") {
    campos.push("canceled_at = COALESCE(canceled_at, NOW())");
    if (motivo.trim() !== "") {
      campos.push("cancel_reason = ?", "canceled_by = ?");
      params.push(motivo.trim().slice(0, 200), quem);
    } else {
      campos.push("canceled_by = CASE WHEN canceled_by = '' THEN ? ELSE canceled_by END");
      params.push(quem);
    }
  }
  return { sql: campos.join(", "), params };
}
function orderRowToApi(r, items, invoices = []) {
  return {
    id: r.id,
    createdAt: iso(r.created_at),
    customerName: r.customer_name,
    customerEmail: r.customer_email,
    customerPhone: r.customer_phone,
    /*
     * CPF do comprador — liberado a pedido do dono da loja, para o ERP emitir
     * NF-e ao consumidor.
     *
     * É dado pessoal, e isso tem consequência prática: a chave da API v1 passa a
     * dar acesso a CPF de cliente. Quem tiver a chave tem os CPFs. Portanto ela
     * pertence ao cofre do ERP, não a um arquivo de configuração compartilhado,
     * e o corpo destas respostas não deve ir para log.
     */
    customerCpf: String(r.customer_cpf ?? ""),
    /*
     * O documento sem máscara, e o tipo dele.
     *
     * `customerCpf` sai como o comprador digitou — com pontos e traço — e
     * continua existindo porque já é consumido. Mas número formatado não é
     * número: o ERP precisava limpar a string antes de faturar, e uma máscara
     * diferente (ou nenhuma) quebrava a limpeza. `customerDocument` é só
     * dígito, e `customerDocumentType` diz o que aqueles dígitos são — 11 e
     * 14 dígitos vão para lugares diferentes na NF-e.
     */
    ...documentoDoCliente(r.customer_cpf),
    /** Id do cliente na loja — a amarração pedido → cliente. Null se convidado. */
    customerId: r.customer_id === null || r.customer_id === void 0 ? null : String(r.customer_id),
    /** Observação escrita pelo comprador ("entregar após as 18h"). */
    customerNote: vazioOuNulo(r.customer_note),
    items: items.map((i) => {
      const quantidade = Number(i.quantity) || 0;
      const unitario = Number(i.unit_price) || 0;
      const descontoItem = Number(i.discount) || 0;
      return {
        productId: i.product_id,
        /*
         * SKU explícito. Hoje é igual ao productId porque todo produto nasce
         * no ERP, mas isso é convenção e não contrato: o ERP casa produto por
         * SKU, e no dia em que um produto nascer no painel da loja o id deixa
         * de ser um código de produto.
         */
        sku: String(i.sku ?? "") || String(i.product_id ?? ""),
        name: i.name,
        quantity: quantidade,
        unitPrice: unitario,
        discount: descontoItem,
        /*
         * Total da linha já gravado.
         *
         * Serve para o ERP conferir o arredondamento contra o subtotal. Os
         * pedidos antigos não têm a coluna preenchida; nesses, recalcula, que
         * é o mesmo número — o valor gravado só passa a divergir se algum dia
         * existir desconto por item, e é justamente aí que ele importa.
         */
        totalPrice: Number(i.total_price) > 0 ? Number(i.total_price) : round2(quantidade * unitario - descontoItem)
      };
    }),
    subtotal: Number(r.subtotal) || 0,
    shipping: Number(r.shipping_cost) || 0,
    discount: Number(r.discount) || 0,
    total: Number(r.total) || 0,
    couponCode: r.coupon_code,
    status: r.status,
    payment: r.payment,
    channel: r.channel,
    /*
     * ENDEREÇO E TRANSPORTADORA — sem estes campos o ERP não emite nota nem
     * etiqueta, e a integração para no primeiro pedido.
     *
     * O nome é `shippingAddress`, e não `shipping`: `shipping` já existe nesta
     * resposta como o VALOR do frete, e trocar o tipo de um campo publicado
     * quebraria quem já consome a API. Campo novo custa uma linha na
     * documentação; campo que muda de número para objeto custa uma integração
     * parada.
     */
    shippingAddress: {
      cep: String(r.ship_cep ?? ""),
      street: String(r.ship_street ?? ""),
      number: String(r.ship_number ?? ""),
      complement: String(r.ship_complement ?? ""),
      neighborhood: String(r.ship_neighborhood ?? ""),
      city: String(r.ship_city ?? ""),
      state: String(r.ship_state ?? ""),
      /*
       * Quem recebe, e em que telefone. Vazio cai para o comprador: é o caso
       * normal, e repetir o dado é melhor do que o ERP ter de adivinhar de
       * onde tirar o destinatário numa entrega para terceiro.
       */
      recipientName: vazioOuNulo(r.ship_recipient) ?? String(r.customer_name ?? ""),
      phone: vazioOuNulo(r.ship_phone) ?? vazioOuNulo(r.customer_phone),
      /** O país que o ERP hoje precisa chutar como "BRASIL". */
      country: String(r.ship_country ?? "BR") || "BR",
      /*
       * Código IBGE do município: null porque a loja NÃO o coleta.
       *
       * O campo existe no contrato para o ERP não precisar mudar quando ele
       * passar a vir. Mandar um código deduzido por nome + UF seria pior do
       * que não mandar: o ERP já resolve o município assim, e um palpite
       * nosso apenas moveria o erro de homônimo para dentro da NF-e.
       */
      cityIbgeCode: null
    },
    /*
     * Endereço de cobrança: null quando é o mesmo da entrega.
     *
     * A loja é B2C e não coleta endereço de cobrança separado — o cartão é
     * processado pelo Mercado Pago, que guarda o dele. Null diz exatamente
     * isso, e o ERP pode clonar o de entrega com segurança; um objeto
     * repetido faria o ERP marcar indEnderecoUnico = "0" e montar três
     * endereços iguais para um pedido que tem um só.
     */
    billingAddress: null,
    /**
     * "Jadlog · .Package — até 5 dias úteis": o que o cliente escolheu pagar.
     *
     * Mantido porque é o texto que a lojista lê. Para o ERP, use os campos
     * separados abaixo: casar transportadora por esta string nunca funciona,
     * e o pedido acaba sempre na transportadora padrão do sistema.
     */
    shippingService: String(r.shipping_service ?? ""),
    /** Transportadora, limpa: "Correios", "Jadlog". É por aqui que o ERP casa. */
    shippingCarrier: vazioOuNulo(r.shipping_carrier),
    /** Código do serviço: "PAC", "SEDEX", ".Package". */
    shippingServiceCode: vazioOuNulo(r.shipping_service_code),
    shippingServiceName: vazioOuNulo(r.shipping_service_name),
    shippingMinDays: Number(r.shipping_min_days) || 0,
    shippingMaxDays: Number(r.shipping_max_days) || 0,
    /*
     * Dias úteis de FABRICAÇÃO do pedido, como valiam na compra. 0 = não há.
     *
     * Separado de propósito: `shippingMinDays`/`shippingMaxDays` são o prazo
     * da transportadora, contado da postagem. Quem precisa da data prometida
     * ao cliente lê `deliveryEta`, que já soma os dois.
     */
    productionDays: Number(r.production_days) || 0,
    /*
     * Custo do frete PARA A LOJA, separado do que foi cobrado do cliente.
     *
     * Hoje os dois são iguais e é isso que sai. Null significa "a loja não
     * apurou", e não "zero": se algum dia a loja subsidiar frete — frete
     * grátis acima de um valor já é um subsídio —, a margem do pedido no ERP
     * sairia errada sem este campo.
     */
    shippingCostOwner: r.shipping_cost_owner === null || r.shipping_cost_owner === void 0 ? Number(r.shipping_cost) || 0 : Number(r.shipping_cost_owner),
    /** Previsão de entrega calculada na compra (AAAA-MM-DD), ou null. */
    deliveryEta: r.delivery_eta ? String(r.delivery_eta).slice(0, 10) : null,
    /*
     * Rastreio: `null` quando não existe, e não `""`.
     *
     * Mudança de contrato anunciada ao integrador: antes vinha string vazia, o
     * que obriga quem lê a testar "está em branco?" em vez de "existe?".
     */
    trackingCode: vazioOuNulo(r.tracking_code),
    trackingStatus: vazioOuNulo(r.tracking_status),
    trackingUrl: vazioOuNulo(r.tracking_url) ?? urlDeRastreio(r.tracking_code),
    /*
     * Etiqueta emitida pela loja, quando houve.
     *
     * Vai também para a API do ERP: o integrador pergunta "esse pedido já tem
     * etiqueta?" e, sem o campo, a única resposta era abrir o painel. `null`
     * significa "ainda não emitida" — e não "não sei".
     */
    labelUrl: vazioOuNulo(r.label_url),
    shipmentRef: vazioOuNulo(r.shipment_ref),
    labelProvider: vazioOuNulo(r.label_provider),
    /*
     * Quando o dinheiro entrou, ou null.
     *
     * É o fato que separa "pedido que pode sumir" de "registro de pagamento".
     * `status` não serve para isso: é editável na tela, então um pedido pago
     * marcado como cancelado continuaria parecendo descartável. Vai também na
     * API v1 — o ERP precisa da data do pagamento para a nota.
     */
    paidAt: r.paid_at ? iso(r.paid_at) : null,
    /*
     * As demais datas de transição, e a de atualização.
     *
     * Sem `updatedAt`, a varredura periódica do ERP — que o manual descreve
     * como o recurso obrigatório para quando o webhook falha — só enxergava
     * pedido NOVO, porque o filtro comparava com a data de CRIAÇÃO. Um pedido
     * feito ontem e pago hoje, cujo aviso se perdeu, ficava parado sem ninguém
     * notar. É o pior defeito possível numa integração de pedido, e ele estava
     * lá.
     */
    updatedAt: iso(r.updated_at ?? r.created_at),
    shippedAt: r.shipped_at ? iso(r.shipped_at) : null,
    deliveredAt: r.delivered_at ? iso(r.delivered_at) : null,
    canceledAt: r.canceled_at ? iso(r.canceled_at) : null,
    /*
     * Os dois eixos, ao lado do `status` de sempre.
     *
     * `status` continua sendo a esteira que a lojista vê e edita. Estes dizem
     * o que ela não consegue dizer: um pedido "shipped" não informa mais se
     * foi pago, e "canceled" não distingue pagamento recusado de desistência
     * — coisas que geram lançamentos diferentes no ERP.
     */
    ...eixosDoPedido(r),
    cancelReason: vazioOuNulo(r.cancel_reason),
    canceledBy: vazioOuNulo(r.canceled_by),
    /*
     * Detalhe do pagamento.
     *
     * Antes saía só `payment: "pix"`. Faltava tudo o que a conciliação
     * financeira precisa: quanto entrou de fato, em quantas parcelas, por
     * qual adquirente e com que id — sem o id não há como cruzar o pedido com
     * o extrato do gateway.
     */
    paymentDetails: {
      method: String(r.payment ?? ""),
      brand: vazioOuNulo(r.payment_brand),
      installments: Number(r.payment_installments) || (String(r.payment) === "pix" ? 1 : 0),
      /*
       * Quanto o gateway confirmou. Null enquanto não houve confirmação —
       * "0,00 pago" e "ainda não pagou" são coisas diferentes, e a segunda
       * não pode virar a primeira.
       */
      paidAmount: r.paid_amount === null || r.paid_amount === void 0 ? r.paid_at ? Number(r.total) || 0 : null : Number(r.paid_amount),
      gateway: vazioOuNulo(r.payment_provider),
      transactionId: vazioOuNulo(r.payment_ref),
      paidAt: r.paid_at ? iso(r.paid_at) : null,
      /** Motivo da recusa, em português, quando houve. */
      detail: vazioOuNulo(r.payment_detail)
    },
    /*
     * Desconto repartido pela origem.
     *
     * `discount` continua sendo o total. Cupom e desconto de meio de pagamento
     * viram lançamentos diferentes no ERP, e a partir de um número só não há
     * como separá-los.
     */
    discountCoupon: Number(r.discount_coupon) || 0,
    discountPayment: Number(r.discount_payment) || 0,
    /** Moeda do pedido. Fixa hoje; existe para o dia em que não for. */
    currency: String(r.currency ?? "BRL") || "BRL",
    /*
     * Existe cobrança gerada que ainda pode ser paga.
     *
     * O painel usa para não oferecer a exclusão de um pedido cujo Pix ainda
     * pode cair: sem o pedido, o webhook chegaria sem saber a que se referir e
     * o dinheiro entraria sem pedido nenhum. Só o booleano sai daqui — a
     * referência da cobrança no provedor não tem por que circular.
     */
    hasOpenCharge: String(r.payment_ref ?? "") !== "" && !r.paid_at,
    /*
     * As notas fiscais do pedido — só as URLs, nunca os binários.
     *
     * Lista VAZIA quando não há nota, e não campo ausente: o ERP usa esta
     * resposta para conferir o que já subiu, e "não veio o campo" e "não há
     * nota" precisam ser a mesma coisa para ele, senão uma versão antiga da
     * loja faria o ERP reenviar tudo.
     *
     * Nota cancelada CONTINUA aqui, com `status: "canceled"`. O ERP precisa do
     * histórico completo; quem não pode mostrá-la como válida é a loja, e isso
     * acontece na tela do comprador e na rota de download, não aqui.
     */
    invoices: invoices.map(invoiceRowToApi)
  };
}
async function invoicesPorPedido(ids, exec = q) {
  const porPedido = /* @__PURE__ */ new Map();
  if (ids.length === 0) return porPedido;
  const rows = await exec.all(
    `SELECT ${COLUNAS_DA_NOTA} FROM order_invoices
      WHERE order_id IN (${placeholders(ids.length)})
      ORDER BY issued_at ASC, nfe_key ASC`,
    ids
  );
  for (const row of rows) {
    const chave = String(row.order_id);
    const lista = porPedido.get(chave);
    if (lista) lista.push(row);
    else porPedido.set(chave, [row]);
  }
  return porPedido;
}
async function fetchOrders(limit = 500, exec = q) {
  const cap = Math.max(1, Math.min(Math.trunc(limit) || 500, 2e3));
  const orders = await exec.all(`SELECT * FROM orders ORDER BY created_at DESC LIMIT ${cap}`);
  if (orders.length === 0) return [];
  const ids = orders.map((o) => o.id);
  const rows = await exec.all(
    `SELECT * FROM order_items WHERE order_id IN (${placeholders(ids.length)}) ORDER BY id ASC`,
    ids
  );
  const byOrder = /* @__PURE__ */ new Map();
  for (const row of rows) {
    const key = String(row.order_id);
    const list = byOrder.get(key);
    if (list) list.push(row);
    else byOrder.set(key, [row]);
  }
  const notas = await invoicesPorPedido(ids, exec);
  return orders.map((o) => orderRowToApi(
    o,
    byOrder.get(String(o.id)) ?? [],
    notas.get(String(o.id)) ?? []
  ));
}
function integrationToApi(row) {
  const fields = decryptPayload(row.fields_enc);
  const safe = {};
  const configured = [];
  for (const [k, v] of Object.entries(fields)) {
    if (v === "" || v === null || v === void 0) continue;
    configured.push(k);
    safe[k] = INTEGRATION_SECRET_FIELDS.includes(k) ? "" : String(v);
  }
  return {
    id: row.id,
    enabled: Boolean(row.enabled),
    fields: safe,
    configured,
    lastStatus: row.last_status || "unknown",
    lastCheckedAt: iso(row.last_checked_at)
  };
}
async function fetchIntegrations(exec = q) {
  const rows = await exec.all("SELECT * FROM integrations");
  const byId = {};
  for (const r of rows) byId[String(r.id)] = integrationToApi(r);
  for (const id of INTEGRATION_IDS) {
    byId[id] ??= {
      id,
      enabled: false,
      fields: {},
      configured: [],
      lastStatus: "unknown",
      lastCheckedAt: null
    };
  }
  return byId;
}
async function integrationSecrets(id, exec = q) {
  const row = await exec.one("SELECT fields_enc FROM integrations WHERE id = ?", [id]);
  return row ? decryptPayload(row.fields_enc) : {};
}
var DEFAULT_SETTINGS, DEFAULT_SHIPPING, DEFAULT_RECOVERY, INTEGRATION_IDS, INTEGRATION_SECRET_FIELDS, getSettings, getShipping, getRecovery, vazioOuNulo, urlDeRastreio;
var init_store = __esm({
  "server/src/store.ts"() {
    "use strict";
    init_crypto();
    init_db();
    init_erp_categorias();
    init_fabricacao();
    init_variacoes();
    init_http();
    init_notas();
    DEFAULT_SETTINGS = {
      name: "Qu\xE9ops Pir\xE2mides",
      email: "contato@queopspiramides.com.br",
      phone: "(11) 0000-0000",
      whatsapp: "5511000000000",
      pixDiscountPct: 5,
      // 0 mantém o comportamento de antes: desconto em qualquer valor.
      pixMinOrder: 0,
      holdNewProducts: true,
      payments: { card: true, pix: true, boleto: true },
      /*
       * A loja está aberta ao público?
       *
       * Fechada, a vitrine mostra um aviso e ninguém compra — mas o painel
       * continua inteiro e NADA é apagado: pedidos, produtos e cadastros ficam
       * exatamente onde estão. É uma cortina na frente da loja, não uma
       * desmontagem.
       *
       * Existe porque montar uma loja leva semanas e o endereço já está no ar
       * desde o primeiro dia. Sem isto, a única forma de não receber um pedido no
       * meio da montagem era não publicar o site — e aí ninguém consegue
       * conferir como ele está ficando.
       *
       * Padrão ABERTA: uma loja que já vende não pode fechar sozinha por causa de
       * uma atualização.
       */
      storeClosed: false,
      closedMessage: "",
      /*
       * Venda sob encomenda: produto com prazo de fabricação continua à venda sem
       * saldo. Padrão DESLIGADA — uma atualização não pode fazer a loja começar a
       * aceitar pedido de peça que não está pronta. Quem liga é a lojista, no dia
       * em que o saldo do ERP passar a ser o de peças realmente prontas.
       */
      madeToOrder: false
    };
    DEFAULT_SHIPPING = {
      defaultPrice: 24.9,
      perState: {
        SP: 14.9,
        RJ: 19.9,
        MG: 19.9,
        ES: 22.9,
        PR: 24.9,
        SC: 24.9,
        RS: 27.9,
        DF: 22.9
      },
      cepRanges: [
        { id: "cr1", from: "01000000", to: "05999999", price: 9.9, label: "Capital SP" }
      ],
      // `states` lista UFs com frete grátis INCONDICIONAL (qualquer valor). Fica
      // vazio por padrão: com 'SP' aqui, o mínimo de R$ 199 e a faixa de CEP da
      // capital nunca seriam aplicados — todo pedido paulista sairia com frete 0.
      freeShipping: { enabled: true, minOrder: 199, states: [] },
      // Vazio de propósito: a loja não declara transportadora que não escolheu.
      defaultCarrier: ""
    };
    DEFAULT_RECOVERY = {
      enabled: true,
      delayMinutes: 60,
      message: "Ol\xE1 {nome}! \u{1F44B} Voc\xEA esqueceu alguns itens na sua sacola da Qu\xE9ops Pir\xE2mides (total {valor}). Use o cupom {cupom} e finalize com desconto: ",
      couponCode: "VOLTA10"
    };
    INTEGRATION_IDS = [
      "uno",
      "erp",
      "zapi",
      "evolution",
      "chatwoot",
      "chatvolt",
      "mercadopago",
      "pagseguro",
      "stripe",
      "pagarme",
      "correios",
      "melhorenvio",
      "frenet",
      "envia"
    ];
    INTEGRATION_SECRET_FIELDS = [
      "accessToken",
      "secretKey",
      "apiKey",
      "apiToken",
      "token",
      "clientToken",
      "password",
      "encryptionKey",
      "webhookSecret",
      "accessCode"
    ];
    __name(isPlainObject, "isPlainObject");
    __name(configMerge, "configMerge");
    __name(configGet, "configGet");
    __name(configSet, "configSet");
    getSettings = /* @__PURE__ */ __name((exec = q) => configGet("settings", DEFAULT_SETTINGS, exec), "getSettings");
    getShipping = /* @__PURE__ */ __name((exec = q) => configGet("shipping", DEFAULT_SHIPPING, exec), "getShipping");
    getRecovery = /* @__PURE__ */ __name((exec = q) => configGet("recovery", DEFAULT_RECOVERY, exec), "getRecovery");
    __name(publicSettings, "publicSettings");
    __name(productRowToApi, "productRowToApi");
    __name(galeriasDe, "galeriasDe");
    __name(fetchProducts, "fetchProducts");
    __name(montarMenu, "montarMenu");
    vazioOuNulo = /* @__PURE__ */ __name((v) => {
      const s = String(v ?? "").trim();
      return s === "" ? null : s;
    }, "vazioOuNulo");
    urlDeRastreio = /* @__PURE__ */ __name((codigo) => {
      const c = String(codigo ?? "").trim().toUpperCase();
      return /^[A-Z]{2}\d{9}[A-Z]{2}$/.test(c) ? `https://rastreamento.correios.com.br/app/index.php?objetos=${c}` : null;
    }, "urlDeRastreio");
    __name(documentoDoCliente, "documentoDoCliente");
    __name(eixosDoPedido, "eixosDoPedido");
    __name(transicaoDeStatus, "transicaoDeStatus");
    __name(orderRowToApi, "orderRowToApi");
    __name(invoicesPorPedido, "invoicesPorPedido");
    __name(fetchOrders, "fetchOrders");
    __name(integrationToApi, "integrationToApi");
    __name(fetchIntegrations, "fetchIntegrations");
    __name(integrationSecrets, "integrationSecrets");
  }
});

// server/src/melhorenvio.ts
var melhorenvio_exports = {};
__export(melhorenvio_exports, {
  amostraDeServicos: () => amostraDeServicos,
  comCepNoRecado: () => comCepNoRecado,
  cotar: () => cotar,
  credsFrom: () => credsFrom,
  detalheDoErro: () => detalheDoErro,
  mapearOpcoes: () => mapearOpcoes,
  servicosSelecionados: () => servicosSelecionados
});
function credsFrom(f) {
  const s = /* @__PURE__ */ __name((k) => {
    const v = f[k];
    return v === null || v === void 0 || typeof v === "object" ? "" : String(v).trim();
  }, "s");
  return {
    token: s("token"),
    sandbox: s("sandbox").toLowerCase(),
    originCep: s("originCep").replace(/\D/g, ""),
    services: s("services")
  };
}
function base(c) {
  return c.sandbox === "sandbox" ? "https://sandbox.melhorenvio.com.br" : "https://melhorenvio.com.br";
}
function servicosSelecionados(c) {
  return c.services.split(/[,;\s]+/).map((x) => x.replace(/\D/g, "")).filter((x) => x !== "");
}
function numero(v) {
  const n = Number(String(v ?? "").replace(",", "."));
  return Number.isFinite(n) ? n : 0;
}
function detalheDoErro(body2) {
  const limpo = String(body2 ?? "").trim();
  if (limpo === "") return "";
  try {
    const d = JSON.parse(limpo);
    const e = d.errors ?? d.error ?? d.message ?? d.msg;
    if (typeof e === "string" && e.trim() !== "") return e.trim().slice(0, 300);
    if (Array.isArray(e)) return e.map(String).join(" \xB7 ").slice(0, 300);
    if (e !== null && typeof e === "object") {
      const partes = [];
      for (const [campo, msgs] of Object.entries(e)) {
        const texto2 = Array.isArray(msgs) ? msgs.map(String).join(", ") : String(msgs);
        partes.push(`${campo}: ${texto2}`);
      }
      if (partes.length > 0) return partes.join(" \xB7 ").slice(0, 300);
    }
    return limpo.slice(0, 300);
  } catch {
    return limpo.length <= 300 ? limpo : "";
  }
}
function comMascara(cep) {
  return cep.length === 8 ? `${cep.slice(0, 5)}-${cep.slice(5)}` : cep;
}
function comCepNoRecado(detalhe, origem2, destino) {
  if (!/cep|postal/i.test(detalhe)) return detalhe;
  return `${detalhe} (origem ${comMascara(origem2)} \u2192 destino ${comMascara(destino)}). CEP gen\xE9rico de cidade (terminado em -000) costuma ser recusado pelo Melhor Envio, mesmo sendo aceito pelos Correios: teste com um CEP de rua.`;
}
async function cotar(c, cepDestino, itens, apenasServicos = []) {
  const destino = String(cepDestino ?? "").replace(/\D/g, "");
  if (c.token === "") return { opcoes: [], erro: "Token do Melhor Envio n\xE3o cadastrado." };
  if (c.originCep.length !== 8) return { opcoes: [], erro: "CEP de origem n\xE3o configurado no painel." };
  if (destino.length !== 8) return { opcoes: [], erro: "CEP de destino inv\xE1lido." };
  if (itens.length === 0) return { opcoes: [], erro: "Carrinho vazio." };
  const corpo = {
    from: { postal_code: c.originCep },
    to: { postal_code: destino },
    products: itens.map((i, indice) => ({
      /*
       * Id curto e sequencial, não o nosso slug.
       *
       * O Melhor Envio só devolve este campo de volta — ele não significa nada
       * para eles. Mandar o slug do produto
       * ("adesivo-grafico-radiestesia-9-circulos-g-6-5cm-1040", 51 caracteres)
       * arriscava o limite de tamanho do campo e derrubava a cotação inteira com
       * "The given data was invalid.", que não diz qual campo é.
       */
      id: String(indice + 1),
      width: MIN_LARGURA,
      height: MIN_ALTURA,
      length: MIN_COMPRIMENTO,
      // A API espera QUILOS; o resto do sistema trabalha em gramas.
      weight: Math.max(MIN_PESO_GRAMAS, Math.round(i.pesoGramas)) / 1e3,
      insurance_value: Number(i.precoUnitario.toFixed(2)),
      quantity: Math.max(1, Math.round(i.quantidade))
    })),
    options: { receipt: false, own_hand: false }
  };
  if (apenasServicos.length > 0) corpo.services = apenasServicos.join(",");
  const r = await httpCall(
    "POST",
    `${base(c)}/api/v2/me/shipment/calculate`,
    {
      Authorization: "Bearer " + c.token,
      Accept: "application/json",
      "User-Agent": USER_AGENT
    },
    corpo
  );
  if (!r.ok) {
    console.error(
      `[queops] Melhor Envio recusou a cota\xE7\xE3o (HTTP ${r.status}):`,
      String(r.body ?? "").slice(0, 600)
    );
    if (r.status === 401 || r.status === 403) {
      return {
        opcoes: [],
        erro: "Token recusado pelo Melhor Envio. Gere um novo em Melhor Envio \u2192 Configura\xE7\xF5es \u2192 Tokens e confira se o ambiente (production/sandbox) confere."
      };
    }
    const detalhe = detalheDoErro(r.body);
    return {
      opcoes: [],
      erro: detalhe !== "" ? comCepNoRecado(detalhe, c.originCep, destino) : `Melhor Envio respondeu HTTP ${r.status}. ${r.error}`.trim()
    };
  }
  let lista;
  try {
    lista = JSON.parse(r.body);
  } catch {
    return { opcoes: [], erro: "Resposta inesperada do Melhor Envio." };
  }
  if (!Array.isArray(lista)) {
    return { opcoes: [], erro: detalheDoErro(r.body) || "Resposta inesperada do Melhor Envio." };
  }
  return { opcoes: mapearOpcoes(lista), erro: "" };
}
function mapearOpcoes(lista) {
  return lista.map((bruto) => {
    const item = bruto ?? {};
    const empresa = item.company ?? {};
    const transportadora = String(empresa.name ?? "").trim();
    const modalidade = String(item.name ?? "").trim();
    const preco = numero(item.custom_price ?? item.price);
    const erroItem = typeof item.error === "string" ? item.error.trim() : "";
    return {
      servico: String(item.id ?? ""),
      nome: transportadora === "" ? modalidade : `${transportadora} \xB7 ${modalidade}`,
      transportadora,
      preco: erroItem === "" ? preco : 0,
      prazoDias: Math.round(numero(item.delivery_time)),
      erro: erroItem !== "" ? erroItem : preco > 0 ? "" : "sem pre\xE7o"
    };
  });
}
async function amostraDeServicos(c) {
  return cotar(c, "01310100", [{ id: "amostra", pesoGramas: 500, precoUnitario: 100, quantidade: 1 }]);
}
var USER_AGENT, MIN_COMPRIMENTO, MIN_LARGURA, MIN_ALTURA, MIN_PESO_GRAMAS;
var init_melhorenvio = __esm({
  "server/src/melhorenvio.ts"() {
    "use strict";
    init_providers();
    USER_AGENT = "Queops Piramides (contato@queopspiramides.com.br)";
    __name(credsFrom, "credsFrom");
    __name(base, "base");
    __name(servicosSelecionados, "servicosSelecionados");
    MIN_COMPRIMENTO = 16;
    MIN_LARGURA = 11;
    MIN_ALTURA = 2;
    MIN_PESO_GRAMAS = 300;
    __name(numero, "numero");
    __name(detalheDoErro, "detalheDoErro");
    __name(comMascara, "comMascara");
    __name(comCepNoRecado, "comCepNoRecado");
    __name(cotar, "cotar");
    __name(mapearOpcoes, "mapearOpcoes");
    __name(amostraDeServicos, "amostraDeServicos");
  }
});

// server/src/envia.ts
var envia_exports = {};
__export(envia_exports, {
  amostraDeServicos: () => amostraDeServicos2,
  cancelarEnvio: () => cancelarEnvio,
  causasDeCotacaoVazia: () => causasDeCotacaoVazia,
  codigosDeTransportadoras: () => codigosDeTransportadoras,
  cotar: () => cotar2,
  credsFrom: () => credsFrom2,
  detalheDoErro: () => detalheDoErro2,
  ehSandbox: () => ehSandbox,
  esquecerTransportadoras: () => esquecerTransportadoras,
  gerarEtiqueta: () => gerarEtiqueta,
  mapearOpcoes: () => mapearOpcoes2,
  pacoteDo: () => pacoteDo,
  problemaNasCredenciais: () => problemaNasCredenciais,
  rastrear: () => rastrear,
  resumoDaResposta: () => resumoDaResposta,
  servicosSelecionados: () => servicosSelecionados2,
  transportadorasDoPais: () => transportadorasDoPais,
  transportadorasDosServicos: () => transportadorasDosServicos
});
function credsFrom2(f) {
  const s = /* @__PURE__ */ __name((k) => {
    const v = f[k];
    return v === null || v === void 0 || typeof v === "object" ? "" : String(v).trim();
  }, "s");
  return {
    token: s("token"),
    sandbox: s("sandbox").toLowerCase(),
    services: s("services"),
    originName: s("originName"),
    originPhone: s("originPhone").replace(/\D/g, ""),
    originStreet: s("originStreet"),
    originNumber: s("originNumber"),
    originDistrict: s("originDistrict"),
    originCity: s("originCity"),
    originState: s("originState").toUpperCase().slice(0, 2),
    originCep: s("originCep").replace(/\D/g, ""),
    boxLength: medida(s("boxLength")),
    boxWidth: medida(s("boxWidth")),
    boxHeight: medida(s("boxHeight"))
  };
}
function medida(v) {
  const n = Number(String(v).replace(",", "."));
  if (!Number.isFinite(n) || n <= 0) return 0;
  return Math.min(200, Math.round(n * 10) / 10);
}
function ehSandbox(c) {
  return c.sandbox === "sandbox" || c.sandbox === "teste" || c.sandbox === "test";
}
function base2(c) {
  return ehSandbox(c) ? "https://api-test.envia.com" : "https://api.envia.com";
}
function baseConsultas(c) {
  return ehSandbox(c) ? "https://queries.test.envia.com" : "https://queries.envia.com";
}
function servicosSelecionados2(c) {
  return c.services.split(/[,;\n]+/).map((x) => x.trim().toLowerCase()).filter((x) => x !== "");
}
function problemaNasCredenciais(c) {
  if (c.token === "") return "Token da Envia n\xE3o cadastrado.";
  const faltando = [];
  if (c.originName === "") faltando.push("nome do remetente");
  if (c.originPhone.length < 10) faltando.push("telefone do remetente");
  if (c.originStreet === "") faltando.push("rua de origem");
  if (c.originCity === "") faltando.push("cidade de origem");
  if (c.originState.length !== 2) faltando.push("UF de origem");
  if (c.originCep.length !== 8) faltando.push("CEP de origem");
  if (faltando.length === 0) return "";
  return `Falta preencher, em Painel \u2192 Integra\xE7\xF5es \u2192 Envia: ${faltando.join(", ")}. A Envia exige o endere\xE7o completo do remetente \u2014 diferente dos Correios e do Melhor Envio, que se contentam com o CEP \u2014 porque ela tamb\xE9m emite a etiqueta.`;
}
function numero2(v) {
  const n = Number(String(v ?? "").replace(",", "."));
  return Number.isFinite(n) ? n : 0;
}
function pacoteDo(itens, c) {
  const gramas = itens.reduce(
    (t, i) => t + Math.max(0, i.pesoGramas) * Math.max(1, Math.round(i.quantidade)),
    0
  );
  const valor2 = itens.reduce(
    (t, i) => t + Math.max(0, i.precoUnitario) * Math.max(1, Math.round(i.quantidade)),
    0
  );
  return {
    type: "box",
    content: "Artigos de decoracao",
    amount: 1,
    declaredValue: Number(valor2.toFixed(2)),
    lengthUnit: "CM",
    weightUnit: "KG",
    weight: Math.max(MIN_PESO_GRAMAS2, Math.round(gramas)) / 1e3,
    dimensions: {
      length: Math.max(MIN_COMPRIMENTO2, c.boxLength),
      width: Math.max(MIN_LARGURA2, c.boxWidth),
      height: Math.max(MIN_ALTURA2, c.boxHeight)
    }
  };
}
function origem(c) {
  return {
    name: c.originName,
    phone: c.originPhone,
    street: c.originStreet,
    number: c.originNumber || "S/N",
    district: c.originDistrict,
    city: c.originCity,
    state: c.originState,
    country: "BR",
    postalCode: c.originCep
  };
}
function destinoApi(d) {
  return {
    name: d.name || "Cliente",
    phone: String(d.phone ?? "").replace(/\D/g, "") || "0000000000",
    street: d.street || "Nao informado",
    number: d.number || "S/N",
    district: d.district,
    city: d.city,
    state: String(d.state ?? "").toUpperCase().slice(0, 2),
    country: "BR",
    postalCode: String(d.cep ?? "").replace(/\D/g, "")
  };
}
function detalheDoErro2(body2) {
  const limpo = String(body2 ?? "").trim();
  if (limpo === "") return "";
  try {
    const d = JSON.parse(limpo);
    const e = d.error ?? d.message ?? d.meta ?? d.errors;
    if (typeof e === "string" && e.trim() !== "") return e.trim().slice(0, 300);
    if (Array.isArray(e)) return e.map((x) => String(x?.message ?? x)).join(" \xB7 ").slice(0, 300);
    if (e !== null && typeof e === "object") {
      const o = e;
      const msg = o.message ?? o.description ?? "";
      if (String(msg).trim() !== "") return String(msg).trim().slice(0, 300);
      return JSON.stringify(e).slice(0, 300);
    }
    return limpo.slice(0, 300);
  } catch {
    return limpo.length <= 300 ? limpo : limpo.slice(0, 300);
  }
}
function recusaDeToken(c) {
  const ambiente2 = ehSandbox(c) ? "sandbox (api-test.envia.com)" : "produ\xE7\xE3o (api.envia.com)";
  return `Token recusado pela Envia em ${ambiente2}. As chaves s\xE3o por ambiente: uma gerada no painel de teste n\xE3o funciona em produ\xE7\xE3o, e vice-versa. Gere a chave em Developer \u2192 API Keys do painel correspondente.`;
}
async function chamar(c, caminho, corpo, timeoutMs = 2e4) {
  const r = await httpCall(
    "POST",
    `${base2(c)}${caminho}`,
    { Authorization: "Bearer " + c.token, Accept: "application/json" },
    corpo,
    timeoutMs
  );
  if (!r.ok) {
    console.error(
      `[queops] Envia recusou ${caminho} (HTTP ${r.status}):`,
      String(r.body ?? "").slice(0, 600)
    );
    if (r.status === 401 || r.status === 403) return { dados: null, erro: recusaDeToken(c) };
    const detalhe = detalheDoErro2(r.body);
    return {
      dados: null,
      erro: detalhe !== "" ? detalhe : `Envia respondeu HTTP ${r.status}. ${r.error}`.trim()
    };
  }
  try {
    return { dados: JSON.parse(r.body), erro: "" };
  } catch {
    return { dados: null, erro: "Resposta inesperada da Envia (n\xE3o era JSON)." };
  }
}
function listaDe(dados) {
  const d = dados ?? {};
  const lista = Array.isArray(d.data) ? d.data : Array.isArray(dados) ? dados : [];
  return lista.filter((x) => x !== null && typeof x === "object");
}
function mapearOpcoes2(lista) {
  return lista.map((item) => {
    const transportadora = String(item.carrierDescription ?? item.carrier ?? "").trim();
    const servicoNome = String(item.serviceDescription ?? item.service ?? "").trim();
    const par = `${String(item.carrier ?? "").toLowerCase()}|${String(item.service ?? "").toLowerCase()}`;
    const preco = numero2(item.totalPrice ?? item.basePrice);
    const entrega = item.deliveryDate ?? {};
    let prazo = Math.round(numero2(entrega.dateDifference));
    if (prazo <= 0) {
      const numeros = String(item.deliveryEstimate ?? "").match(/\d+/g) ?? [];
      prazo = numeros.length > 0 ? Math.max(...numeros.map(Number)) : 0;
    }
    return {
      servico: par,
      nome: transportadora === "" ? servicoNome : servicoNome === "" ? transportadora : `${transportadora} \xB7 ${servicoNome}`,
      transportadora,
      preco,
      prazoDias: prazo,
      erro: preco > 0 ? "" : "sem pre\xE7o na resposta"
    };
  });
}
async function cotar2(c, cepDestino, itens, apenasServicos = [], ufDestino = "", cidadeDestino = "", destinoCompleto = {}) {
  const problema = problemaNasCredenciais(c);
  if (problema !== "") return { opcoes: [], erro: problema, resposta: "" };
  const destino = String(cepDestino ?? "").replace(/\D/g, "");
  if (destino.length !== 8) return { opcoes: [], erro: "CEP de destino inv\xE1lido.", resposta: "" };
  if (itens.length === 0) return { opcoes: [], erro: "Carrinho vazio.", resposta: "" };
  const uf = String(ufDestino ?? "").toUpperCase().slice(0, 2);
  const corpo = {
    /*
     * Bairro vazio não vai: a própria documentação da Envia lista "endereço
     * inválido" como causa de cotação vazia, e bairro é obrigatório para as
     * transportadoras brasileiras. No remetente ele é um campo opcional do
     * painel — aqui, na cotação, entra um valor genérico em vez de vazio.
     *
     * Isto vale SÓ para cotar. A etiqueta continua saindo com o endereço que a
     * lojista cadastrou, sem remendo: uma etiqueta com bairro inventado é uma
     * encomenda que volta.
     */
    origin: { ...origem(c), district: c.originDistrict || "Centro" },
    destination: {
      name: "Cliente",
      phone: c.originPhone,
      street: destinoCompleto.street || "Nao informado",
      number: destinoCompleto.number || "S/N",
      district: destinoCompleto.district || "Centro",
      city: cidadeDestino || uf || "Nao informado",
      state: uf,
      country: "BR",
      postalCode: destino
    },
    packages: [pacoteDo(itens, c)],
    settings: { currency: "BRL" }
  };
  let avisoDaDescoberta = "";
  let transportadoras;
  if (apenasServicos.length > 0) {
    transportadoras = transportadorasDosServicos(apenasServicos);
  } else {
    const d = await transportadorasDoPais(c);
    transportadoras = d.lista;
    if (d.erro !== "") avisoDaDescoberta = d.erro;
  }
  if (transportadoras.length === 0) {
    return {
      opcoes: [],
      erro: "",
      resposta: "n\xE3o h\xE1 transportadora nenhuma para perguntar."
    };
  }
  const respostas = await Promise.all(transportadoras.map(async (carrier) => {
    const { dados, erro } = await chamar(c, "/ship/rate/", {
      ...corpo,
      shipment: { type: 1, carrier }
    });
    return { carrier, dados, erro };
  }));
  const todas = [];
  const problemas = [];
  for (const r of respostas) {
    if (r.erro !== "") {
      problemas.push(`${r.carrier}: ${r.erro}`);
      continue;
    }
    const desta = mapearOpcoes2(listaDe(r.dados));
    if (desta.length === 0) problemas.push(`${r.carrier}: ${resumoDaResposta(r.dados)}`);
    todas.push(...desta);
  }
  const comPreco = todas.filter((o) => o.preco > 0);
  if (comPreco.length === 0 && respostas.every((r) => r.erro !== "")) {
    return { opcoes: [], erro: respostas[0].erro, resposta: "" };
  }
  let resposta = "";
  if (comPreco.length === 0) {
    resposta = [
      avisoDaDescoberta,
      problemas.slice(0, 4).join(" \xB7 ")
    ].filter((x) => x !== "").join(" Perguntei assim mesmo, e: ").slice(0, 700);
    console.error(
      "[queops] Envia cotou ZERO transportadoras.",
      `origem ${c.originCep} \u2192 destino ${destino}.`,
      `tentadas: ${transportadoras.join(", ")}.`,
      "problemas:",
      problemas.join(" | ").slice(0, 900)
    );
  }
  if (apenasServicos.length === 0) return { opcoes: todas, erro: "", resposta };
  const marcados = new Set(apenasServicos.map((x) => x.toLowerCase()));
  return {
    opcoes: todas.filter((o) => marcados.has(o.servico)),
    erro: "",
    resposta
  };
}
function transportadorasDosServicos(servicos) {
  return [...new Set(
    servicos.map((x) => String(x ?? "").split("|")[0].trim().toLowerCase()).filter((x) => x !== "")
  )];
}
function codigosDeTransportadoras(corpo) {
  let bruto;
  try {
    bruto = JSON.parse(String(corpo ?? ""));
  } catch {
    return null;
  }
  const d = bruto ?? {};
  const itens = Array.isArray(bruto) ? bruto : Array.isArray(d.data) ? d.data : Array.isArray(d.carriers) ? d.carriers : [];
  return [...new Set(
    itens.map((x) => {
      const o = x ?? {};
      return String(o.carrier ?? o.name ?? "").trim().toLowerCase().replace(/\s+/g, "");
    }).filter((x) => x !== "")
  )];
}
async function transportadorasDoPais(c, pais = "BR") {
  const ambiente2 = ehSandbox(c) ? "sandbox" : "production";
  const agora = Date.now();
  if (cacheDeTransportadoras !== null && cacheDeTransportadoras.ambiente === ambiente2 && agora - cacheDeTransportadoras.quando < VALIDADE_DO_CACHE && cacheDeTransportadoras.lista.length > 0) {
    return { lista: cacheDeTransportadoras.lista, erro: "", reserva: false };
  }
  const comReserva = /* @__PURE__ */ __name((erro) => {
    console.error(`[queops] Envia: ${erro} Usando a lista de reserva.`);
    return { lista: RESERVA_BR, erro, reserva: true };
  }, "comReserva");
  const r = await httpCall(
    "GET",
    `${baseConsultas(c)}/carrier?country_code=${encodeURIComponent(pais)}`,
    { Authorization: "Bearer " + c.token, Accept: "application/json" },
    null,
    15e3
  );
  if (!r.ok) {
    const detalhe = detalheDoErro2(r.body) || r.error || "";
    return comReserva(
      `a consulta de transportadoras (${baseConsultas(c)}/carrier) respondeu HTTP ${r.status}` + (detalhe !== "" ? `: ${detalhe.slice(0, 200)}` : ".")
    );
  }
  const lista = codigosDeTransportadoras(r.body);
  if (lista === null) {
    return comReserva("a consulta de transportadoras devolveu algo que n\xE3o \xE9 JSON.");
  }
  if (lista.length === 0) {
    return comReserva(`a consulta de transportadoras devolveu nenhuma para ${pais}.`);
  }
  cacheDeTransportadoras = { quando: agora, ambiente: ambiente2, lista };
  return { lista, erro: "", reserva: false };
}
function esquecerTransportadoras() {
  cacheDeTransportadoras = null;
}
function resumoDaResposta(dados) {
  const d = dados ?? {};
  const lista = Array.isArray(d.data) ? d.data : Array.isArray(dados) ? dados : [];
  const motivos = [];
  for (const item of lista) {
    if (item === null || typeof item !== "object") continue;
    const o = item;
    const quem = String(o.carrierDescription ?? o.carrier ?? "").trim();
    const porque = String(o.message ?? o.error ?? o.description ?? "").trim();
    if (porque !== "") motivos.push(quem === "" ? porque : `${quem}: ${porque}`);
  }
  if (motivos.length > 0) return motivos.slice(0, 4).join(" \xB7 ").slice(0, 400);
  for (const chave of ["error", "errors", "message"]) {
    const bruto = d[chave];
    if (bruto === null || bruto === void 0) continue;
    const texto2 = typeof bruto === "string" ? bruto : detalheDoErro2(JSON.stringify({ [chave]: bruto }));
    if (String(texto2).trim() !== "") return String(texto2).trim().slice(0, 400);
  }
  if (lista.length === 0) return "a Envia respondeu com a lista vazia, sem nenhum motivo.";
  return `a Envia devolveu ${lista.length} item(ns), nenhum com pre\xE7o.`;
}
async function amostraDeServicos2(c) {
  return await cotar2(
    c,
    "01310100",
    [{ id: "amostra", pesoGramas: 1e3, precoUnitario: 100, quantidade: 1 }],
    [],
    "SP",
    "Sao Paulo",
    /*
     * Destino COMPLETO e real (Av. Paulista 1578, Bela Vista).
     *
     * No checkout a loja só tem o CEP — rua e número do cliente só existem na
     * última tela — e por isso a cotação manda "Nao informado" nesses campos.
     * Para o cliente isso é inevitável; para o TESTE do painel é um ruído que
     * custa caro: endereço incompleto é uma das quatro causas de cotação vazia
     * na documentação da Envia, e enquanto ela estiver em jogo o teste não
     * consegue responder se o problema é a conta ou o pedido.
     *
     * Com um endereço de verdade, zero transportadoras passa a significar uma
     * coisa só.
     */
    { street: "Avenida Paulista", number: "1578", district: "Bela Vista" }
  );
}
function causasDeCotacaoVazia(c) {
  const semCaixa = c.boxLength === 0 && c.boxWidth === 0 && c.boxHeight === 0;
  return "Agora a loja pergunta transportadora por transportadora, e a resposta de cada uma aparece acima. Pela documenta\xE7\xE3o da Envia, cota\xE7\xE3o vazia tem quatro causas: a conta n\xE3o tem aquela transportadora habilitada; a transportadora n\xE3o atende a rota; as medidas ou o peso do pacote est\xE3o fora do que ela aceita; ou o endere\xE7o de origem est\xE1 incompleto." + (semCaixa ? " Comece pela CAIXA PADR\xC3O, logo acima: em branco, a cota\xE7\xE3o vai com 16 \xD7 11 \xD7 2 cm, que \xE9 o m\xEDnimo dos Correios \u2014 uma caixa desse tamanho com 1 kg dentro \xE9 mais densa que alum\xEDnio, e quem confere cubagem n\xE3o cota." : ` A caixa configurada \xE9 ${c.boxLength || 16} \xD7 ${c.boxWidth || 11} \xD7 ${c.boxHeight || 2} cm; confira se \xE9 mesmo a que voc\xEAs usam.`);
}
async function gerarEtiqueta(c, servico, destino, itens) {
  const problema = problemaNasCredenciais(c);
  if (problema !== "") return { ...SEM_ETIQUETA, erro: problema };
  const [transportadora, codigo] = String(servico ?? "").toLowerCase().split("|");
  if (!transportadora || !codigo) {
    return {
      ...SEM_ETIQUETA,
      erro: "Este pedido n\xE3o tem um servi\xE7o da Envia escolhido. A etiqueta s\xF3 sai para pedido cujo frete foi cotado pela Envia no checkout."
    };
  }
  if (String(destino.cep ?? "").replace(/\D/g, "").length !== 8) {
    return { ...SEM_ETIQUETA, erro: "O pedido est\xE1 sem CEP de entrega." };
  }
  if (String(destino.city ?? "").trim() === "" || String(destino.state ?? "").trim() === "") {
    return { ...SEM_ETIQUETA, erro: "O pedido est\xE1 sem cidade ou UF de entrega." };
  }
  const corpo = {
    origin: origem(c),
    destination: destinoApi(destino),
    packages: [pacoteDo(itens, c)],
    shipment: { type: 1, carrier: transportadora, service: codigo },
    /*
     * PDF em 4x6 polegadas: é o formato das impressoras térmicas de etiqueta,
     * e também imprime em folha A4 sem ficar ilegível. Pedir "ZPL" geraria um
     * arquivo que só a térmica entende, e a loja não tem uma.
     */
    settings: { printFormat: "PDF", printSize: "STOCK_4X6", currency: "BRL" }
  };
  const { dados, erro } = await chamar(c, "/ship/generate/", corpo, 4e4);
  if (erro !== "") return { ...SEM_ETIQUETA, erro };
  const primeira = listaDe(dados)[0];
  if (primeira === void 0) {
    return { ...SEM_ETIQUETA, erro: "A Envia respondeu sem etiqueta. Nada foi cobrado." };
  }
  const pacote = Array.isArray(primeira.packages) ? primeira.packages[0] : null;
  return {
    erro: "",
    rastreio: String(primeira.trackingNumber ?? pacote?.trackingNumber ?? ""),
    etiquetaUrl: String(primeira.label ?? ""),
    rastreioUrl: String(primeira.trackUrl ?? pacote?.trackUrl ?? ""),
    envioId: String(primeira.shipmentId ?? ""),
    preco: numero2(primeira.totalPrice)
  };
}
async function cancelarEnvio(c, envioId) {
  if (String(envioId ?? "").trim() === "") {
    return { ok: false, erro: "Este pedido n\xE3o tem envio emitido na Envia." };
  }
  const { erro } = await chamar(c, "/ship/cancel/", { shipmentId: [String(envioId).trim()] });
  return { ok: erro === "", erro };
}
async function rastrear(c, codigo) {
  if (c.token === "") return { eventos: [], erro: "Token da Envia n\xE3o cadastrado." };
  const limpo = String(codigo ?? "").trim();
  if (limpo === "") return { eventos: [], erro: "Pedido sem c\xF3digo de rastreio." };
  const { dados, erro } = await chamar(c, "/ship/generaltrack/", { trackingNumbers: [limpo] });
  if (erro !== "") return { eventos: [], erro };
  const primeira = listaDe(dados)[0];
  if (primeira === void 0) {
    return { eventos: [], erro: "A Envia n\xE3o encontrou este c\xF3digo de rastreio." };
  }
  const brutos = [primeira.history, primeira.events, primeira.statusHistory, primeira.tracking].find((x) => Array.isArray(x) && x.length > 0);
  if (brutos === void 0) {
    const status = String(
      primeira.status?.description ?? primeira.statusDescription ?? primeira.status ?? ""
    ).trim();
    return status === "" ? { eventos: [], erro: "A Envia ainda n\xE3o tem movimenta\xE7\xE3o para este c\xF3digo." } : { eventos: [{ data: "", descricao: status, local: "" }], erro: "" };
  }
  const eventos = brutos.map((e) => ({
    data: String(e.date ?? e.datetime ?? e.updatedAt ?? ""),
    descricao: String(e.description ?? e.status ?? e.statusDescription ?? "").trim(),
    local: String(e.location ?? e.city ?? e.place ?? "").trim()
  })).filter((e) => e.descricao !== "");
  return { eventos, erro: "" };
}
var MIN_COMPRIMENTO2, MIN_LARGURA2, MIN_ALTURA2, MIN_PESO_GRAMAS2, VALIDADE_DO_CACHE, cacheDeTransportadoras, RESERVA_BR, SEM_ETIQUETA;
var init_envia = __esm({
  "server/src/envia.ts"() {
    "use strict";
    init_providers();
    __name(credsFrom2, "credsFrom");
    __name(medida, "medida");
    __name(ehSandbox, "ehSandbox");
    __name(base2, "base");
    __name(baseConsultas, "baseConsultas");
    __name(servicosSelecionados2, "servicosSelecionados");
    __name(problemaNasCredenciais, "problemaNasCredenciais");
    MIN_COMPRIMENTO2 = 16;
    MIN_LARGURA2 = 11;
    MIN_ALTURA2 = 2;
    MIN_PESO_GRAMAS2 = 300;
    __name(numero2, "numero");
    __name(pacoteDo, "pacoteDo");
    __name(origem, "origem");
    __name(destinoApi, "destinoApi");
    __name(detalheDoErro2, "detalheDoErro");
    __name(recusaDeToken, "recusaDeToken");
    __name(chamar, "chamar");
    __name(listaDe, "listaDe");
    __name(mapearOpcoes2, "mapearOpcoes");
    __name(cotar2, "cotar");
    __name(transportadorasDosServicos, "transportadorasDosServicos");
    VALIDADE_DO_CACHE = 6 * 60 * 60 * 1e3;
    cacheDeTransportadoras = null;
    RESERVA_BR = [
      "correios",
      "jadlog",
      "loggi",
      "buslog",
      "jtexpress",
      "totalexpress",
      "shippify",
      "dhl",
      "fedex",
      "ups"
    ];
    __name(codigosDeTransportadoras, "codigosDeTransportadoras");
    __name(transportadorasDoPais, "transportadorasDoPais");
    __name(esquecerTransportadoras, "esquecerTransportadoras");
    __name(resumoDaResposta, "resumoDaResposta");
    __name(amostraDeServicos2, "amostraDeServicos");
    __name(causasDeCotacaoVazia, "causasDeCotacaoVazia");
    SEM_ETIQUETA = {
      erro: "",
      rastreio: "",
      etiquetaUrl: "",
      rastreioUrl: "",
      envioId: "",
      preco: 0
    };
    __name(gerarEtiqueta, "gerarEtiqueta");
    __name(cancelarEnvio, "cancelarEnvio");
    __name(rastrear, "rastrear");
  }
});

// server/src/correios.ts
var correios_exports = {};
__export(correios_exports, {
  SERVICO_PAC: () => SERVICO_PAC,
  SERVICO_SEDEX: () => SERVICO_SEDEX,
  _internos: () => _internos,
  autenticar: () => autenticar,
  cotar: () => cotar3,
  cotarTodos: () => cotarTodos,
  credsFrom: () => credsFrom3,
  esquecerToken: () => esquecerToken,
  nomeDoServico: () => nomeDoServico,
  rastrear: () => rastrear2,
  servicesOf: () => servicesOf
});
function nomeDoServico(codigo) {
  return NOMES[codigo] ?? `Correios ${codigo}`;
}
function credsFrom3(f) {
  const s = /* @__PURE__ */ __name((k) => String(f[k] ?? "").trim(), "s");
  return {
    user: s("user"),
    accessCode: s("accessCode"),
    postingCard: s("postingCard").replace(/\D/g, ""),
    contract: s("contract"),
    dr: s("dr"),
    services: s("services"),
    originCep: s("originCep").replace(/\D/g, "")
  };
}
function servicesOf(c) {
  const lista = (c.services ?? "").split(/[,;\s]+/).map((x) => x.replace(/\D/g, "")).filter((x) => x.length > 0);
  return lista.length > 0 ? lista : [SERVICO_PAC, SERVICO_SEDEX];
}
async function autenticar(c) {
  const chave = `${c.user}:${c.postingCard}`;
  const agora = Date.now();
  const salvo = cache.get(chave);
  if (salvo && salvo.expiraEm - 5 * 6e4 > agora) {
    return { token: salvo.token, erro: "" };
  }
  const basic = Buffer.from(`${c.user}:${c.accessCode}`).toString("base64");
  const r = await httpCall(
    "POST",
    `${BASE}/token/v1/autentica/cartaopostagem`,
    { Authorization: "Basic " + basic },
    { numero: c.postingCard }
  );
  if (!r.ok) return { token: "", erro: explicar(r) };
  let dados;
  try {
    dados = JSON.parse(r.body);
  } catch {
    return { token: "", erro: "Resposta inesperada dos Correios ao autenticar." };
  }
  if (!dados.token) return { token: "", erro: "Os Correios n\xE3o devolveram token." };
  const expira = dados.expiraEm ? Date.parse(dados.expiraEm) : NaN;
  cache.set(chave, {
    token: dados.token,
    expiraEm: Number.isFinite(expira) ? expira : agora + 12 * 36e5
  });
  return { token: dados.token, erro: "" };
}
function esquecerToken(c) {
  cache.delete(`${c.user}:${c.postingCard}`);
}
function explicar(r, onde = "auth") {
  if (r.status === 401 || r.status === 403) {
    return "Usu\xE1rio ou c\xF3digo de acesso recusado. Lembre: o c\xF3digo de acesso \xE0 API n\xE3o \xE9 a senha do site \u2014 gere em Meu Correios \u2192 Gerenciar acesso \xE0 API.";
  }
  if (r.status === 400) {
    const detalhe = detalheDoErro3(r.body);
    if (detalhe !== "") return detalhe;
    if (onde === "cotacao") {
      return 'Cota\xE7\xE3o recusada pelos Correios, sem detalhe. Confira em "Servi\xE7os a cotar" se os c\xF3digos pertencem ao seu contrato \u2014 os de balc\xE3o (04510 PAC, 04014 Sedex) cotam sem contrato e servem para testar.';
    }
    return "Requisi\xE7\xE3o recusada. Confira o n\xFAmero do cart\xE3o de postagem.";
  }
  if (r.status === 0) return `N\xE3o foi poss\xEDvel falar com os Correios: ${r.error}`;
  return `Correios responderam HTTP ${r.status}.`;
}
function detalheDoErro3(body2) {
  const limpo = String(body2 ?? "").trim();
  if (limpo === "") return "";
  try {
    const d = JSON.parse(limpo);
    const candidatos2 = [
      d.msgs,
      d.msg,
      d.message,
      d.txErro,
      d.error,
      d.descricao,
      d.causa,
      d.mensagem,
      d.detail,
      d.erros
    ];
    for (const c of candidatos2) {
      if (Array.isArray(c) && c.length > 0) {
        const partes = c.map((x) => {
          if (typeof x === "string") return x;
          const o = x;
          return String(o?.descricao ?? o?.mensagem ?? o?.msg ?? JSON.stringify(x));
        });
        return partes.join(" \xB7 ").slice(0, 300);
      }
      if (typeof c === "string" && c.trim() !== "") return c.trim().slice(0, 300);
    }
    return limpo.slice(0, 300);
  } catch {
    return limpo.length <= 300 ? limpo : "";
  }
}
function moeda(v) {
  const n = Number(String(v ?? "").replace(/\./g, "").replace(",", "."));
  return Number.isFinite(n) ? n : 0;
}
async function cotar3(c, servico, cepDestino, pesoGramas, dim = {}) {
  const vazio = { servico, nome: nomeDoServico(servico), preco: 0, prazoDias: 0, erro: "" };
  const { token, erro } = await autenticar(c);
  if (erro) return { ...vazio, erro };
  const origem2 = (c.originCep ?? "").replace(/\D/g, "");
  const destino = String(cepDestino ?? "").replace(/\D/g, "");
  if (origem2.length !== 8) return { ...vazio, erro: "CEP de origem n\xE3o configurado no painel." };
  if (destino.length !== 8) return { ...vazio, erro: "CEP de destino inv\xE1lido." };
  const produto = {
    coProduto: servico,
    nuRequisicao: "1",
    cepOrigem: origem2,
    cepDestino: destino,
    psObjeto: String(Math.max(300, Math.round(pesoGramas))),
    tpObjeto: "2",
    // pacote
    comprimento: String(Math.max(16, dim.comprimento ?? 16)),
    altura: String(Math.max(2, dim.altura ?? 5)),
    largura: String(Math.max(11, dim.largura ?? 11))
  };
  const contrato = (c.contract ?? "").replace(/\D/g, "");
  const dr = (c.dr ?? "").replace(/\D/g, "");
  if (contrato !== "" && dr !== "") {
    produto.nuContrato = contrato;
    produto.nuDR = dr;
  }
  const corpo = { idLote: "1", parametrosProduto: [produto] };
  const corpoPrazo = {
    idLote: "1",
    parametrosPrazo: [{
      coProduto: servico,
      nuRequisicao: "1",
      cepOrigem: origem2,
      cepDestino: destino
    }]
  };
  const auth = { Authorization: "Bearer " + token };
  const [preco, prazo] = await Promise.all([
    httpCall("POST", `${BASE}/preco/v1/nacional`, auth, corpo),
    httpCall("POST", `${BASE}/prazo/v1/nacional`, auth, corpoPrazo)
  ]);
  if (preco.status === 401) {
    esquecerToken(c);
    return { ...vazio, erro: "Token expirado; tente de novo." };
  }
  if (!preco.ok) {
    console.error(
      `[queops] Correios recusaram a cota\xE7\xE3o de ${servico} (HTTP ${preco.status}):`,
      String(preco.body ?? "").slice(0, 600)
    );
    return { ...vazio, erro: explicar(preco, "cotacao") };
  }
  try {
    const p = JSON.parse(preco.body);
    const item = Array.isArray(p) ? p[0] : null;
    if (!item) return { ...vazio, erro: "Correios n\xE3o devolveram pre\xE7o." };
    if (item.txErro) return { ...vazio, erro: String(item.txErro) };
    let dias = 0;
    if (prazo.ok) {
      const q2 = JSON.parse(prazo.body);
      dias = Number(q2?.[0]?.prazoEntrega ?? 0) || 0;
      if (dias === 0) {
        console.warn(
          `[queops] Correios n\xE3o devolveram prazo para ${servico}:`,
          String(prazo.body ?? "").slice(0, 300)
        );
      }
    } else {
      console.warn(
        `[queops] falha ao consultar o prazo de ${servico} (HTTP ${prazo.status}):`,
        String(prazo.body ?? "").slice(0, 300)
      );
    }
    return {
      servico,
      nome: nomeDoServico(servico),
      preco: moeda(item.pcFinal ?? item.pcBase),
      prazoDias: dias,
      erro: ""
    };
  } catch {
    return { ...vazio, erro: "Resposta inesperada dos Correios ao cotar." };
  }
}
async function cotarTodos(c, cepDestino, pesoGramas, dim) {
  const servicos = servicesOf(c);
  const todas = await Promise.all(servicos.map((s) => cotar3(c, s, cepDestino, pesoGramas, dim)));
  const boas = todas.filter((x) => x.erro === "" && x.preco > 0);
  return boas.length > 0 ? boas.sort((a, b) => a.preco - b.preco) : todas;
}
async function rastrear2(c, codigo) {
  const { token, erro } = await autenticar(c);
  if (erro) return { eventos: [], erro };
  const limpo = String(codigo ?? "").trim().toUpperCase().replace(/\s/g, "");
  if (!/^[A-Z]{2}\d{9}[A-Z]{2}$/.test(limpo)) {
    return { eventos: [], erro: "C\xF3digo de rastreio inv\xE1lido (formato AA123456789BR)." };
  }
  const r = await httpCall(
    "GET",
    `${BASE}/srorastro/v1/objetos/${limpo}?resultado=T`,
    { Authorization: "Bearer " + token }
  );
  if (r.status === 401) {
    esquecerToken(c);
    return { eventos: [], erro: "Token expirado; tente de novo." };
  }
  if (!r.ok) return { eventos: [], erro: explicar(r, "rastreio") };
  try {
    const dados = JSON.parse(r.body);
    const obj = dados.objetos?.[0];
    if (!obj) return { eventos: [], erro: "Objeto n\xE3o encontrado." };
    if (obj.mensagem) return { eventos: [], erro: String(obj.mensagem) };
    const brutos = obj.eventos ?? [];
    const eventos = brutos.map((e) => {
      const u = e.unidade ?? {};
      const end = u.endereco ?? {};
      const cidade = String(end.cidade ?? "");
      const uf = String(end.uf ?? "");
      return {
        data: String(e.dtHrCriado ?? ""),
        descricao: String(e.descricao ?? ""),
        local: cidade && uf ? `${cidade}/${uf}` : String(u.tipo ?? "")
      };
    });
    return { eventos, erro: "" };
  } catch {
    return { eventos: [], erro: "Resposta inesperada dos Correios ao rastrear." };
  }
}
var BASE, SERVICO_PAC, SERVICO_SEDEX, NOMES, cache, _internos;
var init_correios = __esm({
  "server/src/correios.ts"() {
    "use strict";
    init_providers();
    BASE = "https://api.correios.com.br";
    SERVICO_PAC = "03298";
    SERVICO_SEDEX = "03220";
    NOMES = {
      "03298": "PAC",
      "03220": "Sedex",
      "03158": "Sedex 10",
      "03204": "Sedex Hoje",
      "04510": "PAC",
      "04014": "Sedex"
    };
    __name(nomeDoServico, "nomeDoServico");
    __name(credsFrom3, "credsFrom");
    __name(servicesOf, "servicesOf");
    cache = /* @__PURE__ */ new Map();
    __name(autenticar, "autenticar");
    __name(esquecerToken, "esquecerToken");
    __name(explicar, "explicar");
    __name(detalheDoErro3, "detalheDoErro");
    _internos = { detalheDoErro: detalheDoErro3 };
    __name(moeda, "moeda");
    __name(cotar3, "cotar");
    __name(cotarTodos, "cotarTodos");
    __name(rastrear2, "rastrear");
  }
});

// server/src/providers.ts
function isPrivateIp(ip) {
  const kind = (0, import_node_net2.isIP)(ip);
  if (kind === 4) return isPrivateIpv4(ip);
  if (kind === 6) return isPrivateIpv6(ip.toLowerCase());
  return true;
}
function isPrivateIpv4(ip) {
  const p = ip.split(".").map(Number);
  if (p.length !== 4 || p.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return true;
  const [a, b] = p;
  return a === 0 || // 0.0.0.0/8
  a === 10 || // 10.0.0.0/8
  a === 127 || // loopback
  a === 100 && b >= 64 && b <= 127 || // 100.64.0.0/10 (CGNAT)
  a === 169 && b === 254 || // link-local (metadados de nuvem)
  a === 172 && b >= 16 && b <= 31 || // 172.16.0.0/12
  a === 192 && b === 0 || // 192.0.0.0/24 e 192.0.2.0/24
  a === 192 && b === 168 || // 192.168.0.0/16
  a === 198 && (b === 18 || b === 19) || // benchmark
  a === 198 && b === 51 || // documentação
  a === 203 && b === 0 || // documentação
  a >= 224;
}
function isPrivateIpv6(ip) {
  if (ip === "::" || ip === "::1") return true;
  const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/.exec(ip);
  if (mapped) return isPrivateIpv4(mapped[1]);
  const head = parseInt(ip.split(":")[0] || "0", 16);
  if (Number.isNaN(head)) return true;
  if ((head & 65024) === 64512) return true;
  if ((head & 65472) === 65152) return true;
  if ((head & 65280) === 65280) return true;
  return false;
}
async function isInternalHost(hostRaw) {
  const host = String(hostRaw ?? "").replace(/^\[|\]$/g, "").toLowerCase();
  if (host === "" || host === "localhost" || host.endsWith(".localhost")) return true;
  if (host.endsWith(".internal") || host.endsWith(".local")) return true;
  if ((0, import_node_net2.isIP)(host)) return isPrivateIp(host);
  const ips = [];
  const [v4, v6] = await Promise.all([
    import_node_dns.promises.resolve4(host).catch(() => []),
    import_node_dns.promises.resolve6(host).catch(() => [])
  ]);
  ips.push(...v4, ...v6);
  if (ips.length === 0) return true;
  return ips.some(isPrivateIp);
}
async function httpCall(method, url, headers = {}, json = null, timeoutMs = 12e3) {
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    return { ok: false, status: 0, body: "", error: "URL inv\xE1lida (use http ou https)." };
  }
  if (!["http:", "https:"].includes(parsed.protocol)) {
    return { ok: false, status: 0, body: "", error: "URL inv\xE1lida (use http ou https)." };
  }
  if (await isInternalHost(parsed.hostname)) {
    return { ok: false, status: 0, body: "", error: "Endere\xE7o interno ou reservado n\xE3o \xE9 permitido." };
  }
  const h2 = { ...headers };
  if (json !== null) h2["Content-Type"] = "application/json";
  try {
    const res = await fetch(parsed, {
      method,
      headers: h2,
      body: json === null ? void 0 : JSON.stringify(json),
      redirect: "manual",
      // evita redirect para host interno
      signal: AbortSignal.timeout(timeoutMs)
    });
    const body2 = (await res.text()).slice(0, 2e4);
    return { ok: res.status >= 200 && res.status < 300, status: res.status, body: body2, error: "" };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return { ok: false, status: 0, body: "", error: msg };
  }
}
function trimSlash(s) {
  return s.replace(/\/+$/, "");
}
async function providerTest(id, f) {
  const meta = PROVIDERS_META[id];
  if (!meta) return { ok: false, message: "Provedor desconhecido." };
  const missing = meta.fields.filter((k) => str(f, k).trim() === "");
  if (missing.length) {
    const nomes = missing.map((k) => FIELD_LABELS[k] ?? k).join(", ");
    return { ok: false, message: `Salve antes de testar. Falta preencher: ${nomes}.` };
  }
  const enc = encodeURIComponent;
  let r;
  switch (id) {
    case "zapi":
      r = await httpCall(
        "GET",
        `https://api.z-api.io/instances/${enc(str(f, "instanceId"))}/token/${enc(str(f, "token"))}/status`,
        str(f, "clientToken") ? { "Client-Token": str(f, "clientToken") } : {}
      );
      return { ok: r.ok, message: r.ok ? "Conex\xE3o Z-API OK." : `Falha (HTTP ${r.status}). ${r.error}` };
    case "evolution":
      r = await httpCall(
        "GET",
        `${trimSlash(str(f, "baseUrl"))}/instance/connectionState/${enc(str(f, "instance"))}`,
        { apikey: str(f, "apiKey") }
      );
      return { ok: r.ok, message: r.ok ? "Conex\xE3o Evolution OK." : `Falha (HTTP ${r.status}). ${r.error}` };
    case "chatwoot":
      r = await httpCall(
        "GET",
        `${trimSlash(str(f, "baseUrl"))}/api/v1/accounts/${enc(str(f, "accountId"))}/conversations`,
        { api_access_token: str(f, "apiToken") }
      );
      return { ok: r.ok, message: r.ok ? "Conex\xE3o Chatwoot OK." : `Falha (HTTP ${r.status}). ${r.error}` };
    case "chatvolt":
      r = await httpCall("GET", "https://api.chatvolt.ai/agents", {
        Authorization: "Bearer " + str(f, "apiKey")
      });
      return { ok: r.ok, message: r.ok ? "Conex\xE3o Chatvolt OK." : `Falha (HTTP ${r.status}). ${r.error}` };
    case "mercadopago":
      r = await httpCall("GET", "https://api.mercadopago.com/users/me", {
        Authorization: "Bearer " + str(f, "accessToken")
      });
      return {
        ok: r.ok,
        message: r.ok ? "Mercado Pago conectado." : `Falha (HTTP ${r.status}). Confira o Access Token.`
      };
    case "stripe":
      r = await httpCall("GET", "https://api.stripe.com/v1/account", {
        Authorization: "Bearer " + str(f, "secretKey")
      });
      return {
        ok: r.ok,
        message: r.ok ? "Stripe conectado." : `Falha (HTTP ${r.status}). Confira a Secret Key.`
      };
    case "pagarme":
      r = await httpCall("GET", "https://api.pagar.me/core/v5/balance", {
        Authorization: "Basic " + Buffer.from(str(f, "apiKey") + ":").toString("base64")
      });
      return {
        ok: r.ok,
        message: r.ok ? "Pagar.me conectado." : `Falha (HTTP ${r.status}). Confira a API Key.`
      };
    case "melhorenvio": {
      const { credsFrom: meCreds, amostraDeServicos: amostraDeServicos3 } = await Promise.resolve().then(() => (init_melhorenvio(), melhorenvio_exports));
      const creds = meCreds(f);
      if (creds.originCep.length !== 8) {
        return {
          ok: false,
          message: 'Falta o CEP de origem \u2014 sem ele o Melhor Envio n\xE3o cota nada. Preencha "CEP de origem" e salve.'
        };
      }
      const { opcoes, erro } = await amostraDeServicos3(creds);
      if (erro !== "") return { ok: false, message: erro };
      const cotaram = opcoes.filter((o) => o.erro === "" && o.preco > 0);
      if (cotaram.length === 0) {
        const motivos = opcoes.map((o) => `${o.nome}: ${o.erro || "sem pre\xE7o"}`).join(" \xB7 ").slice(0, 400);
        return {
          ok: false,
          message: motivos === "" ? "A conta n\xE3o devolveu nenhuma transportadora. Confira em Melhor Envio se h\xE1 transportadoras habilitadas no seu plano." : `Nenhuma transportadora cotou \u2014 ${motivos}`
        };
      }
      const amostra = cotaram.slice(0, 4).map((o) => `${o.nome} R$ ${o.preco.toFixed(2).replace(".", ",")}`).join(" \xB7 ");
      const selecionados = creds.services.trim() === "" ? 0 : creds.services.split(",").length;
      return {
        ok: true,
        message: `${cotaram.length} transportadora(s) cotando: ${amostra}${cotaram.length > 4 ? "\u2026" : ""} (500 g para S\xE3o Paulo).` + (selecionados === 0 ? " Escolha abaixo quais o cliente pode ver." : ` ${selecionados} liberada(s) para o cliente.`)
      };
    }
    case "envia": {
      const {
        credsFrom: enviaCreds,
        amostraDeServicos: amostraEnvia,
        ehSandbox: ehSandbox2,
        problemaNasCredenciais: problemaNasCredenciais2,
        causasDeCotacaoVazia: causasDeCotacaoVazia2
      } = await Promise.resolve().then(() => (init_envia(), envia_exports));
      const creds = enviaCreds(f);
      const falta = problemaNasCredenciais2(creds);
      if (falta !== "") return { ok: false, message: falta };
      const { opcoes, erro, resposta } = await amostraEnvia(creds);
      if (erro !== "") return { ok: false, message: erro };
      const cotaram = opcoes.filter((o) => o.erro === "" && o.preco > 0);
      if (cotaram.length === 0) {
        const dito = String(resposta ?? "").trim();
        return {
          ok: false,
          message: `O token foi aceito, mas nenhuma transportadora cotou de ${creds.originCep} para S\xE3o Paulo (1 kg). ` + (dito !== "" ? `A Envia respondeu: ${dito} ` : "") + causasDeCotacaoVazia2(creds)
        };
      }
      const amostra = cotaram.slice(0, 4).map((o) => `${o.nome} R$ ${o.preco.toFixed(2).replace(".", ",")}`).join(" \xB7 ");
      const marcados = creds.services.trim() === "" ? 0 : creds.services.split(",").length;
      return {
        ok: true,
        message: `${cotaram.length} transportadora(s) cotando: ${amostra}${cotaram.length > 4 ? "\u2026" : ""} (1 kg para S\xE3o Paulo, ambiente ${ehSandbox2(creds) ? "de teste" : "de produ\xE7\xE3o"}).` + (marcados === 0 ? " Escolha abaixo quais o cliente pode ver." : ` ${marcados} liberada(s) para o cliente.`)
      };
    }
    /*
     * UNO ERP — o teste olha para dentro, porque é para dentro que a
     * integração aponta.
     *
     * Este case chamava `https://api.unoerp.com/v1/ping`: um endereço fixo no
     * código que ninguém verificou existir, com um token que nenhuma linha da
     * loja lê. Era um "Testar conexão" respondendo sobre uma conexão que não
     * existe. Botão que sempre falha ensina a ignorar o resultado — e aí ele
     * deixa de servir justamente no dia em que algo quebra de verdade.
     *
     * A integração real é o UNO CHAMANDO a loja, com uma chave `qp_live_` no
     * header Authorization. Então a evidência honesta que a loja tem é o
     * registro de uso dessas chaves. "Nenhuma requisição chegou" é uma
     * resposta útil, não uma falha do teste.
     */
    case "uno": {
      const chaves = await q.all(
        `SELECT name, last_used_at FROM api_keys
          WHERE revoked = 0
          ORDER BY last_used_at IS NULL, last_used_at DESC`
      );
      if (chaves.length === 0) {
        return {
          ok: false,
          message: "Nenhuma chave de API ativa. O UNO acessa a loja com uma chave: gere uma em Chaves de API, aqui embaixo, e cadastre no UNO."
        };
      }
      const usada = chaves.find((k) => k.last_used_at !== null);
      if (!usada) {
        return {
          ok: false,
          message: `${chaves.length} chave(s) ativa(s), mas nenhuma foi usada ainda \u2014 nenhuma requisi\xE7\xE3o do UNO chegou \xE0 loja. Se o UNO j\xE1 est\xE1 configurado, o problema est\xE1 antes da loja: endere\xE7o, chave ou bloqueio de rede. Use o bot\xE3o "Testar" da chave, aqui embaixo, para confirmar que ela responde.`
        };
      }
      const cru = String(usada.last_used_at);
      const [dia, hora] = cru.split(" ");
      const [a, m, d] = (dia ?? "").split("-");
      const quando = a && hora ? `${d}/${m}/${a} \xE0s ${hora.slice(0, 5)}` : cru;
      return {
        ok: true,
        message: `O UNO est\xE1 chamando a loja: a chave "${usada.name}" foi usada por \xFAltimo em ${quando}. Este card n\xE3o guarda credencial nenhuma \u2014 quem d\xE1 acesso ao UNO \xE9 a chave de API.`
      };
    }
    case "erp":
      r = await httpCall("GET", trimSlash(str(f, "baseUrl")) + "/health", {
        Authorization: "Bearer " + str(f, "token")
      });
      return { ok: r.ok, message: r.ok ? "ERP respondeu OK." : `Falha (HTTP ${r.status}). ${r.error}` };
    case "correios": {
      const { credsFrom: credsFrom4, autenticar: autenticar2, cotarTodos: cotarTodos2 } = await Promise.resolve().then(() => (init_correios(), correios_exports));
      const creds = credsFrom4(f);
      const { erro } = await autenticar2(creds);
      if (erro) return { ok: false, message: erro };
      if ((creds.originCep ?? "").length !== 8) {
        return {
          ok: false,
          message: 'Usu\xE1rio e c\xF3digo de acesso conferem, mas falta o CEP de origem \u2014 sem ele nenhuma cota\xE7\xE3o sai, e o frete continua saindo pela tabela fixa. Preencha "CEP de origem" e salve.'
        };
      }
      const cotacoes = await cotarTodos2(creds, "01310100", 500);
      const boas = cotacoes.filter((c) => c.erro === "" && c.preco > 0);
      if (boas.length === 0) {
        const detalhe = cotacoes.map((c) => `${c.nome}: ${c.erro || "sem pre\xE7o"}`).join(" \xB7 ").slice(0, 400);
        return {
          ok: false,
          message: `Autenticou, mas nenhum servi\xE7o cotou \u2014 ${detalhe}`
        };
      }
      const amostra = boas.map((c) => `${c.nome} (${c.servico}) R$ ${c.preco.toFixed(2).replace(".", ",")}`).join(" \xB7 ");
      const parciais = cotacoes.length - boas.length;
      return {
        ok: true,
        message: `Correios cotando: ${amostra} (500 g para S\xE3o Paulo).` + (parciais > 0 ? ` ${parciais} servi\xE7o(s) n\xE3o cotaram.` : "")
      };
    }
    default:
      return { ok: true, message: "Credenciais salvas com seguran\xE7a no servidor." };
  }
}
async function providerSendWhatsapp(phone, message, exec = q) {
  for (const id of ["zapi", "evolution"]) {
    const row = await exec.one("SELECT enabled FROM integrations WHERE id = ?", [id]);
    if (!row || !row.enabled) continue;
    const f = await integrationSecrets(id, exec);
    const enc = encodeURIComponent;
    const r = id === "zapi" ? await httpCall(
      "POST",
      `https://api.z-api.io/instances/${enc(str(f, "instanceId"))}/token/${enc(str(f, "token"))}/send-text`,
      str(f, "clientToken") ? { "Client-Token": str(f, "clientToken") } : {},
      { phone, message }
    ) : await httpCall(
      "POST",
      `${trimSlash(str(f, "baseUrl"))}/message/sendText/${enc(str(f, "instance"))}`,
      { apikey: str(f, "apiKey") },
      { number: phone, text: message }
    );
    return { ok: r.ok, message: r.ok ? "Mensagem enviada." : `Falha (HTTP ${r.status}).` };
  }
  return { ok: false, message: "Nenhum provedor de WhatsApp est\xE1 ativo em Integra\xE7\xF5es." };
}
function fireWebhooks(event, payload) {
  void (async () => {
    try {
      const hooks = await q.all("SELECT url FROM webhooks WHERE event = ? AND active = 1", [event]);
      await Promise.all(
        hooks.map((h2) => httpCall("POST", String(h2.url), { "X-Queops-Event": event }, payload, 5e3))
      );
    } catch (e) {
      console.error("[queops] falha ao disparar webhooks de", event, e);
    }
  })();
}
var import_node_net2, import_node_dns, str, FIELD_LABELS, PROVIDERS_META;
var init_providers = __esm({
  "server/src/providers.ts"() {
    "use strict";
    import_node_net2 = require("node:net");
    import_node_dns = require("node:dns");
    init_db();
    init_store();
    str = /* @__PURE__ */ __name((f, k) => {
      const v = f[k];
      return v === null || v === void 0 || typeof v === "object" ? "" : String(v);
    }, "str");
    FIELD_LABELS = {
      accessCode: "C\xF3digo de acesso \xE0 API",
      accessToken: "Access Token",
      accountId: "Account ID",
      agentId: "Agent ID",
      apiKey: "API Key",
      apiToken: "API Token",
      baseUrl: "URL base",
      company: "Empresa",
      email: "E-mail",
      encryptionKey: "Encryption Key",
      instance: "Inst\xE2ncia",
      instanceId: "Instance ID",
      originCep: "CEP de origem",
      originCity: "Cidade de origem",
      originName: "Nome do remetente",
      originPhone: "Telefone do remetente",
      originState: "UF de origem",
      originStreet: "Rua de origem",
      postingCard: "Cart\xE3o de postagem",
      publicKey: "Public Key",
      publishableKey: "Publishable Key",
      secretKey: "Secret Key",
      token: "Token",
      user: "Usu\xE1rio"
    };
    PROVIDERS_META = {
      mercadopago: { fields: ["publicKey", "accessToken"] },
      // webhookSecret é opcional no teste de conexão
      pagseguro: { fields: ["email", "token"] },
      stripe: { fields: ["publishableKey", "secretKey"] },
      pagarme: { fields: ["apiKey", "encryptionKey"] },
      correios: { fields: ["user", "accessCode", "postingCard"] },
      melhorenvio: { fields: ["token"] },
      frenet: { fields: ["token"] },
      /*
       * A Envia pede mais que as outras duas: ela também EMITE a etiqueta, e
       * etiqueta exige remetente de verdade — nome, telefone, rua, cidade e UF.
       * Só o CEP, que basta para cotar nos Correios e no Melhor Envio, não imprime
       * uma etiqueta que o carteiro consiga ler.
       */
      envia: {
        fields: ["token", "originName", "originPhone", "originStreet", "originCity", "originState", "originCep"]
      },
      // Sem campo obrigatório: o teste do UNO não usa credencial nenhuma da loja —
      // ele lê o uso das chaves de API, que é o caminho por onde o UNO entra.
      uno: { fields: [] },
      erp: { fields: ["baseUrl", "token"] },
      zapi: { fields: ["instanceId", "token"] },
      evolution: { fields: ["baseUrl", "instance", "apiKey"] },
      chatwoot: { fields: ["baseUrl", "accountId", "apiToken"] },
      chatvolt: { fields: ["apiKey", "agentId"] }
    };
    __name(isPrivateIp, "isPrivateIp");
    __name(isPrivateIpv4, "isPrivateIpv4");
    __name(isPrivateIpv6, "isPrivateIpv6");
    __name(isInternalHost, "isInternalHost");
    __name(httpCall, "httpCall");
    __name(trimSlash, "trimSlash");
    __name(providerTest, "providerTest");
    __name(providerSendWhatsapp, "providerSendWhatsapp");
    __name(fireWebhooks, "fireWebhooks");
  }
});

// server/src/schema.ts
var schema_exports = {};
__export(schema_exports, {
  addMissingColumns: () => addMissingColumns,
  addMissingIndexes: () => addMissingIndexes,
  createMissingTables: () => createMissingTables,
  dbDir: () => dbDir,
  sincronizarEstrutura: () => sincronizarEstrutura,
  splitStatements: () => splitStatements,
  widenColumns: () => widenColumns
});
function dbDir() {
  const candidatos2 = [
    import_node_path6.default.resolve(process.cwd(), "server/db"),
    import_node_path6.default.resolve(process.cwd(), "db")
  ];
  for (const c of candidatos2) {
    try {
      (0, import_node_fs6.readFileSync)(import_node_path6.default.join(c, "schema.sql"));
      return c;
    } catch {
    }
  }
  throw new Error(
    "schema.sql n\xE3o encontrado. Rode a migra\xE7\xE3o da raiz do projeto (onde est\xE1 a pasta server/db ou db)."
  );
}
function splitStatements(sql) {
  const noComments = sql.split("\n").map((linha) => {
    let dentroDeAspas = false;
    for (let i = 0; i < linha.length; i++) {
      if (linha[i] === "'") dentroDeAspas = !dentroDeAspas;
      if (!dentroDeAspas && linha[i] === "-" && linha[i + 1] === "-") return linha.slice(0, i);
    }
    return linha;
  }).join("\n");
  const statements = noComments.split(";").map((s) => s.trim()).filter((s) => s !== "");
  return { statements, noComments };
}
function tabelaAusente(e) {
  return e?.code === "ER_NO_SUCH_TABLE";
}
async function createMissingTables(statements, say) {
  let criadas = 0;
  for (const stmt of statements) {
    const m = /^CREATE TABLE IF NOT EXISTS\s+`?(\w+)`?/i.exec(stmt.trim());
    if (!m) continue;
    const tabela = m[1];
    const existe = await q.one(
      `SELECT 1 AS ok FROM information_schema.tables
        WHERE table_schema = DATABASE() AND table_name = ? LIMIT 1`,
      [tabela]
    );
    if (existe !== null) continue;
    await q.run(stmt);
    say(`  + tabela ${tabela}`);
    criadas++;
  }
  return criadas;
}
async function addMissingColumns(noComments, say) {
  let adicionadas = 0;
  const re = /CREATE TABLE IF NOT EXISTS\s+(\w+)\s*\(([\s\S]*?)\)\s*ENGINE=/g;
  for (const [, tabela, corpo] of noComments.matchAll(re)) {
    const declaradas = /* @__PURE__ */ new Map();
    for (const linhaBruta of corpo.split("\n")) {
      const linha = linhaBruta.trim();
      if (linha === "") continue;
      const m = new RegExp(`^\`?(\\w+)\`?\\s+((?:${TIPOS_SQL})\\b.*?),?$`, "i").exec(linha);
      if (m) declaradas.set(m[1], m[2].trim().replace(/,$/, ""));
    }
    let existentes;
    try {
      existentes = (await q.all(`SHOW COLUMNS FROM \`${tabela}\``)).map((r) => String(r.Field));
    } catch (e) {
      if (tabelaAusente(e)) continue;
      throw e;
    }
    let anterior = null;
    for (const [coluna, definicao] of declaradas) {
      if (!existentes.includes(coluna)) {
        const posicao = anterior === null ? "FIRST" : `AFTER \`${anterior}\``;
        await q.run(`ALTER TABLE \`${tabela}\` ADD COLUMN \`${coluna}\` ${definicao} ${posicao}`);
        say(`  + coluna ${tabela}.${coluna}`);
        adicionadas++;
      }
      anterior = coluna;
    }
  }
  return adicionadas;
}
async function addMissingIndexes(say) {
  let criados = 0;
  for (const { tabela, nome, definicao } of INDICES) {
    const existe = await q.one(
      `SELECT 1 AS ok FROM information_schema.statistics
        WHERE table_schema = DATABASE() AND table_name = ? AND index_name = ?
        LIMIT 1`,
      [tabela, nome]
    );
    if (existe !== null) continue;
    try {
      await q.run(`ALTER TABLE \`${tabela}\` ADD ${definicao}`);
      say(`  + \xEDndice ${tabela}.${nome}`);
      criados++;
    } catch (e) {
      if (tabelaAusente(e)) continue;
      const err = e;
      say(`  ! n\xE3o consegui criar ${tabela}.${nome}: ${err.code ?? ""} ${err.message ?? ""}`.trimEnd());
    }
  }
  return criados;
}
async function widenColumns(say) {
  let convertidas = 0;
  for (const { tabela, coluna, de, para } of ALARGAMENTOS) {
    let atual;
    try {
      const row = await q.one(
        `SELECT COLUMN_TYPE AS tipo FROM information_schema.columns
          WHERE table_schema = DATABASE() AND table_name = ? AND column_name = ?`,
        [tabela, coluna]
      );
      if (row === null) continue;
      atual = String(row.tipo);
    } catch (e) {
      if (tabelaAusente(e)) continue;
      throw e;
    }
    if (!de.test(atual)) continue;
    try {
      await q.run(`ALTER TABLE \`${tabela}\` MODIFY COLUMN \`${coluna}\` ${para}`);
      say(`  ~ ${tabela}.${coluna}: ${atual} \u2192 ${para}`);
      convertidas++;
    } catch (e) {
      const err = e;
      say(`  ! n\xE3o consegui converter ${tabela}.${coluna}: ${err.code ?? ""} ${err.message ?? ""}`.trimEnd());
    }
  }
  return convertidas;
}
async function sincronizarEstrutura(say) {
  const sql = (0, import_node_fs6.readFileSync)(import_node_path6.default.join(dbDir(), "schema.sql"), "utf8");
  const { statements, noComments } = splitStatements(sql);
  const tabelas = await createMissingTables(statements, say);
  const colunas = await addMissingColumns(noComments, say);
  const indices = await addMissingIndexes(say);
  const convertidas = await widenColumns(say);
  return { tabelas, colunas, indices, convertidas };
}
var import_node_fs6, import_node_path6, TIPOS_SQL, INDICES, ALARGAMENTOS;
var init_schema = __esm({
  "server/src/schema.ts"() {
    "use strict";
    import_node_fs6 = require("node:fs");
    import_node_path6 = __toESM(require("node:path"), 1);
    init_db();
    __name(dbDir, "dbDir");
    __name(splitStatements, "splitStatements");
    TIPOS_SQL = "VARCHAR|VARBINARY|BINARY|CHAR|TINYTEXT|TEXT|MEDIUMTEXT|LONGTEXT|TINYINT|SMALLINT|MEDIUMINT|BIGINT|INT|DECIMAL|NUMERIC|FLOAT|DOUBLE|DATETIME|TIMESTAMP|DATE|TIME|YEAR|ENUM|SET|JSON|BLOB|MEDIUMBLOB|LONGBLOB|BOOLEAN|BOOL";
    __name(tabelaAusente, "tabelaAusente");
    __name(createMissingTables, "createMissingTables");
    __name(addMissingColumns, "addMissingColumns");
    INDICES = [
      {
        tabela: "orders",
        nome: "uq_order_payment_ref",
        // Único: é por ele que o webhook do provedor encontra o pedido, e o mesmo
        // pagamento não pode acabar vinculado a dois pedidos diferentes.
        definicao: "UNIQUE KEY uq_order_payment_ref (payment_ref)"
      },
      /*
       * Os dois abaixo entraram aqui depois de um susto: índice declarado só no
       * `CREATE TABLE` do schema.sql nasce em instalação NOVA e nunca aparece numa
       * que foi atualizada. O resultado é o pior tipo de divergência — duas lojas
       * na mesma versão, com desempenho diferente, e nada na tela dizendo por quê.
       * Índice novo em tabela que já existe precisa estar nesta lista.
       */
      {
        tabela: "orders",
        nome: "idx_order_updated",
        /*
         * É por ele que o ERP varre o que MUDOU (`?updatedSince=`), a cada poucos
         * minutos, para sempre. Sem o índice, cada varredura lê a tabela inteira —
         * barato com cem pedidos, caro com cinquenta mil, e a conta chega quando a
         * loja estiver vendendo bem.
         */
        definicao: "KEY idx_order_updated (updated_at)"
      },
      {
        tabela: "categories",
        nome: "idx_cat_group",
        definicao: "KEY idx_cat_group (group_id)"
      },
      {
        /*
         * As duas colunas de variação nasceram num `CREATE TABLE` que nenhuma loja
         * já instalada volta a executar. Sem esta lista, a vitrine passaria a
         * filtrar por `group_id` e por `pending_group` varrendo a tabela de
         * produtos inteira a cada carregamento — e o defeito só apareceria como
         * "a loja ficou lenta", meses depois, sem ninguém ligar uma coisa à outra.
         */
        tabela: "products",
        nome: "idx_prod_group",
        definicao: "KEY idx_prod_group (group_id)"
      },
      {
        tabela: "products",
        nome: "idx_prod_pending_group",
        definicao: "KEY idx_prod_pending_group (pending_group)"
      }
    ];
    __name(addMissingIndexes, "addMissingIndexes");
    ALARGAMENTOS = [
      {
        tabela: "products",
        coluna: "stock",
        // "int", "int(11)", "int unsigned" — versões diferentes do MySQL relatam
        // de formas diferentes, e todas significam a mesma coluna a converter.
        de: /^(int|integer|smallint|mediumint|bigint)\b/i,
        para: "DECIMAL(10,3) NOT NULL DEFAULT 0"
      },
      {
        /*
         * Quantidade do item vendido: inteiro → fracionário.
         *
         * O estoque já aceita fração desde que a loja passou a vender por peso e
         * por metro. A quantidade do PEDIDO ficou para trás: uma venda de 1,5 kg
         * era truncada para 1 kg na hora de gravar, e o ERP faturava a menos sem
         * nada acusar — a nota sairia com um número que ninguém pediu.
         */
        tabela: "order_items",
        coluna: "quantity",
        de: /^(int|integer|smallint|mediumint|bigint)\b/i,
        para: "DECIMAL(10,3) NOT NULL DEFAULT 1"
      }
    ];
    __name(widenColumns, "widenColumns");
    __name(sincronizarEstrutura, "sincronizarEstrutura");
  }
});

// server/src/app.ts
var import_node_fs5 = require("node:fs");
var import_node_path5 = __toESM(require("node:path"), 1);
var import_compression = __toESM(require("compression"), 1);
var import_express6 = __toESM(require("express"), 1);

// server/src/auth.ts
var import_node_crypto2 = require("node:crypto");
var import_bcryptjs = __toESM(require("bcryptjs"), 1);
init_crypto();
init_db();
init_errors();
init_http();
var ROUNDS_SENHA = 12;
var ROUNDS_TOKEN = 10;
function hashPassword(plain) {
  return import_bcryptjs.default.hash(plain, ROUNDS_SENHA);
}
__name(hashPassword, "hashPassword");
function hashApiToken(token) {
  return import_bcryptjs.default.hash(token, ROUNDS_TOKEN);
}
__name(hashApiToken, "hashApiToken");
function verifyPassword(plain, hash) {
  return import_bcryptjs.default.compare(plain, hash).catch(() => false);
}
__name(verifyPassword, "verifyPassword");
var DUMMY_HASH = import_bcryptjs.default.hashSync("senha-que-nao-existe-" + (0, import_node_crypto2.randomBytes)(16).toString("hex"), ROUNDS_SENHA);
async function csrfToken(req) {
  if (!req.qp.data.csrf) {
    req.qp.data.csrf = (0, import_node_crypto2.randomBytes)(32).toString("hex");
    await req.qp.save();
  }
  return req.qp.data.csrf;
}
__name(csrfToken, "csrfToken");
function requireCsrf(req) {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return;
  const sent = req.get("X-CSRF-Token") ?? "";
  const known = req.qp.data.csrf ?? "";
  if (known === "" || !safeEqual(known, sent)) {
    fail("Token de seguran\xE7a inv\xE1lido. Recarregue a p\xE1gina.", 419, "csrf_mismatch");
  }
}
__name(requireCsrf, "requireCsrf");
async function assertLoginAllowed(req, scope, identifier) {
  const ip = clientIpBinary(req);
  const byUser = await q.one(
    `SELECT COUNT(*) AS n FROM login_attempts
      WHERE scope = ? AND identifier = ? AND success = 0
        AND created_at > (NOW() - INTERVAL 15 MINUTE)`,
    [scope, identifier.toLowerCase()]
  );
  if (Number(byUser?.n ?? 0) >= 8) {
    fail("Muitas tentativas. Aguarde 15 minutos e tente de novo.", 429, "too_many_attempts");
  }
  if (ip !== null) {
    const byIp = await q.one(
      `SELECT COUNT(*) AS n FROM login_attempts
        WHERE ip = ? AND success = 0 AND created_at > (NOW() - INTERVAL 15 MINUTE)`,
      [ip]
    );
    if (Number(byIp?.n ?? 0) >= 25) {
      fail("Muitas tentativas a partir deste endere\xE7o.", 429, "too_many_attempts");
    }
  }
}
__name(assertLoginAllowed, "assertLoginAllowed");
async function recordLoginAttempt(req, scope, identifier, success) {
  await q.run("INSERT INTO login_attempts (scope, identifier, ip, success) VALUES (?, ?, ?, ?)", [
    scope,
    identifier.toLowerCase(),
    clientIpBinary(req),
    success ? 1 : 0
  ]);
  if (Math.random() < 0.02) {
    await q.run("DELETE FROM login_attempts WHERE created_at < (NOW() - INTERVAL 7 DAY)").catch(() => 0);
  }
}
__name(recordLoginAttempt, "recordLoginAttempt");
async function currentAdmin(req) {
  const id = req.qp.data.adminId;
  if (!id) return null;
  const row = await q.one("SELECT id, name, email, role FROM admin_users WHERE id = ? AND active = 1", [id]);
  if (row === null) return null;
  return { id: Number(row.id), name: String(row.name), email: String(row.email), role: String(row.role) };
}
__name(currentAdmin, "currentAdmin");
async function requireAdmin(req) {
  const admin = await currentAdmin(req);
  if (admin === null) fail("Fa\xE7a login no painel para continuar.", 401, "unauthenticated");
  return admin;
}
__name(requireAdmin, "requireAdmin");
async function adminLogin(req, emailRaw, password) {
  const email = emailRaw.trim().toLowerCase();
  await assertLoginAllowed(req, "admin", email);
  const user = await q.one("SELECT * FROM admin_users WHERE email = ? AND active = 1", [email]);
  const hash = typeof user?.password_hash === "string" ? user.password_hash : DUMMY_HASH;
  const ok = await verifyPassword(password, hash) && user !== null;
  await recordLoginAttempt(req, "admin", email, ok);
  if (!ok || user === null) return null;
  req.qp.data.adminId = Number(user.id);
  await req.qp.regenerate();
  await q.run("UPDATE admin_users SET last_login_at = NOW() WHERE id = ?", [user.id]);
  return {
    id: Number(user.id),
    name: String(user.name),
    email: String(user.email),
    role: String(user.role)
  };
}
__name(adminLogin, "adminLogin");
async function adminLogout(req) {
  delete req.qp.data.adminId;
  await req.qp.regenerate();
}
__name(adminLogout, "adminLogout");
function currentCustomerId(req) {
  const id = req.qp.data.customerId;
  return id ? Number(id) : null;
}
__name(currentCustomerId, "currentCustomerId");
function requireCustomer(req) {
  const id = currentCustomerId(req);
  if (id === null) fail("Entre na sua conta para continuar.", 401, "unauthenticated");
  return id;
}
__name(requireCustomer, "requireCustomer");
async function customerLoginSession(req, customerId) {
  req.qp.data.customerId = customerId;
  await req.qp.regenerate();
}
__name(customerLoginSession, "customerLoginSession");
async function customerLogout(req) {
  delete req.qp.data.customerId;
  await req.qp.regenerate();
}
__name(customerLogout, "customerLogout");
async function currentApiKey(req) {
  const header = req.get("Authorization") ?? "";
  const m = /^Bearer\s+(\S+)$/i.exec(header);
  if (!m) return null;
  const token = m[1];
  const candidatas = await q.all("SELECT * FROM api_keys WHERE token_prefix = ? AND revoked = 0", [
    token.slice(0, 16)
  ]);
  for (const k of candidatas) {
    if (await verifyPassword(token, String(k.token_hash))) {
      const doPainel = Boolean(req.qp?.data?.adminId);
      if (!doPainel) {
        await q.run("UPDATE api_keys SET last_used_at = NOW() WHERE id = ?", [k.id]);
      }
      return k;
    }
  }
  return null;
}
__name(currentApiKey, "currentApiKey");
async function requireApiKey(req) {
  const key = await currentApiKey(req);
  if (key === null) {
    fail("Envie uma chave v\xE1lida no header Authorization: Bearer <token>.", 401, "invalid_api_key");
  }
  return key;
}
__name(requireApiKey, "requireApiKey");

// server/src/app.ts
init_config();

// server/src/csp.ts
var MP_SCRIPT = "https://sdk.mercadopago.com https://*.mercadopago.com https://*.mlstatic.com";
var MP_CONEXAO = "https://*.mercadopago.com https://*.mercadopago.com.br https://*.mlstatic.com";
var MP_IFRAME = "https://*.mercadopago.com https://*.mercadopago.com.br https://*.mercadolibre.com";
var COMUNS = [
  "default-src 'self'",
  `script-src 'self' ${MP_SCRIPT}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' https: data:",
  "font-src 'self' data:",
  `connect-src 'self' ${MP_CONEXAO}`,
  `frame-src ${MP_IFRAME}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "upgrade-insecure-requests"
];
var CSP_META = COMUNS.join("; ");
var CSP_LOJA = [...COMUNS, "frame-ancestors 'none'"].join("; ");
var CSP_API = "default-src 'none'; frame-ancestors 'none'";

// server/src/app.ts
init_errors();
init_http();

// server/src/midia.ts
var import_node_crypto4 = require("node:crypto");
var import_node_fs4 = require("node:fs");
var import_node_path4 = __toESM(require("node:path"), 1);
init_config();
init_providers();
var TIPOS = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/avif": "avif",
  "image/gif": "gif"
};
var TAMANHO_MAXIMO = 3 * 1024 * 1024;
function pastaDeMidia() {
  return import_node_path4.default.resolve(process.cwd(), config.midiaDir);
}
__name(pastaDeMidia, "pastaDeMidia");
var VAZIO = Buffer.alloc(0);
var falhaAoLer = /* @__PURE__ */ __name((erro) => ({ erro, bytes: VAZIO, extensao: "" }), "falhaAoLer");
function lerDataUrl(dataUrl) {
  const m = /^data:([a-z/+-]+);base64,(.+)$/is.exec(String(dataUrl).trim());
  if (m === null) return falhaAoLer("Envie a imagem como data URL base64.");
  const tipo = m[1].toLowerCase();
  const extensao = TIPOS[tipo];
  if (extensao === void 0) {
    return falhaAoLer(`Formato ${tipo} n\xE3o \xE9 aceito. Use PNG, JPG, WEBP, AVIF ou GIF.`);
  }
  let bytes;
  try {
    bytes = Buffer.from(m[2], "base64");
  } catch {
    return falhaAoLer("A imagem chegou corrompida.");
  }
  if (bytes.length === 0) return falhaAoLer("A imagem chegou vazia.");
  if (bytes.length > TAMANHO_MAXIMO) {
    return falhaAoLer(
      `Imagem muito grande (${Math.round(bytes.length / 1024)} KB; m\xE1ximo 3 MB).`
    );
  }
  return { erro: "", bytes, extensao };
}
__name(lerDataUrl, "lerDataUrl");
async function guardarImagem(dataUrl) {
  const lido = lerDataUrl(dataUrl);
  if (lido.erro !== "") return { erro: lido.erro, url: "", bytes: 0, reaproveitada: false };
  return await guardarBytes(lido.bytes, lido.extensao);
}
__name(guardarImagem, "guardarImagem");
async function guardarBytes(bytes, extensao) {
  const lido = { bytes, extensao };
  const pasta = pastaDeMidia();
  await import_node_fs4.promises.mkdir(pasta, { recursive: true });
  const hash = (0, import_node_crypto4.createHash)("sha256").update(lido.bytes).digest("hex").slice(0, 24);
  const nome = `${hash}.${lido.extensao}`;
  const destino = import_node_path4.default.join(pasta, nome);
  if ((0, import_node_fs4.existsSync)(destino)) {
    return { erro: "", url: `/midia/${nome}`, bytes: lido.bytes.length, reaproveitada: true };
  }
  const temporario = import_node_path4.default.join(pasta, `.tmp-${(0, import_node_crypto4.randomBytes)(8).toString("hex")}`);
  await import_node_fs4.promises.writeFile(temporario, lido.bytes);
  await import_node_fs4.promises.rename(temporario, destino);
  return { erro: "", url: `/midia/${nome}`, bytes: lido.bytes.length, reaproveitada: false };
}
__name(guardarBytes, "guardarBytes");
function ehUrlDeMidia(url) {
  return /^\/midia\/[0-9a-f]{24}\.(png|jpg|webp|avif|gif)$/i.test(String(url));
}
__name(ehUrlDeMidia, "ehUrlDeMidia");
function conferirMidia(urls) {
  const pasta = pastaDeMidia();
  const distintas = [...new Set(urls.filter((u) => ehUrlDeMidia(u)))];
  const faltando = [];
  for (const url of distintas) {
    if (!(0, import_node_fs4.existsSync)(import_node_path4.default.join(pasta, import_node_path4.default.basename(url)))) faltando.push(url);
  }
  return {
    referenciadas: distintas.length,
    ausentes: faltando.length,
    exemplos: faltando.slice(0, 5),
    pasta,
    duravel: !/[/\\]hbuilds[/\\]versions[/\\]/.test(pasta)
  };
}
__name(conferirMidia, "conferirMidia");
async function baixarImagem(url, timeoutMs = 15e3) {
  const falha2 = /* @__PURE__ */ __name((erro) => ({ erro, url: "", bytes: 0, reaproveitada: false }), "falha");
  let parsed;
  try {
    parsed = new URL(String(url ?? "").trim());
  } catch {
    return falha2("Endere\xE7o de imagem inv\xE1lido.");
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return falha2("Endere\xE7o de imagem precisa ser http ou https.");
  }
  if (await isInternalHost(parsed.hostname)) {
    return falha2("Endere\xE7o interno ou reservado n\xE3o \xE9 permitido.");
  }
  let res;
  try {
    res = await fetch(parsed, {
      // Um host público que responde 302 para 169.254.169.254 fecharia o
      // buraco por fora; seguir redirect sozinho reabriria.
      redirect: "manual",
      signal: AbortSignal.timeout(timeoutMs),
      headers: { Accept: "image/*" }
    });
  } catch (e) {
    return falha2(`N\xE3o consegui baixar a imagem: ${e instanceof Error ? e.message : String(e)}`);
  }
  if (res.status >= 300 && res.status < 400) {
    return falha2("O endere\xE7o da imagem redireciona, e redirecionamento n\xE3o \xE9 seguido.");
  }
  if (!res.ok) return falha2(`O endere\xE7o da imagem respondeu HTTP ${res.status}.`);
  const tipo = String(res.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
  const extensao = TIPOS[tipo];
  if (extensao === void 0) {
    return falha2(`O endere\xE7o n\xE3o devolveu imagem (Content-Type: ${tipo || "ausente"}).`);
  }
  const declarado = Number(res.headers.get("content-length") ?? "0");
  if (Number.isFinite(declarado) && declarado > TAMANHO_MAXIMO) {
    return falha2(`Imagem muito grande (${Math.round(declarado / 1024)} KB; m\xE1ximo 3 MB).`);
  }
  let bytes;
  try {
    bytes = Buffer.from(await res.arrayBuffer());
  } catch (e) {
    return falha2(`N\xE3o consegui ler a imagem: ${e instanceof Error ? e.message : String(e)}`);
  }
  if (bytes.length === 0) return falha2("A imagem veio vazia.");
  if (bytes.length > TAMANHO_MAXIMO) {
    return falha2(`Imagem muito grande (${Math.round(bytes.length / 1024)} KB; m\xE1ximo 3 MB).`);
  }
  return await guardarBytes(bytes, extensao);
}
__name(baixarImagem, "baixarImagem");

// server/src/routes/account.ts
var import_express = require("express");
init_db();
init_errors();
init_http();
init_notas();

// server/src/routes/helpers.ts
function h(fn) {
  return (req, res, next) => {
    fn(req, res).catch(next);
  };
}
__name(h, "h");

// server/src/routes/account.ts
var accountRoutes = (0, import_express.Router)();
async function customerPayload(id) {
  const c = await q.one("SELECT id, name, email, phone, cpf FROM customers WHERE id = ?", [id]);
  if (c === null) fail("Conta n\xE3o encontrada.", 404, "not_found");
  const addresses = (await q.all(
    "SELECT * FROM customer_addresses WHERE customer_id = ? ORDER BY is_default DESC, id DESC",
    [id]
  )).map((a) => ({
    id: String(a.id),
    label: a.label,
    cep: a.cep,
    street: a.street,
    number: a.number,
    complement: a.complement,
    neighborhood: a.neighborhood,
    city: a.city,
    state: a.state,
    isDefault: Boolean(a.is_default)
  }));
  const orders = await q.all(
    "SELECT * FROM orders WHERE customer_id = ? ORDER BY created_at DESC LIMIT 50",
    [id]
  );
  const itemsByOrder = /* @__PURE__ */ new Map();
  if (orders.length) {
    const ids = orders.map((o) => o.id);
    const rows = await q.all(
      `SELECT order_id, name, quantity, unit_price FROM order_items
        WHERE order_id IN (${placeholders(ids.length)}) ORDER BY id ASC`,
      ids
    );
    for (const i of rows) {
      const key = String(i.order_id);
      const item = { name: i.name, quantity: Number(i.quantity) || 0, unitPrice: Number(i.unit_price) || 0 };
      const list = itemsByOrder.get(key);
      if (list) list.push(item);
      else itemsByOrder.set(key, [item]);
    }
  }
  const notasPorPedido = /* @__PURE__ */ new Map();
  if (orders.length) {
    const ids = orders.map((o) => o.id);
    const linhas = await q.all(
      `SELECT ${COLUNAS_DA_NOTA} FROM order_invoices
        WHERE order_id IN (${placeholders(ids.length)}) AND status = 'authorized'
        ORDER BY issued_at ASC, nfe_key ASC`,
      ids
    );
    for (const linha of linhas) {
      const chave = String(linha.order_id);
      const lista = notasPorPedido.get(chave);
      if (lista) lista.push(invoiceRowToApi(linha));
      else notasPorPedido.set(chave, [invoiceRowToApi(linha)]);
    }
  }
  return {
    name: c.name,
    email: c.email,
    phone: c.phone,
    cpf: c.cpf,
    addresses,
    orders: orders.map((o) => ({
      id: o.id,
      date: iso(o.created_at),
      status: o.status,
      total: Number(o.total) || 0,
      items: itemsByOrder.get(String(o.id)) ?? [],
      invoices: notasPorPedido.get(String(o.id)) ?? []
    })),
    favorites: (await q.all("SELECT product_id FROM customer_favorites WHERE customer_id = ?", [id])).map((f) => f.product_id)
  };
}
__name(customerPayload, "customerPayload");
accountRoutes.post("/register", h(async (req, res) => {
  const b = body(req);
  const name = bodyStr(b, "name", "", 160);
  const email = bodyStr(b, "email", "", 190).toLowerCase();
  const pass = typeof b.password === "string" ? b.password : "";
  if (name === "") fail("Informe o seu nome.", 422, "invalid_name");
  if (!validEmail(email)) fail("Informe um e-mail v\xE1lido.", 422, "invalid_email");
  if (pass.length < 8) fail("A senha precisa ter pelo menos 8 caracteres.", 422, "weak_password");
  if (await q.one("SELECT id FROM customers WHERE email = ?", [email]) !== null) {
    fail(
      "J\xE1 existe cadastro com este e-mail. Fa\xE7a login ou fale com a loja para recuperar o acesso.",
      409,
      "email_taken"
    );
  }
  const hash = await hashPassword(pass);
  const id = await transaction(async (tx) => {
    await tx.run("INSERT INTO customers (name, email, password_hash) VALUES (?,?,?)", [name, email, hash]);
    return tx.lastId();
  });
  await customerLoginSession(req, id);
  jsonOk(res, { account: await customerPayload(id) }, 201);
}));
accountRoutes.post("/login", h(async (req, res) => {
  const b = body(req);
  const email = bodyStr(b, "email", "", 190).toLowerCase();
  const pass = typeof b.password === "string" ? b.password : "";
  await assertLoginAllowed(req, "customer", email);
  const c = await q.one("SELECT id, password_hash FROM customers WHERE email = ?", [email]);
  const ok = c !== null && typeof c.password_hash === "string" && c.password_hash !== "" && await verifyPassword(pass, c.password_hash);
  await recordLoginAttempt(req, "customer", email, ok);
  if (!ok || c === null) fail("E-mail ou senha inv\xE1lidos.", 401, "invalid_credentials");
  const id = Number(c.id);
  await customerLoginSession(req, id);
  jsonOk(res, { account: await customerPayload(id) });
}));
accountRoutes.post("/logout", h(async (req, res) => {
  await customerLogout(req);
  jsonOk(res, { ok: true });
}));
accountRoutes.get("/", h(async (req, res) => {
  const id = currentCustomerId(req);
  jsonOk(res, { account: id === null ? null : await customerPayload(id) });
}));
accountRoutes.put("/", h(async (req, res) => {
  const id = requireCustomer(req);
  const b = body(req);
  const name = bodyStr(b, "name", "", 160);
  const phone = bodyStr(b, "phone", "", 30);
  const cpf = bodyStr(b, "cpf", "", 20);
  if (cpf !== "" && !validCpf(cpf)) fail("CPF inv\xE1lido.", 422, "invalid_cpf");
  await q.run(
    "UPDATE customers SET name = COALESCE(NULLIF(?, ''), name), phone = ?, cpf = ? WHERE id = ?",
    [name, phone, cpf, id]
  );
  if (b.address !== null && typeof b.address === "object" && !Array.isArray(b.address)) {
    const a = b.address;
    await q.run("UPDATE customer_addresses SET is_default = 0 WHERE customer_id = ?", [id]);
    const addrId = bodyStr(a, "id", "", 20);
    const params = [
      bodyStr(a, "label", "Principal", 60),
      bodyStr(a, "cep", "", 12),
      bodyStr(a, "street", "", 160),
      bodyStr(a, "number", "", 20),
      bodyStr(a, "complement", "", 120),
      bodyStr(a, "neighborhood", "", 120),
      bodyStr(a, "city", "", 120),
      bodyStr(a, "state", "SP", 2).toUpperCase()
    ];
    const exists = /^\d+$/.test(addrId) ? await q.one("SELECT id FROM customer_addresses WHERE id = ? AND customer_id = ?", [addrId, id]) : null;
    if (exists) {
      await q.run(
        `UPDATE customer_addresses
            SET label=?, cep=?, street=?, number=?, complement=?, neighborhood=?, city=?, state=?, is_default=1
          WHERE id = ? AND customer_id = ?`,
        [...params, addrId, id]
      );
    } else {
      await q.run(
        `INSERT INTO customer_addresses
           (label, cep, street, number, complement, neighborhood, city, state, is_default, customer_id)
         VALUES (?,?,?,?,?,?,?,?,1,?)`,
        [...params, id]
      );
    }
  }
  jsonOk(res, { account: await customerPayload(id) });
}));
accountRoutes.post("/addresses", h(async (req, res) => {
  const id = requireCustomer(req);
  const a = body(req);
  const isDefault = bodyBool(a, "isDefault");
  if (isDefault) {
    await q.run("UPDATE customer_addresses SET is_default = 0 WHERE customer_id = ?", [id]);
  }
  await q.run(
    `INSERT INTO customer_addresses
        (customer_id, label, cep, street, number, complement, neighborhood, city, state, is_default)
     VALUES (?,?,?,?,?,?,?,?,?,?)`,
    [
      id,
      bodyStr(a, "label", "Endere\xE7o", 60),
      bodyStr(a, "cep", "", 12),
      bodyStr(a, "street", "", 160),
      bodyStr(a, "number", "", 20),
      bodyStr(a, "complement", "", 120),
      bodyStr(a, "neighborhood", "", 120),
      bodyStr(a, "city", "", 120),
      bodyStr(a, "state", "SP", 2).toUpperCase(),
      isDefault ? 1 : 0
    ]
  );
  jsonOk(res, { account: await customerPayload(id) }, 201);
}));
accountRoutes.put("/addresses/:id", h(async (req, res) => {
  const id = requireCustomer(req);
  const a = body(req);
  const owned = await q.one("SELECT id FROM customer_addresses WHERE id = ? AND customer_id = ?", [
    req.params.id,
    id
  ]);
  if (owned === null) fail("Endere\xE7o n\xE3o encontrado.", 404, "not_found");
  const isDefault = bodyBool(a, "isDefault");
  if (isDefault) {
    await q.run("UPDATE customer_addresses SET is_default = 0 WHERE customer_id = ?", [id]);
  }
  await q.run(
    `UPDATE customer_addresses
        SET label=?, cep=?, street=?, number=?, complement=?, neighborhood=?, city=?, state=?, is_default=?
      WHERE id = ? AND customer_id = ?`,
    [
      bodyStr(a, "label", "Endere\xE7o", 60),
      bodyStr(a, "cep", "", 12),
      bodyStr(a, "street", "", 160),
      bodyStr(a, "number", "", 20),
      bodyStr(a, "complement", "", 120),
      bodyStr(a, "neighborhood", "", 120),
      bodyStr(a, "city", "", 120),
      bodyStr(a, "state", "SP", 2).toUpperCase(),
      isDefault ? 1 : 0,
      req.params.id,
      id
    ]
  );
  jsonOk(res, { account: await customerPayload(id) });
}));
accountRoutes.delete("/addresses/:id", h(async (req, res) => {
  const id = requireCustomer(req);
  await q.run("DELETE FROM customer_addresses WHERE id = ? AND customer_id = ?", [req.params.id, id]);
  jsonOk(res, { account: await customerPayload(id) });
}));
accountRoutes.put("/favorites", h(async (req, res) => {
  const id = requireCustomer(req);
  const b = body(req);
  const lista = Array.isArray(b.favorites) ? b.favorites : [];
  const ids = [
    ...new Set(
      lista.map((v) => typeof v === "string" ? v.slice(0, 100) : "").filter((v) => v !== "")
    )
  ].slice(0, 300);
  await transaction(async (tx) => {
    await tx.run("DELETE FROM customer_favorites WHERE customer_id = ?", [id]);
    for (const pid of ids) {
      await tx.run("INSERT IGNORE INTO customer_favorites (customer_id, product_id) VALUES (?,?)", [id, pid]);
    }
  });
  jsonOk(res, { account: await customerPayload(id) });
}));

// server/src/routes/admin.ts
var import_node_crypto5 = require("node:crypto");
var import_express2 = require("express");
init_config();
init_crypto();
init_db();
init_errors();
init_erp_categorias();

// server/src/erp-produtos.ts
init_db();
init_erp_categorias();
init_fabricacao();
init_http();

// server/src/pricing.ts
init_db();
init_http();
init_fabricacao();
init_store();
init_fabricacao();
function normalizeCep(cep) {
  const d = String(cep ?? "").replace(/\D/g, "");
  return d.length === 8 ? d : "";
}
__name(normalizeCep, "normalizeCep");
var CEP_RANGES = [
  [1e3, 19999, "SP"],
  [2e4, 28999, "RJ"],
  [29e3, 29999, "ES"],
  [3e4, 39999, "MG"],
  [4e4, 48999, "BA"],
  [49e3, 49999, "SE"],
  [5e4, 56999, "PE"],
  [57e3, 57999, "AL"],
  [58e3, 58999, "PB"],
  [59e3, 59999, "RN"],
  [6e4, 63999, "CE"],
  [64e3, 64999, "PI"],
  [65e3, 65999, "MA"],
  [66e3, 68899, "PA"],
  [68900, 68999, "AP"],
  [69e3, 69299, "AM"],
  [69300, 69399, "RR"],
  [69400, 69899, "AM"],
  [69900, 69999, "AC"],
  [7e4, 72799, "DF"],
  [72800, 72999, "GO"],
  [73e3, 73699, "DF"],
  [73700, 76799, "GO"],
  [76800, 76999, "RO"],
  [77e3, 77999, "TO"],
  [78e3, 78899, "MT"],
  [79e3, 79999, "MS"],
  [8e4, 87999, "PR"],
  [88e3, 89999, "SC"],
  [9e4, 99999, "RS"]
];
function ufFromCep(cep) {
  const norm = normalizeCep(cep);
  if (norm === "") return "";
  const n = Number(norm.slice(0, 5));
  for (const [from, to, uf] of CEP_RANGES) {
    if (n >= from && n <= to) return uf;
  }
  return "";
}
__name(ufFromCep, "ufFromCep");
function deliveryDaysFor(uf) {
  switch (uf) {
    case "SP":
      return 3;
    case "RJ":
    case "MG":
    case "ES":
    case "PR":
    case "SC":
      return 4;
    case "RS":
    case "GO":
    case "DF":
    case "MS":
    case "BA":
      return 6;
    case "":
      return 7;
    default:
      return 8;
  }
}
__name(deliveryDaysFor, "deliveryDaysFor");
function calculateShipping(shipping, subtotal, ufRaw, cepRaw) {
  const uf = String(ufRaw ?? "").toUpperCase().slice(0, 2);
  const cep = normalizeCep(cepRaw);
  const free = shipping.freeShipping ?? {};
  const enabled = Boolean(free.enabled);
  const minOrder = Number(free.minOrder ?? 0) || 0;
  if (enabled && uf !== "" && (free.states ?? []).includes(uf)) {
    return { cost: 0, reason: "free_state", label: `Frete gr\xE1tis para ${uf}` };
  }
  if (cep !== "") {
    for (const range of shipping.cepRanges ?? []) {
      const from = normalizeCep(String(range?.from ?? ""));
      const to = normalizeCep(String(range?.to ?? ""));
      if (from === "" || to === "") continue;
      if (Number(cep) >= Number(from) && Number(cep) <= Number(to)) {
        if (range.free) {
          return { cost: 0, reason: "free_cep_range", label: String(range.label ?? "Frete gr\xE1tis") };
        }
        if (enabled && minOrder > 0 && subtotal >= minOrder) {
          return { cost: 0, reason: "free_min_order", label: "Frete gr\xE1tis" };
        }
        return {
          cost: round2(Number(range.price ?? 0) || 0),
          reason: "cep_range",
          label: String(range.label ?? "Entrega")
        };
      }
    }
  }
  if (enabled && minOrder > 0 && subtotal > 0 && subtotal >= minOrder) {
    return { cost: 0, reason: "free_min_order", label: "Frete gr\xE1tis" };
  }
  const perState = shipping.perState ?? {};
  if (uf !== "" && Object.prototype.hasOwnProperty.call(perState, uf)) {
    return { cost: round2(Number(perState[uf]) || 0), reason: "per_state", label: `Entrega para ${uf}` };
  }
  return {
    cost: round2(Number(shipping.defaultPrice ?? 0) || 0),
    reason: "default",
    label: "Entrega padr\xE3o"
  };
}
__name(calculateShipping, "calculateShipping");
async function resolveCoupon(code, subtotal, exec = q, today = new Date(Date.now() - 3 * 36e5).toISOString().slice(0, 10)) {
  const upper = String(code ?? "").trim().toUpperCase();
  if (upper === "") return [null, null];
  const row = await exec.one("SELECT * FROM coupons WHERE code = ?", [upper]);
  if (row === null) return [null, "Cupom n\xE3o encontrado."];
  if (!row.active) return [null, "Este cupom n\xE3o est\xE1 mais ativo."];
  if (row.expires_at !== null && String(row.expires_at).slice(0, 10) < today) {
    return [null, "Este cupom expirou."];
  }
  if (row.max_uses !== null && Number(row.uses) >= Number(row.max_uses)) {
    return [null, "Este cupom atingiu o limite de usos."];
  }
  if (row.min_order !== null && subtotal < Number(row.min_order)) {
    return [null, `Este cupom vale a partir de R$ ${brl(Number(row.min_order))}.`];
  }
  return [row, null];
}
__name(resolveCoupon, "resolveCoupon");
function dadosDaTransportadora(cotacao, transportadoraPadrao = "") {
  const opcoes = cotacao.shippingOptions ?? [];
  const escolhida = opcoes.find((o) => o.id === (cotacao.shippingChoice ?? "")) ?? opcoes[0];
  if (escolhida === void 0) {
    return {
      carrier: transportadoraPadrao,
      serviceCode: "",
      serviceName: "",
      minDays: cotacao.deliveryDays ?? 0,
      maxDays: cotacao.deliveryDays ?? 0
    };
  }
  const depoisDoProvedor = escolhida.id.split(":").slice(1).join(":");
  return {
    carrier: escolhida.carrier,
    serviceCode: depoisDoProvedor.includes("|") ? depoisDoProvedor.split("|")[1] : depoisDoProvedor,
    serviceName: escolhida.label,
    minDays: escolhida.days,
    maxDays: escolhida.days
  };
}
__name(dadosDaTransportadora, "dadosDaTransportadora");
function pesoDoProduto(linha, padraoG = 500) {
  const kg = Number(linha?.weight_kg ?? 0);
  if (Number.isFinite(kg) && kg > 0) {
    return { gramas: Math.round(kg * 1e3), origem: "weight_kg" };
  }
  const rotulo = String(linha?.weight ?? "").trim().toLowerCase();
  if (/\d\s*(kg|g|gramas?|quilos?)\b/.test(rotulo)) {
    const g = pesoEmGramas(rotulo, -1);
    if (g > 0) return { gramas: g, origem: "rotulo" };
  }
  return { gramas: padraoG, origem: "padrao" };
}
__name(pesoDoProduto, "pesoDoProduto");
function pesoDoCarrinho(items, found) {
  const PADRAO_G = 500;
  let total = 0;
  const semPeso = [];
  for (const item of items) {
    const { gramas, origem: origem2 } = pesoDoProduto(found.get(item.productId), PADRAO_G);
    if (origem2 === "padrao") semPeso.push(String(item.productId));
    total += gramas * item.quantity;
  }
  if (semPeso.length > 0) {
    console.warn(
      "[queops] frete cotado com peso padr\xE3o (500 g/item) para: " + semPeso.join(", ") + " \u2014 preencha o peso em Painel \u2192 Produtos, ou pelo ERP."
    );
  }
  return Math.max(300, Math.round(total));
}
__name(pesoDoCarrinho, "pesoDoCarrinho");
async function opcoesDosCorreios(ship, cep, pesoGramas, exec, diagnostico) {
  const pulou = /* @__PURE__ */ __name((motivo) => {
    console.warn(`[queops] frete: Correios n\xE3o consultados \u2014 ${motivo}`);
    diagnostico.motivo = motivo;
    return null;
  }, "pulou");
  if (ship.reason.startsWith("free_")) return null;
  if (normalizeCep(cep) === "") return pulou("CEP de destino inv\xE1lido");
  try {
    const row = await exec.one(
      "SELECT enabled FROM integrations WHERE id = 'correios' AND enabled = 1"
    );
    if (!row) return pulou("integra\xE7\xE3o desligada em Painel \u2192 Integra\xE7\xF5es");
    const { integrationSecrets: integrationSecrets2 } = await Promise.resolve().then(() => (init_store(), store_exports));
    const { credsFrom: credsFrom4, cotarTodos: cotarTodos2 } = await Promise.resolve().then(() => (init_correios(), correios_exports));
    const creds = credsFrom4(await integrationSecrets2("correios", exec));
    if (creds.user === "" || creds.accessCode === "") {
      return pulou("usu\xE1rio ou c\xF3digo de acesso n\xE3o cadastrados");
    }
    if ((creds.originCep ?? "").length !== 8) {
      return pulou("CEP de origem n\xE3o configurado no painel");
    }
    const cotacoes = await cotarTodos2(creds, cep, pesoGramas);
    const boas = cotacoes.filter((c) => c.erro === "" && c.preco > 0);
    if (boas.length === 0) {
      const erros = cotacoes.map((c) => `${c.nome}: ${c.erro || "sem pre\xE7o"}`).join(" \xB7 ");
      return pulou(`nenhum servi\xE7o cotou (${erros})`);
    }
    return boas.map((c) => ({
      id: `correios:${c.servico}`,
      label: c.nome,
      carrier: "Correios",
      price: round2(c.preco),
      days: c.prazoDias,
      source: "correios"
    }));
  } catch (e) {
    return pulou(e instanceof Error ? e.message : String(e));
  }
}
__name(opcoesDosCorreios, "opcoesDosCorreios");
async function opcoesDoMelhorEnvio(ship, cep, itens, produtos, exec, diagnostico) {
  const pulou = /* @__PURE__ */ __name((motivo) => {
    console.warn(`[queops] frete: Melhor Envio n\xE3o consultado \u2014 ${motivo}`);
    diagnostico.motivo = diagnostico.motivo === "" ? `Melhor Envio: ${motivo}` : `${diagnostico.motivo} \xB7 Melhor Envio: ${motivo}`;
    return null;
  }, "pulou");
  if (ship.reason.startsWith("free_")) return null;
  if (normalizeCep(cep) === "") return null;
  try {
    const row = await exec.one(
      "SELECT enabled FROM integrations WHERE id = 'melhorenvio' AND enabled = 1"
    );
    if (!row) return null;
    const { integrationSecrets: integrationSecrets2 } = await Promise.resolve().then(() => (init_store(), store_exports));
    const { credsFrom: credsFrom4, cotar: cotar4, servicosSelecionados: servicosSelecionados3 } = await Promise.resolve().then(() => (init_melhorenvio(), melhorenvio_exports));
    const creds = credsFrom4(await integrationSecrets2("melhorenvio", exec));
    if (creds.token === "") return pulou("token n\xE3o cadastrado");
    if (creds.originCep.length !== 8) return pulou("CEP de origem n\xE3o configurado");
    const selecionados = servicosSelecionados3(creds);
    if (selecionados.length === 0) {
      return pulou("nenhuma transportadora marcada em Painel \u2192 Integra\xE7\xF5es");
    }
    const paraCotar = itens.map((i) => ({
      id: i.productId,
      // Mesma regra do peso do carrinho: número primeiro, rótulo depois,
      // padrão por último. Antes daqui saía direto do texto.
      pesoGramas: pesoDoProduto(produtos.get(i.productId)).gramas,
      precoUnitario: i.unitPrice,
      quantidade: i.quantity
    }));
    const { opcoes, erro } = await cotar4(creds, cep, paraCotar, selecionados);
    if (erro !== "") return pulou(erro);
    const boas = opcoes.filter((o) => o.erro === "" && o.preco > 0);
    if (boas.length === 0) {
      const motivos = opcoes.map((o) => `${o.nome}: ${o.erro || "sem pre\xE7o"}`).join(" \xB7 ");
      return pulou(motivos === "" ? "nenhuma transportadora cotou" : `nenhuma cotou (${motivos})`);
    }
    return boas.map((o) => ({
      id: `melhorenvio:${o.servico}`,
      label: o.nome,
      carrier: o.transportadora === "" ? "Melhor Envio" : o.transportadora,
      price: round2(o.preco),
      days: o.prazoDias,
      source: "melhorenvio"
    }));
  } catch (e) {
    return pulou(e instanceof Error ? e.message : String(e));
  }
}
__name(opcoesDoMelhorEnvio, "opcoesDoMelhorEnvio");
async function opcoesDaEnvia(ship, cep, itens, produtos, exec, diagnostico) {
  const pulou = /* @__PURE__ */ __name((motivo) => {
    console.warn(`[queops] frete: Envia n\xE3o consultada \u2014 ${motivo}`);
    diagnostico.motivo = diagnostico.motivo === "" ? `Envia: ${motivo}` : `${diagnostico.motivo} \xB7 Envia: ${motivo}`;
    return null;
  }, "pulou");
  if (ship.reason.startsWith("free_")) return null;
  if (normalizeCep(cep) === "") return null;
  try {
    const row = await exec.one(
      "SELECT enabled FROM integrations WHERE id = 'envia' AND enabled = 1"
    );
    if (!row) return null;
    const { integrationSecrets: integrationSecrets2 } = await Promise.resolve().then(() => (init_store(), store_exports));
    const { credsFrom: credsFrom4, cotar: cotar4, servicosSelecionados: servicosSelecionados3, problemaNasCredenciais: problemaNasCredenciais2 } = await Promise.resolve().then(() => (init_envia(), envia_exports));
    const creds = credsFrom4(await integrationSecrets2("envia", exec));
    const falta = problemaNasCredenciais2(creds);
    if (falta !== "") return pulou(falta);
    const selecionados = servicosSelecionados3(creds);
    if (selecionados.length === 0) {
      return pulou("nenhuma transportadora marcada em Painel \u2192 Integra\xE7\xF5es");
    }
    const paraCotar = itens.map((i) => ({
      id: i.productId,
      pesoGramas: pesoDoProduto(produtos.get(i.productId)).gramas,
      precoUnitario: i.unitPrice,
      quantidade: i.quantity
    }));
    const { opcoes, erro } = await cotar4(creds, cep, paraCotar, selecionados, ufFromCep(cep));
    if (erro !== "") return pulou(erro);
    const boas = opcoes.filter((o) => o.erro === "" && o.preco > 0);
    if (boas.length === 0) {
      const motivos = opcoes.map((o) => `${o.nome}: ${o.erro || "sem pre\xE7o"}`).join(" \xB7 ");
      return pulou(motivos === "" ? "nenhuma transportadora cotou" : `nenhuma cotou (${motivos})`);
    }
    return boas.map((o) => ({
      id: `envia:${o.servico}`,
      label: o.nome,
      carrier: o.transportadora === "" ? "Envia" : o.transportadora,
      price: round2(o.preco),
      days: o.prazoDias,
      source: "envia"
    }));
  } catch (e) {
    return pulou(e instanceof Error ? e.message : String(e));
  }
}
__name(opcoesDaEnvia, "opcoesDaEnvia");
async function cotarTransportadoras(ship, cep, pesoGramas, itens, produtos, exec, diagnostico) {
  const [correios, melhorEnvio, envia] = await Promise.all([
    opcoesDosCorreios(ship, cep, pesoGramas, exec, diagnostico),
    opcoesDoMelhorEnvio(ship, cep, itens, produtos, exec, diagnostico),
    opcoesDaEnvia(ship, cep, itens, produtos, exec, diagnostico)
  ]);
  const todas = [...correios ?? [], ...melhorEnvio ?? [], ...envia ?? []];
  return todas.sort((a, b) => a.price - b.price);
}
__name(cotarTransportadoras, "cotarTransportadoras");
function pesoEmGramas(texto2, padrao = 500) {
  const m = texto2.match(/([\d.,]+)\s*(kg|g|gramas?|quilos?)?/i);
  if (!m) return padrao;
  const bruto = m[1].replace(/\.(?=\d{3}\b)/g, "").replace(",", ".");
  const n = Number(bruto);
  if (!Number.isFinite(n) || n <= 0) return padrao;
  const unidade = (m[2] ?? "").toLowerCase();
  if (unidade === "") return n < 100 ? Math.round(n * 1e3) : Math.round(n);
  if (unidade.startsWith("k") || unidade.startsWith("q")) return Math.round(n * 1e3);
  return Math.round(n);
}
__name(pesoEmGramas, "pesoEmGramas");
async function quoteCart(rawItems, ufIn, cep, couponCode, payment, exec = q, opcoes = {}) {
  const ufDoCep = ufFromCep(cep);
  const uf = ufDoCep !== "" ? ufDoCep : String(ufIn ?? "").trim().toUpperCase();
  const wanted = /* @__PURE__ */ new Map();
  for (const item of Array.isArray(rawItems) ? rawItems : []) {
    if (item === null || typeof item !== "object") continue;
    const raw = item;
    const id = String(raw.productId ?? raw.id ?? "");
    const qty = Math.trunc(Number(raw.quantity ?? 0)) || 0;
    if (id === "" || qty < 1) continue;
    wanted.set(id, Math.min((wanted.get(id) ?? 0) + qty, 999));
  }
  if (wanted.size === 0) {
    return {
      items: [],
      subtotal: 0,
      shipping: 0,
      shippingLabel: "",
      couponDiscount: 0,
      couponCode: null,
      couponError: null,
      pixDiscount: 0,
      discount: 0,
      total: 0,
      uf,
      deliveryDays: deliveryDaysFor(uf),
      productionDays: 0,
      totalDays: deliveryDaysFor(uf),
      issues: ["Sacola vazia."]
    };
  }
  const ids = [...wanted.keys()];
  const rows = await exec.all(
    `SELECT * FROM products WHERE id IN (${placeholders(ids.length)}) AND active = 1`,
    ids
  );
  const found = new Map(rows.map((r) => [String(r.id), r]));
  const items = [];
  const issues = [];
  let subtotal = 0;
  const encomenda = (await getSettings(exec)).madeToOrder === true;
  for (const [id, qtyWanted] of wanted) {
    const p = found.get(id);
    if (!p) {
      issues.push("Um item da sacola n\xE3o est\xE1 mais dispon\xEDvel e foi removido.");
      continue;
    }
    const stock = Number(p.stock) || 0;
    const sobEncomenda = podeEncomendar(p, encomenda);
    let qty = qtyWanted;
    if (sobEncomenda) {
      if (qty > ENCOMENDA_MAX_POR_ITEM && qty > stock) {
        qty = Math.max(ENCOMENDA_MAX_POR_ITEM, Math.floor(stock));
        issues.push(`\u201C${p.name}\u201D: ajustamos para ${qty} unidades. Para quantidades maiores, fale com a gente.`);
      }
    } else {
      if (stock <= 0) {
        issues.push(`\u201C${p.name}\u201D est\xE1 sem estoque e foi removido da sacola.`);
        continue;
      }
      if (qty > stock) {
        issues.push(`\u201C${p.name}\u201D: s\xF3 temos ${stock} em estoque, ajustamos a quantidade.`);
        qty = stock;
      }
    }
    const unit = Number(p.price) || 0;
    subtotal += unit * qty;
    items.push({
      productId: String(p.id),
      /*
       * SKU do produto, para ser gravado no item do pedido.
       *
       * O ERP casa produto por SKU. Hoje ele é igual ao id porque todo produto
       * nasce lá, mas isso é convenção e não contrato — quando um produto
       * nascer no painel da loja, o id deixa de ser um código de produto.
       */
      sku: String(p.sku ?? ""),
      name: String(p.name),
      quantity: qty,
      unitPrice: unit,
      lineTotal: round2(unit * qty),
      image: String(p.image ?? ""),
      productionDays: fabricacaoDoItem(p, qty, encomenda),
      madeToOrder: sobEncomenda && qty > stock
    });
  }
  subtotal = round2(subtotal);
  const productionDays = fabricacaoDoCarrinho(items.map((i) => i.productionDays));
  const ship = calculateShipping(await getShipping(exec), subtotal, uf, cep);
  const diagnosticoFrete = { motivo: "" };
  let shippingOptions = [];
  let shippingChoice = "";
  if (opcoes.freteFixado !== void 0) {
    ship.cost = round2(opcoes.freteFixado.cost);
    ship.label = opcoes.freteFixado.label;
    ship.reason = opcoes.freteFixado.reason;
    shippingChoice = opcoes.freteFixado.option;
  } else {
    const pesoTotal = pesoDoCarrinho(items, found);
    shippingOptions = await cotarTransportadoras(
      ship,
      cep,
      pesoTotal,
      items,
      found,
      exec,
      diagnosticoFrete
    );
    if (shippingOptions.length > 0) {
      const pedida = shippingOptions.find((o) => o.id === (opcoes.escolha ?? ""));
      const usada = pedida ?? shippingOptions[0];
      ship.cost = usada.price;
      ship.label = usada.days > 0 ? `${usada.label} \u2014 at\xE9 ${usada.days} ${usada.days === 1 ? "dia \xFAtil" : "dias \xFAteis"}` : usada.label;
      ship.reason = usada.source;
      shippingChoice = usada.id;
    }
  }
  const [coupon, couponError] = await resolveCoupon(couponCode, subtotal, exec);
  let couponDiscount = 0;
  if (coupon !== null) {
    couponDiscount = coupon.type === "percent" ? subtotal * (Number(coupon.value) / 100) : Number(coupon.value);
    couponDiscount = round2(Math.min(couponDiscount, subtotal));
  }
  const settings = await getSettings(exec);
  const pixPct = Number(settings.pixDiscountPct ?? 0) || 0;
  const pixMinOrder = Number(settings.pixMinOrder ?? 0) || 0;
  const pixLiberado = subtotal >= pixMinOrder;
  const pixDiscount = payment === "pix" && pixPct > 0 && pixLiberado ? round2(Math.max(0, subtotal - couponDiscount) * (pixPct / 100)) : 0;
  const pixFaltam = pixPct > 0 && pixMinOrder > 0 && !pixLiberado ? round2(pixMinOrder - subtotal) : 0;
  const discount = round2(couponDiscount + pixDiscount);
  const total = round2(Math.max(0, subtotal - discount) + ship.cost);
  const opcaoUsada = shippingOptions.find((o) => o.id === shippingChoice);
  const transitDays = opcaoUsada !== void 0 && opcaoUsada.days > 0 ? opcaoUsada.days : deliveryDaysFor(uf);
  return {
    items,
    subtotal,
    shipping: ship.cost,
    shippingLabel: ship.label,
    shippingReason: ship.reason,
    shippingOptions,
    shippingChoice,
    /*
     * Por que os Correios não entraram nesta cotação. Vazio quando entraram
     * (ou quando o frete grátis do painel tinha precedência, que é regra e não
     * falha). A rota só entrega este campo para administradores.
     */
    shippingNote: diagnosticoFrete.motivo,
    couponCode: coupon?.code ?? null,
    couponDiscount,
    couponError,
    pixDiscount,
    pixDiscountPct: pixPct,
    pixMinOrder,
    pixFaltam,
    discount,
    total,
    uf,
    deliveryDays: deliveryDaysFor(uf),
    productionDays,
    totalDays: transitDays + productionDays,
    issues
  };
}
__name(quoteCart, "quoteCart");

// server/src/erp-produtos.ts
init_store();
var CAMPOS = {
  sku: "sku",
  name: "name",
  category: "category",
  subcategory: "subcategory",
  categoryLabel: "category_label",
  description: "description",
  longDescription: "long_description",
  price: "price",
  oldPrice: "old_price",
  stock: "stock",
  image: "image",
  // `weight` do ERP é o peso em quilos e vai para a coluna numérica. O texto de
  // medida da vitrine é outro campo, `weightLabel`.
  weight: "weight_kg",
  weightLabel: "weight",
  // Dias úteis de fabricação (0 = pronta entrega). Somado ao prazo do frete.
  productionDays: "production_days",
  // Medidas da CAIXA DE ENVIO, em centímetros (0 = não informada).
  height: "height_cm",
  width: "width_cm",
  length: "length_cm",
  tag: "tag",
  ingredients: "ingredients",
  highlight: "highlight",
  active: "active"
};
var EXTRAS = /* @__PURE__ */ new Set(["id", "categoryCode", "image"]);
function camposTravados(row) {
  const bruto = String(row?.locked_fields ?? "");
  return bruto.split(",").map((x) => x.trim()).filter((x) => x !== "");
}
__name(camposTravados, "camposTravados");
function serializarTravas(campos) {
  return [...new Set([...campos].filter((c) => c in CAMPOS))].sort().join(",").slice(0, 255);
}
__name(serializarTravas, "serializarTravas");
var DIMENSAO_ALTA_CM = 300;
var DIMENSAO_MAX_CM = 1e3;
function converter(campo, valor2) {
  const texto2 = /* @__PURE__ */ __name((max) => ({ valor: String(valor2 ?? "").slice(0, max) }), "texto");
  switch (campo) {
    case "name": {
      const n = String(valor2 ?? "").trim().slice(0, 255);
      if (n === "") return { valor: null, erro: "name n\xE3o pode ser vazio" };
      return { valor: n };
    }
    case "price":
    case "oldPrice": {
      const n = Number(valor2);
      if (!Number.isFinite(n) || n < 0) {
        return { valor: null, erro: `${campo} precisa ser um n\xFAmero maior ou igual a zero` };
      }
      if (campo === "oldPrice" && n === 0) return { valor: null };
      return { valor: round2(n) };
    }
    /*
     * Estoque aceita fração.
     *
     * Exigia inteiro, e o ERP trabalha o saldo como número fracionário —
     * então 7,5 era recusado com 422. A alternativa que parece gentil (aceitar
     * e arredondar) é pior: os dois sistemas passariam a discordar do saldo em
     * silêncio, cada um confiante no seu número, e a diferença só apareceria
     * num inventário meses depois.
     *
     * Três casas é o que a coluna guarda; mandar mais é arredondado aqui, com
     * aviso, para o ERP saber que o valor gravado não é idêntico ao enviado.
     */
    case "stock": {
      const n = Number(valor2);
      if (!Number.isFinite(n) || n < 0) {
        return { valor: null, erro: "stock precisa ser um n\xFAmero maior ou igual a zero" };
      }
      const gravado = Math.round(n * 1e3) / 1e3;
      if (gravado !== n) {
        return {
          valor: gravado,
          aviso: `stock ${n} foi arredondado para ${gravado}: a loja guarda 3 casas decimais.`
        };
      }
      return { valor: gravado };
    }
    /*
     * `weight` é o peso em QUILOS, número.
     *
     * Era texto livre, e o frete tentava achar o peso no meio da frase —
     * "0,2kg" nenhum sistema lê como número, e "Base 15cm · cobre", que também
     * caía aqui, não é peso nenhum.
     *
     * Peso errado é prejuízo silencioso: ninguém abre chamado porque o frete
     * saiu barato. Por isso todo caminho duvidoso aqui devolve aviso, e o
     * único erro possível é texto que não tem número.
     */
    case "weight": {
      if (valor2 === null || valor2 === void 0 || String(valor2).trim() === "") {
        return {
          valor: 0,
          aviso: "weight vazio: a cota\xE7\xE3o de frete deste produto vai usar o peso padr\xE3o de 500 g."
        };
      }
      const bruto = String(valor2).trim();
      const limpo = bruto.replace(",", ".");
      if (/^\d+(\.\d+)?$/.test(limpo)) {
        const kg = Math.round(Number(limpo) * 1e3) / 1e3;
        if (kg === 0) {
          return {
            valor: 0,
            aviso: "weight 0: a cota\xE7\xE3o de frete deste produto vai usar o peso padr\xE3o de 500 g."
          };
        }
        if (kg > 100) {
          return {
            valor: kg,
            aviso: `weight ${kg} kg \xE9 um valor alto. A unidade esperada \xE9 QUILO \u2014 se o ERP enviou gramas, o valor correto seria ${Math.round(kg) / 1e3} kg.`
          };
        }
        return { valor: kg };
      }
      const gramas = pesoEmGramas(bruto, -1);
      if (gramas <= 0) {
        return {
          valor: null,
          erro: `weight "${bruto}" n\xE3o tem n\xFAmero que d\xEA para ler como peso. O campo agora \xE9 num\xE9rico, em quilos (ex.: 0.2). Texto de medida vai em weightLabel.`
        };
      }
      return {
        valor: Math.round(gramas) / 1e3,
        aviso: `weight "${bruto}" foi lido como ${Math.round(gramas) / 1e3} kg. O campo agora \xE9 num\xE9rico, em quilos \u2014 mande 0.2 em vez de "0,2kg".`
      };
    }
    /*
     * `image` NÃO é gravada por aqui — o download acontece em
     * `gravarProdutoDoErp`, fora do laço, porque é assíncrono.
     *
     * Este caso existe só para a TRAVA: quando a lojista troca a foto pelo
     * painel, `travarCamposEditados` compara o valor novo com o antigo e
     * precisa de uma conversão que não falhe. Sem ele, a conversão caía no
     * `default` ("campo não gravável"), a comparação era pulada, e a foto
     * escolhida à mão voltava a ser sobrescrita pelo ERP no ciclo seguinte.
     */
    case "image":
      return texto2(500);
    case "weightLabel":
      return texto2(120);
    /*
     * `productionDays` é o prazo de fabricação em DIAS ÚTEIS, inteiro.
     *
     * Vazio e nulo valem zero (pronta entrega): é assim que se desliga o prazo
     * de um produto, e recusar obrigaria o ERP a saber mandar 0 em vez de nada.
     *
     * Fração é arredondada PARA CIMA, com aviso. Arredondar para baixo
     * prometeria a entrega um dia antes do que a fábrica consegue — e prazo
     * estourado é reclamação certa, enquanto um dia de folga ninguém nota.
     */
    case "productionDays": {
      if (valor2 === null || valor2 === void 0 || String(valor2).trim() === "") {
        return { valor: 0 };
      }
      const n = Number(String(valor2).trim().replace(",", "."));
      if (!Number.isFinite(n) || n < 0) {
        return {
          valor: null,
          erro: "productionDays precisa ser um n\xFAmero de dias maior ou igual a zero"
        };
      }
      if (n > FABRICACAO_MAX_DIAS) {
        return {
          valor: null,
          erro: `productionDays ${n} passa do limite de ${FABRICACAO_MAX_DIAS} dias. A unidade esperada \xE9 DIA \xDATIL.`
        };
      }
      const dias = Math.ceil(n);
      if (dias !== n) {
        return {
          valor: dias,
          aviso: `productionDays ${n} foi arredondado para ${dias}: o prazo \xE9 em dias inteiros.`
        };
      }
      return { valor: dias };
    }
    /*
     * Medidas da caixa de envio, em CENTÍMETROS, com até 2 casas.
     *
     * Vazio, nulo e zero valem "não informada": a cotação segue pelas medidas
     * mínimas de postagem. Os dois avisos existem porque o erro de unidade é o
     * mais provável e o mais caro — o ERP guarda em metros e converte antes
     * de enviar. Esquecer a conversão manda 0.9 no lugar de 90, e a caixa de
     * quase um metro é cotada como envelope; converter duas vezes manda 9000.
     * Nenhum dos dois é recusado (caixa de 0,8 cm não existe, mas a loja não
     * sabe o que o ERP quis dizer): grava e avisa, com a conta feita.
     */
    case "height":
    case "width":
    case "length": {
      if (valor2 === null || valor2 === void 0 || String(valor2).trim() === "") {
        return { valor: 0 };
      }
      const n = Number(String(valor2).trim().replace(",", "."));
      if (!Number.isFinite(n) || n < 0) {
        return {
          valor: null,
          erro: `${campo} precisa ser um n\xFAmero de cent\xEDmetros maior ou igual a zero`
        };
      }
      if (n > DIMENSAO_MAX_CM) {
        return {
          valor: null,
          erro: `${campo} ${n} passa do limite de ${DIMENSAO_MAX_CM} cm. A unidade esperada \xE9 CENT\xCDMETRO.`
        };
      }
      const cm = Math.round(n * 100) / 100;
      if (cm > DIMENSAO_ALTA_CM) {
        return {
          valor: cm,
          aviso: `${campo} ${cm} cm \xE9 uma medida alta (${(cm / 100).toFixed(2)} m). A unidade esperada \xE9 CENT\xCDMETRO, e a medida \xE9 a da caixa de envio \u2014 confira o cadastro.`
        };
      }
      if (cm > 0 && cm < 1) {
        return {
          valor: cm,
          aviso: `${campo} ${cm} cm \xE9 menos de 1 cent\xEDmetro. A unidade esperada \xE9 CENT\xCDMETRO \u2014 se o ERP guarda em metros, o valor certo seria ${Math.round(cm * 1e4) / 100}.`
        };
      }
      return { valor: cm };
    }
    case "highlight":
    case "active":
      return { valor: valor2 === true || valor2 === 1 || valor2 === "1" || valor2 === "true" ? 1 : 0 };
    case "subcategory":
    case "tag": {
      const t = String(valor2 ?? "").trim().slice(0, 100);
      return { valor: t === "" ? null : t };
    }
    case "sku":
      return texto2(64);
    case "category":
      return texto2(100);
    case "categoryLabel":
      return texto2(120);
    case "description":
    case "ingredients":
      return texto2(2e3);
    case "longDescription":
      return texto2(2e4);
    default:
      return { valor: null, erro: "campo n\xE3o grav\xE1vel" };
  }
}
__name(converter, "converter");
async function gravarProdutoDoErp(id, dto, exec = q) {
  const resultado = {
    id,
    ok: false,
    criado: false,
    applied: [],
    ignored: [],
    warnings: []
  };
  if (id === "" || id.length > 100) {
    resultado.error = { code: "invalid_id", message: "Informe um id de at\xE9 100 caracteres." };
    return resultado;
  }
  const atual = await exec.one("SELECT * FROM products WHERE id = ?", [id]);
  const travados = new Set(camposTravados(atual));
  const criando = atual === null;
  const colunas = [];
  const valores = [];
  const temCodigo = "categoryCode" in dto && dto.categoryCode !== null && String(dto.categoryCode ?? "").trim() !== "";
  if (temCodigo) {
    if (travados.has("category")) {
      resultado.ignored.push({ field: "categoryCode", reason: "locked_in_panel" });
    } else {
      const code = String(dto.categoryCode).trim();
      const { destino, conhecido, nome } = await traduzirCodigo(code, exec);
      if (destino !== null) {
        colunas.push("category", "subcategory", "pending_category_code");
        valores.push(destino.category, destino.subcategory, "");
        resultado.applied.push("categoryCode");
      } else {
        colunas.push("pending_category_code");
        valores.push(code.slice(0, 60));
        resultado.warnings.push(
          !conhecido ? `categoryCode "${code}" n\xE3o veio em nenhuma carga de categorias. Envie PUT /api/v1/categories/{code} antes do produto. O produto foi gravado e entra na vitrine assim que o c\xF3digo existir e for amarrado \u2014 n\xE3o \xE9 preciso reenvi\xE1-lo.` : `categoryCode "${code}" (${nome}) ainda n\xE3o est\xE1 amarrado a uma categoria da loja. O produto foi gravado e fica fora da vitrine at\xE9 a amarra\xE7\xE3o em Painel \u2192 Categorias do ERP; quando ela acontecer, ele entra sozinho.`
        );
      }
    }
  }
  if ("image" in dto) {
    if (travados.has("image")) {
      resultado.ignored.push({ field: "image", reason: "locked_in_panel" });
    } else {
      const bruto = String(dto.image ?? "").trim().slice(0, 500);
      if (bruto === "") {
        colunas.push("image", "image_source");
        valores.push("", "");
        resultado.applied.push("image");
      } else if (ehUrlDeMidia(bruto)) {
        colunas.push("image");
        valores.push(bruto);
        resultado.applied.push("image");
      } else if (!safeImageUrl(bruto)) {
        resultado.error = {
          code: "invalid_field",
          message: "image n\xE3o \xE9 um endere\xE7o de imagem aceito"
        };
        return resultado;
      } else if (atual !== null && String(atual.image_source ?? "") === bruto && String(atual.image ?? "") !== "") {
        resultado.ignored.push({ field: "image", reason: "unchanged" });
      } else {
        const baixada = await baixarImagem(bruto);
        if (baixada.erro !== "") {
          resultado.warnings.push(
            `image n\xE3o foi gravada: ${baixada.erro} O produto foi salvo sem mexer na foto atual.`
          );
        } else {
          colunas.push("image", "image_source");
          valores.push(baixada.url, bruto);
          resultado.applied.push("image");
        }
      }
    }
  }
  for (const [campo, valor2] of Object.entries(dto)) {
    if (EXTRAS.has(campo)) continue;
    if (!(campo in CAMPOS)) {
      resultado.warnings.push(`campo "${campo}" n\xE3o \xE9 grav\xE1vel e foi ignorado`);
      continue;
    }
    if (travados.has(campo)) {
      resultado.ignored.push({ field: campo, reason: "locked_in_panel" });
      continue;
    }
    const { valor: convertido, erro, aviso } = converter(campo, valor2);
    if (erro !== void 0) {
      resultado.error = { code: "invalid_field", message: erro };
      return resultado;
    }
    if (aviso !== void 0) resultado.warnings.push(aviso);
    colunas.push(CAMPOS[campo]);
    valores.push(convertido);
    resultado.applied.push(campo);
  }
  if (criando && !resultado.applied.includes("name")) {
    resultado.error = {
      code: "missing_name",
      message: 'Produto novo precisa de "name". Para atualizar um existente, confira o id.'
    };
    return resultado;
  }
  if (colunas.length === 0) {
    resultado.ok = true;
    return resultado;
  }
  if (criando) {
    const reter = (await getSettings(exec)).holdNewProducts !== false;
    if (reter) {
      colunas.push("pending_group");
      valores.push(1);
      resultado.warnings.push(
        "Produto criado e RETIDO para confer\xEAncia: ele n\xE3o aparece na vitrine at\xE9 algu\xE9m liber\xE1-lo em Painel \u2192 Varia\xE7\xF5es, onde d\xE1 para public\xE1-lo solto ou anex\xE1-lo a um grupo. Isso evita que uma varia\xE7\xE3o nova apare\xE7a como card duplicado ao lado do grupo. A reten\xE7\xE3o \xE9 deslig\xE1vel em Painel \u2192 Configura\xE7\xF5es."
      );
    }
    await exec.run(
      `INSERT INTO products (id, ${colunas.join(", ")}) VALUES (?${", ?".repeat(colunas.length)})`,
      [id, ...valores]
    );
    resultado.criado = true;
  } else {
    await exec.run(
      `UPDATE products SET ${colunas.map((c) => `${c} = ?`).join(", ")} WHERE id = ?`,
      [...valores, id]
    );
  }
  const categoria2 = String(dto.category ?? (atual?.category ?? ""));
  if (categoria2 !== "") {
    const existe = await exec.one("SELECT id FROM categories WHERE id = ?", [categoria2]);
    if (existe === null) {
      resultado.warnings.push(
        `a categoria "${categoria2}" n\xE3o existe na loja: o produto n\xE3o vai aparecer no menu. Cadastre a categoria no painel ou use uma existente.`
      );
    }
  }
  resultado.ok = true;
  return resultado;
}
__name(gravarProdutoDoErp, "gravarProdutoDoErp");
var CAMPOS_TRAVAVEIS = Object.keys(CAMPOS);
function colunaDoCampo(campo) {
  return campo in CAMPOS ? CAMPOS[campo] : "";
}
__name(colunaDoCampo, "colunaDoCampo");
var CAMPOS_NUMERICOS = /* @__PURE__ */ new Set([
  "price",
  "oldPrice",
  "stock",
  "weight",
  "productionDays",
  "height",
  "width",
  "length",
  "highlight",
  "active"
]);
function mesmoValor(campo, a, b) {
  if (CAMPOS_NUMERICOS.has(campo)) {
    const numero3 = /* @__PURE__ */ __name((v) => {
      if (v === true) return 1;
      const n = Number(v ?? 0);
      return Number.isFinite(n) ? Math.round(n * 1e3) / 1e3 : 0;
    }, "numero");
    return numero3(a) === numero3(b);
  }
  const texto2 = /* @__PURE__ */ __name((v) => String(v ?? "").replace(/\r\n?/g, "\n").trim(), "texto");
  return texto2(a) === texto2(b);
}
__name(mesmoValor, "mesmoValor");
async function travarCamposEditados(id, dto, antes, exec = q, somente = null) {
  if (antes === null) return [];
  const mudados = [];
  for (const [campo, valor2] of Object.entries(dto)) {
    if (!(campo in CAMPOS)) continue;
    if (somente !== null && !somente.has(campo)) continue;
    const { valor: convertido, erro } = converter(campo, valor2);
    if (erro !== void 0) continue;
    if (!mesmoValor(campo, convertido, antes[CAMPOS[campo]])) mudados.push(campo);
  }
  if (mudados.length === 0) return camposTravados(antes);
  const todos = serializarTravas([...camposTravados(antes), ...mudados]);
  await exec.run("UPDATE products SET locked_fields = ? WHERE id = ?", [todos, id]);
  return todos.split(",").filter((x) => x !== "");
}
__name(travarCamposEditados, "travarCamposEditados");
async function destravarCampos(id, campos, exec = q) {
  const atual = await exec.one("SELECT locked_fields FROM products WHERE id = ?", [id]);
  if (atual === null) return [];
  const restantes = campos === null ? [] : camposTravados(atual).filter((c) => !campos.includes(c));
  await exec.run("UPDATE products SET locked_fields = ? WHERE id = ?", [
    serializarTravas(restantes),
    id
  ]);
  return restantes;
}
__name(destravarCampos, "destravarCampos");
async function travarEmMassa(ids, campos, exec = q) {
  const novos = campos.filter((c) => c in CAMPOS);
  if (ids.length === 0 || novos.length === 0) return 0;
  const linhas = await exec.all(
    `SELECT id, locked_fields FROM products WHERE id IN (${ids.map(() => "?").join(",")})`,
    ids
  );
  const porResultado = /* @__PURE__ */ new Map();
  for (const linha of linhas) {
    const antes = camposTravados(linha);
    if (novos.every((c) => antes.includes(c))) continue;
    const chave = serializarTravas([...antes, ...novos]);
    const lista = porResultado.get(chave);
    if (lista) lista.push(String(linha.id));
    else porResultado.set(chave, [String(linha.id)]);
  }
  let mudados = 0;
  for (const [travas, lista] of porResultado) {
    for (let i = 0; i < lista.length; i += 500) {
      const lote = lista.slice(i, i + 500);
      await exec.run(
        `UPDATE products SET locked_fields = ? WHERE id IN (${lote.map(() => "?").join(",")})`,
        [travas, ...lote]
      );
      mudados += lote.length;
    }
  }
  return mudados;
}
__name(travarEmMassa, "travarEmMassa");
async function destravarEmMassa(ids, campos, exec = q) {
  if (ids !== null && ids.length === 0) return 0;
  const soltar = campos === null ? null : new Set(campos.filter((c) => c in CAMPOS));
  if (soltar !== null && soltar.size === 0) return 0;
  const linhas = ids === null ? await exec.all("SELECT id, locked_fields FROM products WHERE locked_fields <> ''") : await exec.all(
    `SELECT id, locked_fields FROM products
        WHERE locked_fields <> '' AND id IN (${ids.map(() => "?").join(",")})`,
    ids
  );
  const porResultado = /* @__PURE__ */ new Map();
  for (const linha of linhas) {
    const antes = camposTravados(linha);
    const depois = soltar === null ? [] : antes.filter((c) => !soltar.has(c));
    if (depois.length === antes.length) continue;
    const chave = serializarTravas(depois);
    const lista = porResultado.get(chave);
    if (lista) lista.push(String(linha.id));
    else porResultado.set(chave, [String(linha.id)]);
  }
  let mudados = 0;
  for (const [travas, lista] of porResultado) {
    for (let i = 0; i < lista.length; i += 500) {
      const lote = lista.slice(i, i + 500);
      await exec.run(
        `UPDATE products SET locked_fields = ? WHERE id IN (${lote.map(() => "?").join(",")})`,
        [travas, ...lote]
      );
      mudados += lote.length;
    }
  }
  return mudados;
}
__name(destravarEmMassa, "destravarEmMassa");

// server/src/routes/admin.ts
init_fabricacao();
init_http();

// server/src/banners.ts
init_db();
var MAX_SLIDES = 8;
var PRODUTOS = { type: "products", category: "", subcategory: "", url: "" };
var categoria = /* @__PURE__ */ __name((id) => ({
  type: "category",
  category: id,
  subcategory: "",
  url: ""
}), "categoria");
var DEFAULT_BANNERS = {
  hero: [
    {
      id: "piramides",
      image: "/banners/hero-piramides.jpg",
      kicker: "Feito \xE0 m\xE3o desde 1996",
      title: "Pir\xE2mides Artesanais",
      highlight: "proporcionais \xE0 de Qu\xE9ops",
      subtitle: "Pir\xE2mides de cobre e cristal lapidadas com t\xE9cnica pr\xF3pria, na geometria exata da Grande Pir\xE2mide.",
      cta: "Ver pir\xE2mides",
      link: categoria("piramides"),
      veil: true,
      veilStrength: 100,
      active: true
    },
    {
      id: "cristais",
      image: "/banners/hero-cristais.jpg",
      kicker: "Energia e equil\xEDbrio",
      title: "Cristais Selecionados",
      highlight: "",
      subtitle: "Ametistas, quartzos e minerais escolhidos individualmente por proced\xEAncia e beleza natural.",
      cta: "Ver cristais",
      link: categoria("cristais"),
      veil: true,
      veilStrength: 100,
      active: true
    },
    {
      id: "incensos",
      image: "/banners/hero-incensos.jpg",
      kicker: "Aromas que acalmam",
      title: "Incensos & Ess\xEAncias",
      highlight: "",
      subtitle: "Uma sele\xE7\xE3o completa de incensos, incens\xE1rios e difusores para criar momentos de paz.",
      cta: "Ver incensos",
      link: categoria("incensos"),
      veil: true,
      veilStrength: 100,
      active: true
    }
  ],
  side: [
    {
      title: "Enviamos para todo o mundo",
      subtitle: "envio nacional e internacional, com embalagem pr\xF3pria",
      image: "",
      link: PRODUTOS,
      active: true
    },
    {
      title: "Destaques da loja",
      subtitle: "as pe\xE7as preferidas dos clientes",
      image: "",
      link: categoria("destaques"),
      active: true
    }
  ],
  promo: {
    image: "/banners/promo.jpg",
    kicker: "Energia em cada ambiente",
    title: "Da nossa lapida\xE7\xE3o",
    highlight: "para o seu lar",
    text: "Nosso objetivo \xE9 criar possibilidades para que as pessoas alcancem a Harmonia, a Felicidade e a Paz.",
    cta: "Explorar o cat\xE1logo",
    link: PRODUTOS,
    active: true
  }
};
var texto = /* @__PURE__ */ __name((v, max) => (typeof v === "string" ? v : "").replace(/\s+/g, " ").trim().slice(0, max), "texto");
var ligado = /* @__PURE__ */ __name((v, padrao) => typeof v === "boolean" ? v : padrao, "ligado");
var objeto = /* @__PURE__ */ __name((v) => v !== null && typeof v === "object" && !Array.isArray(v) ? v : {}, "objeto");
function imagem(v) {
  const url = typeof v === "string" ? v.trim().slice(0, 500) : "";
  if (/^\/[^/\\]/.test(url)) return url;
  if (/^https?:\/\//i.test(url)) {
    try {
      new URL(url);
      return url;
    } catch {
      return "";
    }
  }
  return "";
}
__name(imagem, "imagem");
function endereco(v) {
  const url = typeof v === "string" ? v.trim().slice(0, 500) : "";
  if (/^\/[^/\\]/.test(url) || url === "/") return url;
  if (/^https?:\/\//i.test(url)) {
    try {
      new URL(url);
      return url;
    } catch {
      return "";
    }
  }
  return "";
}
__name(endereco, "endereco");
var slug = /* @__PURE__ */ __name((v) => (typeof v === "string" ? v : "").trim().toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 100), "slug");
function link(v, padrao) {
  const o = objeto(v);
  const tipo = o.type;
  if (tipo === "category") {
    const cat = slug(o.category);
    if (cat === "") return { ...PRODUTOS };
    return { type: "category", category: cat, subcategory: slug(o.subcategory), url: "" };
  }
  if (tipo === "url") {
    const url = endereco(o.url);
    return url === "" ? { ...PRODUTOS } : { type: "url", category: "", subcategory: "", url };
  }
  if (tipo === "none") return { type: "none", category: "", subcategory: "", url: "" };
  if (tipo === "products") return { ...PRODUTOS };
  return { ...padrao };
}
__name(link, "link");
function intensidade(v) {
  const n = typeof v === "number" ? v : typeof v === "string" && v.trim() !== "" ? Number(v) : NaN;
  if (!Number.isFinite(n)) return 100;
  return Math.max(0, Math.min(100, Math.round(n)));
}
__name(intensidade, "intensidade");
function normalizarBanners(bruto) {
  const o = objeto(bruto);
  const usados = /* @__PURE__ */ new Set();
  const hero = [];
  const lista = Array.isArray(o.hero) ? o.hero : DEFAULT_BANNERS.hero;
  for (const item of lista.slice(0, MAX_SLIDES)) {
    const s = objeto(item);
    let id = slug(s.id) || `slide-${hero.length + 1}`;
    for (let n = 2; usados.has(id); n++) id = `${slug(s.id) || "slide"}-${n}`;
    usados.add(id);
    hero.push({
      id,
      image: imagem(s.image),
      kicker: texto(s.kicker, 60),
      title: texto(s.title, 60),
      highlight: texto(s.highlight, 80),
      subtitle: texto(s.subtitle, 200),
      cta: texto(s.cta, 30),
      link: link(s.link, PRODUTOS),
      veil: ligado(s.veil, true),
      veilStrength: intensidade(s.veilStrength),
      active: ligado(s.active, true)
    });
  }
  const lados = Array.isArray(o.side) ? o.side : [];
  const lado = /* @__PURE__ */ __name((i) => {
    const padrao = DEFAULT_BANNERS.side[i];
    if (lados[i] === void 0) return { ...padrao, link: { ...padrao.link } };
    const s = objeto(lados[i]);
    return {
      title: texto(s.title, 50),
      subtitle: texto(s.subtitle, 90),
      image: imagem(s.image),
      link: link(s.link, padrao.link),
      active: ligado(s.active, true)
    };
  }, "lado");
  const p = o.promo === void 0 ? null : objeto(o.promo);
  const promo = p === null ? { ...DEFAULT_BANNERS.promo, link: { ...DEFAULT_BANNERS.promo.link } } : {
    image: imagem(p.image),
    kicker: texto(p.kicker, 60),
    title: texto(p.title, 60),
    highlight: texto(p.highlight, 60),
    text: texto(p.text, 240),
    cta: texto(p.cta, 30),
    link: link(p.link, PRODUTOS),
    active: ligado(p.active, true)
  };
  return { hero, side: [lado(0), lado(1)], promo };
}
__name(normalizarBanners, "normalizarBanners");
async function getBanners(exec = q) {
  const linha = await exec.one(
    "SELECT config_val FROM store_config WHERE config_key = ?",
    ["banners"]
  );
  if (linha === null) return normalizarBanners(DEFAULT_BANNERS);
  try {
    return normalizarBanners(JSON.parse(String(linha.config_val)));
  } catch {
    return normalizarBanners(DEFAULT_BANNERS);
  }
}
__name(getBanners, "getBanners");
async function salvarBanners(bruto, exec = q) {
  const banners = normalizarBanners(bruto);
  await exec.run(
    `INSERT INTO store_config (config_key, config_val) VALUES (?, ?)
     ON DUPLICATE KEY UPDATE config_val = VALUES(config_val)`,
    ["banners", JSON.stringify(banners)]
  );
  return banners;
}
__name(salvarBanners, "salvarBanners");
function bannersDaVitrine(b) {
  return { ...b, hero: b.hero.filter((s) => s.active) };
}
__name(bannersDaVitrine, "bannersDaVitrine");

// server/src/routes/admin.ts
init_variacoes();
init_providers();
init_store();

// server/src/usuarios.ts
var FORMATO_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
function normalizarEmail(bruto) {
  return bruto.trim().toLowerCase();
}
__name(normalizarEmail, "normalizarEmail");
function emailValido(email) {
  return email.length <= 190 && FORMATO_EMAIL.test(email);
}
__name(emailValido, "emailValido");
var MINIMO_SENHA = 10;
var SENHAS_OBVIAS = [
  "senha123456",
  "1234567890",
  "senhasenha",
  "queops1234",
  "piramide123",
  "admin12345",
  "abcdefghij",
  "0123456789",
  "qwertyuiop"
];
function problemaNaSenha(senha, email = "") {
  if (senha.length < MINIMO_SENHA) {
    return `A senha precisa de pelo menos ${MINIMO_SENHA} caracteres.`;
  }
  if (senha.length > 200) {
    return "A senha \xE9 longa demais (m\xE1ximo de 200 caracteres).";
  }
  if (senha.trim() === "") {
    return "A senha n\xE3o pode ser s\xF3 espa\xE7os.";
  }
  const s = senha.toLowerCase();
  if (SENHAS_OBVIAS.includes(s)) {
    return "Essa senha \xE9 f\xE1cil de adivinhar. Use uma frase que s\xF3 voc\xEA saiba.";
  }
  const alvo = normalizarEmail(email);
  if (alvo !== "" && (s === alvo || s === alvo.split("@")[0])) {
    return "A senha n\xE3o pode ser o pr\xF3prio e-mail.";
  }
  return "";
}
__name(problemaNaSenha, "problemaNaSenha");
function motivoParaNaoDesativar(p) {
  if (p.alvoId === p.atorId) {
    return "Voc\xEA n\xE3o pode desativar a sua pr\xF3pria conta. Pe\xE7a a outro usu\xE1rio do painel.";
  }
  if (p.ativasAgora <= 1) {
    return "Esta \xE9 a \xFAltima conta ativa do painel. Desativ\xE1-la deixaria a loja sem acesso.";
  }
  return "";
}
__name(motivoParaNaoDesativar, "motivoParaNaoDesativar");
function nomeValido(bruto) {
  const nome = bruto.replace(/\s+/g, " ").trim();
  return nome.length >= 2 && nome.length <= 120 ? nome : "";
}
__name(nomeValido, "nomeValido");

// server/src/routes/admin.ts
var adminRoutes = (0, import_express2.Router)();
var STATUS_PEDIDO = ["pending", "paid", "shipped", "delivered", "canceled"];
var rid = /* @__PURE__ */ __name((prefix, bytes) => prefix + (0, import_node_crypto5.randomBytes)(bytes).toString("hex"), "rid");
adminRoutes.post("/login", h(async (req, res) => {
  const b = body(req);
  const user = await adminLogin(req, bodyStr(b, "email", "", 190), typeof b.password === "string" ? b.password : "");
  if (user === null) fail("E-mail ou senha inv\xE1lidos.", 401, "invalid_credentials");
  jsonOk(res, { admin: { name: user.name, email: user.email } });
}));
adminRoutes.post("/logout", h(async (req, res) => {
  await adminLogout(req);
  jsonOk(res, { ok: true });
}));
adminRoutes.get("/me", h(async (req, res) => {
  const a = await currentAdmin(req);
  jsonOk(res, { admin: a ? { name: a.name, email: a.email } : null });
}));
adminRoutes.get("/state", h(async (req, res) => {
  const eu = await requireAdmin(req);
  const customers = (await q.all(
    `SELECT c.id, c.name, c.email, c.phone, c.created_at,
              COUNT(o.id) AS orders_count,
              COALESCE(SUM(CASE WHEN o.status <> 'canceled' THEN o.total ELSE 0 END), 0) AS total_spent
         FROM customers c
         LEFT JOIN orders o ON o.customer_id = c.id
        GROUP BY c.id, c.name, c.email, c.phone, c.created_at
        ORDER BY total_spent DESC`
  )).map((c) => ({
    id: String(c.id),
    name: c.name,
    email: c.email,
    phone: c.phone,
    ordersCount: Number(c.orders_count) || 0,
    totalSpent: Number(c.total_spent) || 0,
    createdAt: iso(c.created_at)
  }));
  const carts = await q.all("SELECT * FROM abandoned_carts ORDER BY abandoned_at DESC LIMIT 200");
  const cartItems = /* @__PURE__ */ new Map();
  if (carts.length) {
    const ids = carts.map((c) => c.id);
    for (const i of await q.all(
      `SELECT * FROM abandoned_cart_items WHERE cart_id IN (${placeholders(ids.length)})`,
      ids
    )) {
      const key = String(i.cart_id);
      const item = {
        productId: i.product_id,
        name: i.name,
        quantity: Number(i.quantity) || 0,
        unitPrice: Number(i.unit_price) || 0
      };
      const list = cartItems.get(key);
      if (list) list.push(item);
      else cartItems.set(key, [item]);
    }
  }
  const subs = /* @__PURE__ */ new Map();
  for (const sub of await q.all("SELECT * FROM subcategories ORDER BY position ASC, name ASC")) {
    const key = String(sub.parent_id);
    const entry = { id: String(sub.id), name: String(sub.name) };
    const list = subs.get(key);
    if (list) list.push(entry);
    else subs.set(key, [entry]);
  }
  jsonOk(res, {
    /*
     * A mesma árvore que a vitrine vê — inclusive o agrupamento.
     *
     * O painel precisa ver o menu como o cliente vê, senão a tela de vitrine
     * ofereceria destaque na home para uma categoria que já está pendurada
     * dentro de outra e nem aparece no topo.
     */
    menu: montarMenu(await q.all("SELECT * FROM categories ORDER BY position ASC, name ASC"), subs),
    /*
     * A lista CRUA, sem agrupar: é ela que a tela de agrupamento precisa, para
     * poder mostrar e mexer também nas categorias que já estão dentro de um
     * grupo — o menu, por definição, não as traz no topo.
     */
    allCategories: (await q.all("SELECT * FROM categories ORDER BY position ASC, name ASC")).map((c) => ({
      id: String(c.id),
      name: String(c.name),
      image: String(c.image ?? ""),
      blurb: String(c.blurb ?? ""),
      home: Boolean(c.home),
      position: Number(c.position) || 0,
      manual: Boolean(c.manual),
      groupId: c.group_id === null || c.group_id === void 0 ? null : String(c.group_id),
      featured: Boolean(c.featured),
      // As subcategorias de CADA categoria, inclusive das que estão dentro de
      // uma categoria geral: o `menu` agrupa, e a tela que apaga subcategoria
      // vazia precisa enxergar todas.
      subcategories: subs.get(String(c.id)) ?? []
    })),
    banners: await getBanners(),
    // O painel vê tudo: inativo e sem categoria também — é ele quem resolve.
    products: await fetchProducts({ onlyActive: false }),
    /*
     * Quais produtos estão presos em pedido que ainda vale.
     *
     * O painel usa isso para saber, ANTES de perguntar, se o botão de excluir
     * vai apagar de verdade ou só tirar da vitrine. Sem esse dado a tela teria
     * que prometer uma coisa e fazer outra — foi o que aconteceu: o botão
     * dizia "Excluir", o produto continuava na lista, e a conclusão de quem
     * clicou foi que a exclusão não funcionava.
     *
     * Pedido CANCELADO não prende. Antes prendia, e a trava era intransponível
     * na prática: cancelar os pedidos não liberava nada, então um produto de
     * teste vendido uma vez ficava para sempre na lista. A justificativa que a
     * tela dava ("o pedido ficaria sem o item") também não se sustenta —
     * `order_items` guarda cópia própria do nome, da quantidade e do preço, e
     * não tem chave estrangeira para `products`. O histórico continua legível
     * com o produto apagado. O que se perde é o produto nos relatórios, e isso
     * só importa enquanto o pedido vale.
     */
    productsWithActiveOrders: (await q.all(
      `SELECT DISTINCT i.product_id
         FROM order_items i
         JOIN orders o ON o.id = i.order_id
        WHERE o.status <> 'canceled'`
    )).map((r) => String(r.product_id)),
    orders: await fetchOrders(),
    customers,
    coupons: (await q.all("SELECT * FROM coupons ORDER BY created_at DESC")).map((c) => ({
      id: c.id,
      code: c.code,
      type: c.type,
      value: Number(c.value) || 0,
      active: Boolean(c.active),
      minOrder: c.min_order === null ? null : Number(c.min_order),
      expiresAt: c.expires_at === null ? null : String(c.expires_at).slice(0, 10),
      uses: Number(c.uses) || 0,
      maxUses: c.max_uses === null ? null : Number(c.max_uses)
    })),
    settings: await getSettings(),
    shipping: await getShipping(),
    recovery: await getRecovery(),
    integrations: await fetchIntegrations(),
    abandonedCarts: carts.map((c) => ({
      id: c.id,
      customerName: c.customer_name,
      customerEmail: c.customer_email,
      customerPhone: c.customer_phone,
      items: cartItems.get(String(c.id)) ?? [],
      total: Number(c.total) || 0,
      abandonedAt: iso(c.abandoned_at),
      status: c.status,
      remindersSent: Number(c.reminders_sent) || 0
    })),
    apiKeys: (await q.all("SELECT * FROM api_keys ORDER BY created_at DESC")).map((k) => ({
      id: k.id,
      name: k.name,
      // Só o prefixo volta: o token completo aparece uma única vez, na criação.
      token: String(k.token_prefix) + "\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022",
      createdAt: iso(k.created_at),
      lastUsedAt: iso(k.last_used_at),
      revoked: Boolean(k.revoked)
    })),
    webhooks: (await q.all("SELECT * FROM webhooks ORDER BY created_at DESC")).map((w) => ({
      id: w.id,
      url: w.url,
      event: w.event,
      active: Boolean(w.active)
    })),
    users: await listaDeUsuarios(eu.id),
    // Categorias que o ERP mandou, com o estado da amarração.
    erpCategories: (await q.all("SELECT * FROM erp_categories ORDER BY name ASC")).map(erpCategoriaParaApi),
    productsWithoutCategory: await produtosSemCategoria(),
    /*
     * Os grupos de variação, com eixos, opções e variações.
     *
     * Vão no estado porque a tela de Produtos também precisa deles: sem saber
     * quem está agrupado, o painel mostraria "Pirâmide 15cm" como produto
     * solto na mesma lista em que a lojista acabou de agrupá-la.
     */
    productGroups: await carregarGrupos(),
    /** Produtos criados pelo ERP e retidos até a conferência de agrupamento. */
    productsPendingGroup: await produtosRetidos()
  });
}));
adminRoutes.put("/erp-categories/:code", h(async (req, res) => {
  await requireAdmin(req);
  const b = body(req);
  const categoria2 = b.category === null || b.category === void 0 ? null : bodyStr(b, "category", "", 100);
  const sub = b.subcategory === null || b.subcategory === void 0 ? null : bodyStr(b, "subcategory", "", 100);
  const { erro, liberados } = await amarrarCategoria(String(req.params.code ?? ""), categoria2, sub);
  if (erro !== "") fail(erro, 422, "invalid_link");
  jsonOk(res, {
    ok: true,
    // Quantos produtos entraram na vitrine por causa deste clique. A tela
    // mostra o número: é o resultado concreto de uma ação que, sem ele,
    // pareceria não ter feito nada.
    released: liberados,
    erpCategories: (await q.all("SELECT * FROM erp_categories ORDER BY name ASC")).map(erpCategoriaParaApi),
    productsWithoutCategory: await produtosSemCategoria()
  });
}));
adminRoutes.put("/product-groups/:id", h(async (req, res) => {
  await requireAdmin(req);
  const r = await gravarGrupo(String(req.params.id ?? ""), grupoDoCorpo(body(req)));
  if (r.erro !== "") fail(r.erro, 422, "invalid_group");
  jsonOk(res, { ok: true, id: r.id, ...await estadoDeVariacoes() });
}));
adminRoutes.post("/product-groups", h(async (req, res) => {
  await requireAdmin(req);
  const r = await gravarGrupo("", grupoDoCorpo(body(req)));
  if (r.erro !== "") fail(r.erro, 422, "invalid_group");
  jsonOk(res, { ok: true, id: r.id, ...await estadoDeVariacoes() }, 201);
}));
adminRoutes.delete("/product-groups/:id", h(async (req, res) => {
  await requireAdmin(req);
  const soltos = await apagarGrupo(String(req.params.id ?? ""));
  jsonOk(res, { ok: true, released: soltos, ...await estadoDeVariacoes() });
}));
function grupoDoCorpo(b) {
  return {
    name: bodyStr(b, "name", "", 255),
    description: bodyStr(b, "description", "", 2e3),
    longDescription: bodyStr(b, "longDescription", "", 2e4),
    image: bodyStr(b, "image", "", 500),
    category: bodyStr(b, "category", "", 100),
    subcategory: bodyStr(b, "subcategory", "", 100),
    tag: bodyStr(b, "tag", "", 40),
    highlight: bodyBool(b, "highlight", false),
    active: bodyBool(b, "active", true),
    axes: Array.isArray(b.axes) ? b.axes : [],
    variants: Array.isArray(b.variants) ? b.variants : []
  };
}
__name(grupoDoCorpo, "grupoDoCorpo");
async function estadoDeVariacoes() {
  return {
    productGroups: await carregarGrupos(),
    products: await fetchProducts({ onlyActive: false }),
    productsPendingGroup: await produtosRetidos()
  };
}
__name(estadoDeVariacoes, "estadoDeVariacoes");
async function produtosRetidos() {
  const r = await q.one("SELECT COUNT(*) AS n FROM products WHERE pending_group = 1");
  return Number(r?.n ?? 0);
}
__name(produtosRetidos, "produtosRetidos");
adminRoutes.post("/products/publicar", h(async (req, res) => {
  await requireAdmin(req);
  const b = body(req);
  const ids = Array.isArray(b.ids) ? [...new Set(b.ids.map((x) => String(x ?? "").trim()).filter((x) => x !== ""))] : [];
  if (ids.length === 0) fail("Selecione ao menos um produto.", 422, "invalid_batch");
  if (ids.length > LOTE_DE_CATEGORIA) {
    fail(`M\xE1ximo de ${LOTE_DE_CATEGORIA} produtos por vez.`, 422, "batch_too_large");
  }
  const liberados = await q.run(
    `UPDATE products SET pending_group = 0 WHERE id IN (${placeholders(ids.length)})`,
    ids
  );
  jsonOk(res, { ok: true, released: liberados, ...await estadoDeVariacoes() });
}));
adminRoutes.get("/erp-categories/parados", h(async (req, res) => {
  await requireAdmin(req);
  jsonOk(res, await detalheDeProdutosSemCategoria());
}));
adminRoutes.post("/erp-categories/:code/reaplicar", h(async (req, res) => {
  await requireAdmin(req);
  const { erro, liberados } = await reaplicarCodigo(String(req.params.code ?? ""));
  if (erro !== "") fail(erro, 422, "invalid_link");
  jsonOk(res, {
    ok: true,
    released: liberados,
    erpCategories: (await q.all("SELECT * FROM erp_categories ORDER BY name ASC")).map(erpCategoriaParaApi),
    productsWithoutCategory: await produtosSemCategoria()
  });
}));
adminRoutes.post("/erp-categories", h(async (req, res) => {
  await requireAdmin(req);
  const b = body(req);
  const r = await registrarCodigoOrfao(bodyStr(b, "code", "", 60), bodyStr(b, "name", "", 160));
  if (r.erro !== "") fail(r.erro, 422, "invalid_code");
  jsonOk(res, {
    ok: true,
    code: r.code,
    /** Quantos produtos passam a depender só da amarração deste código. */
    waiting: r.aguardando,
    erpCategories: (await q.all("SELECT * FROM erp_categories ORDER BY name ASC")).map(erpCategoriaParaApi),
    productsWithoutCategory: await produtosSemCategoria()
  });
}));
async function menuAtual() {
  const subs = /* @__PURE__ */ new Map();
  for (const sub of await q.all("SELECT * FROM subcategories ORDER BY position ASC, name ASC")) {
    const key = String(sub.parent_id);
    const entry = { id: String(sub.id), name: String(sub.name) };
    const list = subs.get(key);
    if (list) list.push(entry);
    else subs.set(key, [entry]);
  }
  return montarMenu(await q.all("SELECT * FROM categories ORDER BY position ASC, name ASC"), subs);
}
__name(menuAtual, "menuAtual");
adminRoutes.post("/erp-categories/:code/criar-destino", h(async (req, res) => {
  await requireAdmin(req);
  const r = await criarDestinoDoCodigo(String(req.params.code ?? ""));
  if (r.erro !== "") fail(r.erro, 422, "invalid_code");
  jsonOk(res, {
    ok: true,
    category: r.categoria,
    subcategory: r.subcategoria,
    dentroDe: r.dentroDe,
    released: r.liberados,
    menu: await menuAtual(),
    erpCategories: (await q.all("SELECT * FROM erp_categories ORDER BY name ASC")).map(erpCategoriaParaApi),
    productsWithoutCategory: await produtosSemCategoria()
  });
}));
adminRoutes.post("/erp-categories/:code/desfazer-destino", h(async (req, res) => {
  await requireAdmin(req);
  const r = await desfazerDestinoDoCodigo(String(req.params.code ?? ""));
  if (r.erro !== "") fail(r.erro, 422, "invalid_undo");
  jsonOk(res, {
    ok: true,
    apagou: r.apagou,
    menu: await menuAtual(),
    erpCategories: (await q.all("SELECT * FROM erp_categories ORDER BY name ASC")).map(erpCategoriaParaApi),
    productsWithoutCategory: await produtosSemCategoria()
  });
}));
adminRoutes.post("/erp-categories/espelhar", h(async (req, res) => {
  await requireAdmin(req);
  if (bodyBool(body(req), "confirmar", false) !== true) {
    fail("Confirme a substitui\xE7\xE3o para continuar.", 422, "confirmation_required");
  }
  const r = await espelharArvoreDoErp();
  jsonOk(res, { ok: true, ...r });
}));
function medidaDoCorpo(b, campo, atual) {
  const bruto = b[campo] === void 0 ? Number(atual ?? 0) : bodyFloat(b, campo, 0);
  if (!Number.isFinite(bruto) || bruto <= 0) return 0;
  return Math.min(DIMENSAO_MAX_CM, Math.round(bruto * 100) / 100);
}
__name(medidaDoCorpo, "medidaDoCorpo");
adminRoutes.post("/products", h(async (req, res) => {
  await requireAdmin(req);
  const b = body(req);
  const id = bodyStr(b, "id", "", 64) || rid("p-", 6);
  const atual = await q.one("SELECT * FROM products WHERE id = ?", [id]);
  const editados = Array.isArray(b.editedFields) ? new Set(b.editedFields.map((c) => String(c))) : null;
  if (editados !== null && atual !== null) {
    for (const campo of CAMPOS_TRAVAVEIS) {
      if (!editados.has(campo)) b[campo] = atual[colunaDoCampo(campo)];
    }
  }
  const name = bodyStr(b, "name", "", 255);
  if (name === "") fail("O produto precisa de um nome.", 422, "invalid_name");
  const price = bodyFloat(b, "price");
  if (price < 0) fail("Pre\xE7o n\xE3o pode ser negativo.", 422, "invalid_price");
  const image = bodyStr(b, "image", "", 500);
  if (image !== "" && !safeImageUrl(image)) fail("Endere\xE7o de imagem inv\xE1lido.", 422, "invalid_image");
  await q.run(
    `INSERT INTO products (
        id, sku, name, category, subcategory, category_label, description, long_description,
        price, old_price, stock, image, tag, weight_kg, weight, production_days,
        height_cm, width_cm, length_cm,
        ingredients, highlight, active
     ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
     ON DUPLICATE KEY UPDATE
        sku=VALUES(sku), name=VALUES(name), category=VALUES(category), subcategory=VALUES(subcategory),
        category_label=VALUES(category_label), description=VALUES(description),
        long_description=VALUES(long_description), price=VALUES(price), old_price=VALUES(old_price),
        stock=VALUES(stock), image=VALUES(image), tag=VALUES(tag), weight_kg=VALUES(weight_kg),
        weight=VALUES(weight), production_days=VALUES(production_days),
        height_cm=VALUES(height_cm), width_cm=VALUES(width_cm), length_cm=VALUES(length_cm),
        ingredients=VALUES(ingredients), highlight=VALUES(highlight), active=VALUES(active)`,
    [
      id,
      bodyStr(b, "sku", "", 64),
      name,
      bodyStr(b, "category", "", 64),
      bodyStr(b, "subcategory", "", 64) || null,
      bodyStr(b, "categoryLabel", "", 120),
      bodyStr(b, "description", "", 2e3),
      bodyStr(b, "longDescription", "", 2e4),
      price,
      bodyFloat(b, "oldPrice", 0) > 0 ? bodyFloat(b, "oldPrice") : null,
      // Saldo pode ter fração (o ERP trabalha assim); 3 casas, como a coluna.
      Math.max(0, Math.round(bodyFloat(b, "stock") * 1e3) / 1e3),
      image,
      bodyStr(b, "tag", "", 40) || null,
      // Peso em quilos, numérico — o que o frete usa.
      Math.max(0, Math.round(bodyFloat(b, "weight") * 1e3) / 1e3),
      // Rótulo de medida da vitrine, texto.
      bodyStr(b, "weightLabel", "", 120),
      /*
       * Dias úteis de fabricação. Sem o campo no corpo, mantém o que estava:
       * uma tela antiga do painel, aberta desde antes da atualização, salva o
       * produto sem conhecer o campo — e não pode zerar o prazo por isso.
       */
      b.productionDays === void 0 ? diasDeFabricacao(atual ?? void 0) : diasDeFabricacao({ production_days: Math.ceil(bodyFloat(b, "productionDays", 0)) }),
      // Caixa de envio, em cm. Mesma regra do prazo: tela antiga, que não
      // conhece o campo, não zera a medida que o ERP mandou.
      medidaDoCorpo(b, "height", atual?.height_cm),
      medidaDoCorpo(b, "width", atual?.width_cm),
      medidaDoCorpo(b, "length", atual?.length_cm),
      bodyStr(b, "ingredients", "", 2e3),
      bodyBool(b, "highlight") ? 1 : 0,
      // Sem `active` no corpo, mantém o estado atual: salvar uma edição de
      // produto excluído não pode trazê-lo de volta à vitrine.
      bodyBool(b, "active", atual === null || Boolean(atual.active)) ? 1 : 0
    ]
  );
  const travados = await travarCamposEditados(id, b, atual, q, editados);
  if (Array.isArray(b.images)) {
    const urls = b.images.map((u) => String(u ?? "").trim()).filter((u) => u !== "" && safeImageUrl(u)).slice(0, 12);
    await q.run("DELETE FROM product_images WHERE product_id = ?", [id]);
    for (const [i, url] of urls.entries()) {
      await q.run(
        "INSERT INTO product_images (product_id, url, position) VALUES (?,?,?)",
        [id, url.slice(0, 500), i]
      );
    }
  }
  const row = await q.one("SELECT * FROM products WHERE id = ?", [id]);
  const galeria = (await galeriasDe([id])).get(id);
  jsonOk(res, { product: productRowToApi(row, void 0, galeria), lockedFields: travados });
}));
adminRoutes.post("/products/categoria", h(async (req, res) => {
  await requireAdmin(req);
  const b = body(req);
  const ids = Array.isArray(b.ids) ? [...new Set(b.ids.map((x) => String(x ?? "").trim()).filter((x) => x !== ""))] : [];
  if (ids.length === 0) fail("Selecione ao menos um produto.", 422, "invalid_batch");
  if (ids.length > LOTE_DE_CATEGORIA) {
    fail(`M\xE1ximo de ${LOTE_DE_CATEGORIA} produtos por vez.`, 422, "batch_too_large");
  }
  const categoria2 = bodyStr(b, "category", "", 100);
  if (categoria2 === "") fail("Escolha a categoria de destino.", 422, "invalid_category");
  const cat = await q.one("SELECT id, name FROM categories WHERE id = ?", [categoria2]);
  if (cat === null) fail(`A loja n\xE3o tem a categoria "${categoria2}".`, 422, "invalid_category");
  const subPedida = bodyStr(b, "subcategory", "", 100);
  let sub = null;
  if (subPedida !== "") {
    sub = await q.one("SELECT id, name FROM subcategories WHERE parent_id = ? AND id = ?", [
      categoria2,
      subPedida
    ]);
    if (sub === null) {
      fail(`A categoria "${cat.name}" n\xE3o tem essa subcategoria.`, 422, "invalid_category");
    }
  }
  const alterados = await q.run(
    `UPDATE products
        SET category = ?, subcategory = ?, category_label = ?, pending_category_code = ''
      WHERE id IN (${placeholders(ids.length)})`,
    [categoria2, sub === null ? null : String(sub.id), String(sub?.name ?? cat.name), ...ids]
  );
  jsonOk(res, {
    ok: true,
    updated: alterados,
    /** Pedidos que não existiam: a tela avisa em vez de somar errado. */
    ignored: ids.length - alterados,
    // Inativo entra: a tela do painel lista os dois, e sumir com metade da
    // seleção depois de aplicar pareceria que a gravação falhou.
    products: await fetchProducts({ onlyActive: false })
  });
}));
var LOTE_DE_CATEGORIA = 2e3;
adminRoutes.post("/products/locks/liberar", h(async (req, res) => {
  await requireAdmin(req);
  const b = body(req);
  const todos = bodyBool(b, "all", false) === true;
  const ids = Array.isArray(b.ids) ? [...new Set(b.ids.map((x) => String(x ?? "").trim()).filter((x) => x !== ""))] : [];
  if (!todos && ids.length === 0) fail("Marque ao menos um produto.", 422, "no_products");
  if (ids.length > LOTE_DE_CATEGORIA) {
    fail(`Selecione at\xE9 ${LOTE_DE_CATEGORIA} produtos por vez.`, 422, "too_many");
  }
  let campos = null;
  if (Array.isArray(b.fields)) {
    campos = b.fields.map((x) => String(x ?? "").trim()).filter((x) => x !== "");
    const estranho = campos.find((c) => !CAMPOS_TRAVAVEIS.includes(c));
    if (estranho !== void 0) fail(`Campo desconhecido: ${estranho}.`, 422, "invalid_field");
    if (campos.length === 0) fail("Escolha ao menos um campo.", 422, "no_fields");
  }
  const released = await destravarEmMassa(todos ? null : ids, campos);
  jsonOk(res, {
    ok: true,
    released,
    products: await fetchProducts({ onlyActive: false })
  });
}));
adminRoutes.post("/products/locks/travar", h(async (req, res) => {
  await requireAdmin(req);
  const b = body(req);
  const ids = Array.isArray(b.ids) ? [...new Set(b.ids.map((x) => String(x ?? "").trim()).filter((x) => x !== ""))] : [];
  if (ids.length === 0) fail("Marque ao menos um produto.", 422, "no_products");
  if (ids.length > LOTE_DE_CATEGORIA) {
    fail(`Selecione at\xE9 ${LOTE_DE_CATEGORIA} produtos por vez.`, 422, "too_many");
  }
  const campos = Array.isArray(b.fields) ? b.fields.map((x) => String(x ?? "").trim()).filter((x) => x !== "") : [];
  if (campos.length === 0) fail("Escolha ao menos um campo.", 422, "no_fields");
  const estranho = campos.find((c) => !CAMPOS_TRAVAVEIS.includes(c));
  if (estranho !== void 0) fail(`Campo desconhecido: ${estranho}.`, 422, "invalid_field");
  const locked = await travarEmMassa(ids, campos);
  jsonOk(res, {
    ok: true,
    locked,
    products: await fetchProducts({ onlyActive: false })
  });
}));
adminRoutes.delete("/products/:id/locks", h(async (req, res) => {
  await requireAdmin(req);
  const pedidos = queryStr(req, "fields", "", 255).split(",").map((x) => x.trim()).filter((x) => x !== "");
  const restantes = await destravarCampos(
    String(req.params.id ?? ""),
    pedidos.length > 0 ? pedidos : null
  );
  jsonOk(res, { ok: true, lockedFields: restantes });
}));
adminRoutes.post("/midia", h(async (req, res) => {
  await requireAdmin(req);
  const dataUrl = typeof body(req).dataUrl === "string" ? String(body(req).dataUrl) : "";
  if (dataUrl === "") fail('Envie a imagem no campo "dataUrl".', 422, "missing_image");
  const r = await guardarImagem(dataUrl);
  if (r.erro !== "") fail(r.erro, 422, "invalid_image");
  jsonOk(res, { ok: true, url: r.url, bytes: r.bytes, reaproveitada: r.reaproveitada }, 201);
}));
adminRoutes.get("/midia/ausentes", h(async (req, res) => {
  await requireAdmin(req);
  const capas = await q.all("SELECT image AS url FROM products WHERE image <> ''");
  const galeria = await q.all("SELECT url FROM product_images WHERE url <> ''");
  jsonOk(res, conferirMidia([...capas, ...galeria].map((l) => String(l.url ?? ""))));
}));
adminRoutes.delete("/products/:id", h(async (req, res) => {
  await requireAdmin(req);
  const id = String(req.params.id ?? "");
  if (queryStr(req, "definitivo", "", 1) === "1") {
    const vendas = await q.one(
      `SELECT COUNT(*) AS n
         FROM order_items i
         JOIN orders o ON o.id = i.order_id
        WHERE i.product_id = ? AND o.status <> 'canceled'`,
      [id]
    );
    const n = Number(vendas?.n ?? 0);
    if (n > 0) {
      fail(
        `Este produto est\xE1 em ${n} pedido(s) que ainda valem e n\xE3o pode ser apagado. Cancele esses pedidos e tente de novo \u2014 ou deixe o produto fora da vitrine.`,
        409,
        "product_has_orders"
      );
    }
    await q.run("DELETE FROM products WHERE id = ?", [id]);
    jsonOk(res, { ok: true, apagado: true });
    return;
  }
  await q.run("UPDATE products SET active = 0 WHERE id = ?", [id]);
  jsonOk(res, { ok: true, apagado: false });
}));
adminRoutes.post("/categories", h(async (req, res) => {
  await requireAdmin(req);
  const nome = bodyStr(body(req), "name", "", 120).trim();
  if (nome === "") fail("Informe o nome da categoria.", 422, "invalid_name");
  const base3 = nome.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") || "categoria";
  let slug2 = base3;
  for (let n = 2; await q.one("SELECT id FROM categories WHERE id = ?", [slug2]); n++) {
    slug2 = `${base3}-${n}`;
  }
  const ultima = await q.one("SELECT MAX(position) AS p FROM categories");
  await q.run(
    `INSERT INTO categories (id, name, description, icon, featured, position, manual)
     VALUES (?,?,'','',0,?,1)`,
    [slug2, nome, (Number(ultima?.p) || 0) + 1]
  );
  jsonOk(res, { ok: true, id: slug2, name: nome }, 201);
}));
adminRoutes.delete("/categories/:id", h(async (req, res) => {
  await requireAdmin(req);
  const id = String(req.params.id ?? "");
  const r = await apagarCategoria(id);
  if (r.erro !== "") fail(r.erro, r.codigo === "not_found" ? 404 : 409, r.codigo);
  jsonOk(res, { ok: true });
}));
adminRoutes.delete("/categories/:id/subcategories/:sub", h(async (req, res) => {
  await requireAdmin(req);
  const r = await apagarSubcategoria(
    String(req.params.id ?? ""),
    String(req.params.sub ?? "")
  );
  if (r.erro !== "") fail(r.erro, r.codigo === "not_found" ? 404 : 409, r.codigo);
  jsonOk(res, { ok: true, name: r.apagou });
}));
adminRoutes.patch("/categories/:id/subcategories/:sub", h(async (req, res) => {
  await requireAdmin(req);
  const r = await renomearSubcategoria(
    String(req.params.id ?? ""),
    String(req.params.sub ?? ""),
    body(req).name
  );
  if (r.erro !== "") fail(r.erro, r.codigo === "not_found" ? 404 : 422, r.codigo);
  jsonOk(res, { ok: true, name: r.nome });
}));
adminRoutes.patch("/categories/:id", h(async (req, res) => {
  await requireAdmin(req);
  const id = String(req.params.id ?? "");
  const b = body(req);
  const campos = [];
  const valores = [];
  let renomeou = false;
  if (b.name !== void 0) {
    const r = await renomearCategoria(id, b.name);
    if (r.erro !== "") fail(r.erro, r.codigo === "not_found" ? 404 : 422, r.codigo);
    renomeou = true;
  }
  if (typeof b.image === "string") {
    campos.push("image = ?");
    valores.push(b.image.slice(0, 500));
  }
  if (typeof b.blurb === "string") {
    campos.push("blurb = ?");
    valores.push(b.blurb.slice(0, 160));
  }
  if (b.home !== void 0) {
    campos.push("home = ?");
    valores.push(bodyBool(b, "home") ? 1 : 0);
  }
  if (b.position !== void 0) {
    campos.push("position = ?");
    valores.push(bodyInt(b, "position", 0));
  }
  if (b.groupId !== void 0) {
    const grupo = bodyStr(b, "groupId", "", 100);
    if (grupo !== "") {
      if (grupo === id) fail("Uma categoria n\xE3o pode ficar dentro dela mesma.", 422, "invalid_group");
      const alvo = await q.one("SELECT id, group_id FROM categories WHERE id = ?", [grupo]);
      if (alvo === null) fail("Categoria geral n\xE3o encontrada.", 422, "invalid_group");
      if (String(alvo.group_id ?? "") !== "") {
        fail(
          "Essa categoria j\xE1 est\xE1 dentro de outra. Escolha uma categoria geral do primeiro n\xEDvel.",
          422,
          "invalid_group"
        );
      }
      const temMembros = await q.one(
        "SELECT COUNT(*) AS n FROM categories WHERE group_id = ?",
        [id]
      );
      if (Number(temMembros?.n ?? 0) > 0) {
        fail(
          "Esta categoria j\xE1 agrupa outras. Tire as de dentro antes de mov\xEA-la.",
          422,
          "group_has_members"
        );
      }
    }
    campos.push("group_id = ?");
    valores.push(grupo === "" ? null : grupo);
  }
  if (campos.length === 0 && !renomeou) fail("Nada a alterar.", 422, "no_fields");
  if (campos.length > 0) {
    const mudou = await q.run(
      `UPDATE categories SET ${campos.join(", ")} WHERE id = ?`,
      [...valores, id]
    );
    if (mudou === 0 && !renomeou) fail("Categoria n\xE3o encontrada.", 404, "not_found");
  }
  const linhas = await q.all("SELECT * FROM categories ORDER BY position ASC, name ASC");
  jsonOk(res, {
    categories: linhas.map((c) => ({
      id: String(c.id),
      name: String(c.name),
      image: String(c.image ?? ""),
      blurb: String(c.blurb ?? ""),
      home: Boolean(c.home),
      position: Number(c.position) || 0
    }))
  });
}));
adminRoutes.patch("/orders/:id", h(async (req, res) => {
  await requireAdmin(req);
  const status = bodyStr(body(req), "status", "", 20);
  if (!STATUS_PEDIDO.includes(status)) fail("Status inv\xE1lido.", 422, "invalid_status");
  const t = transicaoDeStatus(status, bodyStr(body(req), "cancelReason", "", 200), "store");
  const mudou = await q.run(
    `UPDATE orders SET ${t.sql} WHERE id = ?`,
    [...t.params, req.params.id]
  );
  if (mudou === 0) fail("Pedido n\xE3o encontrado.", 404, "not_found");
  fireWebhooks("order.status_changed", { orderId: req.params.id, status });
  jsonOk(res, { ok: true });
}));
adminRoutes.delete("/orders/:id", h(async (req, res) => {
  await requireAdmin(req);
  const id = String(req.params.id ?? "");
  const pedido = await q.one(
    "SELECT id, status, paid_at, payment_ref FROM orders WHERE id = ?",
    [id]
  );
  if (!pedido) fail("Pedido n\xE3o encontrado.", 404, "not_found");
  const status = String(pedido.status ?? "");
  const pago = pedido.paid_at !== null && pedido.paid_at !== void 0;
  if (pago || ["paid", "shipped", "delivered"].includes(status)) {
    fail(
      "Este pedido foi pago e n\xE3o pode ser apagado \u2014 \xE9 o registro de dinheiro que entrou. Se ele n\xE3o deve mais valer, marque como cancelado.",
      409,
      "order_is_paid"
    );
  }
  const temCobrancaAberta = pedido.payment_ref !== null && String(pedido.payment_ref ?? "") !== "" && status !== "canceled";
  if (temCobrancaAberta) {
    fail(
      "Este pedido tem uma cobran\xE7a em aberto. Se algu\xE9m pagar depois de ele sumir, o dinheiro entra sem pedido correspondente. Marque como cancelado primeiro e apague em seguida.",
      409,
      "order_has_open_charge"
    );
  }
  await q.run("DELETE FROM orders WHERE id = ?", [id]);
  jsonOk(res, { ok: true, apagado: true });
}));
adminRoutes.post("/coupons", h(async (req, res) => {
  await requireAdmin(req);
  const b = body(req);
  const code = bodyStr(b, "code", "", 40).toUpperCase();
  if (code === "") fail("Informe o c\xF3digo do cupom.", 422, "invalid_code");
  const type = bodyStr(b, "type", "percent", 10);
  if (!["percent", "fixed"].includes(type)) fail("Tipo de cupom inv\xE1lido.", 422, "invalid_type");
  const value = bodyFloat(b, "value");
  if (value <= 0 || type === "percent" && value > 100) {
    fail("Valor de desconto inv\xE1lido.", 422, "invalid_value");
  }
  const id = bodyStr(b, "id", "", 40) || rid("c-", 5);
  await q.run(
    `INSERT INTO coupons (id, code, type, value, active, min_order, expires_at, max_uses)
     VALUES (?,?,?,?,?,?,?,?)
     ON DUPLICATE KEY UPDATE code=VALUES(code), type=VALUES(type), value=VALUES(value),
        active=VALUES(active), min_order=VALUES(min_order), expires_at=VALUES(expires_at),
        max_uses=VALUES(max_uses)`,
    [
      id,
      code,
      type,
      value,
      bodyBool(b, "active", true) ? 1 : 0,
      b.minOrder !== void 0 && b.minOrder !== null && Number.isFinite(Number(b.minOrder)) ? Number(b.minOrder) : null,
      bodyStr(b, "expiresAt", "", 10) || null,
      bodyInt(b, "maxUses", 0) > 0 ? bodyInt(b, "maxUses") : null
    ]
  );
  jsonOk(res, { ok: true, id });
}));
adminRoutes.delete("/coupons/:id", h(async (req, res) => {
  await requireAdmin(req);
  await q.run("DELETE FROM coupons WHERE id = ?", [req.params.id]);
  jsonOk(res, { ok: true });
}));
adminRoutes.put("/banners", h(async (req, res) => {
  await requireAdmin(req);
  jsonOk(res, { banners: await salvarBanners(body(req)) });
}));
var CONFIGURAVEIS = {
  settings: DEFAULT_SETTINGS,
  shipping: DEFAULT_SHIPPING,
  recovery: DEFAULT_RECOVERY
};
for (const key of Object.keys(CONFIGURAVEIS)) {
  adminRoutes.put(`/${key}`, h(async (req, res) => {
    await requireAdmin(req);
    const def = CONFIGURAVEIS[key];
    await configSet(key, configMerge(await configGet(key, def), body(req)));
    jsonOk(res, { [key]: await configGet(key, def) });
  }));
}
adminRoutes.put("/integrations/:id", h(async (req, res) => {
  await requireAdmin(req);
  const id = req.params.id;
  if (!INTEGRATION_IDS.includes(id)) {
    fail("Integra\xE7\xE3o desconhecida.", 404, "not_found");
  }
  const b = body(req);
  const current = await integrationSecrets(id);
  const incoming = b.fields !== null && typeof b.fields === "object" && !Array.isArray(b.fields) ? b.fields : {};
  for (const [k, raw] of Object.entries(incoming)) {
    if (raw === null || raw === void 0 || typeof raw === "object") continue;
    const v = String(raw).trim();
    if (v === "" && INTEGRATION_SECRET_FIELDS.includes(k)) continue;
    current[k] = v.slice(0, 2e3);
  }
  await q.run(
    `INSERT INTO integrations (id, enabled, fields_enc) VALUES (?,?,?)
     ON DUPLICATE KEY UPDATE enabled = VALUES(enabled), fields_enc = VALUES(fields_enc)`,
    [id, bodyBool(b, "enabled") ? 1 : 0, encryptPayload(current)]
  );
  const row = await q.one("SELECT * FROM integrations WHERE id = ?", [id]);
  jsonOk(res, { integration: integrationToApi(row) });
}));
adminRoutes.post("/integrations/:id/test", h(async (req, res) => {
  await requireAdmin(req);
  const id = req.params.id;
  if (!INTEGRATION_IDS.includes(id)) {
    fail("Integra\xE7\xE3o desconhecida.", 404, "not_found");
  }
  const result = await providerTest(id, await integrationSecrets(id));
  await q.run(
    `INSERT INTO integrations (id, last_status, last_checked_at) VALUES (?,?,NOW())
     ON DUPLICATE KEY UPDATE last_status = VALUES(last_status), last_checked_at = NOW()`,
    [id, result.ok ? "connected" : "error"]
  );
  jsonOk(res, result);
}));
adminRoutes.get("/melhorenvio/servicos", h(async (req, res) => {
  await requireAdmin(req);
  const { credsFrom: credsFrom4, amostraDeServicos: amostraDeServicos3, servicosSelecionados: servicosSelecionados3 } = await Promise.resolve().then(() => (init_melhorenvio(), melhorenvio_exports));
  const creds = credsFrom4(await integrationSecrets("melhorenvio"));
  if (creds.token === "") {
    jsonOk(res, { opcoes: [], selecionados: [], erro: "Cadastre o token do Melhor Envio e salve." });
    return;
  }
  if (creds.originCep.length !== 8) {
    jsonOk(res, {
      opcoes: [],
      selecionados: [],
      erro: "Preencha o CEP de origem e salve: sem ele o Melhor Envio n\xE3o cota nada."
    });
    return;
  }
  const { opcoes, erro } = await amostraDeServicos3(creds);
  jsonOk(res, { opcoes, selecionados: servicosSelecionados3(creds), erro });
}));
adminRoutes.get("/envia/servicos", h(async (req, res) => {
  await requireAdmin(req);
  const { credsFrom: credsFrom4, amostraDeServicos: amostraDeServicos3, servicosSelecionados: servicosSelecionados3, problemaNasCredenciais: problemaNasCredenciais2 } = await Promise.resolve().then(() => (init_envia(), envia_exports));
  const creds = credsFrom4(await integrationSecrets("envia"));
  const falta = problemaNasCredenciais2(creds);
  if (falta !== "") {
    jsonOk(res, { opcoes: [], selecionados: [], erro: falta });
    return;
  }
  const { opcoes, erro } = await amostraDeServicos3(creds);
  jsonOk(res, { opcoes, selecionados: servicosSelecionados3(creds), erro });
}));
adminRoutes.post("/whatsapp/test", h(async (req, res) => {
  await requireAdmin(req);
  const phone = digits(bodyStr(body(req), "phone", "", 20));
  if (phone.length < 10) fail("Informe o n\xFAmero com DDI e DDD.", 422, "invalid_phone");
  jsonOk(res, await providerSendWhatsapp(phone, "Mensagem de teste \u2014 Qu\xE9ops Pir\xE2mides \u2705"));
}));
adminRoutes.put("/orders/:id/tracking", h(async (req, res) => {
  await requireAdmin(req);
  const code = bodyStr(body(req), "trackingCode", "", 40).trim().toUpperCase().replace(/\s/g, "");
  if (code !== "" && !/^[A-Z]{2}\d{9}[A-Z]{2}$/.test(code)) {
    fail("C\xF3digo de rastreio inv\xE1lido (formato AA123456789BR).", 422, "invalid_tracking");
  }
  const existe = await q.one("SELECT id FROM orders WHERE id = ?", [req.params.id]);
  if (!existe) fail("Pedido n\xE3o encontrado.", 404, "not_found");
  await q.run(
    "UPDATE orders SET tracking_code = ?, tracking_status = '', tracking_at = NULL WHERE id = ?",
    [code, req.params.id]
  );
  jsonOk(res, { trackingCode: code });
}));
adminRoutes.post("/orders/:id/etiqueta", h(async (req, res) => {
  await requireAdmin(req);
  const pedido = await q.one("SELECT * FROM orders WHERE id = ?", [req.params.id]);
  if (pedido === null) fail("Pedido n\xE3o encontrado.", 404, "not_found");
  if (String(pedido.shipment_ref ?? "") !== "") {
    fail(
      "Este pedido j\xE1 tem etiqueta emitida. Para reimprimir, use o link que est\xE1 no pedido \u2014 emitir de novo pagaria o frete uma segunda vez.",
      409,
      "label_exists"
    );
  }
  if (!pedido.paid_at) {
    fail(
      "O pedido ainda n\xE3o foi pago. Emitir a etiqueta agora paga o frete de uma venda que pode n\xE3o se confirmar.",
      409,
      "order_not_paid"
    );
  }
  const servico = String(pedido.shipping_service_code ?? "");
  const transportadora = String(pedido.shipping_carrier ?? "");
  if (servico === "" || transportadora === "") {
    fail(
      "Este pedido n\xE3o tem transportadora e servi\xE7o gravados \u2014 o frete dele n\xE3o saiu de uma cota\xE7\xE3o da Envia.",
      422,
      "invalid_shipping"
    );
  }
  const itens = await q.all(
    "SELECT product_id, quantity, unit_price FROM order_items WHERE order_id = ?",
    [req.params.id]
  );
  const pesos = /* @__PURE__ */ new Map();
  for (const linha of await q.all(
    `SELECT id, weight_kg FROM products WHERE id IN (${placeholders(Math.max(1, itens.length))})`,
    itens.length > 0 ? itens.map((i) => i.product_id) : [""]
  )) {
    pesos.set(String(linha.id), Number(linha.weight_kg) || 0);
  }
  const { credsFrom: enviaCreds, gerarEtiqueta: gerarEtiqueta2 } = await Promise.resolve().then(() => (init_envia(), envia_exports));
  const r = await gerarEtiqueta2(
    enviaCreds(await integrationSecrets("envia")),
    `${transportadora.toLowerCase()}|${servico.toLowerCase()}`,
    {
      name: String(pedido.ship_recipient ?? "") || String(pedido.customer_name ?? ""),
      phone: String(pedido.ship_phone ?? "") || String(pedido.customer_phone ?? ""),
      street: String(pedido.ship_street ?? ""),
      number: String(pedido.ship_number ?? ""),
      district: String(pedido.ship_neighborhood ?? ""),
      city: String(pedido.ship_city ?? ""),
      state: String(pedido.ship_state ?? ""),
      cep: String(pedido.ship_cep ?? "")
    },
    itens.map((i) => ({
      id: String(i.product_id),
      // O peso do produto está em QUILOS na coluna; a cotação trabalha em gramas.
      pesoGramas: Math.round((pesos.get(String(i.product_id)) ?? 0) * 1e3),
      precoUnitario: Number(i.unit_price) || 0,
      quantidade: Number(i.quantity) || 1
    }))
  );
  if (r.erro !== "") fail(r.erro, 422, "label_failed");
  try {
    await q.run(
      `UPDATE orders
          SET shipment_ref = ?, label_provider = 'envia', label_url = ?,
              tracking_code = CASE WHEN ? <> '' THEN ? ELSE tracking_code END,
              tracking_url = CASE WHEN ? <> '' THEN ? ELSE tracking_url END
        WHERE id = ?`,
      [
        r.envioId,
        r.etiquetaUrl,
        r.rastreio,
        r.rastreio,
        r.rastreioUrl,
        r.rastreioUrl,
        req.params.id
      ]
    );
  } catch (e) {
    console.error(
      `[queops] ETIQUETA EMITIDA E N\xC3O GRAVADA \u2014 pedido ${String(req.params.id)}, envio ${r.envioId}, rastreio ${r.rastreio}, etiqueta ${r.etiquetaUrl}`,
      e
    );
    throw e;
  }
  jsonOk(res, {
    ok: true,
    labelUrl: r.etiquetaUrl,
    trackingCode: r.rastreio,
    trackingUrl: r.rastreioUrl,
    shipmentRef: r.envioId,
    price: r.preco
  });
}));
adminRoutes.delete("/orders/:id/etiqueta", h(async (req, res) => {
  await requireAdmin(req);
  const pedido = await q.one("SELECT shipment_ref FROM orders WHERE id = ?", [req.params.id]);
  if (pedido === null) fail("Pedido n\xE3o encontrado.", 404, "not_found");
  const { credsFrom: enviaCreds, cancelarEnvio: cancelarEnvio2 } = await Promise.resolve().then(() => (init_envia(), envia_exports));
  const r = await cancelarEnvio2(
    enviaCreds(await integrationSecrets("envia")),
    String(pedido.shipment_ref ?? "")
  );
  if (!r.ok) fail(r.erro, 422, "cancel_failed");
  await q.run(
    `UPDATE orders SET shipment_ref = '', label_provider = '', label_url = '' WHERE id = ?`,
    [req.params.id]
  );
  jsonOk(res, { ok: true });
}));
adminRoutes.get("/orders/:id/tracking", h(async (req, res) => {
  await requireAdmin(req);
  const row = await q.one(
    "SELECT tracking_code, label_provider FROM orders WHERE id = ?",
    [req.params.id]
  );
  if (!row) fail("Pedido n\xE3o encontrado.", 404, "not_found");
  const code = String(row.tracking_code ?? "");
  if (code === "") jsonOk(res, { trackingCode: "", eventos: [], erro: "Pedido sem c\xF3digo de rastreio." });
  const porEnvia = String(row.label_provider ?? "") === "envia";
  const { eventos, erro } = porEnvia ? await (async () => {
    const { credsFrom: ec, rastrear: re } = await Promise.resolve().then(() => (init_envia(), envia_exports));
    return await re(ec(await integrationSecrets("envia")), code);
  })() : await (async () => {
    const { credsFrom: credsFrom4, rastrear: rastrear3 } = await Promise.resolve().then(() => (init_correios(), correios_exports));
    return await rastrear3(credsFrom4(await integrationSecrets("correios")), code);
  })();
  if (erro === "" && eventos.length > 0) {
    await q.run(
      "UPDATE orders SET tracking_status = ?, tracking_at = NOW() WHERE id = ?",
      [eventos[0].descricao.slice(0, 190), req.params.id]
    );
  }
  jsonOk(res, { trackingCode: code, eventos, erro });
}));
adminRoutes.patch("/carts/:id", h(async (req, res) => {
  await requireAdmin(req);
  const status = bodyStr(body(req), "status", "", 20);
  if (!["open", "recovered", "discarded"].includes(status)) fail("Status inv\xE1lido.", 422, "invalid_status");
  await q.run("UPDATE abandoned_carts SET status = ? WHERE id = ?", [status, req.params.id]);
  jsonOk(res, { ok: true });
}));
adminRoutes.post("/carts/:id/remind", h(async (req, res) => {
  await requireAdmin(req);
  const cart = await q.one("SELECT * FROM abandoned_carts WHERE id = ?", [req.params.id]);
  if (cart === null) fail("Carrinho n\xE3o encontrado.", 404, "not_found");
  const rec = await getRecovery();
  const msg = String(rec.message).replaceAll("{nome}", String(cart.customer_name || "tudo bem?")).replaceAll("{valor}", "R$ " + brl(Number(cart.total) || 0)).replaceAll("{cupom}", String(rec.couponCode ?? "")) + config.appUrl;
  const result = await providerSendWhatsapp(String(cart.customer_phone ?? ""), msg);
  if (result.ok) {
    await q.run("UPDATE abandoned_carts SET reminders_sent = reminders_sent + 1 WHERE id = ?", [req.params.id]);
  }
  jsonOk(res, result);
}));
adminRoutes.post("/api-keys", h(async (req, res) => {
  await requireAdmin(req);
  const name = bodyStr(body(req), "name", "Nova chave", 120);
  const token = "qp_live_" + (0, import_node_crypto5.randomBytes)(20).toString("hex");
  const id = rid("k-", 6);
  await q.run("INSERT INTO api_keys (id, name, token_prefix, token_hash) VALUES (?,?,?,?)", [
    id,
    name,
    token.slice(0, 16),
    await hashApiToken(token)
  ]);
  jsonOk(res, { id, name, token }, 201);
}));
adminRoutes.patch("/api-keys/:id", h(async (req, res) => {
  await requireAdmin(req);
  await q.run("UPDATE api_keys SET revoked = 1 WHERE id = ?", [req.params.id]);
  jsonOk(res, { ok: true });
}));
adminRoutes.delete("/api-keys/:id", h(async (req, res) => {
  await requireAdmin(req);
  await q.run("DELETE FROM api_keys WHERE id = ?", [req.params.id]);
  jsonOk(res, { ok: true });
}));
adminRoutes.post("/webhooks", h(async (req, res) => {
  await requireAdmin(req);
  const b = body(req);
  const url = bodyStr(b, "url", "", 500);
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    fail("Informe uma URL http(s) v\xE1lida.", 422, "invalid_url");
  }
  if (!["http:", "https:"].includes(parsed.protocol)) {
    fail("Informe uma URL http(s) v\xE1lida.", 422, "invalid_url");
  }
  if (await isInternalHost(parsed.hostname)) {
    fail("N\xE3o \xE9 poss\xEDvel apontar um webhook para um endere\xE7o interno.", 422, "internal_url");
  }
  const id = rid("wh-", 6);
  await q.run("INSERT INTO webhooks (id, url, event, active) VALUES (?,?,?,1)", [
    id,
    url,
    bodyStr(b, "event", "order.created", 60)
  ]);
  jsonOk(res, { ok: true, id }, 201);
}));
adminRoutes.delete("/webhooks/:id", h(async (req, res) => {
  await requireAdmin(req);
  await q.run("DELETE FROM webhooks WHERE id = ?", [req.params.id]);
  jsonOk(res, { ok: true });
}));
function usuarioParaApi(r, euId) {
  return {
    id: String(r.id),
    name: String(r.name),
    email: String(r.email),
    active: Boolean(r.active),
    lastLoginAt: iso(r.last_login_at),
    createdAt: iso(r.created_at),
    // Quem é você na lista. A tela usa isso para não oferecer botão que a rota
    // vai recusar (desativar a si mesmo) — o servidor recusa de todo jeito.
    isYou: Number(r.id) === euId
  };
}
__name(usuarioParaApi, "usuarioParaApi");
async function listaDeUsuarios(euId) {
  const rows = await q.all(
    `SELECT id, name, email, active, last_login_at, created_at
       FROM admin_users ORDER BY active DESC, name ASC`
  );
  return rows.map((r) => usuarioParaApi(r, euId));
}
__name(listaDeUsuarios, "listaDeUsuarios");
adminRoutes.get("/users", h(async (req, res) => {
  const eu = await requireAdmin(req);
  jsonOk(res, { users: await listaDeUsuarios(eu.id) });
}));
adminRoutes.post("/users", h(async (req, res) => {
  const eu = await requireAdmin(req);
  const b = body(req);
  const nome = nomeValido(bodyStr(b, "name", "", 160));
  if (nome === "") fail("Informe o nome da pessoa (pelo menos 2 letras).", 422, "invalid_name");
  const email = normalizarEmail(bodyStr(b, "email", "", 190));
  if (!emailValido(email)) fail("Informe um e-mail v\xE1lido.", 422, "invalid_email");
  const senha = typeof b.password === "string" ? b.password : "";
  const problema = problemaNaSenha(senha, email);
  if (problema !== "") fail(problema, 422, "invalid_password");
  const jaExiste = await q.one("SELECT id, active FROM admin_users WHERE email = ?", [email]);
  if (jaExiste !== null) {
    fail(
      Boolean(jaExiste.active) ? "J\xE1 existe um usu\xE1rio com este e-mail." : "J\xE1 existe um usu\xE1rio com este e-mail, desativado. Reative-o em vez de criar outro.",
      409,
      "email_taken"
    );
  }
  await q.run(
    "INSERT INTO admin_users (name, email, password_hash, role, active) VALUES (?,?,?,?,1)",
    [nome, email, await hashPassword(senha), "admin"]
  );
  const criado = await q.one("SELECT id FROM admin_users WHERE email = ?", [email]);
  jsonOk(res, {
    ok: true,
    id: String(criado?.id ?? ""),
    users: await listaDeUsuarios(eu.id)
  }, 201);
}));
adminRoutes.patch("/users/:id", h(async (req, res) => {
  const eu = await requireAdmin(req);
  const alvoId = Number(req.params.id);
  if (!Number.isInteger(alvoId) || alvoId <= 0) fail("Usu\xE1rio n\xE3o encontrado.", 404, "not_found");
  const alvo = await q.one("SELECT * FROM admin_users WHERE id = ?", [alvoId]);
  if (alvo === null) fail("Usu\xE1rio n\xE3o encontrado.", 404, "not_found");
  const b = body(req);
  const campos = [];
  const valores = [];
  if (b.name !== void 0) {
    const nome = nomeValido(bodyStr(b, "name", "", 160));
    if (nome === "") fail("Informe o nome da pessoa (pelo menos 2 letras).", 422, "invalid_name");
    campos.push("name = ?");
    valores.push(nome);
  }
  if (b.email !== void 0) {
    const email = normalizarEmail(bodyStr(b, "email", "", 190));
    if (!emailValido(email)) fail("Informe um e-mail v\xE1lido.", 422, "invalid_email");
    const outro = await q.one("SELECT id FROM admin_users WHERE email = ? AND id <> ?", [email, alvoId]);
    if (outro !== null) fail("J\xE1 existe um usu\xE1rio com este e-mail.", 409, "email_taken");
    campos.push("email = ?");
    valores.push(email);
  }
  if (b.password !== void 0) {
    if (alvoId === eu.id) {
      fail(
        'Para trocar a sua pr\xF3pria senha, informe a senha atual (use "Trocar minha senha").',
        422,
        "own_password"
      );
    }
    const senha = typeof b.password === "string" ? b.password : "";
    const problema = problemaNaSenha(senha, String(alvo.email));
    if (problema !== "") fail(problema, 422, "invalid_password");
    campos.push("password_hash = ?");
    valores.push(await hashPassword(senha));
  }
  if (b.active !== void 0) {
    const ativar = bodyBool(b, "active", true);
    if (!ativar) {
      const n = await q.one("SELECT COUNT(*) AS n FROM admin_users WHERE active = 1");
      const motivo = motivoParaNaoDesativar({
        alvoId,
        atorId: eu.id,
        ativasAgora: Number(n?.n ?? 0)
      });
      if (motivo !== "") fail(motivo, 422, "would_lock_out");
    }
    campos.push("active = ?");
    valores.push(ativar ? 1 : 0);
  }
  if (campos.length === 0) fail("Nada para alterar.", 422, "nothing_to_update");
  valores.push(alvoId);
  await q.run(`UPDATE admin_users SET ${campos.join(", ")} WHERE id = ?`, valores);
  jsonOk(res, { ok: true, users: await listaDeUsuarios(eu.id) });
}));
adminRoutes.put("/me/password", h(async (req, res) => {
  const eu = await requireAdmin(req);
  const b = body(req);
  const atual = typeof b.currentPassword === "string" ? b.currentPassword : "";
  const nova = typeof b.newPassword === "string" ? b.newPassword : "";
  const row = await q.one("SELECT password_hash FROM admin_users WHERE id = ?", [eu.id]);
  if (row === null) fail("Sess\xE3o inv\xE1lida. Entre de novo.", 401, "unauthenticated");
  await assertLoginAllowed(req, "admin", eu.email);
  const confere = await verifyPassword(atual, String(row.password_hash));
  await recordLoginAttempt(req, "admin", eu.email, confere);
  if (!confere) fail("A senha atual est\xE1 incorreta.", 401, "invalid_credentials");
  const problema = problemaNaSenha(nova, eu.email);
  if (problema !== "") fail(problema, 422, "invalid_password");
  if (atual === nova) fail("A nova senha \xE9 igual \xE0 atual.", 422, "same_password");
  await q.run("UPDATE admin_users SET password_hash = ? WHERE id = ?", [await hashPassword(nova), eu.id]);
  jsonOk(res, { ok: true });
}));
function safeImageUrl(url) {
  if (/^data:image\/(png|jpe?g|gif|webp|avif|bmp|x-icon);base64,/i.test(url)) return true;
  if (/^\/[^/]/.test(url)) return true;
  if (!/^https?:\/\//i.test(url)) return false;
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
}
__name(safeImageUrl, "safeImageUrl");

// server/src/routes/public.ts
var import_express3 = require("express");
init_db();
init_errors();
init_config();
init_http();

// server/src/payments/mercadopago.ts
var import_mercadopago = require("mercadopago");
init_errors();
init_store();
init_db();
var PROVEDOR = "mercadopago";
async function credenciais(exec = q) {
  const f = await integrationSecrets(PROVEDOR, exec);
  const texto2 = /* @__PURE__ */ __name((k) => {
    const v = f[k];
    return v === null || v === void 0 || typeof v === "object" ? "" : String(v).trim();
  }, "texto");
  const accessToken = texto2("accessToken");
  if (accessToken === "") return null;
  return {
    publicKey: texto2("publicKey"),
    accessToken,
    webhookSecret: texto2("webhookSecret")
  };
}
__name(credenciais, "credenciais");
async function habilitado(exec = q) {
  const row = await exec.one("SELECT enabled FROM integrations WHERE id = ?", [PROVEDOR]);
  if (!row?.enabled) return false;
  return await credenciais(exec) !== null;
}
__name(habilitado, "habilitado");
function cliente(cred) {
  return new import_mercadopago.Order(
    new import_mercadopago.MercadoPagoConfig({
      accessToken: cred.accessToken,
      options: { timeout: 15e3 }
    })
  );
}
__name(cliente, "cliente");
function ambiente(cred) {
  return cred.accessToken.startsWith("TEST-") ? "teste" : "producao";
}
__name(ambiente, "ambiente");
function traduzirStatus(status, detalhe) {
  const s = String(status ?? "").toLowerCase();
  const d = String(detalhe ?? "").toLowerCase();
  if (s === "processed" || s === "approved" || d === "accredited") return "aprovado";
  if (s === "action_required" || s === "pending" || s === "in_process" || s === "authorized" || s === "created" || d === "waiting_transfer" || d === "pending_capture") {
    return "aguardando";
  }
  return "recusado";
}
__name(traduzirStatus, "traduzirStatus");
function motivoRecusa(detalhe) {
  const mapa = {
    cc_rejected_bad_filled_card_number: "Confira o n\xFAmero do cart\xE3o.",
    cc_rejected_bad_filled_date: "Confira a data de validade do cart\xE3o.",
    cc_rejected_bad_filled_security_code: "Confira o c\xF3digo de seguran\xE7a (CVV).",
    cc_rejected_bad_filled_other: "Confira os dados do cart\xE3o.",
    cc_rejected_insufficient_amount: "O cart\xE3o n\xE3o tem limite suficiente para esta compra.",
    cc_rejected_high_risk: "O pagamento foi recusado pelo banco. Tente outro cart\xE3o ou pague com Pix.",
    cc_rejected_max_attempts: "Muitas tentativas com este cart\xE3o. Tente outro ou pague com Pix.",
    cc_rejected_call_for_authorize: "Ligue para o seu banco e autorize o valor desta compra.",
    cc_rejected_card_disabled: "O cart\xE3o est\xE1 desativado. Fale com o seu banco.",
    cc_rejected_duplicated_payment: "Este pagamento j\xE1 foi feito. Confira antes de tentar de novo.",
    cc_rejected_card_error: "N\xE3o foi poss\xEDvel processar o cart\xE3o. Tente novamente.",
    cc_rejected_blacklist: "O pagamento n\xE3o foi autorizado. Tente outro cart\xE3o ou pague com Pix.",
    cc_rejected_invalid_installments: "O cart\xE3o n\xE3o aceita esse n\xFAmero de parcelas.",
    rejected_by_bank: "O banco recusou a compra. Tente outro cart\xE3o ou pague com Pix.",
    expired: "O prazo para pagamento expirou."
  };
  return mapa[String(detalhe ?? "").toLowerCase()] ?? "O pagamento n\xE3o foi aprovado. Tente outro cart\xE3o ou pague com Pix.";
}
__name(motivoRecusa, "motivoRecusa");
function valor(n) {
  return (Math.round(n * 100) / 100).toFixed(2);
}
__name(valor, "valor");
function chaveIdempotencia(orderId, tentativa) {
  return `queops-${orderId}-${tentativa}`;
}
__name(chaveIdempotencia, "chaveIdempotencia");
function primeiroPagamento(resposta) {
  const transacoes = resposta?.transactions?.payments;
  return Array.isArray(transacoes) && transacoes.length > 0 ? transacoes[0] : null;
}
__name(primeiroPagamento, "primeiroPagamento");
function lerPix(pagamento) {
  const metodo = pagamento?.payment_method ?? {};
  const copiaECola = String(metodo.qr_code ?? "");
  const qrCodeBase64 = String(metodo.qr_code_base64 ?? "");
  if (copiaECola === "" && qrCodeBase64 === "") return void 0;
  return {
    copiaECola,
    qrCodeBase64,
    expiraEm: pagamento?.expiration_time ? String(pagamento.expiration_time) : null
  };
}
__name(lerPix, "lerPix");
async function cobrar(dados, cred, tentativa = 0) {
  const pagamento = { amount: valor(dados.total) };
  if (dados.metodo === "card") {
    pagamento.payment_method = {
      id: dados.paymentMethodId,
      type: "credit_card",
      token: dados.token,
      installments: dados.parcelas,
      // Aparece na fatura do cliente. Cartão com nome irreconhecível vira
      // contestação — e contestação custa mais caro que a venda.
      statement_descriptor: "QUEOPS"
    };
  } else {
    pagamento.payment_method = { id: "pix", type: "bank_transfer" };
    pagamento.expiration_time = `PT${dados.expiraEmMinutos}M`;
  }
  const corpo = {
    type: "online",
    processing_mode: "automatic",
    total_amount: valor(dados.total),
    external_reference: dados.orderId,
    description: dados.descricao,
    payer: {
      email: dados.pagador.email,
      first_name: dados.pagador.nome,
      last_name: dados.pagador.sobrenome,
      identification: { type: "CPF", number: dados.pagador.cpf }
    },
    transactions: { payments: [pagamento] },
    config: { online: { callback_url: dados.webhookUrl } }
  };
  let resposta;
  try {
    resposta = await cliente(cred).create({
      body: corpo,
      requestOptions: { idempotencyKey: chaveIdempotencia(dados.orderId, tentativa) }
    });
  } catch (e) {
    const err = e;
    console.error("[queops] falha ao cobrar no Mercado Pago:", err.status ?? "", err.message ?? e);
    fail(
      "N\xE3o conseguimos falar com o meio de pagamento. Nada foi cobrado \u2014 tente de novo em instantes.",
      502,
      "gateway_unavailable",
      e
    );
  }
  const pago = primeiroPagamento(resposta);
  const status = String(pago?.status ?? resposta?.status ?? "");
  const detalhe = String(pago?.status_detail ?? resposta?.status_detail ?? "");
  const traduzido = traduzirStatus(status, detalhe);
  return {
    status: traduzido,
    // O id do PEDIDO no MP é o que o webhook manda de volta; guardamos ele.
    ref: String(resposta?.id ?? ""),
    detalhe: detalhe || status,
    pix: dados.metodo === "pix" ? lerPix(pago) : void 0,
    mensagem: traduzido === "recusado" ? motivoRecusa(detalhe) : void 0
  };
}
__name(cobrar, "cobrar");
async function consultarPedido(ref, cred) {
  try {
    const resposta = await cliente(cred).get({ id: ref });
    const pago = primeiroPagamento(resposta);
    const status = String(pago?.status ?? resposta?.status ?? "");
    const detalhe = String(pago?.status_detail ?? resposta?.status_detail ?? "");
    const metodo = pago?.payment_method ?? {};
    return {
      status: traduzirStatus(status, detalhe),
      detalhe: detalhe || status,
      orderId: String(resposta?.external_reference ?? ""),
      bandeira: String(metodo.id ?? metodo.type ?? "").toLowerCase(),
      parcelas: Number(metodo.installments ?? pago?.installments ?? 0) || 0,
      valorPago: Number(pago?.amount ?? resposta?.total_paid_amount ?? 0) || 0
    };
  } catch (e) {
    const err = e;
    console.error("[queops] falha ao consultar pedido no Mercado Pago:", ref, err.status ?? "", err.message ?? e);
    return null;
  }
}
__name(consultarPedido, "consultarPedido");

// server/src/payments/pedidos.ts
init_db();
init_providers();
var JA_RESOLVIDO = ["paid", "shipped", "delivered"];
async function devolverEstoque(tx, orderId) {
  const marcou = await tx.run(
    "UPDATE orders SET stock_restored = 1 WHERE id = ? AND stock_restored = 0",
    [orderId]
  );
  if (marcou === 0) return false;
  const itens = await tx.all(
    // `stock_taken` é o que o item de fato baixou; pedido antigo não tem, e
    // baixou a quantidade inteira.
    "SELECT product_id, COALESCE(stock_taken, quantity) AS quantity FROM order_items WHERE order_id = ?",
    [orderId]
  );
  for (const item of itens) {
    await tx.run("UPDATE products SET stock = stock + ? WHERE id = ?", [
      Number(item.quantity) || 0,
      item.product_id
    ]);
  }
  return true;
}
__name(devolverEstoque, "devolverEstoque");
async function aplicarPagamento(opts) {
  const { orderId, status, detalhe, provedor, ref } = opts;
  const resultado = await transaction(async (tx) => {
    const pedido = await tx.one("SELECT * FROM orders WHERE id = ? FOR UPDATE", [orderId]);
    if (pedido === null) {
      return { mudou: false, status: "pending", estoqueDevolvido: false };
    }
    const atual = String(pedido.status);
    if (ref && ref !== "" && !pedido.payment_ref) {
      await tx.run("UPDATE orders SET payment_provider = ?, payment_ref = ? WHERE id = ?", [
        provedor,
        ref,
        orderId
      ]);
    }
    if (JA_RESOLVIDO.includes(atual)) {
      return { mudou: false, status: atual, estoqueDevolvido: false };
    }
    if (status === "aprovado") {
      await tx.run(
        `UPDATE orders
            SET status = 'paid',
                payment_status = 'paid',
                payment_detail = ?,
                paid_at = COALESCE(paid_at, NOW()),
                payment_brand = CASE WHEN payment_brand = '' THEN ? ELSE payment_brand END,
                payment_installments = CASE
                  WHEN ? > 0 THEN ? ELSE payment_installments END,
                paid_amount = COALESCE(paid_amount, ?)
          WHERE id = ?`,
        [
          detalhe.slice(0, 60),
          String(opts.bandeira ?? "").slice(0, 30),
          Number(opts.parcelas) || 0,
          Number(opts.parcelas) || 0,
          Number(opts.valorPago) > 0 ? Number(opts.valorPago) : null,
          orderId
        ]
      );
      return { mudou: true, status: "paid", estoqueDevolvido: false };
    }
    if (status === "recusado") {
      const devolveu = await devolverEstoque(tx, orderId);
      await tx.run(
        `UPDATE orders
            SET status = 'canceled',
                payment_status = 'refused',
                payment_detail = ?,
                canceled_at = COALESCE(canceled_at, NOW()),
                cancel_reason = CASE WHEN cancel_reason = '' THEN ? ELSE cancel_reason END,
                canceled_by = CASE WHEN canceled_by = '' THEN 'gateway' ELSE canceled_by END
          WHERE id = ?`,
        [
          detalhe.slice(0, 60),
          ("Pagamento recusado: " + detalhe).slice(0, 200),
          orderId
        ]
      );
      return {
        mudou: atual !== "canceled",
        status: "canceled",
        estoqueDevolvido: devolveu
      };
    }
    await tx.run("UPDATE orders SET status = 'pending', payment_detail = ? WHERE id = ?", [
      detalhe.slice(0, 60),
      orderId
    ]);
    return { mudou: atual !== "pending", status: "pending", estoqueDevolvido: false };
  });
  if (resultado.mudou) {
    fireWebhooks("order.status_changed", { orderId, status: resultado.status, detalhe });
  }
  return resultado;
}
__name(aplicarPagamento, "aplicarPagamento");
async function cancelarSemCobranca(orderId, motivo) {
  await transaction(async (tx) => {
    const pedido = await tx.one("SELECT status FROM orders WHERE id = ? FOR UPDATE", [orderId]);
    if (pedido === null || JA_RESOLVIDO.includes(String(pedido.status))) return;
    await devolverEstoque(tx, orderId);
    await tx.run("UPDATE orders SET status = 'canceled', payment_detail = ? WHERE id = ?", [
      motivo.slice(0, 60),
      orderId
    ]);
  });
}
__name(cancelarSemCobranca, "cancelarSemCobranca");

// server/src/routes/public.ts
init_providers();
init_store();
init_variacoes();
var publicRoutes = (0, import_express3.Router)();
publicRoutes.get("/session", h(async (req, res) => {
  const admin = await currentAdmin(req);
  jsonOk(res, {
    csrfToken: await csrfToken(req),
    admin: admin ? { name: admin.name, email: admin.email } : null,
    customer: currentCustomerId(req) !== null
  });
}));
publicRoutes.get("/payments/config", h(async (_req, res) => {
  const settings = await getSettings();
  const metodos = settings.payments ?? {};
  const cred = await habilitado() ? await credenciais() : null;
  jsonOk(res, {
    provider: PROVEDOR,
    enabled: cred !== null && cred.publicKey !== "",
    publicKey: cred?.publicKey ?? "",
    // 'teste' aparece como aviso na tela: ninguém deve concluir uma compra de
    // verdade achando que pagou num ambiente onde o dinheiro não se move.
    ambiente: cred === null ? null : ambiente(cred),
    installmentsMax: INSTALLMENTS_MAX,
    methods: { card: metodos.card !== false, pix: metodos.pix !== false }
  });
}));
publicRoutes.get("/catalog", h(async (req, res) => {
  const parents = await q.all("SELECT * FROM categories ORDER BY position ASC, name ASC");
  const children = /* @__PURE__ */ new Map();
  for (const s of await q.all("SELECT * FROM subcategories ORDER BY position ASC, name ASC")) {
    const key = String(s.parent_id);
    const list = children.get(key);
    const entry = { id: String(s.id), name: String(s.name) };
    if (list) list.push(entry);
    else children.set(key, [entry]);
  }
  jsonOk(res, {
    /*
     * Os produtos saem TODOS, inclusive os que pertencem a um grupo.
     *
     * Quem decide não mostrar o card solto de uma variação é a vitrine, não
     * esta consulta: a página do grupo precisa do preço, do estoque, do peso e
     * da foto de cada variação para montar os seletores, e ela lê daqui. Tirar
     * os agrupados da lista obrigaria uma segunda chamada para trazer de volta
     * exatamente os mesmos produtos.
     *
     * `semRetidos` tira os que esperam conferência de agrupamento — esses não
     * podem aparecer em lugar nenhum da loja ainda.
     */
    products: await fetchProducts({ exigirCategoria: true, semRetidos: true }),
    /*
     * Os grupos de variação. Cada um substitui, na listagem, os cards das suas
     * variações — um card por grupo, nunca N cards da mesma peça.
     */
    groups: await carregarGrupos({ apenasAtivos: true }),
    categories: parents.map((c) => ({ id: c.id, name: c.name, description: c.description })),
    // Carrossel do topo, cartões laterais e faixa promocional — editados em
    // Painel → Banners. Só o que está ligado.
    banners: bannersDaVitrine(await getBanners()),
    /*
     * O menu sai de `montarMenu`, que é o mesmo código que o painel usa.
     *
     * Ele resolve o agrupamento: as categorias que a loja pendurou numa
     * categoria geral somem do topo e aparecem dentro dela. Painel e vitrine
     * discordando sobre onde uma categoria está seria o tipo de divergência que
     * ninguém percebe até um produto sumir da navegação.
     */
    menu: montarMenu(parents, children),
    settings: await publicSettings(),
    /*
     * Quem está pedindo é do painel?
     *
     * Vai junto com o catálogo, e não numa chamada à parte, porque decide a
     * PRIMEIRA tela: com a loja fechada, a vitrine mostra o aviso para o
     * visitante e a loja inteira para quem cuida dela. Numa segunda chamada, a
     * loja piscaria antes de o aviso aparecer.
     */
    admin: await currentAdmin(req) !== null
  });
}));
publicRoutes.get("/products", h(async (_req, res) => {
  jsonOk(res, { products: await fetchProducts({ exigirCategoria: true }) });
}));
publicRoutes.get("/products/:id", h(async (req, res) => {
  const row = await q.one("SELECT * FROM products WHERE id = ? AND active = 1", [req.params.id]);
  if (row === null) fail("Produto n\xE3o encontrado.", 404, "not_found");
  jsonOk(res, { product: productRowToApi(row) });
}));
publicRoutes.post("/checkout/quote", h(async (req, res) => {
  if (await lojaFechadaPara(req)) await recusarPorLojaFechada();
  const b = body(req);
  const cotacao = await quoteCart(
    b.items,
    bodyStr(b, "state", "", 2),
    bodyStr(b, "cep", "", 12),
    bodyStr(b, "coupon", "", 40),
    bodyStr(b, "payment", "card", 10),
    q,
    // Opção de entrega que o cliente marcou. O preço dela é sempre o que o
    // servidor cotou, nunca o que veio do navegador.
    { escolha: bodyStr(b, "shipping", "", 40) }
  );
  const { shippingNote, ...publico } = cotacao;
  const admin = await currentAdmin(req);
  jsonOk(res, admin === null || !shippingNote ? publico : { ...publico, shippingNote });
}));
async function lojaFechadaPara(req) {
  const s = await getSettings();
  if (s.storeClosed !== true) return false;
  return await currentAdmin(req) === null;
}
__name(lojaFechadaPara, "lojaFechadaPara");
async function recusarPorLojaFechada() {
  const s = await getSettings();
  const msg = String(s.closedMessage ?? "").trim();
  return fail(
    msg !== "" ? msg : "A loja est\xE1 em prepara\xE7\xE3o e ainda n\xE3o est\xE1 aceitando pedidos.",
    503,
    "store_closed"
  );
}
__name(recusarPorLojaFechada, "recusarPorLojaFechada");
publicRoutes.post("/orders", h(async (req, res) => {
  if (await lojaFechadaPara(req)) await recusarPorLojaFechada();
  const b = body(req);
  const name = bodyStr(b, "name", "", 160);
  const email = bodyStr(b, "email", "", 190).toLowerCase();
  const phone = bodyStr(b, "phone", "", 30);
  const cpf = bodyStr(b, "cpf", "", 20);
  const payment = bodyStr(b, "payment", "pix", 10);
  if (name === "") fail("Informe o nome completo.", 422, "invalid_name");
  if (!validEmail(email)) fail("Informe um e-mail v\xE1lido.", 422, "invalid_email");
  if (digits(phone).length < 10) fail("Informe um telefone com DDD.", 422, "invalid_phone");
  if (!validCpf(cpf)) fail("CPF inv\xE1lido.", 422, "invalid_cpf");
  if (!["card", "pix"].includes(payment)) fail("Forma de pagamento inv\xE1lida.", 422, "invalid_payment");
  const settings = await getSettings();
  if (!settings.payments?.[payment]) {
    fail("Esta forma de pagamento n\xE3o est\xE1 dispon\xEDvel.", 422, "payment_disabled");
  }
  const endereco2 = b.address !== null && typeof b.address === "object" && !Array.isArray(b.address) ? b.address : {};
  const cep = bodyStr(endereco2, "cep", "", 12);
  if (normalizeCep(cep) === "") fail("Informe um CEP v\xE1lido com 8 d\xEDgitos.", 422, "invalid_cep");
  const ufDigitada = bodyStr(endereco2, "state", "", 2).toUpperCase();
  const ufDoCep = ufFromCep(cep);
  const uf = ufDoCep !== "" ? ufDoCep : ufDigitada || "SP";
  if (ufDoCep !== "" && ufDigitada !== "" && ufDigitada !== ufDoCep) {
    console.warn(
      `[queops] UF corrigida pelo CEP no pedido: ${cep} \xE9 ${ufDoCep}, veio ${ufDigitada}`
    );
  }
  if (bodyStr(endereco2, "street") === "" || bodyStr(endereco2, "number") === "" || bodyStr(endereco2, "city") === "") {
    fail("Preencha rua, n\xFAmero e cidade.", 422, "invalid_address");
  }
  if (!await habilitado()) {
    fail(
      "A loja ainda n\xE3o est\xE1 aceitando pagamentos online. Fale com a gente para concluir a sua compra.",
      503,
      "payments_disabled"
    );
  }
  const cred = await credenciais();
  if (cred === null) {
    fail(
      "A loja ainda n\xE3o est\xE1 aceitando pagamentos online. Fale com a gente para concluir a sua compra.",
      503,
      "payments_disabled"
    );
  }
  const cartao = b.card !== null && typeof b.card === "object" && !Array.isArray(b.card) ? b.card : {};
  const cardToken = bodyStr(cartao, "token", "", 120);
  const cardMethodId = bodyStr(cartao, "paymentMethodId", "", 40);
  const parcelas = Math.max(1, Math.min(bodyInt(cartao, "installments", 1), INSTALLMENTS_MAX));
  if (payment === "card" && (cardToken === "" || cardMethodId === "")) {
    fail("Preencha os dados do cart\xE3o.", 422, "missing_card_token");
  }
  const sessionCustomerId = currentCustomerId(req);
  const etaDays = deliveryDaysFor(uf);
  const escolhaFrete = bodyStr(b, "shipping", "", 40);
  const previa = await quoteCart(
    b.items,
    uf,
    cep,
    bodyStr(b, "coupon", "", 40),
    payment,
    q,
    { escolha: escolhaFrete }
  );
  if (escolhaFrete !== "" && previa.shippingChoice !== escolhaFrete) {
    fail(
      "A op\xE7\xE3o de entrega que voc\xEA escolheu n\xE3o est\xE1 mais dispon\xEDvel. Confira as op\xE7\xF5es e escolha de novo.",
      409,
      "shipping_option_gone"
    );
  }
  const freteFixado = {
    cost: previa.shipping,
    label: previa.shippingLabel,
    reason: previa.shippingReason ?? "default",
    option: previa.shippingChoice ?? ""
  };
  const transporte = dadosDaTransportadora(previa, (await getShipping()).defaultCarrier ?? "");
  const diasAteEntrega = /* @__PURE__ */ __name((fabricacao) => (transporte.maxDays || etaDays) + fabricacao, "diasAteEntrega");
  let gravado;
  try {
    gravado = await transaction(async (tx) => {
      const quote2 = await quoteCart(
        b.items,
        uf,
        cep,
        bodyStr(b, "coupon", "", 40),
        payment,
        tx,
        { freteFixado }
      );
      if (quote2.items.length === 0) {
        throw new EmptyCart();
      }
      if (b.productionDays !== void 0 && b.productionDays !== null) {
        const visto = Math.max(0, Math.trunc(Number(b.productionDays) || 0));
        if (quote2.productionDays > visto) throw new PrazoMudou(quote2.productionDays);
      }
      let customerId = sessionCustomerId;
      const isOwner = customerId !== null;
      if (isOwner) {
        await tx.run("UPDATE customers SET name = ?, phone = ?, cpf = ? WHERE id = ?", [name, phone, cpf, customerId]);
      } else {
        const existing = await tx.one("SELECT id FROM customers WHERE email = ?", [email]);
        if (existing) {
          customerId = Number(existing.id);
        } else {
          await tx.run("INSERT INTO customers (name, email, phone, cpf) VALUES (?, ?, ?, ?)", [name, email, phone, cpf]);
          customerId = tx.lastId();
        }
      }
      const id = "QP-" + String(await nextCounter(tx, "order")).padStart(6, "0");
      await tx.run(
        `INSERT INTO orders (
            id, customer_id, customer_name, customer_email, customer_phone, customer_cpf,
            subtotal, shipping_cost, discount, total, coupon_code, status, payment, channel,
            ship_cep, ship_street, ship_number, ship_complement, ship_neighborhood, ship_city, ship_state,
            delivery_eta, shipping_service,
            shipping_carrier, shipping_service_code, shipping_service_name,
            shipping_min_days, shipping_max_days, production_days, shipping_cost_owner,
            discount_coupon, discount_payment, customer_note,
            ship_recipient, ship_phone, ship_country, currency,
            payment_installments, payment_status, fulfillment_status
         ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
        [
          id,
          customerId,
          name,
          email,
          phone,
          cpf,
          quote2.subtotal,
          quote2.shipping,
          quote2.discount,
          quote2.total,
          quote2.couponCode,
          "pending",
          payment,
          "site",
          cep,
          bodyStr(endereco2, "street", "", 160),
          bodyStr(endereco2, "number", "", 20),
          bodyStr(endereco2, "complement", "", 120),
          bodyStr(endereco2, "neighborhood", "", 120),
          bodyStr(endereco2, "city", "", 120),
          uf,
          dateSP(diasAteEntrega(quote2.productionDays)),
          // Por onde a encomenda vai: sem isto, a lojista tem o valor do frete
          // e nenhuma pista de qual transportadora o cliente escolheu.
          quote2.shippingLabel.slice(0, 120),
          transporte.carrier.slice(0, 80),
          transporte.serviceCode.slice(0, 40),
          transporte.serviceName.slice(0, 80),
          // Prazo mínimo e máximo: a cotação dá um número só, que é o teto.
          transporte.minDays || etaDays,
          transporte.maxDays || etaDays,
          // Fabricação, separada do transporte: os dois campos acima continuam
          // sendo só o prazo da transportadora, que é o que o ERP espera neles.
          quote2.productionDays,
          /*
           * Custo do frete para a loja. Hoje é o mesmo que o cliente pagou —
           * a loja não subsidia. Gravado separado porque no dia em que
           * subsidiar (frete grátis acima de um valor já é um caso), a margem
           * do pedido no ERP sairia errada se os dois números fossem um só.
           */
          quote2.shipping,
          quote2.couponDiscount,
          quote2.pixDiscount,
          bodyStr(b, "note", "", 500),
          // Entrega para terceiro: o checkout ainda não pergunta, então fica
          // o próprio comprador — o contrato já existe para quando perguntar.
          "",
          phone.slice(0, 30),
          "BR",
          "BRL",
          payment === "card" ? parcelas : 1,
          "pending",
          "unpacked"
        ]
      );
      for (const it of quote2.items) {
        await tx.run(
          `INSERT INTO order_items
             (order_id, product_id, sku, name, quantity, unit_price, discount, total_price, stock_taken)
           VALUES (?,?,?,?,?,?,?,?,?)`,
          [
            id,
            it.productId,
            /*
             * O SKU do produto, gravado no momento da venda.
             *
             * Vem da coluna `sku` do produto e cai para o id quando ela está
             * vazia — hoje os dois coincidem, porque todo produto nasce no
             * ERP. Gravar no item, e não deduzir na leitura, é o que mantém o
             * pedido antigo legível se o produto for renomeado ou apagado
             * depois.
             */
            it.sku || it.productId,
            it.name,
            it.quantity,
            it.unitPrice,
            // Desconto por item: a loja desconta no rodapé do pedido, não na
            // linha. Zero explícito diz isso ao ERP, em vez de omitir.
            0,
            it.lineTotal,
            // Sob encomenda baixa só o que havia; o resto vai ser fabricado.
            it.madeToOrder === true ? 0 : it.quantity
          ]
        );
        const itemId = tx.lastId();
        if (it.madeToOrder === true) {
          const linha = await tx.one("SELECT stock FROM products WHERE id = ? FOR UPDATE", [it.productId]);
          const saldo = Math.max(0, Number(linha?.stock) || 0);
          const baixa = Math.min(saldo, it.quantity);
          if (baixa > 0) {
            await tx.run("UPDATE products SET stock = stock - ? WHERE id = ?", [baixa, it.productId]);
          }
          await tx.run("UPDATE order_items SET stock_taken = ? WHERE id = ?", [baixa, itemId]);
        } else {
          const affected = await tx.run(
            "UPDATE products SET stock = stock - ? WHERE id = ? AND stock >= ?",
            [it.quantity, it.productId, it.quantity]
          );
          if (affected === 0) throw new Error("Estoque insuficiente para " + it.name);
        }
      }
      if (quote2.couponCode !== null) {
        const usado = await tx.run(
          `UPDATE coupons SET uses = uses + 1
            WHERE code = ? AND active = 1
              AND (max_uses IS NULL OR uses < max_uses)`,
          [quote2.couponCode]
        );
        if (usado === 0) throw new Error("Cupom esgotado: " + quote2.couponCode);
      }
      if (isOwner) {
        await tx.run("UPDATE customer_addresses SET is_default = 0 WHERE customer_id = ?", [customerId]);
        await tx.run(
          `INSERT INTO customer_addresses
             (customer_id, label, cep, street, number, complement, neighborhood, city, state, is_default)
           VALUES (?,?,?,?,?,?,?,?,?,1)`,
          [
            customerId,
            "Principal",
            cep,
            bodyStr(endereco2, "street", "", 160),
            bodyStr(endereco2, "number", "", 20),
            bodyStr(endereco2, "complement", "", 120),
            bodyStr(endereco2, "neighborhood", "", 120),
            bodyStr(endereco2, "city", "", 120),
            uf
          ]
        );
      }
      return { orderId: id, quote: quote2 };
    });
  } catch (e) {
    if (e instanceof EmptyCart) {
      fail("A sua sacola est\xE1 vazia ou os itens n\xE3o est\xE3o mais dispon\xEDveis.", 422, "empty_cart");
    }
    if (e instanceof PrazoMudou) {
      fail(
        `O estoque de uma das pe\xE7as acabou de mudar: agora o pedido \xE9 feito sob encomenda, com at\xE9 ${e.dias} ${e.dias === 1 ? "dia \xFAtil" : "dias \xFAteis"} de fabrica\xE7\xE3o. Confira o novo prazo de entrega e finalize de novo.`,
        409,
        "production_changed"
      );
    }
    console.error("[queops] falha ao gravar pedido:", e);
    fail("N\xE3o foi poss\xEDvel concluir o pedido. Confira o estoque e tente de novo.", 409, "order_failed");
  }
  const { orderId, quote } = gravado;
  const nomePartes = name.trim().split(/\s+/);
  const dadosBase = {
    orderId,
    total: quote.total,
    descricao: `Pedido ${orderId} \u2014 Qu\xE9ops Pir\xE2mides`,
    pagador: {
      email,
      nome: nomePartes[0] ?? name,
      sobrenome: nomePartes.slice(1).join(" ") || (nomePartes[0] ?? name),
      cpf: digits(cpf)
    },
    webhookUrl: `${config.appUrl.replace(/\/+$/, "")}/api/webhooks/mercadopago`
  };
  let cobranca;
  try {
    cobranca = payment === "card" ? await cobrar({
      ...dadosBase,
      metodo: "card",
      token: cardToken,
      parcelas,
      paymentMethodId: cardMethodId
    }, cred) : await cobrar({
      ...dadosBase,
      metodo: "pix",
      expiraEmMinutos: PIX_EXPIRA_MINUTOS
    }, cred);
  } catch (e) {
    try {
      await cancelarSemCobranca(orderId, "gateway_unavailable");
    } catch (falhaNaLimpeza) {
      console.error(
        `[queops] pedido ${orderId}: a cobran\xE7a falhou E o cancelamento tamb\xE9m.`,
        "O pedido ficou pendente com o estoque baixado \u2014 confira em Painel \u2192 Pedidos.",
        falhaNaLimpeza
      );
    }
    throw e;
  }
  await aplicarPagamento({
    orderId,
    status: cobranca.status,
    detalhe: cobranca.detalhe,
    provedor: PROVEDOR,
    ref: cobranca.ref,
    /*
     * Bandeira e parcelas da própria cobrança que acabou de ser feita.
     *
     * `cardMethodId` é o que o formulário do Mercado Pago detectou do número
     * digitado ("visa", "master"), e é o que foi mandado para a autorização —
     * no Pix não existe bandeira, e a parcela é sempre uma. O valor pago fica
     * de fora aqui de propósito: é o webhook, consultando o provedor, que traz
     * quanto entrou de verdade.
     */
    bandeira: payment === "card" ? cardMethodId : "",
    parcelas: payment === "card" ? parcelas : 1
  });
  if (cobranca.status === "recusado") {
    fail(cobranca.mensagem ?? "O pagamento n\xE3o foi aprovado.", 402, "payment_rejected");
  }
  const anotados = Array.isArray(req.qp.data.pedidos) ? req.qp.data.pedidos : [];
  req.qp.data.pedidos = [...anotados.filter((x) => x !== orderId), orderId].slice(-20);
  await req.qp.save();
  await q.run("UPDATE abandoned_carts SET status = 'recovered' WHERE customer_email = ? AND status = 'open'", [email]);
  fireWebhooks("order.created", { orderId, total: quote.total, email, status: cobranca.status });
  if (ambiente(cred) === "teste") {
    console.log(`[queops] pedido ${orderId} cobrado em AMBIENTE DE TESTE \u2014 nenhum dinheiro se moveu.`);
  }
  jsonOk(res, {
    order: {
      id: orderId,
      customerName: name,
      total: quote.total,
      subtotal: quote.subtotal,
      shipping: quote.shipping,
      discount: quote.discount,
      payment,
      deliveryEta: dateBR(diasAteEntrega(quote.productionDays)),
      /** Dias úteis de fabricação já incluídos na previsão acima. 0 = não há. */
      productionDays: quote.productionDays,
      /** "Jadlog · .Package — até 5 dias úteis": o que o cliente escolheu. */
      shippingLabel: quote.shippingLabel,
      // O que a tela precisa para não afirmar "pago" quando ainda não está:
      //   'aprovado'   → dinheiro confirmado
      //   'aguardando' → Pix emitido (vem o QR) ou cartão em análise
      paymentStatus: cobranca.status,
      pix: cobranca.pix ?? null,
      ambiente: ambiente(cred)
    }
  }, 201);
}));
publicRoutes.get("/orders/:id/status", h(async (req, res) => {
  const id = String(req.params.id ?? "").slice(0, 20);
  const linha = await q.one(
    "SELECT id, status, payment, payment_ref, customer_id, total FROM orders WHERE id = ?",
    [id]
  );
  const naSessao = (Array.isArray(req.qp.data.pedidos) ? req.qp.data.pedidos : []).includes(id);
  const clienteId = currentCustomerId(req);
  const eDono = linha !== null && clienteId !== null && Number(linha.customer_id) === clienteId;
  if (linha === null || !naSessao && !eDono) {
    fail("Pedido n\xE3o encontrado.", 404, "not_found");
  }
  let status = String(linha.status);
  const ref = linha.payment_ref === null ? "" : String(linha.payment_ref);
  if (status === "pending" && ref !== "") {
    const cred = await credenciais();
    if (cred !== null) {
      const real = await consultarPedido(ref, cred);
      if (real !== null) {
        await aplicarPagamento({
          orderId: id,
          status: real.status,
          detalhe: real.detalhe,
          provedor: PROVEDOR,
          ref,
          bandeira: real.bandeira,
          parcelas: real.parcelas,
          valorPago: real.valorPago
        });
        const depois = await q.one("SELECT status FROM orders WHERE id = ?", [id]);
        if (depois !== null) status = String(depois.status);
      }
    }
  }
  jsonOk(res, {
    id,
    // 'pending' | 'paid' | 'canceled' | … — o mesmo vocabulário do painel.
    status,
    pago: status === "paid",
    cancelado: status === "canceled"
  });
}));
var INSTALLMENTS_MAX = 10;
var PIX_EXPIRA_MINUTOS = 30;
var EmptyCart = class extends Error {
  static {
    __name(this, "EmptyCart");
  }
};
var PrazoMudou = class extends Error {
  static {
    __name(this, "PrazoMudou");
  }
  dias;
  constructor(dias) {
    super("prazo de fabrica\xE7\xE3o mudou");
    this.dias = dias;
  }
};
publicRoutes.post("/carts/abandoned", h(async (req, res) => {
  const b = body(req);
  const email = bodyStr(b, "email", "", 190).toLowerCase();
  if (!validEmail(email)) fail("E-mail inv\xE1lido.", 422, "invalid_email");
  const quote = await quoteCart(b.items, "", "", "", "card");
  if (quote.items.length === 0) {
    jsonOk(res, { ok: true, skipped: true });
    return;
  }
  const nome = bodyStr(b, "name", "", 160);
  const fone = bodyStr(b, "phone", "", 30);
  const cartId = await transaction(async (tx) => {
    const existing = await tx.one(
      "SELECT id FROM abandoned_carts WHERE customer_email = ? AND status = 'open'",
      [email]
    );
    const id = existing ? String(existing.id) : "AC-" + String(await nextCounter(tx, "cart")).padStart(5, "0");
    if (existing) {
      await tx.run(
        "UPDATE abandoned_carts SET customer_name = ?, customer_phone = ?, total = ?, abandoned_at = NOW() WHERE id = ?",
        [nome, fone, quote.subtotal, id]
      );
      await tx.run("DELETE FROM abandoned_cart_items WHERE cart_id = ?", [id]);
    } else {
      await tx.run(
        "INSERT INTO abandoned_carts (id, customer_name, customer_email, customer_phone, total) VALUES (?,?,?,?,?)",
        [id, nome, email, fone, quote.subtotal]
      );
    }
    for (const it of quote.items) {
      await tx.run(
        "INSERT INTO abandoned_cart_items (cart_id, product_id, name, quantity, unit_price) VALUES (?,?,?,?,?)",
        [id, it.productId, it.name, it.quantity, it.unitPrice]
      );
    }
    return id;
  });
  jsonOk(res, { ok: true, cartId });
}));

// server/src/routes/v1.ts
var import_express4 = require("express");
init_db();
init_errors();
init_erp_categorias();
init_http();

// server/src/multipart.ts
var SEM_ARQUIVOS = {};
function falha(erro, status, codigo) {
  return { erro, status, codigo, campos: {}, arquivos: SEM_ARQUIVOS };
}
__name(falha, "falha");
var TETO_ABSOLUTO = 25 * 1024 * 1024;
var MAXIMO_DE_PARTES = 20;
var MAXIMO_DE_CABECALHO = 4 * 1024;
async function lerCorpo(req, maximo) {
  const declarado = Number(req.get("Content-Length") ?? "");
  if (Number.isFinite(declarado) && declarado > TETO_ABSOLUTO) {
    return { erro: "Corpo grande demais.", bytes: Buffer.alloc(0) };
  }
  return await new Promise((resolve) => {
    const pedacos = [];
    let total = 0;
    let estourou = false;
    req.on("data", (pedaco) => {
      total += pedaco.length;
      if (total > TETO_ABSOLUTO) {
        estourou = true;
        req.destroy();
        return;
      }
      if (total <= maximo) pedacos.push(pedaco);
      else estourou = true;
    });
    req.on("end", () => {
      resolve(estourou ? { erro: "Corpo grande demais.", bytes: Buffer.alloc(0) } : { erro: "", bytes: Buffer.concat(pedacos) });
    });
    req.on("error", () => {
      resolve({ erro: "A requisi\xE7\xE3o foi interrompida antes de terminar.", bytes: Buffer.alloc(0) });
    });
  });
}
__name(lerCorpo, "lerCorpo");
function boundaryDe(contentType) {
  const m = /;\s*boundary\s*=\s*(?:"([^"]+)"|([^;\s]+))/i.exec(contentType);
  if (m === null) return "";
  return (m[1] ?? m[2] ?? "").trim();
}
__name(boundaryDe, "boundaryDe");
function atributoDoCabecalho(linha, nome) {
  const re = new RegExp(`;\\s*${nome}\\s*=\\s*(?:"([^"]*)"|([^;\\s]+))`, "i");
  const m = re.exec(linha);
  if (m === null) return "";
  return (m[1] ?? m[2] ?? "").trim();
}
__name(atributoDoCabecalho, "atributoDoCabecalho");
async function lerMultipart(req, maximoDoCorpo) {
  const contentType = req.get("Content-Type") ?? "";
  if (!/^multipart\/form-data\b/i.test(contentType)) {
    return falha(
      "Envie os arquivos como multipart/form-data.",
      415,
      "unsupported_media_type"
    );
  }
  const boundary = boundaryDe(contentType);
  if (boundary === "") {
    return falha(
      "O cabe\xE7alho Content-Type veio sem boundary \u2014 o corpo multipart n\xE3o pode ser lido.",
      422,
      "invalid_multipart"
    );
  }
  const lido = await lerCorpo(req, maximoDoCorpo);
  if (lido.erro !== "") {
    return falha(
      `Corpo da requisi\xE7\xE3o grande demais (m\xE1ximo de ${Math.round(maximoDoCorpo / 1024)} KB no total).`,
      413,
      "file_too_large"
    );
  }
  const separador = Buffer.from(`\r
--${boundary}`);
  const corpo = Buffer.concat([Buffer.from("\r\n"), lido.bytes]);
  let posicao = corpo.indexOf(separador);
  if (posicao < 0) {
    return falha("Corpo multipart malformado: boundary n\xE3o encontrado.", 422, "invalid_multipart");
  }
  const campos = {};
  const arquivos = {};
  let partes = 0;
  for (; ; ) {
    let p = posicao + separador.length;
    if (corpo[p] === 45 && corpo[p + 1] === 45) break;
    while (corpo[p] === 32 || corpo[p] === 9) p++;
    if (!(corpo[p] === 13 && corpo[p + 1] === 10)) {
      return falha("Corpo multipart malformado.", 422, "invalid_multipart");
    }
    p += 2;
    const fim = corpo.indexOf(separador, p);
    if (fim < 0) {
      return falha(
        "Corpo multipart incompleto \u2014 o envio terminou antes do boundary final.",
        422,
        "invalid_multipart"
      );
    }
    if (++partes > MAXIMO_DE_PARTES) {
      return falha("Formul\xE1rio com partes demais.", 422, "invalid_multipart");
    }
    const parte = corpo.subarray(p, fim);
    const corte = parte.indexOf("\r\n\r\n");
    if (corte < 0 || corte > MAXIMO_DE_CABECALHO) {
      return falha("Parte do formul\xE1rio sem cabe\xE7alho v\xE1lido.", 422, "invalid_multipart");
    }
    const cabecalho = parte.subarray(0, corte).toString("utf8");
    const conteudo = parte.subarray(corte + 4);
    let disposition = "";
    let tipo = "";
    for (const linha of cabecalho.split("\r\n")) {
      if (/^content-disposition\s*:/i.test(linha)) disposition = linha;
      else if (/^content-type\s*:/i.test(linha)) tipo = linha.split(":").slice(1).join(":").trim();
    }
    const nome = atributoDoCabecalho(disposition, "name");
    if (nome === "") {
      return falha("Parte do formul\xE1rio sem nome de campo.", 422, "invalid_multipart");
    }
    const nomeDoArquivo = atributoDoCabecalho(disposition, "filename");
    if (nomeDoArquivo === "" && !/;\s*filename\s*=/i.test(disposition)) {
      campos[nome] = conteudo.toString("utf8").trim().slice(0, 500);
    } else {
      arquivos[nome] = {
        campo: nome,
        nomeDoArquivo: nomeDoArquivo.slice(0, 200),
        tipo: tipo.split(";")[0].trim().toLowerCase(),
        bytes: conteudo
      };
    }
    posicao = fim;
  }
  return { erro: "", codigo: "", status: 200, campos, arquivos };
}
__name(lerMultipart, "lerMultipart");

// server/src/routes/v1.ts
init_notas();
init_providers();
init_store();
init_variacoes();
var v1Routes = (0, import_express4.Router)();
var STATUS_PEDIDO2 = ["pending", "paid", "shipped", "delivered", "canceled"];
var LOTE_CATEGORIAS = 2e3;
v1Routes.put("/categories", h(async (req, res) => {
  await requireApiKey(req);
  const b = body(req);
  const lote = Array.isArray(b.categories) ? b.categories : null;
  if (lote === null) {
    fail('Envie "categories" como uma lista.', 422, "invalid_batch");
  }
  if (lote.length > LOTE_CATEGORIAS) {
    fail(`Lote grande demais (m\xE1ximo de ${LOTE_CATEGORIAS}).`, 422, "batch_too_large");
  }
  const r = await carregarCategorias(lote);
  jsonOk(res, {
    ok: true,
    ...r,
    /*
     * O ERP precisa saber que gravar a categoria não é o mesmo que a loja
     * poder usá-la. Enquanto houver pendente, produto com aquele código entra
     * sem categoria e fica fora da vitrine — e isso é decisão do dono da loja,
     * não falha da integração.
     */
    message: r.pendentes === 0 ? "Todas as categorias ativas est\xE3o amarradas a uma categoria da loja." : `${r.pendentes} categoria(s) ainda sem destino na loja. Produto enviado com esses c\xF3digos \xE9 aceito, mas fica fora da vitrine at\xE9 algu\xE9m amarr\xE1-los em Painel \u2192 Categorias.`
  });
}));
v1Routes.get("/categories", h(async (req, res) => {
  await requireApiKey(req);
  const erp = await q.all("SELECT * FROM erp_categories ORDER BY name ASC");
  const porCategoria = /* @__PURE__ */ new Map();
  for (const e of erp) {
    if (e.category_id === null) continue;
    const chave = String(e.category_id);
    const lista = porCategoria.get(chave);
    if (lista) lista.push(e);
    else porCategoria.set(chave, [e]);
  }
  const subs = /* @__PURE__ */ new Map();
  for (const s of await q.all("SELECT * FROM subcategories ORDER BY position ASC, name ASC")) {
    const chave = String(s.parent_id);
    const lista = subs.get(chave);
    if (lista) lista.push(s);
    else subs.set(chave, [s]);
  }
  const categorias = (await q.all("SELECT * FROM categories ORDER BY position ASC, name ASC")).map((c) => {
    const id = String(c.id);
    const amarradas = porCategoria.get(id) ?? [];
    return {
      id,
      name: String(c.name),
      // Código amarrado ao nível-mãe (sem subcategoria), quando houver.
      erpCode: amarradas.find((e) => e.subcategory_id === null)?.code ?? null,
      subcategories: (subs.get(id) ?? []).map((s) => ({
        id: String(s.id),
        name: String(s.name),
        erpCode: amarradas.find((e) => String(e.subcategory_id) === String(s.id))?.code ?? null
      }))
    };
  });
  jsonOk(res, {
    categories: categorias,
    erpCategories: erp.map(erpCategoriaParaApi),
    pending: erp.filter((e) => e.category_id === null && Boolean(e.active)).length,
    productsWithoutCategory: await produtosSemCategoria()
  });
}));
v1Routes.put("/categories/:code", h(async (req, res) => {
  await requireApiKey(req);
  const code = String(req.params.code ?? "");
  const b = body(req);
  const r = await carregarCategorias([{
    code,
    name: b.name,
    parentCode: b.parentCode,
    active: b.active
  }]);
  if (r.criadas + r.atualizadas === 0) {
    fail(
      r.warnings[0] ?? 'Categoria inv\xE1lida. Informe "name".',
      422,
      "invalid_category"
    );
  }
  const { destino, nome } = await traduzirCodigo(code);
  jsonOk(res, {
    ok: true,
    code: normalizarCodigo(code),
    name: nome,
    created: r.criadas === 1,
    linked: destino !== null,
    category: destino?.category ?? null,
    subcategory: destino?.subcategory ?? null,
    message: destino !== null ? "Categoria amarrada. Produto enviado com este c\xF3digo j\xE1 entra na vitrine." : "Categoria registrada, mas ainda SEM destino na loja. O produto \xE9 aceito e fica fora da vitrine at\xE9 algu\xE9m amarrar em Painel \u2192 Categorias do ERP \u2014 e entra sozinho quando isso acontecer, sem precisar reenviar."
  });
}));
v1Routes.get("/categories/:code", h(async (req, res) => {
  await requireApiKey(req);
  const code = normalizarCodigo(String(req.params.code ?? ""));
  const row = await q.one("SELECT * FROM erp_categories WHERE code = ?", [code]);
  if (row === null) fail("Categoria n\xE3o encontrada.", 404, "not_found");
  const esperando = await q.one(
    "SELECT COUNT(*) AS n FROM products WHERE pending_category_code = ?",
    [code]
  );
  jsonOk(res, {
    ...erpCategoriaParaApi(row),
    /** Produtos parados esperando a amarração deste código. */
    productsWaiting: Number(esperando?.n ?? 0)
  });
}));
v1Routes.put("/categories/:code/link", h(async (req, res) => {
  await requireApiKey(req);
  const b = body(req);
  const categoria2 = b.category === null ? null : bodyStr(b, "category", "", 100);
  const sub = b.subcategory === null || b.subcategory === void 0 ? null : bodyStr(b, "subcategory", "", 100);
  const { erro, liberados } = await amarrarCategoria(String(req.params.code ?? ""), categoria2, sub);
  if (erro !== "") fail(erro, 422, "invalid_link");
  jsonOk(res, { ok: true, released: liberados });
}));
v1Routes.get("/products", h(async (req, res) => {
  await requireApiKey(req);
  jsonOk(res, { products: await fetchProducts({ comCodigos: true, comAgrupamento: true }) });
}));
v1Routes.get("/products/:id", h(async (req, res) => {
  await requireApiKey(req);
  const row = await q.one("SELECT * FROM products WHERE id = ?", [req.params.id]);
  if (row === null) fail("Produto n\xE3o encontrado.", 404, "not_found");
  const produto = productRowToApi(row, await mapaDeCodigos());
  const g = (await agrupamentoDeProdutos([String(row.id)])).get(String(row.id));
  produto.groupCode = g?.groupCode ?? null;
  produto.groupName = g?.groupName ?? null;
  produto.options = g?.options ?? [];
  jsonOk(res, { product: produto });
}));
v1Routes.put("/products/:id", h(async (req, res) => {
  await requireApiKey(req);
  const resultado = await gravarProdutoDoErp(String(req.params.id ?? ""), body(req));
  if (!resultado.ok) {
    fail(
      resultado.error?.message ?? "N\xE3o foi poss\xEDvel gravar o produto.",
      422,
      resultado.error?.code ?? "invalid_product"
    );
  }
  jsonOk(res, resultado, resultado.criado ? 201 : 200);
}));
v1Routes.post("/products/:id/imagem", h(async (req, res) => {
  await requireApiKey(req);
  const id = String(req.params.id ?? "");
  const produto = await q.one("SELECT id FROM products WHERE id = ?", [id]);
  if (produto === null) fail("Produto n\xE3o encontrado.", 404, "not_found");
  const dataUrl = bodyStr(body(req), "dataUrl", "", 6e6);
  if (dataUrl === "") fail('Envie a imagem no campo "dataUrl".', 422, "missing_image");
  const r = await guardarImagem(dataUrl);
  if (r.erro !== "") fail(r.erro, 422, "invalid_image");
  const galeria = queryStr(req, "galeria") === "1";
  if (galeria) {
    const posicao = Number((await q.one(
      "SELECT COALESCE(MAX(position), -1) + 1 AS n FROM product_images WHERE product_id = ?",
      [id]
    ))?.n ?? 0);
    await q.run(
      "INSERT INTO product_images (product_id, url, position) VALUES (?,?,?)",
      [id, r.url, posicao]
    );
  } else {
    await q.run("UPDATE products SET image = ? WHERE id = ?", [r.url, id]);
  }
  jsonOk(res, {
    ok: true,
    id,
    url: r.url,
    bytes: r.bytes,
    /** Verdadeiro quando o arquivo já existia: a mesma foto não ocupa disco duas vezes. */
    reaproveitada: r.reaproveitada,
    destino: galeria ? "galeria" : "capa"
  }, 201);
}));
v1Routes.post("/products/batch", h(async (req, res) => {
  await requireApiKey(req);
  const b = body(req);
  const lista = Array.isArray(b.products) ? b.products : null;
  if (lista === null) fail('Envie {"products": [...]}.', 422, "invalid_batch");
  if (lista.length === 0) fail("A lista est\xE1 vazia.", 422, "invalid_batch");
  if (lista.length > LOTE_MAXIMO) {
    fail(`M\xE1ximo de ${LOTE_MAXIMO} produtos por chamada.`, 422, "batch_too_large");
  }
  const resultados = [];
  for (const bruto of lista) {
    if (bruto === null || typeof bruto !== "object" || Array.isArray(bruto)) {
      resultados.push({
        id: "",
        ok: false,
        criado: false,
        applied: [],
        ignored: [],
        warnings: [],
        error: { code: "invalid_product", message: "Cada item precisa ser um objeto." }
      });
      continue;
    }
    const dto = bruto;
    resultados.push(await gravarProdutoDoErp(String(dto.id ?? ""), dto));
  }
  jsonOk(res, {
    total: resultados.length,
    gravados: resultados.filter((r) => r.ok).length,
    falhas: resultados.filter((r) => !r.ok).length,
    results: resultados
  });
}));
var LOTE_MAXIMO = 200;
v1Routes.patch("/products/:id/stock", h(async (req, res) => {
  await requireApiKey(req);
  const id = String(req.params.id ?? "");
  const stock = bodyFloat(body(req), "stock", -1);
  if (!Number.isFinite(stock) || stock < 0) {
    fail('Informe "stock" como um n\xFAmero n\xE3o negativo (aceita decimais).', 422, "invalid_stock");
  }
  if (await q.one("SELECT id FROM products WHERE id = ?", [id]) === null) {
    fail("Produto n\xE3o encontrado.", 404, "not_found");
  }
  const r = await gravarProdutoDoErp(id, { stock });
  const depois = await q.one("SELECT stock FROM products WHERE id = ?", [id]);
  jsonOk(res, {
    ok: true,
    id,
    stock: Number(depois?.stock ?? 0),
    applied: r.applied,
    ignored: r.ignored,
    warnings: r.warnings
  });
}));
v1Routes.get("/orders", h(async (req, res) => {
  await requireApiKey(req);
  const where = [];
  const params = [];
  const status = queryStr(req, "status", "", 20);
  if (STATUS_PEDIDO2.includes(status)) {
    where.push("status = ?");
    params.push(status);
  }
  const emHoraLocal = mysqlDateTime;
  const since = queryStr(req, "since", "", 40);
  if (since !== "") {
    const quando = emHoraLocal(since);
    if (quando !== null) {
      where.push("created_at >= ?");
      params.push(quando);
    }
  }
  const updatedSince = queryStr(req, "updatedSince", "", 40);
  if (updatedSince !== "") {
    const quando = emHoraLocal(updatedSince);
    if (quando !== null) {
      where.push("updated_at >= ?");
      params.push(quando);
    }
  }
  const ordem = updatedSince !== "" ? "updated_at DESC" : "created_at DESC";
  const orders = await q.all(
    `SELECT * FROM orders${where.length ? " WHERE " + where.join(" AND ") : ""}
      ORDER BY ${ordem} LIMIT 200`,
    params
  );
  const items = /* @__PURE__ */ new Map();
  if (orders.length) {
    const ids = orders.map((o) => o.id);
    for (const i of await q.all(
      `SELECT * FROM order_items WHERE order_id IN (${placeholders(ids.length)}) ORDER BY id ASC`,
      ids
    )) {
      const key = String(i.order_id);
      const list = items.get(key);
      if (list) list.push(i);
      else items.set(key, [i]);
    }
  }
  const notas = await invoicesPorPedido(orders.map((o) => o.id));
  jsonOk(res, {
    orders: orders.map((o) => orderRowToApi(
      o,
      items.get(String(o.id)) ?? [],
      notas.get(String(o.id)) ?? []
    ))
  });
}));
v1Routes.get("/orders/:id", h(async (req, res) => {
  await requireApiKey(req);
  const o = await q.one("SELECT * FROM orders WHERE id = ?", [req.params.id]);
  if (o === null) fail("Pedido n\xE3o encontrado.", 404, "not_found");
  const items = await q.all("SELECT * FROM order_items WHERE order_id = ? ORDER BY id ASC", [req.params.id]);
  const notas = await q.all(
    `SELECT ${COLUNAS_DA_NOTA} FROM order_invoices WHERE order_id = ?
      ORDER BY issued_at ASC, nfe_key ASC`,
    [req.params.id]
  );
  jsonOk(res, { order: orderRowToApi(o, items, notas) });
}));
v1Routes.patch("/orders/:id", h(async (req, res) => {
  await requireApiKey(req);
  const status = bodyStr(body(req), "status", "", 20);
  if (!STATUS_PEDIDO2.includes(status)) fail("Status inv\xE1lido.", 422, "invalid_status");
  const t = transicaoDeStatus(status, bodyStr(body(req), "cancelReason", "", 200), "erp");
  if (await q.run(
    `UPDATE orders SET ${t.sql} WHERE id = ?`,
    [...t.params, req.params.id]
  ) === 0) {
    fail("Pedido n\xE3o encontrado.", 404, "not_found");
  }
  fireWebhooks("order.status_changed", { orderId: req.params.id, status });
  jsonOk(res, { ok: true });
}));
function problemaComANota(linha, pedidoId) {
  if (String(linha.order_id) !== pedidoId) {
    return {
      erro: `Esta chave de NF-e j\xE1 est\xE1 registrada no pedido ${String(linha.order_id)}. Uma chave pertence a um pedido s\xF3.`,
      status: 409,
      codigo: "invoice_key_conflict"
    };
  }
  if (String(linha.status) === "canceled") {
    return {
      erro: "Esta nota fiscal est\xE1 cancelada e n\xE3o volta a valer por reenvio. Emita uma nota nova, com chave nova.",
      status: 409,
      codigo: "invoice_canceled"
    };
  }
  return { erro: "", status: 200, codigo: "" };
}
__name(problemaComANota, "problemaComANota");
v1Routes.post("/orders/:id/invoices", h(async (req, res) => {
  await requireApiKey(req);
  const pedidoId = String(req.params.id ?? "");
  const form = await lerMultipart(req, TETO_CORPO);
  if (form.erro !== "") fail(form.erro, form.status, form.codigo);
  if (await q.one("SELECT id FROM orders WHERE id = ?", [pedidoId]) === null) {
    fail("Pedido n\xE3o encontrado.", 404, "not_found");
  }
  const chave = String(form.campos.key ?? "").trim();
  if (!chaveDeNfeValida(chave)) {
    fail(
      "A chave de acesso da NF-e precisa ter exatamente 44 d\xEDgitos, sem espa\xE7os nem m\xE1scara.",
      422,
      "invalid_nfe_key"
    );
  }
  const inteiro = /* @__PURE__ */ __name((valor2) => /^\d{1,9}$/.test(valor2.trim()) ? Number(valor2) : -1, "inteiro");
  const numero3 = inteiro(String(form.campos.number ?? ""));
  if (numero3 < 0) fail('Informe "number" como um n\xFAmero inteiro.', 422, "invalid_invoice");
  const serie = inteiro(String(form.campos.series ?? ""));
  if (serie < 0) fail('Informe "series" como um n\xFAmero inteiro.', 422, "invalid_invoice");
  const emitidaEm = String(form.campos.issuedAt ?? "").trim();
  const emitidaComFuso = /(?:Z|[+-]\d{2}:?\d{2})$/.test(emitidaEm);
  const emitidaLocal = emitidaComFuso ? mysqlDateTime(emitidaEm) : null;
  if (emitidaLocal === null) {
    fail(
      'Informe "issuedAt" em ISO 8601 COM fuso (ex.: 2026-09-22T14:32:10-03:00).',
      422,
      "invalid_invoice"
    );
  }
  const valorBruto = String(form.campos.totalAmount ?? "").trim().replace(",", ".");
  if (!/^\d{1,10}(\.\d{1,2})?$/.test(valorBruto)) {
    fail('Informe "totalAmount" como decimal (ex.: "1234.56").', 422, "invalid_invoice");
  }
  const xml = form.arquivos.xml;
  const pdf = form.arquivos.pdf;
  if (xml === void 0) fail('Envie o XML processado no campo "xml".', 422, "invalid_invoice");
  if (pdf === void 0) fail('Envie o DANFE no campo "pdf".', 422, "invalid_invoice");
  if (xml.bytes.length > TETO_XML) {
    fail(`O XML tem ${Math.round(xml.bytes.length / 1024)} KB; o m\xE1ximo \xE9 1 MB.`, 413, "file_too_large");
  }
  if (pdf.bytes.length > TETO_PDF) {
    fail(`O PDF tem ${Math.round(pdf.bytes.length / 1024)} KB; o m\xE1ximo \xE9 2 MB.`, 413, "file_too_large");
  }
  const problemaXml = problemaNoXml(xml.bytes);
  if (problemaXml !== "") fail(problemaXml, 415, "unsupported_media_type");
  const problemaPdf = problemaNoPdf(pdf.bytes);
  if (problemaPdf !== "") fail(problemaPdf, 415, "unsupported_media_type");
  const existente = await q.one(
    `SELECT ${COLUNAS_DA_NOTA} FROM order_invoices WHERE nfe_key = ?`,
    [chave]
  );
  if (existente !== null) {
    const p = problemaComANota(existente, pedidoId);
    if (p.erro !== "") fail(p.erro, p.status, p.codigo);
  }
  const tokenXml = novoToken();
  const tokenPdf = novoToken();
  await guardarArquivoDaNota(tokenXml, "xml", xml.bytes);
  await guardarArquivoDaNota(tokenPdf, "pdf", pdf.bytes);
  const descartarNovos = /* @__PURE__ */ __name(async () => {
    await apagarArquivoDaNota(tokenXml, "xml");
    await apagarArquivoDaNota(tokenPdf, "pdf");
  }, "descartarNovos");
  let criada = existente === null;
  if (criada) {
    try {
      await q.run(
        `INSERT INTO order_invoices
           (nfe_key, order_id, number, series, issued_at, total_amount, status, xml_token, pdf_token)
         VALUES (?, ?, ?, ?, ?, ?, 'authorized', ?, ?)`,
        [chave, pedidoId, numero3, serie, emitidaLocal, valorBruto, tokenXml, tokenPdf]
      );
    } catch (e) {
      if (e?.code !== "ER_DUP_ENTRY") {
        await descartarNovos();
        throw e;
      }
      criada = false;
    }
  }
  if (!criada) {
    const atual = await q.one(
      `SELECT ${COLUNAS_DA_NOTA} FROM order_invoices WHERE nfe_key = ?`,
      [chave]
    );
    if (atual === null) {
      await descartarNovos();
      fail("N\xE3o foi poss\xEDvel gravar a nota. Tente novamente.", 409, "invoice_key_conflict");
    }
    const p = problemaComANota(atual, pedidoId);
    if (p.erro !== "") {
      await descartarNovos();
      fail(p.erro, p.status, p.codigo);
    }
    const trocadas = await q.run(
      `UPDATE order_invoices
          SET number = ?, series = ?, issued_at = ?, total_amount = ?,
              xml_token = ?, pdf_token = ?
        WHERE nfe_key = ? AND order_id = ? AND status = 'authorized'`,
      [numero3, serie, emitidaLocal, valorBruto, tokenXml, tokenPdf, chave, pedidoId]
    );
    if (trocadas === 0) {
      await descartarNovos();
      fail(
        "Esta nota fiscal est\xE1 cancelada e n\xE3o volta a valer por reenvio.",
        409,
        "invoice_canceled"
      );
    }
    await apagarArquivoDaNota(String(atual.xml_token), "xml");
    await apagarArquivoDaNota(String(atual.pdf_token), "pdf");
  }
  const gravada = await q.one(
    `SELECT ${COLUNAS_DA_NOTA} FROM order_invoices WHERE nfe_key = ?`,
    [chave]
  );
  jsonOk(res, { invoice: invoiceRowToApi(gravada ?? {}) }, criada ? 201 : 200);
}));
v1Routes.patch("/orders/:id/invoices/:key", h(async (req, res) => {
  await requireApiKey(req);
  const status = bodyStr(body(req), "status", "", 20);
  if (status !== "canceled") {
    fail(
      'A \xFAnica mudan\xE7a aceita \xE9 {"status": "canceled"}. Nota autorizada n\xE3o volta atr\xE1s por aqui.',
      422,
      "invalid_status"
    );
  }
  const chave = String(req.params.key ?? "").trim();
  if (!chaveDeNfeValida(chave)) {
    fail("A chave de acesso da NF-e precisa ter exatamente 44 d\xEDgitos.", 422, "invalid_nfe_key");
  }
  const pedidoId = String(req.params.id ?? "");
  const nota = await q.one(
    `SELECT ${COLUNAS_DA_NOTA} FROM order_invoices WHERE nfe_key = ? AND order_id = ?`,
    [chave, pedidoId]
  );
  if (nota === null) fail("Nota fiscal n\xE3o encontrada neste pedido.", 404, "not_found");
  if (String(nota.status) !== "canceled") {
    await q.run(
      `UPDATE order_invoices SET status = 'canceled', canceled_at = NOW()
        WHERE nfe_key = ? AND order_id = ?`,
      [chave, pedidoId]
    );
  }
  const depois = await q.one(
    `SELECT ${COLUNAS_DA_NOTA} FROM order_invoices WHERE nfe_key = ?`,
    [chave]
  );
  jsonOk(res, { invoice: invoiceRowToApi(depois ?? {}) });
}));
v1Routes.get("/invoices/:arquivo", h(async (req, res) => {
  const m = /^([0-9a-f]{48})\.(xml|pdf)$/.exec(String(req.params.arquivo ?? ""));
  if (m === null || !tokenValido(m[1])) fail("Nota fiscal n\xE3o encontrada.", 404, "not_found");
  const token = m[1];
  const extensao = m[2];
  const coluna = extensao === "xml" ? "xml_token" : "pdf_token";
  const nota = await q.one(
    `SELECT i.nfe_key, i.number, i.series, i.status, o.customer_id
       FROM order_invoices i
       JOIN orders o ON o.id = i.order_id
      WHERE i.${coluna} = ?`,
    [token]
  );
  if (nota === null) fail("Nota fiscal n\xE3o encontrada.", 404, "not_found");
  const daIntegracao = (req.get("Authorization") ?? "") !== "" && await currentApiKey(req) !== null;
  const daLoja = daIntegracao || await currentAdmin(req) !== null;
  const clienteId = currentCustomerId(req);
  const doComprador = clienteId !== null && nota.customer_id !== null && Number(nota.customer_id) === clienteId;
  if (!daLoja && !doComprador) {
    if (clienteId === null) {
      fail("Entre na sua conta para baixar a nota fiscal deste pedido.", 401, "unauthenticated");
    }
    fail("Nota fiscal n\xE3o encontrada.", 404, "not_found");
  }
  if (!daLoja && String(nota.status) === "canceled") {
    fail(
      "Esta nota fiscal foi cancelada. Se houver nota nova para este pedido, ela aparece na sua conta.",
      404,
      "not_found"
    );
  }
  const bytes = await lerArquivoDaNota(token, extensao);
  if (bytes === null) fail("O arquivo desta nota fiscal n\xE3o est\xE1 mais dispon\xEDvel.", 404, "not_found");
  res.setHeader("X-Robots-Tag", "noindex, nofollow, noarchive");
  res.setHeader("Cache-Control", "no-store, private");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader(
    "Content-Type",
    extensao === "xml" ? "application/xml; charset=utf-8" : "application/pdf"
  );
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="nota-fiscal-${Number(nota.number) || 0}-${Number(nota.series) || 0}.${extensao}"`
  );
  res.send(bytes);
}));
v1Routes.get("/customers", h(async (req, res) => {
  await requireApiKey(req);
  const rows = await q.all(
    `SELECT c.id, c.name, c.email, c.phone, c.created_at,
            COUNT(o.id) AS orders_count,
            COALESCE(SUM(CASE WHEN o.status <> 'canceled' THEN o.total ELSE 0 END), 0) AS total_spent
       FROM customers c
       LEFT JOIN orders o ON o.customer_id = c.id
      GROUP BY c.id, c.name, c.email, c.phone, c.created_at
      ORDER BY c.created_at DESC
      LIMIT 500`
  );
  jsonOk(res, {
    customers: rows.map((c) => ({
      id: String(c.id),
      name: c.name,
      email: c.email,
      phone: c.phone,
      ordersCount: Number(c.orders_count) || 0,
      totalSpent: Number(c.total_spent) || 0,
      createdAt: iso(c.created_at)
    }))
  });
}));

// server/src/routes/webhooks.ts
var import_express5 = require("express");
var import_mercadopago3 = require("mercadopago");
init_db();
init_http();
var webhookRoutes = (0, import_express5.Router)();
var TOLERANCIA_SEGUNDOS = 300;
function tempoDentroDaJanela(ts, agora = Date.now()) {
  if (!/^\d+$/.test(ts)) return false;
  const n = Number(ts);
  if (!Number.isFinite(n) || n <= 0) return false;
  const emMs = n > 1e11 ? n : n * 1e3;
  return Math.abs(agora - emMs) / 1e3 <= TOLERANCIA_SEGUNDOS;
}
__name(tempoDentroDaJanela, "tempoDentroDaJanela");
function carimboDaAssinatura(xSignature) {
  const bruto = Array.isArray(xSignature) ? xSignature[0] : xSignature;
  const m = /(?:^|,)\s*ts\s*=\s*([^,\s]+)/.exec(String(bruto ?? ""));
  return m ? m[1] : "";
}
__name(carimboDaAssinatura, "carimboDaAssinatura");
function conferirAssinatura(req, cred, dataId) {
  if (cred.webhookSecret === "") {
    return { ok: false, motivo: "webhookSecret n\xE3o cadastrado em Painel \u2192 Integra\xE7\xF5es" };
  }
  try {
    import_mercadopago3.WebhookSignatureValidator.validate({
      xSignature: req.headers["x-signature"],
      xRequestId: req.headers["x-request-id"],
      dataId,
      secret: cred.webhookSecret
    });
  } catch (e) {
    if (e instanceof import_mercadopago3.InvalidWebhookSignatureError) {
      return { ok: false, motivo: e.reason };
    }
    return { ok: false, motivo: e instanceof Error ? e.message : String(e) };
  }
  const ts = carimboDaAssinatura(req.headers["x-signature"]);
  if (!tempoDentroDaJanela(ts)) {
    return { ok: false, motivo: `carimbo fora da janela de ${TOLERANCIA_SEGUNDOS}s (ts=${ts})` };
  }
  return { ok: true };
}
__name(conferirAssinatura, "conferirAssinatura");
webhookRoutes.post("/mercadopago", h(async (req, res) => {
  const corpo = req.body ?? {};
  const idQuery = queryStr(req, "data.id", "", 64) || queryStr(req, "id", "", 64);
  const idCorpo = corpo.data?.id === void 0 || corpo.data?.id === null ? "" : String(corpo.data.id);
  const dataId = idQuery || idCorpo;
  const cred = await credenciais();
  if (cred === null) {
    console.error("[queops] webhook do Mercado Pago recebido sem credenciais cadastradas");
    res.status(200).json({ ok: false, ignorado: "sem credenciais" });
    return;
  }
  const assinatura = conferirAssinatura(req, cred, idQuery);
  if (assinatura.ok === false) {
    console.error(
      "[queops] webhook do Mercado Pago com assinatura inv\xE1lida:",
      assinatura.motivo,
      "\xB7 x-request-id:",
      String(req.headers["x-request-id"] ?? "\u2014")
    );
    res.status(401).json({ error: { code: "invalid_signature", message: "Assinatura inv\xE1lida." } });
    return;
  }
  const tipo = String(corpo.type ?? corpo.action ?? "");
  if (dataId === "") {
    res.status(200).json({ ok: true, ignorado: "sem data.id" });
    return;
  }
  const real = await consultarPedido(dataId, cred);
  if (real === null) {
    res.status(500).json({ error: { code: "lookup_failed", message: "N\xE3o foi poss\xEDvel consultar o pagamento." } });
    return;
  }
  let orderId = real.orderId;
  if (orderId === "") {
    const linha = await q.one("SELECT id FROM orders WHERE payment_ref = ?", [dataId]);
    orderId = linha ? String(linha.id) : "";
  }
  if (orderId === "") {
    console.error("[queops] webhook do Mercado Pago sem pedido correspondente:", dataId, tipo);
    res.status(200).json({ ok: true, ignorado: "pedido n\xE3o encontrado" });
    return;
  }
  const aplicado = await aplicarPagamento({
    orderId,
    status: real.status,
    detalhe: real.detalhe,
    provedor: PROVEDOR,
    ref: dataId,
    // O que o provedor confirmou de fato: bandeira, parcelas e valor pago.
    bandeira: real.bandeira,
    parcelas: real.parcelas,
    valorPago: real.valorPago
  });
  console.log(
    `[queops] webhook ${PROVEDOR}: pedido ${orderId} \u2192 ${real.status} (${real.detalhe})`,
    aplicado.mudou ? "\xB7 aplicado" : "\xB7 sem mudan\xE7a",
    aplicado.estoqueDevolvido ? "\xB7 estoque devolvido" : ""
  );
  res.status(200).json({ ok: true });
}));

// server/src/session.ts
var import_node_crypto6 = require("node:crypto");
init_config();
init_db();
var COOKIE_NAME = "qp_session";
var ROTATE_AFTER_MS = 30 * 60 * 1e3;
var GC_DAYS = 14;
function newId() {
  return (0, import_node_crypto6.randomBytes)(32).toString("hex");
}
__name(newId, "newId");
var Session = class {
  static {
    __name(this, "Session");
  }
  id = null;
  data = {};
  /** Campo declarado à mão (e não como parâmetro do construtor) porque o Node
   *  roda estes arquivos apagando só os tipos, sem transformar parâmetros. */
  res;
  constructor(res) {
    this.res = res;
  }
  setCookie(id) {
    this.res.cookie(COOKIE_NAME, id, {
      path: "/",
      httpOnly: true,
      // inacessível a JavaScript → imune a roubo por XSS
      secure: config.secureCookies,
      // só trafega em HTTPS
      sameSite: "lax"
      // barra envio em requisições cross-site
      // sem maxAge/expires: cookie de sessão, morre ao fechar o navegador
    });
  }
  clearCookie() {
    this.res.clearCookie(COOKIE_NAME, {
      path: "/",
      httpOnly: true,
      secure: config.secureCookies,
      sameSite: "lax"
    });
  }
  /** Carrega a sessão apontada pelo cookie, se ela existir. */
  async load(cookieId) {
    if (!cookieId || !/^[0-9a-f]{64}$/.test(cookieId)) return;
    const row = await q.one("SELECT payload FROM sessions WHERE id = ?", [cookieId]);
    if (row === null) return;
    this.id = cookieId;
    try {
      const parsed = JSON.parse(String(row.payload));
      if (parsed && typeof parsed === "object") this.data = parsed;
    } catch {
      this.data = {};
    }
    if (Date.now() - (this.data.createdAt ?? 0) > ROTATE_AFTER_MS) {
      await this.regenerate();
    }
  }
  /** Grava o estado atual, criando a sessão (e o cookie) se ainda não existir. */
  async save() {
    if (this.id === null) {
      this.id = newId();
      this.data.createdAt ??= Date.now();
      this.setCookie(this.id);
    }
    await q.run(
      `INSERT INTO sessions (id, payload) VALUES (?, ?)
       ON DUPLICATE KEY UPDATE payload = VALUES(payload), updated_at = NOW()`,
      [this.id, JSON.stringify(this.data)]
    );
    if (Math.random() < 5e-3) {
      await q.run(`DELETE FROM sessions WHERE updated_at < (NOW() - INTERVAL ${GC_DAYS} DAY)`).catch(() => 0);
    }
  }
  /**
   * Troca o identificador preservando os dados — chamado em todo login e
   * logout, para que um id capturado antes da autenticação não sirva depois.
   */
  async regenerate() {
    const antigo = this.id;
    this.id = newId();
    this.data.createdAt = Date.now();
    this.setCookie(this.id);
    await q.run(
      `INSERT INTO sessions (id, payload) VALUES (?, ?)
       ON DUPLICATE KEY UPDATE payload = VALUES(payload), updated_at = NOW()`,
      [this.id, JSON.stringify(this.data)]
    );
    if (antigo) await q.run("DELETE FROM sessions WHERE id = ?", [antigo]);
  }
  /** Apaga a sessão inteira e o cookie. */
  async destroy() {
    if (this.id) await q.run("DELETE FROM sessions WHERE id = ?", [this.id]);
    this.id = null;
    this.data = {};
    this.clearCookie();
  }
};
function parseCookies(req) {
  const header = req.headers.cookie;
  const out = {};
  if (!header) return out;
  for (const part of header.split(";")) {
    const eq = part.indexOf("=");
    if (eq < 1) continue;
    const name = part.slice(0, eq).trim();
    const value = part.slice(eq + 1).trim();
    if (name !== "") {
      try {
        out[name] = decodeURIComponent(value);
      } catch {
        out[name] = value;
      }
    }
  }
  return out;
}
__name(parseCookies, "parseCookies");
async function sessionMiddleware(req, res, next) {
  const s = new Session(res);
  req.qp = s;
  try {
    await s.load(parseCookies(req)[COOKIE_NAME]);
    next();
  } catch (e) {
    next(e);
  }
}
__name(sessionMiddleware, "sessionMiddleware");

// server/src/app.ts
function createApp() {
  const app = (0, import_express6.default)();
  app.disable("x-powered-by");
  if (config.trustProxy) app.set("trust proxy", true);
  app.use((0, import_compression.default)());
  app.use((req, res, next) => {
    const proto = req.get("X-Forwarded-Proto");
    if (config.isProd && proto !== void 0 && proto.split(",")[0].trim() === "http") {
      res.redirect(301, "https://" + req.get("Host") + req.originalUrl);
      return;
    }
    next();
  });
  app.use((req, res, next) => {
    const isApi = req.path === "/api" || req.path.startsWith("/api/");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("Content-Security-Policy", isApi ? CSP_API : CSP_LOJA);
    if (!isApi) {
      res.setHeader("Permissions-Policy", "geolocation=(), microphone=(), camera=(), payment=()");
    }
    if (config.isProd && process.env.HSTS === "true") {
      res.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
    }
    next();
  });
  const api = import_express6.default.Router();
  api.use("/admin/midia", import_express6.default.json({ limit: "6mb" }));
  api.use(/^\/v1\/products\/[^/]+\/imagem$/, import_express6.default.json({ limit: "6mb" }));
  api.use(import_express6.default.json({ limit: "1mb" }));
  api.use((err, _req, res, next) => {
    if (err instanceof SyntaxError) {
      jsonOk(res, { error: { code: "invalid_json", message: "Corpo da requisi\xE7\xE3o n\xE3o \xE9 um JSON v\xE1lido." } }, 400);
      return;
    }
    next(err);
  });
  api.use(sessionMiddleware);
  api.use((req, _res, next) => {
    const servidorAServidor = req.path.startsWith("/v1/") || req.path.startsWith("/webhooks/");
    if (!servidorAServidor) requireCsrf(req);
    next();
  });
  api.use("/webhooks", webhookRoutes);
  api.use("/v1", v1Routes);
  api.use("/admin", adminRoutes);
  api.use("/account", accountRoutes);
  api.use("/", publicRoutes);
  api.use((_req, _res, next) => {
    next(new ApiError("Endpoint n\xE3o encontrado.", 404, "not_found"));
  });
  app.use("/api", api);
  app.use(
    "/midia",
    import_express6.default.static(pastaDeMidia(), {
      index: false,
      fallthrough: true,
      setHeaders(res) {
        res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
      }
    })
  );
  app.use("/midia", (_req, res) => {
    res.status(404).type("text/plain").send("Imagem n\xE3o encontrada.");
  });
  const publicDir = import_node_path5.default.resolve(process.cwd(), config.publicDir);
  const indexHtml = import_node_path5.default.join(publicDir, "index.html");
  app.use(
    import_express6.default.static(publicDir, {
      index: false,
      // o fallback abaixo é que decide quem recebe o index.html
      etag: true,
      lastModified: true,
      setHeaders(res, filePath) {
        if (/-[A-Za-z0-9_-]{8,}\.(js|css|woff2?)$/.test(filePath)) {
          res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
          return;
        }
        if (/\.(png|jpe?g|webp|avif|gif|svg|ico)$/i.test(filePath)) {
          res.setHeader("Cache-Control", "public, max-age=2592000");
          return;
        }
        if (/\.woff2?$/i.test(filePath)) {
          res.setHeader("Cache-Control", "public, max-age=31536000");
          return;
        }
        res.setHeader("Cache-Control", "no-cache");
      }
    })
  );
  app.use((req, res, next) => {
    if (req.method !== "GET" && req.method !== "HEAD") {
      next();
      return;
    }
    if (!(0, import_node_fs5.existsSync)(indexHtml)) {
      res.status(500).type("text/plain").send(
        `Front-end n\xE3o encontrado. Rode \`npm run build\` e confirme que a pasta "${config.publicDir}" est\xE1 ao lado do servidor.`
      );
      return;
    }
    res.setHeader("Cache-Control", "no-cache");
    res.sendFile(indexHtml);
  });
  app.use((err, req, res, _next) => {
    const isApi = req.path === "/api" || req.path.startsWith("/api/");
    if (err instanceof ApiError) {
      if (isApi) {
        jsonOk(res, { error: { code: err.code, message: err.message } }, err.status);
      } else {
        res.status(err.status).type("text/plain").send(err.message);
      }
      return;
    }
    console.error("[queops]", err);
    const codigoSql = err?.code ?? "";
    if (codigoSql === "ER_BAD_FIELD_ERROR" || codigoSql === "ER_NO_SUCH_TABLE") {
      const aviso = "O banco de dados est\xE1 desatualizado em rela\xE7\xE3o ao c\xF3digo. Rode a migra\xE7\xE3o (`node migrate.js` na pasta da aplica\xE7\xE3o, ou `npm run migrar`) e tente de novo.";
      if (isApi) {
        jsonOk(res, { error: { code: "schema_outdated", message: aviso } }, 500);
      } else {
        res.status(500).type("text/plain").send(aviso);
      }
      return;
    }
    const message = config.isProd ? "Erro interno. Tente novamente em instantes." : err instanceof Error ? err.message : String(err);
    if (isApi) {
      jsonOk(res, { error: { code: "internal_error", message } }, 500);
    } else {
      res.status(500).type("text/plain").send(message);
    }
  });
  return app;
}
__name(createApp, "createApp");

// server/src/index.ts
init_config();
init_db();
async function main() {
  const problemas = configProblems();
  if (problemas.length) {
    console.error("Configura\xE7\xE3o incompleta \u2014 a loja n\xE3o vai subir:");
    for (const p of problemas) console.error("  \xB7 " + p);
    console.error("\nDefina as vari\xE1veis em hPanel \u2192 Avan\xE7ado \u2192 Node.js \u2192 Environment variables");
    console.error("(ou num arquivo .env, em desenvolvimento). Veja o .env.example.");
    process.exit(1);
  }
  for (const aviso of configWarnings()) console.error("[queops] ATEN\xC7\xC3O: " + aviso);
  try {
    await q.one("SELECT 1 AS ok");
  } catch (e) {
    const err = e;
    console.error("N\xE3o foi poss\xEDvel conectar ao MySQL:", err.code ?? "", err.message ?? err);
    console.error("Confira DB_HOST, DB_NAME, DB_USER e DB_PASS. Na Hostinger, o host \xE9 localhost");
    console.error("e o nome do banco/usu\xE1rio leva o prefixo da conta (ex.: u123456789_queops).");
    process.exit(1);
  }
  if (process.env.AUTO_MIGRAR !== "false") {
    try {
      const { sincronizarEstrutura: sincronizarEstrutura2 } = await Promise.resolve().then(() => (init_schema(), schema_exports));
      const { tabelas, colunas, indices, convertidas } = await sincronizarEstrutura2(
        (m) => console.log("[queops]" + m)
      );
      if (tabelas > 0 || colunas > 0 || indices > 0 || convertidas > 0) {
        console.log(
          `[queops] banco atualizado na subida: ${tabelas} tabela(s), ${colunas} coluna(s), ${indices} \xEDndice(s), ${convertidas} coluna(s) convertida(s).`
        );
      }
    } catch (e) {
      const err = e;
      console.error(
        "[queops] n\xE3o consegui conferir a estrutura do banco:",
        err.code ?? "",
        err.message ?? e
      );
      console.error("[queops] rode `node migrate.js` se o checkout reclamar de banco desatualizado.");
    }
  }
  const app = createApp();
  const server = app.listen(config.port, config.host, () => {
    console.log(`[queops] no ar em http://${config.host}:${config.port} (${config.env})`);
  });
  const shutdown = /* @__PURE__ */ __name((sinal) => {
    console.log(`[queops] recebi ${sinal}, encerrando\u2026`);
    server.close(() => {
      void closePool().finally(() => process.exit(0));
    });
    setTimeout(() => process.exit(0), 8e3).unref();
  }, "shutdown");
  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
}
__name(main, "main");
main().catch((e) => {
  console.error("[queops] falha ao iniciar:", e);
  process.exit(1);
});
//# sourceMappingURL=app.js.map
