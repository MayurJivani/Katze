/**
 * "Sign in with Futile Club" (Club repo, SSO.md, category 3). Katze has no
 * accounts: the callback hands { sub, name } to the browser in a short cookie,
 * the home screen keeps it with the rest of the player's local session and
 * fills the name in. Playing without Club stays the default.
 */
import { Router } from "express"
import { STATE_COOKIE } from "./club-sso.js"

export const HANDOFF_COOKIE = "katze_club"

const cookies = (req) =>
  Object.fromEntries(
    (req.headers.cookie ?? "").split(";").map((c) => {
      const i = c.indexOf("=")
      return [c.slice(0, i).trim(), decodeURIComponent(c.slice(i + 1).trim())]
    }),
  )

/** @param {ReturnType<import("./club-sso.js").createClubSso>} club */
export function clubRoutes(club) {
  const router = Router()
  const secureFor = (req) => req.secure || req.get("x-forwarded-proto") === "https" || club.callback.startsWith("https:")

  router.get("/auth/club/start", (req, res) => {
    const { url, state } = club.start()
    res.cookie(STATE_COOKIE, state, { httpOnly: true, secure: secureFor(req), sameSite: "lax", maxAge: 600_000, path: "/auth/club" })
    res.redirect(302, url)
  })

  router.get("/auth/club/callback", async (req, res) => {
    const secure = secureFor(req)
    res.clearCookie(STATE_COOKIE, { httpOnly: true, secure, sameSite: "lax", path: "/auth/club" })
    let player
    try {
      player = await club.finish(req.query, cookies(req)[STATE_COOKIE])
    } catch (err) {
      console.warn("[katze] club sign-in failed:", err.message)
      return res.redirect(302, "/?club=failed")
    }
    // Readable by the page on purpose: the home screen moves it into localStorage and clears it.
    res.cookie(HANDOFF_COOKIE, JSON.stringify({ sub: player.sub, name: player.name }), { secure, sameSite: "lax", maxAge: 60_000, path: "/" })
    res.redirect(302, "/")
  })

  return router
}
