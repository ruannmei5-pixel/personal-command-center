# CCFS AI Knowledge Access — visibility fix

For CCFS Phase 5.4.1. Moves the **existing** `KnowledgeAccessPanel` out of the right AI-provider sidebar into a separate full-width panel above the chat layout. The permission API and database are unchanged.

1. Extract the archive and open PowerShell in this directory.
2. `py install.py "D:\Projects\Command Center\command-center" --check`
3. `py install.py "D:\Projects\Command Center\command-center"`
4. In the CCFS project root: `npm run build` then `npm run dev` (restart the existing server instead of starting duplicate Vite processes).
5. Open `http://localhost:5173/#/ai-assistant` and hard reload (`Ctrl+Shift+R`).

Expected: **Knowledge Access** with four switches and Save permissions appears right below the AI Assistant title and before the Chat History/chat/provider columns.

If the UI still does not show up, open browser DevTools > Console for errors and confirm you are visiting the Vite server for the modified directory. Running `npm run build` should reveal JSX errors if present.

To undo, restore the two modified files from the printed `.ccfs-backups/knowledge-visibility-*` directory.
