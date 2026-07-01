# 💡 Dev Club Idea Box

A lightweight web app where developers drop ideas (named or anonymous), vote them up, and the organiser reviews them at the next meeting.

Built for internal use — hosted on **Azure Storage** (static website) + **Azure Functions** (API) + **Azure Table Storage** (database).

---

## ✨ Features

**For everyone:**
- 📥 Submit ideas with title, description, category (idea / hackathon / show-and-tell / learning / shoutout / pain-point)
- 🕶️ Submit anonymously or with your name
- 👍 Upvote ideas (one per browser)
- 🔍 Filter by category

**For the organiser (admin):**
- 🔒 Password-protected admin dashboard
- 👀 See real names of anonymous submitters (kept private from everyone else)
- 📊 Live stats
- 🏷️ Mark ideas as Discussed / Picked Up / Parked / Rejected
- 📝 Add meeting notes to any idea
- 🎯 Assign action items with assignee + due date
- 📥 Export all ideas to CSV
- 📽️ **Meeting Mode** — projector-friendly view for the Wednesday standups

---

## 📁 Project Structure

```
dev-club-idea-box/
├── frontend/               # Static HTML site
│   ├── index.html          # Submit + browse ideas (public)
│   ├── admin.html          # Admin dashboard
│   ├── meeting.html        # Projector-friendly meeting view
│   ├── css/styles.css
│   └── js/
│       ├── api.js          # API client
│       ├── app.js          # Public page
│       ├── admin.js        # Admin page
│       └── config.js       # Runtime config (auto-generated on deploy)
├── api/                    # Azure Functions backend (Node 20)
│   ├── host.json
│   ├── package.json
│   ├── local.settings.json.example
│   └── src/
│       ├── shared/         # Auth, table client, response helpers
│       └── functions/      # 6 HTTP triggers
├── infra/
│   ├── main.bicep          # Azure resource template
│   ├── deploy.sh           # Mac/Linux one-shot deploy
│   └── deploy.ps1          # Windows one-shot deploy
├── .gitignore
└── README.md
```

---

## 🚀 Quick Start — Deploy to Azure (10 mins)

### Prerequisites

Install these once:

| Tool | Install |
|---|---|
| **Azure CLI** | https://learn.microsoft.com/cli/azure/install-azure-cli |
| **Azure Functions Core Tools v4** | https://learn.microsoft.com/azure/azure-functions/functions-run-local |
| **Node.js 20 LTS** | https://nodejs.org |
| *(Mac/Linux only)* **jq** | `brew install jq` or `apt install jq` |

Then log in:

```bash
az login
az account set --subscription "YOUR-SUBSCRIPTION-NAME"
```

### Deploy

#### 🐧 Mac / Linux

```bash
cd infra
export ADMIN_PASSWORD="pick-a-strong-password"
chmod +x deploy.sh
./deploy.sh
```

#### 🪟 Windows PowerShell

```powershell
cd infra
$env:ADMIN_PASSWORD = "pick-a-strong-password"
.\deploy.ps1
```

At the end, you'll see:

```
🎉 Deployment complete!
   🌐 Frontend URL: https://devclubideaXXXXX.z6.web.core.windows.net/
   ⚙️  API URL:      https://devclubidea-fn-XXXXX.azurewebsites.net/api
   🔑 Admin login:  https://devclubideaXXXXX.z6.web.core.windows.net/admin.html
```

Share the frontend URL with your Dev Club. Done! 🎉

---

## 💻 Local Development

### Backend (Azure Functions)

```bash
cd api
cp local.settings.json.example local.settings.json
# Edit local.settings.json — set STORAGE_CONNECTION_STRING and ADMIN_PASSWORD
npm install
npm start
```

The API runs on `http://localhost:7071/api`.

> 💡 **Storage:** For local dev you can use **Azurite** (Azure Storage emulator):
> ```bash
> npm install -g azurite
> azurite
> ```
> Then keep the default `UseDevelopmentStorage=true` in `local.settings.json`.

### Frontend

Serve the `frontend/` folder over a local HTTP server:

```bash
cd frontend
# Any static server works. Some options:
npx serve .                    # or
python3 -m http.server 8080    # or
npx http-server -p 8080
```

Open `http://localhost:8080` in your browser.

---

## ⚙️ Configuration

### Environment Variables (Azure Function App settings)

| Variable | Purpose |
|---|---|
| `STORAGE_CONNECTION_STRING` | Connection string for your Azure Storage account |
| `IDEAS_TABLE_NAME` | Table name (default: `ideas`) |
| `VOTES_TABLE_NAME` | Table name (default: `votes`) |
| `ADMIN_PASSWORD` | The password for the admin panel |
| `ADMIN_TOKEN_SECRET` | 32+ char random string used to sign admin session tokens |
| `CORS_ALLOWED_ORIGINS` | Either `*` or comma-separated list of allowed origins |

To update after deploy:

```bash
az functionapp config appsettings set \
  --name YOUR-FUNCTION-APP-NAME \
  --resource-group dev-club-idea-box-rg \
  --settings ADMIN_PASSWORD="new-password"
```

### Lock down CORS in prod

Replace `*` with your static site URL:

```bash
az functionapp cors remove --name YOUR-FUNCTION-APP-NAME --resource-group dev-club-idea-box-rg --allowed-origins '*'
az functionapp cors add    --name YOUR-FUNCTION-APP-NAME --resource-group dev-club-idea-box-rg --allowed-origins 'https://YOUR-STATIC-SITE.z6.web.core.windows.net'
```

Also update the `CORS_ALLOWED_ORIGINS` app setting to the same value.

---

## 🔒 Security Notes

- ✅ Admin uses HMAC-signed tokens (12hr expiry) — safe for internal use
- ✅ Voting deduplicated via `votes` table + browser-generated voter key
- ✅ Anonymous submitters' real names are stored but never returned by the public API
- ⚠️ **This is designed for internal networks.** For public exposure, upgrade auth to Azure AD / Entra ID.
- ⚠️ Change `ADMIN_PASSWORD` and `ADMIN_TOKEN_SECRET` from the defaults!

---

## 🗄️ Data Storage

Ideas and votes live in **Azure Table Storage** — cheap, fast, no schema headaches.

- `ideas` table — one row per idea (PartitionKey = `idea`, RowKey = generated id)
- `votes` table — one row per (idea, voter) pair to prevent double-voting

To inspect the data, use **[Azure Storage Explorer](https://azure.microsoft.com/features/storage-explorer/)** — a free desktop app.

---

## 💰 Cost Estimate

For a Dev Club of 20-50 people submitting a few ideas a week:

| Service | Monthly Cost |
|---|---|
| Storage Account (static site + tables) | < $0.10 |
| Function App (consumption plan) | Free tier covers it (~1M requests/month free) |
| Application Insights | Free tier (5GB/month) |
| **Total** | **~$0.10 / month** 🎉 |

---

## 🛠️ Ideas for Future Enhancements

Once you're up and running, consider:

- 💬 Comments on ideas (in-thread discussion)
- 🔔 Email notifications when your idea is discussed (Azure Communication Services)
- 🏆 Hackathon voting mode (multi-round elimination)
- 📈 Trends dashboard (most active submitters, popular topics over time)
- 🔐 Upgrade to Entra ID SSO (drop the password login)
- 🎯 Auto-assign ideas to upcoming meeting dates
- 📅 Calendar integration to auto-open meeting mode on Wednesdays

---

## 🆘 Troubleshooting

**"Failed to load ideas" on the public page**
- Check that the Function App is deployed and running (`az functionapp show`)
- Check `frontend/js/config.js` has the correct API URL
- Check browser console (F12) for CORS errors — update `CORS_ALLOWED_ORIGINS`

**Admin login always fails**
- Check `ADMIN_PASSWORD` app setting matches what you're typing
- Check `ADMIN_TOKEN_SECRET` is set

**Deploy script fails on `func azure functionapp publish`**
- Ensure Azure Functions Core Tools v4 is installed: `func --version`
- Try running just the publish step manually to see the full error

**Static site returns "The requested content does not exist"**
- Static website hosting may not be enabled — re-run the enable command:
  ```bash
  az storage blob service-properties update --account-name YOUR-STORAGE --static-website --index-document index.html --404-document index.html
  ```

---

## 📜 License

Internal tool — do whatever you want with it.

Built with 💜 for Dev Club.