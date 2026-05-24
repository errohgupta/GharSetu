# Telegram Command Center — Setup Guide

## Prerequisites

- Contabo VPS: `207.180.255.224` (Ubuntu, Node.js 18+)
- SSH access as `root`
- PuTTY installed on your Windows laptop (you already have this)
- A Telegram account

---

## Step 1: Connect to Your Server from Windows

You have two options:

### Option A: PuTTY GUI
1. Open **PuTTY**
2. Host Name: `207.180.255.224`
3. Port: `22`
4. Click **Open**
5. Login as: `root`
6. Password: (your server password)

### Option B: plink (command line — from Git Bash or CMD)
```bash
plink -batch -pw "YOUR_PASSWORD" -hostkey "SHA256:HFA7PvR9VqYjsFelZgqkHxQ25hfgB43J1THFHv/n7FY" root@207.180.255.224
```
This drops you into a live shell on the server.

### Option C: Windows Terminal / PowerShell (built-in SSH)
```bash
ssh root@207.180.255.224
```
Type `yes` when asked about fingerprint, then enter your password.

---

## Step 2: Install Claude Code CLI on the Server

Once you're SSH'd into the server, run:

```bash
# Check Node.js version (needs 18+)
node -v

# Install Claude Code CLI globally
npm install -g @anthropic-ai/claude-code

# Verify it installed
claude --version
```

---

## Step 3: Authenticate Claude Code on the Server

Since the server has no browser, Claude Code gives you a URL to open on your phone/laptop:

```bash
claude auth login
```

It will print something like:
```
Open this URL in your browser: https://claude.ai/auth/cli?code=XXXX
```

1. Copy that URL
2. Open it on your **phone or laptop browser**
3. Log in with your Claude Max account
4. It will say "Authenticated" — go back to the terminal

### Verify auth works:
```bash
claude --print "hello"
```
Should print a response. If it does, auth is working.

---

## Step 4: Accept Dangerous Permissions (one-time)

The bot needs `--dangerously-skip-permissions` so Claude can edit files without asking. Run once:

```bash
claude --dangerously-skip-permissions --print "hello"
```

Type `yes` when prompted. This only needs to be done once.

---

## Step 5: Create a Telegram Bot

1. Open **Telegram** on your phone
2. Search for `@BotFather`
3. Send `/newbot`
4. Choose a name: `GharSetu Dev Bot`
5. Choose a username: `gharsetu_dev_bot` (must end in `bot`)
6. BotFather replies with a **token** like: `7123456789:AAH...`
7. **Save this token** — you'll need it in Step 7

---

## Step 6: Get Your Telegram User ID

1. Open **Telegram**
2. Search for `@userinfobot`
3. Send `/start`
4. It replies with your user ID (a number like `123456789`)
5. **Save this number** — you'll need it in Step 7

---

## Step 7: Create the Bot Files on the Server

SSH into the server and run:

```bash
# Create the project folder
mkdir -p /root/gharsetu-command-center
cd /root/gharsetu-command-center

# Create the .env file — REPLACE the placeholder values!
cat > .env << 'EOF'
TELEGRAM_BOT_TOKEN=PASTE_YOUR_BOT_TOKEN_HERE
TELEGRAM_USER_ID=PASTE_YOUR_USER_ID_HERE
CLAUDE_WORK_DIR=/root/gharsetu
PROJECTS_ROOT=/root
EOF

# Create package.json
cat > package.json << 'EOF'
{
  "name": "gharsetu-command-center",
  "version": "1.0.0",
  "main": "bot.js",
  "scripts": { "start": "node bot.js" }
}
EOF
```

---

## Step 8: Create the Bot Code

Now you need to create `bot.js`. This is where the big prompt comes in.

### Option A: Use Claude Code on the server itself
```bash
cd /root/gharsetu-command-center
claude --dangerously-skip-permissions "Create bot.js — a Telegram bot that [paste the full prompt here or a summary]"
```

### Option B: Create it locally and upload
1. Create `bot.js` on your laptop
2. Upload using pscp:
```bash
pscp -batch -pw "YOUR_PASSWORD" -hostkey "SHA256:HFA7PvR9VqYjsFelZgqkHxQ25hfgB43J1THFHv/n7FY" bot.js root@207.180.255.224:/root/gharsetu-command-center/bot.js
```

### Option C: Use Antigravity / Claude with the prompt
Open Claude (web/app), paste the big prompt, and it will generate `bot.js`. Then upload it to the server using Option B.

---

## Step 9: Test the Bot

```bash
cd /root/gharsetu-command-center

# Test run (you should see output and the bot should respond on Telegram)
node bot.js
```

Open Telegram, find your bot, send `/start`. You should see the welcome message with buttons.

Press `Ctrl+C` to stop the test.

---

## Step 10: Run Permanently with PM2

```bash
cd /root/gharsetu-command-center

# Start with PM2
pm2 start bot.js --name "command-center"

# Save so it survives reboot
pm2 save

# Check it's running
pm2 list
```

---

## Important Path Corrections

The original prompt uses `/home/erroh/` paths. Your server uses `/root/`. Here's what to change in the prompt before using it:

| In the prompt | Change to |
|---------------|-----------|
| `/home/erroh/GharSetu` | `/root/gharsetu` |
| `/home/erroh/gharsetu-command-center` | `/root/gharsetu-command-center` |
| `/home/erroh/` | `/root/` |
| `CLAUDE_WORK_DIR=/home/erroh/GharSetu` | `CLAUDE_WORK_DIR=/root/gharsetu` |
| `PROJECTS_ROOT=/home/erroh` | `PROJECTS_ROOT=/root` |

---

## Troubleshooting

### "claude: command not found"
```bash
npm install -g @anthropic-ai/claude-code
# Or check if npm global bin is in PATH:
export PATH="$PATH:$(npm config get prefix)/bin"
```

### "Authentication required"
```bash
claude auth login
# Follow the URL flow again
```

### Bot not responding on Telegram
```bash
# Check if it's running
pm2 logs command-center --lines 20

# Common fix: wrong bot token or user ID in .env
cat /root/gharsetu-command-center/.env
```

### "Permission denied" errors
Your server user is `root`, so this shouldn't happen. But if it does:
```bash
chmod +x /root/gharsetu-command-center/bot.js
```

### plink connection timeout
Make sure you're using the right hostkey:
```bash
plink -batch -pw "YOUR_PASSWORD" -hostkey "SHA256:HFA7PvR9VqYjsFelZgqkHxQ25hfgB43J1THFHv/n7FY" root@207.180.255.224
```

---

## Quick Reference: Common Server Commands

```bash
# SSH into server
ssh root@207.180.255.224

# Check bot status
pm2 list

# View bot logs
pm2 logs command-center

# Restart bot
pm2 restart command-center

# Stop bot
pm2 stop command-center

# Check GharSetu app
pm2 logs gharsetu
```
