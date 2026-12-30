# Steps 17.5–17.6 — Registration, email verification and access checks

Run shell commands from `server/`. The automated suite uses test doubles and stream transport. It never starts the normal database-backed server.

```powershell
npm test
node src/scripts/migrateEmailVerification.js --dry-run
```

## Migration

The script requires development mode, the exact flowpilot_dev URI path and the expected connected database. With no arguments it also runs read-only. The filter matches only documents where the field is absent. Explicit null, pending, verified and legacy values are untouched.

Review the count and status distribution first. **Only after explicit approval to update the development database**, run the following and verify the second count is zero.

```powershell
node src/scripts/migrateEmailVerification.js --apply
node src/scripts/migrateEmailVerification.js --dry-run
```

The update uses the same missing-field filter at write time. Repeating it leaves migrated accounts unchanged. Do not remove compatibility for missing statuses until every deployed database has its own approved migration and validation. This script cannot target production.

## Postman setup

Manual registration creates a user. Only proceed with permission to create disposable development records. Use existing authorized fixtures for account states. Do not change real users to test access.

1. Verify the development connection targets flowpilot_dev. Start the server from PowerShell with process-only overrides for stream mail. The existing development configuration must supply a valid JWT secret and sender name/address. Use a fresh shell and close it after testing.
   ```powershell
   $env:NODE_ENV = "development"
   $env:EMAIL_TRANSPORT = "stream"
   $env:CLIENT_URL = "http://localhost:5173"
   npm start
   ```
2. Confirm the startup database name. In Postman set `baseUrl` to `http://localhost:5000/api` (adjust for the development port). Set `email` to a unique disposable address such as `qa-17-5-001@example.com`. Store a disposable 8–72 byte password locally as `password`. Never export credentials or cookies.
3. Enable the cookie jar, clear localhost cookies, select No Auth, and use raw JSON with Content-Type application/json. Omit Origin or use the configured client origin. Use the same host throughout. GET `{{baseUrl}}/health` should return 200.
4. Stream mode generates mail locally. A true delivery flag means the configured transport accepted it. There is no inbox, API preview or token in the response.

## Registration

POST `{{baseUrl}}/auth/register`

```json
{
  "name": "FlowPilot QA",
  "email": "{{email}}",
  "password": "{{password}}"
}
```

Expected HTTP 201 with an HttpOnly registration cookie on successful delivery. It expires after 24 hours and cannot authenticate a request. There should be no JWT cookie named `token`.

```json
{
  "success": true,
  "message": "Account created. Please check your email to verify your account.",
  "data": {
    "verificationEmailSent": true,
    "user": {
      "_id": "<generated id>",
      "name": "FlowPilot QA",
      "email": "{{email}}",
      "avatar": "",
      "emailVerificationStatus": "pending",
      "createdAt": "<ISO timestamp>"
    }
  }
}
```

Optional Postman post-response assertions for this successful request only:

```js
pm.test("Pending account without a session or secrets", () => {
  pm.response.to.have.status(201);
  const body = pm.response.json();
  pm.expect(body.data.user.emailVerificationStatus).to.eql("pending");
  pm.expect(body.data.verificationEmailSent).to.eql(true);
  pm.expect(pm.response.headers.get("Set-Cookie")).to.match(/^flowpilot-registration=.*HttpOnly/i);
  pm.expect(pm.cookies.has("token")).to.eql(false);
  pm.expect(pm.response.text()).not.to.match(/password|token|expiresAt|sessionVersion|[a-f0-9]{64}/i);
});
```

Repeat the same request for 409 "Email already registered". An invalid email or short password returns 400 "Validation failed" with field errors. The server ignores a caller-supplied verification status.

For a delivery failure use the isolated npm test fixture. Expected HTTP 201 with success true, pending user, verificationEmailSent false, and "Account created, but the verification email could not be sent." No session is issued. Retrying registration returns 409. Resend is outside this step.

## Step 17.6 — Verify email in Postman

For a successful manual test use a disposable development account and an approved SMTP capture inbox that cannot deliver externally. The stream-only setup above does not expose a link. If no capture inbox is configured, use `npm test` for successful redemption. Do not log links or use hashes from MongoDB as tokens.

1. Register as above, keep Postman's cookie jar enabled and use the same host. Confirm that login before verification returns 403.
2. In the captured email, copy only the 64 lowercase hexadecimal characters following `#token=` into the local Postman Vault secret `verificationToken`. Keep links and secrets out of shared variables, exports and logs.
3. Send POST `{{baseUrl}}/auth/verify-email`, No Auth, raw JSON, Content-Type application/json. Never send this value in a URL.

```json
{ "token": "{{vault:verificationToken}}" }
```

4. With the matching registration cookie, expect HTTP 200 and the following response. The registration cookie is cleared. GET `{{baseUrl}}/auth/me` still returns 401 until a separate login succeeds.

```json
{ "success": true, "message": "Email verified. Please sign in." }
```

5. Repeat the request. Expect HTTP 400 with the generic error below. Delete the token from the Vault after testing.

```json
{ "success": false, "message": "Invalid or expired email verification link.", "errors": [] }
```

6. Use another disposable registration with a fresh link, then remove the registration cookie before verification. A missing or mismatched proof also covers a different device, a second registration in the same cookie jar, and links issued before Step 17.6. Expect HTTP 200 with the following message. The password supplied during registration cannot be trusted when a different browser redeems the link.

```json
{ "success": true, "message": "Email verified. Use Forgot Password to set your password before signing in." }
```

7. In this case the old password must return 401. POST `{{baseUrl}}/auth/forgot-password` with `{"email":"{{email}}"}` and expect 202. Store the fresh reset link's fragment value in a separate local Vault secret. POST `{{baseUrl}}/auth/reset-password` with the body below, expect 200, then log in with the new password. Delete the test secrets.

```json
{
  "token": "{{vault:resetToken}}",
  "newPassword": "{{vault:newPassword}}",
  "confirmPassword": "{{vault:newPassword}}"
}
```

| Additional check | Expected result |
| --- | --- |
| Missing, malformed or non-string token | 400 Validation failed, field token |
| Unknown, expired, inactive, already verified or legacy account link | 400 generic invalid-link response |
| Two concurrent requests for one fresh token | One 200 and one 400 |
| Eleventh request from the same IP in 15 minutes | 429 Too many verification attempts. Please try again after 15 minutes. |

Use the mock suite for concurrency, expiry and rate limits to avoid affecting shared development accounts. The rate limit includes successful requests and validation failures.

After successful redemption, inspect only non-sensitive fields. Expect verified status, a current verification time and no remaining verification hash, expiration or sent timestamp.

```js
if (db.getName() !== "flowpilot_dev") throw new Error("Wrong database");
db.users.countDocuments({
  email: "qa-17-5-001@example.com",
  emailVerificationStatus: "verified",
  emailVerifiedAt: { $type: "date" },
  emailVerificationTokenHash: { $exists: false },
  emailVerificationExpiresAt: { $exists: false },
  emailVerificationSentAt: { $exists: false }
});
```

Expect 1 after substituting the disposable account's email.

## Login and protected routes

POST `{{baseUrl}}/auth/login` with the credentials of each authorized test fixture.

```json
{ "email": "{{email}}", "password": "{{password}}" }
```

Clear the cookie jar between identities. A failed login does not remove a previous user's cookie. Avoid exceeding 10 failed login attempts in 15 minutes.

| Case | Expected result |
| --- | --- |
| Pending, correct password | 403, verification required, no new cookie |
| Wrong password, unknown email or inactive account | 401, Invalid email or password |
| Active verified or legacy | 200, Login successful, data.user and HttpOnly token cookie |
| Active with field absent before migration | Same success as legacy |
| GET /auth/me without a cookie | 401, Unauthorized. Please login first |
| GET /auth/me with successful login cookie | 200, User fetched successfully, matching user ID |
| GET /projects with valid allowed session | 200, projects scoped to that user |
| GET /auth/me with valid existing pending session | 403, verification required |
| GET /auth/me with inactive session | 401, User account is unavailable |
| GET /auth/me with revoked session version | 401, Session expired. Please login again |
| POST /auth/logout then GET /auth/me | 200, Logout successful, then 401 |

Paths in the table are relative to `{{baseUrl}}`. Use the isolated tests for pending, inactive and revoked sessions if no prior cookie exists. Registration cannot create these sessions. Do not mint tokens or edit user records in Postman.

Expected pending error for login or an otherwise valid session:

```json
{
  "success": false,
  "message": "Please verify your email before logging in.",
  "errors": []
}
```

## MongoDB verification (read-only)

Run in mongosh on an authorized development connection. Replace the sample email with the exact lowercased test address. The projection returns presence and timing information without printing hashes, passwords or tokens.

```js
if (db.getName() !== "flowpilot_dev") throw new Error("Wrong database");
db.users.countDocuments({ emailVerificationStatus: { $exists: false } });
db.users.aggregate([
  { $group: { _id: "$emailVerificationStatus", count: { $sum: 1 } } }
]);
db.users.aggregate([
  { $match: { email: "qa-17-5-001@example.com" } },
  { $project: {
      _id: 0, emailVerificationStatus: 1, emailVerifiedAt: 1,
      emailVerificationSentAt: 1, emailVerificationExpiresAt: 1,
      hashLength: { $strLenCP: { $ifNull: ["$emailVerificationTokenHash", ""] } },
      rawTokenType: { $type: "$emailVerificationToken" },
      lifetimeMs: { $subtract: ["$emailVerificationExpiresAt", "$createdAt"] }
  } }
]);
```

- Successful registration should show pending, null verified time, a sent timestamp, hash length 64, rawTokenType missing and lifetime close to 86,400,000 ms. Expiry is measured from token generation after account creation.
- First delivery failure should leave pending, no sent timestamp, no expiry and hash length 0 after cleanup.
- Duplicate registration should leave the original expiry and sent timestamp unchanged.
- After approved migration, confirm the missing count is zero and legacy increased by the original missing count, allowing for concurrent changes. Existing explicit statuses and password reset fields must remain unchanged.
