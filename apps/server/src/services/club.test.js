import test from "node:test"
import assert from "node:assert/strict"
import { generateKeyPairSync, randomUUID, sign } from "node:crypto"
import express from "express"
import { createClubSso } from "./club-sso.js"
import { clubRoutes } from "./club.js"

const CLUB = "https://club.futile.studio"
const { publicKey, privateKey } = generateKeyPairSync("ed25519")
const jwk = { ...publicKey.export({ format: "jwk" }), kid: "k1" }
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url")
const now = () => Math.floor(Date.now() / 1000)

function token(claims) {
  const head = b64({ alg: "EdDSA", kid: "k1", typ: "JWT" })
  const body = b64({ iss: CLUB, aud: "katze", sub: "u-1", email: "a@b.c", name: "Mittens", iat: now(), exp: now() + 120, jti: randomUUID(), ...claims })
  return `${head}.${body}.${sign(null, Buffer.from(`${head}.${body}`), privateKey).toString("base64url")}`
}

async function server(t) {
  const club = createClubSso({ client: "katze", publicUrl: "http://localhost:5178", fetchKeys: async () => ({ keys: [jwk] }) })
  const app = express().use(clubRoutes(club))
  const srv = app.listen(0)
  t.after(() => srv.close())
  await new Promise((r) => srv.once("listening", r))
  return `http://127.0.0.1:${srv.address().port}`
}

test("start sets the state cookie and sends the player to Club", async (t) => {
  const base = await server(t)
  const res = await fetch(`${base}/auth/club/start`, { redirect: "manual" })
  const url = new URL(res.headers.get("location"))
  assert.equal(url.origin + url.pathname, `${CLUB}/sso/authorize`)
  assert.equal(url.searchParams.get("client"), "katze")
  assert.equal(url.searchParams.get("redirect_uri"), "http://localhost:5178/auth/club/callback")
  const cookie = res.headers.get("set-cookie")
  assert.match(cookie, new RegExp(`^club_sso_state=${url.searchParams.get("state")};`))
  assert.match(cookie, /Path=\/auth\/club/)
  assert.match(cookie, /HttpOnly/)
  assert.match(cookie, /SameSite=Lax/)
  assert.match(cookie, /Max-Age=600/)
})

test("callback with a good token hands { sub, name } to the page", async (t) => {
  const base = await server(t)
  const state = "s".repeat(32)
  const res = await fetch(`${base}/auth/club/callback?token=${token({ nonce: state })}&state=${state}`, {
    redirect: "manual",
    headers: { cookie: `club_sso_state=${state}` },
  })
  assert.equal(res.headers.get("location"), "/")
  const cookies = res.headers.getSetCookie()
  assert.ok(cookies.some((c) => c.startsWith("club_sso_state=;")), "state cookie cleared")
  const handoff = cookies.find((c) => c.startsWith("katze_club="))
  assert.deepEqual(JSON.parse(decodeURIComponent(handoff.split(";")[0].slice("katze_club=".length))), { sub: "u-1", name: "Mittens" })
})

test("callback with a bad state redirects home flagged, hands nothing over", async (t) => {
  const base = await server(t)
  const state = "s".repeat(32)
  const res = await fetch(`${base}/auth/club/callback?token=${token({ nonce: state })}&state=${state}`, {
    redirect: "manual",
    headers: { cookie: `club_sso_state=${"x".repeat(32)}` },
  })
  assert.equal(res.headers.get("location"), "/?club=failed")
  assert.ok(!res.headers.getSetCookie().some((c) => c.startsWith("katze_club=")))
})
