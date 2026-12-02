import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import {
  BriefcaseBusiness, CalendarDays, Check, ChevronDown, CircleCheck,
  ChevronLeft, ChevronRight, List, Monitor, Moon, Pencil, Pin, Plus, Search,
  Sun, Trash2, UserRound, X,
} from 'lucide-react';
import './styles.css';

const storageKey = 'daylight-todo-tasks';
const themeKey = 'daylight-todo-theme';
const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const lists = [
  { name: 'Personal', color: 'personal', icon: UserRound },
  { name: 'Work', color: 'work', icon: BriefcaseBusiness },
];
const themeOptions = [
  { name: 'System', color: 'all', icon: Monitor },
  { name: 'Light', color: 'personal', icon: Sun },
  { name: 'Dark', color: 'work', icon: Moon },
];

function animateUpdate(update, type) {
  if (reducedMotion.matches || !document.startViewTransition) {
    update();
    return;
  }

  // Commit React's update before the browser captures the new view.
  const captureUpdate = () => flushSync(update);
  if (type && CSS.supports('selector(:active-view-transition-type(task-list))')) {
    document.startViewTransition({ update: captureUpdate, types: [type] });
  } else {
    document.startViewTransition(captureUpdate);
  }
}

function readTheme() {
  try {
    const saved = localStorage.getItem(themeKey);
    return saved === 'dark' || saved === 'light' ? saved : 'system';
  } catch {
    return 'system';
  }
}

function ThemePicker() {
  const [preference, setPreference] = useState(readTheme);
  const [systemDark, setSystemDark] = useState(() => systemTheme.matches);
  const system = systemDark ? 'dark' : 'light';
  const theme = preference === 'system' ? system : preference;
  const dark = theme === 'dark';

  useEffect(() => {
    function updateSystemTheme() {
      setSystemDark(systemTheme.matches);
    }
    systemTheme.addEventListener('change', updateSystemTheme);
    updateSystemTheme();
    return () => systemTheme.removeEventListener('change', updateSystemTheme);
  }, []);

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]').content = dark ? '#111427' : '#eef1fb';
  }, [theme, dark]);

  function selectTheme(name) {
    const next = name.toLowerCase();
    const nextTheme = next === 'system' ? system : next;

    function applyTheme() {
      setPreference(next);
      try {
        localStorage.setItem(themeKey, next);
      } catch {
        // The theme can still change for the current visit.
      }
    }

    if (nextTheme === theme) applyTheme();
    else animateUpdate(applyTheme);
  }

  const option = themeOptions.find(item => item.name.toLowerCase() === preference);
  return (
    <OptionPicker value={option.name} onChange={selectTheme} label="Appearance"
      options={themeOptions} icon={option.icon} />
  );
}

function OptionPicker({ value, onChange, label, options, icon: TriggerIcon }) {
  const [open, setOpen] = useState(false);
  const root = useRef(null);
  const trigger = useRef(null);
  const menu = useRef(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    menu.current.querySelector('[aria-checked="true"]').focus();

    function dismissOutside(event) {
      if (!root.current.contains(event.target)) setOpen(false);
    }

    document.addEventListener('pointerdown', dismissOutside);
    return () => document.removeEventListener('pointerdown', dismissOutside);
  }, [open]);

  function closeAndFocus() {
    setOpen(false);
    trigger.current.focus();
  }

  function navigateMenu(event) {
    if (event.key === 'Tab') {
      closeAndFocus();
      return;
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      closeAndFocus();
      return;
    }

    const buttons = Array.from(menu.current.children);
    const index = buttons.indexOf(event.target);
    const last = buttons.length - 1;
    const destinations = {
      ArrowDown: index === last ? 0 : index + 1,
      ArrowUp: index <= 0 ? last : index - 1,
      Home: 0,
      End: last,
    };
    if (!Object.hasOwn(destinations, event.key)) return;
    event.preventDefault();
    buttons[destinations[event.key]].focus();
  }

  return (
    <div className={TriggerIcon ? 'option-picker appearance-picker' : 'option-picker'} ref={root} onMouseDown={event => {
      if (open) event.preventDefault();
    }} onBlur={event => {
      if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
    }}>
      <button className={TriggerIcon ? 'theme-toggle glass' : 'category-trigger'} ref={trigger} type="button"
        aria-label={`${label}: ${value}`} aria-haspopup="menu" aria-expanded={open}
        title={TriggerIcon ? label : undefined}
        aria-controls={open ? menuId : undefined} onClick={() => setOpen(previous => !previous)}
        onKeyDown={event => {
          if (!open && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
            event.preventDefault();
            setOpen(true);
          }
        }}>
        {TriggerIcon ? <TriggerIcon size={18} aria-hidden="true" /> : <>{value}<ChevronDown size={14} aria-hidden="true" /></>}
      </button>
      {open && (
        <div className="picker-menu glass" id={menuId} ref={menu} role="menu"
          aria-label={label} onKeyDown={navigateMenu}>
          {options.map(({ name, color, icon: Icon }) => (
            <button className="picker-option" key={name} type="button" role="menuitemradio"
              aria-checked={value === name} tabIndex={-1} onClick={() => {
                onChange(name);
                closeAndFocus();
              }}>
              <span className={`list-icon ${color}`}><Icon size={15} aria-hidden="true" /></span>
              <span>{name}</span>
              {value === name && <Check size={15} aria-hidden="true" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

const sampleTasks = [
  { id: 'sample-1', title: 'Plan the week', list: 'Personal', done: false },
  { id: 'sample-2', title: 'Reply to emails', list: 'Work', done: false },
  { id: 'sample-3', title: 'Pick up groceries', list: 'Personal', done: false },
  { id: 'sample-4', title: 'Review project notes', list: 'Work', done: true },
  { id: 'sample-5', title: 'Water the plants', list: 'Personal', done: true },
];

function readTasks() {
  try {
    const saved = localStorage.getItem(storageKey);
    if (saved === null) return sampleTasks;
    const parsed = JSON.parse(saved);
    if (Array.isArray(parsed) && parsed.every(task =>
      task && typeof task.id === 'string' && typeof task.title === 'string' &&
      typeof task.done === 'boolean' && lists.some(list => list.name === task.list)
    )) return parsed;
  } catch {
    // The list remains usable when browser storage is unavailable.
  }
  return sampleTasks;
}

const statuses = ['All', 'Active', 'Completed'];

function localDateKey(date) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

function useToday() {
  const [today, setToday] = useState(() => localDateKey(new Date()));

  useEffect(() => {
    const midnight = new Date();
    midnight.setHours(24, 0, 0, 0);
    const timeout = window.setTimeout(() => setToday(localDateKey(new Date())), midnight.getTime() - Date.now());
    return () => window.clearTimeout(timeout);
  }, [today]);

  return today;
}

function DueDate({ value, today, done }) {
  if (!value) return null;

  const date = new Date(`${value}T12:00:00`);
  if (Number.isNaN(date.getTime())) return null;

  const state = done ? '' : value === today ? 'today' : value < today ? 'overdue' : '';
  const display = date.toLocaleDateString(undefined, {
    month: 'short', day: 'numeric', ...(value.slice(0, 4) === today.slice(0, 4) ? {} : { year: 'numeric' }),
  });
  return (
    <time className={`task-due ${state}`} dateTime={value}>
      {state === 'today' ? 'Today' : state === 'overdue' ? `Overdue · ${display}` : display}
    </time>
  );
}

function CalendarPicker({ value, onChange }) {
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState(() => {
    const base = value ? new Date(value + 'T12:00:00') : new Date();
    return new Date(base.getFullYear(), base.getMonth(), 1);
  });
  const root = useRef(null);
  const trigger = useRef(null);
  const calendarId = useId();
  const today = localDateKey(new Date());
  const monthLabel = month.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
  const firstWeekday = new Date(month.getFullYear(), month.getMonth(), 1).getDay();
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells = Array.from({ length: Math.ceil((firstWeekday + daysInMonth) / 7) * 7 });

  useEffect(() => {
    if (!open) return;
    function dismissOutside(event) {
      if (!root.current.contains(event.target)) setOpen(false);
    }
    document.addEventListener('pointerdown', dismissOutside);
    return () => document.removeEventListener('pointerdown', dismissOutside);
  }, [open]);

  function chooseDate(day) {
    const next = new Date(month.getFullYear(), month.getMonth(), day);
    onChange(localDateKey(next));
    setOpen(false);
    trigger.current.focus();
  }

  function moveMonth(offset) {
    setMonth(current => new Date(current.getFullYear(), current.getMonth() + offset, 1));
  }

  function chooseToday() {
    const next = new Date();
    setMonth(new Date(next.getFullYear(), next.getMonth(), 1));
    onChange(localDateKey(next));
    setOpen(false);
    trigger.current.focus();
  }

  return (
    <div className="calendar-picker" ref={root}>
      <button className="date-trigger" ref={trigger} type="button" aria-label="Due date"
        aria-haspopup="dialog" aria-expanded={open} aria-controls={open ? calendarId : undefined}
        onClick={() => setOpen(previous => !previous)}>
        <CalendarDays size={16} aria-hidden="true" />
        <span>{value ? new Date(value + 'T12:00:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : 'Due date'}</span>
      </button>
      {open && (
        <div className="calendar-popover glass" id={calendarId} role="dialog" aria-label="Choose due date">
          <div className="calendar-header">
            <button type="button" className="calendar-nav" aria-label="Previous month" onClick={() => moveMonth(-1)}>
              <ChevronLeft size={17} aria-hidden="true" />
            </button>
            <strong>{monthLabel}</strong>
            <button type="button" className="calendar-nav" aria-label="Next month" onClick={() => moveMonth(1)}>
              <ChevronRight size={17} aria-hidden="true" />
            </button>
          </div>
          <div className="calendar-weekdays" aria-hidden="true">
            {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((day, index) => <span key={day + index}>{day}</span>)}
          </div>
          <div className="calendar-grid" role="grid" aria-label={monthLabel}>
            {cells.map((_, index) => {
              const day = index - firstWeekday + 1;
              if (day < 1 || day > daysInMonth) return <span className="calendar-empty" key={'empty-' + index} />;
              const date = new Date(month.getFullYear(), month.getMonth(), day);
              const key = localDateKey(date);
              return (
                <button type="button" role="gridcell" className="calendar-day" key={key}
                  aria-label={date.toLocaleDateString(undefined, { dateStyle: 'full' })}
                  aria-selected={key === value} data-today={key === today} onClick={() => chooseDate(day)}>
                  {day}
                </button>
              );
            })}
          </div>
          <div className="calendar-footer">
            <button type="button" onClick={chooseToday}>Today</button>
            {value && <button type="button" onClick={() => {
              onChange('');
              setOpen(false);
              trigger.current.focus();
            }}>Clear</button>}
          </div>
        </div>
      )}
    </div>
  );
}

function DueDateField({ value, onChange }) {
  return (
    <div className="due-date-field">
      <CalendarPicker value={value} onChange={onChange} />
    </div>
  );
}

function TaskEditor({ task, onSave, onCancel }) {
  const [draft, setDraft] = useState(task.title);
  const [dueDate, setDueDate] = useState(task.dueDate ?? '');
  const input = useRef(null);

  useLayoutEffect(() => {
    input.current.focus();
    input.current.select();
  }, []);

  return (
    <form className="task-editor" onSubmit={event => {
      event.preventDefault();
      const title = draft.trim();
      if (title) onSave({ title, dueDate: dueDate || undefined });
    }} onKeyDown={event => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCancel();
      }
    }}>
      <input className="task-editor-title" ref={input} aria-label="Task title" maxLength={160}
        value={draft} onChange={event => setDraft(event.target.value)} />
      <button type="submit" className="task-action" aria-label="Save task" disabled={!draft.trim()}>
        <Check size={18} aria-hidden="true" />
      </button>
      <button type="button" className="task-action" aria-label="Cancel editing" onClick={onCancel}>
        <X size={18} aria-hidden="true" />
      </button>
      <DueDateField value={dueDate} onChange={setDueDate} />
    </form>
  );
}

function App() {
  const [{ tasks, lastDeleted }, setTaskState] = useState(() => ({ tasks: readTasks(), lastDeleted: null }));
  const [status, setStatus] = useState('All');
  const [selectedList, setSelectedList] = useState('All lists');
  const [title, setTitle] = useState('');
  const [newDueDate, setNewDueDate] = useState('');
  const [showDueDate, setShowDueDate] = useState(false);
  const [query, setQuery] = useState('');
  const [newList, setNewList] = useState(lists[0].name);
  const [storageError, setStorageError] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const titleInput = useRef(null);
  const searchInput = useRef(null);
  const editReturn = useRef(null);
  const undoButton = useRef(null);
  const focusUndo = useRef(false);

  useLayoutEffect(() => {
    if (lastDeleted && focusUndo.current) {
      undoButton.current?.focus();
      focusUndo.current = false;
    }
  }, [lastDeleted]);

  useEffect(() => {
    if (!lastDeleted) return;
    const timeout = window.setTimeout(() => {
      if (document.activeElement === undoButton.current) titleInput.current.focus();
      setTaskState(previous => previous.lastDeleted === lastDeleted
        ? { ...previous, lastDeleted: null } : previous);
    }, 10_000);
    return () => window.clearTimeout(timeout);
  }, [lastDeleted]);

  useLayoutEffect(() => {
    if (editingId === null && editReturn.current !== null) {
      (document.getElementById(`edit-task-${editReturn.current}`) ?? titleInput.current).focus();
      editReturn.current = null;
    }
  }, [editingId]);

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(tasks));
      setStorageError(false);
    } catch {
      setStorageError(true);
    }
  }, [tasks]);

  const completed = tasks.filter(task => task.done).length;
  const remaining = tasks.length - completed;
  const progress = tasks.length ? completed / tasks.length : 0;
  const percent = Math.round(progress * 100);
  const date = new Date();
  const today = useToday();
  const searchTerm = query.trim().toLocaleLowerCase();
  const visibleTasks = tasks.filter(task =>
    (selectedList === 'All lists' || task.list === selectedList) &&
    (status === 'All' || task.done === (status === 'Completed')) &&
    task.title.toLocaleLowerCase().includes(searchTerm)
  ).sort((first, second) => Number(second.pinned === true) - Number(first.pinned === true));

  function setTasks(update) {
    setTaskState(previous => ({ ...previous, tasks: update(previous.tasks) }));
  }

  function addTask(event) {
    event.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle) return;

    const task = { id: crypto.randomUUID(), title: trimmedTitle, list: newList, done: false, dueDate: newDueDate || undefined };
    setTitle('');
    setNewDueDate('');
    setShowDueDate(false);
    titleInput.current.focus();
    animateUpdate(() => {
      setTasks(previous => [task, ...previous]);
      if (status === 'Completed') setStatus('All');
      if (selectedList !== 'All lists' && selectedList !== newList) setSelectedList(newList);
      if (!trimmedTitle.toLocaleLowerCase().includes(searchTerm)) setQuery('');
    }, 'task-list');
  }

  function deleteTask(id, byKeyboard) {
    focusUndo.current = byKeyboard;
    animateUpdate(() => {
      setTaskState(previous => {
        const index = previous.tasks.findIndex(task => task.id === id);
        if (index === -1) return previous;
        return {
          tasks: previous.tasks.filter(task => task.id !== id),
          lastDeleted: {
            task: previous.tasks[index],
            index,
            beforeId: previous.tasks[index - 1]?.id,
            afterId: previous.tasks[index + 1]?.id,
          },
        };
      });
    }, 'task-list');
  }

  function undoDelete() {
    if (document.activeElement === undoButton.current) titleInput.current.focus();
    animateUpdate(() => {
      setTaskState(previous => {
        if (!lastDeleted || previous.lastDeleted !== lastDeleted) return previous;
        const { task, index, beforeId, afterId } = lastDeleted;
        const restored = [...previous.tasks];
        const nextIndex = restored.findIndex(item => item.id === afterId);
        const previousIndex = restored.findIndex(item => item.id === beforeId);
        const insertionIndex = nextIndex >= 0 ? nextIndex : previousIndex >= 0 ? previousIndex + 1 : index;
        restored.splice(insertionIndex, 0, task);
        return { tasks: restored, lastDeleted: null };
      });
    }, 'task-list');
  }

  function updateTask(id, changes) {
    setTasks(previous => previous.map(task => task.id === id ? { ...task, ...changes } : task));
  }

  function togglePin(id) {
    animateUpdate(() => {
      setTasks(previous => previous.map(task => task.id === id ? { ...task, pinned: !task.pinned } : task));
    }, 'task-list');
  }

  function finishEditing(id, changes) {
    if (changes) updateTask(id, changes);
    editReturn.current = id;
    setEditingId(null);
  }

  function chooseList(name) {
    setEditingId(null);
    setSelectedList(name);
    if (name !== 'All lists') setNewList(name);
  }

  function clearSearch() {
    setQuery('');
    searchInput.current.focus();
  }

  return (
    <div className="app">
      <header className="masthead">
        <div className="wordmark"><span className="brand-icon"><Sun size={20} /></span>Daylight</div>
        <div className="header-controls">
          <time className="date glass">
            <CalendarDays size={16} aria-hidden="true" />
            {date.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}
          </time>
          <ThemePicker />
        </div>
      </header>

      <main>
        <div className="intro">
          <h1>My tasks</h1>
          <p aria-live="polite">
            {remaining ? `${remaining} ${remaining === 1 ? 'task' : 'tasks'} left to do` : 'You’re all caught up'}
          </p>
        </div>

        <div className="dashboard">
          <section className="task-panel panel" aria-labelledby="task-heading">
            <div className="panel-heading">
              <h2 id="task-heading">{selectedList === 'All lists' ? 'Task list' : selectedList}</h2>
              <div className="segments glass" role="group" aria-label="Filter by status">
                {statuses.map(option => (
                  <button key={option} type="button" aria-pressed={status === option}
                    onClick={() => {
                      setEditingId(null);
                      setStatus(option);
                    }}>{option}</button>
                ))}
              </div>
            </div>

            <form className="composer glass" onSubmit={addTask}>
              <input className="composer-title" ref={titleInput} aria-label="New task" placeholder="Add a new task…"
                maxLength={160} value={title} onChange={event => setTitle(event.target.value)} />
              <button className="task-action composer-date-button" type="button" aria-label="Set due date"
                aria-expanded={showDueDate} title={newDueDate || 'Set due date'}
                data-has-date={Boolean(newDueDate)} onClick={() => setShowDueDate(open => !open)}>
                <CalendarDays size={17} aria-hidden="true" />
              </button>
              <OptionPicker value={newList} onChange={setNewList} label="New task list" options={lists} />
              <button className="add-button" type="submit" aria-label="Add task" disabled={!title.trim()}>
                <Plus size={22} aria-hidden="true" />
              </button>
              {showDueDate && <DueDateField value={newDueDate} onChange={setNewDueDate} />}
            </form>

            <div className="task-search" role="search" aria-label="Tasks">
              <Search size={17} aria-hidden="true" />
              <input type="search" ref={searchInput} aria-label="Search tasks" placeholder="Search tasks…"
                value={query} onChange={event => {
                  setEditingId(null);
                  setQuery(event.target.value);
                }} onKeyDown={event => {
                  if (event.key === 'Escape' && query) {
                    event.preventDefault();
                    clearSearch();
                  }
                }} />
              {query && (
                <button type="button" className="task-action" aria-label="Clear search" onClick={clearSearch}>
                  <X size={16} aria-hidden="true" />
                </button>
              )}
            </div>

            {visibleTasks.length ? (
              <ul className="tasks">
                {visibleTasks.map(task => (
                  <li className={task.done ? 'task done' : 'task'} key={task.id}
                    style={{ '--task-transition-name': `task-${CSS.escape(task.id)}` }}>
                    {editingId === task.id ? (
                      <TaskEditor task={task} onSave={changes => finishEditing(task.id, changes)}
                        onCancel={() => finishEditing(task.id)} />
                    ) : (
                      <>
                        <label className="task-label">
                          <input type="checkbox" checked={task.done}
                            aria-label={task.title}
                            onChange={event => updateTask(task.id, { done: event.target.checked })} />
                          <span className="checkbox" aria-hidden="true"><Check size={15} strokeWidth={2.7} /></span>
                          <span className="task-content">
                            <span className="task-title">{task.title}</span>
                            <span className="task-details">
                              <DueDate value={task.dueDate} today={today} done={task.done} />
                              <span className={`task-tag ${task.list.toLowerCase()}`}>{task.list}</span>
                            </span>
                          </span>
                        </label>
                        <div className="task-actions">
                          <button className="task-action pin-button" type="button"
                            aria-label={`Pin ${task.title}`} aria-pressed={task.pinned === true}
                            title={task.pinned ? 'Unpin task' : 'Pin task'} onClick={() => togglePin(task.id)}>
                            <Pin size={16} aria-hidden="true" />
                          </button>
                          <button className="task-action" type="button" id={`edit-task-${task.id}`}
                            aria-label={`Edit ${task.title}`} onClick={() => setEditingId(task.id)}>
                            <Pencil size={16} aria-hidden="true" />
                          </button>
                          <button className="task-action delete-button" type="button" aria-label={`Delete ${task.title}`}
                            onClick={event => deleteTask(task.id, event.detail === 0)}>
                            <Trash2 size={17} aria-hidden="true" />
                          </button>
                        </div>
                      </>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <div className="empty">
                <CircleCheck size={30} strokeWidth={1.5} aria-hidden="true" />
                <p>{searchTerm ? 'No matching tasks' : status === 'All' ? 'No tasks yet' : `No ${status.toLowerCase()} tasks`}</p>
              </div>
            )}
            {storageError && <p className="storage-error" role="status">Browser storage is unavailable. Tasks will reset when you reload.</p>}
          </section>

          <aside className="sidebar">
            <section className="progress panel" aria-labelledby="progress-heading">
              <h2 id="progress-heading">Progress</h2>
              <div className="progress-body">
                <div className="progress-ring" aria-hidden="true">
                  <svg viewBox="0 0 78 78" focusable="false">
                    <circle className="progress-track" cx="39" cy="39" r="35.5" />
                    <circle className="progress-fill" cx="39" cy="39" r="35.5" pathLength="100"
                      strokeDashoffset={(1 - progress) * 100} opacity={progress > 0 ? 1 : 0} />
                  </svg>
                  <span>{percent}%</span>
                </div>
                <div className="progress-copy" aria-live="polite">
                  <strong>{completed} of {tasks.length}</strong>
                  <span>tasks completed</span>
                </div>
              </div>
            </section>

            <nav className="lists panel" aria-labelledby="lists-heading">
              <h2 id="lists-heading">Lists</h2>
              {[{ name: 'All lists', color: 'all', icon: List }, ...lists].map(({ name, color, icon: Icon }) => (
                <button className="list-button" key={name} type="button" aria-pressed={selectedList === name}
                  onClick={() => chooseList(name)}>
                  <span className={`list-icon ${color}`}><Icon size={17} aria-hidden="true" /></span>
                  <span>{name}</span>
                  <span className="list-count">{name === 'All lists' ? tasks.length : tasks.filter(task => task.list === name).length}</span>
                </button>
              ))}
            </nav>
          </aside>
        </div>
      </main>
      {lastDeleted && (
        <div className="undo-toast glass">
          <span role="status" key={lastDeleted.task.id}>Task deleted</span>
          <button ref={undoButton} type="button" onClick={undoDelete}>Undo</button>
        </div>
      )}
    </div>
  );
}

createRoot(document.getElementById('root')).render(<App />);
