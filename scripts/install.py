"""Run from the project root: python scripts/install.py (when script copied there),
or: python <extracted-folder>/scripts/install.py <project-root>.
Makes backups of every modified file. Does not replace Tasks or Notes code.
"""
from pathlib import Path
import re, shutil, sys

source = Path(__file__).resolve().parent.parent
project = Path(sys.argv[1]).resolve() if len(sys.argv)>1 else Path.cwd()
if not (project/'src/app/AppShell.jsx').exists():
    raise SystemExit(f'Not a CCFS root directory: {project}\nRun: python scripts/install.py PATH_TO_COMMAND_CENTER')

def backup_and_write(path, content):
    path.parent.mkdir(parents=True, exist_ok=True)
    if path.exists():
        current = path.read_text(encoding='utf-8')
        if current == content: return
        snapshot = path.with_name(path.name+'.pre-phase23.bak')
        if not snapshot.exists(): shutil.copy2(path,snapshot)
    path.write_text(content,encoding='utf-8')

for relative in ['src/features/calendar/CalendarPage.jsx','src/features/calendar/calendarModel.js','src/features/calendar/advanced-calendar.css','src/features/calendar/__tests__/calendarModel.test.js']:
    backup_and_write(project/relative,(source/relative).read_text(encoding='utf-8'))

shell=project/'src/app/AppShell.jsx'; shell_text=shell.read_text(encoding='utf-8')
old='tasks={tasks} weekStart={prefs.weekStart}'
new='tasks={tasks} setTasks={setTasks} weekStart={prefs.weekStart}'
if new not in shell_text:
    if old not in shell_text: raise SystemExit('Cannot locate CalendarPage props in AppShell. Please manually pass setTasks={setTasks}.')
    backup_and_write(shell,shell_text.replace(old,new,1))

schema=project/'src/services/storage/schemas.js'; schema_text=schema.read_text(encoding='utf-8')
new_norm='''export function normEvent(e) {
  if (!isObj(e) || !isStr(e.id) || !isStr(e.title) || !isDateKey(e.date) || !isStr(e.type)) return null;
  const time = e.time === undefined || e.time === "" ? "" : /^([01]\\d|2[0-3]):[0-5]\\d$/.test(e.time) ? e.time : null;
  if (time === null) return null;
  const repeat = ["none", "daily", "weekly", "monthly"].includes(e.repeat) ? e.repeat : "none";
  const until = isStr(e.repeatUntil) && isDateKey(e.repeatUntil) && e.repeatUntil >= e.date ? e.repeatUntil : "";
  const reminder = [0, 5, 10, 15, 30, 60, 1440].includes(e.reminder) ? e.reminder : null;
  return { id: e.id, title: e.title, date: e.date, time, type: e.type,
    description: isStr(e.description) ? e.description : "",
    project: isStr(e.project) ? e.project : "",
    repeat, repeatUntil: repeat === "none" ? "" : until, reminder };
}
'''
pattern=r'export function normEvent\(e\)\s*\{[\s\S]*?\n\}\s*(?=export function cleanList)'
if not re.search(pattern,schema_text): raise SystemExit('Could not locate normEvent in schemas.js. No schema file modified.')
backup_and_write(schema,re.sub(pattern,lambda _:new_norm+'\n',schema_text,count=1))
print('Phase 2.3 installed. Backups saved as *.pre-phase23.bak. Run npm test && npm run build.')
