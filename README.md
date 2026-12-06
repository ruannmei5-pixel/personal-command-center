# CCFS NVIDIA provider test fix

This patch replaces only `backend/checks/ai.providers.spec.mjs` and **does not change** provider implementations, passwords, API keys, database, or frontend UI.

## Setup (PowerShell)

Extract ZIP and open PowerShell inside `ccfs-nvidia-test-fix`.

```powershell
py install.py "D:\Projects\Command Center\command-center" --check
py install.py "D:\Projects\Command Center\command-center"
```

In **your local `backend/.env`**, set the following (do not put API keys in code, screenshots or chats):

```dotenv
CCFS_AI_OLLAMA_ENABLED=0
CCFS_AI_NVIDIA_MODEL=nvidia/nemotron-3-ultra-550b-a55b
# NVIDIA_API_KEY=<your key, if not already configured>
```

Restart the backend after editing `.env`.

Run:

```powershell
cd "D:\Projects\Command Center\command-center\backend"
npm run test:ai
```

These eight tests use **mock responses** and do not verify access to the live NVIDIA model. A real chat request is needed to verify model availability in your NVIDIA account.

The model identifier is used as provided by the user. If the NVIDIA API replies with 404/model unavailable, verify the exact supported model ID in the NVIDIA API Catalog.
