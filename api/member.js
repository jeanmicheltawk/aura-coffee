/* Member side: activate the card with a passkey (Face ID / fingerprint), unlock it, get a living QR.
   There is no username and no password anywhere. The card lives on one phone. */
import {
  generateRegistrationOptions, verifyRegistrationResponse,
  generateAuthenticationOptions, verifyAuthenticationResponse,
} from "@simplewebauthn/server";
import { q, handler, fail, sign, verify, signQr, rp, sha, beirut, hhmm, settings, isOpen, nowDec, UNLOCK_SEC, rid } from "./_lib.js";

async function inviteFor(token) {
  const r = await q(`select i.pass_id, i.expires_at, i.used_at, p.name, p.status, p.expires_at as pass_exp
    from invites i join passes p on p.id = i.pass_id where i.token_hash = $1`, [sha(token)]);
  const i = r[0];
  if (!i) throw fail(404, "invite_unknown");
  if (i.used_at) throw fail(410, "invite_used");
  if (new Date(i.expires_at) < new Date()) throw fail(410, "invite_expired");
  if (i.status === "suspended") throw fail(403, "suspended");
  return i;
}

async function cardInfo(passId) {
  const r = await q(`select id, name, photo, status, expires_at, activated_at from passes where id = $1`, [passId]);
  const p = r[0]; if (!p) throw fail(404, "no_pass");
  const s = await settings(), now = beirut();
  const used = await q(`select at from redemptions where pass_id = $1 and day = $2`, [passId, now.day]);
  const visits = await q(`select count(*)::int as n from redemptions where pass_id = $1`, [passId]);
  return {
    id: p.id, name: p.name, photo: p.photo, status: p.status,
    expires: new Date(p.expires_at).toISOString(), expired: new Date(p.expires_at) < new Date(),
    usedToday: used[0] ? hhmm(used[0].at) : null, visits: visits[0].n,
    open: s.open, close: s.close, hour: nowDec(now), inWindow: isOpen(s, now),
  };
}

export default handler({
  /* public: coffee hours for the intro screen */
  async info() { const s = await settings(); return { open: s.open, close: s.close }; },

  /* 1. Customer scanned the activation QR at the counter */
  async invite({ token }, req) {
    const i = await inviteFor(token);
    const { rpID, rpName } = rp(req);
    const opts = await generateRegistrationOptions({
      rpName, rpID,
      userName: i.name, userDisplayName: `${i.name} · AURA Coffee`,
      userID: new TextEncoder().encode(i.pass_id + "." + rid(4)),
      attestationType: "none",
      authenticatorSelection: { residentKey: "required", userVerification: "required", authenticatorAttachment: "platform" },
      preferredAuthenticatorType: "localDevice",
    });
    const ch = sign({ t: "c", p: "reg", ch: opts.challenge, pid: i.pass_id, exp: Date.now() + 10 * 60000 });
    return { name: i.name, options: opts, ch };
  },

  /* 2. Face ID done: save the passkey, kill the invite, activate the pass. Any older phone stops working. */
  async register({ token, ch, response }, req) {
    const i = await inviteFor(token);
    const c = verify(ch, "c");
    if (!c || c.p !== "reg" || c.pid !== i.pass_id) throw fail(400, "challenge");
    const { rpID, origin } = rp(req);
    let v;
    try {
      v = await verifyRegistrationResponse({ response, expectedChallenge: c.ch, expectedOrigin: origin, expectedRPID: rpID, requireUserVerification: true });
    } catch (e) { throw fail(400, "passkey_failed", { detail: String(e.message).slice(0, 120) }); }
    if (!v.verified) throw fail(400, "passkey_failed");
    const cred = v.registrationInfo.credential;
    // one-time: only the first phone to finish wins this invite
    const used = await q(`update invites set used_at = now() where token_hash = $1 and used_at is null returning pass_id`, [sha(token)]);
    if (!used.length) throw fail(410, "invite_used");
    await q(`delete from credentials where pass_id = $1`, [i.pass_id]);
    await q(`insert into credentials (id, pass_id, public_key, counter, transports, device) values ($1,$2,$3,$4,$5,$6)`,
      [cred.id, i.pass_id, Buffer.from(cred.publicKey).toString("base64url"), cred.counter, (cred.transports || []).join(","),
       String(req.headers["user-agent"] || "").slice(0, 160)]);
    await q(`update passes set status = case when status = 'pending' then 'active' else status end,
      activated_at = coalesce(activated_at, now()) where id = $1`, [i.pass_id]);
    return { ok: true, card: await cardInfo(i.pass_id), unlockSec: UNLOCK_SEC,
      unlock: sign({ t: "u", pid: i.pass_id, cid: cred.id, exp: Date.now() + UNLOCK_SEC * 1000 }) };
  },

  /* 3. Open the card: ask the phone for Face ID */
  async authOptions(_, req) {
    const { rpID } = rp(req);
    const opts = await generateAuthenticationOptions({ rpID, userVerification: "required", allowCredentials: [] });
    return { options: opts, ch: sign({ t: "c", p: "auth", ch: opts.challenge, exp: Date.now() + 5 * 60000 }) };
  },

  async unlock({ ch, response }, req) {
    const c = verify(ch, "c");
    if (!c || c.p !== "auth") throw fail(400, "challenge");
    const r = await q(`select id, pass_id, public_key, counter, transports from credentials where id = $1`, [String(response?.id || "")]);
    const cr = r[0]; if (!cr) throw fail(404, "card_not_on_this_phone");
    const { rpID, origin } = rp(req);
    let v;
    try {
      v = await verifyAuthenticationResponse({
        response, expectedChallenge: c.ch, expectedOrigin: origin, expectedRPID: rpID, requireUserVerification: true,
        credential: { id: cr.id, publicKey: Buffer.from(cr.public_key, "base64url"), counter: Number(cr.counter), transports: cr.transports ? cr.transports.split(",") : undefined },
      });
    } catch (e) { throw fail(401, "passkey_failed", { detail: String(e.message).slice(0, 120) }); }
    if (!v.verified) throw fail(401, "passkey_failed");
    await q(`update credentials set counter = $2, last_used = now() where id = $1`, [cr.id, v.authenticationInfo.newCounter]);
    const card = await cardInfo(cr.pass_id);
    return { card, unlock: sign({ t: "u", pid: cr.pass_id, cid: cr.id, exp: Date.now() + UNLOCK_SEC * 1000 }), unlockSec: UNLOCK_SEC };
  },

  /* 4. While unlocked, the card asks for a fresh QR every ~10 seconds */
  async qr({ unlock }) {
    const u = verify(unlock, "u");
    if (!u) throw fail(401, "locked");
    const still = await q(`select 1 from credentials where id = $1 and pass_id = $2`, [u.cid, u.pid]);
    if (!still.length) throw fail(401, "card_moved");            // pass was re-linked to another phone
    const card = await cardInfo(u.pid);
    const ready = card.status === "active" && !card.expired && !card.usedToday && card.inWindow;
    return { card, qr: ready ? signQr(u.pid) : null };
  },
});
