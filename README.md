# Thunder AI Owner Control Centre

A Node.js website styled like the supplied screenshot. It includes:
- Owner login using a bcrypt password hash (no password stored in source code)
- Staff application form and private owner dashboard
- SQLite storage for applications and sessions
- Discord bot invite button configured through an environment variable

## Requirements
- Node.js 20+
- A host that supports persistent disk storage (SQLite database files must persist)

## Setup
1. Extract this folder.
2. Copy `.env.example` to `.env`.
3. Generate a password hash:
   ```bash
   node -e "console.log(require('bcryptjs').hashSync('CHOOSE_A_STRONG_PASSWORD', 12))"
   ```
4. Put the generated hash in `ADMIN_PASSWORD_HASH`. Set `ADMIN_USERNAME`, and set a long random `SESSION_SECRET`.
5. Replace `YOUR_BOT_CLIENT_ID` in `DISCORD_INVITE_URL` with your Discord application's client ID. Configure the bot's permissions/scopes in the Discord Developer Portal.
6. Install and start:
   ```bash
   npm install
   npm start
   ```
7. Open `http://localhost:3000`.

## Deploy online with Render
1. Upload this project folder to a GitHub repository (do not upload `.env` or database files).
2. In Render, choose **New → Blueprint** and connect that GitHub repository. Render reads `render.yaml` and creates the Node web service plus a 1 GB persistent disk.
3. In the new service's Environment page, set `ADMIN_USERNAME`, `ADMIN_PASSWORD_HASH`, and `DISCORD_INVITE_URL`. `SESSION_SECRET` is generated automatically.
4. Deploy. Render gives you a public `onrender.com` URL with HTTPS.

The included persistent disk requires a paid Render web service plan. It is used so staff applications and login sessions survive redeploys/restarts. Do not upload your `.env`, database files, or session database publicly.

## Notes
- This is a starter implementation, not a managed hosting service. You must deploy it for a public website.
- The Discord invite is configurable; the bot must already exist in your Discord Developer Portal.
- Back up `thunder-ai.sqlite` and `sessions.sqlite`.
